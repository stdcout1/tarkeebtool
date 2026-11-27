/**
 * Writes the JSON Schemas of the structured book format (docs/book-format/*.schema.json) from
 * the Zod objects in src/books/format.ts, for import pipelines written in other languages.
 *
 *   node packages/core/scripts/book-schema.ts          write the schemas
 *   node packages/core/scripts/book-schema.ts --check  exit 1 if they are out of date
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { z } from 'zod';
import { BOOK_FORMAT, BookFile, CHAPTER_FORMAT, ChapterFile } from '../src/books/format.ts';

const here = dirname(fileURLToPath(import.meta.url));
export const schemaDir = join(here, '../../../docs/book-format');

/** File name → schema object. */
export function schemas(): Record<string, unknown> {
  const make = (schema: z.ZodType, id: string, title: string) => ({
    ...z.toJSONSchema(schema, { target: 'draft-2020-12' }),
    $id: id,
    title,
  });
  return {
    'book.schema.json': make(BookFile, 'book.schema.json', BOOK_FORMAT),
    'chapter.schema.json': make(ChapterFile, 'chapter.schema.json', CHAPTER_FORMAT),
  };
}

function main() {
  const check = process.argv.includes('--check');
  let stale = false;
  for (const [name, schema] of Object.entries(schemas())) {
    const file = join(schemaDir, name);
    const text = `${JSON.stringify(schema, null, 2)}\n`;
    if (check) {
      const same =
        existsSync(file) &&
        JSON.stringify(JSON.parse(readFileSync(file, 'utf8'))) === JSON.stringify(schema);
      if (!same) {
        console.error(`${name} is out of date: run npm run book-schema`);
        stale = true;
      }
    } else {
      mkdirSync(schemaDir, { recursive: true });
      writeFileSync(file, text);
      console.log(`wrote docs/book-format/${name}`);
    }
  }
  if (stale) process.exit(1);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) main();
