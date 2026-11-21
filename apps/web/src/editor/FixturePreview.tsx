import { Analysis, newAnalysis } from '@tarkeeb/core';
import sample from '@tarkeeb/core/fixtures/sample-1.json';
import { useState } from 'react';
import { EditorView } from './EditorView.tsx';
import { loadDoc, useUi } from './store.ts';

/**
 * The sample sentence in the editor without a database: `complete` is the golden fixture,
 * `blank` is the bare sentence. Edits are not saved anywhere (no autosave, no vocab).
 */
export function FixturePreview({ mode }: { mode: 'complete' | 'blank' }) {
  useState(() => {
    loadDoc(null, mode === 'complete' ? Analysis.parse(sample) : newAnalysis(sample.sentence));
    useUi.getState().reset();
    return true;
  });
  return (
    <EditorView
      bookTitle="Practice sentences"
      position={1}
      total={1}
      prevHref={null}
      nextHref={null}
    />
  );
}
