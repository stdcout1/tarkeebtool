/**
 * Checks books without a database and prints their outlines:
 *
 *   npm run books:check                  every book in data/books
 *   npm run books:check -- <path> [...]  a book file or a folder holding book.json
 *
 * Exits 1 if any book has a problem (each is listed with its path in the book).
 */
import { resolve } from 'node:path';
import { bookMeta } from '@tarkeeb/core';
import { booksDir, discoverBooks, loadBook } from './books.ts';

const args = process.argv.slice(2);
const files = args.length
  ? args.map((p) => resolve(process.env.INIT_CWD ?? '.', p))
  : await discoverBooks(booksDir);
let failed = false;
for (const file of files) {
  const r = await loadBook(file);
  if (!r.ok) {
    failed = true;
    console.error(`✗ ${r.slug ?? file}: ${r.issues.length} problem(s)`);
    for (const i of r.issues) console.error(`  ${i.path}: ${i.message}`);
    continue;
  }
  const { contents } = r.book;
  console.log(
    `✓ ${r.book.slug} — ${r.book.title ?? r.book.titleAr}: ${bookMeta(contents, contents.total)}`,
  );
  for (const c of contents.chapters) {
    const sections = c.sections.length
      ? `, ${c.sections.length} ${contents.names.section.many}`
      : '';
    console.log(`  ${c.num ?? c.key} ${c.title ?? c.titleAr}: ${c.from}–${c.to}${sections}`);
    for (const s of c.sections)
      console.log(`    ${s.num ?? '—'} ${s.title ?? s.titleAr}: ${s.from}–${s.to}`);
  }
}
if (failed) process.exit(1);
