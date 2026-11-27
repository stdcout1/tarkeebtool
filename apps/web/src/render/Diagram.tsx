import {
  type AnalysisDoc,
  type Bracket,
  caseOfPosition,
  G,
  type Id,
  scene as layoutScene,
  type Scene,
  termLabel,
  type View,
} from '@tarkeeb/core';
import {
  type ReactNode,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { arcKey, buildNav, holeKey, type NavGraph } from '../editor/nav.ts';
import { Chip } from '../ui/Chip.tsx';
import { Icon } from '../ui/Icon.tsx';
import { DUR, useReducedMotion } from '../ui/motion.ts';
import { Tile, type TileProps } from '../ui/Tile.tsx';
import { Appear, AppearProvider, useAppear } from './appear.tsx';
import { caseStyle } from './caseStyle.ts';
import styles from './Diagram.module.css';
import { useMeasure } from './measure.ts';
import { type DragState, useDragMove } from './useDragMove.ts';

const ROW_NAMES: Record<Scene['rows'][number]['id'], string> = {
  words: 'Words',
  type: 'Class',
  role: 'Role',
  groups: 'Groups',
};

export interface DiagramProps {
  doc: AnalysisDoc;
  view: View;
  /** Relation types to draw (spec §15.3: off unless asked for or just drawn). */
  relations: 'all' | ReadonlySet<string>;
  /** Groups drawn folded into one tile (gap G8). */
  collapsed?: ReadonlySet<Id>;
  /** Collapse or expand a group. */
  onCollapse?: (id: Id) => void;
  /** The learner's notes and highlights (not grammar). */
  notes?: Readonly<Record<Id, { text: string; highlight: boolean }>>;
  /** Drag a part or group onto a group to move it there (Select tool); absent: no dragging. */
  onMove?: (nodeId: Id, groupId: Id, index: number) => void;
  /** The cursor: a node id, `hole:<edge>` or `rel:<relation>`. It is the diagram's one Tab stop
   * (roving tabindex); the node it is on carries the selection ring. */
  selected?: Id | null;
  /** Nodes in the selection (visual mode, Shift/Ctrl-clicks, the Group tool). */
  picked?: readonly Id[];
  /** First click of the Relate tool. */
  pending?: Id | null;
  /** Leaf ids that are in a vocab bank (the small ink dot). */
  inBank?: ReadonlySet<Id>;
  /** A click on a cursor node (part, group label, hole, relation label). `add`: Shift, Ctrl or ⌘
   * was held (the node joins the selection). */
  onNode?: (key: string, mods: { add: boolean }) => void;
  /** A node took focus (Tab, click): the cursor follows. */
  onNavFocus?: (key: string) => void;
  /** The cursor's node graph, after every layout (nav.ts). */
  onNav?: (g: NavGraph) => void;
  /** Jump hints on screen (`f`): node key → letters, and the letters typed so far. */
  hints?: ReadonlyMap<string, string> | null;
  hintTyped?: string;
  onRoleChip?: (id: Id) => void;
  /** A group's role label. */
  onGroupRole?: (id: Id) => void;
  /** The hole being filled (highlighted). */
  filling?: Id | null;
  /** The alternatives marker on a node reached through a choice. */
  onChoice?: (choiceId: Id) => void;
  onBackground?: () => void;
  /** The part whose label popover is open (for aria-expanded). */
  openPart?: Id | null;
  /** The group whose popover is open (for aria-expanded). */
  openGroup?: Id | null;
  /** Popovers, positioned in host coordinates. Call `reportBottom` so the host grows to fit. */
  overlay?: (s: Scene, reportBottom: (px: number) => void) => ReactNode;
}

/**
 * Brackets and arcs are hidden while the words move to new places (split, insert, erase and their
 * undo), then fade in at their final positions, so they are never seen stretched (§5e F).
 */
function useRelayout(s: Scene | null): boolean {
  const reduced = useReducedMotion();
  const key = s ? s.tiles.map((p) => `${p.nodeId}:${p.x}`).join('|') : '';
  const last = useRef(key);
  const [moving, setMoving] = useState(false);
  useEffect(() => {
    if (!key) return;
    if (!last.current) {
      last.current = key;
      return;
    }
    if (key === last.current) return;
    last.current = key;
    if (reduced) return;
    setMoving(true);
    const t = window.setTimeout(() => setMoving(false), DUR.moderate);
    return () => window.clearTimeout(t);
  }, [key, reduced]);
  return moving;
}

/** The tarkīb diagram (spec §15): words, then bracketed groups bottom-up, relation arcs above. */
export function Diagram(props: DiagramProps) {
  const measure = useMeasure();
  // Nothing animates until the first real layout has been shown.
  return (
    <AppearProvider ready={measure !== null}>
      <DiagramBody {...props} measure={measure} />
    </AppearProvider>
  );
}

function DiagramBody({
  doc,
  view,
  relations,
  collapsed,
  onCollapse,
  onMove,
  notes,
  selected = null,
  picked = [],
  pending = null,
  inBank,
  onNode,
  onNavFocus,
  onNav,
  hints = null,
  hintTyped = '',
  onRoleChip,
  onGroupRole,
  filling = null,
  onChoice,
  onBackground,
  openPart = null,
  openGroup = null,
  overlay,
  measure,
}: DiagramProps & { measure: ReturnType<typeof useMeasure> }) {
  const S = useMemo(
    () => (measure ? layoutScene(doc, measure, view, { relations, collapsed }) : null),
    [doc, measure, view, relations, collapsed],
  );
  const nav = useMemo(() => (S ? buildNav(S, view) : null), [S, view]);
  useEffect(() => {
    if (nav) onNav?.(nav);
  }, [nav, onNav]);
  const [overlayBottom, setOverlayBottom] = useState(0);
  const reportBottom = useCallback((px: number) => setOverlayBottom(px), []);
  const moving = useRelayout(S);
  // A sentence wider than the card opens at its first word, on the right (RTL reading order);
  // a few pixels over (the host is 960 wide, the card slightly less) is not worth a scroll.
  const scroller = useRef<HTMLDivElement>(null);
  const hostRef = useRef<HTMLDivElement>(null);
  const { drag, handlers } = useDragMove(S, view, hostRef, onMove);
  const width = S?.width ?? 0;
  useLayoutEffect(() => {
    const el = scroller.current;
    if (el && width && el.scrollWidth > el.clientWidth + 16) el.scrollLeft = el.scrollWidth;
  }, [width]);

  if (!S) return <div className={styles.scroller} aria-busy="true" />;

  const height = Math.max(S.height, overlayBottom ? overlayBottom + G.bottomPadding : 0);
  // Columns end at the tile until class/role rows exist, then at the case bar (the label
  // popover anchors to the column, so it rides down as layers are added).
  const columnHeight = S.rows.some((r) => r.id === 'type' || r.id === 'role')
    ? G.barY + G.barHeight
    : G.tileY + G.tileHeight;
  const isPicked = (id: Id) => picked.includes(id);
  // Roving tabindex: the cursor's node is the diagram's one Tab stop (the first part without one).
  const tabStop = selected && nav?.byKey.has(selected) ? selected : (nav?.order[0] ?? null);
  const navProps = (key: string) => ({
    'data-nav': key,
    tabIndex: key === tabStop ? 0 : -1,
    onFocus: () => onNavFocus?.(key),
  });
  const mods = (e: { shiftKey: boolean; ctrlKey: boolean; metaKey: boolean }) => ({
    add: e.shiftKey || e.ctrlKey || e.metaKey,
  });

  return (
    <div
      ref={scroller}
      className={styles.scroller}
      data-diagram-scroller=""
      // The host always grows to fit (popovers included), so the scroller never needs a vertical
      // offset; one left by focus during a height transition would hide the words.
      onScroll={(e) => {
        if (e.currentTarget.scrollTop) e.currentTarget.scrollTop = 0;
      }}
    >
      {/* biome-ignore lint/a11y/useSemanticElements: a drawing surface whose nodes are one Tab stop, not a form group. */}
      <div
        ref={hostRef}
        className={`${styles.host} m-grow`}
        data-testid="diagram-host"
        role="group"
        aria-label="Diagram. Arrow keys or h j k l move; Enter labels; ? lists the keys."
        data-dragging={drag ? '' : undefined}
        style={{ width: S.width, height }}
        {...handlers}
        onPointerDown={(e) => {
          if (e.target === e.currentTarget) onBackground?.();
          handlers.onPointerDown(e);
        }}
      >
        {S.tints.map((g) => (
          <Appear
            key={`w${g.wordIndex}`}
            as="div"
            cls="m-fade"
            aria-hidden="true"
            className={`${styles.group} m-move`}
            style={{
              transform: `translateX(${g.x}px)`,
              top: g.y,
              width: g.width,
              height: g.height,
            }}
          />
        ))}

        {S.rows.map((r) => (
          <Appear
            key={r.id}
            as="div"
            cls="m-rise"
            aria-hidden="true"
            className={styles.rowLabel}
            style={{ top: r.y }}
          >
            {ROW_NAMES[r.id]}
          </Appear>
        ))}

        <div
          key={moving ? 'moving' : 'still'}
          className={`${styles.links} ${moving ? styles.linksMoving : 'm-fade'}`}
        >
          <svg
            className={styles.svg}
            width={S.width}
            height={height}
            viewBox={`0 0 ${S.width} ${height}`}
            aria-hidden="true"
          >
            {S.brackets.map((b) => (
              <Appear
                key={b.nodeId}
                as="g"
                cls="m-fade"
                style={{ stroke: caseStyle(caseOfPosition(b.position)).stroke }}
              >
                {b.pieces.map((p) => (
                  <line
                    key={`${p.x1}-${p.x2}`}
                    x1={p.x1}
                    x2={p.x2}
                    y1={b.y}
                    y2={b.y}
                    className={p.dashed ? styles.gap : undefined}
                  />
                ))}
                {b.drops.map((d) => (
                  <line key={d.nodeId} x1={d.x} x2={d.x} y1={d.y1 + 4} y2={d.y2} />
                ))}
              </Appear>
            ))}
            {S.arcs.map((a) => (
              <Appear key={a.relationId} as="path" cls="m-fade" d={a.d} className={styles.arc} />
            ))}
          </svg>

          {S.brackets.map((b) => (
            <BracketLabels
              key={b.nodeId}
              b={b}
              selected={selected === b.nodeId}
              cursor={selected}
              picked={isPicked(b.nodeId)}
              pending={pending === b.nodeId}
              open={openGroup === b.nodeId}
              onNode={onNode ? (key, e) => onNode(key, mods(e)) : undefined}
              navProps={navProps}
              onGroupRole={onGroupRole}
              onChoice={onChoice}
              onCollapse={onCollapse}
              note={notes?.[b.nodeId]}
              filling={filling}
            />
          ))}

          {S.arcs.map((a) => {
            const style = { left: a.label.x, top: a.label.y, width: a.label.width };
            const key = arcKey(a.relationId);
            return onNode ? (
              <Appear
                key={a.relationId}
                as="button"
                cls="m-fade"
                type="button"
                lang="ar"
                className={`${styles.arcLabel} m-state m-press`}
                style={style}
                data-relation={a.relationId}
                data-cursor={selected === key ? '' : undefined}
                aria-label={`Relation ${a.label.text}`}
                {...navProps(key)}
                onClick={(e: React.MouseEvent) => onNode(key, mods(e))}
              >
                {a.label.text}
              </Appear>
            ) : (
              <Appear
                key={a.relationId}
                as="div"
                cls="m-fade"
                lang="ar"
                className={styles.arcLabel}
                style={style}
                data-relation={a.relationId}
              >
                {a.label.text}
              </Appear>
            );
          })}
        </div>

        {S.tiles.map((p) => {
          const c = caseOfPosition(p.position);
          const cs = caseStyle(c);
          const barWidth = p.width - 2 * G.barInset;
          const roleChip = p.roleLabel ? (
            <Chip kind="role" case={c}>
              {p.roleLabel}
            </Chip>
          ) : p.rolePlaceholder ? (
            <Chip kind="rolePlaceholder">{'الدور؟'}</Chip>
          ) : null;
          // A changed role re-keys the chip, so it lands again (§5d row 9).
          const chipKey = p.roleLabel || 'placeholder';
          // A collapsed group is one tile that acts as its group (label popover, role, tools).
          const folded = p.kind === 'group';
          const onTile = onNode;
          const onChip = folded ? onGroupRole : onRoleChip;
          return (
            <Appear
              key={p.nodeId}
              as="div"
              cls="m-fade"
              data-part-column={p.nodeId}
              className={`${styles.part} m-move`}
              style={{
                transform: `translate(${p.x}px, ${S.top}px)`,
                width: p.width,
                height: columnHeight,
              }}
            >
              <NewTile
                className={`${styles.tile} m-tile m-press`}
                style={{ top: G.tileY, width: p.width }}
                edge={p.roleLabel ? cs.edge : undefined}
                textColour={cs.text}
                labelled={!!p.classLabel && !!p.roleLabel}
                typed={!!p.classLabel}
                selected={selected === p.nodeId || isPicked(p.nodeId)}
                pending={pending === p.nodeId}
                hiddenWord={p.kind === 'implicit'}
                inBank={inBank?.has(p.nodeId)}
                highlight={notes?.[p.nodeId]?.highlight}
                noted={!!notes?.[p.nodeId]?.text}
                title={
                  [p.restored && `Restored: ${p.restored}`, notes?.[p.nodeId]?.text]
                    .filter(Boolean)
                    .join('\n') || undefined
                }
                aria-label={[
                  folded ? `Collapsed group ${p.text}` : p.text,
                  p.restored && `restored ${p.restored}`,
                  p.classLabel,
                  p.roleLabel,
                  notes?.[p.nodeId]?.text && 'has a note',
                ]
                  .filter(Boolean)
                  .join(', ')}
                {...(folded
                  ? { 'data-group-label': p.nodeId, 'data-collapsed': '' }
                  : { 'data-part-id': p.nodeId })}
                aria-haspopup={onTile ? 'dialog' : undefined}
                aria-expanded={onTile ? (folded ? openGroup : openPart) === p.nodeId : undefined}
                {...navProps(p.nodeId)}
                onClick={onTile ? (e) => onTile(p.nodeId, mods(e)) : undefined}
              >
                {p.text}
              </NewTile>
              {folded && onCollapse && (
                <button
                  type="button"
                  tabIndex={-1}
                  className={`${styles.fold} ${styles.unfold} m-state m-press`}
                  style={{ top: G.tileY - 10 }}
                  aria-label={`Expand group ${p.classLabel}`}
                  title="Expand the group (-)"
                  onClick={() => onCollapse(p.nodeId)}
                >
                  <Icon name="expand" size={12} strokeWidth={2.25} />
                </button>
              )}
              {p.choiceId && <AltMarker choiceId={p.choiceId} top={0} onChoice={onChoice} />}
              {p.classLabel && (
                <Appear as="span" cls="m-rise" className={styles.slot} style={{ top: G.typeY }}>
                  <Chip kind="type">{p.classLabel}</Chip>
                </Appear>
              )}
              {roleChip &&
                (onChip ? (
                  <Appear
                    key={chipKey}
                    as="button"
                    cls={p.roleLabel ? 'm-land' : 'm-rise'}
                    type="button"
                    tabIndex={-1}
                    className={`${styles.chipButton} m-press`}
                    style={{ top: G.roleY }}
                    aria-label={`Role for ${p.text}: ${p.roleLabel || 'not set'}`}
                    onClick={() => onChip(p.nodeId)}
                  >
                    {roleChip}
                  </Appear>
                ) : (
                  <Appear
                    key={chipKey}
                    as="span"
                    cls={p.roleLabel ? 'm-land' : 'm-rise'}
                    className={styles.chipSlot}
                    style={{ top: G.roleY }}
                  >
                    {roleChip}
                  </Appear>
                ))}
              {(p.roleLabel || p.classLabel) && (
                <Appear
                  as="span"
                  cls="m-rise"
                  aria-hidden="true"
                  className={styles.bar}
                  style={{
                    top: G.barY,
                    width: barWidth,
                    background: p.roleLabel ? cs.stroke : 'var(--border-subtle)',
                  }}
                />
              )}
            </Appear>
          );
        })}

        {drag && <DragLayer S={S} drag={drag} />}

        {hints && nav && <HintLayer nav={nav} hints={hints} typed={hintTyped} />}

        {overlay?.(S, reportBottom)}

        <ul className="visually-hidden">
          {S.brackets.map((b) => (
            <li key={b.nodeId} lang="ar">
              {`${b.label.text}${b.role ? `: ${b.role.text}` : ''}`}
            </li>
          ))}
          {S.arcs.map((a) => (
            <li key={a.relationId} lang="ar">
              {termLabel(a.type)}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

function AltMarker({
  choiceId,
  top,
  onChoice,
}: {
  choiceId: Id;
  top: number;
  onChoice: ((id: Id) => void) | undefined;
}) {
  return (
    <button
      type="button"
      tabIndex={-1}
      className={`${styles.alt} m-press`}
      style={{ top }}
      title="Has alternative analyses"
      aria-label="Alternative analyses"
      data-choice={choiceId}
      onClick={() => onChoice?.(choiceId)}
    >
      <Icon name="alternatives" size={14} strokeWidth={2} />
    </button>
  );
}

/** While dragging: the target group's bracket glows, a caret marks where the node will go, and a
 * ghost chip follows the pointer. */
function DragLayer({ S, drag }: { S: Scene; drag: DragState }) {
  const target = drag.target ? S.brackets.find((b) => b.nodeId === drag.target?.groupId) : null;
  return (
    <>
      {target && (
        <div
          aria-hidden="true"
          className={styles.dropZone}
          style={{
            left: Math.min(target.x1, target.label.x) - 8,
            top: target.y - 24,
            width:
              Math.max(target.x2, target.label.x + target.label.width) -
              Math.min(target.x1, target.label.x) +
              16,
            height: (target.role ?? target.label).y + G.labelHeight - target.y + 32,
          }}
        />
      )}
      <div
        aria-hidden="true"
        lang="ar"
        className={styles.ghost}
        style={{ left: drag.x + 12, top: drag.y + 12 }}
      >
        {drag.text}
      </div>
      <div role="status" className="visually-hidden">
        {target ? `Drop to move into ${target.label.text}` : 'Not over a group'}
      </div>
    </>
  );
}

type ClickMods = { shiftKey: boolean; ctrlKey: boolean; metaKey: boolean };

function BracketLabels({
  b,
  selected,
  cursor,
  picked,
  pending,
  open,
  onNode,
  navProps,
  onGroupRole,
  onChoice,
  onCollapse,
  note,
  filling,
}: {
  b: Bracket;
  selected: boolean;
  cursor: string | null;
  picked: boolean;
  pending: boolean;
  open: boolean;
  onNode: ((key: string, e: ClickMods) => void) | undefined;
  navProps: (key: string) => object;
  onGroupRole: ((id: Id) => void) | undefined;
  onChoice: ((id: Id) => void) | undefined;
  onCollapse: ((id: Id) => void) | undefined;
  note: { text: string; highlight: boolean } | undefined;
  filling: Id | null;
}) {
  const c = caseOfPosition(b.position);
  const box = { left: b.label.x, top: b.label.y, width: b.label.width };
  const cls = [
    styles.groupLabel,
    b.untyped && styles.groupUntyped,
    (selected || picked) && styles.groupSelected,
    pending && styles.pendingLabel,
    note?.highlight && styles.groupHighlight,
    note?.text && styles.groupNoted,
  ]
    .filter(Boolean)
    .join(' ');
  return (
    <>
      {onNode ? (
        <button
          type="button"
          lang="ar"
          dir="rtl"
          {...navProps(b.nodeId)}
          data-group-label={b.nodeId}
          aria-haspopup="dialog"
          aria-expanded={open}
          aria-pressed={selected || picked}
          aria-label={`Group ${b.label.text}${b.role ? `, ${b.role.text}` : ''}${b.discontinuous ? ', split' : ''}${note?.text ? ', has a note' : ''}`}
          className={`${cls} m-state m-press`}
          style={box}
          title={note?.text || undefined}
          onClick={(e) => onNode(b.nodeId, e)}
        >
          {b.label.text}
        </button>
      ) : (
        <div lang="ar" dir="rtl" data-group-label={b.nodeId} className={cls} style={box}>
          {b.label.text}
        </div>
      )}
      {onCollapse && (
        <button
          type="button"
          tabIndex={-1}
          className={`${styles.fold} m-state m-press`}
          style={{ left: b.label.x + b.label.width + 4, top: b.label.y + 2 }}
          aria-label={`Collapse group ${b.label.text}`}
          title="Collapse the group into one tile (-)"
          onClick={() => onCollapse(b.nodeId)}
        >
          <Icon name="collapse" size={12} strokeWidth={2.25} />
        </button>
      )}
      {b.holes.map((h) => (
        <button
          key={h.edgeId}
          type="button"
          lang="ar"
          data-hole={h.edgeId}
          {...navProps(holeKey(h.edgeId))}
          data-cursor={cursor === holeKey(h.edgeId) ? '' : undefined}
          aria-pressed={filling === h.edgeId}
          aria-label={`Empty slot: ${h.text}`}
          title="An empty slot: click it (or Enter), then the part or group that fills it"
          className={`${styles.hole} m-state m-press`}
          style={{ left: h.x, top: h.y, width: h.width }}
          onClick={(e) => onNode?.(holeKey(h.edgeId), e)}
        >
          {h.text}
        </button>
      ))}
      {b.choiceId && (
        <span className={styles.altSlot} style={{ left: b.label.x - 24, top: b.label.y }}>
          <AltMarker choiceId={b.choiceId} top={0} onChoice={onChoice} />
        </span>
      )}
      {b.role &&
        (onGroupRole ? (
          <button
            type="button"
            tabIndex={-1}
            className={`${styles.chipButton} ${styles.groupRole} m-press`}
            style={{ left: b.role.x, top: b.role.y }}
            aria-label={`Role of the group ${b.label.text}: ${b.role.text}`}
            onClick={() => onGroupRole(b.nodeId)}
          >
            <Chip kind="role" case={c}>
              {b.role.text}
            </Chip>
          </button>
        ) : (
          <span
            className={`${styles.chipSlot} ${styles.groupRole}`}
            style={{ left: b.role.x, top: b.role.y }}
          >
            <Chip kind="role" case={c}>
              {b.role.text}
            </Chip>
          </span>
        ))}
    </>
  );
}

/** Jump hints (`f`): the letters to type, over each node. Labels that no longer match what has
 * been typed drop out; the typed part is dimmed. They fade in; the Arabic under them never moves. */
function HintLayer({
  nav,
  hints,
  typed,
}: {
  nav: NavGraph;
  hints: ReadonlyMap<string, string>;
  typed: string;
}) {
  return (
    <div aria-hidden="true" className={styles.hints}>
      {nav.nodes.map((n) => {
        const label = hints.get(n.key);
        if (!label?.startsWith(typed)) return null;
        return (
          <span
            key={n.key}
            className={`${styles.hint} m-fade`}
            data-hint={label}
            style={{ left: n.x, top: n.y }}
          >
            <span className={styles.hintTyped}>{typed}</span>
            {label.slice(typed.length)}
          </span>
        );
      })}
    </div>
  );
}

/** A tile that, when it appears after the first paint, scales in 0.96 → 1 (§5d row 19). The scale
 * sits on the tile, not its column, whose transform carries the position. */
function NewTile({ className, ...rest }: TileProps) {
  const cls = useAppear('m-tile-in');
  return <Tile className={[className, cls].filter(Boolean).join(' ')} {...rest} />;
}
