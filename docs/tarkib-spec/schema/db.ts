/**
 * Persistence sketch for PostgreSQL + Drizzle (matches the chosen stack).
 * Pattern: JSONB snapshot per analysis + append-only op log + a derived edge table for search.
 */
import { pgTable, text, integer, jsonb, timestamp, primaryKey, index } from 'drizzle-orm/pg-core';

export const sourceTexts = pgTable('source_texts', {
  id: text('id').primaryKey(),
  bookId: text('book_id'), // preloaded books
  locator: text('locator'), // e.g. "56:75-77"
  reading: text('reading'),
  text: text('text').notNull(),
  revision: integer('revision').notNull().default(1),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const registryVersions = pgTable('registry_versions', {
  version: text('version').primaryKey(), // immutable once published, e.g. "0.1.0"
  compiled: jsonb('compiled').notNull(), // CompiledRegistry
  publishedAt: timestamp('published_at').defaultNow().notNull(),
});

export const userTerms = pgTable('user_terms', {
  id: text('id').primaryKey(), // "user/role/..."
  ownerId: text('owner_id').notNull(),
  kind: text('kind').notNull(), // role | cx | rel | ...
  definition: jsonb('definition').notNull(),
  promotedTo: text('promoted_to'), // registry ID once adopted upstream
});

export const analyses = pgTable(
  'analyses',
  {
    id: text('id').primaryKey(),
    sourceId: text('source_id').notNull().references(() => sourceTexts.id),
    ownerId: text('owner_id').notNull(),
    registryVersion: text('registry_version').notNull().references(() => registryVersions.version),
    doc: jsonb('doc').notNull(), // AnalysisDoc
    seq: integer('seq').notNull().default(0), // last applied op
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (t) => [index('analyses_source_idx').on(t.sourceId)],
);

export const analysisOps = pgTable(
  'analysis_ops',
  {
    analysisId: text('analysis_id').notNull().references(() => analyses.id),
    seq: integer('seq').notNull(),
    op: jsonb('op').notNull(), // Op
    inverse: jsonb('inverse').notNull(), // Op
    at: timestamp('at').defaultNow().notNull(),
  },
  (t) => [primaryKey({ columns: [t.analysisId, t.seq] })],
);

/** Rebuilt from `doc` on save; lets users search "every hal realised by a nominal clause". */
export const analysisEdges = pgTable(
  'analysis_edges',
  {
    analysisId: text('analysis_id').notNull().references(() => analyses.id),
    edgeId: text('edge_id').notNull(),
    parentConstruction: text('parent_construction'),
    role: text('role'),
    childKind: text('child_kind').notNull(), // leaf | implicit | composition | choice
    childConstruction: text('child_construction'),
    childClass: text('child_class'),
  },
  (t) => [
    primaryKey({ columns: [t.analysisId, t.edgeId] }),
    index('edges_role_idx').on(t.role),
    index('edges_child_cx_idx').on(t.childConstruction),
  ],
);
