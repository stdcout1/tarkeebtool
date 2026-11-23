---
name: tarkeeb-domain
description: Use when touching the tarkeeb grammar model in packages/core — the Analysis graph schema, tagsets (POS, relations, phrases, roles), graph invariants/validation, the case-colour rule, link suggestions, or the generated i'rab text and its golden fixture.
---

# Tarkeeb domain model

Depth: `docs/HANDOFF.md` §5 (domain), §11 (golden fixture). Code: `packages/core`.

## Hard rules

- `packages/core` is framework-free: no React, no DB, no DOM, no Node-only APIs.
- IDs are strings (nanoid), never array indexes — indexes shift when words are split
  or hidden words inserted.
- The analysis graph (JSON, validated with Zod) is the source of truth. SVG and CoNLL-U
  are derived; CoNLL-U is lossy (no phrase nodes).
- Every edit is a pure function `Analysis -> Analysis` (undo/redo comes for free).
- The app never parses automatically. It may only *suggest*; the user accepts/dismisses.

## Glossary

| Term | Meaning |
|---|---|
| Word | Whitespace token as printed. `kind: 'token' \| 'hidden'` |
| Part / segment | User-made piece of a word; a word's segments concatenate exactly to its text |
| Type | `ism` اسم · `fil` فعل · `harf` حرف |
| Role | What a part does (فاعل …); has a case or is a follower (`case: "follow"`) |
| Case | `raf` · `nasb` · `jarr` · `jazm` · `none` |
| Follower (تابع) | نعت، بدل، معطوف، توكيد — take case and colour of their head |
| Edge | dependent → head, `relation` tag, `status: confirmed \| suggested` |
| Phrase | Contiguous run of segments (`from`..`to`) that links as one unit. Kinds POSS مركب إضافي, DESC مركب وصفي, PP جار ومجرور, ADV شبه جملة ظرفية; clause tags S NS VS CS SC. Optional role; links either way |
| Hidden word | Implied word (e.g. ضمير مستتر هُوَ), shown in brackets, no letters in the text |
| متعلق | Relation `link`: a شبه جملة attaching to its verb/noun |

## Schema (`src/schema/`)

Zod schemas, types inferred with `z.infer`. Shape:

```ts
Segment { id; text; type?; pos?; role? }
Word    { id; kind: 'token'|'hidden'; text; segments: Segment[] }
Phrase  { id; tag?: 'POSS'|'DESC'|'PP'|'ADV'|'S'|'NS'|'VS'|'CS'|'SC'; role?; from; to }
Edge    { id; dep; head; relation; status: 'confirmed'|'suggested' }
Analysis { schemaVersion: 1; sentence; words; phrases; edges;
           notes: Record<segmentId, { bank: 'ism'|'fil'|'harf'; entryId }> }
```

Nodes = segments, phrases, hidden words. Edges point dependent → head, one head per node.

## Invariants (`src/graph/validate.ts`)

Violations are returned as warnings (never thrown, never blocking):

1. Each word's segments concatenate exactly to the word text.
2. Each node has at most one head; no cycles.
3. Edges reference existing nodes; phrase spans are contiguous and don't partially overlap.
4. **Complete** = every segment has type and role, and every node except the root(s) has a
   head. Usually one root; clauses joined by a resumption particle may each have one.

## Tagsets (`src/tagsets/*.json`)

JSON, not TS enums (so smaller beginner tagsets can ship without code changes).

- `pos.json` — Quranic Arabic Corpus POS tags with Arabic names.
- `phrases.json` — POSS DESC PP ADV (`group: phrase`), S NS VS CS SC (`group: clause`);
  `attaches: true` (PP, ADV) = links as متعلق, takes no role.
- `relations.json` — the corpus's dependency tags → Arabic label drawn on the link.
- `roles.json` — role chips: `id`, `ar`, `en`, allowed `types`, `case` (or `"follow"`),
  `relation` (default for Connect; `null` for roots / no-relation roles).

## Colour rule (`src/colour/`)

- `caseOf(segment)` = its role's case.
- Follower: `caseOf(head)`, resolved through its edge (recursively).
- Phrase: its role's case, else `none`. Hidden word: from its segment's role.
- A link's colour = the colour of its **dependent**; `none` links use `--link-neutral`.
- Colour is never the only signal: chips always name the role.
- Case tokens live in `src/colour/tokens.ts` (mirrors `apps/web/src/styles/tokens.css`).
  A unit test checks WCAG contrast: text ≥ 7:1, edges/links/focus ≥ 3:1 on paper.

## Suggestions

v1 rule only: a segment with role `ism_majrur` directly after a `harf_jarr` segment that
has no dependent → suggest edge `{dep: majrur, head: jarr, relation: 'gen',
status: 'suggested'}`. Drawn dashed with "suggested · Enter". Enter accepts, Esc dismisses.

## I'rab generator (`src/irab/`)

- Templates in JSON keyed by role (+ case + sign), filled from the graph.
- v1 assumes the visible sign (الظاهرة) with a per-part override.
- **Extend by adding fixtures, not by special-casing code.** Golden fixture:
  `packages/core/test/fixtures/sample-1.json`; expected lines are asserted exactly.

## Vocab banks

Ism (singular, soundPlurals[], brokenPlurals[], english, root[], note) · Verb (past,
present, masdars[], formKind simple|complex, simplePattern 1–6 | complexForm 2–10,
english, root[], note) · Particle (particle, meaning, note). Six simple patterns are in
fixed order (نصر، ضرب، فتح، سمع، كرم، حسب) — see HANDOFF §5d.
