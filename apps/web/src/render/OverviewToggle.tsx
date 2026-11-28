import { Button } from '../ui/Button.tsx';
import { Icon } from '../ui/Icon.tsx';
import { setOverview, useDiagramView } from './follow.ts';

/**
 * The overview's button (docs/HANDOFF-mobile.md §4h): the whole sentence scaled to the width, and
 * back. Phones only. It sits in the diagram's top corner for now; with the compact card header
 * (phase 2) it moves to the header's end, where frame A draws it.
 */
export function OverviewToggle() {
  const on = useDiagramView((s) => s.overview);
  const can = useDiagramView((s) => s.canOverview);
  return (
    <Button
      variant="ghost"
      iconOnly
      aria-pressed={on}
      aria-label={on ? 'Zoom back' : 'Overview: the whole sentence'}
      title={
        on
          ? 'Zoom back (or tap a word)'
          : can
            ? 'See the whole sentence at once'
            : 'The whole sentence already shows'
      }
      disabled={!on && !can}
      data-overview-toggle=""
      icon={<Icon name={on ? 'zoomIn' : 'zoomOut'} size={22} />}
      onClick={() => setOverview(!on)}
    />
  );
}
