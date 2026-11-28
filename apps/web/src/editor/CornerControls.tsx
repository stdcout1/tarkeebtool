import { G } from '@tarkeeb/core';
import { useId, useRef, useState } from 'react';
import { Link } from 'react-router';
import { signOut, useAccount } from '../app/auth.ts';
import { useSettings } from '../app/settings.ts';
import { Button, buttonClass } from '../ui/Button.tsx';
import { usePhone } from '../ui/breakpoints.ts';
import { Icon } from '../ui/Icon.tsx';
import { DUR, usePresence, useReducedMotion } from '../ui/motion.ts';
import { Popover } from '../ui/Popover.tsx';
import { Switch } from '../ui/Switch.tsx';
import styles from './CornerControls.module.css';
import { InfoModal } from './InfoModal.tsx';

/**
 * Library, Info and Settings, floating in the workspace's bottom-left corner so the top bar stays
 * as drawn. Settings opens upwards; Info opens a modal. Not drawn on a phone: they live in ⋯
 * (docs/HANDOFF-mobile.md §3a).
 */
export function CornerControls() {
  const [open, setOpen] = useState<'settings' | 'info' | null>(null);
  const phone = usePhone();
  const reduced = useReducedMotion();
  // Both play their exit before unmounting (§5d rows 23 and 25).
  const settingsP = usePresence(open === 'settings', reduced ? 0 : DUR.fast);
  const infoP = usePresence(open === 'info', reduced ? 0 : DUR.normal);
  const gear = useRef<HTMLButtonElement>(null);
  const close = () => {
    setOpen(null);
    gear.current?.focus();
  };

  if (phone) return null;
  return (
    <div className={styles.corner}>
      <Link
        to="/"
        aria-label="Library"
        title="Library"
        className={buttonClass('secondary', true, styles.round)}
      >
        <Icon name="library" />
      </Link>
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
        {settingsP.mounted && (
          <Popover
            state={settingsP.state}
            label="Settings"
            bottom={G.popoverGap + (gear.current?.offsetHeight ?? 0)}
            left={0}
            width={G.settingsPopover.width}
            caretX={(gear.current?.offsetWidth ?? 0) / 2}
            onClose={close}
          >
            <SettingsPanel />
          </Popover>
        )}
      </span>
      {infoP.mounted && <InfoModal state={infoP.state} onClose={() => setOpen(null)} />}
    </div>
  );
}

/**
 * The settings: the Suggestions switch, My terms and, set apart, the account. In the Settings
 * popover above the gear, and in ⋯ on a phone (without its caption: the menu names it).
 */
export function SettingsPanel({ caption = true }: { caption?: boolean }) {
  const settings = useSettings();
  const { account } = useAccount();
  const labelId = useId();
  const hintId = useId();
  return (
    <>
      {caption && <h2 className={styles.caption}>Settings</h2>}
      <div className={styles.row}>
        <div className={styles.rowText}>
          <span id={labelId} className={styles.rowLabel}>
            Suggestions
          </span>
          <span id={hintId} className={styles.rowHint}>
            Suggest مقدم / مؤخر where the word order differs from the construction’s. You always
            decide.
          </span>
        </div>
        <Switch
          checked={settings.suggestions}
          onChange={(suggestions) => settings.set({ suggestions })}
          aria-labelledby={labelId}
          aria-describedby={hintId}
        />
      </div>
      <div className={styles.row}>
        <div className={styles.rowText}>
          <span className={styles.rowLabel}>My terms</span>
          <span className={styles.rowHint}>
            Your own roles, constructions and word classes, for what the registry has no name for.
          </span>
        </div>
        <Link to="/terms" className={buttonClass('secondary')}>
          Open
        </Link>
      </div>
      <div className={`${styles.row} ${styles.account}`}>
        <div className={styles.rowText}>
          <span className={styles.rowLabel}>{account?.username}</span>
          <span className={styles.rowHint}>
            Signed in. Your analyses, notes, vocab bank and terms are kept under this account.
          </span>
        </div>
        <Button className={styles.rowAction} onClick={() => void signOut()}>
          Sign out
        </Button>
      </div>
    </>
  );
}
