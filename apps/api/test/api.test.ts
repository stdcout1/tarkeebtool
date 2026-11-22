import { analyses, createDb } from '@tarkeeb/db';
import { eq } from 'drizzle-orm';
import { afterAll, describe, expect, it } from 'vitest';
import { createApp } from '../src/app.ts';

// Runs against the devenv Postgres (migrated + seeded). Skipped without DATABASE_URL.
describe.skipIf(!process.env.DATABASE_URL)('api', () => {
  const { db, client } = createDb();
  const app = createApp(db);
  afterAll(() => client.end());

  it('GET /api/health runs select 1', async () => {
    const res = await app.request('/api/health');
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true, db: 'up' });
  });

  it('GET /api/books lists the practice book', async () => {
    const res = await app.request('/api/books');
    const books = (await res.json()) as { slug: string; sentenceCount: number }[];
    expect(books.find((b) => b.slug === 'practice-sentences')?.sentenceCount).toBeGreaterThan(0);
  });

  it('GET a sentence by book and position', async () => {
    const res = await app.request('/api/books/practice-sentences/sentences/1');
    expect(res.status).toBe(200);
    const body = (await res.json()) as { sentence: { text: string }; total: number };
    expect(body.sentence.text).toBe('ذَهَبْتُ مِنَ البَيْتِ إِلَى المَسْجِدِ');
    expect(body.total).toBeGreaterThan(0);
  });

  it('404s unknown books and positions', async () => {
    expect((await app.request('/api/books/nope/sentences/1')).status).toBe(404);
    expect((await app.request('/api/books/practice-sentences/sentences/999')).status).toBe(404);
  });

  it('PUT with an invalid graph returns 400 and a readable error', async () => {
    const res = await app.request('/api/analyses/00000000-0000-4000-8000-000000000000', {
      method: 'PUT',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ schemaVersion: 2, sentence: '', words: 'x' }),
    });
    expect(res.status).toBe(400);
    const body = (await res.json()) as {
      error: string;
      message: string;
      issues: { path: string }[];
    };
    expect(body.error).toBe('Invalid analysis graph');
    expect(body.issues.map((i) => i.path)).toEqual(
      expect.arrayContaining(['schemaVersion', 'words', 'edges']),
    );
    expect(body.message).toContain('schemaVersion');
  });

  it('PUT then GET round-trips a valid graph', async () => {
    const s = (await (await app.request('/api/books/practice-sentences/sentences/1')).json()) as {
      sentence: { id: string; text: string };
    };
    const graph = {
      schemaVersion: 1,
      sentence: s.sentence.text,
      words: s.sentence.text.split(' ').map((text, i) => ({
        id: `w${i}`,
        kind: 'token',
        text,
        segments: [{ id: `s${i}`, text }],
      })),
      phrases: [],
      edges: [],
      notes: {},
    };
    const put = await app.request(`/api/analyses/${s.sentence.id}`, {
      method: 'PUT',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(graph),
    });
    expect(put.status).toBe(200);
    expect(((await put.json()) as { status: string }).status).toBe('not_started');

    const get = (await (await app.request(`/api/analyses/${s.sentence.id}`)).json()) as {
      graph: unknown;
    };
    // Stored as validated: fields the client left out get their defaults.
    expect(get.graph).toEqual({ ...graph, dismissed: [] });
    await db.delete(analyses).where(eq(analyses.sentenceId, s.sentence.id));
  });
});
