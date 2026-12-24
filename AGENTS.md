# Development rules

**Before doing anything, open and read [CLAUDE.md](CLAUDE.md).** It has the commands, the
architecture and the rules for the code itself, and some coding agents load only this file.

These rules are for everyone who changes this repository: engineers and coding agents.

## Source of truth

The plan for merging our three Arabic tools lives in one shared doc (ask the team for access):
**[Merging our three Arabic tools into one](https://claude.ai/artifact/SEv2mMjGe9gLAec4SGgbet)**

| Tab | What it settles |
|---|---|
| Work by page | The tickets: scope, owner, dependencies, "Done when" and the tests each one needs |
| Navigation and features | Every page and its address |
| Feature details | What each feature does, and who may do what |
| Database schema | Every table and column |
| API contract | Every endpoint, who may call it, and its errors |

For how Tarkeeb works today, the documents named in `CLAUDE.md` win. If the doc and the code
disagree, or a ticket is unclear, ask the ticket's owner. Don't guess.

## Working on a ticket

1. Check that the tickets it depends on are merged, and that it is yours or its owner agreed.
2. Find its GitHub issue: the title ends with the ticket ID, such as `(F2)`. If there is none, open
   one with the Ticket template. Link it in the ticket's title cell and set the ticket's status in
   the doc.
3. Branch from the latest `master`, one branch per ticket: `git fetch origin`, then
   `git switch -c f2-database-migration --no-track origin/master`.
4. Build only what the ticket covers. Note anything else you find in an issue.
5. Write the tests the ticket names, and run the checks below.
6. Open a pull request that closes the issue (`Closes #2`), with **evidence that it works**: test
   output, and screenshots or a recording for anything people see.
7. If you built something different from the plan, update the ticket and the doc tab it affects at
   the same time.

## Pull requests

- The title starts with the ticket ID: `F2: Add the new tables`. Work that has an issue but no
  ticket, such as a bug, uses the issue number: `#51: Split وَكَانَ into two words`. GitHub's
  own `Revert "…"` titles are fine too. CI checks this.
- Another engineer reviews every pull request. When it touches a feature from the notebook, the map
  or Tarkeeb, that tool's expert reviews it: Sameen (notebook), Danyal (map), Nasir (Tarkeeb).
- **A merge to `master` deploys to production.** Merge only with a review and green checks. Coding
  agents never merge, and never push to `master`.

## Checks

Run these before opening a pull request. The `pr` workflow runs them again, with the Python and
shell suites and `coverage:check`, which makes sure every source file is counted.

```sh
npm run lint
npm run typecheck
npm run coverage               # unit and API tests; every file stays at 100%
npm run e2e -w @tarkeeb/web    # desktop and phone browsers
```

Never skip, delete or loosen a test to get a green run. If a test is wrong, say why in the pull
request.

## Data and privacy

This repository is public.

- Never commit class notes, or a copy of the notebook's or the map's data. Importers read the real
  files from a gitignored folder.
- Never use class notes, real learners' data, or copies of the notebook's or the map's data in tests.
  The books already in this repository are fine.
- Never commit secrets, real email addresses or anything from the production database.
- Content nobody has checked is shown as unverified. Never mark something as checked by the sheikh
  unless the sheikh approved it.

## API and database

- Requests and responses match the API contract. Their zod schemas live in `packages/core`, and the
  API and the web app both use them.
- The API decides what each role may do. Hiding a button is not access control.
- Never edit a migration that has been merged; add a new one. Existing learners' work must survive
  every migration.
- Ask before changing `devenv.nix`, `flake.nix`, `.envrc` or the server setup. Nasir reviews
  server changes.
