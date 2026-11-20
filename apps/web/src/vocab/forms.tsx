import {
  complexForms,
  type IsmEntry,
  type ParticleEntry,
  simplePatterns,
  suggestPattern,
  type VerbEntry,
} from '@tarkeeb/core';
import { type ReactNode, useEffect, useId, useRef } from 'react';
import { Icon } from '../ui/Icon.tsx';
import styles from './forms.module.css';

type Layout = 'card' | 'panel';
const formClass = (layout: Layout) => `${styles.form} ${layout === 'panel' ? styles.panel : ''}`;

function Label({
  htmlFor,
  children,
  ar,
  quiet,
}: {
  htmlFor?: string;
  children: ReactNode;
  ar?: string;
  quiet?: boolean;
}) {
  const body = (
    <>
      {children}
      {ar && (
        <>
          {' '}
          <span lang="ar" className={styles.labelAr}>
            {ar}
          </span>
        </>
      )}
    </>
  );
  const cls = `${styles.label} ${quiet ? styles.labelQuiet : ''}`;
  return htmlFor ? (
    <label htmlFor={htmlFor} className={cls}>
      {body}
    </label>
  ) : (
    <span className={cls}>{body}</span>
  );
}

function TextField(props: {
  label: string;
  ar?: string;
  value: string;
  onChange: (v: string) => void;
  arabic?: boolean;
  large?: boolean;
  help?: ReactNode;
}) {
  const id = useId();
  return (
    <div className={styles.field}>
      <Label htmlFor={id} ar={props.ar}>
        {props.label}
      </Label>
      {props.help && <p className={styles.help}>{props.help}</p>}
      <input
        id={id}
        type="text"
        lang={props.arabic ? 'ar' : undefined}
        dir={props.arabic ? 'rtl' : undefined}
        className={`${styles.input} ${props.large ? styles.inputLarge : ''}`}
        value={props.value}
        onChange={(e) => props.onChange(e.target.value)}
      />
    </div>
  );
}

/** A list of Arabic words (plurals, masdars): one input each, remove, add another. */
function WordList(props: {
  label: string;
  ar: string;
  values: string[];
  onChange: (v: string[]) => void;
  addLabel: (count: number) => string;
  quiet?: boolean;
  /** The first input sits beside a dashed "+" square instead of an add row (Notes frame). */
  compact?: boolean;
}) {
  const id = useId();
  const set = (i: number, v: string) =>
    props.onChange(props.values.map((x, j) => (j === i ? v : x)));
  const remove = (i: number) => props.onChange(props.values.filter((_, j) => j !== i));
  const add = () => props.onChange([...props.values, '']);
  const values = props.compact && props.values.length === 0 ? [''] : props.values;
  return (
    <div className={styles.field}>
      <Label htmlFor={`${id}-0`} ar={props.ar} quiet={props.quiet}>
        {props.label}
      </Label>
      {values.map((v, i) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: list items are positional.
        <div key={i} className={styles.row}>
          <input
            id={`${id}-${i}`}
            type="text"
            lang="ar"
            dir="rtl"
            className={styles.input}
            value={v}
            onChange={(e) =>
              props.compact && props.values.length === 0
                ? props.onChange([e.target.value])
                : set(i, e.target.value)
            }
          />
          {props.compact && i === values.length - 1 ? (
            <button
              type="button"
              className={`${styles.square} ${styles.dashed}`}
              aria-label={props.addLabel(values.length)}
              onClick={add}
            >
              <Icon name="plus" />
            </button>
          ) : (
            <button
              type="button"
              className={styles.square}
              aria-label={`Remove ${props.label.toLowerCase()} ${v}`}
              onClick={() => remove(i)}
            >
              <Icon name="close" />
            </button>
          )}
        </div>
      ))}
      {!props.compact && (
        <button type="button" className={styles.addRow} onClick={add}>
          <Icon name="plus" />
          {props.addLabel(props.values.length)}
        </button>
      )}
    </div>
  );
}

/** Root letters: one box each, 3 or 4. */
function RootField({ value, onChange }: { value: string[]; onChange: (v: string[]) => void }) {
  const boxes = value.length >= 3 ? value : [...value, ...Array(3 - value.length).fill('')];
  const set = (i: number, v: string) => {
    const next = boxes.map((x, j) => (j === i ? v.trim().slice(-1) : x));
    onChange(next.every((x) => !x) ? [] : next);
  };
  return (
    <fieldset className={styles.field}>
      <legend className={styles.label}>
        Root{' '}
        <span lang="ar" className={styles.labelAr}>
          الجذر
        </span>
      </legend>
      <div dir="rtl" className={styles.row}>
        {boxes.map((l, i) => (
          <input
            // biome-ignore lint/suspicious/noArrayIndexKey: root letters are positional.
            key={i}
            type="text"
            lang="ar"
            aria-label={`Root letter ${i + 1}`}
            className={styles.letter}
            value={l}
            onChange={(e) => set(i, e.target.value)}
          />
        ))}
        {boxes.length < 4 && (
          <button
            type="button"
            className={`${styles.square} ${styles.dashed}`}
            aria-label="Add a fourth root letter"
            onClick={() => onChange([...boxes, ''])}
          >
            <Icon name="plus" />
          </button>
        )}
      </div>
    </fieldset>
  );
}

function NoteField({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const id = useId();
  return (
    <div className={styles.field}>
      <Label htmlFor={id}>Note</Label>
      <textarea
        id={id}
        rows={3}
        className={styles.textarea}
        placeholder="Anything else to remember about this word"
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
    </div>
  );
}

export function IsmForm({
  value,
  onChange,
  layout = 'card',
  showSingular = true,
}: {
  value: IsmEntry;
  onChange: (v: IsmEntry) => void;
  layout?: Layout;
  showSingular?: boolean;
}) {
  const set = <K extends keyof IsmEntry>(k: K, v: IsmEntry[K]) => onChange({ ...value, [k]: v });
  return (
    <div className={formClass(layout)}>
      {showSingular && (
        <section className={styles.section}>
          {layout === 'card' && <h3 className={styles.heading}>Forms of the ism</h3>}
          <div className={styles.grid}>
            <TextField
              label="Singular"
              ar="المفرد"
              arabic
              value={value.singular}
              onChange={(v) => set('singular', v)}
            />
          </div>
        </section>
      )}
      <fieldset className={styles.field} style={{ gap: 'var(--space-md)' }}>
        <legend className={styles.label}>
          Plural{' '}
          <span lang="ar" className={styles.labelAr}>
            الجمع
          </span>
        </legend>
        <p className={styles.help}>Add a sound plural, a broken plural, or both.</p>
        <div
          className={layout === 'card' ? styles.grid : styles.form}
          style={{ gap: 'var(--space-md)' }}
        >
          <WordList
            label="Sound"
            ar="جمع سالم"
            quiet
            values={value.soundPlurals}
            onChange={(v) => set('soundPlurals', v)}
            addLabel={(n) => (n ? 'Add another sound plural' : 'Add sound plural')}
          />
          <WordList
            label="Broken"
            ar="جمع تكسير"
            quiet
            values={value.brokenPlurals}
            onChange={(v) => set('brokenPlurals', v)}
            addLabel={(n) => (n ? 'Add another broken plural' : 'Add broken plural')}
          />
        </div>
      </fieldset>
      <section className={styles.section}>
        {layout === 'card' && <h3 className={styles.heading}>Root and meaning</h3>}
        <div className={styles.grid}>
          {layout === 'card' && <RootField value={value.root} onChange={(v) => set('root', v)} />}
          <TextField label="English" value={value.english} onChange={(v) => set('english', v)} />
          {layout === 'panel' && <RootField value={value.root} onChange={(v) => set('root', v)} />}
        </div>
      </section>
      {layout === 'card' && <NoteField value={value.note ?? ''} onChange={(v) => set('note', v)} />}
    </div>
  );
}

export function VerbForm({
  value,
  onChange,
  layout = 'card',
}: {
  value: VerbEntry;
  onChange: (v: VerbEntry) => void;
  layout?: Layout;
}) {
  const name = useId();
  const touched = useRef(false);
  const set = (patch: Partial<VerbEntry>) => onChange({ ...value, ...patch } as VerbEntry);
  const suggested = suggestPattern(value.past, value.present);

  // Follow the vowels until the learner picks a pattern themselves.
  useEffect(() => {
    if (
      !touched.current &&
      suggested &&
      value.formKind === 'simple' &&
      value.simplePattern !== suggested
    ) {
      onChange({ ...value, simplePattern: suggested });
    }
  }, [suggested, value, onChange]);

  const pick = (patch: Partial<VerbEntry>) => {
    touched.current = true;
    set(patch);
  };

  return (
    <div className={formClass(layout)}>
      <section className={styles.section}>
        <h3 className={styles.heading}>Forms of the verb</h3>
        <div className={styles.grid}>
          <TextField
            label="Past"
            ar="الماضي"
            arabic
            value={value.past}
            onChange={(v) => set({ past: v })}
          />
          <TextField
            label="Present / future"
            ar="المضارع"
            arabic
            value={value.present}
            onChange={(v) => set({ present: v })}
          />
          <WordList
            label="Source noun"
            ar="المصدر"
            compact
            values={value.masdars}
            onChange={(v) => set({ masdars: v })}
            addLabel={() => 'Add another source noun'}
          />
        </div>
      </section>

      <section className={styles.section}>
        <h3 className={styles.heading}>Root and meaning</h3>
        <div className={styles.grid}>
          <RootField value={value.root} onChange={(v) => set({ root: v })} />
          <TextField label="English" value={value.english} onChange={(v) => set({ english: v })} />
        </div>
      </section>

      <section className={styles.section}>
        <h3 className={styles.heading}>Pattern</h3>
        <div className={styles.patternBar}>
          <fieldset className={styles.segmented}>
            <legend className="visually-hidden">Simple or complex verb</legend>
            <button
              type="button"
              className={styles.segment}
              aria-pressed={value.formKind === 'simple'}
              onClick={() =>
                pick({ formKind: 'simple', simplePattern: suggested ?? 1 } as Partial<VerbEntry>)
              }
            >
              Simple{' '}
              <span lang="ar" className={styles.segmentAr}>
                ثلاثي مجرد
              </span>
            </button>
            <button
              type="button"
              className={styles.segment}
              aria-pressed={value.formKind === 'complex'}
              onClick={() => pick({ formKind: 'complex', complexForm: 2 } as Partial<VerbEntry>)}
            >
              Complex{' '}
              <span lang="ar" className={styles.segmentAr}>
                مزيد
              </span>
            </button>
          </fieldset>
          {value.formKind === 'simple' && suggested && (
            <span className={styles.suggestion}>
              Suggested from the vowels of{' '}
              <span lang="ar" className={styles.suggestionAr}>
                {value.past}
              </span>{' '}
              and{' '}
              <span lang="ar" className={styles.suggestionAr}>
                {value.present}
              </span>
            </span>
          )}
        </div>
        <div dir="rtl" className={styles.patterns}>
          {value.formKind === 'simple'
            ? simplePatterns.map((p) => (
                <label key={p.n} className={styles.pattern}>
                  <input
                    type="radio"
                    name={name}
                    className="visually-hidden"
                    checked={value.simplePattern === p.n}
                    onChange={() => pick({ simplePattern: p.n } as Partial<VerbEntry>)}
                  />
                  {value.simplePattern === p.n && (
                    <Icon name="check" className={styles.patternCheck} />
                  )}
                  <span lang="ar" className={styles.patternMain}>
                    {p.example}
                  </span>
                  <span lang="ar" className={styles.patternSub}>
                    {p.pattern}
                  </span>
                </label>
              ))
            : complexForms.map((f) => (
                <label key={f.n} className={styles.pattern}>
                  <input
                    type="radio"
                    name={name}
                    className="visually-hidden"
                    checked={value.formKind === 'complex' && value.complexForm === f.n}
                    onChange={() => pick({ complexForm: f.n } as Partial<VerbEntry>)}
                  />
                  {value.formKind === 'complex' && value.complexForm === f.n && (
                    <Icon name="check" className={styles.patternCheck} />
                  )}
                  <span lang="ar" className={styles.patternMain}>
                    {f.pattern}
                  </span>
                  <span dir="ltr" className={styles.roman}>
                    Form {f.roman}
                  </span>
                </label>
              ))}
        </div>
      </section>

      <NoteField value={value.note ?? ''} onChange={(v) => set({ note: v })} />
    </div>
  );
}

export function ParticleForm({
  value,
  onChange,
  layout = 'card',
}: {
  value: ParticleEntry;
  onChange: (v: ParticleEntry) => void;
  layout?: Layout;
}) {
  const set = <K extends keyof ParticleEntry>(k: K, v: ParticleEntry[K]) =>
    onChange({ ...value, [k]: v });
  return (
    <div className={formClass(layout)}>
      <TextField
        label="Particle"
        ar="الحرف"
        arabic
        large
        value={value.particle}
        onChange={(v) => set('particle', v)}
        help={
          <>
            A whole word, or a single letter such as{' '}
            <span lang="ar" className={styles.inlineAr}>
              بِ
            </span>{' '}
            or{' '}
            <span lang="ar" className={styles.inlineAr}>
              وَ
            </span>
          </>
        }
      />
      <TextField label="Meaning" value={value.meaning} onChange={(v) => set('meaning', v)} />
      {layout === 'card' && <NoteField value={value.note ?? ''} onChange={(v) => set('note', v)} />}
    </div>
  );
}

/** Drop empty list items before saving. */
export function cleanEntry<T extends object>(entry: T): T {
  const out = { ...entry } as Record<string, unknown>;
  for (const [k, v] of Object.entries(out)) {
    if (Array.isArray(v))
      out[k] = v.map((x) => (typeof x === 'string' ? x.trim() : x)).filter(Boolean);
    if (k === 'note' && typeof v === 'string' && !v.trim()) delete out[k];
  }
  return out as T;
}
