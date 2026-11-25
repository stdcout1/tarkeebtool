import type { Database } from '@tarkeeb/db';
import { Hono } from 'hono';
import { HTTPException } from 'hono/http-exception';
import { analysisRoutes } from './routes/analyses.ts';
import { bookRoutes } from './routes/books.ts';
import { healthRoutes } from './routes/health.ts';
import { termRoutes } from './routes/terms.ts';
import { vocabRoutes } from './routes/vocab.ts';

export function createApp(db: Database) {
  const app = new Hono()
    .basePath('/api')
    .route('/health', healthRoutes(db))
    .route('/books', bookRoutes(db))
    .route('/analyses', analysisRoutes(db))
    .route('/vocab', vocabRoutes(db))
    .route('/terms', termRoutes(db));

  app.notFound((c) => c.json({ error: 'Not found' }, 404));
  app.onError((err, c) => {
    if (err instanceof HTTPException) return err.getResponse();
    console.error(err);
    return c.json({ error: 'Internal server error' }, 500);
  });
  return app;
}

export type App = ReturnType<typeof createApp>;
