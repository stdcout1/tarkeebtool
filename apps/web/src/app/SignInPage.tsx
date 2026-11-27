import { useMutation } from '@tanstack/react-query';
import { type FormEvent, useId, useState } from 'react';
import { Button } from '../ui/Button.tsx';
import forms from '../vocab/forms.module.css';
import { api } from './api.ts';
import { signedIn } from './auth.ts';
import shell from './Shell.module.css';
import styles from './SignInPage.module.css';

type Mode = 'sign-in' | 'sign-up';
const MODES: { id: Mode; label: string }[] = [
  { id: 'sign-in', label: 'Sign in' },
  { id: 'sign-up', label: 'Create account' },
];

/**
 * Shown on any address while no one is signed in; once signed in, that address opens. Each
 * learner has their own analyses, notes, vocab bank and custom terms; books are shared.
 */
export function SignInPage() {
  const [mode, setMode] = useState<Mode>('sign-in');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const usernameHint = useId();
  const passwordHint = useId();
  const signUp = mode === 'sign-up';

  const submit = useMutation({
    mutationFn: () =>
      signUp ? api.signUp(username.trim(), password) : api.signIn(username.trim(), password),
    onSuccess: ({ user }) => signedIn(user),
  });

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!submit.isPending) submit.mutate();
  };
  const switchTo = (next: Mode) => {
    setMode(next);
    submit.reset();
  };
  const label = MODES.find((m) => m.id === mode)?.label;

  return (
    <main className={`${shell.workspace} ${styles.page} m-fade`}>
      <div className={styles.card}>
        <h1 className={styles.brand}>
          <span lang="ar" dir="rtl" className={styles.brandAr}>
            تركيب
          </span>
          <span className={styles.brandEn}>Tarkeeb</span>
        </h1>

        <fieldset className={`${forms.segmented} ${styles.modes}`}>
          <legend className="visually-hidden">Account</legend>
          {MODES.map((m) => (
            <button
              key={m.id}
              type="button"
              className={`${forms.segment} ${styles.mode} m-state`}
              aria-pressed={mode === m.id}
              onClick={() => switchTo(m.id)}
            >
              {m.label}
            </button>
          ))}
        </fieldset>

        <form className={styles.form} aria-label={label} onSubmit={onSubmit}>
          <label className={forms.field}>
            <span className={forms.label}>Username</span>
            <input
              className={forms.input}
              name="username"
              autoComplete="username"
              autoCapitalize="none"
              spellCheck={false}
              required
              minLength={signUp ? 3 : undefined}
              maxLength={signUp ? 32 : undefined}
              aria-describedby={signUp ? usernameHint : undefined}
              value={username}
              onChange={(e) => setUsername(e.target.value)}
            />
            {signUp && (
              <span id={usernameHint} className={forms.help}>
                Letters, digits and _ . - only.
              </span>
            )}
          </label>
          <label className={forms.field}>
            <span className={forms.label}>Password</span>
            <input
              className={forms.input}
              type="password"
              name="password"
              autoComplete={signUp ? 'new-password' : 'current-password'}
              required
              minLength={signUp ? 8 : undefined}
              aria-describedby={signUp ? passwordHint : undefined}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
            {signUp && (
              <span id={passwordHint} className={forms.help}>
                At least 8 characters.
              </span>
            )}
          </label>

          {submit.error && (
            <p role="alert" className={styles.error}>
              {submit.error.message}
            </p>
          )}
          <Button
            type="submit"
            variant="primary"
            className={styles.submit}
            disabled={submit.isPending}
          >
            {submit.isPending ? (signUp ? 'Creating account…' : 'Signing in…') : label}
          </Button>
        </form>

        <p className={styles.note}>
          Your analyses, notes, vocab bank and terms are kept under your account. Books are shared.
        </p>
      </div>
    </main>
  );
}
