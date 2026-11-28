# Handoff: bring the app in line with the tarkīb spec (v0.2)

## Goal

Make the existing tarkīb app implement the theory in this folder. The UI is done: keep its look, layout and design system. Change the domain model, storage, editor behaviour and generated output so they match the spec. The app was built on an earlier model (dependent → head links, contiguous phrase spans); the spec replaces that model.

## Inputs (this folder)

- `SPEC.md` is the specification and the source of truth for the model, editing, validation, rendering and generated text.
- `registry/` holds every grammatical term. Labels, menus, checks and generated text must come from here, not from hard-coded grammar.
- `schema/` holds the analysis and registry types, a database sketch and the JSON Schema.
- `examples/` holds eight analyses that must work in the app.
- `tools/` holds the reference validator. Its output defines what the app's version must produce. (The narrative generator `narrate.py` was retired: the app's projections in `packages/core/src/project/` are the reference for generated text.)

Read `SPEC.md` in full before changing anything. Where the spec and the current code disagree, the spec wins. Where the spec is silent, keep what the app already does. If following the spec needs a product decision the UI doesn't settle, ask before building it.

## Done means

1. Analyses are stored and edited in the spec's model (Section 10). That includes implicit nodes, discontinuous groups, relations, alternatives and readings.
2. All eight examples load, pass the spec's integrity checks, render in the existing sentence card and survive save and reload unchanged.
3. Every label, menu and advisory comes from the registry. That includes the tarkīb labels and groupings (`school/tarkib`) and the authority-tagged facets.
4. The card's generated text offers both the word-by-word iʿrāb (Section 10.5) and the tarkīb narrative (Section 10.6). For the examples, both texts match the golden files in `packages/core/test/fixtures/`.
5. Analyses already saved in the old format still open, or you report that there are none.
6. Tests cover all of the above. Existing tests pass, or you update them and say why.

## Fixed rules

- The app never analyses grammar: no parsing, tagging or inference, and nothing changes without a user action. Suggestions only as the spec allows (off by default, never applied automatically).
- Only the spec's integrity invariants may block an edit. Grammar checks are advisories the user can override.
- Keep the current UI. Add controls only where the spec needs something the UI can't express, in the same visual language.
- Never import book text by PDF text extraction (gap G31).

## Out of scope

The Urdu narrative (blocked, gap G32), PDF import, practice mode, accounts and a mobile layout.

## When you finish

Report what changed, where you departed from the spec and why, which spec gaps you ran into (by G-number), and your open questions. Log decisions in `docs/decisions.md`.
