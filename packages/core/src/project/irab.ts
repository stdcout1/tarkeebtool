/**
 * Word-by-word iʿrāb (spec §10.5, registry `proj/irab_word`), in the formulas of the Arabic
 * iʿrāb books. Tarkīb labels groups; iʿrāb labels head words: a group's role percolates through
 * each construction's `head` to its head word (Ibn Hishām: a bare «مضاف» is no iʿrāb). A hidden
 * pronoun is said on the word it is inside. A جار ومجرور or مصدر مؤول gets a sentence right
 * after its last word; the sentences and their places come after all the words (al-Jadwal's
 * layout), then the other ways of analysing a part.
 *
 * What there is to say comes from `facts.ts`; every term comes from the registry and every
 * connecting word from the projection's templates (`projections.yaml`). This file only chooses
 * which template applies. It says what the learner recorded and what follows from their tree:
 * «مرفوع» and a sign only when recorded, «في محل …» only for a word settled as built (recorded,
 * or of a class that always is). It adds no analysis.
 */

import { complexityOf, segmentWord, surfaceText } from '../model/derive.ts';
import type { AnalysisDoc, Id, Node, Position, Segment, TermId } from '../model/doc.ts';
import { makeView, type View, type ViewChild, type ViewSpec } from '../model/view.ts';
import {
  attributeOf,
  classAncestry,
  classOf,
  facetOf,
  findValue,
  particleOf,
  proseLabel,
  qualifierOf,
  relationTypeOf,
  rootClass,
  slugOf,
  termLabel,
} from '../registry/index.ts';
import { stripMarks } from '../text/arabic.ts';
import { analysisFacts, type GroupFacts, type RelationFact, type WordFacts } from './facts.ts';
import { fill } from './fill.ts';
import { styleOf } from './wording.ts';

export const IRAB_PROJECTION = 'proj/irab_word';

/** The templates this renderer fills and the slots it supplies (checked by registry.test.ts). */
export const IRAB_TEMPLATES: Record<string, readonly string[]> = {
  word: ['label', 'body'],
  body: ['parts'],
  sep: [],
  implicit_label: ['text'],
  no_text: [],
  more: ['text'],
  in_place: ['position'],
  murab: ['role', 'state', 'gov', 'sign', 'niyaba'],
  sign: ['state_noun', 'sign', 'sign_kind', 'reason'],
  mabni: ['bina', 'bina_reason', 'place', 'role'],
  mabni_bare: ['bina', 'bina_reason', 'role'],
  particle: ['label', 'bina', 'bina_reason'],
  verb: ['class', 'voice', 'bina', 'bina_reason', 'state', 'gov', 'sign'],
  gov_word: ['word'],
  gov_named: ['label'],
  implicit: ['class', 'kind', 'necessity'],
  inner: ['role'],
  hidden: ['role', 'necessity', 'text'],
  hidden_plain: ['necessity', 'text', 'place', 'role'],
  attached: ['target'],
  attached_elided: ['role', 'target'],
  attached_verb: ['target'],
  attached_dual: ['target'],
  attached_dual_elided: ['role', 'target'],
  attached_dual_verb: ['target'],
  'rel.raabit': ['label', 'target'],
  'rel.aid': ['label', 'target'],
  'rel.marji': ['label', 'target'],
  'rel.dalil': ['label', 'target'],
  'rel.other': ['label', 'target'],
  group: ['lead', 'surface', 'rest'],
  clause_none: ['extent', 'role', 'type'],
  clause_place: ['extent', 'place', 'role', 'type'],
  clause_bare: ['extent', 'role', 'type'],
  clause_type: ['structure', 'complexity'],
  alternative: ['shown', 'others'],
  alternative_plain: ['others'],
  or: [],
};

export interface IrabLine {
  /** The leaf or implicit node the line describes, the group for a group sentence, or the choice for a note. */
  nodeId: Id;
  kind: 'word' | 'group' | 'note';
  /** Position (محل) in the parent, for colour. */
  position: Position | undefined;
  /** The word as written (or the implicit text in brackets); null for group sentences and notes. */
  label: string | null;
  body: string;
  text: string;
}

const attrLabel = (attr: string, value: string | string[] | undefined) =>
  typeof value === 'string'
    ? (findValue(attributeOf(attr)?.values, value)?.ar ?? value)
    : undefined;

const isPlace = (p: Position | undefined): p is Exclude<Position, 'none'> =>
  p !== undefined && p !== 'none';

export function irab(doc: AnalysisDoc, spec: ViewSpec | View = {}): IrabLine[] {
  const view = 'resolve' in spec ? spec : makeView(doc, spec);
  const facts = analysisFacts(view);
  const s = styleOf(IRAB_PROJECTION);

  const inPlace = (p: Exclude<Position, 'none'>) =>
    s.t('in_place', { position: attrLabel('attr/position', p) ?? p });

  const quals = (c: ViewChild | undefined) =>
    c?.qualifiers.length
      ? ` ${c.qualifiers.map((q) => proseLabel(qualifierOf(q)?.ar ?? termLabel(q))).join(' ')}`
      : '';

  /** A word in its own form, for quoting inside another line. */
  const wordText = (n: Node) =>
    n.kind === 'leaf'
      ? segmentWord(doc, doc.segments[n.segmentId] as Segment)
      : n.kind === 'implicit'
        ? (n.text ?? s.t('no_text'))
        : '';

  /** A group as written, cut to its first words when it is long. */
  const extent = (n: Node) => {
    const words = surfaceText(view, n).split(' ');
    const max = Number(s.word('extent', 'max') ?? 0);
    const keep = Number(s.word('extent', 'keep') ?? max);
    return max > 0 && words.length > max
      ? s.t('more', { text: words.slice(0, keep).join(' ') })
      : words.join(' ');
  };

  const quoted = (id: Id) => {
    const n = view.resolve(id);
    return n.kind === 'composition' ? extent(n) : wordText(n);
  };

  /** A value of an attribute as the projection says it, without a menu's bracketed note. */
  const valueSaid = (attr: TermId, value: string | string[] | undefined) => {
    const ar = typeof value === 'string' ? s.value(attr, value).ar : undefined;
    return ar ? proseLabel(ar) : undefined;
  };

  /**
   * The carried role as said, with what it is "of" where the projection has a form for that
   * («نعت لـ«اللَّهِ»», «خبر المبتدأ «زَيْدٌ»»). Empty when the role is not said in iʿrāb.
   */
  const rolePhrase = (c: ViewChild | undefined, name?: string, clause = false) => {
    if (!c?.role) return '';
    const base = name ?? s.label(c.role);
    if (!base) return '';
    const role = `${base}${quals(c)}`;
    const form = (clause ? s.form(c.role, 'of_clause') : undefined) ?? s.form(c.role, 'of');
    const whose = form ? facts.get(c.node.id)?.of : undefined;
    return form && whose ? fill(form, { role, of: quoted(whose) }) : role;
  };

  /** «متعلق بـ«…»», or the forms for an omitted target; `dual` for a جار ومجرور. */
  const attachedTo = (to: Id, dual: boolean) => {
    const target = facts.get(to);
    const key = dual ? 'attached_dual' : 'attached';
    if (!target) return '';
    const n = target.node;
    if (n.kind !== 'implicit') return s.t(key, { target: quoted(to) });
    return rootClass(n.wordClass) === 'fiil'
      ? s.t(`${key}_verb`, { target: wordText(n) })
      : s.t(`${key}_elided`, { role: s.label(target.carried?.role), target: wordText(n) });
  };

  const relationPhrases = (relations: RelationFact[], skipAttach: boolean) => {
    const out: string[] = [];
    for (const rel of relations) {
      if (rel.type === 'rel/taalluq') {
        if (!skipAttach) out.push(attachedTo(rel.to, false));
        continue;
      }
      // The antecedent is already named by a رابط or عائد to the same word.
      if (
        rel.type === 'rel/marji' &&
        relations.some((r) => (r.type === 'rel/raabit' || r.type === 'rel/aid') && r.to === rel.to)
      )
        continue;
      const key = `rel.${slugOf(rel.type)}`;
      out.push(
        s.t(s.has(key) ? key : 'rel.other', {
          label: proseLabel(relationTypeOf(rel.type)?.ar ?? termLabel(rel.type)),
          target: quoted(rel.to),
        }),
      );
    }
    return out;
  };

  /** The listed particle for a leaf, by its letters and the class or role the learner gave it. */
  const particleFor = (n: Node, role: TermId | null | undefined) =>
    n.kind === 'leaf' ? particleOf(stripMarks(wordText(n)), n.wordClass, role) : undefined;

  /** «بـ«مِنْ»», or «بالباء» for a one-letter particle that the books name. */
  const governedBy = (id: Id) => {
    const f = facts.get(id);
    if (!f) return undefined;
    const listed = f.kind === 'word' ? particleFor(f.node, f.edge?.role) : undefined;
    return listed?.name
      ? s.t('gov_named', { label: listed.name })
      : s.t('gov_word', { word: listed?.cite ?? quoted(id) });
  };

  /**
   * What governs a word, where the analysis shows it: a governor the learner drew (rel/amil: a
   * word, or an abstract one as in «مرفوع بالابتداء»); the حرف جر of a مجرور; the جازم or ناصب
   * beside a مضارع whose jazm or naṣb is recorded. Nothing is computed beyond that (gap G5).
   */
  const governorOf = (w: WordFacts, state: string | undefined): string | undefined => {
    const g = w.governor;
    if (g)
      return 'abstract' in g
        ? s.t('gov_named', { label: termLabel(g.abstract) })
        : governedBy(g.node);
    if (w.carried?.role === 'role/majrur') {
      const of = facts.get(w.carried.node.id)?.of;
      const jarr = of ? facts.get(of) : undefined;
      return jarr?.kind === 'word' && jarr.edge?.role === 'role/harf_jarr'
        ? governedBy(jarr.id)
        : undefined;
    }
    const wanted =
      state === 'jazm' ? 'role/harf_jazim' : state === 'nasb' ? 'role/harf_nasib' : undefined;
    if (!wanted || rootClass(w.node.wordClass) !== 'fiil') return undefined;
    const parent = view.parentOf.get(w.id)?.parent;
    const beside = parent ? view.children(parent).find((k) => k.role === wanted) : undefined;
    return beside ? governedBy(beside.node.id) : undefined;
  };

  /** Is the word settled as built or declined? Unknown when nothing says. */
  const declension = (n: WordFacts['node']): 'mabni' | 'murab' | undefined => {
    const a = n.attrs ?? {};
    if (a['attr/irab_status'] === 'mabni' || a['attr/inflection_kind'] === 'mahalli')
      return 'mabni';
    if (a['attr/irab_status'] === 'murab' || typeof a['attr/inflection_state'] === 'string')
      return 'murab';
    return classAncestry(n.wordClass).some((c) => classOf(c)?.mabni) ? 'mabni' : undefined;
  };

  const wordLine = (w: WordFacts): IrabLine => {
    const n = w.node;
    const c = w.carried;
    const a = n.attrs ?? {};
    const str = (key: string) => (typeof a[key] === 'string' ? (a[key] as string) : undefined);
    const label = n.kind === 'leaf' ? wordText(n) : s.t('implicit_label', { text: wordText(n) });
    const root = rootClass(n.wordClass);
    const classSaid = s.label(n.wordClass);
    const bina = attrLabel('attr/bina_marker', a['attr/bina_marker']);
    const binaReason = bina ? attrLabel('attr/bina_reason', a['attr/bina_reason']) : undefined;
    const particle = n.kind === 'leaf' ? particleFor(n, c?.role) : undefined;
    const state = str('attr/inflection_state');
    const stateWord = state ? s.word('state', state) : undefined;
    const sign =
      state && str('attr/irab_sign')
        ? s.t('sign', {
            state_noun: s.word('state_noun', state),
            sign: attrLabel('attr/irab_sign', a['attr/irab_sign']),
            sign_kind: s.word(
              'sign_kind',
              str('attr/irab_sign') as string,
              str('attr/inflection_kind') ?? '',
            ),
            reason: valueSaid('attr/taqdir_reason', a['attr/taqdir_reason']),
          })
        : undefined;
    const role = c?.role ? `${s.label(c.role)}${s.label(c.role) ? quals(c) : ''}` : '';
    const parts: string[] = [];

    if (n.kind === 'implicit')
      parts.push(
        s.t('implicit', {
          class: classSaid,
          kind: attrLabel('attr/implicit_kind', n.implicitKind),
          necessity: n.necessity ? qualifierOf(`qual/${n.necessity}`)?.ar : undefined,
        }),
      );

    if (root === 'harf') {
      // A particle: its role names it («حرف جر»), else its class.
      if (n.kind === 'leaf')
        parts.push(
          s.t('particle', {
            // A listed particle has the books' formula («حرف نفي وقلب وجزم»).
            label: particle?.irab ? `${particle.irab}${quals(c)}` : role || classSaid || undefined,
            bina,
            bina_reason: binaReason,
          }),
        );
      else if (role && role !== classSaid) parts.push(role);
    } else if (root === 'fiil') {
      if (n.kind === 'leaf')
        parts.push(
          s.t('verb', {
            class: classSaid,
            voice: str('attr/voice') === 'majhul' ? valueSaid('attr/voice', 'majhul') : undefined,
            bina,
            bina_reason: binaReason,
            state: stateWord,
            gov: stateWord ? governorOf(w, state) : undefined,
            sign,
          }),
        );
      // A verb's role is its class unless it is another one (فعل ناقص، فعل القسم).
      if (c?.role && c.role !== 'role/fiil' && role && !classSaid.startsWith(role))
        parts.push(role);
    } else {
      // The class leads when it adds something («ضمير متصل», «اسم موصول», «ظرف زمان»).
      const lead =
        n.kind === 'leaf' &&
        classSaid &&
        !(role && (classSaid === role || role.startsWith(classSaid) || classSaid.startsWith(role)));
      if (lead) parts.push(classSaid);
      if (!c?.role) {
        // Not attached yet: the class alone, even one a finished line would leave out.
        if (n.kind === 'leaf' && !classSaid && n.wordClass)
          parts.push(proseLabel(classOf(n.wordClass)?.ar ?? ''));
      } else {
        const attach = c.role === 'role/mutaalliq' && w.attachTo;
        const phrase = attach ? attachedTo(attach, false) : rolePhrase(c);
        const settled = declension(n);
        if (!phrase) {
          // The role is not said in iʿrāb; a recorded bināʾ still is.
          if (settled === 'mabni' && bina) parts.push(bina);
        } else if (settled === 'mabni')
          parts.push(
            isPlace(w.position) && !attach
              ? s.t('mabni', {
                  bina,
                  bina_reason: binaReason,
                  place: inPlace(w.position),
                  role: s.form(c.role, 'in_place') ?? phrase,
                })
              : s.t('mabni_bare', { bina, bina_reason: binaReason, role: phrase }),
          );
        else
          parts.push(
            s.t('murab', {
              role: phrase,
              // «اسم مجرور» already says its state.
              state: stateWord && !phrase.endsWith(stateWord) ? stateWord : undefined,
              // A مجرور names its حرف جر from the tree; any other governor needs the state said.
              gov: stateWord || c.role === 'role/majrur' ? governorOf(w, state) : undefined,
              sign,
              niyaba: valueSaid('attr/niyaba', a['attr/niyaba']),
            }),
          );
      }
    }

    for (const id of w.inner) {
      const inner = s.label(id);
      if (inner && inner !== role) parts.push(s.t('inner', { role: inner }));
    }
    parts.push(...relationPhrases(w.relations, c?.role === 'role/mutaalliq'));

    // The hidden pronouns inside this word, each with what it refers to.
    for (const id of w.hidden) {
      const h = facts.get(id);
      if (h?.kind !== 'word' || h.node.kind !== 'implicit') continue;
      const necessity = h.node.necessity ? qualifierOf(`qual/${h.node.necessity}`)?.ar : undefined;
      const def = s.form(h.carried?.role, 'def');
      const plain = s.label(h.carried?.role);
      parts.push(
        def
          ? s.t('hidden', { role: def, necessity, text: wordText(h.node) })
          : s.t('hidden_plain', {
              necessity,
              text: wordText(h.node),
              place: isPlace(h.position) && plain ? inPlace(h.position) : undefined,
              role: plain,
            }),
      );
      for (const inner of h.inner) {
        const said = s.label(inner);
        if (said) parts.push(s.t('inner', { role: said }));
      }
      parts.push(...relationPhrases(h.relations, false));
    }

    const body = s.t('body', { parts: parts.filter(Boolean).join(s.t('sep')) });
    return {
      nodeId: n.id,
      kind: 'word',
      position: w.position,
      label,
      body,
      text: s.t('word', { label, body }),
    };
  };

  /** A sentence's line: its extent, its place and role, its type and كبرى or صغرى. */
  const clauseLine = (g: GroupFacts, c: ViewChild): IrabLine => {
    const n = g.node;
    // A role with two names («فعل الشرط / جملة الشرط») takes the clause's name on a clause.
    const clauseWord = `${s.word('clause', 'word') ?? ''} `;
    const names = s.names(c.role);
    const name = s.form(c.role, 'adj') ?? names.find((x) => x.startsWith(clauseWord)) ?? names[0];
    const role = rolePhrase(c, name, true);
    const structure = n.facets?.['facet/structure'];
    const complexity = complexityOf(view, n);
    const type = structure
      ? s.t('clause_type', {
          structure: s.value('facet/structure', structure).ar,
          complexity:
            complexity && complexity !== 'none'
              ? findValue(facetOf('facet/complexity')?.values, complexity)?.ar
              : undefined,
        })
      : undefined;
    const p = g.position;
    const body =
      p === 'none' && role
        ? s.t('clause_none', { extent: extent(n), role, type })
        : isPlace(p) && role
          ? s.t('clause_place', { extent: extent(n), place: inPlace(p), role, type })
          : s.t('clause_bare', { extent: extent(n), role, type });
    return { nodeId: n.id, kind: 'group', position: p, label: null, body, text: body };
  };

  /** A جار ومجرور, مصدر مؤول or other headless phrase: what it attaches to, or its place and role. */
  const phraseLine = (g: GroupFacts, c: ViewChild): IrabLine => {
    const n = g.node;
    const cx = n.construction ?? '';
    const lead =
      s.word('lead', cx) ??
      (g.category ? s.word('lead', g.category) : undefined) ??
      s.word('lead', 'other');
    const dual = !!s.word('dual', cx);
    const p = g.position;
    const role = rolePhrase(c);
    let rest: string | undefined;
    if (c.role === 'role/mutaalliq' || g.attach)
      rest = g.attachTo ? attachedTo(g.attachTo, dual) : role;
    else if (isPlace(p) && role) rest = s.t('mabni', { place: inPlace(p), role });
    else rest = role;
    const body = s.t('group', { lead, surface: extent(n), rest });
    return { nodeId: n.id, kind: 'group', position: p, label: null, body, text: body };
  };

  // A group that names no head gets its own sentence; one with a head is said on its head word.
  // Nothing is said of one that has neither a role nor (for a sentence) a recorded structure.
  const own = facts.groups.flatMap((g, order) =>
    !g.headed &&
    g.carried &&
    g.node.construction &&
    (g.carried.role || g.attach || g.node.facets?.['facet/structure'])
      ? [{ g, c: g.carried, order }]
      : [],
  );
  const phrases = own.filter((x) => x.g.category !== 'cat/jumla');
  const clauses = own
    .filter((x) => x.g.category === 'cat/jumla')
    // In reading order of their first word; a sentence before the sentences inside it.
    .sort((x, y) => x.g.first - y.g.first || y.order - x.order);

  // Words in reading order (a hidden pronoun is said on the word it is inside), each phrase
  // right after the last of its words.
  const inline = [
    ...facts.words
      .filter((w) => !w.inside)
      .map((w) => ({ at: w.index, depth: 0, line: wordLine(w) })),
    ...phrases.map((x, i) => ({ at: x.g.last, depth: 1 + i, line: phraseLine(x.g, x.c) })),
  ].sort((x, y) => x.at - y.at || x.depth - y.depth);

  // The other ways of analysing a part, one note per choice met in this view.
  const notes: IrabLine[] = [];
  for (const { child } of view.parentOf.values()) {
    const choice = child.choiceId ? doc.nodes[child.choiceId] : undefined;
    if (choice?.kind !== 'choice') continue;
    const said = (alt: (typeof choice.alternatives)[number]) => alt.label ?? s.label(alt.role);
    const shown = choice.alternatives.find((alt) => alt.id === view.selection[choice.id]);
    const others = choice.alternatives
      .filter((alt) => alt !== shown)
      .map(said)
      .filter(Boolean);
    if (!others.length) continue;
    const shownLabel = shown ? said(shown) : '';
    const body = shownLabel
      ? s.t('alternative', { shown: shownLabel, others: others.join(s.t('or')) })
      : s.t('alternative_plain', { others: others.join(s.t('or')) });
    notes.push({
      nodeId: choice.id,
      kind: 'note',
      position: undefined,
      label: null,
      body,
      text: body,
    });
  }

  return [...inline.map((x) => x.line), ...clauses.map((x) => clauseLine(x.g, x.c)), ...notes];
}
