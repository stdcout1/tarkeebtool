import { zValidator } from '@hono/zod-validator';
import { Analysis, type Bank, IsmEntry, ParticleEntry, setNote, VerbEntry } from '@tarkeeb/core';
import {
  analyses,
  books,
  type Database,
  sentences,
  vocabIsms,
  vocabOccurrences,
  vocabParticles,
  vocabVerbs,
} from '@tarkeeb/db';
import { and, asc, count, eq, inArray } from 'drizzle-orm';
import { Hono } from 'hono';
import { z } from 'zod';
import { readableError } from '../validation.ts';

const BANKS = { isms: 'ism', verbs: 'fil', particles: 'harf' } as const satisfies Record<
  string,
  Bank
>;
type BankSlug = keyof typeof BANKS;

const BankParam = z.object({ bank: z.enum(['isms', 'verbs', 'particles']) });
const EntryParam = BankParam.extend({ id: z.uuid() });
const Occurrence = z.object({ sentenceId: z.uuid(), segmentId: z.string().min(1) });

const bodySchemas = {
  isms: z.object({ entry: IsmEntry, occurrence: Occurrence.optional() }),
  verbs: z.object({ entry: VerbEntry, occurrence: Occurrence.optional() }),
  particles: z.object({ entry: ParticleEntry, occurrence: Occurrence.optional() }),
};

const tables = { isms: vocabIsms, verbs: vocabVerbs, particles: vocabParticles };
const fkColumn = {
  isms: vocabOccurrences.ismId,
  verbs: vocabOccurrences.verbId,
  particles: vocabOccurrences.particleId,
};
const fkKey = { isms: 'ismId', verbs: 'verbId', particles: 'particleId' } as const;

type Row<B extends BankSlug> = (typeof tables)[B]['$inferSelect'];

function toEntry(bank: BankSlug, row: Row<BankSlug>) {
  if (bank === 'isms') {
    const r = row as Row<'isms'>;
    return {
      singular: r.singular,
      soundPlurals: r.soundPlurals,
      brokenPlurals: r.brokenPlurals,
      english: r.english,
      root: r.root,
      note: r.note ?? undefined,
    };
  }
  if (bank === 'verbs') {
    const r = row as Row<'verbs'>;
    const base = {
      past: r.past,
      present: r.present,
      masdars: r.masdars,
      english: r.english,
      root: r.root,
      note: r.note ?? undefined,
    };
    return r.formKind === 'simple'
      ? { ...base, formKind: 'simple' as const, simplePattern: r.simplePattern ?? 1 }
      : { ...base, formKind: 'complex' as const, complexForm: r.complexForm ?? 2 };
  }
  const r = row as Row<'particles'>;
  return { particle: r.particle, meaning: r.meaning, note: r.note ?? undefined };
}

function toRow(bank: BankSlug, entry: z.infer<(typeof bodySchemas)[BankSlug]>['entry']) {
  const note = entry.note?.trim() ? entry.note : null;
  if (bank === 'verbs') {
    const v = entry as VerbEntry;
    return {
      past: v.past,
      present: v.present,
      masdars: v.masdars,
      english: v.english,
      root: v.root,
      note,
      formKind: v.formKind,
      simplePattern: v.formKind === 'simple' ? v.simplePattern : null,
      complexForm: v.formKind === 'complex' ? v.complexForm : null,
    };
  }
  return { ...entry, note };
}

/** Where each entry was seen: sentence, its book, and which word to underline. */
async function occurrencesFor(db: Database, bank: BankSlug, ids: string[]) {
  if (ids.length === 0) return new Map<string, unknown[]>();
  const fk = fkColumn[bank];
  const rows = await db
    .select({
      entryId: fk,
      segmentId: vocabOccurrences.segmentId,
      sentenceId: sentences.id,
      position: sentences.position,
      text: sentences.text,
      bookSlug: books.slug,
      bookTitle: books.title,
      graph: analyses.graph,
    })
    .from(vocabOccurrences)
    .innerJoin(sentences, eq(sentences.id, vocabOccurrences.sentenceId))
    .innerJoin(books, eq(books.id, sentences.bookId))
    .leftJoin(analyses, eq(analyses.sentenceId, sentences.id))
    .where(inArray(fk, ids))
    .orderBy(asc(books.title), asc(sentences.position));

  const out = new Map<string, unknown[]>();
  for (const r of rows) {
    const tokens = (r.graph?.words ?? []).filter((w) => w.kind === 'token');
    const wordIndex = tokens.findIndex((w) => w.segments.some((s) => s.id === r.segmentId));
    const list = out.get(r.entryId as string) ?? [];
    list.push({
      sentenceId: r.sentenceId,
      segmentId: r.segmentId,
      position: r.position,
      text: r.text,
      bookSlug: r.bookSlug,
      bookTitle: r.bookTitle,
      wordIndex: wordIndex < 0 ? null : wordIndex,
    });
    out.set(r.entryId as string, list);
  }
  return out;
}

/** Record that an entry was seen at a part (one entry per part). */
async function linkOccurrence(
  db: Database,
  bank: BankSlug,
  entryId: string,
  occ: z.infer<typeof Occurrence> | undefined,
) {
  if (!occ) return;
  await db
    .delete(vocabOccurrences)
    .where(
      and(
        eq(vocabOccurrences.sentenceId, occ.sentenceId),
        eq(vocabOccurrences.segmentId, occ.segmentId),
      ),
    );
  await db.insert(vocabOccurrences).values({
    sentenceId: occ.sentenceId,
    segmentId: occ.segmentId,
    [fkKey[bank]]: entryId,
  });
}

export function vocabRoutes(db: Database) {
  return new Hono()
    .get('/counts', async (c) => {
      const [[isms], [verbs], [particles]] = await Promise.all([
        db.select({ n: count() }).from(vocabIsms),
        db.select({ n: count() }).from(vocabVerbs),
        db.select({ n: count() }).from(vocabParticles),
      ]);
      return c.json({ isms: isms?.n ?? 0, verbs: verbs?.n ?? 0, particles: particles?.n ?? 0 });
    })
    .get('/:bank', zValidator('param', BankParam, readableError('bank')), async (c) => {
      const { bank } = c.req.valid('param');
      const table = tables[bank];
      const rows = (await db.select().from(table).orderBy(asc(table.createdAt))) as Row<BankSlug>[];
      const occ = await occurrencesFor(
        db,
        bank,
        rows.map((r) => r.id),
      );
      return c.json(
        rows.map((r) => ({ id: r.id, entry: toEntry(bank, r), seenIn: occ.get(r.id) ?? [] })),
      );
    })
    .get(
      '/:bank/:id',
      zValidator('param', EntryParam, readableError('entry address')),
      async (c) => {
        const { bank, id } = c.req.valid('param');
        const table = tables[bank];
        const [row] = (await db.select().from(table).where(eq(table.id, id))) as Row<BankSlug>[];
        if (!row) return c.json({ error: 'No such entry' }, 404);
        const occ = await occurrencesFor(db, bank, [id]);
        return c.json({ id, entry: toEntry(bank, row), seenIn: occ.get(id) ?? [] });
      },
    )
    .post('/:bank', zValidator('param', BankParam, readableError('bank')), async (c) => {
      const { bank } = c.req.valid('param');
      const parsed = bodySchemas[bank].safeParse(await c.req.json().catch(() => null));
      if (!parsed.success) return readableError('vocab entry')(parsed, c) as Response;
      const table = tables[bank];
      const [row] = (await db
        .insert(table)
        .values(toRow(bank, parsed.data.entry) as never)
        .returning()) as Row<BankSlug>[];
      if (!row) throw new Error('insert returned nothing');
      await linkOccurrence(db, bank, row.id, parsed.data.occurrence);
      return c.json({ id: row.id, bank: BANKS[bank], entry: toEntry(bank, row) }, 201);
    })
    .put(
      '/:bank/:id',
      zValidator('param', EntryParam, readableError('entry address')),
      async (c) => {
        const { bank, id } = c.req.valid('param');
        const parsed = bodySchemas[bank].safeParse(await c.req.json().catch(() => null));
        if (!parsed.success) return readableError('vocab entry')(parsed, c) as Response;
        const table = tables[bank];
        const [row] = (await db
          .update(table)
          .set(toRow(bank, parsed.data.entry) as never)
          .where(eq(table.id, id))
          .returning()) as Row<BankSlug>[];
        if (!row) return c.json({ error: 'No such entry' }, 404);
        await linkOccurrence(db, bank, id, parsed.data.occurrence);
        return c.json({ id, bank: BANKS[bank], entry: toEntry(bank, row) });
      },
    )
    .delete(
      '/:bank/:id',
      zValidator('param', EntryParam, readableError('entry address')),
      async (c) => {
        const { bank, id } = c.req.valid('param');
        const table = tables[bank];
        await db.transaction(async (tx) => {
          // Clear the "in vocab bank" mark from every analysis that points at this entry.
          const occ = await tx
            .select({ sentenceId: vocabOccurrences.sentenceId })
            .from(vocabOccurrences)
            .where(eq(fkColumn[bank], id));
          const sentenceIds = [...new Set(occ.map((o) => o.sentenceId))];
          if (sentenceIds.length) {
            const rows = await tx
              .select()
              .from(analyses)
              .where(inArray(analyses.sentenceId, sentenceIds));
            for (const r of rows) {
              let graph = Analysis.parse(r.graph);
              for (const [segId, note] of Object.entries(graph.notes)) {
                if (note.entryId === id) graph = setNote(graph, segId, null);
              }
              await tx.update(analyses).set({ graph }).where(eq(analyses.id, r.id));
            }
          }
          await tx.delete(table).where(eq(table.id, id));
        });
        return c.body(null, 204);
      },
    );
}
