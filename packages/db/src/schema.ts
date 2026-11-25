import type { AnalysisDoc } from '@tarkeeb/core';
import { sql } from 'drizzle-orm';
import {
  boolean,
  check,
  index,
  integer,
  jsonb,
  pgTable,
  primaryKey,
  smallint,
  text,
  timestamp,
  unique,
  uuid,
} from 'drizzle-orm/pg-core';

const id = () => uuid('id').primaryKey().default(sql`gen_random_uuid()`);
const timestamps = () => ({
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
});
const textArray = (name: string) => text(name).array().notNull().default(sql`'{}'::text[]`);

export const books = pgTable('books', {
  id: id(),
  slug: text('slug').notNull().unique(),
  title: text('title').notNull(),
  titleAr: text('title_ar'),
  source: text('source'),
  license: text('license'),
  ...timestamps(),
});

export const sentences = pgTable(
  'sentences',
  {
    id: id(),
    bookId: uuid('book_id')
      .notNull()
      .references(() => books.id, { onDelete: 'cascade' }),
    position: integer('position').notNull(),
    text: text('text').notNull(),
    reference: text('reference'),
    ...timestamps(),
  },
  (t) => [
    unique('sentences_book_position_unique').on(t.bookId, t.position),
    check('sentences_position_positive', sql`${t.position} >= 1`),
  ],
);

export const analyses = pgTable(
  'analyses',
  {
    id: id(),
    sentenceId: uuid('sentence_id')
      .notNull()
      .unique()
      .references(() => sentences.id, { onDelete: 'cascade' }),
    /** The analysis document of the tarkīb spec (docs/tarkib-spec, §10), validated by core. */
    graph: jsonb('graph').$type<AnalysisDoc>().notNull(),
    /** 2 = `tarkib-analysis@0.2` documents (1 was the pre-spec graph, removed in 0001). */
    schemaVersion: integer('schema_version').notNull(),
    /** The registry version the document pins (`doc.registry.version`). */
    registryVersion: text('registry_version').notNull(),
    status: text('status', { enum: ['not_started', 'in_progress', 'complete'] })
      .notNull()
      .default('not_started'),
    ...timestamps(),
  },
  (t) => [
    check('analyses_status_check', sql`${t.status} in ('not_started', 'in_progress', 'complete')`),
  ],
);

/**
 * The edit history of an analysis (spec §13.1): every applied op with its inverse, in order.
 * `kind` says whether the learner did it, or undid / redid an earlier step, so the undo and redo
 * stacks can be rebuilt exactly after a reload. The document snapshot stays the source of truth.
 */
export const analysisOps = pgTable(
  'analysis_ops',
  {
    analysisId: uuid('analysis_id')
      .notNull()
      .references(() => analyses.id, { onDelete: 'cascade' }),
    seq: integer('seq').notNull(),
    kind: text('kind', { enum: ['do', 'undo', 'redo'] }).notNull(),
    op: jsonb('op').notNull(),
    inverse: jsonb('inverse').notNull(),
    at: timestamp('at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    primaryKey({ columns: [t.analysisId, t.seq] }),
    check('analysis_ops_kind_check', sql`${t.kind} in ('do', 'undo', 'redo')`),
  ],
);

export const vocabIsms = pgTable('vocab_isms', {
  id: id(),
  singular: text('singular').notNull(),
  soundPlurals: textArray('sound_plurals'),
  brokenPlurals: textArray('broken_plurals'),
  english: text('english').notNull().default(''),
  root: textArray('root'),
  note: text('note'),
  ...timestamps(),
});

export const vocabVerbs = pgTable(
  'vocab_verbs',
  {
    id: id(),
    past: text('past').notNull(),
    present: text('present').notNull(),
    masdars: textArray('masdars'),
    formKind: text('form_kind', { enum: ['simple', 'complex'] }).notNull(),
    simplePattern: smallint('simple_pattern'),
    complexForm: smallint('complex_form'),
    english: text('english').notNull().default(''),
    root: textArray('root'),
    note: text('note'),
    ...timestamps(),
  },
  (t) => [
    check('vocab_verbs_form_kind_check', sql`${t.formKind} in ('simple', 'complex')`),
    check('vocab_verbs_simple_pattern_range', sql`${t.simplePattern} between 1 and 6`),
    check('vocab_verbs_complex_form_range', sql`${t.complexForm} between 2 and 10`),
    check(
      'vocab_verbs_form_consistency',
      sql`(${t.formKind} = 'simple' and ${t.simplePattern} is not null and ${t.complexForm} is null)
       or (${t.formKind} = 'complex' and ${t.complexForm} is not null and ${t.simplePattern} is null)`,
    ),
  ],
);

export const vocabParticles = pgTable('vocab_particles', {
  id: id(),
  particle: text('particle').notNull(),
  meaning: text('meaning').notNull(),
  note: text('note'),
  ...timestamps(),
});

export const vocabOccurrences = pgTable(
  'vocab_occurrences',
  {
    id: id(),
    sentenceId: uuid('sentence_id')
      .notNull()
      .references(() => sentences.id, { onDelete: 'cascade' }),
    /** The leaf node the note is about (the column keeps its first name; ids are stable). */
    segmentId: text('segment_id').notNull(),
    ismId: uuid('ism_id').references(() => vocabIsms.id, { onDelete: 'cascade' }),
    verbId: uuid('verb_id').references(() => vocabVerbs.id, { onDelete: 'cascade' }),
    particleId: uuid('particle_id').references(() => vocabParticles.id, { onDelete: 'cascade' }),
    ...timestamps(),
  },
  (t) => [
    check(
      'vocab_occurrences_exactly_one_entry',
      sql`num_nonnulls(${t.ismId}, ${t.verbId}, ${t.particleId}) = 1`,
    ),
    index('vocab_occurrences_sentence_idx').on(t.sentenceId),
    index('vocab_occurrences_ism_idx').on(t.ismId),
    index('vocab_occurrences_verb_idx').on(t.verbId),
    index('vocab_occurrences_particle_idx').on(t.particleId),
  ],
);

/**
 * Custom grammar terms the learner defined (spec §12 "user overlays"): roles, constructions and
 * word classes in the `user/` namespace. The web app merges them into the registry at runtime;
 * analyses refer to them by id like any other term.
 */
export const userTerms = pgTable(
  'user_terms',
  {
    /** `user/role/<slug>`, `user/cx/<slug>` or `user/class/<slug>`. */
    id: text('id').primaryKey(),
    kind: text('kind', { enum: ['role', 'cx', 'class'] }).notNull(),
    ar: text('ar').notNull(),
    en: text('en'),
    /** Role: its family and case, and the constructions it is a slot of. */
    family: text('family'),
    case: text('case'),
    parents: textArray('parents'),
    /** Class: its parent class. */
    parent: text('parent'),
    ...timestamps(),
  },
  (t) => [
    check('user_terms_kind_check', sql`${t.kind} in ('role', 'cx', 'class')`),
    check('user_terms_id_check', sql`${t.id} ~ '^user/(role|cx|class)/[a-z0-9_]+$'`),
    check('user_terms_id_kind', sql`split_part(${t.id}, '/', 2) = ${t.kind}`),
  ],
);

/**
 * The learner's own notes and highlights on parts and groups of a sentence's diagram. They are
 * not grammar, so they live beside the analysis document (whose `meta` is closed), keyed by the
 * node id. A note whose node was erased stays, so Undo brings it back; it is just not shown.
 */
export const analysisNotes = pgTable(
  'analysis_notes',
  {
    sentenceId: uuid('sentence_id')
      .notNull()
      .references(() => sentences.id, { onDelete: 'cascade' }),
    nodeId: text('node_id').notNull(),
    text: text('text').notNull().default(''),
    highlight: boolean('highlight').notNull().default(false),
    ...timestamps(),
  },
  (t) => [primaryKey({ columns: [t.sentenceId, t.nodeId] })],
);
