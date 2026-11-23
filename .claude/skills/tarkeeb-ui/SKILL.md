---
name: tarkeeb-ui
description: Use when building or changing any tarkeeb screen or component in apps/web — the editor (toolbar, sentence card, popovers, notes card), the SVG diagram renderer, vocab bank pages, ui/ primitives, design tokens, fonts, RTL handling or colour contrast.
---

# Tarkeeb UI

Depth: `docs/HANDOFF.md` §3 (structure), §6 (layout geometry), §7 (tokens).
Design canvas (private): https://claude.ai/artifact/1FPwZndm87cAjMB7rDmYj4 (artifact slug
`02028cf0-17b3-4bdf-95a4-f5d6962122a3`). **Every UI change must also be made in its frames**
(`project/*.dc.html`); read the type's `SKILL.md` before editing them.
Related third-party skills: `frontend-design`, `color-system`, `accessibility-audit`,
`localization-design`, `design-token`, `typography-scale`, `visual-hierarchy`.

## Hard rules

- **Tokens are the only source of values.** Colours, spacing, radii, shadows and fonts
  come from `apps/web/src/styles/tokens.css` (mirrored in `packages/core/src/colour/tokens.ts`).
  No hard-coded values in components. Diagram geometry numbers come from `core/layout`.
- CSS Modules + CSS custom properties. No Tailwind.
- **One filled (ink) primary button per view.** Secondary = outlined `--border-default`.
  Tertiary = underlined text.
- Hit targets ≥ 44px.
- Arabic content: `dir="rtl" lang="ar"`. UI chrome is LTR. Use logical properties
  (`margin-inline-start`, `text-align: start`).
- Never fake-bold Arabic: Amiri ships a real 700 (`@fontsource/amiri/700.css`).
- Contrast: text ≥ 7:1, outlines/chip edges/links/focus ring ≥ 3:1 against paper.
- نصب is red, جزم is teal (not green) — red/green colour-blind safety.
- Colour is never the only signal; every chip names its role.
- Dashed outline = empty / not analysed / add, everywhere.

## Routes

`/` → first unfinished sentence · `/books/:bookSlug/:position` editor ·
`/vocab/isms|verbs|particles` banks.

## Editor

- **Top bar** (gold, one row). Left: Select V, Split S, Connect C, Hidden H, Phrase P,
  Erase E, Undo/Redo. Centre: ‹ prev · book title / "Sentence n of m" · next ›
  (Next becomes the filled button when complete). Right: type segmented control
  اسم/فعل/حرف, Role ▾, Notes, Vocab link.
- **Sentence card**: paper, centred, max 1056px, grows downward; a layer appears only
  when it has content: Words → Type → Role → Links → Phrases → generated i'rab.
  Uppercase caption row labels on the left. Header: "Sentence n", word/part count,
  status (Not started / "4 of 6 parts labelled" + bar / Complete pill), Export.
- **Labelling flow** (`docs/HANDOFF-labelling-flow.md`): clicking a part with no role opens the
  label popover (`editor/label/`) — type step (1 2 3, S splits) → role step (common roles by group,
  a search field for the rest, Backspace = back) → the next unlabelled part opens by itself.
  State is the pure reducer in `label/labelFlow.ts` (rules numbered as in the handoff §3b);
  `label/runtime.ts` dispatches and runs effects. Positioned with Floating UI, portalled to body.
- **Split popover**: one key per grapheme via `Intl.Segmenter({granularity:'grapheme'})`, drag or
  Shift+←/→, Enter = Make part; closing after a cut opens the type step on the word's first part.
- **Notes card** opens below the sentence card; primary = Save to vocab bank.
- **Corner controls** (bottom-left, fixed): Info (modal: steps, keys, colour key) and Settings
  (popover above the gear; Suggestions switch, off by default, kept in localStorage).
- Icons: Lucide via `ui/Icon` names only. Modals: `ui/Modal` (native `<dialog>`).

## Diagram geometry (computed in `core/layout`, drawn by `render/`)

960px host, 8px grid. Tile width = ceil8(max(text + 16 + max(0, 16·letters − 40), chips + 16,
56)) — long words get extra room. Words right-to-left, 48px gap; parts of one word 8px apart on a
shared tint (radius 20). Per part: tile y16 h80 · type chip y112 h24 · role chip y144 h32 ·
bar y192 h8 (links start at y200). Level-1 links bottom at y248, label pill y256 h24.
Phrases: bracket y294–304, label y312, node dot y344–352, links from y352. Deeper levels
bottom at y400, y456 … (+56). Short links first; height map so lines never cross labels;
separate ports per head. Stroke 2.5, suggestions dashed `6 6`, arrowhead at the head.
Text widths are measured in the browser and passed into layout (core stays DOM-free).

## Editor state and interaction

- `editor/store.ts`: `useDoc` (analysis + zundo history; `loadDoc` resets history) and `useUi`
  (tool, selection, pending two-click source, open popover, notes, dismissed suggestions).
- Every edit goes through `apply(coreOp)` — add new behaviour as a pure op in
  `packages/core/src/graph/edit.ts` with a test, not as ad-hoc state changes.
- Keys: V S C H P E tools, Ctrl/Cmd+Z / Shift+Ctrl/Cmd+Z, Enter accepts the selected part's
  suggestion, Esc cancels pending → closes popover → dismisses suggestion → deselects.
- Previews: `/preview/sample-1` (golden fixture) and `/preview/blank` (bare sentence); neither saves.

## Motion

Full spec: `docs/HANDOFF-labelling-flow.md` §5. Principles: purposeful (show where things come
from), quick (≤ 300 ms each, most 200), physical (arrive decelerating, leave accelerating and twice
as fast; the spring only for a role chip landing), still text (Arabic letters never move on their
own; containers do).

- **Never hard-code a duration, delay or easing.** Tokens and primitives live only in
  `styles/motion.css` (`--dur-instant|fast|normal|moderate`, `--ease-standard|enter|exit|spring`,
  `--stagger`, `--advance-pause`) and mirror in `ui/motion.ts` (`DUR`, `ADVANCE_PAUSE`,
  `TOAST_HOLD`); a drift test keeps them equal.
- Presence: `usePresence(open, exitMs)` + `data-motion="pop|pop-up|modal|toast"` and
  `data-state`. One-shots: `.m-land .m-rise .m-line .m-fade`; staggered children: `data-stagger` +
  `staggerIndex(i)`. Transitions: `.m-glide .m-grow .m-fill .m-move .m-tile .m-state .m-press`
  (every button gets `m-state m-press` from `buttonClass`).
- `render/appear.tsx`: `<Appear as cls>` animates only elements that mount after the first
  paint — nothing animates on page load, and a re-render never replays an entrance.
- Links fade, never draw on, and hide while words move. Reduced motion: one `:root` override
  zeroes every duration; appearing things still fade over 100 ms; JS timers use
  `useReducedMotion()`.

## Type scale

caption Inter 12/16·600 uppercase +0.05em · small 14/20 · body 16/24 · subhead 20/28·600 ·
title 32/40·600 · ar.label Amiri 16/24 (Arabic minimum) · ar.chip 20/28·700 ·
ar.body 24/40 · ar.heading 32/48·700 · ar.sentence 40/56 · ar.display 56/72·700.

## Testing

Vitest + Testing Library for components. Playwright for e2e and screenshots (see the
`webapp-testing` skill; this repo uses the Node `@playwright/test` API rather than Python;
browsers come from devenv).
Phase 5 reference: golden fixture at 1440px matches the "3 · Complete" frame.
