import { serve } from '@hono/node-server';
import { createDb } from '@tarkeeb/db';
import { createApp } from './app.ts';

const port = Number(process.env.API_PORT ?? 8787);
const { db, client } = createDb();
const app = createApp(db);

const server = serve({ fetch: app.fetch, port }, (info) => {
  console.log(`api listening on http://localhost:${info.port}`);
});

for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.on(signal, () => {
    server.close();
    void client.end().finally(() => process.exit(0));
  });
}
