# Tarkeeb

[Tarkeeb](https://tarkeeb.nasirk.ca/) is a tool for analysing Arabic sentences by hand.
Split words, label their grammatical roles, and connect them to draw a dependency diagram.

## Mobile apps

Keep all Android and iOS documentation in [docs/mobile-app.md](docs/mobile-app.md).
It covers installation, device testing, manual builds, and releases to Google Play and the App Store.

## Set up your machine

Allow 30 minutes, mostly for one download (about 1 GB; 4 GB on disk). You need macOS, Linux, or Windows
with WSL2 (run everything inside WSL2). Only macOS on Apple silicon has been tried so far.

Nix installs everything else at the right versions, Node and Postgres included. Don't install those
yourself, and don't use Docker.

**Once per machine**

1. Install [Nix](https://github.com/NixOS/nix-installer), then open a new terminal:

   ```sh
   curl -sSfL https://channels.nixos.org/nix-latest/nix-installer | sh -s -- install --enable-flakes
   ```

2. Install Git and [direnv](https://direnv.net), which loads the project's tools when you enter its
   folder:

   ```sh
   nix profile add nixpkgs#git nixpkgs#direnv
   ```

3. Turn direnv on in your shell, then open a new terminal. For zsh, the default on macOS:

   ```sh
   echo 'eval "$(direnv hook zsh)"' >> ~/.zshrc
   ```

   For bash, use `direnv hook bash` and `~/.bashrc`.

**Get the app running**

```sh
git clone https://github.com/stdcout1/tarkeebtool.git
cd tarkeebtool
direnv allow          # downloads the tools the first time; ends with a line starting "node v24"
npm ci
devenv up -D          # starts Postgres, the API and the web app in the background
process-compose project is-ready --wait    # Postgres takes a few seconds the first time
npm run db:migrate    # creates the tables
npm run db:seed       # adds the books
```

Open <http://localhost:5173> and choose **Create account**. Pick any username (3 or more
letters or digits) and a password of at least 8 characters: the account exists only on your machine.
You should see the Library, with three books.

**Check that it works**

```sh
npm run e2e -w @tarkeeb/web -- e2e/smoke
```

This opens the Library, signs in and opens a line in a real browser, on a separate test database.
It should end with `2 passed`.

**Day to day**

- Start with `devenv up -D`; stop with `process-compose down`.
- After pulling, run `npm ci`, `npm run db:migrate` and `npm run db:seed` again. Your work is kept.
- All other commands, and how the code is organised, are in [CLAUDE.md](CLAUDE.md).

**If something goes wrong**

| What you see | What to do |
|---|---|
| `command not found: npm` or `devenv` | Run `direnv allow` in the project folder. If that isn't found either, repeat step 3 and open a new terminal. |
| `ignoring untrusted substituter` or `ignoring untrusted flake configuration setting` | Nothing. It's only a warning. |
| `ECONNREFUSED 127.0.0.1:5433` | Postgres is still starting, or stopped. Wait a few seconds, or run `devenv up -D`. |
| The page doesn't load, or something else | Read the logs: `process-compose process logs dev -n 50`, or `postgres` for the database's. Another program may be using port 5173, 8787 or 5433. |
| Phone tests in WebKit close at once on Linux | Nix's WebKit runs only on NixOS there. Leave those tests to the pull request's checks. |

## Access

| To do this | You need |
|---|---|
| Run the app and its tests | Nothing: this repository is public, and there are no secrets to ask for |
| Push branches and open pull requests | Write access to this repository, from Nasir ([@stdcout1](https://github.com/stdcout1)) |
| Change `master` | A pull request with the `coverage` and `e2e` checks passing. Write access isn't enough to merge it: the "Protect master" rules let only people with bypass permission update `master`. Ask Nasir to merge |
| Deploy | Nothing extra: **a merge to `master` deploys to production** ([docs/deployment.md](docs/deployment.md)) |
| Change the server, or read its logs and database | Nasir. Server changes are pull requests to [stdcout1/server](https://github.com/stdcout1/server) |
| Run the AI book pipeline (`npm run books:ai`) | Your own OpenRouter key, as `OR_API_KEY` in `.env` (never committed) |
