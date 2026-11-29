import type { GNode, GraphView } from '@tarkeeb/core';
import { createContext, useContext } from 'react';

/** What the canvas's nodes and edges need from it, without passing it through React Flow data. */
export interface GraphUi {
  view: GraphView;
  /** The node under the pointer or keyboard focus, whose details card shows. */
  hovered: string | null;
  /** Its neighbourhood, which stays lit while the rest dims; null when nothing is hovered. */
  lit: { nodes: ReadonlySet<string>; edges: ReadonlySet<string> } | null;
  hover(id: string | null): void;
  /** A click (or Enter) on a node: open its construction, or open or close it in place. */
  activate(g: GNode): void;
  closeFamily(id: string): void;
  /** The pointer or focus is on a node: lay out what clicking it would show, ahead of time. */
  intent(g: GNode): void;
  /** Keeps a focused node in view (keyboard). */
  reveal(id: string): void;
}

export const GraphUiContext = createContext<GraphUi | null>(null);

export function useGraphUi(): GraphUi {
  const ui = useContext(GraphUiContext);
  if (!ui) throw new Error('useGraphUi outside GraphUiContext');
  return ui;
}

const sameView = (a: GraphView, b: GraphView) =>
  a.kind === b.kind && (a.kind !== 'construction' || (b.kind === 'construction' && a.id === b.id));

/** What a click on the node does, in words (its details card and accessible name). */
export function actionOf(g: GNode, view: GraphView): string | undefined {
  if (g.toggle?.kind === 'family') return g.toggle.open ? 'hide its roles' : 'show its roles';
  if (g.toggle?.kind === 'class')
    return g.toggle.open ? 'hide its subclasses' : 'show its subclasses';
  if (g.to && !sameView(g.to, view)) return 'open its diagram';
  return undefined;
}
