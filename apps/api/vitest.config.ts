import { defineConfig } from 'vitest/config';

// The API tests share one devenv database (and the same practice sentence), so run files serially.
export default defineConfig({ test: { fileParallelism: false } });
