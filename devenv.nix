{ pkgs, lib, config, inputs, ... }:
let
  # Match the system node (v24) so builds behave the same inside and outside the shell.
  nodejs = pkgs.nodejs_24;

  db = {
    name = "tarkeebtool";
    user = "tarkeebtool";
    password = "tarkeebtool";
    host = "127.0.0.1";
    # 5433 so it doesn't clash with other devenv postgres instances on 5432.
    port = 5433;
  };
in
{
  # https://devenv.sh/basics/
  env = {
    DATABASE_URL = "postgresql://${db.user}:${db.password}@${db.host}:${toString db.port}/${db.name}";
    PGUSER = db.user;
    PGPASSWORD = db.password;
    PGDATABASE = db.name;
    # PGHOST / PGPORT / PGDATA are exported by services.postgres.
  };

  # .env (secrets / overrides) is loaded by direnv in .envrc; devenv's dotenv
  # integration is not supported with the flake integration.

  # https://devenv.sh/packages/
  packages = [
    pkgs.git
    pkgs.pgweb

    # native addon toolchain (node-gyp) for any deps without prebuilt binaries
    pkgs.python3
    pkgs.gcc
    pkgs.gnumake
    pkgs.pkg-config
    pkgs.openssl
  ];

  # https://devenv.sh/languages/
  languages.javascript = {
    enable = true;
    package = nodejs;
    npm.enable = true;
  };
  languages.typescript.enable = true;

  # https://devenv.sh/services/
  services.postgres = {
    enable = true;
    package = pkgs.postgresql_17;
    listen_addresses = db.host;
    port = db.port;
    initialDatabases = [{
      name = db.name;
      user = db.user;
      pass = db.password;
    }];
  };

  # https://devenv.sh/processes/
  # processes.vite.exec = "npm run dev";

  enterShell = ''
    export PATH="$DEVENV_ROOT/node_modules/.bin:$PATH"
    echo "node $(node --version) | npm $(npm --version) | DATABASE_URL=$DATABASE_URL"
  '';

  # See full reference at https://devenv.sh/reference/options/
}
