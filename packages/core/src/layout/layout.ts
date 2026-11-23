import { caseResolver } from '../colour/case.ts';
import { phraseSpan, segmentIndex } from '../graph/nodes.ts';
import type { Analysis, Case, Id, Phrase, PhraseTag } from '../schema/analysis.ts';
import {
  PHRASE_PLACEHOLDER,
  phraseTags,
  relationLabel,
  roleById,
  typeLabel,
} from '../tagsets/index.ts';
import { ceil8, G, letterRoom, ROLE_PLACEHOLDER, SUGGESTED_CAPTION } from './constants.ts';

/** Text widths measured by the host (browser canvas, or a stub in tests). */
export interface Measure {
  /** Amiri 40/56 — the part tile. */
  sentence(text: string): number;
  /** Amiri 16/24 — type chip. */
  typeChip(text: string): number;
  /** Amiri 20/28 bold — role chip. */
  roleChip(text: string): number;
  /** Amiri 16/24 bold — link and phrase labels. */
  label(text: string): number;
  /** Inter 12/16 semibold — the "suggested · Enter" caption. Optional; estimated if absent. */
  caption?(text: string): number;
}

export interface PartBox {
  id: Id;
  wordId: Id;
  hidden: boolean;
  text: string;
  x: number;
  width: number;
  case: Case;
  typeLabel: string;
  roleLabel: string;
  /** Has a type but no role yet: draw the dashed الدور؟ chip. */
  rolePlaceholder: boolean;
  centre: number;
}

export interface GroupBox {
  wordId: Id;
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface LabelBox {
  text: string;
  /** Suggested links carry a wider, dashed label with a "suggested · Enter" caption. */
  suggested?: boolean;
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface LinkGeom {
  edgeId: Id;
  dep: Id;
  head: Id;
  case: Case;
  suggested: boolean;
  /** SVG path from the dependent down, across and up to the head port. */
  d: string;
  from: { x: number; y: number };
  port: { x: number; y: number };
  bottom: number;
  label: LabelBox;
}

export interface PhraseGeom {
  id: Id;
  x: number;
  width: number;
  centre: number;
  /** Bracket path (ticks up), absolute coordinates. */
  d: string;
  /** Unset until the learner classifies the phrase. */
  tag: PhraseTag | undefined;
  /** The phrase's role's case (`none` without a role); colours its label and dot. */
  case: Case;
  label: LabelBox;
  dot: { x: number; y: number; size: number };
}

/** Bracket label: the kind (or مركب؟), then the role when it has one. */
export function phraseLabel(p: Phrase): string {
  const kind = p.tag ? phraseTags[p.tag].label : PHRASE_PLACEHOLDER;
  const role = roleById(p.role)?.ar;
  return role ? `${kind} · ${role}` : kind;
}

export interface Layout {
  width: number;
  height: number;
  /** Bottom of the lowest drawn element (before padding); popovers open below it. */
  contentBottom: number;
  /** Vertical offset applied to the phrase band (when nested segment links push it down). */
  phraseOffset: number;
  groups: GroupBox[];
  parts: PartBox[];
  links: LinkGeom[];
  phrases: PhraseGeom[];
  rows: { id: keyof typeof G.rowLabels; y: number }[];
}

const labelBox = (text: string, cx: number, y: number, m: Measure, suggested = false): LabelBox => {
  const width = suggested
    ? ceil8(
        m.label(text) +
          G.suggestedLabelGap +
          (m.caption?.(SUGGESTED_CAPTION) ?? SUGGESTED_CAPTION.length * 6.6) +
          2 * G.suggestedLabelPadX,
      )
    : ceil8(m.label(text) + 2 * G.labelPadX);
  return {
    text,
    x: cx - width / 2,
    y,
    width,
    height: G.labelHeight,
    ...(suggested && { suggested }),
  };
};

/** U-path with rounded corners from (x1, y1) down to `bottom`, across, and up to (x2, y2). */
function uPath(x1: number, y1: number, x2: number, y2: number, bottom: number): string {
  const r = Math.min(G.cornerRadius, Math.abs(x2 - x1) / 2);
  const dir = x2 > x1 ? 1 : -1;
  return [
    `M ${x1} ${y1}`,
    `L ${x1} ${bottom - r}`,
    `Q ${x1} ${bottom} ${x1 + dir * r} ${bottom}`,
    `L ${x2 - dir * r} ${bottom}`,
    `Q ${x2} ${bottom} ${x2} ${bottom - r}`,
    `L ${x2} ${y2}`,
  ].join(' ');
}

/**
 * Lay out an analysis (HANDOFF §6). Pure: graph + measured widths → geometry.
 * Words run right-to-left; x is measured from the host's left edge.
 */
export function layout(a: Analysis, m: Measure): Layout {
  const caseOf = caseResolver(a);

  // 1. Part widths and word widths.
  const words = a.words.map((w) => {
    const parts = w.segments.map((s) => {
      const role = roleById(s.role)?.ar ?? '';
      const type = typeLabel(s.type, s.pos);
      const chip = role || (type ? ROLE_PLACEHOLDER : '');
      const text = w.kind === 'hidden' ? `(${s.text})` : s.text;
      const width = ceil8(
        Math.max(
          G.minPartWidth,
          m.sentence(text) + 2 * G.tilePadX + letterRoom(s.text),
          chip ? m.roleChip(chip) + 2 * G.chipPadX : 0,
          type ? m.typeChip(type) + 2 * G.chipPadX : 0,
        ),
      );
      return { s, text, role, type, width };
    });
    const width = parts.reduce((n, p) => n + p.width, 0) + G.partGap * (parts.length - 1);
    return { w, parts, width };
  });

  const content =
    words.reduce((n, w) => n + w.width, 0) + G.wordGap * Math.max(0, words.length - 1);
  const width = Math.max(G.hostMinWidth, content + 2 * G.sideMargin);
  const right = (width + content) / 2;

  // 2. Place right-to-left. Within a word, the first part is rightmost.
  const parts: PartBox[] = [];
  const groups: GroupBox[] = [];
  let cursor = right;
  for (const { w, parts: ps, width: ww } of words) {
    const wordLeft = cursor - ww;
    if (ps.length > 1) {
      groups.push({
        wordId: w.id,
        x: wordLeft - G.groupInset,
        y: G.groupY,
        width: ww + 2 * G.groupInset,
        height: G.groupHeight,
      });
    }
    let x = cursor;
    for (const p of ps) {
      x -= p.width;
      parts.push({
        id: p.s.id,
        wordId: w.id,
        hidden: w.kind === 'hidden',
        text: p.text,
        x,
        width: p.width,
        case: caseOf(p.s.id),
        typeLabel: p.type,
        roleLabel: p.role,
        rolePlaceholder: !p.role && p.type !== '',
        centre: x + p.width / 2,
      });
      x -= G.partGap;
    }
    cursor = wordLeft - G.wordGap;
  }
  const partById = new Map(parts.map((p) => [p.id, p]));

  // 3. Phrase boxes (horizontal only for now; y is fixed by the band).
  const index = segmentIndex(a);
  const order = [...index.keys()];
  const phraseX = new Map<Id, { x: number; width: number; centre: number }>();
  for (const p of a.phrases) {
    const span = phraseSpan(p, index);
    if (!span) continue;
    const boxes = order
      .slice(span[0], span[1] + 1)
      .map((id) => partById.get(id))
      .filter((b): b is PartBox => b !== undefined);
    const x = Math.min(...boxes.map((b) => b.x));
    const r = Math.max(...boxes.map((b) => b.x + b.width));
    phraseX.set(p.id, { x, width: r - x, centre: (x + r) / 2 });
  }

  const anchorX = (id: Id): number | undefined =>
    partById.get(id)?.centre ?? phraseX.get(id)?.centre;

  // 4. Ports: links into one head enter at separate ports along its bar (or under its phrase dot).
  //    Order left→right: left-side dependents nearest first, then right-side farthest first,
  //    so nested U-paths never cross.
  const visible = a.edges.filter(
    (e) => anchorX(e.dep) !== undefined && anchorX(e.head) !== undefined,
  );
  const portOf = new Map<Id, number>();
  const byHead = new Map<Id, typeof visible>();
  for (const e of visible) byHead.set(e.head, [...(byHead.get(e.head) ?? []), e]);
  for (const [headId, es] of byHead) {
    const hx = anchorX(headId) as number;
    const dx = (e: (typeof es)[number]) => anchorX(e.dep) as number;
    const left = es.filter((e) => dx(e) <= hx).sort((p, q) => dx(q) - dx(p));
    const rightSide = es.filter((e) => dx(e) > hx).sort((p, q) => dx(q) - dx(p));
    const ordered = [...left, ...rightSide];
    ordered.forEach((e, i) => {
      portOf.set(e.id, hx + (i - (ordered.length - 1) / 2) * G.portSpacing);
    });
  }

  // 5. Levels via a height map: short links first; each link sits below anything it spans.
  type Pending = {
    e: (typeof visible)[number];
    x1: number;
    x2: number;
    fromPhrase: boolean;
    toPhrase: boolean;
  };
  const pending: Pending[] = visible.map((e) => ({
    e,
    x1: anchorX(e.dep) as number,
    x2: portOf.get(e.id) as number,
    fromPhrase: phraseX.has(e.dep),
    toPhrase: phraseX.has(e.head),
  }));
  // A link touching a phrase (either end) runs under the phrase band.
  const lowerBand = (p: Pending) => p.fromPhrase || p.toPhrase;
  const span = (p: Pending) => Math.abs(p.x2 - p.x1);
  const overlaps = (p: Pending, q: { lo: number; hi: number }) => {
    const lo = Math.min(p.x1, p.x2);
    const hi = Math.max(p.x1, p.x2);
    return lo <= q.hi && q.lo <= hi;
  };

  const placed: { lo: number; hi: number; bottom: number }[] = [];
  const bottoms = new Map<Id, number>();
  const level = (p: Pending, startBottom: number, pool: typeof placed) => {
    let bottom = startBottom;
    for (const q of pool) if (overlaps(p, q) && q.bottom >= bottom) bottom = q.bottom + G.levelStep;
    return bottom;
  };

  // 5a. Links from parts sit above the phrase band.
  const upper = pending.filter((p) => !lowerBand(p)).sort((p, q) => span(p) - span(q));
  for (const p of upper) {
    const bottom = level(p, G.linkStartY + G.levelDrop, placed);
    bottoms.set(p.e.id, bottom);
    placed.push({ lo: Math.min(p.x1, p.x2), hi: Math.max(p.x1, p.x2), bottom });
  }
  const firstBottom = G.linkStartY + G.levelDrop;
  const deepestUpper = Math.max(firstBottom, ...[...bottoms.values()]);
  const phraseOffset = deepestUpper - firstBottom;

  // 5b. Links from or into phrases run under the phrase dots.
  const lowerPool: typeof placed = [];
  const lower = pending.filter(lowerBand).sort((p, q) => span(p) - span(q));
  for (const p of lower) {
    const bottom = level(p, G.phraseLinkStartY + phraseOffset + G.levelDrop, lowerPool);
    bottoms.set(p.e.id, bottom);
    lowerPool.push({ lo: Math.min(p.x1, p.x2), hi: Math.max(p.x1, p.x2), bottom });
  }

  // 6. Geometry.
  const links: LinkGeom[] = pending.map((p) => {
    const bottom = bottoms.get(p.e.id) as number;
    const phraseY = G.phraseLinkStartY + phraseOffset;
    const y1 = p.fromPhrase ? phraseY : G.linkStartY;
    const portY = p.toPhrase ? phraseY : G.linkStartY;
    return {
      edgeId: p.e.id,
      dep: p.e.dep,
      head: p.e.head,
      case: caseOf(p.e.dep),
      suggested: p.e.status === 'suggested',
      d: uPath(p.x1, y1, p.x2, portY + G.arrowClearance, bottom),
      from: { x: p.x1, y: y1 },
      port: { x: p.x2, y: portY },
      bottom,
      label: labelBox(
        relationLabel(p.e.relation),
        (p.x1 + p.x2) / 2,
        bottom + G.labelGap,
        m,
        p.e.status === 'suggested',
      ),
    };
  });

  const phrases: PhraseGeom[] = a.phrases.flatMap((p) => {
    const box = phraseX.get(p.id);
    if (!box) return [];
    const top = G.bracketTop + phraseOffset;
    const bot = G.bracketBottom + phraseOffset;
    const l = box.x + 1;
    const r = box.x + box.width - 1;
    return [
      {
        id: p.id,
        ...box,
        d: `M ${l} ${top + 2} L ${l} ${bot} L ${r} ${bot} L ${r} ${top + 2}`,
        tag: p.tag,
        case: caseOf(p.id),
        label: labelBox(phraseLabel(p), box.centre, G.phraseLabelY + phraseOffset, m),
        dot: {
          x: box.centre - G.phraseDotSize / 2,
          y: G.phraseDotY + phraseOffset,
          size: G.phraseDotSize,
        },
      },
    ];
  });

  // The card grows downward: only layers with content take up height.
  const anyType = parts.some((p) => p.typeLabel);
  const anyRole = parts.some((p) => p.roleLabel);
  const contentBottom = Math.max(
    G.tileY + G.tileHeight,
    parts.length !== words.length ? G.groupY + G.groupHeight : 0,
    anyType || anyRole || links.length ? G.barY + G.barHeight : 0,
    ...links.map((l) => l.label.y + l.label.height),
    ...phrases.map((p) => p.dot.y + p.dot.size),
  );

  const rows: Layout['rows'] = [{ id: 'words', y: G.rowLabels.words }];
  if (anyType) rows.push({ id: 'type', y: G.rowLabels.type });
  if (anyType || anyRole) rows.push({ id: 'role', y: G.rowLabels.role });
  if (links.length) rows.push({ id: 'links', y: G.rowLabels.links });
  if (phrases.length) rows.push({ id: 'phrases', y: G.rowLabels.phrases + phraseOffset });

  const wordsOnly = !anyType && !anyRole && !links.length && !phrases.length;
  return {
    width,
    contentBottom,
    height: contentBottom + (wordsOnly ? G.bottomPaddingWordsOnly : G.bottomPadding),
    phraseOffset,
    groups,
    parts,
    links,
    phrases,
    rows,
  };
}
