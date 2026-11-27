/**
 * Imports one book into the database named by DATABASE_URL, for an import pipeline:
 *
 *   npm run db:import -- data/books/qisas            a folder holding book.json
 *   npm run db:import -- path/to/book.json           a single-file book
 *
 * The book is checked first (docs/book-format.md); nothing is written if it has any problem, or
 * if it would change a sentence a learner has work on.
 */
import { resolve } from 'node:path';
import { importBook, readBook } from './books.ts';
import { createDb } from './client.ts';

const paths = process.argv.slice(2);
if (!paths.length) {
  console.error('usage: npm run db:import -- <book.json | folder> [...]');
  process.exit(2);
}
const { db, client } = createDb();
try {
  for (const p of paths) {
    const r = await importBook(db, await readBook(resolve(process.env.INIT_CWD ?? '.', p)));
    console.log(
      `imported ${r.slug}: ${r.sentences} sentence(s), ${r.added} new, ${r.changed} changed, ${r.removed} removed`,
    );
  }
} finally {
  await client.end();
}
