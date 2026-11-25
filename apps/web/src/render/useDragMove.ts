import type { Bracket, Id, Scene, View } from '@tarkeeb/core';
import {
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent,
  type RefObject,
  useEffect,
  useRef,
  useState,
} from 'react';

/** Pixels the pointer must travel before a press becomes a drag (a shorter one is a click). */
const THRESHOLD = 4;
/** How far above its bracket line a group still takes a drop. */
const ABOVE = 24;

export interface DragState {
  nodeId: Id;
  text: string;
  /** Pointer, in host coordinates. */
  x: number;
  y: number;
  /** The group it would join, and where among its children. */
  target: { groupId: Id; index: number; x: number } | null;
}

/** Can `nodeId` be moved under `groupId`? Not into itself or anything inside it (I2). */
function canDrop(view: View, nodeId: Id, groupId: Id): boolean {
  for (let id: Id | undefined = groupId; id; id = view.parentOf.get(id)?.parent.id)
    if (id === nodeId) return false;
  return true;
}

/** The deepest drawn group whose bracket area holds the point. */
function groupAt(S: Scene, x: number, y: number): Bracket | undefined {
  return S.brackets
    .filter((b) => {
      const bottom = (b.role ?? b.label).y + (b.role ?? b.label).height;
      const left = Math.min(b.x1, b.label.x);
      const right = Math.max(b.x2, b.label.x + b.label.width);
      return x >= left && x <= right && y >= b.y - ABOVE && y <= bottom;
    })
    .sort((a, b) => a.level - b.level || a.x2 - a.x1 - (b.x2 - b.x1))[0];
}

/**
 * Drag a part or a group onto another group to move it there (spec op `reparent`): press on a tile
 * or a group label and move past a few pixels. The drop index comes from where the pointer is
 * among the target's children (reading order runs right to left). A drag swallows the click that
 * would follow it; Escape cancels.
 */
export function useDragMove(
  S: Scene | null,
  view: View,
  host: RefObject<HTMLDivElement | null>,
  onMove: ((nodeId: Id, groupId: Id, index: number) => void) | undefined,
) {
  const [drag, setDrag] = useState<DragState | null>(null);
  const press = useRef<{ id: Id; text: string; x: number; y: number; pointer: number } | null>(
    null,
  );
  const swallow = useRef(false);

  const local = (e: { clientX: number; clientY: number }) => {
    const r = host.current?.getBoundingClientRect();
    return { x: e.clientX - (r?.left ?? 0), y: e.clientY - (r?.top ?? 0) };
  };

  const targetAt = (nodeId: Id, x: number, y: number): DragState['target'] => {
    if (!S) return null;
    const b = groupAt(S, x, y);
    if (!b || b.nodeId === nodeId || !canDrop(view, nodeId, b.nodeId)) return null;
    const g = view.doc.nodes[b.nodeId];
    if (g?.kind !== 'composition') return null;
    // Children without the dragged node; insert before the first one left of the pointer.
    const edges = g.children.filter((e) => e.childId !== nodeId);
    const centre = (id: Id | null) => {
      if (!id) return undefined;
      const t = S.tiles.find((t) => t.nodeId === id);
      if (t) return t.centre;
      const k = S.brackets.find((k) => k.nodeId === id);
      return k ? (k.x1 + k.x2) / 2 : undefined;
    };
    let index = edges.length;
    for (let i = 0; i < edges.length; i++) {
      const c = centre(edges[i]?.childId ?? null);
      if (c !== undefined && c < x) {
        index = i;
        break;
      }
    }
    return { groupId: b.nodeId, index, x: (b.x1 + b.x2) / 2 };
  };

  const cancel = () => {
    press.current = null;
    setDrag(null);
  };

  const onPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!onMove || e.button !== 0) return;
    const el = (e.target as Element).closest<HTMLElement>('[data-part-id],[data-group-label]');
    const id = el?.dataset.partId ?? el?.dataset.groupLabel;
    if (!el || !id) return;
    const p = local(e);
    press.current = { id, text: el.textContent?.trim() ?? '', ...p, pointer: e.pointerId };
  };

  const onPointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const pr = press.current;
    if (!pr || e.pointerId !== pr.pointer) return;
    const p = local(e);
    if (!drag && Math.hypot(p.x - pr.x, p.y - pr.y) < THRESHOLD) return;
    if (!drag) host.current?.setPointerCapture(e.pointerId);
    setDrag({ nodeId: pr.id, text: pr.text, ...p, target: targetAt(pr.id, p.x, p.y) });
  };

  const onPointerUp = (e: ReactPointerEvent<HTMLDivElement>) => {
    const pr = press.current;
    press.current = null;
    if (!pr || !drag) return;
    swallow.current = true;
    // If no click follows (the pointer ended elsewhere), don't eat the next real one.
    window.setTimeout(() => {
      swallow.current = false;
    }, 0);
    host.current?.releasePointerCapture?.(e.pointerId);
    const t = drag.target;
    setDrag(null);
    if (t) onMove?.(pr.id, t.groupId, t.index);
  };

  /** Swallow the click a drag ends with, so it doesn't also select or open a popover. */
  const onClickCapture = (e: ReactMouseEvent) => {
    if (!swallow.current) return;
    swallow.current = false;
    e.stopPropagation();
    e.preventDefault();
  };

  // Escape cancels a drag, before the editor's own Escape handling sees it.
  const dragging = drag !== null;
  useEffect(() => {
    if (!dragging) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      e.stopImmediatePropagation();
      press.current = null;
      setDrag(null);
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [dragging]);

  return {
    drag,
    handlers: {
      onPointerDown,
      onPointerMove,
      onPointerUp,
      onPointerCancel: cancel,
      onClickCapture,
    },
  };
}
