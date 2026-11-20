import { zValidator } from '@hono/zod-validator';
import { Analysis, analysisStatus } from '@tarkeeb/core';
import { analyses, type Database, sentences } from '@tarkeeb/db';
import { eq } from 'drizzle-orm';
import { Hono } from 'hono';
import { z } from 'zod';
import { readableError } from '../validation.ts';

const Params = z.object({ sentenceId: z.uuid() });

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
      return c.json(
        row
          ? { sentenceId, status: row.status, graph: row.graph, updatedAt: row.updatedAt }
          : { sentenceId, status: 'not_started', graph: null, updatedAt: null },
      );
    })
    .put(
      '/:sentenceId',
      zValidator('param', Params, readableError('sentence id')),
      zValidator('json', Analysis, readableError('analysis graph')),
      async (c) => {
        const { sentenceId } = c.req.valid('param');
        const graph = c.req.valid('json');

        const [sentence] = await db
          .select({ id: sentences.id, text: sentences.text })
          .from(sentences)
          .where(eq(sentences.id, sentenceId));
        if (!sentence) return c.json({ error: 'No such sentence' }, 404);
        if (graph.sentence !== sentence.text) {
          return c.json(
            {
              error: 'Invalid analysis graph',
              message: '`sentence` does not match the stored sentence text',
              issues: [{ path: 'sentence', message: 'does not match the stored sentence text' }],
            },
            400,
          );
        }

        const status = analysisStatus(graph);
        const values = { graph, schemaVersion: graph.schemaVersion, status };
        const [row] = await db
          .insert(analyses)
          .values({ sentenceId, ...values })
          .onConflictDoUpdate({ target: analyses.sentenceId, set: values })
          .returning();
        return c.json({
          sentenceId,
          status: row?.status,
          graph: row?.graph,
          updatedAt: row?.updatedAt,
        });
      },
    );
}
