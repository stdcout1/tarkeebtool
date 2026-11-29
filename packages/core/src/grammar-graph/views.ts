/** What each view says about itself (title, explanation, links) and where its file lives. */

import type { Construction } from '../registry/index.ts';
import {
  categoryOf,
  constructionOf,
  facetOf,
  findValue,
  registry,
  roleOf,
  slugOf,
} from '../registry/index.ts';
import { arLabel, type GraphView, KIND_EN, ORIGIN_EN } from './model.ts';

export interface ViewText {
  title: string;
  /** Explanation lines under the title. */
  subtitle: string[];
  legend: 'grammar' | 'overview' | null;
  links: [label: string, to: GraphView][];
}

/** `tarkib-registry v0.4.1`. */
export const registryLabel = () => `${registry.name ?? 'tarkib-registry'} v${registry.version}`;

/** `38 constructions · 112 roles in 8 families · …`. */
export const registryCounts = () =>
  `${registry.constructions.length} constructions · ${registry.roles.length} roles in ${registry.families.length} families · ${registry.categories.length} categories · ${registry.classes.length} word classes`;

function facetLine(cx: Construction): string | undefined {
  const parts = Object.entries(cx.facets ?? {}).map(([fid, v]) => {
    const facet = facetOf(fid);
    const val = findValue(facet?.values, v);
    return `${facet?.en ?? slugOf(fid)}: ${val ? `${val.ar} (${val.en ?? v})` : v}`;
  });
  return parts.length ? `Facets — ${parts.join(' · ')}` : undefined;
}

/** The construction a derived one is built from, with its slot mapping, as one line. */
export function derivedLine(cx: Construction): string | undefined {
  if (!cx.derived_from) return undefined;
  const base = constructionOf(cx.derived_from.cx);
  const map = Object.entries(cx.derived_from.map)
    // Inside an Arabic run the list reads right to left, so the arrow points left.
    .map(([a, b]) => `${arLabel(roleOf(`role/${a}`))} ← ${arLabel(roleOf(`role/${b}`))}`)
    .join('، ');
  return `Derived from ${arLabel(base)} (${cx.derived_from.cx}): ${map}`;
}

/** The lines under a construction's title: id, kind, what it fills, facets, base, content model. */
export function constructionLines(cx: Construction): string[] {
  const fills = cx.category?.startsWith('cat/')
    ? `${categoryOf(cx.category)?.ar} (${slugOf(cx.category)})`
    : (cx.category ?? 'none (root)');
  const lines = [
    `${cx.id} · ${KIND_EN[cx.kind]} · ${ORIGIN_EN[cx.origin]} · fills: ${fills} · order: ${cx.order}`,
  ];
  const fl = facetLine(cx);
  if (fl) lines.push(fl);
  const dl = derivedLine(cx);
  if (dl) lines.push(dl);
  lines.push(`Content model: ${cx.content}`);
  return lines;
}

export function viewText(view: GraphView): ViewText {
  if (view.kind === 'map')
    return {
      title: `Grammar map — ${registryLabel()}`,
      subtitle: [
        registryCounts(),
        'Right to left: constructions, grouped by the slot category they fill → their role slots (content model), grouped by family →',
        'what each role accepts: a category, a construction or a word class → the word-class tree.',
        'Recursion: a role that accepts a category (e.g. جملة) takes any construction in the group of that name on the right.',
        'Hover a node for its ID and definition; click a construction to open its own diagram.',
      ],
      legend: 'grammar',
      links: [['Overview', { kind: 'overview' }]],
    };
  if (view.kind === 'overview')
    return {
      title: `Constructions overview — ${registryLabel()}`,
      subtitle: [
        'Right to left: each construction → the categories its slots take; the label lists the roles that take it.',
        'Recursion: a category on the left is filled by the constructions in the group of the same name on the right.',
        'Word classes fold into their category (حرف, فعل…). Click a construction to open its own diagram.',
      ],
      legend: 'overview',
      links: [['Full grammar map', { kind: 'map' }]],
    };
  const cx = constructionOf(view.id);
  if (!cx) throw new Error(`Unknown construction: ${view.id}`);
  const links: [string, GraphView][] = [
    ['Overview', { kind: 'overview' }],
    ['Full grammar map', { kind: 'map' }],
  ];
  if (cx.derived_from)
    links.push([
      `Base: ${slugOf(cx.derived_from.cx)}`,
      { kind: 'construction', id: cx.derived_from.cx },
    ]);
  return {
    title: `${arLabel(cx)} — ${cx.en ?? ''}`,
    subtitle: constructionLines(cx),
    legend: null,
    links,
  };
}

/** A view's file name in the `npm run graph` output folder, relative to that folder. */
export function viewFile(view: GraphView): string {
  if (view.kind === 'map') return 'grammar.svg';
  if (view.kind === 'overview') return 'overview.svg';
  return `constructions/${slugOf(view.id)}.svg`;
}

/** Resolves a link from one view's drawing to another view. */
export type ViewLink = (to: GraphView, from: GraphView) => string;

/** Links between the files of the `npm run graph` folder (constructions sit in a subfolder). */
export const fileLink: ViewLink = (to, from) => {
  const file = viewFile(to);
  if (from.kind !== 'construction') return file;
  return to.kind === 'construction' ? file.slice('constructions/'.length) : `../${file}`;
};
