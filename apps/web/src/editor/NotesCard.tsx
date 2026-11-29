import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  type Bank,
  blankEntry,
  classOf,
  type IsmEntry,
  type Part,
  type ParticleEntry,
  type VerbEntry,
} from '@tarkeeb/core';
import { useEffect, useRef, useState } from 'react';
import { api, BANK_SLUG } from '../app/api.ts';
import { Button } from '../ui/Button.tsx';
import { Chip } from '../ui/Chip.tsx';
import { giveBack, panelEscape, useOpener } from '../ui/focus.ts';
import { Sheet, SheetFooter, SheetHead, SheetScroll, sheetPanel } from '../ui/Sheet.tsx';
import { cleanEntry, IsmForm, ParticleForm, VerbForm } from '../vocab/forms.tsx';
import type { CardSheet } from './Inspector.tsx';
import styles from './NotesCard.module.css';
import { useDoc, useUi } from './store.ts';
import { focusHome } from './vimRuntime.ts';

const BANK_NAME: Record<Bank, string> = { ism: 'Isms', fil: 'Verbs', harf: 'Particles' };
type Draft = IsmEntry | VerbEntry | ParticleEntry;

/** The bank a part's notes go to: by the root of its word class. */
export const bankOf = (p: Part): Bank | undefined =>
  p.type === 'ism' ? 'ism' : p.type === 'fiil' ? 'fil' : p.type === 'harf' ? 'harf' : undefined;

/**
 * Notes for the selected part, filed into the bank that matches its type (Notes frame). The link
 * between the part and its entry lives beside the analysis (vocab_occurrences), not inside it. On
 * a phone (`sheet`) it is a full-height modal sheet in one column, Save to vocab bank pinned at
 * its bottom, above the keyboard when it is up (mobile §2b.1, §4j, frame MobNotes).
 */
export function NotesCard({ part, bank, sheet }: { part: Part; bank: Bank; sheet?: CardSheet }) {
  const slug = BANK_SLUG[bank];
  const sentenceId = useDoc((s) => s.sentenceId);
  const note = useDoc((s) => s.vocab[part.id]);
  const segment = { id: part.id, text: part.text };
  const qc = useQueryClient();

  const existing = useQuery({
    queryKey: ['vocab', slug, note?.entryId],
    queryFn: () => api.vocabEntry(slug, note?.entryId as string),
    enabled: note !== undefined && note.bank === bank,
  });

  const [draft, setDraft] = useState<Draft>(() => blankEntry(bank, segment.text));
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
      const occurrence = { sentenceId, nodeId: part.id };
      return note && note.bank === bank
        ? api.updateVocab(slug, note.entryId, entry as never, occurrence)
        : api.createVocab(slug, entry as never, occurrence);
    },
    onSuccess: ({ id }) => {
      setLoadedId(id);
      const { vocab, setVocab } = useDoc.getState();
      setVocab({ ...vocab, [part.id]: { bank, entryId: id } });
      void qc.invalidateQueries({ queryKey: ['vocab'] });
      setSaved(true);
    },
  });

  const change = (d: Draft) => {
    setDraft(d);
    setSaved(false);
  };

  // Esc leaves a field, then closes the card; focus goes back to what opened it (the toolbar's
  // Notes, or the cursor for `m`). With focus inside, the editor's single keys don't fire.
  const opener = useOpener();
  const root = useRef<HTMLElement>(null);
  const close = () => {
    useUi.getState().toggleNotes(false);
    giveBack(opener, focusHome);
  };

  const where = note ? `In the ${BANK_NAME[bank]} bank` : `Files to the ${BANK_NAME[bank]} bank`;
  const chip = <Chip kind="type">{classOf(part.wordClass)?.ar ?? ''}</Chip>;
  const status = (
    <>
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
    </>
  );
  const saveButton = (
    <Button
      variant="primary"
      className={sheet ? styles.save : undefined}
      disabled={save.isPending || !sentenceId}
      title={sentenceId ? undefined : 'Previews are read-only'}
      onClick={() => save.mutate()}
    >
      {save.isPending ? 'Saving…' : 'Save to vocab bank'}
    </Button>
  );
  const form = (
    <>
      {bank === 'ism' && <IsmForm value={draft as IsmEntry} onChange={change} />}
      {bank === 'fil' && <VerbForm value={draft as VerbEntry} onChange={change} />}
      {bank === 'harf' && <ParticleForm value={draft as ParticleEntry} onChange={change} />}
    </>
  );

  if (sheet) {
    return (
      <Sheet
        modal
        full
        side={sheet.side}
        state={sheet.state}
        label={`Notes for ${segment.text}`}
        onDismiss={close}
      >
        {/* biome-ignore lint/a11y/noStaticElementInteractions: Esc in a field leaves it, then closes the card (panelEscape); the sheet around it is the dialog. */}
        <section
          ref={root}
          className={sheetPanel}
          tabIndex={-1}
          data-own-keys=""
          onKeyDown={(e) => panelEscape(e, root.current, close)}
        >
          <SheetHead
            kicker="Notes"
            title={segment.text}
            aside={chip}
            closeLabel="Close the notes"
            onClose={close}
          />
          <SheetScroll>
            <p className={styles.meta}>{where}.</p>
            {form}
          </SheetScroll>
          <SheetFooter>
            {status}
            {saveButton}
          </SheetFooter>
        </section>
      </Sheet>
    );
  }

  return (
    <section
      ref={root}
      aria-label={`Notes for ${segment.text}`}
      className={styles.card}
      tabIndex={-1}
      data-own-keys=""
      onKeyDown={(e) => panelEscape(e, root.current, close)}
    >
      <div className={styles.header}>
        <div className={styles.titleBlock}>
          <span className={styles.caption}>Notes</span>
          <div className={styles.titleRow}>
            <h2 lang="ar" className={styles.title}>
              {segment.text}
            </h2>
            {chip}
            <span className={styles.meta}>{where}</span>
          </div>
        </div>
        <div className={styles.actions}>
          {status}
          {saveButton}
        </div>
      </div>

      {form}
    </section>
  );
}
