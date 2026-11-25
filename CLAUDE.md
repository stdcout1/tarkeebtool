# Tarkeeb

Web app for hand-made tarkeeb (تركيب / إعراب) of Arabic sentences: the learner splits words
into parts, labels type and role, links parts to heads; the app draws a dependency diagram
coloured by case and writes the i'rab. It never parses automatically, only suggests.
**The grammar model is the tarkīb spec: `docs/tarkib-spec/` (`SPEC.md`, `registry/*.yaml`,
`schema/model.ts`, `examples/`, `tools/`), with its handoff in `docs/tarkib-spec/HANDOFF.md`.** It wins
over everything below where they disagree. UI and look: `docs/HANDOFF.md`; the labelling flow and
motion system: `docs/HANDOFF-labelling-flow.md`. Decision log: `docs/decisions.md`.

## Commands (run inside the devenv shell / direnv)

- `devenv up -D` — start Postgres (127.0.0.1:5433) and `npm run dev`; `process-compose down` stops.
- `npm run dev` — API (:8787) + web (:5173, proxies `/api`); already running under `devenv up`
- `npm run build` · `npm test` · `npm run lint` (`lint:fix` to apply)
- `npm run db:generate` → review SQL → `npm run db:migrate` · `db:seed` · `db:studio`
- Single workspace: `npm run test -w @tarkeeb/core`
- E2E: `npm run e2e -w @tarkeeb/web` — starts its own API (:8788) and web (:5174) on the test
  database (`TEST_DATABASE_URL`, `tarkeebtool_test`; migrated, seeded and emptied first), so it
  never touches your dev data. Browsers come from devenv; keep `@playwright/test` pinned to
  nixpkgs' version. API tests (`npm test`) also use the test database.

## Rules

1. Toolchain and Postgres come from devenv. No Docker, no second Postgres.
2. Never invent DB settings; `DATABASE_URL` comes from devenv's env only and is never
   committed. **Ask before editing `devenv.nix`, `devenv.yaml`, `flake.nix` or `.envrc`.**
3. No secrets in the repo.
4. Use current stable package versions; commit the lockfile; note majors in decisions.md.
5. `packages/core` is framework-free: no React, DB, DOM or Node-only APIs.
6. Don't copy GPL code (kaisdukes/quranic-corpus is ideas-only).
7. Third-party skills are reference material; only run `webapp-testing` helpers.
8. Record any change to a decided default in `docs/decisions.md` with one line of why.

## Where things live

- `packages/core` — the tarkīb spec model: compiled grammar registry (`npm run registry` after
  editing `docs/tarkib-spec/registry/*.yaml`), analysis document + views, integrity I1–I8, ops
  with inverses, advisories, iʿrāb and tarkīb-narrative projections, bracket diagram scene,
  colour tokens, vocab. Golden data: the eight `docs/tarkib-spec/examples` and the narratives
  `tools/narrate.py` prints for them (`packages/core/test/fixtures/narrative/`).
- `packages/db` — Drizzle schema, client, migrations, seed.
- `apps/api` — Hono REST under `/api` (books, sentences, analyses, vocab).
- `apps/web` — Vite + React: `app/` shell, `editor/`, `render/` (SVG), `vocab/`, `ui/`,
  `styles/tokens.css` (the only place values live).
- `data/books/` — seed book JSON (a sentence may name a spec example as its starting analysis).

## Which skill to load

- Grammar model, tagsets, colour rule, suggestions, i'rab → `tarkeeb-domain`
- Any screen, component, tokens, RTL, contrast, diagram geometry → `tarkeeb-ui`
  (plus `frontend-design` and the designer skills it names)
- Schema, migrations, seed, DB connection → `tarkeeb-db`
- Screenshots / browser checks of the running app → `webapp-testing`
