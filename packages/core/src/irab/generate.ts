import { caseResolver } from '../colour/case.ts';
import { headEdges, segmentsInOrder } from '../graph/nodes.ts';
import type { Analysis, Case, Id, Segment } from '../schema/analysis.ts';
import { roleById } from '../tagsets/index.ts';
import { FATHA, finalMark, stripMarks, withFinalMark } from './arabic.ts';
import T from './templates.json';

type Template = { when?: string; text: string };

export interface IrabLine {
  /** The segment this line describes, or null for a summary line (e.g. متعلق). */
  segmentId: Id | null;
  case: Case;
  /** The part as written (e.g. "ذَهَبْ"), or null for a summary line. */
  label: string | null;
  /** The description after the label. */
  body: string;
  /** Full line: "label: body" (or just body for summary lines). */
  text: string;
}

const fill = (tpl: string, vars: Record<string, string>) =>
  tpl.replace(/\{(\w+)\}/g, (_, k: string) => vars[k] ?? `{${k}}`);

const line = (segmentId: Id | null, c: Case, label: string | null, body: string): IrabLine => ({
  segmentId,
  case: c,
  label,
  body,
  text: label === null ? body : `${label}: ${body}`,
});

const lookup = (table: Record<string, string>, key: string | null) =>
  key === null ? '' : (table[key] ?? '');

/** Generate the i'rab lines for an analysis (HANDOFF §5e). Pure. */
export function generateIrab(a: Analysis): IrabLine[] {
  const caseOf = caseResolver(a);
  const heads = headEdges(a);
  const segById = new Map<Id, Segment>();
  const wordOf = new Map<Id, Segment[]>();
  for (const w of a.words) {
    for (const s of w.segments) {
      segById.set(s.id, s);
      wordOf.set(s.id, w.segments);
    }
  }

  const particleName = (s: Segment) => {
    const key = stripMarks(s.text);
    return (T.particles as Record<string, { name: string }>)[key]?.name ?? key;
  };

  /** Next segment in the same word labelled as a subject pronoun, if any. */
  const attachedSubject = (s: Segment): string | null => {
    const parts = wordOf.get(s.id) ?? [];
    const next = parts[parts.indexOf(s) + 1];
    if (next?.role !== 'fail' || next.pos !== 'PRON') return null;
    const bare = stripMarks(next.text);
    const keys = Object.keys(T.subjectPronouns).sort((x, y) => y.length - x.length);
    const key = keys.find((k) => bare.startsWith(k));
    return key ? ((T.subjectPronouns as Record<string, string>)[key] ?? null) : null;
  };

  const conditions: Record<string, (s: Segment) => boolean> = {
    subjectPronoun: (s) => attachedSubject(s) !== null,
    pronoun: (s) => s.pos === 'PRON',
    // While you work a part can have its role before its link; don't name a head that isn't there.
    hasHead: (s) => {
      const h = heads.get(s.id)?.head;
      return h !== undefined && segById.has(h);
    },
  };

  const varsFor = (s: Segment): Record<string, string> => {
    const mark = finalMark(s.text);
    const particle = (T.particles as Record<string, { binaa: string }>)[stripMarks(s.text)];
    const base = particle?.binaa ?? null;
    const moved = base !== null && mark !== null && mark !== base;
    const headId = heads.get(s.id)?.head;
    const head = headId === undefined ? undefined : segById.get(headId);
    return {
      role: roleById(s.role)?.ar ?? '',
      sign: lookup(T.signs, mark),
      binaa: lookup(T.binaa, mark),
      particleBinaa: lookup(T.binaa, base ?? mark),
      moved: moved ? fill(T.moved, { movedBinaa: lookup(T.binaa, mark) }) : '',
      subjectPronoun: attachedSubject(s) ?? '',
      pronounKind:
        (wordOf.get(s.id)?.length ?? 1) > 1 ? T.pronounKind.attached : T.pronounKind.detached,
      headName: head ? particleName(head) : '',
    };
  };

  const lines: IrabLine[] = [];
  for (const s of segmentsInOrder(a)) {
    if (s.irab) {
      lines.push(line(s.id, caseOf(s.id), s.text, s.irab));
      continue;
    }
    if (!s.role) continue;
    const vars = varsFor(s);
    const variants = (T.roles as Record<string, Template[]>)[s.role];
    const tpl =
      variants?.find((v) => v.when === undefined || conditions[v.when]?.(s))?.text ??
      (T.byCase as Record<string, string>)[caseOf(s.id)] ??
      '{role}';
    lines.push(line(s.id, caseOf(s.id), s.text, `${fill(tpl, vars)}.`));
  }

  lines.push(...attachmentLines(a, segById));
  return lines;
}

/** Summary lines for شبه جملة phrases (PP, ADV) that attach (متعلق) to a head, by head and kind. */
function attachmentLines(a: Analysis, segById: Map<Id, Segment>): IrabLine[] {
  const groups = new Map<
    string,
    { headId: Id; kind: 'PP' | 'ADV'; phrases: Analysis['phrases'] }
  >();
  for (const e of a.edges) {
    if (e.status !== 'confirmed' || e.relation !== 'link') continue;
    const p = a.phrases.find((x) => x.id === e.dep);
    if (p?.tag !== 'PP' && p?.tag !== 'ADV') continue;
    const key = `${e.head}|${p.tag}`;
    const g = groups.get(key) ?? { headId: e.head, kind: p.tag, phrases: [] };
    g.phrases.push(p);
    groups.set(key, g);
  }

  const out: IrabLine[] = [];
  for (const { headId, kind, phrases } of groups.values()) {
    const head = segById.get(headId);
    if (!head) continue;
    const name = head.role === 'fil_madi' ? withFinalMark(head.text, FATHA) : head.text;
    const targets = T.attachment.target as Record<string, string>;
    const target = fill(targets[head.type ?? 'other'] ?? targets.other ?? '', { name });
    const pp = T.attachment[kind];
    const places = (pp.places as Record<string, string>)[String(phrases.length)] ?? pp.places.other;
    const tpl = phrases.length === 1 ? pp.one : pp.many;
    out.push(line(null, 'none', null, `${fill(tpl, { places, target })}.`));
  }
  return out;
}
