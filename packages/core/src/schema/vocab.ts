import { z } from 'zod';

const text = z.string().trim().min(1);
const root = z.array(z.string().trim().min(1)).min(3).max(4);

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
