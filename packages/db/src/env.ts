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

/** The OpenRouter key for the AI book pipeline (npm run books:ai), from the gitignored .env. */
export function openRouterKey(): string {
  const key = process.env.OR_API_KEY;
  if (!key) {
    throw new Error(
      'OR_API_KEY is not set. Put it in the gitignored .env (direnv loads it through .envrc), ' +
        'or export it in your shell.',
    );
  }
  return key;
}
