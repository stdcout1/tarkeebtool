import { constructionOf, type GraphView } from '@tarkeeb/core';

/** Where the Grammar map lives; each view has its own address (Back goes to the last view). */
export const GRAMMAR_PATH = '/grammar';

/** `/grammar`, `/grammar/overview`, `/grammar/cx/idafa` (a construction's own id). */
export function viewPath(v: GraphView): string {
  if (v.kind === 'map') return GRAMMAR_PATH;
  if (v.kind === 'overview') return `${GRAMMAR_PATH}/overview`;
  return `${GRAMMAR_PATH}/${v.id}`;
}

/** The view an address under /grammar shows (the router's splat), or null if there is none. */
export function viewFromPath(splat: string | undefined): GraphView | null {
  const s = (splat ?? '').replace(/^\/+|\/+$/g, '');
  if (!s) return { kind: 'map' };
  if (s === 'overview') return { kind: 'overview' };
  return constructionOf(s) ? { kind: 'construction', id: s } : null;
}

/** One string per view, for keys and caches. */
export const viewKey = (v: GraphView) => (v.kind === 'construction' ? v.id : v.kind);
