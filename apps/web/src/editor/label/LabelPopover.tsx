import {
  arrow,
  autoUpdate,
  FloatingPortal,
  flip,
  offset,
  shift,
  useFloating,
} from '@floating-ui/react';
import { type Analysis, findSegment, G, type Segment, type Suggestion } from '@tarkeeb/core';
import { type CSSProperties, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Button } from '../../ui/Button.tsx';
import { Icon } from '../../ui/Icon.tsx';
import { DUR, usePresence, useReducedMotion } from '../../ui/motion.ts';
import styles from './LabelPopover.module.css';
import type { LabelPopoverState, Step, StepDir } from './labelFlow.ts';
import { RoleStep } from './RoleStep.tsx';
import { dispatch, useFlow } from './runtime.ts';
import { TypeStep } from './TypeStep.tsx';

/** Where the popover anchors: the part's column (tile, chips and bar), so it rides down as
 * layers are added (§4b). Diagram marks it with `data-part-column`. */
const columnOf = (id: string) =>
  document.querySelector<HTMLElement>(`[data-part-column="${CSS.escape(id)}"]`);

/** Which step is on screen, and whether it is entering or leaving (§5c "step change"). */
function useStepView(pop: LabelPopoverState | null, reduced: boolean) {
  const [view, setView] = useState<{ step: Step; dir: StepDir; phase: 'enter' | 'exit' }>({
    step: pop?.step ?? 'type',
    dir: 'none',
    phase: 'enter',
  });
  const step = pop?.step;
  const dir = pop?.dir ?? 'none';
  useEffect(() => {
    if (!step) return;
    setView((v) => {
      if (v.step === step) return v.phase === 'enter' ? v : { ...v, phase: 'enter' };
      // A glide or a fresh open swaps content at once; Back/forward plays the step animation.
      return dir === 'none' || reduced
        ? { step, dir: 'none', phase: 'enter' }
        : { ...v, dir, phase: 'exit' };
    });
  }, [step, dir, reduced]);
  useEffect(() => {
    if (view.phase !== 'exit' || !step) return;
    const t = window.setTimeout(() => setView({ step, dir: view.dir, phase: 'enter' }), DUR.fast);
    return () => window.clearTimeout(t);
  }, [view, step]);
  return view;
}

export interface LabelPopoverProps {
  analysis: Analysis;
  /** Suggestion for the part, when the Suggestions setting is on. */
  suggestionFor: (partId: string) => Suggestion | undefined;
}

/** The label popover: type step → role step, anchored under the part (§4). */
export function LabelPopover({ analysis, suggestionFor }: LabelPopoverProps) {
  const pop = useFlow((s) => s.popover);
  const reduced = useReducedMotion();
  const open = pop?.phase === 'enter';
  // A popover set to null (undo) goes at once; one set to "exit" plays its exit.
  const presence = usePresence(open, pop && !reduced ? DUR.fast : 0);

  // Keep the last content on screen through the exit animation.
  const last = useRef<{ pop: LabelPopoverState; seg: Segment } | null>(null);
  const seg = pop ? findSegment(analysis, pop.partId) : undefined;
  if (pop && seg) last.current = { pop, seg };
  const shown = last.current;
  const view = useStepView(shown?.pop ?? null, reduced);

  const caretRef = useRef<SVGSVGElement>(null);
  const { refs, floatingStyles, placement, middlewareData, isPositioned } = useFloating({
    placement: 'bottom',
    transform: false,
    whileElementsMounted: autoUpdate,
    middleware: [
      offset(G.labelPopover.offset),
      flip({ padding: G.labelPopover.viewportPadding }),
      shift({
        boundary: document.querySelector('[data-testid="diagram-host"]') ?? undefined,
      }),
      arrow({ element: caretRef }),
    ],
  });

  const partId = shown?.pop.partId;
  useLayoutEffect(() => {
    if (partId && presence.mounted) refs.setReference(columnOf(partId));
  }, [partId, presence.mounted, refs]);

  // Glide only between parts of one open popover, never from wherever it last was.
  const [glide, setGlide] = useState(false);
  useEffect(() => {
    if (!presence.mounted) setGlide(false);
    else if (isPositioned) {
      const t = requestAnimationFrame(() => setGlide(true));
      return () => cancelAnimationFrame(t);
    }
  }, [presence.mounted, isPositioned]);

  // Click outside the card (and the toolbar, which edits the same part) closes it (rule 10).
  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      const t = e.target as Element;
      if (
        refs.floating.current?.contains(t) ||
        t.closest('[aria-label="Sentence analysis"]') ||
        t.closest('header')
      )
        return;
      dispatch({ type: 'CLOSE' });
    };
    document.addEventListener('pointerdown', onDown);
    return () => document.removeEventListener('pointerdown', onDown);
  }, [open, refs]);

  if (!presence.mounted || !shown) return null;
  const { seg: part } = shown;
  const type = part.type;
  const width =
    view.step === 'type'
      ? G.labelPopover.type
      : type === 'ism'
        ? G.labelPopover.roleIsm
        : G.labelPopover.role;
  const above = placement.startsWith('top');
  const caretX = middlewareData.arrow?.x;
  const caretCentre = caretX === undefined ? '50%' : `${caretX + 9}px`;
  const label = `Choose the ${view.step} of ${part.text}`;

  return (
    <FloatingPortal>
      <div
        ref={refs.setFloating}
        role="dialog"
        aria-modal="false"
        aria-label={label}
        data-motion={above ? 'pop-up' : 'pop'}
        data-state={presence.state}
        // While it plays its exit it takes no focus or keys: they go to the editor at once.
        inert={presence.state === 'exit'}
        className={[styles.popover, glide && 'm-glide'].filter(Boolean).join(' ')}
        style={
          {
            ...floatingStyles,
            width,
            transformOrigin: `${caretCentre} ${above ? '100%' : '0'}`,
          } as CSSProperties
        }
        onKeyDown={(e) => {
          if (e.key === 'Escape') {
            e.stopPropagation();
            dispatch({ type: 'CLOSE' });
          }
        }}
      >
        <svg
          ref={caretRef}
          aria-hidden="true"
          className={[styles.caret, above && styles.caretBelow, glide && 'm-glide']
            .filter(Boolean)
            .join(' ')}
          width="18"
          height="10"
          viewBox="0 0 18 10"
          style={{ left: caretX ?? 0 }}
        >
          <path d="M0 10 L9 1 L18 10" />
        </svg>

        <div
          key={view.step}
          className={styles.step}
          data-step-dir={view.dir === 'none' ? undefined : view.dir}
          data-state={view.dir === 'none' ? undefined : view.phase}
        >
          <div className={styles.header}>
            {view.step === 'role' && (
              <Button
                variant="secondary"
                iconOnly
                aria-label="Back to the type"
                icon={<Icon name="back" />}
                onClick={() => dispatch({ type: 'BACK' })}
              />
            )}
            <div className={styles.title}>
              <span className={styles.caption}>
                {view.step === 'type' ? (
                  'Type of'
                ) : (
                  <>
                    Role ·{' '}
                    <span lang="ar" className={styles.captionAr}>
                      {type ? { ism: 'اسم', fil: 'فعل', harf: 'حرف' }[type] : ''}
                    </span>
                  </>
                )}
              </span>
              <span lang="ar" className={styles.word}>
                {part.text}
              </span>
            </div>
            <Button
              variant="ghost"
              iconOnly
              aria-label="Close"
              icon={<Icon name="close" />}
              className={styles.close}
              onClick={() => dispatch({ type: 'CLOSE' })}
            />
          </div>
          {view.step === 'type' ? (
            <TypeStep analysis={analysis} part={part} active={open} />
          ) : (
            type && (
              <RoleStep
                nodeId={part.id}
                current={part.role}
                type={type}
                query={shown.pop.query}
                suggestion={suggestionFor(part.id)}
                active={open}
              />
            )
          )}
        </div>
      </div>
    </FloatingPortal>
  );
}
