# Deployment

Tarkeeb runs on the NixOS server `mc.nasirk.ca`, at **https://tarkeeb.nasirk.ca**. The server is
the flake [`stdcout1/server`](https://github.com/stdcout1/server) (deployed with deploy-rs). That
repo takes this one as a flake input, the same way qmovie is deployed.

## How a push becomes a deploy

1. A push to `master` here runs `.github/workflows/deploy.yml`:
   - The `test` job runs `npm ci`, `npm run lint`, `npm run typecheck` and `npm test`. It uses
     Node 24 and Postgres 17 from this flake's nixpkgs (the same as devenv), plus a throwaway
     `tarkeebtool_test` database on the runner for the API tests.
   - Alongside it, the `browser-tests` job runs the e2e suite, desktop and phones
     (`.github/workflows/e2e.yml`, the same one pull requests use). It is split into six parts,
     each on its own runner with its own database.
   - The deploy starts only if both pass.
   - `nix build .#tarkeeb` builds the package (`nix/package.nix`). This step fails, before the
     server is touched, on a stale `npmDepsHash`, a type error in the web app or a broken Vite
     build.
   - It checks out `stdcout1/server` and runs `nix flake update tarkeeb`, then pushes `flake.lock`
     to the server's `master`. It retries when qmovie's workflow pushed first.
2. That push runs the server's workflow. It builds the whole NixOS system (Cachix
   `nasirserver`) and activates it on `mc.nasirk.ca` with `deploy-rs .#server`. Only one deploy
   runs at a time.
3. On the server:
   - `tarkeeb.service` restarts on the new build. Before the API starts, it runs the pending
     migrations, then the seed (`data/books`).
   - nginx serves the new static files.
   - If the start fails, the activation fails and deploy-rs rolls back to the previous generation.
     A start fails when a migration breaks, or when the seed refuses to change a sentence a
     learner has worked on (see "Positions are identity" in `docs/book-format.md`).

## What runs where

The server side lives in `apps/tarkeeb.nix` in the server repo.

| | |
|---|---|
| `https://tarkeeb.nasirk.ca/` | the web app (`share/tarkeeb/web`, the built `apps/web/dist`); unknown paths get `index.html` |
| `/api/` | proxied to `tarkeeb-api` on `127.0.0.1:3002` (not reachable from outside) |
| `/graph/` | the grammar-registry SVGs (`npm run graph`, Amiri embedded), opening on `overview.svg` |
| `/grammar` | the interactive Grammar map: a page of the web app (so served by the `index.html` fallback), public; its layout engine (elkjs) runs in a web worker from the app's assets |
| Database | Postgres 16, database and role `tarkeeb`, over the Unix socket (no password) |
| Secrets | none: sessions are random tokens stored hashed, and `DATABASE_URL` holds no password |

The package (`nix build .#tarkeeb`, built with this flake's nixpkgs and Node 24, the same as
devenv) contains:

- `bin/tarkeeb-api`, `bin/tarkeeb-migrate` and `bin/tarkeeb-seed`. These run the TypeScript
  sources through tsx, as `npm start` does. Nothing is compiled to JS.
- `lib/tarkeeb`: the source tree with production `node_modules` only.
- `share/tarkeeb/web` and `share/tarkeeb/grammar-graph`.

Production migrates with drizzle-orm's migrator (`packages/db/src/migrate.ts`,
`npm run migrate:deploy -w @tarkeeb/db`). It uses the same journal table as `npm run db:migrate`.

## Setting it up (once)

1. **DNS**: add an A record for `tarkeeb.nasirk.ca` pointing at the server's IP. Do this
   **before** the first deploy: if the ACME certificate can't be issued, the activation fails and
   rolls back.
2. **Secrets** in this repo (Settings → Secrets and variables → Actions):
   - `DEPLOY_PAT`: a token with `contents: write` on `stdcout1/server`. qmovie's token works.
   - `CACHIX_AUTH_TOKEN` (optional): pushes the build to the `nasirserver` cache, so the server's
     workflow doesn't build it again.
3. **First rollout.** The server can't point at a package that isn't on GitHub yet, so:
   1. Merge into `master` here and push. The workflow fails at the bump step, because server
      `master` has no `tarkeeb` input yet. This is expected, once. (The first rollout, run
      27 Nov 2026, predates this check: there the step passed without doing anything.)
   2. In the server clone, on the branch with the tarkeeb commit: run `nix flake update tarkeeb`,
      commit `flake.lock`, merge into `master` and push. The server's workflow deploys.
   3. From then on, every push here deploys itself.

Sign-up is open: anyone who reaches the site can make an account.

## Day to day

- **Deps changed** (`package-lock.json`): refresh `npmDepsHash` in `nix/package.nix` with
  `nix run --inputs-from . nixpkgs#prefetch-npm-deps -- package-lock.json`. CI fails on a stale
  hash before anything reaches the server.
- **New files**: the flake sees only files git tracks, so `git add` them before `nix build`.
- **What's new**: a push with a change learners will notice adds an entry at the top of
  `apps/web/src/whats-new/deploys.ts`, in the same commit: an `id` (the date, `-2`, `-3`… for a
  later deploy that day; never changed once deployed), the date, a title and plain-language
  changes (added / improved / fixed). CI-only or internal pushes add nothing. A test checks the
  ids, dates and order.
- **Build and try it locally**: run `nix build .#tarkeeb`. Then run `result/bin/tarkeeb-migrate`,
  `result/bin/tarkeeb-seed` and `API_HOST=127.0.0.1 result/bin/tarkeeb-api`, with
  `DATABASE_URL` and `API_PORT` from your shell. The static files are under `result/share/tarkeeb/`.
- **On the server**:
  - logs: `journalctl -u tarkeeb -f`
  - status: `systemctl status tarkeeb`
  - database: `sudo -u tarkeeb psql tarkeeb`
- **Deploy without a code change**: re-run the workflow (Actions → deploy → Run workflow).
- **Server changes** (vhost, unit, ports): edit `apps/tarkeeb.nix` in the server repo and push
  to its `master`.
