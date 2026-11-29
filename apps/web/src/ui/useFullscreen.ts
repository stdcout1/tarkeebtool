import { type RefObject, useCallback, useEffect, useState } from 'react';

/**
 * Full screen for one element. `screen`: the browser's own full screen (Esc leaves it). `window`:
 * where the browser has none for elements (an iPhone) or refuses it, the element fills the window
 * instead (style it from `data-full="window"`; Esc leaves this too).
 */
export type FullMode = 'off' | 'screen' | 'window';

export function useFullscreen(ref: RefObject<HTMLElement | null>) {
  const [mode, setMode] = useState<FullMode>('off');

  useEffect(() => {
    const sync = () =>
      setMode((m) => {
        if (ref.current && document.fullscreenElement === ref.current) return 'screen';
        return m === 'screen' ? 'off' : m;
      });
    document.addEventListener('fullscreenchange', sync);
    return () => document.removeEventListener('fullscreenchange', sync);
  }, [ref]);

  useEffect(() => {
    if (mode !== 'window') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMode('off');
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [mode]);

  const toggle = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    if (mode === 'screen') return void document.exitFullscreen();
    if (mode === 'window') return setMode('off');
    if (document.fullscreenEnabled && el.requestFullscreen)
      el.requestFullscreen().catch(() => setMode('window'));
    else setMode('window');
  }, [ref, mode]);

  return { mode, on: mode !== 'off', toggle };
}
