import type { AnalysisDoc, AttrValue, BookContents } from '@tarkeeb/core';
import { sql } from 'drizzle-orm';
import {
  type AnyPgColumn,
  boolean,
  check,
  date,
  doublePrecision,
  index,
  integer,
  jsonb,
  pgTable,
  primaryKey,
  text,
  timestamp,
  unique,
  uniqueIndex,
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
/**
 * A vocab entry's facts: the same registry `attr/…` → value pairs a word carries (registry 0.3;
 * docs/decisions.md "Ṣarf"). Checked by core's `entryFactsErrors` before it is written.
 */
const facts = () =>
  jsonb('facts').$type<Partial<Record<string, AttrValue>>>().notNull().default({});

/** `'a', 'b'`, for a check that a column holds one of a fixed list (its `enum`). */
const oneOf = (column: AnyPgColumn, values: readonly string[]) =>
  sql`${column} in (${sql.raw(values.map((v) => `'${v}'`).join(', '))})`;

/**
 * Which tool a piece of shared content came from, and the id it had there, so each tool's expert
 * can check that theirs came across. (`books.source` is older and different: the book's citation.)
 */
const SOURCES = ['map', 'notebook', 'tarkeeb', 'new'] as const;
const source = () => text('source', { enum: SOURCES });
const sourceRef = () => text('source_ref');

/**
 * A learner's account. Books and sentences are shared; everything a learner makes (analyses,
 * notes, vocab, custom terms) carries the owner's `user_id`.
 */
export const users = pgTable(
  'users',
  {
    id: id(),
    /**
     * Unique ignoring case; shown as typed. Null (with the password) only on the placeholder that
     * holds work saved before accounts existed (migration 0006), until the first sign-up takes
     * it over.
     */
    username: text('username'),
    /** `scrypt$N$r$p$salt$key` (apps/api/src/auth/password.ts). */
    passwordHash: text('password_hash'),
    /** For Forgot password. Unique ignoring case; null on accounts made before it was asked for. */
    email: text('email'),
    isSuperAdmin: boolean('is_super_admin').notNull().default(false),
    /** Theme, translation and word meanings on or off, chosen views, tutorial finished. */
    settings: jsonb('settings').$type<Record<string, unknown>>().notNull().default({}),
    ...timestamps(),
  },
  (t) => [
    uniqueIndex('users_username_lower_unique').on(sql`lower(${t.username})`),
    uniqueIndex('users_email_lower_unique').on(sql`lower(${t.email})`),
    check('users_placeholder_check', sql`(${t.username} is null) = (${t.passwordHash} is null)`),
  ],
);

/** The owner of a row: deleting an account deletes its work. */
const owner = () =>
  uuid('user_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' });

/** Who did something to shared content or a class: the row outlives their account. */
const person = (name: string) =>
  uuid(name).references((): AnyPgColumn => users.id, { onDelete: 'set null' });

/**
 * The sheikh's review of imported content; empty until he has approved it. (Sentences and words
 * are verified by `approvals` instead.)
 */
const review = () => ({
  verifiedAt: timestamp('verified_at', { withTimezone: true }),
  verifiedBy: person('verified_by'),
});

/**
 * Signed-in browsers. The cookie holds a random token; only its SHA-256 is stored, so a copy of
 * this table can't be replayed as cookies.
 */
export const sessions = pgTable(
  'sessions',
  {
    /** Hex SHA-256 of the cookie's token. */
    id: text('id').primaryKey(),
    userId: owner(),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index('sessions_user_idx').on(t.userId)],
);

/** Links sent by Forgot password. Each works once, until it expires. */
export const passwordResets = pgTable(
  'password_resets',
  {
    /** A hash of the token in the emailed link, never the token itself. */
    id: text('id').primaryKey(),
    userId: owner(),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    usedAt: timestamp('used_at', { withTimezone: true }),
    ...timestamps(),
  },
  (t) => [index('password_resets_user_idx').on(t.userId)],
);

export const classes = pgTable(
  'classes',
  {
    id: id(),
    name: text('name').notNull(),
    /** What students type to join. Permanent, but an admin can change it if it leaks. */
    code: text('code').notNull().unique(),
    createdBy: person('created_by'),
    /** An archived class stays readable but takes no new members. */
    archivedAt: timestamp('archived_at', { withTimezone: true }),
    ...timestamps(),
  },
  (t) => [index('classes_created_by_idx').on(t.createdBy)],
);

const CLASS_ROLES = ['member', 'editor', 'admin'] as const;

/** A person's role in one class; they may have another role in another class. */
export const classMembers = pgTable(
  'class_members',
  {
    classId: uuid('class_id')
      .notNull()
      .references(() => classes.id, { onDelete: 'cascade' }),
    userId: owner(),
    role: text('role', { enum: CLASS_ROLES }).notNull().default('member'),
    /** Who last changed the role. */
    grantedBy: person('granted_by'),
    joinedAt: timestamp('joined_at', { withTimezone: true }).notNull().defaultNow(),
    ...timestamps(),
  },
  (t) => [
    primaryKey({ columns: [t.classId, t.userId] }),
    index('class_members_user_idx').on(t.userId),
    index('class_members_granted_by_idx').on(t.grantedBy),
    check('class_members_role_check', oneOf(t.role, CLASS_ROLES)),
  ],
);

/** What admins and editors changed. Rows are only ever added, so there is no `updated_at`. */
export const auditLog = pgTable(
  'audit_log',
  {
    id: id(),
    actorId: person('actor_id'),
    /** For example `role.grant`, `approval.add`, `worked_answer.publish`. */
    action: text('action').notNull(),
    targetType: text('target_type').notNull(),
    targetId: text('target_id').notNull(),
    classId: uuid('class_id').references(() => classes.id, { onDelete: 'set null' }),
    /** Before and after values. */
    details: jsonb('details').$type<Record<string, unknown>>().notNull().default({}),
    at: timestamp('at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index('audit_log_at_idx').on(t.at),
    index('audit_log_actor_idx').on(t.actorId),
    index('audit_log_class_idx').on(t.classId),
    index('audit_log_target_idx').on(t.targetType, t.targetId),
  ],
);

/** The course: semesters of weeks of lessons. Shared; `class_releases` opens weeks to a class. */
export const semesters = pgTable('semesters', {
  id: id(),
  number: integer('number').notNull().unique(),
  title: text('title').notNull(),
  ...timestamps(),
});

export const weeks = pgTable(
  'weeks',
  {
    id: id(),
    semesterId: uuid('semester_id')
      .notNull()
      .references(() => semesters.id, { onDelete: 'cascade' }),
    number: integer('number').notNull(),
    title: text('title').notNull(),
    /** The summary sheet: grammar only, so it is public. Class notes go in `lesson_notes`. */
    summaryHtml: text('summary_html'),
    slug: text('slug').notNull().unique(),
    source: source().notNull(),
    sourceRef: sourceRef(),
    ...review(),
    ...timestamps(),
  },
  (t) => [
    unique('weeks_semester_number_unique').on(t.semesterId, t.number),
    index('weeks_verified_by_idx').on(t.verifiedBy),
    check('weeks_source_check', oneOf(t.source, SOURCES)),
  ],
);

export const lessons = pgTable(
  'lessons',
  {
    id: id(),
    weekId: uuid('week_id')
      .notNull()
      .references(() => weeks.id, { onDelete: 'cascade' }),
    number: integer('number').notNull(),
    title: text('title').notNull(),
    slug: text('slug').notNull().unique(),
    source: source().notNull(),
    sourceRef: sourceRef(),
    ...timestamps(),
  },
  (t) => [
    unique('lessons_week_number_unique').on(t.weekId, t.number),
    check('lessons_source_check', oneOf(t.source, SOURCES)),
  ],
);

/**
 * Class notes. PRIVATE: only for members of a class the lesson's week is released to. They have
 * their own table so that a query for the public lesson can't return them by mistake.
 */
export const lessonNotes = pgTable(
  'lesson_notes',
  {
    lessonId: uuid('lesson_id')
      .primaryKey()
      .references(() => lessons.id, { onDelete: 'cascade' }),
    bodyHtml: text('body_html').notNull(),
    updatedBy: person('updated_by'),
    ...review(),
    ...timestamps(),
  },
  (t) => [
    index('lesson_notes_updated_by_idx').on(t.updatedBy),
    index('lesson_notes_verified_by_idx').on(t.verifiedBy),
  ],
);

/** The weeks each class can see the notes of. */
export const classReleases = pgTable(
  'class_releases',
  {
    classId: uuid('class_id')
      .notNull()
      .references(() => classes.id, { onDelete: 'cascade' }),
    weekId: uuid('week_id')
      .notNull()
      .references(() => weeks.id, { onDelete: 'cascade' }),
    releasedAt: timestamp('released_at', { withTimezone: true }).notNull().defaultNow(),
    releasedBy: person('released_by'),
    ...timestamps(),
  },
  (t) => [
    primaryKey({ columns: [t.classId, t.weekId] }),
    index('class_releases_week_idx').on(t.weekId),
    index('class_releases_released_by_idx').on(t.releasedBy),
  ],
);

const BOOK_KINDS = ['story', 'practice', 'examples', 'personal'] as const;

/** A book, imported from a `tarkeeb-book/1` file (docs/book-format.md) by the seed; or a learner's own. */
export const books = pgTable(
  'books',
  {
    id: id(),
    slug: text('slug').notNull().unique(),
    /** English title: only as the source gives it or a person wrote it (else null, with title_ar). */
    title: text('title'),
    titleAr: text('title_ar'),
    /** Used in labels ("Qisas 1.4: …"); null on books imported before it existed (use title). */
    shortTitle: text('short_title'),
    author: text('author'),
    source: text('source'),
    license: text('license'),
    /** Place in the Library, low first. */
    sortOrder: integer('sort_order').notNull().default(100),
    /** Chapters and sections with the positions they span; null on books imported before it. */
    contents: jsonb('contents').$type<BookContents>(),
    /** Null on books whose file doesn't say yet. */
    kind: text('kind', { enum: BOOK_KINDS }),
    /** Set on a learner's own "My sentences" book (one each); null on shared books. */
    ownerId: uuid('owner_id').references(() => users.id, { onDelete: 'cascade' }),
    ...timestamps(),
  },
  (t) => [
    unique('books_owner_unique').on(t.ownerId),
    check('books_kind_check', oneOf(t.kind, BOOK_KINDS)),
    check(
      'books_personal_owner_check',
      sql`(${t.kind} is not distinct from 'personal') = (${t.ownerId} is not null)`,
    ),
  ],
);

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
    translation: text('translation'),
    /** Word-by-word meanings and ending notes, for the Read view. */
    words: jsonb('words'),
    /** Set when `approvals` verify the current text; cleared when the text changes. */
    verifiedAt: timestamp('verified_at', { withTimezone: true }),
    source: source(),
    sourceRef: sourceRef(),
    ...timestamps(),
  },
  (t) => [
    unique('sentences_book_position_unique').on(t.bookId, t.position),
    check('sentences_position_positive', sql`${t.position} >= 1`),
    check('sentences_source_check', oneOf(t.source, SOURCES)),
  ],
);

/**
 * Where a learner is in each book they have opened: the sentence the editor last showed. The
 * Library's Continue card and book cards open there.
 */
export const readingPositions = pgTable(
  'reading_positions',
  {
    userId: owner(),
    bookId: uuid('book_id')
      .notNull()
      .references(() => books.id, { onDelete: 'cascade' }),
    position: integer('position').notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    primaryKey({ columns: [t.userId, t.bookId] }),
    check('reading_positions_position_positive', sql`${t.position} >= 1`),
  ],
);

/** A learner's own analysis of a sentence: one per learner and sentence. */
export const analyses = pgTable(
  'analyses',
  {
    id: id(),
    userId: owner(),
    sentenceId: uuid('sentence_id')
      .notNull()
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
    unique('analyses_user_sentence_unique').on(t.userId, t.sentenceId),
    check('analyses_status_check', sql`${t.status} in ('not_started', 'in_progress', 'complete')`),
  ],
);

/**
 * The worked answer of a sentence, shared by every learner: a spec example named in the book file
 * (seeded), or one an admin published. A learner who opens the sentence sees it, and their first
 * edit saves their own copy in `analyses`. (Named `starting_analyses` before migration 0011.)
 */
export const workedAnswers = pgTable(
  'worked_answers',
  {
    sentenceId: uuid('sentence_id')
      .primaryKey()
      .references(() => sentences.id, { onDelete: 'cascade' }),
    graph: jsonb('graph').$type<AnalysisDoc>().notNull(),
    registryVersion: text('registry_version').notNull(),
    status: text('status', { enum: ['not_started', 'in_progress', 'complete'] }).notNull(),
    /** The admin who published it; null on answers loaded from files. */
    publishedBy: person('published_by'),
    publishedAt: timestamp('published_at', { withTimezone: true }),
    ...review(),
    ...timestamps(),
  },
  (t) => [
    index('worked_answers_published_by_idx').on(t.publishedBy),
    index('worked_answers_verified_by_idx').on(t.verifiedBy),
    check(
      'worked_answers_status_check',
      sql`${t.status} in ('not_started', 'in_progress', 'complete')`,
    ),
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

/** The shared word a learner's entry was copied from. Their copy stays if the word is deleted. */
const wordId = () =>
  uuid('word_id').references((): AnyPgColumn => words.id, { onDelete: 'set null' });

export const vocabIsms = pgTable(
  'vocab_isms',
  {
    id: id(),
    userId: owner(),
    singular: text('singular').notNull(),
    soundPlurals: textArray('sound_plurals'),
    brokenPlurals: textArray('broken_plurals'),
    english: text('english').notNull().default(''),
    root: textArray('root'),
    facts: facts(),
    wordId: wordId(),
    note: text('note'),
    ...timestamps(),
  },
  (t) => [index('vocab_isms_user_idx').on(t.userId), index('vocab_isms_word_idx').on(t.wordId)],
);

export const vocabVerbs = pgTable(
  'vocab_verbs',
  {
    id: id(),
    userId: owner(),
    past: text('past').notNull(),
    present: text('present').notNull(),
    masdars: textArray('masdars'),
    english: text('english').notNull().default(''),
    root: textArray('root'),
    facts: facts(),
    wordId: wordId(),
    note: text('note'),
    ...timestamps(),
  },
  // The verb form (bāb) is a fact: `facts['attr/verb_form']`, a bab/ id (migration 0010).
  (t) => [index('vocab_verbs_user_idx').on(t.userId), index('vocab_verbs_word_idx').on(t.wordId)],
);

export const vocabParticles = pgTable(
  'vocab_particles',
  {
    id: id(),
    userId: owner(),
    particle: text('particle').notNull(),
    meaning: text('meaning').notNull(),
    facts: facts(),
    wordId: wordId(),
    note: text('note'),
    ...timestamps(),
  },
  (t) => [
    index('vocab_particles_user_idx').on(t.userId),
    index('vocab_particles_word_idx').on(t.wordId),
  ],
);

export const vocabOccurrences = pgTable(
  'vocab_occurrences',
  {
    id: id(),
    /** The owner of the entry (and so of the "in a vocab bank" mark). */
    userId: owner(),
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
    index('vocab_occurrences_sentence_user_idx').on(t.sentenceId, t.userId),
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
    userId: owner(),
    /** `user/role/<slug>`, `user/cx/<slug>` or `user/class/<slug>`; unique per learner. */
    id: text('id').notNull(),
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
    primaryKey({ columns: [t.userId, t.id] }),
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
    userId: owner(),
    sentenceId: uuid('sentence_id')
      .notNull()
      .references(() => sentences.id, { onDelete: 'cascade' }),
    nodeId: text('node_id').notNull(),
    text: text('text').notNull().default(''),
    highlight: boolean('highlight').notNull().default(false),
    ...timestamps(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.sentenceId, t.nodeId] })],
);

/** The Grammar reference's topics, each holding ideas. (The grammar registry stays in core.) */
export const topics = pgTable('topics', {
  id: id(),
  slug: text('slug').notNull().unique(),
  title: text('title').notNull(),
  sort: integer('sort').notNull().default(0),
  ...timestamps(),
});

/** A grammar idea: the map's ideas and the notebook's rules, merged. */
export const ideas = pgTable(
  'ideas',
  {
    id: id(),
    slug: text('slug').notNull().unique(),
    /** Not a cascade: a topic that still holds ideas can't be deleted. */
    topicId: uuid('topic_id')
      .notNull()
      .references(() => topics.id),
    titleEn: text('title_en').notNull(),
    titleAr: text('title_ar'),
    /** The map's wording. */
    body: text('body').notNull(),
    /** Extra detail from the notebook. */
    detail: text('detail'),
    /** The "Why is it like this?" note. */
    why: text('why'),
    sort: integer('sort').notNull().default(0),
    source: source().notNull(),
    sourceRef: sourceRef(),
    ...review(),
    ...timestamps(),
  },
  (t) => [
    index('ideas_topic_idx').on(t.topicId),
    index('ideas_verified_by_idx').on(t.verifiedBy),
    check('ideas_source_check', oneOf(t.source, SOURCES)),
  ],
);

const ideaId = (name = 'idea_id') =>
  uuid(name)
    .notNull()
    .references(() => ideas.id, { onDelete: 'cascade' });

/** "Tell it apart from…": another idea this one is confused with. */
export const ideaComparisons = pgTable(
  'idea_comparisons',
  {
    ideaId: ideaId(),
    otherIdeaId: ideaId('other_idea_id'),
    note: text('note').notNull(),
    ...timestamps(),
  },
  (t) => [
    primaryKey({ columns: [t.ideaId, t.otherIdeaId] }),
    index('idea_comparisons_other_idx').on(t.otherIdeaId),
    check('idea_comparisons_not_itself', sql`${t.ideaId} <> ${t.otherIdeaId}`),
  ],
);

/** The lessons where an idea is taught. */
export const ideaLessons = pgTable(
  'idea_lessons',
  {
    ideaId: ideaId(),
    lessonId: uuid('lesson_id')
      .notNull()
      .references(() => lessons.id, { onDelete: 'cascade' }),
    ...timestamps(),
  },
  (t) => [
    primaryKey({ columns: [t.ideaId, t.lessonId] }),
    index('idea_lessons_lesson_idx').on(t.lessonId),
  ],
);

/** Example lines for an idea. */
export const ideaExamples = pgTable(
  'idea_examples',
  {
    ideaId: ideaId(),
    sentenceId: uuid('sentence_id')
      .notNull()
      .references(() => sentences.id, { onDelete: 'cascade' }),
    note: text('note'),
    sort: integer('sort').notNull().default(0),
    ...timestamps(),
  },
  (t) => [
    primaryKey({ columns: [t.ideaId, t.sentenceId] }),
    index('idea_examples_sentence_idx').on(t.sentenceId),
  ],
);

export const ruleQuestions = pgTable(
  'rule_questions',
  {
    id: id(),
    ideaId: ideaId(),
    prompt: text('prompt').notNull(),
    choices: jsonb('choices').$type<string[]>().notNull(),
    /** Which of `choices` is right, counted from 0. */
    answer: integer('answer').notNull(),
    /** Shown after answering. */
    explanation: text('explanation'),
    ...timestamps(),
  },
  (t) => [
    index('rule_questions_idea_idx').on(t.ideaId),
    check(
      'rule_questions_answer_is_a_choice',
      sql`case when jsonb_typeof(${t.choices}) = 'array'
        then ${t.answer} >= 0 and ${t.answer} < jsonb_array_length(${t.choices})
        else false end`,
    ),
  ],
);

/** The sheikh's concept map, one for every class. */
export const conceptMapNodes = pgTable(
  'concept_map_nodes',
  {
    id: id(),
    slug: text('slug').notNull().unique(),
    labelAr: text('label_ar'),
    labelEn: text('label_en'),
    /** The sheikh's blanks stay blank until an admin fills them. */
    isBlank: boolean('is_blank').notNull().default(false),
    /** The idea page the box opens. */
    ideaId: uuid('idea_id').references(() => ideas.id, { onDelete: 'set null' }),
    x: doublePrecision('x').notNull(),
    y: doublePrecision('y').notNull(),
    /** Null for the boxes of his original map. */
    createdBy: person('created_by'),
    ...timestamps(),
  },
  (t) => [
    index('concept_map_nodes_idea_idx').on(t.ideaId),
    index('concept_map_nodes_created_by_idx').on(t.createdBy),
  ],
);

const mapNode = (name: string) =>
  uuid(name)
    .notNull()
    .references(() => conceptMapNodes.id, { onDelete: 'cascade' });

export const conceptMapEdges = pgTable(
  'concept_map_edges',
  {
    id: id(),
    fromNode: mapNode('from_node'),
    toNode: mapNode('to_node'),
    label: text('label'),
    createdBy: person('created_by'),
    ...timestamps(),
  },
  (t) => [
    index('concept_map_edges_from_idx').on(t.fromNode),
    index('concept_map_edges_to_idx').on(t.toNode),
    index('concept_map_edges_created_by_idx').on(t.createdBy),
  ],
);

const WORD_KINDS = ['ism', 'verb', 'particle'] as const;

/** The shared word list. Learners copy words from it into their own banks (`vocab_*.word_id`). */
export const words = pgTable(
  'words',
  {
    id: id(),
    kind: text('kind', { enum: WORD_KINDS }).notNull(),
    /** With harakat. */
    arabic: text('arabic').notNull(),
    /** Made from `arabic`, without the marks core's `stripMarks` removes: for search. */
    arabicBare: text('arabic_bare')
      .notNull()
      .generatedAlwaysAs(
        sql.raw(String.raw`regexp_replace("arabic", '[\u064B-\u065F\u0670]', '', 'g')`),
      ),
    english: text('english').notNull(),
    plurals: textArray('plurals'),
    masdars: textArray('masdars'),
    /** The root's letters in order, like `root` in the learners' vocab tables. */
    rootLetters: textArray('root_letters'),
    /** Made from `root_letters`, joined (كتب); null when there are none. */
    root: text('root').generatedAlwaysAs(sql`nullif(join_letters("root_letters"), '')`),
    /** Verbs only: the present tense. */
    present: text('present'),
    facts: facts(),
    /** Where it was taught. */
    lessonId: uuid('lesson_id').references(() => lessons.id, { onDelete: 'set null' }),
    weekId: uuid('week_id').references(() => weeks.id, { onDelete: 'set null' }),
    inQisas: boolean('in_qisas').notNull().default(false),
    /** Set when `approvals` verify the current text; cleared when it changes. */
    verifiedAt: timestamp('verified_at', { withTimezone: true }),
    source: source().notNull(),
    sourceRef: sourceRef(),
    ...timestamps(),
  },
  (t) => [
    // Words have no slug, so loading the list again finds them by this.
    unique('words_source_ref_unique').on(t.source, t.sourceRef),
    index('words_arabic_bare_idx').on(t.arabicBare),
    index('words_root_idx').on(t.root),
    index('words_lesson_idx').on(t.lessonId),
    index('words_week_idx').on(t.weekId),
    check('words_kind_check', oneOf(t.kind, WORD_KINDS)),
    check('words_source_check', oneOf(t.source, SOURCES)),
    check('words_plurals_ism_only', sql`${t.kind} = 'ism' or cardinality(${t.plurals}) = 0`),
    check('words_masdars_verb_only', sql`${t.kind} = 'verb' or cardinality(${t.masdars}) = 0`),
    check('words_present_verb_only', sql`${t.kind} = 'verb' or ${t.present} is null`),
  ],
);

const APPROVAL_TARGETS = ['sentence', 'word'] as const;
const APPROVER_ROLES = ['editor', 'admin'] as const;

/**
 * One person's approval of one version of a sentence or word. An edit changes the hash, so
 * earlier approvals stop counting. `target_id` has no foreign key: it names either table.
 */
export const approvals = pgTable(
  'approvals',
  {
    id: id(),
    targetType: text('target_type', { enum: APPROVAL_TARGETS }).notNull(),
    targetId: uuid('target_id').notNull(),
    userId: owner(),
    /** The approver's role at the time. */
    asRole: text('as_role', { enum: APPROVER_ROLES }).notNull(),
    /** A hash of the text that was approved. */
    contentHash: text('content_hash').notNull(),
    ...timestamps(),
  },
  (t) => [
    unique('approvals_once_per_version').on(t.targetType, t.targetId, t.userId, t.contentHash),
    index('approvals_user_idx').on(t.userId),
    check('approvals_target_type_check', oneOf(t.targetType, APPROVAL_TARGETS)),
    check('approvals_as_role_check', oneOf(t.asRole, APPROVER_ROLES)),
  ],
);

const REPORT_TARGETS = ['sentence', 'word', 'idea', 'worked_answer', 'lesson'] as const;
const REPORT_STATUSES = ['open', 'fixed', 'dismissed'] as const;

/** A mistake a learner reported in shared content. */
export const reports = pgTable(
  'reports',
  {
    id: id(),
    userId: owner(),
    targetType: text('target_type', { enum: REPORT_TARGETS }).notNull(),
    targetId: text('target_id').notNull(),
    message: text('message').notNull(),
    status: text('status', { enum: REPORT_STATUSES }).notNull().default('open'),
    handledBy: person('handled_by'),
    handledAt: timestamp('handled_at', { withTimezone: true }),
    ...timestamps(),
  },
  (t) => [
    index('reports_user_idx').on(t.userId),
    index('reports_handled_by_idx').on(t.handledBy),
    index('reports_status_idx').on(t.status),
    check('reports_target_type_check', oneOf(t.targetType, REPORT_TARGETS)),
    check('reports_status_check', oneOf(t.status, REPORT_STATUSES)),
    // Not `handled_by`: it empties when the admin's account is deleted.
    check('reports_handled_check', sql`(${t.status} = 'open') = (${t.handledAt} is null)`),
  ],
);

const PRACTICE_ITEMS = ['word', 'diagram_label', 'rule_question'] as const;

/** A learner's running score on each thing they practise. */
export const practiceProgress = pgTable(
  'practice_progress',
  {
    userId: owner(),
    itemType: text('item_type', { enum: PRACTICE_ITEMS }).notNull(),
    /** A word's id, a rule question's id, or a line and label together. */
    itemId: text('item_id').notNull(),
    right: integer('right').notNull().default(0),
    wrong: integer('wrong').notNull().default(0),
    streak: integer('streak').notNull().default(0),
    /** A flashcard the learner marked as known. */
    known: boolean('known').notNull().default(false),
    lastSeenAt: timestamp('last_seen_at', { withTimezone: true }).notNull().defaultNow(),
    ...timestamps(),
  },
  (t) => [
    primaryKey({ columns: [t.userId, t.itemType, t.itemId] }),
    check('practice_progress_item_type_check', oneOf(t.itemType, PRACTICE_ITEMS)),
    check(
      'practice_progress_not_negative',
      sql`${t.right} >= 0 and ${t.wrong} >= 0 and ${t.streak} >= 0`,
    ),
  ],
);

const STAT_KINDS = ['words', 'labels', 'rules', 'lines'] as const;

/** A learner's totals for a day: at most four rows a day, and nothing stored per answer. */
export const learnerDailyStats = pgTable(
  'learner_daily_stats',
  {
    userId: owner(),
    /** In the learner's time zone, so a late session counts for the right day. */
    day: date('day').notNull(),
    kind: text('kind', { enum: STAT_KINDS }).notNull(),
    /** Answers given, or lines completed. */
    attempts: integer('attempts').notNull().default(0),
    /** Right answers; stays 0 for lines. */
    correct: integer('correct').notNull().default(0),
    minutes: integer('minutes').notNull().default(0),
    ...timestamps(),
  },
  (t) => [
    primaryKey({ columns: [t.userId, t.day, t.kind] }),
    check('learner_daily_stats_kind_check', oneOf(t.kind, STAT_KINDS)),
    check(
      'learner_daily_stats_counts_check',
      sql`${t.correct} between 0 and ${t.attempts} and ${t.minutes} >= 0`,
    ),
  ],
);
