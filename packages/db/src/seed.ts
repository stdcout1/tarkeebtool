/**
 * Imports every book in data/books (and research/books, private and gitignored, when present):
 * `*.json` files and folders holding a `book.json` (docs/book-format.md). Idempotent. A book that
 * fails its checks stops the seed before anything of it is written. Afterwards, books no file
 * names any more are removed, unless a learner has work in them.
 */
import {
  booksDir,
  discoverBooks,
  importBook,
  privateBooksDir,
  pruneBooks,
  readBook,
} from './books.ts';
import { createDb } from './client.ts';

const { db, client } = createDb();
try {
  const files = [...(await discoverBooks(booksDir)), ...(await discoverBooks(privateBooksDir))];
  // Check every book before writing any.
  const all = [];
  for (const file of files) all.push(await readBook(file));
  for (const book of all) {
    const r = await importBook(db, book);
    const what = [
      r.added && `${r.added} new`,
      r.changed && `${r.changed} changed`,
      r.removed && `${r.removed} removed`,
      r.starting && `${r.starting} starting analyses`,
    ].filter(Boolean);
    console.log(
      `seeded ${r.slug}: ${r.sentences} sentence(s)${what.length ? ` (${what.join(', ')})` : ''}`,
    );
  }
  const { pruned, kept } = await pruneBooks(
    db,
    all.map((b) => b.slug),
  );
  for (const slug of pruned)
    console.log(`removed ${slug}: no file names it and no one has work in it`);
  for (const slug of kept)
    console.warn(`kept ${slug}: no file names it any more, but learners have work in it`);
} finally {
  await client.end();
}
