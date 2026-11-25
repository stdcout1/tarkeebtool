import { zValidator } from '@hono/zod-validator';
import { checkIntegrity, checkSchema, docStatus, parseDoc } from '@tarkeeb/core';
import { analyses, type Database, sentences, vocabOccurrences } from '@tarkeeb/db';
import { eq } from 'drizzle-orm';
import { Hono } from 'hono';
import { z } from 'zod';
import { readableError } from '../validation.ts';

const Params = z.object({ sentenceId: z.uuid() });

/** The "in a vocab bank" marks of a sentence: leaf node id → bank and entry. */
async function vocabMarks(db: Database, sentenceId: string) {
  const rows = await db
    .select()
    .from(vocabOccurrences)
    .where(eq(vocabOccurrences.sentenceId, sentenceId));
  return Object.fromEntries(
    rows.map((r) => [
      r.segmentId,
      r.ismId
        ? { bank: 'ism', entryId: r.ismId }
        : r.verbId
          ? { bank: 'fil', entryId: r.verbId }
          : { bank: 'harf', entryId: r.particleId },
    ]),
  );
}

const invalid = (issues: { path: string; message: string }[]) => ({
  error: 'Invalid analysis document',
  message: issues.map((i) => `${i.path}: ${i.message}`).join('\n'),
  issues,
});

export function analysisRoutes(db: Database) {
  return new Hono()
    .get('/:sentenceId', zValidator('param', Params, readableError('sentence id')), async (c) => {
      const { sentenceId } = c.req.valid('param');
      const [sentence] = await db
        .select({ id: sentences.id })
        .from(sentences)
        .where(eq(sentences.id, sentenceId));
      if (!sentence) return c.json({ error: 'No such sentence' }, 404);

      const [row] = await db.select().from(analyses).where(eq(analyses.sentenceId, sentenceId));
      const vocab = await vocabMarks(db, sentenceId);
      return c.json(
        row
          ? { sentenceId, status: row.status, doc: row.graph, vocab, updatedAt: row.updatedAt }
          : { sentenceId, status: 'not_started', doc: null, vocab, updatedAt: null },
      );
    })
    .put('/:sentenceId', zValidator('param', Params, readableError('sentence id')), async (c) => {
      const { sentenceId } = c.req.valid('param');
      const body = await c.req.json().catch(() => null);
      // Only the spec's integrity invariants (I1–I8) block a save; grammar never does (§14).
      const schemaIssues = checkSchema(body);
      if (schemaIssues.length) {
        return c.json(
          invalid(schemaIssues.map((m) => ({ path: m.split(':')[0] || '(root)', message: m }))),
          400,
        );
      }
      const doc = parseDoc(body);
      const errs = checkIntegrity(doc).filter((i) => i.severity === 'error');
      if (errs.length) {
        return c.json(invalid(errs.map((e) => ({ path: e.code, message: e.message }))), 400);
      }

      const [sentence] = await db
        .select({ id: sentences.id, text: sentences.text })
        .from(sentences)
        .where(eq(sentences.id, sentenceId));
      if (!sentence) return c.json({ error: 'No such sentence' }, 404);
      if (doc.source.text !== sentence.text.normalize('NFC')) {
        return c.json(
          invalid([{ path: 'source.text', message: 'does not match the stored sentence text' }]),
          400,
        );
      }

      const values = {
        graph: doc,
        schemaVersion: 2,
        registryVersion: doc.registry.version,
        status: docStatus(doc),
      };
      const [row] = await db
        .insert(analyses)
        .values({ sentenceId, ...values })
        .onConflictDoUpdate({ target: analyses.sentenceId, set: values })
        .returning();
      return c.json({
        sentenceId,
        status: row?.status,
        doc: row?.graph,
        vocab: await vocabMarks(db, sentenceId),
        updatedAt: row?.updatedAt,
      });
    });
}
