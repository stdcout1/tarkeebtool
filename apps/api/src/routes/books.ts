import { zValidator } from '@hono/zod-validator';
import { analyses, books, type Database, sentences } from '@tarkeeb/db';
import { and, asc, count, eq, sql } from 'drizzle-orm';
import { Hono } from 'hono';
import { z } from 'zod';
import { readableError } from '../validation.ts';

const SentenceParams = z.object({
  slug: z.string().min(1),
  position: z.coerce.number().int().min(1),
});

export function bookRoutes(db: Database) {
  return new Hono()
    .get('/', async (c) => {
      const rows = await db
        .select({
          id: books.id,
          slug: books.slug,
          title: books.title,
          titleAr: books.titleAr,
          source: books.source,
          license: books.license,
          sentenceCount: count(sentences.id),
          firstUnfinished: sql<number | null>`min(${sentences.position}) filter (
            where ${analyses.status} is distinct from 'complete')`.mapWith((v: unknown) =>
            v === null ? null : Number(v),
          ),
        })
        .from(books)
        .leftJoin(sentences, eq(sentences.bookId, books.id))
        .leftJoin(analyses, eq(analyses.sentenceId, sentences.id))
        .groupBy(books.id)
        .orderBy(asc(books.title));
      return c.json(rows);
    })
    .get(
      '/:slug/sentences/:position',
      zValidator('param', SentenceParams, readableError('sentence address')),
      async (c) => {
        const { slug, position } = c.req.valid('param');
        const [book] = await db.select().from(books).where(eq(books.slug, slug));
        if (!book) return c.json({ error: `No book "${slug}"` }, 404);

        const [sentence] = await db
          .select()
          .from(sentences)
          .where(and(eq(sentences.bookId, book.id), eq(sentences.position, position)));
        if (!sentence) return c.json({ error: `"${slug}" has no sentence ${position}` }, 404);

        const [total] = await db
          .select({ n: count() })
          .from(sentences)
          .where(eq(sentences.bookId, book.id));

        return c.json({
          book: { id: book.id, slug: book.slug, title: book.title, titleAr: book.titleAr },
          sentence: {
            id: sentence.id,
            position: sentence.position,
            text: sentence.text,
            reference: sentence.reference,
          },
          total: total?.n ?? 0,
        });
      },
    );
}
