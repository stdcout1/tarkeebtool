import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { checkImportText, checkIntegrity, docStatus, parseDoc } from '@tarkeeb/core';
import { sql } from 'drizzle-orm';
import { z } from 'zod';
import { createDb } from './client.ts';
import { books, sentences, startingAnalyses } from './schema.ts';

const BookFile = z.object({
  slug: z.string().regex(/^[a-z0-9-]+$/),
  title: z.string().min(1),
  titleAr: z.string().nullable().default(null),
  source: z.string().nullable().default(null),
  license: z.string().nullable().default(null),
  sentences: z
    .array(
      z.object({
        position: z.number().int().min(1),
        text: z.string().trim().min(1),
        reference: z.string().nullable().default(null),
        /** A worked analysis to start from: a file in docs/tarkib-spec/examples. */
        analysis: z.string().optional(),
      }),
    )
    .min(1),
});

const booksDir = new URL('../../../data/books/', import.meta.url).pathname;
/** Private books (copyrighted texts the user supplied; gitignored), seeded when present. */
const privateBooksDir = new URL('../../../research/books/', import.meta.url).pathname;
const examplesDir = new URL('../../../docs/tarkib-spec/examples/', import.meta.url).pathname;

/** Reads a spec example and checks it fits its sentence and passes the integrity invariants. */
async function loadExample(file: string, text: string) {
  const doc = parseDoc(JSON.parse(await readFile(join(examplesDir, file), 'utf8')));
  if (doc.source.text !== text) throw new Error(`${file}: its text is not the sentence text`);
  const errs = checkIntegrity(doc).filter((i) => i.severity === 'error');
  if (errs.length) throw new Error(`${file}: ${errs[0]?.code} ${errs[0]?.message}`);
  return doc;
}

async function main() {
  const { db, client } = createDb();
  try {
    const list = async (dir: string) =>
      (await readdir(dir).catch(() => [] as string[]))
        .filter((f) => f.endsWith('.json'))
        .sort()
        .map((f) => join(dir, f));
    const files = [...(await list(booksDir)), ...(await list(privateBooksDir))];
    for (const file of files) {
      const book = BookFile.parse(JSON.parse(await readFile(file, 'utf8')));
      // Any Arabic text may be seeded, but never text damaged by PDF extraction (gap G31).
      for (const s of book.sentences) {
        const issues = checkImportText(s.text);
        if (issues.length) {
          throw new Error(
            `${book.slug} sentence ${s.position}: ${issues.map((i) => i.message).join('; ')}\n  ${s.text}`,
          );
        }
      }
      await db.transaction(async (tx) => {
        const [row] = await tx
          .insert(books)
          .values({
            slug: book.slug,
            title: book.title,
            titleAr: book.titleAr,
            source: book.source,
            license: book.license,
          })
          .onConflictDoUpdate({
            target: books.slug,
            set: {
              title: book.title,
              titleAr: book.titleAr,
              source: book.source,
              license: book.license,
              updatedAt: sql`now()`,
            },
          })
          .returning({ id: books.id });
        if (!row) throw new Error(`upsert of book ${book.slug} returned nothing`);

        for (const s of book.sentences) {
          const [sentence] = await tx
            .insert(sentences)
            .values({ bookId: row.id, position: s.position, text: s.text, reference: s.reference })
            .onConflictDoUpdate({
              target: [sentences.bookId, sentences.position],
              set: { text: s.text, reference: s.reference, updatedAt: sql`now()` },
            })
            .returning({ id: sentences.id });
          if (!s.analysis || !sentence) continue;
          // Shared by every learner and kept in step with the file: a learner's own copy (made
          // by their first edit) lives in `analyses` and is never touched here.
          const graph = await loadExample(s.analysis, s.text);
          const starting = {
            graph,
            registryVersion: graph.registry.version,
            status: docStatus(graph),
            updatedAt: sql`now()`,
          };
          await tx
            .insert(startingAnalyses)
            .values({ sentenceId: sentence.id, ...starting })
            .onConflictDoUpdate({ target: startingAnalyses.sentenceId, set: starting });
        }
      });
      console.log(`seeded ${book.slug}: ${book.sentences.length} sentence(s)`);
    }
  } finally {
    await client.end();
  }
}

await main();
