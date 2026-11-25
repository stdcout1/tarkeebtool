import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { type CaseSpec, registry, type UserTerm } from '@tarkeeb/core';
import { type FormEvent, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { api } from '../app/api.ts';
import { lastSentence } from '../app/lastSentence.ts';
import shell from '../app/Shell.module.css';
import { Button, buttonClass } from '../ui/Button.tsx';
import { Icon } from '../ui/Icon.tsx';
import forms from '../vocab/forms.module.css';
import page from '../vocab/VocabPage.module.css';
import styles from './TermsPage.module.css';

type Kind = UserTerm['kind'];
const KINDS: { id: Kind; label: string; ar: string }[] = [
  { id: 'role', label: 'Role', ar: 'دور' },
  { id: 'cx', label: 'Construction', ar: 'تركيب' },
  { id: 'class', label: 'Class', ar: 'نوع' },
];
const CASES: { id: CaseSpec; ar: string; en: string }[] = [
  { id: 'rafa', ar: 'رفع', en: 'raf' },
  { id: 'nasb', ar: 'نصب', en: 'nasb' },
  { id: 'jarr', ar: 'جر', en: 'jarr' },
  { id: 'jazm', ar: 'جزم', en: 'jazm' },
  { id: 'none', ar: 'لا محل', en: 'none' },
  { id: 'follows', ar: 'تابع', en: 'follows what it follows' },
  { id: 'by_construction', ar: 'بحسب التركيب', en: 'by construction' },
];
const ROOT_CLASSES = ['class/ism', 'class/fiil', 'class/harf'];

/** English (or anything) → a slug for the id: lower-case Latin, digits, underscores. */
const slugify = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');

const blank = (kind: Kind, ar = ''): Draft => ({
  kind,
  ar,
  en: '',
  slug: '',
  family: registry.families[0]?.id ?? '',
  case: 'none',
  parents: [],
  parent: 'class/ism',
});
interface Draft {
  kind: Kind;
  ar: string;
  en: string;
  slug: string;
  family: string;
  case: CaseSpec;
  parents: string[];
  parent: string;
}

/**
 * My terms (spec §12 user overlays): roles, constructions and word classes the learner adds when
 * the registry has no name for what they see. They join the menus beside the built-in ones and are
 * marked "custom" by an advisory wherever they are used.
 */
export function TermsPage() {
  const qc = useQueryClient();
  const [params] = useSearchParams();
  const back = lastSentence();
  const terms = useQuery({ queryKey: ['terms'], queryFn: api.terms });
  const startKind = (params.get('kind') as Kind | null) ?? 'role';
  const [draft, setDraft] = useState<Draft>(() =>
    blank(KINDS.some((k) => k.id === startKind) ? startKind : 'role', params.get('ar') ?? ''),
  );
  const [editing, setEditing] = useState<string | null>(null);
  const set = (patch: Partial<Draft>) => setDraft((d) => ({ ...d, ...patch }));
  const slug = draft.slug || slugify(draft.en);
  const id = `user/${draft.kind}/${slug}`;

  const save = useMutation({
    mutationFn: () =>
      api.saveTerm({
        id,
        kind: draft.kind,
        ar: draft.ar.trim(),
        en: draft.en.trim() || null,
        ...(draft.kind === 'role'
          ? { family: draft.family, case: draft.case, parents: draft.parents }
          : {}),
        ...(draft.kind === 'class' ? { parent: draft.parent } : {}),
      }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['terms'] });
      setDraft(blank(draft.kind));
      setEditing(null);
    },
  });
  const remove = useMutation({
    mutationFn: (t: UserTerm) => api.deleteTerm(t.id),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ['terms'] }),
  });

  const edit = (t: UserTerm) => {
    setEditing(t.id);
    setDraft({
      kind: t.kind,
      ar: t.ar,
      en: t.en ?? '',
      slug: t.id.split('/')[2] ?? '',
      family: t.family ?? registry.families[0]?.id ?? '',
      case: t.case ?? 'none',
      parents: t.parents ?? [],
      parent: t.parent ?? 'class/ism',
    });
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (draft.ar.trim() && slug) save.mutate();
  };

  const constructions = [
    ...registry.constructions.filter((c) => c.kind !== 'text'),
    ...(terms.data ?? []).filter((t) => t.kind === 'cx'),
  ];

  return (
    <>
      <header className={page.bar}>
        <Link to={back?.href ?? '/'} className={buttonClass('toolbar', false, page.back)}>
          <Icon name="back" />
          {back ? `Back to sentence ${back.position}` : 'Back to the editor'}
        </Link>
        <div className={page.titleBlock}>
          <span className={page.bookTitle}>{back?.bookTitle ?? 'Tarkeeb'}</span>
          <h1 className={page.pageTitle}>My terms</h1>
        </div>
        <div className={page.tools} />
      </header>
      <main className={`${shell.workspace} m-fade`}>
        <div className={page.page}>
          <div className={page.layout}>
            <section aria-label="Custom terms" className={`${page.listCard} ${styles.list}`}>
              {terms.error ? (
                <p className={shell.message}>Could not load your terms: {terms.error.message}</p>
              ) : (terms.data ?? []).length === 0 ? (
                <p className={styles.empty}>
                  No custom terms yet. Add one when the registry has no name for what you see; it
                  joins the menus and is marked as custom wherever you use it.
                </p>
              ) : (
                KINDS.map((k) => {
                  const rows = (terms.data ?? []).filter((t) => t.kind === k.id);
                  if (!rows.length) return null;
                  return (
                    <div key={k.id} className={styles.group}>
                      <h2 className={page.kind}>
                        {k.label} <span className={page.kindAr}>{k.ar}</span>
                      </h2>
                      <ul className={styles.rows}>
                        {rows.map((t) => (
                          <li key={t.id} className={styles.row}>
                            <span lang="ar" className={styles.ar}>
                              {t.ar}
                            </span>
                            <span className={styles.en}>{t.en}</span>
                            <code className={styles.id}>{t.id}</code>
                            <Button variant="text" onClick={() => edit(t)}>
                              Edit
                            </Button>
                            <Button
                              variant="text"
                              aria-label={`Delete ${t.ar}`}
                              onClick={() => remove.mutate(t)}
                            >
                              Delete
                            </Button>
                          </li>
                        ))}
                      </ul>
                    </div>
                  );
                })
              )}
            </section>

            <form className={page.panel} onSubmit={submit} aria-label="Term">
              <div className={page.panelHead}>
                <div className={page.panelTitleBlock}>
                  <span className={page.kind}>{editing ? 'Edit term' : 'New term'}</span>
                </div>
              </div>
              <fieldset className={`${forms.segmented} ${styles.kinds}`}>
                <legend className="visually-hidden">Kind</legend>
                {KINDS.map((k) => (
                  <button
                    key={k.id}
                    type="button"
                    className={`${forms.segment} m-state`}
                    aria-pressed={draft.kind === k.id}
                    disabled={!!editing}
                    onClick={() => set({ kind: k.id })}
                  >
                    {k.label} <span className={forms.segmentAr}>{k.ar}</span>
                  </button>
                ))}
              </fieldset>
              <label className={forms.field}>
                <span className={forms.label}>Arabic name</span>
                <input
                  className={forms.input}
                  lang="ar"
                  dir="rtl"
                  required
                  value={draft.ar}
                  onChange={(e) => set({ ar: e.target.value })}
                />
              </label>
              <label className={forms.field}>
                <span className={forms.label}>English</span>
                <input
                  className={forms.input}
                  value={draft.en}
                  placeholder="e.g. sworn-by noun"
                  onChange={(e) => set({ en: e.target.value })}
                />
              </label>
              <label className={forms.field}>
                <span className={forms.label}>Id</span>
                <span className={forms.help}>
                  <code>user/{draft.kind}/</code>
                </span>
                <input
                  className={forms.input}
                  value={draft.slug || slugify(draft.en)}
                  disabled={!!editing}
                  pattern="[a-z0-9_]+"
                  placeholder="from the English"
                  onChange={(e) => set({ slug: slugify(e.target.value) })}
                />
              </label>

              {draft.kind === 'role' && (
                <>
                  <label className={forms.field}>
                    <span className={forms.label}>Family</span>
                    <select
                      className={forms.input}
                      value={draft.family}
                      onChange={(e) => set({ family: e.target.value })}
                    >
                      {registry.families.map((f) => (
                        <option key={f.id} value={f.id}>
                          {f.ar}
                          {f.en ? ` · ${f.en}` : ''}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className={forms.field}>
                    <span className={forms.label}>Case (position)</span>
                    <select
                      className={forms.input}
                      value={draft.case}
                      onChange={(e) => set({ case: e.target.value as CaseSpec })}
                    >
                      {CASES.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.ar} · {c.en}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className={forms.field}>
                    <span className={forms.label}>A part of (optional)</span>
                    <span className={forms.help}>
                      Constructions that offer it under "fits here"; it is always found by search.
                    </span>
                    <select
                      className={forms.input}
                      value=""
                      onChange={(e) =>
                        e.target.value &&
                        set({ parents: [...new Set([...draft.parents, e.target.value])] })
                      }
                    >
                      <option value="">Add a construction…</option>
                      {constructions.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.ar}
                        </option>
                      ))}
                    </select>
                  </label>
                  {draft.parents.length > 0 && (
                    <ul className={styles.chips} aria-label="A part of">
                      {draft.parents.map((p) => (
                        <li key={p}>
                          <button
                            type="button"
                            lang="ar"
                            className={`${styles.chip} m-state m-press`}
                            aria-label={`Remove ${constructions.find((c) => c.id === p)?.ar ?? p}`}
                            onClick={() => set({ parents: draft.parents.filter((x) => x !== p) })}
                          >
                            {constructions.find((c) => c.id === p)?.ar ?? p}
                            <Icon name="close" size={12} />
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </>
              )}

              {draft.kind === 'class' && (
                <label className={forms.field}>
                  <span className={forms.label}>Under</span>
                  <select
                    className={forms.input}
                    value={draft.parent}
                    onChange={(e) => set({ parent: e.target.value })}
                  >
                    {registry.classes
                      .filter((c) => !c.id.startsWith('user/'))
                      .map((c) => (
                        <option key={c.id} value={c.id}>
                          {ROOT_CLASSES.includes(c.id) ? c.ar : `  ${c.ar}`}
                        </option>
                      ))}
                  </select>
                </label>
              )}

              {save.error && <p className={page.error}>{save.error.message}</p>}
              <div className={page.panelFoot}>
                {editing ? (
                  <Button
                    variant="text"
                    onClick={() => {
                      setEditing(null);
                      setDraft(blank(draft.kind));
                    }}
                  >
                    Cancel
                  </Button>
                ) : (
                  <span />
                )}
                <Button
                  type="submit"
                  variant="primary"
                  disabled={!draft.ar.trim() || !slug || save.isPending}
                >
                  {editing ? 'Save term' : 'Add term'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      </main>
    </>
  );
}
