import { newDoc } from '@tarkeeb/core';
import { analyses, createDb, sentences, vocabOccurrences } from '@tarkeeb/db';
import { eq } from 'drizzle-orm';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../src/app.ts';
import { signUp } from './learner.ts';

describe('vocab api', () => {
  const { db, client } = createDb();
  const app = createApp(db);
  let me: Awaited<ReturnType<typeof signUp>>;
  beforeAll(async () => {
    me = await signUp(app);
  });
  afterAll(() => client.end());
  // The e2e run shares this database: start each test from a clean practice sentence.
  beforeEach(async () => {
    const [s] = await db
      .select({ id: sentences.id })
      .from(sentences)
      .where(eq(sentences.text, 'ذَهَبْتُ مِنَ البَيْتِ إِلَى المَسْجِدِ'));
    if (!s) return;
    await db.delete(vocabOccurrences).where(eq(vocabOccurrences.sentenceId, s.id));
    await db.delete(analyses).where(eq(analyses.sentenceId, s.id));
  });

  const json = (method: string, body: unknown) => ({
    method,
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });

  it('files a verb, shows where it was seen, and clears the mark on delete', async () => {
    const s = (await (await me.request('/api/books/practice-sentences/sentences/1')).json()) as {
      sentence: { id: string; text: string };
    };
    const sentenceId = s.sentence.id;
    const doc = newDoc(s.sentence.text);
    const firstLeaf = Object.values(doc.nodes).find((n) => n.kind === 'leaf')?.id as string;
    expect((await me.request(`/api/analyses/${sentenceId}`, json('PUT', doc))).status).toBe(200);

    const before = (await (await me.request('/api/vocab/counts')).json()) as { verbs: number };
    const created = await me.request(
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
        occurrence: { sentenceId, nodeId: firstLeaf },
      }),
    );
    expect(created.status).toBe(201);
    const { id } = (await created.json()) as { id: string };

    const marks = (await (await me.request(`/api/analyses/${sentenceId}`)).json()) as {
      vocab: unknown;
    };
    expect(marks.vocab).toEqual({ [firstLeaf]: { bank: 'fil', entryId: id } });

    const list = (await (await me.request('/api/vocab/verbs')).json()) as {
      id: string;
      entry: { past: string };
      seenIn: { wordIndex: number; bookTitle: string }[];
    }[];
    const mine = list.find((e) => e.id === id);
    expect(mine?.entry.past).toBe('ذَهَبَ');
    expect(mine?.seenIn).toEqual([
      expect.objectContaining({ wordIndex: 0, bookTitle: 'Practice sentences' }),
    ]);
    const after = (await (await me.request('/api/vocab/counts')).json()) as { verbs: number };
    expect(after.verbs).toBe(before.verbs + 1);

    expect((await me.request(`/api/vocab/verbs/${id}`, { method: 'DELETE' })).status).toBe(204);
    const cleared = (await (await me.request(`/api/analyses/${sentenceId}`)).json()) as {
      vocab: unknown;
    };
    expect(cleared.vocab).toEqual({});
    await db.delete(analyses).where(eq(analyses.sentenceId, sentenceId));
  });

  it('rejects an invalid entry with a readable 400', async () => {
    const res = await me.request(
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
