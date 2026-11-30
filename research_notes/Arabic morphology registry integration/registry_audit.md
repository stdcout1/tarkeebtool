# Registry audit: how the grammar registry is structured today and where morphology already appears

Read-only audit of docs/tarkib-spec and packages/core/src/registry in this worktree (commit 078affe). Nothing was modified.

I've finished the audit and modified nothing. File paths are short names (key below).

**File key** (all relative to the repository root):
- `R/` = `docs/tarkib-spec/registry/`
- `S/` = `docs/tarkib-spec/schema/`
- `SPEC` = `docs/tarkib-spec/SPEC.md`
- `HANDOFF` = `docs/tarkib-spec/HANDOFF.md`
- `README` = `docs/tarkib-spec/README.md`
- `DEC` = `docs/decisions.md`
- `VAL` = `docs/tarkib-spec/tools/validate.py`
- `BUILD` = `packages/core/scripts/build-registry.ts`
- `IDX` = `packages/core/src/registry/index.ts`
- `JSON` = `packages/core/src/registry/registry.json`
- `TEST` = `packages/core/test/registry.test.ts`
- `IRAB` = `packages/core/src/project/irab.ts`
- `INT` = `packages/core/src/model/integrity.ts`
- `DOC` = `packages/core/src/model/doc.ts`
- `INSP` = `apps/web/src/editor/Inspector.tsx`

---

## 1. Registry files, one by one

**Shared conventions** (`R/meta.yaml:9-29`):
- IDs are `<kind>/<slug>`: ASCII, lowercase, stable forever. Retired IDs get `deprecated` + `replacedBy`. Custom terms use `user/…`.
- Every entry has `ar` and `en`, and may have `alt[]` (an alternative label, optionally tagged by school), `note`, `sources`, `status`, and `verify: true`.

| File | Purpose | Entry shape | Count | Points to |
|---|---|---|---|---|
| `meta.yaml` | ID scheme, defaults, schools, authorities, sources | `{id, ar, en?, school?, died_ah?, note?}`; a source is `{id, title, author?, use, urls, edition?}` | 6 schools, 16 authorities, 19 sources (SPEC:710 says 15, which is stale) | an authority's `school` → `school/` |
| `roles.yaml` | Edge roles (a role sits on the parent→child edge, never on the node) | Fields documented at `:4-25`: `family, defn, case (rafa…/follows/by_construction), parents[], accepts[{cat\|cx\|class, requires[conditions], schools, note}], of[], implicit[], clause_function, governor, qac, status`; free-text extras `agreement_note`, `requires_note`, `order_note`, `cardinality`, `head_of`, `expects_relation` | 112 roles, 8 families | `parents` → cx; `accepts` → cat, cx, class; `requires` → pred (+ attr, class, lex, facet, rel); `clause_function` → values of facet/clause_function; `of` → roles; `family` → fam |
| `constructions.yaml` | Group (composition) types, plus presets (editor macros) | `kind, category, head, content` (a small grammar over role slugs), `order, facets{}, label, tarkib, origin T/P/E, derived_from{cx,map}, discontinuous` (`:1-16`) | 38 constructions + 8 presets | `category` → cat; `head`/`content` → roles; `facets` → facet; `expands_to` is free text |
| `categories.yaml` | Filler categories, plus `class_defaults` (class → categories) | `{id, ar, en, parent?, note}` | 7 | `parent` → cat; `class_defaults` keys → class |
| `word_classes.yaml` | Word classes of segments, plus lexical groups | `{id, parent?, ar, en, qac?, mabni?, implicit_only?, lexgroup?, note, verify}`; a lexgroup is `{id, ar, members[]}` | 79 classes + 9 lexgroups | `parent` → class; `lexgroup` → lex |
| `attributes.yaml` | Features. `on:` is leaf, edge or node (`:1-5`) | `{id, ar, en?, on, values[{id, ar, note?, children?, sub?}], open?, derive?, derived_from?, label_parts?, template?, origin?}` | 28 | `derived_from` → attr (sigha only); value IDs are local slugs, not registry IDs |
| `facets.yaml` | Clause classification dimensions | `{id, ar, en, source: user\|default\|derived, values[{id, ar, mahall?, authorities?}], derive?, sources}` | 7 | `authorities` → auth |
| `qualifiers.yaml` | Refinements of an edge's role | `{id, ar, en?, applies_to[roles\|any], derivable?, effect?, note, origin}` | 40 | `applies_to` → roles |
| `predicates.yaml` | Vocabulary for advisory conditions, the content-model grammar, selectors | `{id, args, doc}` | 20 | used by roles' `requires` |
| `relations.yaml` | Non-structural link types, plus abstract governors | `{id, ar, en, from[], to[], attrs{}, specializes?, note}` | 13 + 4 | `specializes` → rel |
| `projections.yaml` | Wording of the generated text | `{id, unit, order, rule, templates{}, words{}, terms{}, prefer?, silent?, status}` | 3 (Urdu is blocked) | `terms` keys → any term ID, or `attr\|facet:value` |
| `particles.yaml` | Citation forms and the books' formulas for particles | `{form, cite, name?, class?, role?, irab?, source?}` | 14 | class, role, src |

**Representative entries:**
- `roles.yaml:38-58` role/mubtada:
  - `case: rafa`
  - `accepts: [{cat: cat/ism, requires:[pred/not filler_class damir_muttasil]}, {cat: cat/masdar_muawwal}, …]`
  - `governor: {basri: abstract/ibtida, …}`
- `roles.yaml:153` role/fiil_naqis: `accepts:[{class: class/fiil, requires:[{pred: pred/filler_lexgroup, lexgroup:[lex/kana, lex/kada]}]}]`
- `roles.yaml:420` role/amil_wasf: `accepts: [{class: [class/ism_fail, class/ism_maful, class/sifa_mushabbaha, class/sighat_mubalagha, class/ism_tafdil, class/sifa, class/masdar, class/ism_fiil]}]`. This is the only role that names the derived-noun classes.
- `constructions.yaml:19-30` cx/jumla_ismiyya: `head: null`, `content: "(harf_ibtida|…)* , mubtada , damir_fasl? , khabar+ , (…)*"`, `facets: {facet/structure: ismiyya, …}`
- `constructions.yaml:392-404` cx/ism_amil: `head: role/amil_wasf`, origin P
- `constructions.yaml:517-519` preset/khabar_shibh_jumla_ism: `expands_to: "cx/jumla_ismiyya{ mubtada: $1, khabar: cx/ism_amil{ amil_wasf: implicit(كائن|مستقر), … } }"`
- `categories.yaml:31-36`: `class/ism: [cat/ism]`, `class/zarf: [cat/ism, cat/shibh_jumla]`, …
- `qualifiers.yaml:50` qual/harf_jarr_zaid: `effect: "majrur keeps its clause role; inflection jarr lafzan…"`
- `relations.yaml:5-18` rel/amil: `attrs: {effect: [rafa,nasb,jarr,jazm], status: [active, ilgha, taliq], via}`
- `predicates.yaml:38` pred/filler_attr: `args: [attr, value]`, "unknown -> condition skipped, not failed"
- `particles.yaml:28`: `{form: لم, cite: لَمْ, class: class/harf_jazim, role: role/harf_jazim, irab: حرف نفي وقلب وجزم, source: src/jadwal}`
- `facets.yaml:89-99` facet/mahall: `source: derived`, values `في محل رفع` … `لا محل لها`

## 2. What is already morphological

**word_classes.yaml, complete outline** (79 classes):

*ism* (32): `class/ism` اسم (QAC N) `:7`, with these children:
- alam علم `:8`
- ism_jins `:9`
- sifa صفة (alt وصف; QAC ADJ) `:10`
- damir ضمير (`mabni: true`) `:11`, with children:
  - damir_munfasil `:12`
  - damir_muttasil `:13`
  - damir_mustatir (`implicit_only`) `:14`
  - damir_shan `:15`
  - damir_fasl (verify) `:16`
- ism_ishara `:17`
- ism_mawsul `:18`, with child al_mawsula (verify) `:19`
- ism_istifham `:20`
- ism_shart `:21`
- ism_fiil `:22`
- zarf `:23`, with children zarf_zaman `:24` and zarf_makan `:25`
- masdar مصدر `:26`, with child masdar_mimi `:27`
- ism_masdar `:28`
- ism_fail اسم فاعل `:29`
- ism_maful `:30`
- sifa_mushabbaha `:31`
- sighat_mubalagha `:32`
- ism_tafdil `:33`
- ism_zaman_makan `:34`
- ism_ala `:35`
- adad `:36`
- kinaya `:37`
- ism_mahki `:38`

Note that every derived noun is a direct child of `class/ism`, and none sits under `sifa`.

*fiʿl* (4): `class/fiil` `:41`, with children fiil_madi (`mabni`) `:42`, fiil_mudari `:43`, fiil_amr (`mabni`) `:44`.

*ḥarf* (43): `class/harf` (`mabni`) `:47`, with:
- syntactic particles `:48-83`; harf_nasikh carries `lexgroup: lex/inna` at `:53`
- these morpheme-like classes:
  - harf_tarif أل `:84`
  - harf_khitab `:85`
  - harf_talil `:86`
  - ta_tanith `:87`
  - nun_wiqaya `:88`
  - harf_tawkid (covers نون التوكيد) `:60`
- huruf_muqatta_a `:89`

Lexgroups `:94-102`: kana, kada, zanna, alama_ara, nima_bisa, taajjub, inna, la_nafiya_lil_jins, mushabbaha_bi_laysa.

**Morphological IDs in the other files:**

| Feature | IDs |
|---|---|
| Number | `attr/number` (`attributes.yaml:99-108`): mufrad, muthanna, jam_mudhakkar_salim, jam_muannath_salim, jam_taksir, ism_jam. Also `attr/niyaba` values muthanna / jam_mudhakkar_salim / jam_muannath_salim (`:58-59`). `attr/sigha` `:150-162` |
| Gender | `attr/gender` `:98`: mudhakkar, muannath, plus a top-level `sub: [haqiqi, majazi]`. That shape is non-standard and has no TS type |
| Person | `attr/person` `:109` |
| Definiteness | `attr/definiteness` (`on: node`, `:110-125`): nakira; marifa → damir, alam, ishara, mawsul, bi_al, bil_idafa, munada_maqsud. `pred/filler_attr` with nakira is used at `roles.yaml:216, 362-363` |
| Tense | `attr/tense` `:129` (madi, mudari, amr). It duplicates class/fiil_* |
| Voice | `attr/voice` `:130`. Used by `roles.yaml:145` (`pred/governor_attr … majhul`) |
| Mood / case state | `attr/inflection_state` `:12-17` (rafa, nasb, jarr, jazm). `attr/position` (`on: edge`) `:86-91`. `facet/mahall` for clauses |
| Case signs | `attr/irab_sign` `:36-49`: damma, fatha, kasra, sukun, waw, alif, ya, thubut_nun, hadhf_nun, hadhf_harf_illa |
| Substitute signs | `attr/niyaba` `:50-60`: mamnu_min_sarf, jam_muannath_salim, asma_khamsa, muthanna, jam_mudhakkar_salim, af_al_khamsa |
| Muʿrab vs mabnī | `attr/irab_status` `:8-11`. Class flag `mabni: true`. `attr/bina_marker` `:61-73` (incl. ma_yurfa_bih, ma_yunsab_bih, fath_juzayn). `attr/bina_reason` (open) `:74-85` |
| Diptote | `attr/sarf` `:92-95` (munsarif, mamnu), plus `attr/niyaba:mamnu_min_sarf`. `cx/murakkab_mazji` (`tarkib: مرکب منع صرف`, `constructions.yaml:340-352`) |
| Estimated signs | `attr/inflection_kind` `:18-24` (zahir, muqaddar, mahalli). `attr/taqdir_reason` (open) `:25-35`: taadhdhur (note "final alif"), thiqal (note "manqus"), munasaba, harf_jarr_zaid, hikaya, jiwar. `rel/jiwar` |
| Derived nouns | the classes above, `attr/derivation` (jamid, mushtaqq) `:126`, and `role/amil_wasf` / `cx/ism_amil` |
| Verb types | `attr/transitivity` `:131` (feeds maful_bih cardinality, `roles.yaml:235`). `attr/completeness` (tamm, naqis) `:132`. `attr/conjugability` (mutasarrif, jamid) `:133`. `attr/verb_form` (open; "matches the verb bank's form field") `:134`. `attr/root` `:135`, `attr/lemma` `:136`, `attr/lexgroup` `:137` (all open). `role/fiil_naqis` |
| Pronoun types | the damir_* classes. `attr/implicit_kind` mustatir / contained (`:140-148`). `attr/bina_reason:damir_raf_mutaharrik` |

`facets`, `categories`, `predicates` and `particles` contain no morphological IDs of their own. Predicates only query attributes (`pred/filler_attr`, `pred/sibling_attr`, `pred/governor_attr`, `pred/filler_lexgroup`, `pred/filler_class`).

## 3. How the analysis document holds morphology

**Layers** (`S/model.ts:4-9`): SourceText → Segments → Nodes, edges and relations → Views.

**Segment** (`S/model.ts:50-66`): `{id, sourceId, span, quote, restored?, wordIndex, stale?}`.
- It is closed: `additionalProperties: false` in `S/analysis.schema.json:718-783`.
- There is **no word object**. `wordIndex` is derived from whitespace, so the segments of one written word share an index and nothing else.

**LeafNode** `{segmentId, wordClass?, attrs?}` (`S/model.ts:78-82`). **ImplicitNode** adds `implicitKind`, `necessity`, `text`, `wordClass`, `anchor` (`:84-95`).
- `attrs: AttrMap = Record<TermId, string | string[]>` lives on NodeBase, so it exists on every kind of node (`:35-36, 70-76`).
- `RoleEdge` has no `attrs`. It has only `role`, `qualifiers` and a `position` override (`:97-107`). `ops.ts:575-578` enforces "edges carry no attributes but the position".
- Facets exist only on compositions (`:115`).

**Where per-word or per-part morphology goes today:**
- In `node.attrs["attr/…"]` on the leaf (one segment), or on an implicit node (hidden pronouns carry person/number/gender: `examples/ex06.json:181`, `ex08.json:336`).
- On a composition, `attr/definiteness` is set or inherited through the head; predicates follow head chains (`packages/core/src/advise/compat.ts:108-116`).
- The vocab link sits **outside** the document in `vocab_occurrences.segment_id` (= leaf node id) (`packages/db/src/schema.ts:263-290`). DEC:248-249 gives the reason: "the spec's schema has no place for them (`meta` is closed)".

**Integrity invariants** (`S/model.ts:277-291`; SPEC:514-527; implemented in `INT`):

| Invariant | What it says | What it means for a morphology layer |
|---|---|---|
| **I1** | Every reference resolves; unknown registry terms must be `user/` | `INT:79` checks only attribute **keys** (they must be kind `attribute` in `termKinds`, `IDX:263-275`). **Attribute values are never validated**, neither in `INT` nor in `VAL`. A new registry kind is unknown to I1 until it is added to `termKinds` |
| **I2 / I3** | The structure is acyclic; one structural parent per view | A word-internal tree cannot be a second parent of segment leaves that already have a syntactic parent |
| **I4** | Spans stay in the text, grapheme-aligned, no overlap unless `restored` | Concatenative morphemes can be segments. Root+pattern (non-concatenative) cannot be spans |
| **I5** | A leaf's segment exists | — |
| **I6, I7** | Choice nodes and relation endpoints exist | Rarely relevant |
| **I8** | The document matches its JSON Schema, using closed objects (`DOC:4-5`, Zod `strictObject`) | Any new field on a Segment or node needs a schema bump (`DOC_SCHEMA = 'tarkib-analysis@0.2'`, `DOC:13`). New `attr/…` keys need no schema change |

SPEC:289 and SPEC:835 add that everything else is advisory, and "the tool never infers a feature to complete a check."

## 4. Case-sign wording in the generated iʿrāb

**Comes from data** (`R/projections.yaml`, proj/irab_word):
- Templates:
  - `murab: "{role}[ {state}][ {gov}][ {sign}][ لأنه {niyaba}]"` `:33`
  - `sign: "وعلامة {state_noun} {sign}[ {sign_kind}][ منع من ظهورها {reason}]"` `:34`
  - `verb: "{class}[ {voice}][ {bina}[ {bina_reason}]][ {state}[ {gov}]][ {sign}]"` `:44`. It has **no niyaba slot**, so a verb never gets «لأنه من الأفعال الخمسة».
  - `mabni` / `mabni_bare` / `particle` / `in_place` `:30-40`
- Word tables:
  - `state` (مرفوع…) `:83`
  - `state_noun` (رفعه…) `:86`
  - `sign_kind` `:88-92`: only damma, fatha and kasra (الظاهرة / المقدرة) and sukun (الظاهر / المقدر). Letter signs get no kind.
- Term overrides `:154-156`: `attr/niyaba:asma_khamsa` → «من الأسماء الخمسة», `af_al_khamsa` → «من الأفعال الخمسة», `muthanna` → «مثنى». The other niyaba values fall back to their attribute label with the brackets stripped by `proseLabel` («ممنوع من الصرف»).
- `:103-116` hide every derived-noun class (ism_fail, masdar, sifa_mushabbaha, …) in the iʿrāb (`ar: null`).
- The value labels themselves come from `attributes.yaml`: irab_sign («الواو», «ثبوت النون»), taqdir_reason, bina_marker, bina_reason, position.
- `mabni: true` on classes (`word_classes.yaml:11,42,44,47`) settles a word as built.

**Chosen by the learner** (`INSP:50-67`, a hard-coded `LEAF_ATTRS` list): irab_status, inflection_state, inflection_kind, irab_sign, bina_marker, bina_reason, taqdir_reason, niyaba, sarf, definiteness, gender, number, person, tense, voice, transitivity. The learner can also override the edge's position.
- Each attribute is picked independently. Nothing links number=muthanna → sign=alif/ya → niyaba=muthanna.
- Not offered in the inspector: derivation, completeness, conjugability, verb_form, root, lemma, lexgroup.

**Hard-coded in `IRAB`:**
- Which template applies, by `rootClass` (harf / fiil / other) (`:282-352`).
- `declension()` (`:235-242`): mabni if `irab_status=mabni` or `inflection_kind=mahalli`; muʿrab if `irab_status=murab` or a state is recorded; otherwise the class's `mabni` flag.
- A sign is said only if both state and irab_sign are recorded (`:257-269`).
- `sign_kind` is looked up as sign × inflection_kind (`:262-266`).
- The state is dropped when the role phrase already ends with it, as in «اسم مجرور» (`:344`).
- The governor: a مجرور's حرف جر, a جازم/ناصب beside a مضارع, or a drawn `rel/amil` (`:213-232`).
- Voice is said only when majhul (`:299`).
- `IRAB_TEMPLATES` (`:41-80`) is the code-side contract with the YAML; `TEST:139-150` checks it.

**Never said:** `attr/sarf` (it is recorded but no projection reads it), gender, number, definiteness and derivation in the iʿrāb (the narrative uses number/gender/person for ṣīgha, `narrative.ts:161-195`), and where a sign sits («على الألف»). That last one is an open TODO at DEC:1014-1019 with corpus gaps in `packages/core/test/corpus/nahw-tatbiqi-estimated-sign.json` and `tamrin-estimated-sign.json`. `projections.yaml:32` cites «…لأنه ملحق بجمع المذكر السالم», but `attr/niyaba` is closed and has no *mulḥaq* value.

## 5. Build, validation, and what to touch

**Pipeline:**
- `npm run registry` → `node scripts/build-registry.ts` (`packages/core/package.json:13`).
- `BUILD:24-54` loads the 12 YAML files **by name**, copies the top-level keys through verbatim, and writes `JSON`. It parses strictly: duplicate keys are an error (`:18-21`). `--check` is run by `TEST:24-29`.
- None of the spec's §12.3 build steps beyond loading and emitting exist: no JSON-Schema validation of the YAML, no indexes, no emitted types. Content models and search are computed at runtime.
- Cross-reference checks happen in two places:
  - `VAL` (Python): registers IDs `:54-80`, checks references `:233-316`, checks the examples' I1-I7 `:319+`. It does not check node `attrs`.
  - `TEST`: counts `[112,38,8,79,13,28,7,40,20]` at `:44`; content models `:47-55`; role refs `:92-102`; projection words and terms refs `:152-176`; particles `:196-215`; labels must survive `proseLabel` `:217-231`.
- Runtime types: the `Compiled` interface at `IDX:183-206`, maps `:212-224`, `termKinds` `:263-275`, `termLabel` `:299-312`. The spec's types in `S/registry.ts` have drifted: its `CompiledRegistry` (`:162-175`) lacks qualifiers, categories, lexgroups and families, and its Attribute lacks `label_parts` and `sub`.

**(a) Adding a field to an existing kind:**
1. Add it in `R/<file>.yaml`.
2. Add it to the TS interface in `IDX` (e.g. WordClass `:90-100`, Attribute / Value `:102-118`) and mirror it in `S/registry.ts`.
3. Run `npm run registry` to regenerate `JSON`. `BUILD` needs no change.
4. If the field holds IDs, add checks in `VAL` (`need(...)`) and `TEST`.
5. Update consumers: `INSP` `LEAF_ATTRS` if it should be offered; `projections.yaml` + `IRAB_TEMPLATES` / `narrative.ts` if it should be said; `advise/compat.ts` for a predicate.
6. Update the docs: SPEC §12.2 (`:706-721`), README, and a DEC log entry. A new *entry* also changes the counts at `TEST:44`, SPEC:313/715 and README:16.

**(b) Adding a new file or kind:**
1. Create the YAML file, and add the kind to `meta.yaml` `id_scheme.kinds` (`:11-25`).
2. `BUILD:30-54`: add a `load()` and its key.
3. `IDX`: add it to `Compiled`, add a type, a byId map and accessor, an entry in **`termKinds`** (otherwise I1 rejects references and `TEST:169` fails for projection terms), and the `termLabel` chain.
4. `S/registry.ts`.
5. `VAL`: load + `register()` + checks, and the regex scans at `:304-316` if roles or constructions mention the kind.
6. `TEST`: counts and reference checks.
7. If the document references the new kind: `INT` `term(...)` checks; and for new document fields, `S/model.ts`, `S/analysis.schema.json` (regenerate), `DOC` Zod + `DOC_SCHEMA` bump, ops and their inverses in `packages/core/src/ops/ops.ts`, and the example checks in `VAL`.
8. If learners should be able to define their own: the overlay regex `IDX:514` and the DB `user_terms` check constraints (`packages/db/src/schema.ts:296-322`).
9. UI: `INSP`, `packages/core/src/grammar-graph/model.ts`, `apps/web/src/terms/TermsPage.tsx`.
10. SPEC:38 still says "11 YAML files"; there are 12.

## 6. What the docs say about morphology

- SPEC:49, in scope: "Manual segmentation of orthographic words into morphemes (clitics, attached pronouns, particles)."
- SPEC:53, in scope: "Grammatical attributes: case/mood state, case position (محل), sign of inflection, built/declinable status, morphology."
- SPEC:60, **out of scope**: "Automatic parsing, tagging, morphological analysis, grammatical inference, LLM or RAG features."
- SPEC:68: "Per-word notes feed three vocabulary banks: nouns (singular, sound/broken plural, English), verbs (past, present, maṣdar, form, root, English) and particles (form, meaning)."
- SPEC:98: tarkīb is "studied after intermediate naḥw and ṣarf."
- SPEC:205: "Traditional iʿrāb strings many kinds of fact into one phrase … The registry splits them, so no enumeration mixes kinds." (Table at :207-222.)
- SPEC:241: "The leaf is a segment, not a word … carries a word class from 76 classes …, optional morphology, and optional inflection attributes." (The count is stale; SPEC:714 says 79.)
- SPEC:278: "مركب بنائي and مركب منع صرف name morphological compounds (11–19; بعلبك) by their inflectional behaviour."
- SPEC:313: the case a word carries, the case its role demands, and the sign are "three separate attributes."
- SPEC:321-322: "Nominal morphology | gender, number (incl. sound/broken plurals), person, definiteness …, جامد/مشتق | Leaf" and "Verbal morphology | tense, voice, transitivity …, form, root, lemma, lexical group | Leaf (shared with the verb bank)".
- SPEC:331: "Unknown values are simply absent. The editor never fills an attribute the user did not enter."
- SPEC:390: "Object count follows transitivity | `attr/transitivity` from the verb bank". SPEC:392: "Agreement advisories when features are known".
- SPEC:448: "ما … A fixed lexicon cannot decide | Class is per leaf, per analysis". SPEC:449: "Lexical groups and transitivity from the verb bank; advisory only".
- SPEC:472: "Use **feature maps** on leaves and edges; agreement only as advisory checks". SPEC:483: "Word class and morphology sit on nodes."
- SPEC:835: "The tool never infers a feature to complete a check." G19 at SPEC:1054 is "silent when features are absent", by design.
- HANDOFF:28: "The app never analyses grammar: no parsing, tagging or inference, and nothing changes without a user action."
- README:16: "28 attributes: inflection state vs position vs sign, morphology, implicit kinds, tarkib verb form".
- `word_classes.yaml:93`: "the user can tag any verb with a lexgroup in the verb bank". The verb bank has no such field (`packages/core/src/schema/vocab.ts:25-46`).
- DEC:129-132: "the learner types root, pattern and the rest. The verb pattern starts at باب 1 because the schema needs one."
- DEC:248-249: vocab links live outside the document (quoted in section 3).
- DEC:1014-1019: "TODO: record where a sign sits … a closed list: على آخره، على الألف، على الواو، على الياء، على ما قبل ياء المتكلم".
- `docs/irab-wording-research.md:39`: "Recorded but never said … `sarf`, gender/number/person". It is partly outdated: niyaba and taqdir_reason are said now.
- `docs/irab-wording-research.md:164`: diptote reasons «وامتنع من التنوين للعلميّة والعجمة» are not modelled.

## 7. Extension points and tensions

**Morphological facts folded into iʿrāb labels:**
1. `attr/niyaba` holds declension classes (dual, the sound plurals, the five nouns, the five verbs, diptote) as "reasons for a substitute sign". It duplicates `attr/number` and `attr/sarf`, and has no *mulḥaq* value.
2. `attr/taqdir_reason` taadhdhur / thiqal stand in for maqṣūr / manqūṣ. There is no "kind of word ending" attribute (ṣaḥīḥ, maqṣūr, manqūṣ, mamdūd).
3. `attr/irab_sign` letter signs could follow from declension class + case, but today the learner picks them by hand and nothing cross-checks.
4. `bina_marker` ma_yurfa_bih / ma_yunsab_bih depend on the noun's number class.
5. `attr/implicit_kind:contained` turns a visible verb suffix into an implicit node.
6. Compound numerals (11-19) and blended names (`cx/murakkab_adadi`, `cx/murakkab_mazji`) and `cx/fiil_murakkab` are morphological units modelled as syntactic constructions.
7. Morphemes (ta_tanith, nun_wiqaya, harf_tarif, نون التوكيد) are particle *classes*, so they need syntactic parents.

**Duplicated facts:**
- `attr/tense` vs the class/fiil_* subclasses (`narrative.ts:166` reconciles them).
- `attr/irab_status` vs the class `mabni` flag.
- `attr/derivation` vs the derived-noun classes.
- `attr/completeness:naqis` vs lex/kana and role/fiil_naqis.
- `attr/conjugability:jamid` vs lex/nima_bisa.
- The marifa children of `attr/definiteness` vs class/damir, alam, ishara and mawsul.
- `qual/zarf_*` vs `class/zarf_*`.
- `attr/sarf` vs `niyaba:mamnu_min_sarf`.
- Verb form and root are held twice and never synced: the open strings `attr/verb_form` / `attr/root` / `attr/lemma` on leaves, and the vocab bank (`simple_pattern` 1-6, `complex_form` 2-10, `root text[]`, `packages/core/src/vocab/patterns.json`).

**Naming clashes to avoid:**
- The value ID `jamid` exists in both `attr/derivation` and `attr/conjugability`.
- "ناقص" means `attr/completeness` (كان-type), and would collide with the ṣarf sense (a verb with a weak final letter).
- `class/sifa` is not the parent of `sifa_mushabbaha`.

**What is missing:**
- Weak/sound verb classes; mujarrad/mazīd; noun patterns (wazn; broken-plural and maṣdar patterns).
- Diptote reasons; where a sign sits.
- Pronoun case type (رفع/نصب/جر).
- An agreement predicate. The `agreement_note`s at `roles.yaml:123,364` are free text only.
- Validation of attribute values.
- A word-level home for features of a multi-segment word.
- Registry-driven inspector fields. `LEAF_ATTRS` is hard-coded, which contradicts SPEC §12.6.

**Places a morphology layer could attach:**
1. New `on: leaf` attributes. This needs no schema change: `AttrMap` is open, I1 checks only keys, and `string[]` values are allowed (e.g. root letters).
2. Attribute value trees (`children`) can carry hierarchies such as declension classes.
3. New class subtrees and fields; unknown fields pass through `BUILD` untouched.
4. A `particles.yaml`-style lexicon that "words a choice, never classifies" (`particles.yaml:4-6`). This is the precedent that stays inside the SPEC:60 boundary.
5. `projections.yaml` `words` and `terms` keyed `attr/x:value`.
6. Predicates `pred/filler_attr`, `pred/sibling_attr`, `pred/governor_attr`, which already follow heads.
7. Promoting `patterns.json` and the vocab entry types into the registry, and linking leaf → lexicon entry (today `vocab_occurrences`, outside the document).
8. `Segment.restored` for underlying forms.

Anything that needs a word-internal *structure*, rather than features, will hit I3/I4. It needs either a new non-structural layer (relations, or a new document field with a schema bump to @0.3) or must be kept as features on the leaf.
