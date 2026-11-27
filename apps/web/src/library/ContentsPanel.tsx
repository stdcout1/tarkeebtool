import { arrow, autoUpdate, FloatingPortal, offset, shift, useFloating } from '@floating-ui/react';
import {
  type AnalysisStatus,
  type BookContents,
  bodyOf,
  bookMeta,
  type ContentsGroup,
  capitalise,
  G,
  locate,
  where,
} from '@tarkeeb/core';
import {
  type CSSProperties,
  type ReactNode,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import { Link } from 'react-router';
import type { BookSummary } from '../app/api.ts';
import { useGoTo } from '../editor/goTo.ts';
import { Button, buttonClass } from '../ui/Button.tsx';
import { Icon } from '../ui/Icon.tsx';
import { DUR, staggerIndex, useReducedMotion } from '../ui/motion.ts';
import { Tabs } from '../ui/Tabs.tsx';
import {
  contentsOf,
  initialOf,
  openAt,
  percentDone,
  sentenceHref,
  statusText,
  tally,
  useBooks,
  useProgress,
} from './books.ts';
import styles from './ContentsPanel.module.css';
import { ProgressBar } from './ProgressBar.tsx';

/** A book with more chapters than this gets a filter field (Juz ʿAmma's 37 surahs, say). */
const FILTER_OVER = 12;

type Tab = 'contents' | 'books';
const STATUS_WORD: Record<AnalysisStatus, string> = {
  not_started: 'not started',
  in_progress: 'started',
  complete: 'done',
};

export interface ContentsPanelProps {
  /** The book title button in the toolbar. */
  anchor: HTMLElement | null;
  /** The book open in the editor, and where in it. */
  slug: string;
  position: number;
  state: 'enter' | 'exit';
  onClose: () => void;
}

/**
 * The Contents panel (Book flow, frames A–E): under the book title in the toolbar. Contents lists
 * the book's chapters › sections (or runs of 20) › one square per sentence; Books switches book.
 * Picking a square goes there; Library and Vocab bank sit at the bottom.
 */
export function ContentsPanel({ anchor, slug, position, state, onClose }: ContentsPanelProps) {
  const books = useBooks();
  const go = useGoTo();
  const reduced = useReducedMotion();
  const [tab, setTab] = useState<Tab>('contents');
  const [viewSlug, setViewSlug] = useState(slug);
  // The body shown, and how it is moving (old out, then new in: Book flow motion, "Contents ↔ Books").
  const [shown, setShown] = useState<{
    tab: Tab;
    dir: 'fwd' | 'back' | null;
    phase: 'enter' | 'exit';
  }>({ tab: 'contents', dir: null, phase: 'enter' });
  const timer = useRef(0);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const caretRef = useRef<SVGSVGElement>(null);
  const panelRef = useRef<HTMLDivElement | null>(null);
  const { refs, floatingStyles, middlewareData } = useFloating({
    placement: 'bottom',
    transform: false,
    whileElementsMounted: autoUpdate,
    middleware: [
      offset(G.contentsPanel.offset),
      shift({ padding: G.labelPopover.viewportPadding }),
      arrow({ element: caretRef }),
    ],
  });
  useLayoutEffect(() => {
    refs.setReference(anchor);
  }, [anchor, refs]);

  // Esc and clicks outside close it (the title button toggles it itself).
  const close = useRef(onClose);
  close.current = onClose;
  useEffect(() => {
    const onDown = (e: PointerEvent) => {
      const t = e.target as Node;
      if (panelRef.current?.contains(t) || anchor?.contains(t)) return;
      close.current();
    };
    // Esc closes it wherever focus is (a picked row unmounts, leaving focus on the page).
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      e.stopPropagation();
      close.current();
    };
    document.addEventListener('pointerdown', onDown);
    document.addEventListener('keydown', onKey, true);
    return () => {
      document.removeEventListener('pointerdown', onDown);
      document.removeEventListener('keydown', onKey, true);
    };
  }, [anchor]);
  // Search first (labelling flow v2): a long book's chapter filter takes focus; else the panel.
  useEffect(() => {
    const filter = panelRef.current?.querySelector<HTMLInputElement>('input[type="search"]');
    (filter ?? panelRef.current)?.focus({ preventScroll: true });
  }, []);

  const switchTo = (next: Tab, dir: 'fwd' | 'back', then?: () => void) => {
    setTab(next);
    window.clearTimeout(timer.current);
    if (reduced) {
      then?.();
      setShown({ tab: next, dir: null, phase: 'enter' });
      return;
    }
    setShown((s) => ({ ...s, dir, phase: 'exit' }));
    timer.current = window.setTimeout(() => {
      then?.();
      setShown({ tab: next, dir, phase: 'enter' });
    }, DUR.fast);
  };
  const pickBook = (s: string) => switchTo('contents', 'back', () => setViewSlug(s));
  const goTo = (s: string, p: number) => {
    onClose();
    go(sentenceHref(s, p));
  };

  const list = books.data ?? [];
  const viewed = list.find((b) => b.slug === viewSlug);
  const caretX = middlewareData.arrow?.x;

  return (
    <FloatingPortal>
      <div
        ref={(el) => {
          panelRef.current = el;
          refs.setFloating(el);
        }}
        role="dialog"
        aria-label="Contents"
        tabIndex={-1}
        data-motion="pop"
        data-state={state}
        inert={state === 'exit'}
        className={styles.panel}
        style={
          {
            ...floatingStyles,
            width: G.contentsPanel.width,
            transformOrigin: `${caretX === undefined ? '50%' : `${caretX + 9}px`} 0`,
          } as CSSProperties
        }
      >
        <svg
          ref={caretRef}
          aria-hidden="true"
          className={styles.caret}
          width="18"
          height="10"
          viewBox="0 0 18 10"
          style={{ left: caretX ?? 0 }}
        >
          <path d="M0 10 L9 1 L18 10" />
        </svg>
        <div className={styles.head}>
          <Tabs
            label="Contents or books"
            className={styles.tabs}
            value={tab}
            items={[
              { id: 'contents', label: 'Contents' },
              { id: 'books', label: 'Books' },
            ]}
            onChange={(id) => {
              if (id === tab) return;
              switchTo(id as Tab, id === 'books' ? 'fwd' : 'back');
            }}
          />
          <Button
            variant="ghost"
            iconOnly
            aria-label="Close"
            icon={<Icon name="close" />}
            onClick={onClose}
          />
        </div>
        <div
          key={`${shown.tab}:${viewSlug}`}
          className={styles.body}
          data-step-dir={shown.dir ?? undefined}
          data-state={shown.phase}
        >
          {books.error ? (
            <p className={styles.note}>Could not load the books: {books.error.message}</p>
          ) : !books.data ? (
            <p className={styles.note}>Loading…</p>
          ) : shown.tab === 'books' ? (
            <BooksTab books={list} reading={slug} onPick={pickBook} />
          ) : viewed ? (
            <ContentsTab
              book={viewed}
              here={viewed.slug === slug ? position : viewed.position}
              other={viewed.slug !== slug}
              onGo={(p) => goTo(viewed.slug, p)}
            />
          ) : (
            <p className={styles.note}>This book is no longer in the Library.</p>
          )}
        </div>
        <div className={styles.footer}>
          <Link to="/" className={buttonClass('ghost', false, styles.footerLink)}>
            <Icon name="library" />
            Library
          </Link>
          <Link
            to="/vocab/isms"
            state={{ from: 'editor' }}
            className={buttonClass('ghost', false, styles.footerLink)}
          >
            <Icon name="vocab" />
            Vocab bank
          </Link>
        </div>
      </div>
    </FloatingPortal>
  );
}

function ContentsTab({
  book,
  here,
  other,
  onGo,
}: {
  book: BookSummary;
  /** Where the learner is in this book; null for a book they have not opened. */
  here: number | null;
  /** Viewing a book other than the one in the editor (from the Books tab). */
  other: boolean;
  onGo: (position: number) => void;
}) {
  const progress = useProgress(book.slug);
  const statuses = progress.data?.statuses;
  const contents = contentsOf(book);
  const { names } = contents;
  // A book not opened yet starts (and its contents open) at sentence 1, with no "where you are".
  const start = here ?? openAt(book);
  const at = locate(contents, start);
  const w = where(book, start, book.sentenceCount);
  const [filter, setFilter] = useState('');
  // Rows opened or closed by hand; the rest follow "open where you are".
  const [toggled, setToggled] = useState<Record<string, boolean>>({});
  const auto = new Set<string>();
  if (at.chapter) auto.add(`c:${at.chapter.key}`);
  if (at.section && at.chapter) auto.add(`s:${at.chapter.key}:${at.section.key}`);
  const isOpen = (key: string) => toggled[key] ?? auto.has(key);
  const toggle = (key: string) => setToggled((t) => ({ ...t, [key]: !isOpen(key) }));

  const q = filter.trim().toLowerCase();
  const showFilter = contents.chapters.length > FILTER_OVER;
  const chapters = contents.chapters.filter(
    (c) =>
      !showFilter ||
      !q ||
      (c.titleAr ?? '').includes(q) ||
      (c.title ?? '').toLowerCase().includes(q) ||
      (c.num ?? '').includes(q),
  );
  const started = book.position !== null || book.doneCount > 0;

  const squares = (span: { from: number; to: number }, open: boolean) => (
    <Squares
      span={span}
      statuses={statuses}
      here={here}
      noun={names.sentence.one}
      open={open}
      onGo={onGo}
    />
  );

  /** A span's sections or runs (rows that open onto squares), or its squares. */
  const body = (
    span: { from: number; to: number; sections?: ContentsGroup[] },
    chapterKey: string,
    open: boolean,
  ): ReactNode => {
    const b = bodyOf(span, names);
    if (b.kind === 'squares') return squares(b, open);
    return b.groups.map((g) => {
      const key = `s:${chapterKey}:${g.key}`;
      const inside = here !== null && here >= g.from && here <= g.to;
      // The section, or run of 20, holding where you are (or start) starts open.
      const sOpen =
        toggled[key] ?? (auto.has(key) || (b.kind === 'runs' && start >= g.from && start <= g.to));
      const t = tally(statuses, g.from, g.to);
      return (
        <Row
          key={key}
          level="section"
          num={g.num}
          ar={g.titleAr}
          en={g.title}
          meta={`${t.done}/${t.total}`}
          current={inside}
          here={inside && !other}
          open={sOpen}
          onToggle={() => setToggled((tg) => ({ ...tg, [key]: !sOpen }))}
        >
          {squares(g, sOpen && open)}
        </Row>
      );
    });
  };

  return (
    <>
      <div className={styles.bookHead}>
        <div className={styles.bookTop}>
          <span className={styles.titles}>
            {book.titleAr && (
              <span lang="ar" dir="rtl" className={styles.bookAr}>
                {book.titleAr}
              </span>
            )}
            {book.title && <span className={styles.bookEn}>{book.title}</span>}
          </span>
          <span className={styles.progress}>
            <span className={styles.progressText}>{statusText(book)}</span>
            <ProgressBar small percent={percentDone(book)} />
          </span>
        </div>
        {other && (
          <Button variant="primary" className={styles.continue} onClick={() => onGo(start)}>
            <span className={styles.ellipsis}>
              {started ? 'Continue at ' : 'Start at '}
              {w.label} · {w.title}
            </span>
            <Icon name="forward" />
          </Button>
        )}
        {showFilter && (
          <label className={styles.filter}>
            <Icon name="search" />
            <span className="visually-hidden">Filter {names.chapter.many}</span>
            <input
              type="search"
              value={filter}
              placeholder={`Filter ${names.chapter.many} (Arabic, English or number)`}
              onChange={(e) => setFilter(e.target.value)}
            />
          </label>
        )}
      </div>
      <div className={styles.list}>
        {contents.chapters.length === 0 ? (
          <div className={styles.flat}>{body({ from: 1, to: contents.total }, '', true)}</div>
        ) : (
          chapters.map((c) => {
            const key = `c:${c.key}`;
            const open = isOpen(key);
            const t = tally(statuses, c.from, c.to);
            const inside = here !== null && here >= c.from && here <= c.to;
            return (
              <Row
                key={key}
                level="chapter"
                num={c.num ?? c.key}
                ar={c.titleAr}
                en={c.title}
                meta={`${t.done}/${t.total}`}
                current={inside}
                here={inside && !other}
                open={open}
                onToggle={() => toggle(key)}
              >
                {body(c, c.key, open)}
              </Row>
            );
          })
        )}
        {showFilter && q && chapters.length === 0 && (
          <p className={styles.note}>
            No {names.chapter.one} matches “{filter}”.
          </p>
        )}
      </div>
      <Legend />
    </>
  );
}

function Row({
  level,
  num,
  ar,
  en,
  meta,
  current,
  here = false,
  open,
  onToggle,
  children,
}: {
  level: 'chapter' | 'section';
  num: string | null;
  ar: string | null;
  /** English title, when the book has one (titles are never machine-translated). */
  en: string | null;
  meta: string;
  /** Holds the sentence the learner is at (tinted). */
  current: boolean;
  /** Shows the "Here" chip while closed. */
  here?: boolean;
  open: boolean;
  onToggle: () => void;
  children: ReactNode;
}) {
  return (
    <div className={styles.rowWrap}>
      <button
        type="button"
        className={`${styles.row} ${styles[level]} m-state`}
        data-current={current || undefined}
        aria-expanded={open}
        onClick={onToggle}
      >
        {level === 'chapter' ? (
          <span className={styles.numBadge}>{num}</span>
        ) : (
          <span className={styles.subNum}>{num ?? '—'}</span>
        )}
        <span className={styles.names}>
          {ar && (
            <span lang="ar" dir="rtl" className={level === 'chapter' ? styles.ar : styles.arSm}>
              {ar}
            </span>
          )}
          {en && <span className={styles.en}>{en}</span>}
        </span>
        {here && !open && <span className={styles.chip}>Here</span>}
        <span className={styles.meta}>{meta}</span>
        <Icon
          name="next"
          className={styles.chev}
          style={{ transform: `rotate(${open ? 90 : 0}deg)` }}
        />
      </button>
      <div className={styles.acc} data-open={open || undefined}>
        <div>
          <div className={styles.accIn}>{children}</div>
        </div>
      </div>
    </div>
  );
}

function Squares({
  span,
  statuses,
  here,
  noun,
  open,
  onGo,
}: {
  span: { from: number; to: number };
  statuses: AnalysisStatus[] | undefined;
  here: number | null;
  noun: string;
  open: boolean;
  onGo: (position: number) => void;
}) {
  const items: ReactNode[] = [];
  for (let p = span.from; p <= span.to; p++) {
    const n = p - span.from + 1;
    const status = statuses?.[p - 1] ?? 'not_started';
    const isHere = p === here;
    items.push(
      <button
        key={p}
        type="button"
        className={`${styles.square} m-state m-press`}
        data-status={status}
        aria-current={isHere ? 'location' : undefined}
        aria-label={`${capitalise(noun)} ${n}, ${STATUS_WORD[status]}${isHere ? ', where you are' : ''}`}
        style={staggerIndex(n - 1)}
        tabIndex={open ? 0 : -1}
        onClick={() => onGo(p)}
      >
        {n}
      </button>,
    );
  }
  return (
    <div className={styles.squares} data-stagger={open ? '' : undefined}>
      {items}
    </div>
  );
}

function Legend() {
  return (
    <div aria-hidden="true" className={styles.legend}>
      <span className={styles.key}>
        <span className={styles.swatch} data-status="not_started" />
        Not started
      </span>
      <span className={styles.key}>
        <span className={styles.swatch} data-status="in_progress" />
        Started
      </span>
      <span className={styles.key}>
        <span className={styles.swatch} data-status="complete" />
        Done
      </span>
      <span className={styles.key}>
        <span className={styles.swatch} data-here="" />
        Where you are
      </span>
    </div>
  );
}

function BooksTab({
  books,
  reading,
  onPick,
}: {
  books: BookSummary[];
  /** The book open in the editor. */
  reading: string;
  onPick: (slug: string) => void;
}) {
  return (
    <div className={styles.books}>
      <p className={styles.hint}>Pick a book to see its contents.</p>
      {books.map((b) => (
        <button
          key={b.slug}
          type="button"
          className={`${styles.bookRow} m-state`}
          data-current={b.slug === reading || undefined}
          onClick={() => onPick(b.slug)}
        >
          <span aria-hidden="true" className={styles.coverSm}>
            <span lang="ar">{initialOf(b)}</span>
          </span>
          <span className={styles.names}>
            <span className={styles.bookLine}>
              {b.titleAr && (
                <span lang="ar" dir="rtl" className={styles.ar}>
                  {b.titleAr}
                </span>
              )}
              {b.title && <span className={styles.bookEnSm}>{b.title}</span>}
            </span>
            <span className={styles.meta}>
              {statusText(b)} · {bookMeta(b.contents as BookContents | null, b.sentenceCount)}
            </span>
          </span>
          {b.slug === reading && <span className={styles.chip}>Reading</span>}
          <Icon name="next" className={styles.chev} />
        </button>
      ))}
    </div>
  );
}
