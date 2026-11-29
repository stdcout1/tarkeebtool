import '@xyflow/react/dist/base.css';
import {
  type GNode,
  GRAPH_DASH,
  type GraphLayout,
  type GraphView,
  graphEdgePath,
} from '@tarkeeb/core';
import {
  type EdgeTypes,
  getViewportForBounds,
  MiniMap,
  type NodeTypes,
  Panel,
  ReactFlow,
  ReactFlowProvider,
  useReactFlow,
  type Viewport,
  ViewportPortal,
} from '@xyflow/react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Button } from '../ui/Button.tsx';
import { Icon } from '../ui/Icon.tsx';
import { cubicBezier, DUR, EASE, useReducedMotion } from '../ui/motion.ts';
import { useFullscreen } from '../ui/useFullscreen.ts';
import {
  appearFrame,
  type Change,
  edgesFrame,
  type Flow,
  type Frame,
  type GraphFlowNode,
  holdPoint,
  MARKERS,
  moveFrame,
  neighbourhoods,
  resized,
  restFrame,
  type Size,
  shifted,
  startFrame,
  toFlow,
} from './flow.ts';
import styles from './Graph.module.css';
import { type GraphUi, GraphUiContext } from './GraphUi.tsx';
import { GEOMETRY } from './geometry.ts';
import { ElkEdge, GraphGroup, GraphNode } from './nodes.tsx';

const nodeTypes: NodeTypes = { gnode: GraphNode, ggroup: GraphGroup } as NodeTypes;
const edgeTypes: EdgeTypes = { elk: ElkEdge } as EdgeTypes;

const ease = cubicBezier(EASE.standard);
const glide = { duration: DUR.moderate, ease, interpolate: 'linear' as const };
/** Fitting a view never zooms in past this (a small construction stays at a readable size). */
const FIT_MAX_ZOOM = 1.25;
const MIN_ZOOM = 0.05;
const FIT_PADDING = 0.06;
/** A view opens at least this close (its text readable), when all of it would be smaller. */
const READ_ZOOM = 0.6;

/** What the canvas shows: a view's layout, and how it came to change. */
export interface GraphTarget {
  /** One per view and open state; a new key is a new layout to go to. */
  key: string;
  view: GraphView;
  layout: GraphLayout;
  /** The node the change is about (clicked, opened or closed). */
  anchor?: string;
  /** New nodes grow out of the anchor (drill in, open); leaving ones shrink into it (close). */
  grow?: boolean;
  shrink?: boolean;
  /** Keep the anchor where it is on screen (opening or closing in place). */
  hold?: boolean;
  /** Where the camera goes (a viewport kept from an earlier visit); otherwise it fits the view. */
  viewport?: Viewport;
}

export interface GraphCanvasProps {
  target: GraphTarget | null;
  onActivate(g: GNode): void;
  onCloseFamily(id: string): void;
  onIntent(g: GNode): void;
  /** The camera came to rest (kept per view, so coming back finds it where it was). */
  onViewport(view: GraphView, vp: Viewport): void;
  /** Shown over the canvas while the first layout is on its way. */
  status?: string;
}

export function GraphCanvas(props: GraphCanvasProps) {
  return (
    <ReactFlowProvider>
      <Canvas {...props} />
    </ReactFlowProvider>
  );
}

const afterPaint = (fn: () => void) => {
  let id = requestAnimationFrame(() => {
    id = requestAnimationFrame(fn);
  });
  return () => cancelAnimationFrame(id);
};

function Canvas({
  target,
  onActivate,
  onCloseFamily,
  onIntent,
  onViewport,
  status,
}: GraphCanvasProps) {
  const rf = useReactFlow();
  const reduced = useReducedMotion();
  const box = useRef<HTMLDivElement>(null);
  const [frame, setFrame] = useState<Frame | null>(null);
  const [flow, setFlow] = useState<Flow | null>(null);
  const [hovered, setHovered] = useState<string | null>(null);
  const shown = useRef<{ target: GraphTarget; flow: Flow } | null>(null);
  const cancel = useRef<(() => void)[]>([]);
  const full = useFullscreen(box);

  /** The viewport that shows a whole flow in the canvas. */
  const whole = useCallback((f: Flow): Viewport => {
    const el = box.current;
    return getViewportForBounds(
      { x: f.x, y: f.y, width: f.w, height: f.h },
      el?.clientWidth ?? 800,
      el?.clientHeight ?? 600,
      MIN_ZOOM,
      FIT_MAX_ZOOM,
      FIT_PADDING,
    );
  }, []);

  /**
   * Where a view opens: all of it when that is readable; else as wide as fits (never below
   * READ_ZOOM) from the top, centred on `focus` (a construction's own node) when given, or from its
   * right edge when still too wide. The map is a long column: scrolling then reads down it.
   */
  const fitted = useCallback(
    (f: Flow, focus?: string): Viewport => {
      const all = whole(f);
      if (all.zoom >= READ_ZOOM) return all;
      const w = box.current?.clientWidth ?? 800;
      const h = box.current?.clientHeight ?? 600;
      const zoom = Math.max(READ_ZOOM, Math.min(FIT_MAX_ZOOM, (w * (1 - 2 * FIT_PADDING)) / f.w));
      const y = h * FIT_PADDING - f.y * zoom;
      const at = focus ? holdPoint(f, focus) : undefined;
      if (at) return { zoom, x: w / 2 - at.x * zoom, y };
      // Wider than the canvas: start where reading starts, at the right (the flow runs leftward).
      const x =
        f.w * zoom > w
          ? w * (1 - FIT_PADDING) - (f.x + f.w) * zoom
          : (w - f.w * zoom) / 2 - f.x * zoom;
      return { zoom, x, y };
    },
    [whole],
  );

  useEffect(() => {
    if (!target) return;
    for (const c of cancel.current) c();
    cancel.current = [];
    const prev = shown.current;
    let next = toFlow(target.layout);
    // Opening or closing in place: the new layout moves so the clicked node stays exactly where it
    // was, and the camera need not move in step with the glide.
    const a =
      target.hold && target.anchor && prev ? holdPoint(prev.flow, target.anchor) : undefined;
    const b = a && target.anchor ? holdPoint(next, target.anchor) : undefined;
    if (a && b) next = shifted(next, a.x - b.x, a.y - b.y);
    shown.current = { target, flow: next };
    setFlow(next);
    setHovered(null);
    const camera = (animate: boolean) => {
      const opts = animate && !reduced ? glide : undefined;
      if (a) {
        // Held: the camera stays, unless the node is off screen (reached some other way).
        const vp = rf.getViewport();
        const el = box.current;
        const sx = a.x * vp.zoom + vp.x;
        const sy = a.y * vp.zoom + vp.y;
        if (el && (sx < 0 || sy < 0 || sx > el.clientWidth || sy > el.clientHeight))
          void rf.setViewport(
            {
              x: el.clientWidth / 2 - a.x * vp.zoom,
              y: el.clientHeight / 4 - a.y * vp.zoom,
              zoom: vp.zoom,
            },
            opts,
          );
        return;
      }
      const focus = target.view.kind === 'construction' ? target.view.id : undefined;
      void rf.setViewport(target.viewport ?? fitted(next, focus), opts);
    };

    if (!prev) {
      // First paint: nothing animates on load.
      setFrame(restFrame(next));
      cancel.current.push(afterPaint(() => camera(false)));
      return;
    }
    if (reduced) {
      // Straight to the new layout; only what appears fades in.
      setFrame(appearFrame(prev.flow, next));
      cancel.current.push(afterPaint(() => camera(false)));
      const t = window.setTimeout(() => setFrame(restFrame(next)), DUR.fast);
      cancel.current.push(() => window.clearTimeout(t));
      return;
    }
    const change: Change = {
      prev: prev.flow,
      next,
      anchor: target.anchor,
      grow: target.grow,
      shrink: target.shrink,
    };
    setFrame(startFrame(change));
    cancel.current.push(
      afterPaint(() => {
        setFrame(moveFrame(change));
        camera(true);
        const t1 = window.setTimeout(() => setFrame(edgesFrame(next)), DUR.moderate);
        const t2 = window.setTimeout(() => setFrame(restFrame(next)), DUR.moderate + DUR.normal);
        cancel.current.push(
          () => window.clearTimeout(t1),
          () => window.clearTimeout(t2),
        );
      }),
    );
  }, [target, reduced, rf, fitted]);

  useEffect(
    () => () => {
      for (const c of cancel.current) c();
    },
    [],
  );

  // The canvas changing size (full screen on or off, the window resized) keeps the camera's place.
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    let last: Size | null = null;
    const ro = new ResizeObserver(() => {
      const now = { w: el.clientWidth, h: el.clientHeight };
      const was = last;
      last = now;
      const s = shown.current;
      if (!s || !was?.w || !was.h || !now.w || !now.h) return;
      if (was.w === now.w && was.h === now.h) return;
      void rf.setViewport(resized(rf.getViewport(), was, now, s.flow, FIT_PADDING));
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [rf]);

  const near = useMemo(() => (flow ? neighbourhoods(flow.edges) : new Map()), [flow]);
  const busy = frame !== null && frame.phase !== 'idle';

  const reveal = useCallback(
    (id: string) => {
      const n = rf.getInternalNode(id);
      const el = box.current;
      if (!n || !el) return;
      const vp = rf.getViewport();
      const w = n.measured.width ?? 0;
      const h = n.measured.height ?? 0;
      const x = n.internals.positionAbsolute.x * vp.zoom + vp.x;
      const y = n.internals.positionAbsolute.y * vp.zoom + vp.y;
      const inside =
        x >= 0 && y >= 0 && x + w * vp.zoom <= el.clientWidth && y + h * vp.zoom <= el.clientHeight;
      if (!inside)
        void rf.setCenter(
          n.internals.positionAbsolute.x + w / 2,
          n.internals.positionAbsolute.y + h / 2,
          { zoom: vp.zoom, ...(reduced ? {} : glide) },
        );
    },
    [rf, reduced],
  );

  const ui = useMemo<GraphUi | null>(() => {
    if (!target) return null;
    const on = busy ? null : hovered;
    return {
      view: target.view,
      hovered: on,
      lit: on ? (near.get(on) ?? { nodes: new Set([on]), edges: new Set() }) : null,
      hover: (id) => setHovered(id),
      // A click during a change starts the next one from where this one was going.
      activate: onActivate,
      closeFamily: onCloseFamily,
      intent: onIntent,
      reveal,
    };
  }, [target, hovered, busy, near, onActivate, onCloseFamily, onIntent, reveal]);

  return (
    <div
      ref={box}
      className={styles.canvas}
      style={GEOMETRY}
      data-graph-phase={frame?.phase ?? 'idle'}
      data-full={full.mode === 'window' ? 'window' : undefined}
    >
      <svg className={styles.defs} aria-hidden="true">
        <defs>
          {MARKERS.map(([id, colour]) => (
            <marker
              key={id}
              id={id}
              viewBox="0 0 10 10"
              refX="9"
              refY="5"
              markerWidth="7"
              markerHeight="7"
              orient="auto-start-reverse"
            >
              <path d="M0,1 L9,5 L0,9 z" style={{ fill: colour }} />
            </marker>
          ))}
        </defs>
      </svg>
      {ui && frame && (
        <GraphUiContext.Provider value={ui}>
          <ReactFlow<GraphFlowNode>
            nodes={frame.nodes}
            edges={frame.edges}
            nodeTypes={nodeTypes}
            edgeTypes={edgeTypes}
            nodesDraggable={false}
            nodesConnectable={false}
            nodesFocusable={false}
            edgesFocusable={false}
            elementsSelectable={false}
            panOnScroll
            zoomOnScroll={false}
            zoomOnDoubleClick={false}
            minZoom={MIN_ZOOM}
            maxZoom={2}
            zIndexMode="manual"
            onMoveEnd={(_, vp) => {
              const s = shown.current;
              // Kept in the layout's own coordinates (a held node may have shifted it), so it
              // still fits when the view is laid out afresh.
              if (s)
                onViewport(s.target.view, {
                  x: vp.x + s.flow.x * vp.zoom,
                  y: vp.y + s.flow.y * vp.zoom,
                  zoom: vp.zoom,
                });
            }}
            ariaLabelConfig={{ 'minimap.ariaLabel': 'Overview of the whole graph' }}
          >
            <Panel position="top-right">
              <div className={styles.controls}>
                <Button
                  variant="ghost"
                  iconOnly
                  aria-label="Zoom in"
                  icon={<Icon name="zoomIn" />}
                  onClick={() => void rf.zoomIn(reduced ? undefined : glide)}
                />
                <Button
                  variant="ghost"
                  iconOnly
                  aria-label="Zoom out"
                  icon={<Icon name="zoomOut" />}
                  onClick={() => void rf.zoomOut(reduced ? undefined : glide)}
                />
                <Button
                  variant="ghost"
                  iconOnly
                  aria-label="Fit the whole graph"
                  icon={<Icon name="fit" />}
                  onClick={() => {
                    if (flow) void rf.setViewport(whole(flow), reduced ? undefined : glide);
                  }}
                />
                <span className={styles.controlsRule} aria-hidden="true" />
                <Button
                  variant="ghost"
                  iconOnly
                  aria-label={full.on ? 'Leave full screen' : 'Full screen'}
                  icon={<Icon name={full.on ? 'leaveFullScreen' : 'fullScreen'} />}
                  onClick={full.toggle}
                />
              </div>
            </Panel>
            {frame.ghost && (
              <ViewportPortal>
                <svg className={`${styles.ghost} m-graph-ghost`} aria-hidden="true">
                  {frame.ghost.map((e) =>
                    e.data ? (
                      <path
                        key={e.id}
                        d={graphEdgePath(e.data.points)}
                        className={styles.edge}
                        style={{
                          stroke: e.data.colour,
                          strokeDasharray: GRAPH_DASH[e.data.line] || undefined,
                        }}
                        markerEnd={`url(#${e.data.marker})`}
                      />
                    ) : null,
                  )}
                </svg>
              </ViewportPortal>
            )}
            <MiniMap
              className={styles.minimap}
              pannable
              zoomable
              position="bottom-left"
              nodeColor={(n) => miniColour(n as GraphFlowNode)}
              nodeStrokeWidth={0}
            />
          </ReactFlow>
        </GraphUiContext.Provider>
      )}
      {status && (
        <p className={styles.status} role="status">
          {status}
        </p>
      )}
    </div>
  );
}

/** A node's colour on the mini map: its case for roles and families, gold for the rest. */
function miniColour(n: GraphFlowNode): string {
  if (n.type === 'ggroup') return 'transparent';
  const g = n.data.g;
  if (g.kind === 'role' || g.kind === 'family') return `var(--case-${g.colour}-edge)`;
  if (g.kind === 'cx') return 'var(--gold-600)';
  return 'var(--gold-300)';
}
