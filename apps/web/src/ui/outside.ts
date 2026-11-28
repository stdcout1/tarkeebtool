/**
 * Calls `close` on a press outside a popover (`inside` says what isn't outside): a mouse's or a
 * pen's pointerdown, as always; a finger's tap (its click), so a swipe that scrolls the page or
 * the diagram never closes anything (docs/HANDOFF-mobile.md §4f: without the hold the finger
 * scrolls). The tap that opened the popover is older than the listener and is ignored, and so is
 * a tap on something its own click just removed. Returns the cleanup.
 */
export function onPressOutside(inside: (t: Element) => boolean, close: () => void): () => void {
  const since = performance.now();
  let finger = false;
  const down = (e: PointerEvent) => {
    finger = e.pointerType === 'touch';
    if (!finger && !inside(e.target as Element)) close();
  };
  const click = (e: MouseEvent) => {
    const t = e.target as Element;
    if (!finger || e.timeStamp < since || !t.isConnected) return;
    if (!inside(t)) close();
  };
  document.addEventListener('pointerdown', down);
  document.addEventListener('click', click);
  return () => {
    document.removeEventListener('pointerdown', down);
    document.removeEventListener('click', click);
  };
}
