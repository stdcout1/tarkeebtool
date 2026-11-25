/**
 * The analysis document (spec §10, docs/tarkib-spec/schema/model.ts): source text, stand-off
 * segments, a graph of leaf / implicit / composition / choice nodes with roles on edges, typed
 * relations, and readings. The Zod schema mirrors schema/analysis.schema.json (closed objects),
 * so `checkSchema` is invariant I8.
 */
import { z } from 'zod';

export type Id = string;
export type TermId = string;
export type Position = 'rafa' | 'nasb' | 'jarr' | 'jazm' | 'none';

export const DOC_SCHEMA = 'tarkib-analysis@0.2' as const;

const Provenance = z.strictObject({
  source: z.string(),
  locator: z.string().optional(),
  note: z.string().optional(),
});
const Override = z.strictObject({
  rule: z.string(),
  reason: z.string().optional(),
  source: Provenance.optional(),
  by: z.string().optional(),
  at: z.string().optional(),
});
const AttrMap = z.record(z.string(), z.union([z.string(), z.array(z.string())]));
const PositionZ = z.enum(['rafa', 'nasb', 'jarr', 'jazm', 'none']);

const base = {
  id: z.string(),
  attrs: AttrMap.optional(),
  notes: z.string().optional(),
  provenance: z.array(Provenance).optional(),
  overrides: z.array(Override).optional(),
};

const Leaf = z.strictObject({
  ...base,
  kind: z.literal('leaf'),
  segmentId: z.string(),
  wordClass: z.string().optional(),
});
const Implicit = z.strictObject({
  ...base,
  kind: z.literal('implicit'),
  implicitKind: z.enum(['mustatir', 'mahdhuf', 'muqaddar', 'contained']),
  necessity: z.enum(['wujuban', 'jawazan']).optional(),
  text: z.string().optional(),
  wordClass: z.string().optional(),
  anchor: z
    .strictObject({ segmentId: z.string(), side: z.enum(['before', 'after', 'inside']) })
    .optional(),
});
const RoleEdge = z.strictObject({
  id: z.string(),
  childId: z.string().nullable(),
  role: z.string().nullable(),
  qualifiers: z.array(z.string()).optional(),
  position: PositionZ.optional(),
  overrides: z.array(Override).optional(),
});
const Composition = z.strictObject({
  ...base,
  kind: z.literal('composition'),
  construction: z.string().nullable(),
  children: z.array(RoleEdge),
  facets: z.record(z.string(), z.string()).optional(),
});
const Alternative = z.strictObject({
  id: z.string(),
  label: z.string().optional(),
  nodeId: z.string(),
  role: z.string().nullable().optional(),
  qualifiers: z.array(z.string()).optional(),
  relationIds: z.array(z.string()).optional(),
  schools: z.array(z.string()).optional(),
  provenance: z.array(Provenance).optional(),
});
const Choice = z.strictObject({
  ...base,
  kind: z.literal('choice'),
  label: z.string().optional(),
  alternatives: z.array(Alternative),
});
const Endpoint = z.union([
  z.strictObject({ node: z.string() }),
  z.strictObject({ edge: z.string() }),
  z.strictObject({ abstract: z.string() }),
  z.strictObject({
    external: z.strictObject({
      doc: z.string(),
      node: z.string().optional(),
      segment: z.string().optional(),
    }),
  }),
  z.strictObject({ context: z.string() }),
]);
const Relation = z.strictObject({
  id: z.string(),
  type: z.string(),
  from: Endpoint,
  to: Endpoint,
  attrs: z.record(z.string(), z.string()).optional(),
  provenance: z.array(Provenance).optional(),
});
const Reading = z.strictObject({
  id: z.string(),
  label: z.string(),
  select: z.record(z.string(), z.string()),
  schools: z.array(z.string()).optional(),
  provenance: z.array(Provenance).optional(),
});
const Segment = z.strictObject({
  id: z.string(),
  sourceId: z.string(),
  span: z.strictObject({ start: z.number().int(), end: z.number().int() }),
  quote: z.strictObject({
    exact: z.string(),
    prefix: z.string().optional(),
    suffix: z.string().optional(),
  }),
  restored: z.string().optional(),
  wordIndex: z.number().int(),
  stale: z.boolean().optional(),
});

export const AnalysisDocSchema = z.strictObject({
  schema: z.enum(['tarkib-analysis@0.1', 'tarkib-analysis@0.2']),
  id: z.string(),
  registry: z.strictObject({
    name: z.literal('tarkib-registry'),
    version: z.string(),
    overlays: z.array(z.string()).optional(),
  }),
  source: z.strictObject({
    id: z.string(),
    text: z.string(),
    revision: z.number().int(),
    locator: z.strictObject({ work: z.string().optional(), ref: z.string().optional() }).optional(),
    reading: z.string().optional(),
  }),
  segments: z.record(z.string(), Segment),
  nodes: z.record(z.string(), z.discriminatedUnion('kind', [Leaf, Implicit, Composition, Choice])),
  roots: z.array(z.string()),
  relations: z.record(z.string(), Relation),
  readings: z.record(z.string(), Reading).optional(),
  meta: z
    .strictObject({
      title: z.string().optional(),
      schools: z.array(z.string()).optional(),
      provenance: z.array(Provenance).optional(),
      createdBy: z.string().optional(),
      updatedAt: z.string().optional(),
    })
    .optional(),
});

export type AnalysisDoc = z.infer<typeof AnalysisDocSchema>;
export type Segment = z.infer<typeof Segment>;
export type LeafNode = z.infer<typeof Leaf>;
export type ImplicitNode = z.infer<typeof Implicit>;
export type CompositionNode = z.infer<typeof Composition>;
export type ChoiceNode = z.infer<typeof Choice>;
export type Alternative = z.infer<typeof Alternative>;
export type RoleEdge = z.infer<typeof RoleEdge>;
export type Relation = z.infer<typeof Relation>;
export type Endpoint = z.infer<typeof Endpoint>;
export type Reading = z.infer<typeof Reading>;
export type Override = z.infer<typeof Override>;
export type Provenance = z.infer<typeof Provenance>;
export type AttrValue = string | string[];
export type Node = LeafNode | ImplicitNode | CompositionNode | ChoiceNode;
export type ImplicitKind = ImplicitNode['implicitKind'];

/**
 * I8: does the document parse against the schema of its version? Returns the issues, if any.
 * The document itself is never replaced by Zod's output, so key order (and therefore the saved
 * JSON) stays exactly as it was: round trips are byte-stable.
 */
export function checkSchema(doc: unknown): string[] {
  const r = AnalysisDocSchema.safeParse(doc);
  return r.success ? [] : r.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`);
}

/** Parses a document (throws on I8 failure) and returns the input object unchanged. */
export function parseDoc(doc: unknown): AnalysisDoc {
  const issues = checkSchema(doc);
  if (issues.length)
    throw new Error(`Not a ${DOC_SCHEMA} document: ${issues.slice(0, 3).join('; ')}`);
  return doc as AnalysisDoc;
}
