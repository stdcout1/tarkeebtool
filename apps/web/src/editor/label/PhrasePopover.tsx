import {
  arrow,
  autoUpdate,
  FloatingPortal,
  flip,
  offset,
  shift,
  useFloating,
} from '@floating-ui/react';
import {
  type Analysis,
  G,
  type Phrase,
  type PhraseTag,
  phraseTags,
  segmentsInOrder,
  setPhraseRole,
  setPhraseTag,
} from '@tarkeeb/core';
import { type CSSProperties, useEffect, useLayoutEffect, useRef } from 'react';
import { Button } from '../../ui/Button.tsx';
import { Icon } from '../../ui/Icon.tsx';
import { Kbd } from '../../ui/Kbd.tsx';
import { DUR, staggerIndex, usePresence, useReducedMotion } from '../../ui/motion.ts';
import { useDoc, useUi } from '../store.ts';
import styles from './LabelPopover.module.css';
import { RoleStep, type RoleStepActions } from './RoleStep.tsx';

const labelOf = (id: string) =>
  document.querySelector<HTMLElement>(`[data-phrase-label="${CSS.escape(id)}"]`);

const TAGS = Object.keys(phraseTags) as PhraseTag[];
const PHRASE_KINDS = TAGS.filter((t) => phraseTags[t].group === 'phrase');
const CLAUSE_KINDS = TAGS.filter((t) => phraseTags[t].group === 'clause');

/** The words a phrase spans, in reading order. */
function phraseText(a: Analysis, p: Phrase): string {
  const order = segmentsInOrder(a);
  const from = order.findIndex((s) => s.id === p.from);
  const to = order.findIndex((s) => s.id === p.to);
  return order
    .slice(from, to + 1)
    .map((s) => s.text)
    .join(' ');
}

/**
 * Phrase popover: what kind of phrase this is (مركب إضافي، مركب وصفي، جار ومجرور، شبه جملة
 * ظرفية, or a clause kind), then, unless it is a شبه جملة that links as متعلق, its role.
 */
export function PhrasePopover({ analysis }: { analysis: Analysis }) {
  const state = useUi((s) => s.phrase);
  const apply = useDoc((s) => s.apply);
  const reduced = useReducedMotion();
  const phrase = state ? analysis.phrases.find((p) => p.id === state.id) : undefined;
  const open = !!state && !!phrase;
  const presence = usePresence(open, reduced ? 0 : DUR.fast);

  // Keep the last content on screen through the exit animation.
  const last = useRef<{ state: NonNullable<typeof state>; phrase: Phrase } | null>(null);
  if (state && phrase) last.current = { state, phrase };
  const shown = last.current;

  const caretRef = useRef<SVGSVGElement>(null);
  const { refs, floatingStyles, placement, middlewareData } = useFloating({
    placement: 'bottom',
    transform: false,
    whileElementsMounted: autoUpdate,
    middleware: [
      offset(G.labelPopover.offset),
      flip({ padding: G.labelPopover.viewportPadding }),
      shift({ padding: G.labelPopover.viewportPadding }),
      arrow({ element: caretRef }),
    ],
  });

  const id = shown?.phrase.id;
  useLayoutEffect(() => {
    if (id && presence.mounted) refs.setReference(labelOf(id));
  }, [id, presence.mounted, refs]);

  // Closing hands focus back to the phrase label.
  const wasOpen = useRef(false);
  useEffect(() => {
    if (open) wasOpen.current = true;
    else if (wasOpen.current && id) {
      wasOpen.current = false;
      labelOf(id)?.focus({ preventScroll: true });
    }
  }, [open, id]);

  // A click outside the card (or on another phrase label, which opens that one) closes it.
  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      const t = e.target as Element;
      if (refs.floating.current?.contains(t) || t.closest('[data-phrase-label]')) return;
      useUi.getState().closePhrase();
    };
    document.addEventListener('pointerdown', onDown);
    return () => document.removeEventListener('pointerdown', onDown);
  }, [open, refs]);

  if (!presence.mounted || !shown) return null;
  const { state: st, phrase: p } = shown;
  const ui = useUi.getState();
  const above = placement.startsWith('top');
  const caretX = middlewareData.arrow?.x;
  const text = phraseText(analysis, p);
  const kind = p.tag ? phraseTags[p.tag] : undefined;

  const pickKind = (tag: PhraseTag) => {
    apply((a) => setPhraseTag(a, p.id, tag));
    if (phraseTags[tag].attaches) ui.closePhrase();
    else ui.setPhrase({ step: 'role', dir: 'fwd', query: '' });
  };
  const roleActions: RoleStepActions = {
    pick: (roleId) => {
      apply((a) => setPhraseRole(a, p.id, roleId));
      ui.closePhrase();
    },
    back: () => ui.setPhrase({ step: 'kind', dir: 'back', query: '' }),
    query: (query) => ui.setPhrase({ query }),
  };

  return (
    <FloatingPortal>
      <div
        ref={refs.setFloating}
        role="dialog"
        aria-modal="false"
        aria-label={`Choose the ${st.step === 'kind' ? 'kind' : 'role'} of the phrase ${text}`}
        data-motion={above ? 'pop-up' : 'pop'}
        data-state={presence.state}
        inert={presence.state === 'exit'}
        className={styles.popover}
        style={
          {
            ...floatingStyles,
            width: G.labelPopover.roleIsm,
            transformOrigin: `${caretX === undefined ? '50%' : `${caretX + 9}px`} ${above ? '100%' : '0'}`,
          } as CSSProperties
        }
        onKeyDown={(e) => {
          if (e.key === 'Escape') {
            e.stopPropagation();
            ui.closePhrase();
          }
        }}
      >
        <svg
          ref={caretRef}
          aria-hidden="true"
          className={[styles.caret, above && styles.caretBelow].filter(Boolean).join(' ')}
          width="18"
          height="10"
          viewBox="0 0 18 10"
          style={{ left: caretX ?? 0 }}
        >
          <path d="M0 10 L9 1 L18 10" />
        </svg>

        <div
          key={st.step}
          className={styles.step}
          data-step-dir={st.dir === 'none' ? undefined : st.dir}
          data-state={st.dir === 'none' ? undefined : 'enter'}
        >
          <div className={styles.header}>
            {st.step === 'role' && (
              <Button
                variant="secondary"
                iconOnly
                aria-label="Back to the kind"
                icon={<Icon name="back" />}
                onClick={roleActions.back}
              />
            )}
            <div className={styles.title}>
              <span className={styles.caption}>
                {st.step === 'kind' ? (
                  'Kind of phrase'
                ) : (
                  <>
                    Role ·{' '}
                    <span lang="ar" className={styles.captionAr}>
                      {kind?.ar}
                    </span>
                  </>
                )}
              </span>
              <span lang="ar" className={styles.word}>
                {text}
              </span>
            </div>
            <Button
              variant="ghost"
              iconOnly
              aria-label="Close"
              icon={<Icon name="close" />}
              className={styles.close}
              onClick={ui.closePhrase}
            />
          </div>
          {st.step === 'kind' ? (
            <KindStep phrase={p} active={open} onPick={pickKind} />
          ) : (
            <RoleStep
              nodeId={p.id}
              current={p.role}
              type="ism"
              query={st.query}
              suggestion={undefined}
              active={open}
              actions={roleActions}
            />
          )}
        </div>
      </div>
    </FloatingPortal>
  );
}

/** The four phrase kinds as large options (keys 1–4), the clause kinds as chips under them. */
function KindStep({
  phrase,
  active,
  onPick,
}: {
  phrase: Phrase;
  active: boolean;
  onPick: (tag: PhraseTag) => void;
}) {
  const root = useRef<HTMLDivElement>(null);
  const focusOn = active ? phrase.id : null;
  useEffect(() => {
    if (focusOn)
      root.current?.querySelector<HTMLElement>('[data-kind]')?.focus({ preventScroll: true });
  }, [focusOn]);

  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: the step's keys (1–4, arrows) work wherever focus is inside it.
    <div
      ref={root}
      className={styles.typeStep}
      onKeyDown={(e) => {
        if (e.altKey || e.ctrlKey || e.metaKey) return;
        const n = Number(e.key);
        const tag = PHRASE_KINDS[n - 1];
        if (tag && Number.isInteger(n)) {
          e.preventDefault();
          onPick(tag);
          return;
        }
        // RTL: ← is the next option in reading order.
        const step = e.key === 'ArrowLeft' ? 1 : e.key === 'ArrowRight' ? -1 : 0;
        if (!step) return;
        const all = [...(root.current?.querySelectorAll<HTMLElement>('[data-kind]') ?? [])];
        const i = all.indexOf(document.activeElement as HTMLElement);
        if (i < 0) return;
        e.preventDefault();
        all[(i + step + all.length) % all.length]?.focus();
      }}
    >
      <div dir="rtl" className={styles.kinds} data-stagger="">
        {PHRASE_KINDS.map((t, i) => {
          const k = phraseTags[t];
          return (
            <button
              key={t}
              type="button"
              data-kind=""
              className={`${styles.type} m-state m-press`}
              style={staggerIndex(i)}
              aria-label={`${k.ar} ${k.en}`}
              aria-keyshortcuts={String(i + 1)}
              aria-pressed={phrase.tag === t}
              onClick={() => onPick(t)}
            >
              <Kbd className={styles.typeKey}>{i + 1}</Kbd>
              <span lang="ar" className={styles.kindAr}>
                {k.ar}
              </span>
              <span className={styles.typeEn}>{k.en.replace(' phrase', '')}</span>
            </button>
          );
        })}
      </div>
      <fieldset aria-label="Clause, جملة" className={styles.group}>
        <div className={styles.groupHead}>
          <span lang="ar" className={styles.groupAr}>
            جملة
          </span>
          <span className={styles.groupEn}>clause</span>
        </div>
        <div dir="rtl" className={styles.chips}>
          {CLAUSE_KINDS.map((t) => (
            <button
              key={t}
              type="button"
              lang="ar"
              data-kind=""
              title={phraseTags[t].en}
              aria-pressed={phrase.tag === t}
              className={`${styles.chip} ${styles.chipNeutral} m-state m-press`}
              onClick={() => onPick(t)}
            >
              {phraseTags[t].ar}
            </button>
          ))}
        </div>
      </fieldset>
    </div>
  );
}
