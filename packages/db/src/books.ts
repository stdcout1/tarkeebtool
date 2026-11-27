/**
 * Importing books (docs/book-format.md). A book is a `tarkeeb-book/1` file, or a folder holding
 * `book.json` and its chapter files; core assembles it, and this module writes it.
 *
 * Positions are a sentence's identity: learners' analyses, notes and vocab marks point at the
 * sentence row of (book, position). So an import that would change the text at a position, or
 * drop a position, is refused when any learner has work there; nothing is silently re-attached.
 */
import { readFileSync } from 'node:fs';
import { readdir, readFile, stat } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import {
  type AssembledBook,
  type AssembleResult,
  assembleBook,
  checkIntegrity,
  docStatus,
  parseDoc,
} from '@tarkeeb/core';
import { and, count, eq, gt, inArray, notInArray, sql } from 'drizzle-orm';
import type { Database } from './client.ts';
import {
  analyses,
  analysisNotes,
  books,
  sentences,
  startingAnalyses,
  vocabOccurrences,
} from './schema.ts';

export const booksDir = new URL('../../../data/books/', import.meta.url).pathname;
/** Private books (copyrighted texts the user supplied; gitignored), seeded when present. */
export const privateBooksDir = new URL('../../../research/books/', import.meta.url).pathname;
const examplesDir = new URL('../../../docs/tarkib-spec/examples/', import.meta.url).pathname;

/** The books in a folder, by name: `*.json` files and sub-folders holding a `book.json`. */
export async function discoverBooks(dir: string): Promise<string[]> {
  const entries = await readdir(dir, { withFileTypes: true }).catch(() => []);
  const out: string[] = [];
  for (const e of entries.sort((a, b) => a.name.localeCompare(b.name))) {
    if (e.isFile() && e.name.endsWith('.json')) out.push(join(dir, e.name));
    else if (e.isDirectory()) {
      const book = join(dir, e.name, 'book.json');
      if (await stat(book).catch(() => null)) out.push(book);
    }
  }
  return out;
}

/** Reads and assembles a book: a book file, or a folder holding `book.json`. */
export async function loadBook(path: string): Promise<AssembleResult> {
  const file = (await stat(path)).isDirectory() ? join(path, 'book.json') : path;
  const json = JSON.parse(await readFile(file, 'utf8'));
  const folder = dirname(file);
  return assembleBook(json, (name) => JSON.parse(readFileSync(join(folder, name), 'utf8')));
}

export class BookIssues extends Error {
  readonly file: string;
  readonly issues: { path: string; message: string }[];
  constructor(file: string, issues: { path: string; message: string }[]) {
    super(
      `${file}: ${issues.length} problem(s)\n${issues.map((i) => `  ${i.path}: ${i.message}`).join('\n')}`,
    );
    this.file = file;
    this.issues = issues;
  }
}

/** Like `loadBook`, but throws the issues. */
export async function readBook(path: string): Promise<AssembledBook> {
  const r = await loadBook(path);
  if (!r.ok) throw new BookIssues(path, r.issues);
  return r.book;
}

/** Reads a spec example and checks it fits its sentence and passes the integrity invariants. */
async function loadExample(file: string, text: string) {
  const doc = parseDoc(JSON.parse(await readFile(join(examplesDir, file), 'utf8')));
  if (doc.source.text !== text) throw new Error(`${file}: its text is not the sentence text`);
  const errs = checkIntegrity(doc).filter((i) => i.severity === 'error');
  if (errs.length) throw new Error(`${file}: ${errs[0]?.code} ${errs[0]?.message}`);
  return doc;
}

type Tx = Parameters<Parameters<Database['transaction']>[0]>[0];
type Db = Database | Tx;

/** How much learners' work points at each of these sentences. */
export async function workOn(db: Db, sentenceIds: string[]) {
  const out = new Map<string, { analyses: number; notes: number; vocab: number }>();
  if (!sentenceIds.length) return out;
  const tally = async (
    table: typeof analyses | typeof analysisNotes | typeof vocabOccurrences,
    key: 'analyses' | 'notes' | 'vocab',
  ) => {
    const rows = await db
      .select({ id: table.sentenceId, n: count() })
      .from(table)
      .where(inArray(table.sentenceId, sentenceIds))
      .groupBy(table.sentenceId);
    for (const r of rows) {
      const w = out.get(r.id) ?? { analyses: 0, notes: 0, vocab: 0 };
      w[key] = r.n;
      out.set(r.id, w);
    }
  };
  await tally(analyses, 'analyses');
  await tally(analysisNotes, 'notes');
  await tally(vocabOccurrences, 'vocab');
  return out;
}

interface Blocked {
  position: number;
  was: string;
  now: string | null;
  work: string;
}

export class ImportBlocked extends Error {
  readonly slug: string;
  readonly blocked: Blocked[];
  constructor(slug: string, blocked: Blocked[]) {
    super(
      `${slug}: refusing to change ${blocked.length} sentence(s) that learners have work on ` +
        '(positions are identity: their analyses would point at different text)\n' +
        blocked
          .map(
            (b) =>
              `  ${b.position}: “${b.was}” → ${b.now === null ? '(removed)' : `“${b.now}”`} [${b.work}]`,
          )
          .join('\n'),
    );
    this.slug = slug;
    this.blocked = blocked;
  }
}

export interface ImportReport {
  slug: string;
  sentences: number;
  added: number;
  changed: number;
  removed: number;
  starting: number;
}

/** Writes an assembled book: its row, sentences and starting analyses, in one transaction. */
export async function importBook(db: Database, book: AssembledBook): Promise<ImportReport> {
  // Spec examples are read and checked before anything is written.
  const examples = new Map<number, Awaited<ReturnType<typeof loadExample>>>();
  for (const s of book.sentences)
    if (s.analysis) examples.set(s.position, await loadExample(s.analysis, s.text));

  return db.transaction(async (tx) => {
    const details = {
      title: book.title,
      titleAr: book.titleAr,
      shortTitle: book.shortTitle,
      author: book.author,
      source: book.source,
      license: book.license,
      sortOrder: book.sortOrder,
      contents: book.contents,
    };
    const [row] = await tx
      .insert(books)
      .values({ slug: book.slug, ...details })
      .onConflictDoUpdate({ target: books.slug, set: { ...details, updatedAt: sql`now()` } })
      .returning({ id: books.id });
    if (!row) throw new Error(`upsert of book ${book.slug} returned nothing`);

    const existing = await tx
      .select({ id: sentences.id, position: sentences.position, text: sentences.text })
      .from(sentences)
      .where(eq(sentences.bookId, row.id));
    const changed = existing.filter((e) => book.sentences[e.position - 1]?.text !== e.text);
    const work = await workOn(
      tx,
      changed.map((e) => e.id),
    );
    const blocked = changed
      .filter((e) => work.has(e.id))
      .map((e) => {
        const w = work.get(e.id);
        return {
          position: e.position,
          was: e.text,
          now: book.sentences[e.position - 1]?.text ?? null,
          work: `${w?.analyses} analyses, ${w?.notes} notes, ${w?.vocab} vocab marks`,
        };
      });
    if (blocked.length) throw new ImportBlocked(book.slug, blocked);

    const removed = await tx
      .delete(sentences)
      .where(and(eq(sentences.bookId, row.id), gt(sentences.position, book.sentences.length)))
      .returning({ id: sentences.id });

    let starting = 0;
    const withoutStart: string[] = [];
    for (const s of book.sentences) {
      const [sentence] = await tx
        .insert(sentences)
        .values({ bookId: row.id, position: s.position, text: s.text, reference: s.reference })
        .onConflictDoUpdate({
          target: [sentences.bookId, sentences.position],
          set: { text: s.text, reference: s.reference, updatedAt: sql`now()` },
        })
        .returning({ id: sentences.id });
      if (!sentence) throw new Error(`upsert of ${book.slug} sentence ${s.position} failed`);
      const graph = examples.get(s.position);
      if (!graph) {
        withoutStart.push(sentence.id);
        continue;
      }
      // Shared by every learner and kept in step with the file: a learner's own copy (made by
      // their first edit) lives in `analyses` and is never touched here.
      const values = {
        graph,
        registryVersion: graph.registry.version,
        status: docStatus(graph),
        updatedAt: sql`now()`,
      };
      await tx
        .insert(startingAnalyses)
        .values({ sentenceId: sentence.id, ...values })
        .onConflictDoUpdate({ target: startingAnalyses.sentenceId, set: values });
      starting++;
    }
    // A sentence that no longer names an example starts blank again.
    if (withoutStart.length)
      await tx.delete(startingAnalyses).where(inArray(startingAnalyses.sentenceId, withoutStart));

    return {
      slug: book.slug,
      sentences: book.sentences.length,
      added: Math.max(0, book.sentences.length - existing.length),
      changed: changed.length - removed.length,
      removed: removed.length,
      starting,
    };
  });
}

/**
 * Deletes books that no file names any more, unless a learner has work in them (then they stay,
 * and are reported). Returns what it did.
 */
export async function pruneBooks(db: Database, keep: string[]) {
  const gone = await db
    .select({ id: books.id, slug: books.slug })
    .from(books)
    .where(keep.length ? notInArray(books.slug, keep) : sql`true`);
  const pruned: string[] = [];
  const kept: string[] = [];
  for (const b of gone) {
    const ids = (
      await db.select({ id: sentences.id }).from(sentences).where(eq(sentences.bookId, b.id))
    ).map((r) => r.id);
    if ((await workOn(db, ids)).size) {
      kept.push(b.slug);
      continue;
    }
    await db.delete(books).where(eq(books.id, b.id));
    pruned.push(b.slug);
  }
  return { pruned, kept };
}
