import { getTableName, is, sql } from 'drizzle-orm';
import { getTableConfig, PgTable } from 'drizzle-orm/pg-core';
import { describe, expect, it } from 'vitest';
import example from '../../../docs/tarkib-spec/examples/ex01.json';
import { booksDir, discoverBooks, importBook, pruneBooks, readBook } from '../src/books.ts';
import type { Database } from '../src/client.ts';
import * as tables from '../src/schema.ts';
import { migrateRange, scratchDatabase } from './scratch.ts';

const scratch = scratchDatabase();

type Row = Record<string, unknown>;
const rowsOf = async (db: Database, table: string) =>
  (await db.execute(
    sql`select to_jsonb(t) as row from ${sql.identifier(table)} t order by to_jsonb(t)::text`,
  )) as unknown as { row: Row }[];

/** Every table before migration 0011. */
const BEFORE = [
  'analyses',
  'analysis_notes',
  'analysis_ops',
  'books',
  'reading_positions',
  'sentences',
  'sessions',
  'starting_analyses',
  'user_terms',
  'users',
  'vocab_isms',
  'vocab_occurrences',
  'vocab_particles',
  'vocab_verbs',
];

/** Today's seed (data/books), written the way the tables were before 0011. */
async function seedBefore(db: Database) {
  const files = await discoverBooks(booksDir);
  const all = await Promise.all(files.map(readBook));
  for (const b of all) {
    await db.execute(sql`
      insert into books (slug, title, title_ar, short_title, author, source, license, sort_order, contents)
      values (${b.slug}, ${b.title}, ${b.titleAr}, ${b.shortTitle}, ${b.author}, ${b.source},
        ${b.license}, ${b.sortOrder}, ${JSON.stringify(b.contents)}::jsonb)`);
    for (const s of b.sentences) {
      await db.execute(sql`
        insert into sentences (book_id, position, text, reference)
        select id, ${s.position}, ${s.text}, ${s.reference} from books where slug = ${b.slug}`);
      if (s.analysis)
        await db.execute(sql`
          insert into starting_analyses (sentence_id, graph, registry_version, status)
          select s.id, ${JSON.stringify(example)}::jsonb, 'old', 'complete'
          from sentences s join books b on b.id = s.book_id
          where b.slug = ${b.slug} and s.position = ${s.position}`);
    }
  }
  return all;
}

/** Made-up work in every table a learner writes to, with every column that can be set filled. */
async function workBefore(db: Database) {
  const graph = JSON.stringify(example);
  const statements = [
    sql`insert into users (username, password_hash) values ('Learner_One', 'scrypt$1'), ('two', 'scrypt$2')`,
    sql`insert into users (username, password_hash) values (null, null)`,
    sql`insert into sessions (id, user_id, expires_at)
      select 'hash of ' || username, id, now() + interval '1 day' from users where username is not null`,
    sql`insert into reading_positions (user_id, book_id, position)
      select u.id, b.id, 2 from users u cross join books b`,
    sql`insert into analyses (user_id, sentence_id, graph, schema_version, registry_version, status)
      select u.id, s.id, ${graph}::jsonb, 2, '0.4', 'in_progress' from users u cross join sentences s
      where s.position <= 2`,
    sql`insert into analysis_ops (analysis_id, seq, kind, op, inverse)
      select id, 1, 'do', '{"op": 1}', '{"op": 2}' from analyses`,
    sql`insert into analysis_notes (user_id, sentence_id, node_id, text, highlight)
      select user_id, sentence_id, 'n1', 'a note', true from analyses`,
    sql`insert into user_terms (user_id, id, kind, ar, en, parents)
      select id, 'user/role/mine', 'role', 'دور', 'mine', '{cx/a}' from users`,
    sql`insert into vocab_isms (user_id, singular, sound_plurals, broken_plurals, english, root, facts, note)
      select id, 'بَيْتٌ', '{}', '{بُيُوتٌ}', 'house', '{ب,ي,ت}', '{"attr/gender": "m"}', 'n' from users`,
    sql`insert into vocab_verbs (user_id, past, present, masdars, english, root)
      select id, 'كَتَبَ', 'يَكْتُبُ', '{كِتَابَةٌ}', 'to write', '{ك,ت,ب}' from users`,
    sql`insert into vocab_particles (user_id, particle, meaning) select id, 'فِي', 'in' from users`,
    sql`insert into vocab_occurrences (user_id, sentence_id, segment_id, ism_id)
      select i.user_id, a.sentence_id, 's1', i.id from vocab_isms i join analyses a using (user_id)`,
  ];
  for (const statement of statements) await db.execute(statement);
}

describe('migration 0011', () => {
  it('keeps every row of a database with today’s books and learners’ work', async () => {
    const db = scratch();
    await migrateRange(db, 0, 10);
    const books = await seedBefore(db);
    await workBefore(db);

    const before = new Map<string, Row[]>();
    for (const table of BEFORE) {
      const rows = (await rowsOf(db, table)).map((r) => r.row);
      expect(rows.length, `${table} has rows to lose`).toBeGreaterThan(0);
      before.set(table, rows);
    }

    await migrateRange(db, 11);

    for (const [table, old] of before) {
      const now = await rowsOf(db, table === 'starting_analyses' ? 'worked_answers' : table);
      // Only the columns the table had before: every one must be there with the same value.
      const columns = Object.keys(old[0] as Row);
      const kept = now.map(({ row }) => Object.fromEntries(columns.map((c) => [c, row[c]])));
      const byText = (rows: Row[]) =>
        rows.map((r) => JSON.stringify(columns.map((c) => r[c]))).sort();
      expect(byText(kept), table).toEqual(byText(old));
    }

    // Accounts from before start with no email, no special rights and default settings.
    const accounts = await db.select().from(tables.users);
    for (const u of accounts)
      expect(u).toMatchObject({ email: null, isSuperAdmin: false, settings: {} });

    // The deploy seeds right after it migrates: no sentence changes, and nothing is pruned.
    const ids = (await rowsOf(db, 'sentences')).map(({ row }) => row.id);
    for (const book of books) {
      expect(await importBook(db, book)).toMatchObject({ added: 0, changed: 0, removed: 0 });
    }
    expect(
      await pruneBooks(
        db,
        books.map((b) => b.slug),
      ),
    ).toEqual({ pruned: [], kept: [] });
    expect(new Set((await rowsOf(db, 'sentences')).map(({ row }) => row.id))).toEqual(new Set(ids));
  }, 60_000);

  it('makes the tables the schema describes: same columns, types, checks, keys and indexes', async () => {
    const db = scratch();
    const described = Object.values(tables).filter((t) => is(t, PgTable));
    const actual = (await db.execute(sql`
      select table_name from information_schema.tables where table_schema = 'public'
    `)) as unknown as { table_name: string }[];
    expect(actual.map((t) => t.table_name).sort()).toEqual(described.map(getTableName).sort());
    expect(described).toHaveLength(36);

    for (const table of described) {
      const config = getTableConfig(table);
      const columns = (await db.execute(sql`
        select a.attname as name, format_type(a.atttypid, a.atttypmod) as type, a.attnotnull as "notNull"
        from pg_attribute a where a.attrelid = ${config.name}::regclass and a.attnum > 0 and not a.attisdropped
      `)) as unknown as { name: string; type: string; notNull: boolean }[];
      const byName = (a: { name: string }, b: { name: string }) => (a.name < b.name ? -1 : 1);
      // A primary key's columns are never null, whether or not the schema says so again.
      const keys = new Set(config.primaryKeys.flatMap((k) => k.columns.map((c) => c.name)));
      expect([...columns].sort(byName), config.name).toEqual(
        config.columns
          .map((c) => ({
            name: c.name,
            type: c.getSQLType(),
            notNull: c.notNull || c.primary || keys.has(c.name),
          }))
          .sort(byName),
      );
      const names = (await db.execute(sql`
        select conname as name from pg_constraint
        where conrelid = ${config.name}::regclass and contype in ('c', 'u', 'f')
        union select indexrelid::regclass::text from pg_index where indrelid = ${config.name}::regclass
      `)) as unknown as { name: string }[];
      const found = names.map((n) => n.name);
      for (const name of [
        ...config.checks.map((c) => c.name),
        ...config.uniqueConstraints.map((c) => c.getName()),
        ...config.foreignKeys.map((k) => k.getName()),
        ...config.indexes.map((i) => i.config.name),
      ]) {
        expect(found, config.name).toContain(name);
      }
    }
  });

  it('has an index starting with every link column', async () => {
    const missing = (await scratch().execute(sql`
      select c.conrelid::regclass::text || '.' || a.attname as link
      from pg_constraint c
      join pg_attribute a on a.attrelid = c.conrelid and a.attnum = c.conkey[1]
      where c.contype = 'f' and c.connamespace = 'public'::regnamespace
        and not exists (
          select 1 from pg_index i where i.indrelid = c.conrelid and i.indkey[0] = c.conkey[1])
    `)) as unknown as { link: string }[];
    // Tables from before 0011, left as they are.
    expect(missing.map((m) => m.link).sort()).toEqual([
      'analyses.sentence_id',
      'analysis_notes.sentence_id',
      'reading_positions.book_id',
      'vocab_occurrences.user_id',
    ]);
  });
});
