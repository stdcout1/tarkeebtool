import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  type Bank,
  draftIsm,
  draftParticle,
  draftVerb,
  type IsmEntry,
  type ParticleEntry,
  type Segment,
  setNote,
  typeLabel,
  type VerbEntry,
} from '@tarkeeb/core';
import { useEffect, useState } from 'react';
import { api, BANK_SLUG } from '../app/api.ts';
import { Button } from '../ui/Button.tsx';
import { Chip } from '../ui/Chip.tsx';
import { cleanEntry, IsmForm, ParticleForm, VerbForm } from '../vocab/forms.tsx';
import styles from './NotesCard.module.css';
import { useDoc } from './store.ts';

const BANK_NAME: Record<Bank, string> = { ism: 'Isms', fil: 'Verbs', harf: 'Particles' };
type Draft = IsmEntry | VerbEntry | ParticleEntry;

const draftFor = (bank: Bank, s: Segment): Draft =>
  bank === 'ism' ? draftIsm(s) : bank === 'fil' ? draftVerb(s) : draftParticle(s);

/** Notes for the selected part, filed into the bank that matches its type (Notes frame). */
export function NotesCard({ segment }: { segment: Segment & { type: Bank } }) {
  const bank = segment.type;
  const slug = BANK_SLUG[bank];
  const sentenceId = useDoc((s) => s.sentenceId);
  const note = useDoc((s) => s.analysis?.notes[segment.id]);
  const apply = useDoc((s) => s.apply);
  const qc = useQueryClient();

  const existing = useQuery({
    queryKey: ['vocab', slug, note?.entryId],
    queryFn: () => api.vocabEntry(slug, note?.entryId as string),
    enabled: note !== undefined && note.bank === bank,
  });

  const [draft, setDraft] = useState<Draft>(() => draftFor(bank, segment));
  const [saved, setSaved] = useState(false);

  // Start from the stored entry when the part is already in the bank — once, so a refetch
  // after our own save doesn't overwrite what is on screen. (The card is keyed by part.)
  const [loadedId, setLoadedId] = useState<string | null>(null);
  useEffect(() => {
    if (existing.data && existing.data.id !== loadedId) {
      setDraft(existing.data.entry);
      setLoadedId(existing.data.id);
    }
  }, [existing.data, loadedId]);

  const save = useMutation({
    mutationFn: async () => {
      if (!sentenceId) throw new Error('Open a sentence from a book to save words.');
      const entry = cleanEntry(draft);
      const occurrence = { sentenceId, segmentId: segment.id };
      return note && note.bank === bank
        ? api.updateVocab(slug, note.entryId, entry as never, occurrence)
        : api.createVocab(slug, entry as never, occurrence);
    },
    onSuccess: ({ id }) => {
      setLoadedId(id);
      apply((a) => setNote(a, segment.id, { bank, entryId: id }));
      void qc.invalidateQueries({ queryKey: ['vocab'] });
      setSaved(true);
    },
  });

  const change = (d: Draft) => {
    setDraft(d);
    setSaved(false);
  };

  return (
    <section aria-label={`Notes for ${segment.text}`} className={styles.card}>
      <div className={styles.header}>
        <div className={styles.titleBlock}>
          <span className={styles.caption}>Notes</span>
          <div className={styles.titleRow}>
            <h2 lang="ar" className={styles.title}>
              {segment.text}
            </h2>
            <Chip kind="type">{typeLabel(segment.type, segment.pos)}</Chip>
            <span className={styles.meta}>
              {note ? `In the ${BANK_NAME[bank]} bank` : `Files to the ${BANK_NAME[bank]} bank`}
            </span>
          </div>
        </div>
        <div className={styles.actions}>
          {save.error && (
            <span role="alert" className={styles.error}>
              {save.error.message}
            </span>
          )}
          {saved && !save.isPending && (
            <span role="status" className={styles.meta}>
              Saved
            </span>
          )}
          <Button
            variant="primary"
            disabled={save.isPending || !sentenceId}
            title={sentenceId ? undefined : 'Previews are read-only'}
            onClick={() => save.mutate()}
          >
            {save.isPending ? 'Saving…' : 'Save to vocab bank'}
          </Button>
        </div>
      </div>

      {bank === 'ism' && <IsmForm value={draft as IsmEntry} onChange={change} />}
      {bank === 'fil' && <VerbForm value={draft as VerbEntry} onChange={change} />}
      {bank === 'harf' && <ParticleForm value={draft as ParticleEntry} onChange={change} />}
    </section>
  );
}
