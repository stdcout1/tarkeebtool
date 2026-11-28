import {
  alsoAllowedIn,
  arLabel,
  constructionLines,
  constructionOf,
  type GNode,
  GRAPH_AR_PX,
  type GraphView,
  registry,
  registryCounts,
  registryLabel,
  roleCase,
} from '@tarkeeb/core';
import type { Viewport } from '@xyflow/react';
import { type CSSProperties, useCallback, useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router';
import { backTarget } from '../app/lastSentence.ts';
import shell from '../app/Shell.module.css';
import { Button, buttonClass } from '../ui/Button.tsx';
import { Icon } from '../ui/Icon.tsx';
import { DUR, usePresence } from '../ui/motion.ts';
import { Tabs } from '../ui/Tabs.tsx';
import page from '../vocab/VocabPage.module.css';
import { downloadGraphSvg } from './downloadGraphSvg.ts';
import styles from './GrammarPage.module.css';
import graph from './Graph.module.css';
import { GraphCanvas, type GraphTarget } from './GraphCanvas.tsx';
import { GEOMETRY } from './geometry.ts';
import { Legend } from './Legend.tsx';
import { layoutAhead, layoutFor, termsKey } from './layouts.ts';
import {
  allOpen,
  asMapOpen,
  flip,
  loadOpen,
  loadViewport,
  noneOpen,
  type Open,
  saveOpen,
  saveViewport,
} from './mapState.ts';
import { GRAMMAR_PATH, viewFromPath, viewKey, viewPath } from './routes.ts';

/** Past this, a layout on its way says so (the Doherty threshold). */
const SLOW_MS = 400;

const openKey = (o: Open) =>
  `${[...o.families].sort().join(',')}|${[...o.classes].sort().join(',')}`;

/**
 * The Grammar map: the registry as an interactive graph (React Flow), in three views: the whole
 * map, the constructions overview, and one construction. One page for all of them, so moving
 * between views animates instead of reloading. Public; a signed-in learner's terms show too.
 */
export function GrammarPage() {
  const { '*': splat } = useParams();
  const location = useLocation();
  const back = backTarget(location.state);
  const view = viewFromPath(splat);
  return (
    <>
      <header className={page.bar}>
        <Link to={back.href} className={buttonClass('toolbar', false, page.back)}>
          <Icon name="back" />
          {back.label}
        </Link>
        <div className={page.titleBlock}>
          <span className={page.bookTitle}>{back.bookTitle}</span>
          <h1 className={page.pageTitle}>Grammar map</h1>
        </div>
        <div className={page.tools}>
          <Tabs
            label="Grammar views"
            value={view?.kind === 'overview' ? 'overview' : view?.kind === 'map' ? 'map' : ''}
            items={[
              { id: 'map', label: 'Map', href: GRAMMAR_PATH, state: location.state },
              {
                id: 'overview',
                label: 'Overview',
                href: `${GRAMMAR_PATH}/overview`,
                state: location.state,
              },
            ]}
          />
        </div>
      </header>
      <main className={`${shell.workspace} ${styles.main} m-fade`}>
        {view ? <Grammar view={view} /> : <Missing />}
      </main>
    </>
  );
}

function Missing() {
  const location = useLocation();
  return (
    <section className={styles.head}>
      <h2 className={styles.title}>There is no construction at this address</h2>
      <p className={styles.line}>It may have been renamed, or it was one of your own terms.</p>
      <Link to={GRAMMAR_PATH} state={location.state} className={buttonClass('secondary')}>
        Open the map
      </Link>
    </section>
  );
}

function Grammar({ view }: { view: GraphView }) {
  const navigate = useNavigate();
  const location = useLocation();
  const [open, setOpen] = useState<Open>(loadOpen);
  const [target, setTarget] = useState<GraphTarget | null>(null);
  const [slow, setSlow] = useState(false);
  const [failed, setFailed] = useState(false);
  // The key shows from the start; it animates only once the learner hides or shows it.
  const [legend, setLegend] = useState(true);
  const [legendMoved, setLegendMoved] = useState(false);
  const [saving, setSaving] = useState(false);
  const legendPresence = usePresence(legend, DUR.normal);
  /** How the next layout should arrive (set by the click that asked for it); `refit` frames it
   * afresh instead of going back to where the camera last was. */
  const motion = useRef<Partial<GraphTarget> & { refit?: boolean }>({});
  const before = useRef<GraphView | null>(null);

  const key = viewKey(view);
  const oKey = view.kind === 'map' ? openKey(open) : '';
  const version = termsKey();

  // biome-ignore lint/correctness/useExhaustiveDependencies: `key`, `oKey` and `version` stand for `view`, `open` and the learner's terms.
  useEffect(() => {
    let live = true;
    const m = motion.current;
    motion.current = {};
    const prev = before.current;
    before.current = view;
    // Back and Forward between views: the construction entered or left is what moves.
    if (!m.anchor && prev && viewKey(prev) !== key) {
      if (view.kind === 'construction') Object.assign(m, { anchor: view.id, grow: true });
      else if (prev.kind === 'construction') Object.assign(m, { anchor: prev.id, shrink: true });
    }
    const timer = window.setTimeout(() => live && setSlow(true), SLOW_MS);
    layoutFor(view, view.kind === 'map' ? asMapOpen(open) : undefined)
      .then((layout) => {
        if (!live) return;
        setFailed(false);
        const { refit, ...how } = m;
        setTarget({
          key: `${key}|${oKey}|${version}`,
          view,
          layout,
          viewport: how.hold || refit ? undefined : loadViewport(view),
          ...how,
        });
      })
      .catch(() => live && setFailed(true))
      .finally(() => {
        window.clearTimeout(timer);
        if (live) setSlow(false);
      });
    return () => {
      live = false;
      window.clearTimeout(timer);
    };
  }, [key, oKey, version]);

  const change = useCallback((next: Open, m: Partial<GraphTarget> & { refit?: boolean }) => {
    motion.current = m;
    saveOpen(next);
    setOpen(next);
  }, []);

  const toggle = useCallback(
    (kind: 'family' | 'class', id: string, anchor: string) => {
      const isOpen = (kind === 'family' ? open.families : open.classes).has(id);
      change(flip(open, kind, id), { anchor, grow: !isOpen, shrink: isOpen, hold: true });
    },
    [open, change],
  );

  const onActivate = useCallback(
    (g: GNode) => {
      if (g.toggle) return toggle(g.toggle.kind, g.toggle.id, g.key);
      if (g.to && viewKey(g.to) !== key) {
        motion.current = { anchor: g.key, grow: true };
        navigate(viewPath(g.to), { state: location.state });
      }
    },
    [key, navigate, location.state, toggle],
  );
  const onCloseFamily = useCallback((id: string) => toggle('family', id, id), [toggle]);
  const onIntent = useCallback(
    (g: GNode) => {
      if (g.toggle)
        layoutAhead({ kind: 'map' }, asMapOpen(flip(open, g.toggle.kind, g.toggle.id)), true);
      else if (g.to && viewKey(g.to) !== key) layoutAhead(g.to, undefined, true);
    },
    [open, key],
  );

  // Once the map has settled, lay out opening or closing each family in the background, so the
  // first click on one (no hover on a touch screen) answers at once.
  // biome-ignore lint/correctness/useExhaustiveDependencies: runs per map layout shown (`target`).
  useEffect(() => {
    if (view.kind !== 'map' || !target) return;
    const t = window.setTimeout(() => {
      for (const f of registry.families)
        layoutAhead({ kind: 'map' }, asMapOpen(flip(open, 'family', f.id)));
    }, DUR.moderate + DUR.normal);
    return () => window.clearTimeout(t);
  }, [target]);
  const onViewport = useCallback((v: GraphView, vp: Viewport) => saveViewport(v, vp), []);

  const save = async () => {
    setSaving(true);
    try {
      await downloadGraphSvg(view);
    } finally {
      setSaving(false);
    }
  };

  const cx = view.kind === 'construction' ? constructionOf(view.id) : undefined;
  const status = failed
    ? 'The graph could not be laid out. Reload the page to try again.'
    : slow
      ? 'Laying out the graph…'
      : undefined;

  return (
    <>
      <section className={styles.head} aria-labelledby="grammar-view-title">
        <div className={styles.titles}>
          {cx ? (
            <>
              <nav aria-label="Where you are" className={styles.crumbs}>
                <Link to={GRAMMAR_PATH} state={location.state}>
                  Map
                </Link>
                <span aria-hidden="true">›</span>
                <span>{cx.en ?? cx.id}</span>
              </nav>
              <h2 id="grammar-view-title" className={styles.title}>
                <span lang="ar" dir="rtl" className={styles.titleAr}>
                  {arLabel(cx)}
                </span>
                {cx.en && <span>{cx.en}</span>}
              </h2>
              {constructionLines(cx).map((l) => (
                <p key={l} className={styles.line}>
                  {l}
                </p>
              ))}
              {cx.derived_from && constructionOf(cx.derived_from.cx) && (
                <p className={styles.line}>
                  <Link
                    to={viewPath({ kind: 'construction', id: cx.derived_from.cx })}
                    state={location.state}
                  >
                    Open its base, {constructionOf(cx.derived_from.cx)?.en ?? cx.derived_from.cx}
                  </Link>
                </p>
              )}
            </>
          ) : (
            <>
              <h2 id="grammar-view-title" className={styles.title}>
                {view.kind === 'map' ? 'The whole grammar' : 'Constructions overview'}
              </h2>
              <p className={styles.line}>
                {registryLabel()} · {registryCounts()}
              </p>
              <p className={styles.line}>
                {view.kind === 'map'
                  ? 'Right to left: constructions, grouped by what they fill → their roles, in families → what each role accepts → the word classes. Click a construction to open it; click a family or a word class to open it here.'
                  : 'Right to left: each construction → the categories its slots take; the labels name the roles. Click a construction to open it.'}
              </p>
            </>
          )}
        </div>
        <div className={styles.actions}>
          {view.kind === 'map' && (
            <>
              <Button variant="text" onClick={() => change(allOpen(), { refit: true })}>
                Open all
              </Button>
              <Button variant="text" onClick={() => change(noneOpen(), { refit: true })}>
                Close all
              </Button>
            </>
          )}
          {view.kind !== 'construction' && (
            <Button
              variant="text"
              aria-expanded={legend}
              aria-controls="grammar-legend"
              onClick={() => {
                setLegendMoved(true);
                setLegend((l) => !l);
              }}
            >
              {legend ? 'Hide the key' : 'Show the key'}
            </Button>
          )}
          <Button
            icon={<Icon name="download" />}
            onClick={() => void save()}
            disabled={saving}
            aria-describedby="grammar-download-note"
          >
            {saving ? 'Preparing…' : 'Download SVG'}
          </Button>
          <span id="grammar-download-note" className="visually-hidden">
            The whole view at full size, with every family and word class open.
          </span>
        </div>
        {legendPresence.mounted && view.kind !== 'construction' && (
          <div
            id="grammar-legend"
            className={styles.legendBox}
            data-motion={legendMoved ? 'pop' : undefined}
            data-state={legendPresence.state}
          >
            <Legend variant={view.kind === 'map' ? 'grammar' : 'overview'} />
          </div>
        )}
      </section>
      <div className={styles.stage}>
        <GraphCanvas
          target={target}
          onActivate={onActivate}
          onCloseFamily={onCloseFamily}
          onIntent={onIntent}
          onViewport={onViewport}
          status={status}
        />
      </div>
      {cx && <AlsoAllowed id={cx.id} />}
    </>
  );
}

/** Roles any clause (or any construction) may take, which the construction's own view leaves out. */
function AlsoAllowed({ id }: { id: string }) {
  const cx = constructionOf(id);
  if (!cx) return null;
  const roles = alsoAllowedIn(cx);
  if (!roles.length) return null;
  const where = cx.kind === 'clause' ? 'any clause or any construction' : 'any construction';
  return (
    <section className={styles.head} aria-labelledby="also-allowed">
      <h2 id="also-allowed" className={styles.caption}>
        Also allowed here: roles whose parents are {where}
      </h2>
      <ul className={styles.chips} style={GEOMETRY}>
        {roles.map((r) => (
          <li
            key={r.id}
            className={graph.node}
            data-kind="role"
            data-case={roleCase(r)}
            title={[r.id, r.en].filter(Boolean).join(' — ')}
            style={{ '--g-ar': `${GRAPH_AR_PX.role}px` } as CSSProperties}
          >
            <span lang="ar" dir="rtl" className={graph.ar}>
              {arLabel(r)}
            </span>
            {r.en && <span className={graph.en}>{r.en}</span>}
          </li>
        ))}
      </ul>
    </section>
  );
}
