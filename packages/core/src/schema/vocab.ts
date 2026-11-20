import { z } from 'zod';

const text = z.string().trim().min(1);
/** Root letters: empty while unknown, otherwise 3 or 4 letters. */
const root = z
  .array(z.string().trim().min(1))
  .max(4)
  .refine((r) => r.length === 0 || r.length >= 3, 'A root has 3 or 4 letters')
  .default([]);

export const IsmEntry = z.object({
  singular: text,
  soundPlurals: z.array(text).default([]),
  brokenPlurals: z.array(text).default([]),
  english: z.string().default(''),
  root,
  note: z.string().optional(),
});
export type IsmEntry = z.infer<typeof IsmEntry>;

const verbBase = {
  past: text,
  present: text,
  masdars: z.array(text).default([]),
  english: z.string().default(''),
  root,
  note: z.string().optional(),
};

export const VerbEntry = z.discriminatedUnion('formKind', [
  z.object({
    ...verbBase,
    formKind: z.literal('simple'),
    simplePattern: z.number().int().min(1).max(6),
  }),
  z.object({
    ...verbBase,
    formKind: z.literal('complex'),
    complexForm: z.number().int().min(2).max(10),
  }),
]);
export type VerbEntry = z.infer<typeof VerbEntry>;

export const ParticleEntry = z.object({
  particle: text,
  meaning: text,
  note: z.string().optional(),
});
export type ParticleEntry = z.infer<typeof ParticleEntry>;
