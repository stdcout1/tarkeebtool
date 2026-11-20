import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { sql } from 'drizzle-orm';
import { z } from 'zod';
import { createDb } from './client.ts';
import { books, sentences } from './schema.ts';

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
      }),
    )
    .min(1),
});

const booksDir = new URL('../../../data/books/', import.meta.url).pathname;

async function main() {
  const { db, client } = createDb();
  try {
    const files = (await readdir(booksDir)).filter((f) => f.endsWith('.json')).sort();
    for (const file of files) {
      const book = BookFile.parse(JSON.parse(await readFile(join(booksDir, file), 'utf8')));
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
          await tx
            .insert(sentences)
            .values({ bookId: row.id, position: s.position, text: s.text, reference: s.reference })
            .onConflictDoUpdate({
              target: [sentences.bookId, sentences.position],
              set: { text: s.text, reference: s.reference, updatedAt: sql`now()` },
            });
        }
      });
      console.log(`seeded ${book.slug}: ${book.sentences.length} sentence(s)`);
    }
  } finally {
    await client.end();
  }
}

await main();
