/** The learner every spec runs as (e2e/auth.setup.ts signs them up; the global setup freed the name). */
export const LEARNER = { username: 'e2e_learner', password: 'e2e learner password' };

/** Their signed-in browser state (gitignored). */
export const LEARNER_STATE = new URL('./.auth/learner.json', import.meta.url).pathname;
