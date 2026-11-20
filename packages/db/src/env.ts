export function databaseUrl(): string {
  const url = process.env.DATABASE_URL;
  if (!url) {
    throw new Error(
      'DATABASE_URL is not set. It is provided by the devenv shell (devenv.nix `env.DATABASE_URL`); ' +
        'run commands inside `devenv shell` or with direnv loaded.',
    );
  }
  return url;
}
