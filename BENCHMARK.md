# Labelling flow v2 — A · Vim ("cursor + verbs")

Branch `lf-vim` (from `ui-flow`). One of three competing labelling flows; this one is built to win.

## The approach

A **cursor** always sits on one node of the diagram — a part, a group's bracket label, an empty
slot or a relation label — and the cursor **is DOM focus**: the whole diagram is one Tab stop
(roving tabindex) and a screen reader reads the node under it. You drive it like vim: motions
move it (h l / ← → on screen, RTL-aware; w b in reading order; j k down to the parent bracket and
back up; n to the next thing that needs a label; f + a letter to jump anywhere), and short verbs
act on it (1 2 3 type, r role, c construction, s split, o implied word, a relate, v … g group,
x erase, . repeat, u undo). Menus stay **on the word**, anchored as before, but are **search
first**: the field has focus the moment a menu opens, a ranked search finds فاعل from fa'il,
faa'il, fail or subject, Enter or 1–9 picks, Backspace steps back. After a role the next part
that needs work opens by itself (the app's rhythm), but grouping never starts by itself: **you**
pick what's next (`v` to select, `g` to group). The toolbar's tools became one-shot verbs; a mode
pill (NORMAL · VISUAL (2) · RELATE ذَهَبْ → ? · FILL · HINTS) and a which-key hint line under the
card say what applies right now; `?` lists every key from the one keymap table.

## Try it in 60 seconds

Sign in, open **`/preview/blank`** (the practice sentence, nothing saved), then:

1. `n` — the cursor lands on ذَهَبْتُ. `s` splits it (last letter preselected), `Enter` cuts,
   `Esc` closes: the type step opens on ذَهَبْ.
2. `2` (فعل), `Enter` (the top role, فعل). تُ opens by itself: `1`, type `fa`, `Enter`.
3. مِنَ: `3`, `jar`, `Enter`. البَيْتِ: `1`, `maj`, `Enter`.
4. إِلَى opens: `Esc`, `w` (to المَسْجِدِ), `.` (labelled like البَيْتِ; the cursor wraps back to
   إِلَى), `3`, `jar`, `Enter`.
5. `v`, `h`, `g` (groups إِلَى + المَسْجِدِ) → `Enter` (جار ومجرور) → `mut`, `Enter` (متعلق). The
   sentence's menu opens next; `Esc`.
6. `f`, `d` (jump to مِنَ), `v`, `h`, `g`, `Enter`, `mut`, `Enter`. The sentence's menu opens:
   `Enter` (جملة فعلية), `Enter` (جملة ابتدائية). **Complete.**

Press `?` at any time for the key sheet. With the mouse: click a word, pick its type and role;
Shift-click to select several, then Group in the toolbar (or "Group them" under the card).

## The keymap (`apps/web/src/editor/keymap.ts`)

Letters and digits match the physical key (`e.code`), so every shortcut works with an Arabic
layout active. No single key fires while typing in a field or while a modal is open.

| Section | Keys | Does | Modes |
|---|---|---|---|
| Move | `h` `←` · `l` `→` | Neighbour on the left (the next word) · on the right | normal, visual, relate, fill |
| Move | `w` · `b` | Next · previous node in reading order (parts, then groups bottom-up) | all moving modes |
| Move | `j` `↓` · `k` `↑` | Down to the parent bracket · up to the child you came from, else the head, else the first child | all moving modes |
| Move | `0` · `$` | First · last part | all moving modes |
| Move | `n` · `N` | Next · previous node that still needs a label (part without class/role, group without construction/role, empty slot) | all moving modes |
| Move | `f` + letters | Jump: a letter hint (home row first) on every node | all moving modes |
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

In every search menu: `↑` `↓`, `Ctrl+J`/`Ctrl+K`, `Ctrl+N`/`Ctrl+P` move the highlight (`←` `→`
too with an empty field); `Enter` picks; `1`–`9` pick; `Backspace` in the empty field steps back;
`Esc` closes. Old tool keys moved: Select V → `Esc`, Implicit H → `o`, Relate R → `a`, Erase E →
`x`, Group G → `v` … `g` (Split stays `s`).

## Benchmark

`apps/web/e2e/benchmark.spec.ts`, two tests on `/preview/blank`, each building the practice
sentence to "Complete" as `building.spec.ts` does (split; six parts labelled; two جار ومجرور /
متعلق groups; the root جملة فعلية / جملة ابتدائية), asserting every label, both groups, the root,
the status and the first i'rab line. Waiting for the screen is not counted.

| Flow | Count | Notes |
|---|---|---|
| **Keyboard only** (A · Vim) | **49 keys** | `page.keyboard` only, no click/focus/mouse. Every `press` counts 1, every typed character 1. 17 of the 49 are search characters (`fa`, `jar`, `maj`, `jar`, `mut`, `mut`); the search is deterministic (it doesn't depend on the learner's usage ranking). By phase: split 4 (`n s Enter Esc`), labels 24, groups 21 |
| **Pointer only** (A · Vim) | **30 clicks** | Clicks only, no keyboard at all (nothing a pointer user can't do: Split into parts, Make part, Close split, Group in the toolbar, Group them) |
| Baseline (`ui-flow`), as `building.spec.ts` drives it | 46 actions | 30 clicks + 16 keys (it reopens each word and presses Esc after each label) |
| Baseline (`ui-flow`), shortest mixed path, my count | ≈ 31 actions | click, S, Enter, Esc; 12 type/role clicks; G + 2 clicks + Enter + 2 = 6; sticky Group: 2 clicks + Enter + 2 = 5; V + root label + 2 = 4. The brief's "about 35" |

Keyboard-only was barely possible on `ui-flow` (every tile, chip and label a Tab stop; menus
focused their first chip; typing a role took Tab → type → Shift+Tab → Enter). Here it is the
fastest way through: no aiming, the pointer never needed.

Command (from the repo root, inside the devenv shell; e2e uses this worktree's own ports and test
database):

```sh
npm run e2e -w @tarkeeb/web -- e2e/benchmark.spec.ts
# prints "BENCHMARK keyboard only: 49 keys" and "BENCHMARK pointer only: 30 clicks";
# both are also test annotations (benchmark: keyboard only / pointer only).
```

Screenshots (written by e2e into `apps/web/test-results/`): `lf-first-question.png` (the type
step after the split), `lf-search.png` (the role menu searching "fa"), `lf-grouping.png` (VISUAL
(2), the selection and Group them), `lf-hints.png` (jump hints), `lf-complete.png`, `lf-keys.png`
(the `?` sheet, from `cursor.spec.ts`), and `flow-A-type.png`, `flow-B-role.png`,
`flow-C-next.png` (from `labelling.spec.ts`).

Search cost: `rankTerms` over all 112 roles takes ~37 µs per query (one per keystroke). `npm run
bench` (core hot paths on the eight spec examples) ran green; search is not on its paths.

## Environment

- Commit: see `git log` on `lf-vim` (numbers taken on the final commit of this branch; the counts
  are exact, not timings, so they don't depend on load).
- Node v24.22.2; Chromium from devenv's Playwright (`@playwright/test` pinned to nixpkgs');
  viewport 1440 × 1320.
- Machine: Linux 6.18, load average ≈ 2 during the runs (other worktrees' agents active).

## Tests

- Unit (Vitest): `packages/core/test/search.test.ts` (the acceptance examples: fa'il, faa'il,
  fail, فاعل, فَاعِل, subject → فاعل first; mafool, maf'ul, maful → مفعول به; jarr/jar → حرف جر and
  جار ومجرور; mudaf ilayh → مضاف إليه; tiers; caller order; glosses never match across spaces);
  `apps/web/src/editor/nav.test.ts` (motions, reading order, parent/child, head, next needing work,
  holes, ranges, hints), `keymap.test.ts` (no two shortcuts collide in a mode, physical keys,
  Arabic layout, modifiers, modes, aria-keyshortcuts, which-key), `vim.test.ts` (visual picks,
  Space, the mode pill, Esc order, `.` ops), `label/labelFlow.test.ts` (the reducer, plus Esc
  during the advance and keys 1 2 3), `ui/SearchMenu.test.tsx` (focus, highlight keys, Enter,
  digits never typed, Backspace, clicks).
- E2E: `benchmark.spec.ts`; `cursor.spec.ts` (one Tab stop, motions, Arabic layout, hints, no
  keys behind the Info modal, the key sheet, x/u/r/c/-, visual + Space + g, relate, completion →
  Next focused and filled on a real book sentence); `labelling.spec.ts` rewritten on purpose (the
  13-click flow with the 400 ms timing, i'rab growth, Esc, Back/Backspace, role chip and `r`,
  undo/u/Ctrl+R, click during the advance, keyboard-only search-first labelling, reduced motion,
  frames A–C, highlight/digits, Esc during the advance, type-ahead); `building.spec.ts` drives the
  same analysis with the new verbs and one-shot tools; role chips are `option`s in the other specs.
- All green: `npm run lint`, `npm run build`, `npm test`, `npm run e2e -w @tarkeeb/web`.

## Decisions I made

- **Auto-advance in two phases.** After a part's role, the next *part* that needs work opens
  (never a group); after a group's role (or a root's construction), the next *group or hole*.
  Keeps "you pick what's next" for grouping while labels keep the app's rhythm.
- **Shift-click adds** (non-adjacent), it doesn't extend a range: the variant brief says "adds";
  `Shift+←/→` extends from the keyboard.
- **The cursor is re-adopted from focus.** Esc's last step clears the selection; the next key on
  the still-focused node takes it back, so "the cursor is focus" holds without Esc moving focus.
- **Type-ahead:** 1 2 3 and Enter pressed during the 180 ms advance finish it and act on the part
  that opens; any other key cancels the advance first. (Mid-animation input must apply at once,
  and never to the part just labelled.)
- **Search ranks the tighter label first within a tier** (then the caller's fit/use order). The
  contract's "subject → فاعل first" can't hold otherwise: four roles' glosses start "subject of",
  فاعل's is the shortest. English glosses split on " / " and never match across a space ("fa" must
  not hit "subject of a").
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
  when there are more than 27 nodes), shown lowercase.
- **`u` is undo, `Ctrl+R` redo** (and Ctrl/Cmd+Z, Shift+Ctrl/Cmd+Z, Ctrl+Y); `Ctrl+R` no longer
  reloads the page in the editor.
- **Interruptibility fixes in shared primitives** (`usePresence` state follows `open` in the same
  render; menus focus their field in a layout effect, before paint; leaving popovers hand focus
  to the cursor synchronously; the type → role step mounts at once with a CSS-delayed entrance).
  Found by the keyboard benchmark: Playwright types faster than a frame.
- **The diagram's scroller never keeps a vertical offset** (a pre-existing bug made visible: the
  split popover focused itself while the host grew and scrolled the words away).
- **Modals return focus to their opener after their exit** (the page is inert until then).
- **The Contents filter and the vocab search take focus on open** (search first).
- **No new dependencies.** Tab containment is a small helper (`ui/focus.ts`), not
  `FloatingFocusManager`, which would need the popovers' open state wired through Floating UI.

## Known gaps

- A brand-new untyped group whose members have no roles isn't drawn (existing scene rule), so
  grouping unlabelled parts shows nothing until a construction or a role is given; the
  construction menu still opens on it.
- After the first group's role, the advance opens the sentence's construction menu even when
  nothing fits yet (it needs work); `Esc` dismisses it (counted in the benchmark).
- `h`/`l` on group-label rows only reach labels on the same row; deeper structure is `j`/`k`.
- Jump hints label every node, including ones scrolled out of a very wide diagram.
- The split popover itself has no Tab containment (it is the older `ui/Popover`); its keys are
  unchanged.
- The design canvas was not updated (by instruction: the coordinator does it for the winner).
