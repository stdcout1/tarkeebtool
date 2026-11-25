---
name: tarkeeb-db
description: Use when changing the tarkeeb database — Drizzle schema in packages/db, migrations, the seed script, the DB connection/DATABASE_URL, or the devenv Postgres service.
---

# Tarkeeb database

Depth: `docs/HANDOFF.md` §8.

## Environment

- Postgres 17 comes from the NixOS **devenv** (`devenv.nix`, flake integration). No
  Docker, no second Postgres.
- `DATABASE_URL` is set by `env.DATABASE_URL` in `devenv.nix`
  (127.0.0.1:5433, db/user `tarkeebtool`). Read it from the environment only; never
  write it into any committed file.
- **ASK the user before editing `devenv.nix`, `devenv.yaml`, `flake.nix` or `.envrc`.**
- Start Postgres: `devenv up -D` (detached; the TUI needs a tty). Stop: `process-compose down`.
  Check: `psql "$DATABASE_URL" -c 'select version();'`.
- Don't put `PGUSER`/`PGDATABASE` back in devenv's `env`: devenv's first-run
  `initialDatabases` script would connect as the role it is creating and fail.
- `devenv up -D` also starts `npm run dev` (process `dev`) once Postgres is healthy.

## Drizzle workflow

1. Edit `packages/db/src/schema.ts`.
2. `npm run db:generate` → review the generated SQL in `packages/db/migrations/`.
3. `npm run db:migrate`.
4. Commit the migration (SQL + `meta/`).

- **Never edit an applied migration.** Write a new one.
- `drizzle-kit push` only on a throwaway local database.
- `drizzle.config.ts` and `src/client.ts` fail with a clear message if `DATABASE_URL`
  is missing.

## Tables (summary)

UUID PKs (`gen_random_uuid()`), `created_at`/`updated_at timestamptz` everywhere.

- `books` (slug unique, title, title_ar, source, license)
- `sentences` (book_id → books, position, text, reference; unique(book_id, position))
- `analyses` (sentence_id unique → sentences, graph jsonb = the tarkīb spec `AnalysisDoc`,
  schema_version 2, registry_version = `doc.registry.version`, status check in
  not_started|in_progress|complete). jsonb reorders keys: round trips are value-equal.
- `vocab_isms`, `vocab_verbs` (form_kind simple ⇒ simple_pattern 1–6 & complex_form null;
  complex ⇒ reverse, complex_form 2–10), `vocab_particles`
- `vocab_occurrences` (sentence_id, segment_id text — it holds the part's **leaf node id**,
  name kept to avoid a rename migration; exactly one of ism_id/verb_id/particle_id; index on each
  FK). It is also the source of the editor's "in a vocab bank" marks.

The PUT validates the document with core: I8 (`checkSchema`) and I1–I7 (`checkIntegrity`) block
a save with a readable 400; grammar never does (advisories are not stored).

## Seed

`npm run db:seed` runs `packages/db/src/seed.ts`. It must be **idempotent** (upsert by
book slug and (book_id, position)). A sentence may name a spec example (`"analysis":
"ex01.json"`): it is inserted only if the sentence has no analysis yet (never overwrites). Sources: `data/books/*.json` (committed)
(Qiṣaṣ story 1, the sample text, included) and `research/books/*.json` (private, gitignored;
read when present). Any Arabic text is allowed (user, 2026-11-25), Qur'anic quotations included; say
where it came from in `books.source`/`license`. Every sentence must pass core's
`checkImportText` (gap G31) or the seed fails: never import from a PDF text layer — transcribe
from the page images or use a clean source file.

## Test database

`tarkeebtool_test` on the same devenv Postgres (`TEST_DATABASE_URL`). The API tests and e2e use it;
`npm run reset-test -w @tarkeeb/db` empties analyses and vocab and refuses any database whose name
doesn't end in `_test`. devenv only creates it on a fresh data dir; on an existing one run
`createdb -U $USER -h 127.0.0.1 -p 5433 -O tarkeebtool tarkeebtool_test`, then migrate and seed it
with `DATABASE_URL=$TEST_DATABASE_URL`. A new migration must be applied to both databases.
