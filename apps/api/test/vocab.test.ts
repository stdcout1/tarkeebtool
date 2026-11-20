import { analyses, createDb } from '@tarkeeb/db';
import { eq } from 'drizzle-orm';
import { afterAll, describe, expect, it } from 'vitest';
import { createApp } from '../src/app.ts';

describe.skipIf(!process.env.DATABASE_URL)('vocab api', () => {
  const { db, client } = createDb();
  const app = createApp(db);
  afterAll(() => client.end());

  const json = (method: string, body: unknown) => ({
    method,
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });

  it('files a verb, shows where it was seen, and clears the mark on delete', async () => {
    const s = (await (await app.request('/api/books/practice-sentences/sentences/1')).json()) as {
      sentence: { id: string; text: string };
    };
    const sentenceId = s.sentence.id;
    const words = s.sentence.text.split(' ');
    const graph = {
      schemaVersion: 1,
      sentence: s.sentence.text,
      words: words.map((text, i) => ({
        id: `w${i}`,
        kind: 'token',
        text,
        segments: [{ id: `s${i}`, text }],
      })),
      phrases: [],
      edges: [],
      notes: {} as Record<string, unknown>,
    };

    const before = (await (await app.request('/api/vocab/counts')).json()) as { verbs: number };
    const created = await app.request(
      '/api/vocab/verbs',
      json('POST', {
        entry: {
          past: 'ذَهَبَ',
          present: 'يَذْهَبُ',
          masdars: ['ذَهَاب'],
          english: 'to go',
          root: ['ذ', 'ه', 'ب'],
          formKind: 'simple',
          simplePattern: 3,
        },
        occurrence: { sentenceId, segmentId: 's0' },
      }),
    );
    expect(created.status).toBe(201);
    const { id } = (await created.json()) as { id: string };

    graph.notes.s0 = { bank: 'fil', entryId: id };
    expect((await app.request(`/api/analyses/${sentenceId}`, json('PUT', graph))).status).toBe(200);

    const list = (await (await app.request('/api/vocab/verbs')).json()) as {
      id: string;
      entry: { past: string };
      seenIn: { wordIndex: number; bookTitle: string }[];
    }[];
    const mine = list.find((e) => e.id === id);
    expect(mine?.entry.past).toBe('ذَهَبَ');
    expect(mine?.seenIn).toEqual([
      expect.objectContaining({ wordIndex: 0, bookTitle: 'Practice sentences' }),
    ]);
    const after = (await (await app.request('/api/vocab/counts')).json()) as { verbs: number };
    expect(after.verbs).toBe(before.verbs + 1);

    expect((await app.request(`/api/vocab/verbs/${id}`, { method: 'DELETE' })).status).toBe(204);
    const [row] = await db.select().from(analyses).where(eq(analyses.sentenceId, sentenceId));
    expect(row?.graph.notes).toEqual({});
    await db.delete(analyses).where(eq(analyses.sentenceId, sentenceId));
  });

  it('rejects an invalid entry with a readable 400', async () => {
    const res = await app.request(
      '/api/vocab/verbs',
      json('POST', { entry: { past: '', formKind: 'simple', simplePattern: 9 } }),
    );
    expect(res.status).toBe(400);
    const body = (await res.json()) as { issues: { path: string }[] };
    expect(body.issues.map((i) => i.path)).toEqual(
      expect.arrayContaining(['entry.past', 'entry.simplePattern']),
    );
  });
});
