# Labelling flow v2: the cursor flow, and how it was chosen

On 2026-11-27 three labelling flows were built side by side, each in its own branch from
`ui-flow`: **A · Vim** (this one), **B · Guided** and **C · Palette**. The user tried all three and
chose A. This file is the record: what A is, its keys, its benchmark against the other two, its
tests, the decisions taken while building it, and what is still open. (It started as the branch's
`BENCHMARK.md`; it moved here so the merged branch doesn't carry a per-branch file.) The
interaction spec is `docs/HANDOFF-labelling-flow.md` §3; the decisions, one line of why each, are
in `docs/decisions.md`, "Labelling flow v2 — A · Vim".

## The approach

A **cursor** always sits on one node of the diagram — a part, a group's bracket label, an empty
slot or a relation label — and the cursor **is DOM focus**: the whole diagram is one Tab stop
(roving tabindex) and a screen reader reads the node under it. You drive it like vim: motions
move it (h l / ← → on screen, RTL-aware; w b in reading order; j k down to the parent bracket and
back up; n to the next thing that needs a label; f + a letter to jump to anything on screen), and
short verbs act on it (1 2 3 type, r role, c construction, s split, o implied word, a relate, v …
g group, x erase, . repeat, u undo). Menus stay **on the word**, anchored as before, but are
**search first**: the field has focus the moment a menu opens, a ranked search finds فاعل from
fa'il, faa'il, fail or subject, Enter or 1–9 picks, Backspace steps back. After a part's role the
next part that needs work opens by itself (the app's rhythm), but grouping never starts by itself:
**you** pick what's next (`v` to select, `g` to group), and the sentence's own group never opens by
itself either — when nothing else needs a label, the cursor waits on the sentence's label and Enter
labels it. The toolbar's tools became one-shot verbs; a mode pill (NORMAL · VISUAL (2) · RELATE
ذَهَبْ → ? · FILL · HINTS) and a which-key hint line under the card say what applies right now; `?`
lists every key from the one keymap table.

The same rules hold on every screen: the Contents panel, the tabs, the Library, the vocab bank and
My terms are search first, move with the same keys (each list one Tab stop), give focus back to
whatever opened a menu, card or panel, and never let a single key fire in a field or behind a
modal.

## Try it in 60 seconds

Sign in, open **`/preview/blank`** (the practice sentence, nothing saved), then:

1. `n` — the cursor lands on ذَهَبْتُ. `s` splits it (last letter preselected), `Enter` cuts,
   `Esc` closes: the type step opens on ذَهَبْ.
2. `2` (فعل), `Enter` (the top role, فعل). تُ opens by itself: `1`, type `fa`, `Enter`.
3. مِنَ: `3`, `jar`, `Enter`. البَيْتِ: `1`, `maj`, `Enter`.
4. إِلَى opens: `Esc`, `w` (to المَسْجِدِ), `.` (labelled like البَيْتِ; the cursor wraps back to
   إِلَى), `3`, `jar`, `Enter`.
5. `v`, `h`, `g` (groups إِلَى + المَسْجِدِ) → `Enter` (جار ومجرور) → `mut`, `Enter` (متعلق). No other
   group needs work, so the cursor waits on the sentence's label: "Grouping done? Enter labels the
   sentence. More to group? Go to a word, then v."
6. `f`, `d` (jump to مِنَ), `v`, `h`, `g`, `Enter`, `mut`, `Enter`. The cursor is back on the
   sentence's label: `Enter`, `Enter` (جملة فعلية), `Enter` (جملة ابتدائية). **Complete**, and focus
   moves to Next.

Press `?` at any time for the key sheet. With the mouse: click a word, pick its type and role;
Shift-click to select several, then Group in the toolbar (or "Group them" under the card).

Outside the editor: open the Contents panel from the toolbar's title (Shift+Tab from the diagram,
then Enter): the current sentence's square has focus; `h` `l` `j` `k` move, Enter opens, Esc closes.
On the vocab bank or My terms, `/` goes to the search, `↓` into the results, Esc clears and then
leaves the search.

## The keymap (`apps/web/src/editor/keymap.ts`)

One table feeds the key handlers, `aria-keyshortcuts`, the `<Kbd>` hints, the `?` key sheet, the
Info modal's key list and the which-key line. Letters and digits match the physical key
(`e.code`), so every shortcut works with an Arabic layout active. No single key fires while typing
in a field, while a modal is open, or with focus inside a popover, menu or card (there only Ctrl/⌘
undo and redo reach through).

| Section | Keys | Does | Modes |
|---|---|---|---|
| Move | `h` `←` · `l` `→` | Neighbour on the left (the next word) · on the right | normal, visual, relate, fill |
| Move | `w` · `b` | Next · previous node in reading order (parts, then groups bottom-up) | all moving modes |
| Move | `j` `↓` · `k` `↑` | Down to the parent bracket · up to the child you came from, else the head, else the first child | all moving modes |
| Move | `0` · `$` | First · last part | all moving modes |
| Move | `n` · `N` | Next · previous node that still needs a label (part without class/role, group without construction/role, empty slot) | all moving modes |
| Move | `f` + letters | Jump: a letter hint (home row first) on every node on screen | all moving modes |
| Move | `Shift+←` `Shift+→` | Extend the selection (starts visual mode) | normal, visual |
| Label | `Enter` | What a click does (part: type → role; group: construction → role; hole: fill). Visual: group. Relate: relate here. Fill: fill here | all moving modes |
| Label | `1` `2` `3` | Make the cursor's part اسم / فعل / حرف, then its role menu opens | normal |
| Label | `r` · `c` | Role menu (part or group) · construction menu (group) | normal |
| Label | `.` | Repeat the last labelling (type+role, or construction+role), then move to the next node that needs it | normal |
| Build | `s` · `o` | Split the word · add an implied word after the part | normal |
| Build | `a` | Relate: mark the source; move to the target; `Enter` or `a` opens the relation menu | normal, relate |
| Build | `v` · `Space` · `g` | Visual mode · add/remove one node (gaps are fine) · group the selection | normal/visual · normal/visual · visual |
| Build | `x` · `-` | Erase (clear labels / remove implied word / ungroup / remove slot or relation) · collapse/expand a group | normal |
| Edit | `u`, `Ctrl+Z` · `Ctrl+R`, `Ctrl+Shift+Z` | Undo · redo | all moving modes |
| View | `i` · `m` · `[` `]` · `?` | Inspector · notes · previous/next sentence · key sheet | normal |
| View | `Esc` | The pending advance only → the open menu → hints/fill/relate/visual → a waiting tool → the selection | all |
| Contents, vocab and terms | `h` `←` · `l` `→` | Previous · next square or tab (the particles grid is right to left) | list |
| Contents, vocab and terms | `k` `↑` · `j` `↓` | The square or row above · below; `↓` from a search goes to its first result, `↑` from the first result back to the search | list |
| Contents, vocab and terms | `Home` · `End` | First · last square, tab or row | list |
| Contents, vocab and terms | `Enter` | Open the focused sentence, book, tab or entry | list |
| Contents, vocab and terms | `/` | Go to the search (vocab bank, My terms), from anywhere on the page | list |
| Contents, vocab and terms | `Esc` | In a search: clear it, then leave it for the list. In a field: leave it. In a panel, card or menu: close it; focus goes back to what opened it | list |

In every search menu: `↑` `↓`, `Ctrl+J`/`Ctrl+K`, `Ctrl+N`/`Ctrl+P` move the highlight (`←` `→`
too with an empty field); `Enter` picks; `1`–`9` pick; `Backspace` in the empty field steps back;
`Esc` closes. Old tool keys moved: Select V → `Esc`, Implicit H → `o`, Relate R → `a`, Erase E →
`x`, Group G → `v` … `g` (Split stays `s`).

## The three flows compared

All three were measured on the same task: `/preview/blank`, building the practice sentence
ذَهَبْتُ مِنَ البَيْتِ إِلَى المَسْجِدِ to "Complete" exactly as `building.spec.ts` does (split ذَهَبْتُ;
label six parts; two جار ومجرور groups, each متعلق; the root جملة فعلية / جملة ابتدائية). Before v2,
`building.spec.ts` took **46 mixed actions** (30 clicks and 16 keys).

| Flow | Idea | Keyboard only | Pointer only |
|---|---|---|---|
| **A · Vim (chosen)** | A cursor on the diagram and single-key verbs; menus stay on the word, search first | 49 keys (17 are typed search letters) | 30 clicks |
| B · Guided | The app keeps a queue of open work and asks one question at a time in a bar docked under the diagram. The bar's field never loses focus; letter hints pick group members; Esc pauses for vim motions | 35 keys (digits where possible) | 28 clicks |
| C · Palette | Vim motions and Shift-extend select; Enter opens one box at the selection, listing every word class, role, construction, preset and action, ranked by fit (the interface tarkīb spec §13.3 sketches) | 37 keys (digits where possible) | 29 clicks |

These are A's counts as they stood when the user compared the flows. After the choice, A's groups'
advance stopped opening the sentence's menu by itself (see "Decisions"): the keyboard count stayed
**49** (an Esc gave way to an Enter) and the pointer count became **31** (one click on the
sentence's label).

**Why A:** the user's call, after trying all three. B and C, and their branches, were deleted.

## Benchmark

`apps/web/e2e/benchmark.spec.ts`, two tests on `/preview/blank`, each building the practice
sentence to "Complete" as above, asserting every label, both groups, the root, the status and the
first i'rab line. Waiting for the screen is not counted.

| Flow | Count | Notes |
|---|---|---|
| **Keyboard only** (A · Vim) | **49 keys** | `page.keyboard` only, no click/focus/mouse. Every `press` counts 1, every typed character 1. 17 of the 49 are search characters (`fa`, `jar`, `maj`, `jar`, `mut`, `mut`); the search is deterministic (it doesn't depend on the learner's usage ranking). By phase: split 4 (`n s Enter Esc`), labels 24, groups and the sentence 21 |
| **Pointer only** (A · Vim) | **31 clicks** | Clicks only, no keyboard at all (Split into parts, Make part, Close split, Group in the toolbar, Group them, the sentence's label) |
| Baseline (`ui-flow`), as `building.spec.ts` drives it | 46 actions | 30 clicks + 16 keys (it reopens each word and presses Esc after each label) |
| Baseline (`ui-flow`), shortest mixed path, by count | ≈ 31 actions | click, S, Enter, Esc; 12 type/role clicks; G + 2 clicks + Enter + 2 = 6; sticky Group: 2 clicks + Enter + 2 = 5; V + root label + 2 = 4 |

Keyboard-only was barely possible on `ui-flow` (every tile, chip and label a Tab stop; menus
focused their first chip; typing a role took Tab → type → Shift+Tab → Enter). Here it is the
fastest way through: no aiming, the pointer never needed.

Command (from the repo root, inside the devenv shell; e2e starts its own servers on the worktree's
e2e ports and the test database):

```sh
npm run e2e -w @tarkeeb/web -- e2e/benchmark.spec.ts
# prints "BENCHMARK keyboard only: 49 keys" and "BENCHMARK pointer only: 31 clicks";
# both are also test annotations (benchmark: keyboard only / pointer only).
```

Screenshots (written by e2e into `apps/web/test-results/`): `lf-first-question.png` (the type
step after the split), `lf-search.png` (the role menu searching "fa"), `lf-grouping.png` (VISUAL
(2), the selection and Group them), `lf-sentence-waits.png` (the cursor on the sentence's label,
the hint line saying how to label it), `lf-hints.png` (jump hints), `lf-complete.png`,
`lf-keys.png` (the `?` sheet, from `cursor.spec.ts`), `kb-contents.png` (the Contents panel
driven from the keyboard) and `kb-vocab.png` (from `keyboard.spec.ts`), and `flow-A-type.png`,
`flow-B-role.png`, `flow-C-next.png` (from `labelling.spec.ts`).

Search cost: `rankTerms` over all 112 roles takes ~37 µs per query (one per keystroke). `npm run
bench` (core hot paths on the eight spec examples) ran green; search is not on its paths.

## Environment

- Counts taken on `20c8b27` (the code; the commits after it change docs and one line of Info
  modal text). They are exact counts, not timings, so machine load doesn't change them; they held
  over three repeated runs (`--repeat-each=3`).
- Node v24.22.2; Chromium from devenv's Playwright (`@playwright/test` pinned to nixpkgs');
  viewport 1440 × 1320.
- Machine: Linux 6.18, load average ≈ 1.5 during the runs. The comparison counts for B and C were
  taken by their own branches on the same task.

## Tests

- Unit (Vitest): `packages/core/test/search.test.ts` (fa'il, faa'il, fail, فاعل, فَاعِل, subject →
  فاعل first; mafool, maf'ul, maful → مفعول به; jarr/jar → حرف جر and جار ومجرور; mudaf ilayh →
  مضاف إليه; tiers; caller order; glosses never match across spaces);
  `apps/web/src/editor/nav.test.ts` (motions, reading order, parent/child, head, next needing work,
  holes, the groups' advance skipping the sentence's group, `sentenceTodo`, ranges, hints, hints
  only on screen), `keymap.test.ts` (no two shortcuts collide in a mode, the `list` mode included;
  physical keys, Arabic layout, modifiers, modes, aria-keyshortcuts, which-key, list motions),
  `vim.test.ts` (visual picks, Space, the mode pill, Esc order, `.` ops),
  `label/labelFlow.test.ts` (the reducer, plus Esc during the advance and keys 1 2 3),
  `ui/SearchMenu.test.tsx` (focus, highlight keys, Enter, digits never typed, Backspace, clicks),
  `ui/roving.test.ts` (grid steps by row and order, right to left, h j k l and arrows, ↑ ↓ only in
  a field, the search field's Esc and ↓).
- E2E: `benchmark.spec.ts`; `cursor.spec.ts` (one Tab stop, motions, Arabic layout, hints, hints
  only on screen in a narrow window, no keys behind the Info modal, the key sheet, x/u/r/c/-,
  visual + Space + g, the split popover keeping Tab inside, relate, completion → Next focused and
  filled on a real book sentence); `keyboard.spec.ts` (a keys-only walk with no pointer at all:
  the Library → a book → the Contents panel's squares, rows, tabs and book list → a sentence →
  Settings → My terms → the vocab bank and its tabs; and Role ▾, the inspector and Export giving
  focus back with no key leaking through); `labelling.spec.ts` (the 13-click flow with the 400 ms
  timing, i'rab growth, Esc, Back/Backspace, role chip and `r`, undo/u/Ctrl+R, click during the
  advance, keyboard-only search-first labelling, reduced motion, frames A–C, highlight/digits, Esc
  during the advance, type-ahead); `building.spec.ts` drives the same analysis with the new verbs
  and one-shot tools; role chips are `option`s in the other specs.
- All green: `npm run lint`, `npm run build`, `npm test` (core 178 + 17, API 31, web 92) and
  `npm run e2e -w @tarkeeb/web` (57 of 57, the sign-up setup included).

## Decisions

Taken while building A (each also in `docs/decisions.md` with its why):

- **Auto-advance in two phases.** After a part's role, the next *part* that needs work opens
  (never a group); after a group's role (or a root's construction), the next *other* group or hole.
  Keeps "you pick what's next" for grouping while labels keep the app's rhythm.
- **The sentence's own group never opens by itself.** The app can't know grouping is finished
  without analysing, so with no other group or hole left the cursor waits on the sentence's label
  (no menu) and the hint line says "Grouping done? Enter labels the sentence. More to group? Go to
  a word, then v." The first version opened it after the first group's role, and one Esc
  dismissed it every time.
- **Shift-click adds** (non-adjacent), it doesn't extend a range: the brief said "adds";
  `Shift+←/→` extends from the keyboard.
- **The cursor is re-adopted from focus.** Esc's last step clears the selection; the next key on
  the still-focused node takes it back, so "the cursor is focus" holds without Esc moving focus.
- **Type-ahead:** 1 2 3 and Enter pressed during the 180 ms advance finish it and act on the part
  that opens; any other key cancels the advance first. (Mid-animation input must apply at once,
  and never to the part just labelled.)
- **Search ranks the tighter label first within a tier** (then the caller's fit/use order).
  "subject → فاعل first" can't hold otherwise: four roles' glosses start "subject of", فاعل's is
  the shortest. English glosses split on " / " and never match across a space ("fa" must not hit
  "subject of a").
- **Search results are one ranked list** ("matches"), not family groups, so the top result is
  the one Enter picks.
- **Relation labels are cursor nodes too** (`rel:<id>`), so `x` can remove a relation from the
  keyboard; they join reading order last and have their own row for h/l.
- **Holes as cursor:** Enter on a hole enters FILL; the inspector shows the hole's group.
- **The implied-word menu is a search menu**: its field filters the common pronouns and doubles as
  the implied word's text ("كائن" → Enter adds (كائن) as محذوف).
- **`.` moves on without opening a menu**, so it can be pressed again (vim's `n.` rhythm); it
  remembers across sentences.
- **Hint letters** are physical keys (home row, then top row, then bottom row; two letters each
  when there are more than 27 nodes), shown lowercase, and only on nodes whose hint would be on
  screen.
- **`u` is undo, `Ctrl+R` redo** (and Ctrl/Cmd+Z, Shift+Ctrl/Cmd+Z, Ctrl+Y); `Ctrl+R` no longer
  reloads the page in the editor.
- **Interruptibility fixes in shared primitives** (`usePresence` state follows `open` in the same
  render; menus focus their field in a layout effect, before paint; leaving popovers hand focus
  to the cursor synchronously; the type → role step mounts at once with a CSS-delayed entrance;
  the flow's delayed "focus the tile" only acts when focus is lost). Found by the keyboard
  benchmark: Playwright types faster than a frame.
- **The diagram's scroller never keeps a vertical offset** (an older bug made visible: the split
  popover focused itself while the host grew and scrolled the words away).
- **Modals return focus to their opener after their exit** (the page is inert until then).
- **The same keyboard rules on every screen**, through the same table (section "Contents, vocab
  and terms", mode `list`) and one helper (`ui/roving.ts`): one roving Tab stop per list (squares,
  tabs, books), arrows and h j k l, `/` to the search, Esc clears a search and then leaves it, ↓
  from a search into its results.
- **Contents panel: up and down are structural**, not measured across blocks: past the edge of a
  block of squares they go to the row before or after it. Measuring broke while a row was still
  opening.
- **Tabs use manual activation** (arrows move focus; Enter or Space picks).
- **Esc in a panel or card leaves a field first, then closes**, and focus goes back to the opener
  (a vocab entry: its row, even when it opened by itself). Fields commit on blur, so the first Esc
  never drops a half-typed value.
- **Only Ctrl/⌘ undo and redo reach the editor from inside a popover, menu or card.**
- **A menu opened from a toolbar control gives focus back to it** (Role ▾).
- **My terms gets a search** (the core's ranked search over Arabic, English and id), so its page
  follows the same "search first" rule as the vocab bank. When a role menu sends a new term's
  Arabic name, the English field has focus instead (the next thing to fill).
- **No new dependencies.** Tab containment is a small helper (`ui/focus.ts`), not
  `FloatingFocusManager`, which would need the popovers' open state wired through Floating UI.

## Remaining gaps

- A brand-new untyped group whose members have no roles isn't drawn (an existing scene rule), so
  grouping unlabelled parts shows nothing until a construction or a role is given; the
  construction menu still opens on it.
- `h`/`l` on group-label rows only reach labels on the same row; deeper structure is `j`/`k`.
- The Library has no arrow-key navigation between book cards (Tab reaches each, in page order,
  with a focus ring); it has no search, so `/` does nothing there.
- The vocab table's rows move with ↑ ↓ but stay separate Tab stops (each row's word button and
  its "Seen in" link), unlike the Contents squares' single stop.
- The design canvas was not updated (by instruction).
