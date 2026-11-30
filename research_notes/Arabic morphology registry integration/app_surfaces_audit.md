# App surfaces audit: where the app enters, suggests, displays and checks word-level grammar

Read-only audit of packages/core, packages/db, apps/api and apps/web in this worktree (commit 078affe). Nothing was modified.

I mapped every place in the app that reads or writes word-level grammar, and nothing was modified. The headline: a lot of the morphology vocabulary already exists in the registry, but almost none of it is ever read, nothing infers it, and there is no automatic morphological analysis anywhere. SPEC §1 puts automatic morphological analysis out of scope (`docs/tarkib-spec/SPEC.md` L60), and on 2026-11-22 you ruled that the Notes card must not guess a root or pattern.

All paths below are relative to the repository root.

## Key findings

- **Classes already in the registry.** It has the derived-noun classes: `class/ism_fail`, `ism_maful`, `sifa_mushabbaha`, `sighat_mubalagha`, `ism_tafdil`, `ism_zaman_makan`, `ism_ala`, `masdar`, `masdar_mimi`, `ism_masdar`.
- **Attributes already in the registry.** There are 28; the morphological ones are:
  - **Nominal:** `attr/number` (mufrad, muthanna, jam_mudhakkar_salim, jam_muannath_salim, jam_taksir, ism_jam), `gender`, `person`, `definiteness` (with the seven kinds of معرفة), `derivation` (جامد/مشتق), `sarf` (منصرف/ممنوع).
  - **Verbal:** `tense`, `voice`, `transitivity`, `completeness`, `conjugability`, plus three open attributes with no values: `verb_form`, `root`, `lemma`.
  - **Inflection:** `irab_sign`, `niyaba`, `inflection_kind`, `taqdir_reason`, `bina_marker`, `bina_reason`.
  - Source: `docs/tarkib-spec/registry/attributes.yaml` L5-163.
- **Who reads them:**
  - Projections read only `niyaba`, `voice`, `tense`, `number`/`gender`/`person` (for the ṣīgha), and the sign and bināʾ attributes.
  - Advisories read only `definiteness`.
  - Nothing reads `sarf`, `derivation`, `transitivity`, `completeness`, `conjugability`, `verb_form`, `root`, `lemma` or `lexgroup`.
- **Entry gaps.** `root`, `lemma`, `verb_form` and `derivation` cannot be entered anywhere in the UI. The hidden-pronoun necessity (وجوبا/جوازا) has no UI either.
- **No link between vocab and analysis.** SPEC §6 says verbal morphology is "shared with the verb bank", but no code shares it.

---

## 1. `packages/core/src`, module by module

**model** — `packages/core/src/model/doc.ts`
- A leaf is `{segmentId, wordClass?, attrs?}`; an implicit node is `{implicitKind, necessity?, text?, wordClass?, anchor?}` (L38-54).
- `attrs` is a free map of attribute id → string or string[] (L27), so a root as a list of letters fits.
- `integrity.ts` `checkIntegrity` L79 checks only that each attribute key is a registry attribute. **Values are never validated.**
- `derive.ts` `positionOf` L121-131 takes the case position (المحل) from the role's `case` or an edge override, never from attributes.
- `create.ts` `newDoc` L13-60 makes one segment and one leaf per whitespace word, with no class.
- `status.ts` `progress` L33-37 counts a part as labelled when it has a class and a role; morphology does not count towards completion.
- `presets.ts` with `hidden.json` supplies the five hidden pronouns (هو، هي، أنت، أنا، نحن).

**ops** — `packages/core/src/ops/ops.ts`
- `class.set` L326-334; `attr.set` L565-581 (node attributes; on edges only `attr/position`); `implicit.create` L335+.
- `edit.ts`:
  - `TYPE_CLASS` L25-29 maps اسم/فعل/حرف to the three root classes.
  - `setTypeOp` L85-93 resets the class to the root class and clears the role, but **keeps attributes**, so verb attributes can survive on a noun.
  - `setClassOp` L95-99; `splitWordOps` L112-170 (the first piece keeps the leaf, class and attributes).
  - `eraseOp` L265-283 clears class, role and every attribute.
- `presets.ts` L138: `implicit(mustatir)` gets `class/damir_mustatir`.

**advise** — `packages/core/src/advise/compat.ts`
- `headClass` L30-37, `fillerCategories` L40-67 (class → category through `classDefaults`), `acceptanceMatches` L72-85 (class ancestry).
- `evaluate` L138-217:
  - `filler_attr` and `sibling_attr` read node attributes through `attrValue` L108-116, following the group's head.
  - **`governor_attr` is never evaluated** (falls to `skip`, L213-215), so `role/naib_fail` requiring `attr/voice=majhul` never fires.
- `advisories.ts` `compositionAdvisories` L97-253 checks only content models, acceptance and conditions on edges.
- The only advisory on a leaf is the custom-class info mark (L78-90).
- Today the only attribute conditions in the registry are `definiteness` (`role/ism_la`, `role/naat`) and `voice` (unevaluated).

**project** — wording runs entirely on what the learner recorded (detail in §3)
- `facts.ts` `analysisFacts` L88-248 uses `rootClass` to find a hidden pronoun's host verb (L210-237).
- `irab.ts` `wordLine` L244-393 and `declension` L235-242.
- `narrative.ts` `verbLine` L161-195 and `sighaNumber` L92-94.
- `wording.ts` `styleOf` L50-94 resolves `attr:value` overrides from `projections.yaml`.

**registry** — `packages/core/src/registry/index.ts`
- Types: `WordClass` (with `mabni`) L90-100, `Attribute` (with `label_parts`) L112-118, `Facet` L120-123.
- `Compiled` L183-206; `classAncestry` L346-354; `rootClass` L357-366.
- `particleOf` L253-260: a lookup by unvowelled form, gated by the class or role the learner chose. This is the precedent for a lexical lookup that never classifies.
- `searchKey` L374-382 (strips marks; folds أإآٱ, ى, ة); `applyOverlay` L528-569 (custom classes only).
- Compiled by `packages/core/scripts/build-registry.ts` `compile()` L23-56, one YAML file per key.
- Carried in the JSON but read by no code: class `qac` tags, `lexgroups[].members`, `attr/gender.sub` (حقيقي/مجازي), `attr/sigha.derived_from`/`template`.

**text** — `packages/core/src/text/arabic.ts`
- `stripMarks` (U+064B–065F, U+0670), plus `finalMark`, `withFinalMark`, `FATHA`, `SUKUN`.
- **The last four are unused anywhere.**
- `importCheck.ts` `checkImportText` flags non-NFC text, missing Arabic letters, presentation forms, private-use glyphs, stray marks and known PDF corruption.

**vocab** — `packages/core/src/vocab/index.ts`
- `blankEntry` L30-46 fills in only the written word.
- `patterns.json` holds the six simple abwāb (with past/present vowels) and complex forms II–X.
- The schema is in `packages/core/src/schema/vocab.ts` (§4).

**colour** — `packages/core/src/colour/tokens.ts` `caseOfPosition` L11-12: the palette is keyed only by position; no morphology.

**diagram** — `packages/core/src/diagram/scene.ts`
- Each tile shows `classOf(wordClass).ar` (L355-362), the role label in tarkīb wording (L231-237), and a colour from position (L374).
- No attribute is read.

**grammar-graph** — draws constructions, roles, categories and classes; no attributes (§8).

**books** — `format.ts` and `assemble.ts`: no word-level data; a sentence's `analysis` names an example file (§6).

---

## 2. The labelling flow in `apps/web/src/editor`

**1. Split.**
- `SplitPopover.tsx` cuts by hand, grapheme by grapheme (`Intl.Segmenter`); the selection starts on the last letter, "the usual suffix".
- `splitWordOps` commits it. The only other help is `segment.restored` for fused letters (Inspector `RestoredField` L260-288).

**2. Type.**
- `label/TypeStep.tsx` L9-13 hard-codes اسم/فعل/حرف (keys 1 2 3).
- `labelFlow.ts` `reduce` PICK_TYPE L169-176 → `setTypeOp`, which sets only `class/ism|fiil|harf`.
- **There is no subclass step in the flow.** A subclass (اسم فاعل, فعل ماض, حرف جر…) can be set only in the Inspector: `Inspector.tsx` `PartFields` L194-206 lists `registry.classes` filtered to the part's root class.

**3. Role.**
- `label/RoleStep.tsx` `roleMenu` L83-119:
  1. First, the roles the parent construction offers (`rolesOfferedBy`).
  2. Then core roles by family.
  3. Search covers every role (`searchTerms`).
- Ranking is by `roleFit` (class ancestry plus conditions), then by your own use (`/api/analyses/role-usage`, `roleUsage`).
- Fit is shown as a dot ("fits, with notes"); nothing is hidden or refused.

**4. Link to a head = grouping.**
- Visual mode then `g` opens `label/GroupPopover.tsx`: constructions ranked by `constructionsFor` (L139, matching children's roles against content models), then a role step for the group.
- Holes come from content models (`slotsOf` / `addSlotsOps` in `edit.ts` L362-408).
- Relations come from `registry.relations` (`label/RelationPopover.tsx` L44).
- Presets come from `registry.presets` (`label/PresetPopover.tsx`).
- Implicit words come from `hiddenPresets`, plus free text (`ImplicitPopover.tsx` L25, L109-115). This sets `damir_mustatir` but **never `necessity`**.

**Attributes.** The Inspector offers 16 leaf attributes as selects inside a collapsed details panel:
- The list (`LEAF_ATTRS` L50-67): irab_status, inflection_state, inflection_kind, irab_sign, bina_marker, bina_reason, taqdir_reason, niyaba, sarf, definiteness, gender, number, person, tense, voice, transitivity.
- Group attributes are definiteness, kawn and taalluq_kind (L68).

**Suggestions.**
- Only one exists: مقدم/مؤخر, from `orderSuggestion` (`compat.ts` L317-350). It shows in the Inspector's `EdgeFields` (L461, L480-520) when the setting is on (`app/settings.ts`, key `tarkeeb.suggestions`, off by default).
- Advisories are counted on the card (`SentenceCard.tsx` L68) and listed with an override in the Inspector's `AdvisoryFields` (L723+).
- Work left to do: `nav.ts` `needsWork` L238 = a part without class or role.

---

## 3. The iʿrāb and narrative projections: where morphology comes from

**Where the iʿrāb wording comes from** (`project/irab.ts`; templates in `docs/tarkib-spec/registry/projections.yaml` L22-156):
- **«مرفوع»**: from `attr/inflection_state` via the `state` table.
- **«وعلامة رفعه الضمة الظاهرة»**: the `sign` template (L34).
  - Filled from `state_noun`, the label of `attr/irab_sign`, and `sign_kind[sign][inflection_kind]`.
  - `sign_kind` exists for vowels only, so a letter sign gets no «الظاهرة».
  - `attr/taqdir_reason` adds «منع من ظهورها …».
  - The sign is said only when both state and sign are recorded (irab.ts L257-269).
- **Built words**:
  - «مبني على الفتح» is the label of the `attr/bina_marker` value, followed by `attr/bina_reason`.
  - «في محل …» comes when `declension()` (L235-242) finds `irab_status=mabni` or `inflection_kind=mahalli`, **or** a class marked `mabni: true` (pronouns, particles, the past, the imperative). That class default is the only morphological fact inferred.
- **Verbs** (`verb` template, L294-306):
  - The class label gives «فعل ماض».
  - «مبني للمجهول» appears only when `voice=majhul`.
  - A مضارع's state and sign are said only if recorded; there is no default «مرفوع لتجرده».
  - The governor is the جازم/ناصب beside the verb, chosen by a hard-coded map (L226-227).
- **Hidden pronouns** (L360-382):
  - The implicit node's text, kind and necessity are what you chose.
  - The host word is found structurally (`facts.ts` L216-237).
  - Wording is «و{فاعله} مستتر فيه[ وجوبا]» (template L54, `def` forms L118-121).
  - Nothing checks agreement with the verb's person, gender or number.
- **Estimated signs**:
  - These need `inflection_kind=muqaddar` plus `taqdir_reason`, both set by hand. Nothing detects مقصور, منقوص or ياء المتكلم from the letters.
  - Where the sign sits («على الألف») is not recorded at all. This is an open TODO in `docs/decisions.md` L1014-1019.

**The cases you asked about**:
- **Sound masculine plural.** This works only if you set `irab_sign=waw` **and** `niyaba=jam_mudhakkar_salim`. That gives «وعلامة رفعه الواو لأنه جمع مذكر سالم» (`murab` template L33, filled at L348).
  - `attr/number` is **not** read by the iʿrāb; nothing links number to sign.
  - There is no «نيابة عن الضمة», and no value for «ملحق بجمع المذكر السالم», although al-Jadwal 1:2 is quoted in a comment at L32.
- **Dual.** `irab_sign=alif` plus `niyaba=muthanna` gives «…الألف لأنه مثنى» (term override at L156).
- **Diptote.**
  - `irab_sign=fatha` plus `niyaba=mamnu_min_sarf` gives «مجرور وعلامة جره الفتحة الظاهرة لأنه ممنوع من الصرف».
  - `proseLabel` strips the value's «(الفتحة عن الكسرة)», so no «نيابة عن الكسرة» is said.
  - `attr/sarf` is offered in the Inspector but unread.
  - The cause of the diptote (علمية وعجمة, صيغة منتهى الجموع…) cannot be recorded, so «وامتنع من التنوين للعلمية والعجمة» (al-Jadwal 12:8, quoted in the research doc L164) is unsayable.
- **Others.** The sound feminine plural, the five nouns and the five verbs (L154-155) work the same way, through `niyaba` and a letter or nūn sign.
- **Derived-noun classes are never said in the iʿrāb.** They are set to `{ar: null}` in L103-116; the books omit an ordinary noun's class.

**Narrative** (`narrative.ts`):
- `verbLine` L161-195 turns `class/fiil` plus `attr/tense` into `class/fiil_<tense>` (L166).
- The ṣīgha comes from number, gender and person through `attr/sigha.label_parts`:
  - **Hard-coded:** every plural becomes «جمع» (`sighaNumber`, L92-94), and the first person drops the gender (L170).
- A word whose role has no label gets «Word form of {class}» (template L180), for example a derived noun as `role/amil_wasf`.
- Glosses for ism_fail, ism_maful, ism_tafdil and masdar are at L322-327.

**Summary of how each fact is obtained**:
- **Inferred:** built status from class; host verb from the tree.
- **Hard-coded in code:** `sighaNumber`; the governor map; `TYPE_CLASS`; `isVerb`; the set of خبر roles in `complexityOf` (`derive.ts` L207).
- **Hard-coded as data:** the `sign_kind`, `state` and `state_noun` tables; `label_parts`; `particles.yaml`.
- **Defaulted:** the hidden-pronoun list; `classDefaults`.
- **Asked of you:** everything else.

---

## 4. Vocab, end to end

**What an entry stores**
- **Schema** (`packages/core/src/schema/vocab.ts`):
  - **Ism:** singular, soundPlurals[], brokenPlurals[], english, root[] (empty or 3–4 letters), note (L5-19).
  - **Verb:** past, present, masdars[], english, root[], formKind simple|complex with simplePattern 1–6 or complexForm 2–10, note (L21-42).
  - **Particle:** particle, meaning, note (L45-50).
- **Not stored:** word class or subclass, gender, dual, noun pattern (wazn), diptote flag, weak-root type, lemma.

**Where it is kept**
- **Database** (`packages/db/src/schema.ts`): `vocab_isms` L205-219, `vocab_verbs` L221-248 (with CHECKs on the form fields), `vocab_particles` L250-261.
- `vocab_occurrences` L263-289 links (user, sentence, `segment_id` = leaf node id) to exactly one entry.
- **API** (`apps/api/src/routes/vocab.ts`): body schemas L31-35, `toEntry` L47-75, `toRow` L77-94.
  - `occurrencesFor` L97-141 resolves "seen in" through the learner's analysis or the starting analysis.
  - `linkOccurrence` L144-167; routes `/counts`, `/:bank`, `/:bank/:id` (L169-260).
- **Web:**
  - `vocab/forms.tsx`: `RootField` L148, `IsmForm` L207, `VerbForm` L278 (pattern picker from `patterns.json`), `ParticleForm` L407.
  - `vocab/VocabPage.tsx`: search haystack L55-64, `EntryTable` L284+, `VerbSummary` L616+.

**How entries are made from sentences**
- `editor/NotesCard.tsx`:
  - The bank comes from the part's root class (`bankOf` L25-26).
  - The draft is `blankEntry(bank, part.text)` (L45): the written segment, with its case ending and any ال if not split.
  - Saving posts the entry plus `{sentenceId, nodeId}` (L58-74).
- Nothing flows into the leaf's `attr/root`, `attr/lemma` or `attr/verb_form`, or back.
- Precedent: decisions.md L129-132 removed prefilling "citation forms, guessed root, pattern from the vowels" (user, 2026-11-22). That superseded HANDOFF.md §5d's "suggest the pattern from the middle-radical vowels".

---

## 5. Arabic text handling and existing heuristics

- **Diacritics:** `stripMarks` (used by search, particle lookup and vocab search); NFC normalisation in `newDoc` and the import check.
- **Search folding:** `searchKey` folds alif and hamza forms, ى→ي, ة→ه and removes tatweel.
- **Segmentation:** whitespace words with leading and trailing punctuation removed (`create.ts` L22-27); everything else is a manual split (graphemes).
- Integrity rule I4 forbids a span starting or ending on a combining mark (`integrity.ts` L55-57).
- **Clitic classes exist for you to apply by hand:** `harf_tarif` (أل), `damir_muttasil`, `ta_tanith`, `nun_wiqaya`, `harf_khitab`, the `contained` implicit kind, and `cx/fiil_murakkab` (SPEC §13.5 L811-818).
- **No automatic detection** of ال, tanwīn, attached pronouns, dual or plural endings, or verb prefixes exists anywhere.
- The one form-based lookup is `particleOf` (14 particles, gated by your class or role).
- A pre-spec model inferred POS (decisions.md L102: "PRON for an attached pronoun after the first part"); it is superseded.

---

## 6. Book format

- `packages/core/src/books/format.ts` `SentenceEntry` L31-57 is a strict object: text, kind, page, quote, reference, analysis, origin, note. **There are no per-word annotations, and unknown fields are refused** (`docs/book-format.md` L120).
- The only route for word data is `analysis`: a whole worked document from `docs/tarkib-spec/examples`.
  - The seed loads it into `starting_analyses` (`packages/db/src/books.ts` L79, L151-154, L213-234).
  - So a book *can* carry morphology today, as leaf attributes inside a starting analysis.
- In the examples, recorded attributes are mostly irab_status, inflection_state, irab_sign, inflection_kind and bina_marker. Number and gender appear twice, person twice (computed over `docs/tarkib-spec/examples/*.json`).
- A per-word `words` field would need a change to `format.ts`, a JSON Schema regeneration (`npm run book-schema`), and handling in the seed.
- Data files: `data/books/{spec-examples.json, practice-sentences.json, qisas/}`.

---

## 7. Database (`packages/db/src/schema.ts`)

- **Analyses:**
  - `analyses` L133-156 (graph jsonb = the document, so per-word attributes live inside its nodes).
  - `starting_analyses` L163-180; `analysis_ops` L187-203; `analysis_notes` L326-339.
- **Books:** `books` L76-92, `sentences` L94-110 (text and reference only).
- **Vocab:** the four tables above, all **owned by a user**.
- **Terms:** `user_terms` L296-319 holds roles, constructions and classes only (`kind` CHECK). There is no global terms table; the registry is a compiled JSON file, not database rows.
- **Where morphology would live:**
  - Per-occurrence: `node.attrs` in the analysis graph.
  - Per-learner lexeme: the vocab tables (new columns).
  - A **shared lexicon** would need either a new table without `user_id` (seeded like books) or a data file compiled with the registry, like `particles.yaml`.

---

## 8. The Grammar map

- **What it draws.** `packages/core/src/grammar-graph/model.ts` `grammarGraph` L344-417 draws:
  - constructions → role slots (from content models; dashed for extra parents);
  - roles → what they accept (category, construction as a `ref` node, class);
  - categories → classes (`classDefaults`, dotted) → the class tree (`parent`).
- **Node kinds** are `cx | role | cat | class | any | ref | family` (`GraphNodeKind` L38).
- Class nodes come from `fillerNode` L235-262; families and class subtrees fold through `MapOpen` L88-93.
- **Not drawn:** attributes, facets, qualifiers, relations, particles, lexgroups.
- **To add a new kind:**
  - Core: extend `GraphNodeKind`, `AR_PX` and `EN_WRAP` (`metrics.ts` L48, L63), add the node and edges in `grammarGraph` (and the fold logic for toggles), and update `registryCounts` (`views.ts` L27-28).
  - Web styling: `.node[data-kind=…]` in `apps/web/src/grammar/Graph.module.css` L94-164.
  - Legend: `apps/web/src/grammar/Legend.tsx`.
  - Toggles: `mapState.ts` `flip` L59 / `GrammarPage.tsx` `toggle` L171-187.
- Alternatively, a separate view (a new `GraphView` variant, L29-32) with `viewText`, `viewFile` and `grammar/routes.ts` entries.
- Derived-noun classes already show as `class/*` nodes under اسم.

---

## 9. Research precedent

**How `docs/irab-wording-research.md` is organised**
- **Opening paragraph:** date, three tracks, a link to decisions.md "Generated text". The code audit is pinned to a commit (4d27997), and the sites read online are listed.
- **Findings §1, code as it was:**
  - It cites file and line numbers.
  - Lists: "Recorded but never said", "Bugs", "Not recorded at all", "What a wording change touches".
- **Findings §2, each file in `research/`:** a table per book with formula, example (page), and what the app does today.
- **Findings §3, the wider literature:** the rules of the craft, then a table of situation, published wording and source.
- **Then:** "Books to ask for" (ranked), "Books added later" (pages read, quotes, "What the three change" → gaps), and benchmarks per stage with commit hashes.
- **Citation style:** short «» quotes with a locator ("al-Jadwal 2:51", "ST p. 24", "Qabāwa p. 35"); online sources named by site; "anything not verified on a page is marked as such"; quote briefly because of copyright.
- **How it led to changes:**
  - decisions.md L888-1019, in stages 1–6 plus four later wording choices.
  - Wording moved into `projections.yaml`, with a source comment on each template.
  - Cited lines are checked by `packages/core/test/corpus/*.json` (README: `patch` adds attributes, `gaps` lists lines not yet said and why); `glosses.json` records each gloss with its page.
  - New sources were added to `meta.yaml`; SPEC §10.5 and §10.6 were rewritten.

**decisions.md entries on research or morphology**
- L15: three vocab banks.
- L102: pre-spec POS inference, superseded.
- L126-132: no prefilling of root or pattern.
- L248: vocab links live outside the document.
- L321 and L334-337: the ARAB1 course decides labels between schools.
- L689-704: G13 irregular case; G18 governor predicates skipped; G19 silent when unknown.
- L966-973: state said only when recorded; «في محل» from built classes; a substitute sign says its cause.
- L985-996: `bina_reason`, `particles.yaml`, governors.
- L997-1005: corpus grown from the scanned books.
- L1014-1019: the TODO for a sign-place attribute.
- L733 and L1020: `research/` is symlinked into each worktree.
- SPEC §14 (L825) lists "agreement mismatch on known features" and "too many objects for the verb's transitivity" as advisories; **neither is built.**

**Contents of `research/`** (a symlink to the main checkout)

| File | Size | What it appears to be |
|---|---|---|
| `research/4_5877275935526356182.pdf` | 14.8 MB, 600 pp, image scan | Khālid ʿAbd al-ʿAzīz, *النحو التطبيقي*: a teaching grammar with model iʿrābs |
| `research/i3rab-alfiya.pdf` | 8.4 MB, 192 pp, image scan | al-Azharī, *تمرين الطلاب*: word-by-word iʿrāb of the Alfiyya |
| `research/Qisas Story 1 Sayyiduna Ibrahim (AS).pdf` | 277 KB, 15 pp | The reader text; its text layer is corrupt; source of `data/books/qisas` |
| `research/solving-tarkeeb.pdf` | 1.2 MB, 146 pp, has text | English translation of Nānotwī's حل تركيب; the model for the narrative |
| `research/Ten lesson lesson 1.pdf` | 243 KB, 3 pp, image | A student's handwritten exercise sheet (Das Sabaq lesson 1) |
| `research/تحميل إعراب الجمل و أشباه الجمل - فخر الدين قباوة pdf_text.pdf` | 27.4 MB, 404 pp, Internet Archive scan | Qabāwa, *إعراب الجمل وأشباه الجمل* |
| `research/school/ARAB1 - C.R (Pt.1) - UPDATED.pdf` | 4.3 MB, 42 pp slides | Course overview, alphabet, "The Science of Verb Conjugation (Sarf)", map of naḥw |
| `research/school/ARAB1 - C.R (Pt.2) FINAL.pdf` | 4.0 MB, 92 pp | **Ṣarf: past-tense conjugations 1–14**, particles, isnād, nominal and verbal sentences |
| `research/school/ARAB1 - C.R (Pt.3) v3 .pdf` | 3.5 MB, 188 pp | Little text layer; p. 65 has a screenshot of an iʿrāb of Q 20:55; glosses cite p. 160 |
| `research/school/ARAB1 - C.R (Pt.4) .pdf` | 3.8 MB, 43 pp | **Present and future by person, passive voice, using a root-based dictionary, verb forms (simple and enhanced)** |

The ARAB1 slides (Parts 1, 2 and 4) are the in-repo ṣarf source; the research doc read them only for terms and glosses.

---

## Candidate integration surfaces for morphology

**Where it would be entered**
1. **Registry data.** Extend `docs/tarkib-spec/registry/attributes.yaml` (give values to the open `verb_form`, `root`, `lemma`; add plural kind, noun pattern, diptote cause, sign place, weak-root type, مجرد/مزيد), or add a new `morphology.yaml` or `patterns.yaml`. That means touching:
   - `build-registry.ts` `compile()` and the `Compiled` type (`registry/index.ts` L183-206);
   - `docs/tarkib-spec/schema/registry.ts` and `termKinds` (L263-275);
   - the count test (`packages/core/test/registry.test.ts` L31-45).
2. **Leaf `attrs`** in the document plus `attr.set`. Add value validation to integrity I1 (`integrity.ts` L79), and decide whether `setTypeOp` should clear attributes that don't fit the new type (`edit.ts` L85-93).
3. **Inspector `PartFields`** (`Inspector.tsx` L50-67, L184-256): morphology fields grouped and shown by class, inputs for root, pattern and lemma, and the missing necessity field.
4. **Labelling flow:** an optional class/form step after the type (`labelFlow.ts` `Step` L22, PICK_TYPE L169-176; `TypeStep.tsx`), or a verb key in `keymap.ts`.
5. **Split and Implicit popovers:** clitic labels at the point of cutting; agreement fields for a hidden pronoun.
6. **Vocab:** new columns in `schema/vocab.ts`, the db tables, the API's `toRow`/`toEntry` and `forms.tsx`; plus a vocab entry ↔ leaf link (root, lemma, verb_form), as SPEC §6 promises.
7. **Books:** an optional per-word field on `SentenceEntry` (`format.ts` L31-57), or morphology carried in starting analyses.
8. **A shared lexicon** (a global table or a registry-compiled file), modelled on `particles.yaml` and `particleOf`: lookups gated by your own choices.

**Where it would be suggested** (behind the Suggestions switch; never filled in silently, per SPEC §1 and §14 and decisions.md L129-132)
9. Inspector suggestions in the style of `orderSuggestion` (`Inspector.tsx` L461-520): for example, number=dual suggests sign ألف plus niyaba مثنى; diptote suggests a fatḥa sign in jarr.
10. Role-menu ranking through `pred/filler_attr` conditions (`compat.ts` `evaluate` L171-201), for example derived nouns as `amil_wasf`.
11. Notes card prefill from leaf attributes or the lexicon (needs the 2026-11-22 decision revisited; `NotesCard.tsx` L45, `blankEntry`).

**Where it would be displayed**
12. **iʿrāb** (`irab.ts` `wordLine` L244-393; `projections.yaml` L22-156): «نيابة عن …», «ملحق بجمع المذكر السالم», the diptote's cause, the sign's place, and optionally the derived-noun class (now set to null, L103-116).
13. **Narrative** (`narrative.ts` `verbLine` L161-195, `word_form`; `sigha.label_parts`): wazn and bāb, «Word form of اسم الفاعل».
14. **Diagram tile:** class chip, tooltip and accessible name (`scene.ts` L355-362); the Notes card chip (`NotesCard.tsx` L106); vocab tables and summary (`VocabPage.tsx` L284+, L616+); text export (`render/exportText.ts`).
15. **Grammar map:** a new node kind or view (`grammar-graph/model.ts` L38, L344-417; `metrics.ts` L48/63; `Graph.module.css`; `Legend.tsx`). The Terms page (`TermsPage.tsx`) if custom morphology terms are wanted.

**Where it would be checked**
16. **Leaf-level advisories** (`advisories.ts` currently only checks compositions): consistency of niyaba, number and sign; tense versus class; sarf versus sign.
17. **Agreement and transitivity advisories** from SPEC §14 (نعت↔منعوت, فاعل↔فعل, transitivity vs. object count). Implementing `pred/governor_attr` (`compat.ts` L213-215) depends on computed governors (G5).
18. **Corpus tests:** add morphology lines with `patch` (al-Jadwal «…الياء لأنه ملحق بجمع المذكر السالم», «وامتنع من التنوين للعلمية والعجمة»). Registry tests: the projection template-slot test (L139+) and the word-table test (L152+).
