import { z } from 'zod';

export const Id = z.string().min(1);
export type Id = z.infer<typeof Id>;

export const WordType = z.enum(['ism', 'fil', 'harf']);
export type WordType = z.infer<typeof WordType>;

export const Case = z.enum(['raf', 'nasb', 'jarr', 'jazm', 'none']);
export type Case = z.infer<typeof Case>;

/** Phrase kinds (POSS DESC PP ADV) first, then clause kinds. */
export const PhraseTag = z.enum(['POSS', 'DESC', 'PP', 'ADV', 'S', 'NS', 'VS', 'CS', 'SC']);
export type PhraseTag = z.infer<typeof PhraseTag>;

export const Segment = z.object({
  id: Id,
  text: z.string(),
  type: WordType.optional(),
  pos: z.string().optional(),
  role: z.string().optional(),
  /** Manual i'rab text for this part; replaces the generated line (v1 sign override). */
  irab: z.string().optional(),
});
export type Segment = z.infer<typeof Segment>;

export const Word = z.object({
  id: Id,
  kind: z.enum(['token', 'hidden']),
  text: z.string(),
  segments: z.array(Segment),
});
export type Word = z.infer<typeof Word>;

/**
 * A contiguous run of segments, `from`..`to` inclusive (segment ids). `tag` is unset until the
 * learner classifies it. `role` lets a phrase that isn't متعلق (e.g. an مركب إضافي) take a role,
 * which colours it and names its link.
 */
export const Phrase = z.object({
  id: Id,
  tag: PhraseTag.optional(),
  role: z.string().optional(),
  from: Id,
  to: Id,
});
export type Phrase = z.infer<typeof Phrase>;

/** Dependent → head. */
export const Edge = z.object({
  id: Id,
  dep: Id,
  head: Id,
  relation: z.string().min(1),
  status: z.enum(['confirmed', 'suggested']),
});
export type Edge = z.infer<typeof Edge>;

export const VocabBank = z.enum(['ism', 'fil', 'harf']);
export type VocabBank = z.infer<typeof VocabBank>;

export const NoteRef = z.object({ bank: VocabBank, entryId: Id });
export type NoteRef = z.infer<typeof NoteRef>;

export const Analysis = z.object({
  schemaVersion: z.literal(1),
  sentence: z.string().min(1),
  words: z.array(Word),
  phrases: z.array(Phrase),
  edges: z.array(Edge),
  notes: z.record(Id, NoteRef),
  /** Keys of suggestions the learner turned down; they stay hidden. Older analyses have none. */
  dismissed: z.array(z.string()).default([]),
});
export type Analysis = z.infer<typeof Analysis>;

export const AnalysisStatus = z.enum(['not_started', 'in_progress', 'complete']);
export type AnalysisStatus = z.infer<typeof AnalysisStatus>;
