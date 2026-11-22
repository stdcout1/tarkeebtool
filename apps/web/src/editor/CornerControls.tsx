import { G } from '@tarkeeb/core';
import { useId, useRef, useState } from 'react';
import { useSettings } from '../app/settings.ts';
import { buttonClass } from '../ui/Button.tsx';
import { Icon } from '../ui/Icon.tsx';
import { Popover } from '../ui/Popover.tsx';
import { Switch } from '../ui/Switch.tsx';
import styles from './CornerControls.module.css';
import { InfoModal } from './InfoModal.tsx';

/**
 * Info and Settings, floating in the workspace's bottom-left corner so the top bar stays as
 * drawn. Settings opens upwards; Info opens a modal.
 */
export function CornerControls() {
  const [open, setOpen] = useState<'settings' | 'info' | null>(null);
  const settings = useSettings();
  const gear = useRef<HTMLButtonElement>(null);
  const labelId = useId();
  const hintId = useId();
  const close = () => {
    setOpen(null);
    gear.current?.focus();
  };

  return (
    <div className={styles.corner}>
      <button
        type="button"
        aria-label="How Tarkeeb works"
        title="How Tarkeeb works"
        className={buttonClass('secondary', true, styles.round)}
        onClick={() => setOpen('info')}
      >
        <Icon name="info" />
      </button>
      <span className={styles.anchor}>
        <button
          ref={gear}
          type="button"
          aria-label="Settings"
          aria-expanded={open === 'settings'}
          title="Settings"
          className={buttonClass('secondary', true, styles.round)}
          // Keep the popover's outside-click from closing it just before this click reopens it.
          onPointerDown={(e) => e.stopPropagation()}
          onClick={() => setOpen(open === 'settings' ? null : 'settings')}
        >
          <Icon name="settings" />
        </button>
        {open === 'settings' && (
          <Popover
            label="Settings"
            bottom={G.popoverGap + (gear.current?.offsetHeight ?? 0)}
            left={0}
            width={G.settingsPopover.width}
            caretX={(gear.current?.offsetWidth ?? 0) / 2}
            onClose={close}
          >
            <h2 className={styles.caption}>Settings</h2>
            <div className={styles.row}>
              <div className={styles.rowText}>
                <span id={labelId} className={styles.rowLabel}>
                  Suggestions
                </span>
                <span id={hintId} className={styles.rowHint}>
                  Suggest links as you label. You always decide.
                </span>
              </div>
              <Switch
                checked={settings.suggestions}
                onChange={(suggestions) => settings.set({ suggestions })}
                aria-labelledby={labelId}
                aria-describedby={hintId}
              />
            </div>
          </Popover>
        )}
      </span>
      {open === 'info' && <InfoModal onClose={() => setOpen(null)} />}
    </div>
  );
}
