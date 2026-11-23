import { Analysis, newAnalysis, splitWord } from '@tarkeeb/core';
import sample from '@tarkeeb/core/fixtures/sample-1.json';
import { useState } from 'react';
import { EditorView } from './EditorView.tsx';
import { resetFlow } from './label/runtime.ts';
import { loadDoc, useUi } from './store.ts';

/**
 * The sample sentence in the editor without a database: `complete` is the golden fixture,
 * `blank` is the bare sentence, `split` has ذَهَبْتُ already cut into ذَهَبْ + تُ (six parts, nothing
 * labelled: the labelling-flow fixture). Edits are not saved anywhere (no autosave, no vocab).
 */
export type PreviewMode = 'complete' | 'blank' | 'split';

function fixture(mode: PreviewMode): Analysis {
  if (mode === 'complete') return Analysis.parse(sample);
  const bare = newAnalysis(sample.sentence);
  if (mode === 'blank') return bare;
  return splitWord(bare, bare.words[0]?.id as string, ['ذَهَبْ', 'تُ']);
}

export function FixturePreview({ mode }: { mode: PreviewMode }) {
  useState(() => {
    loadDoc(null, fixture(mode));
    useUi.getState().reset();
    resetFlow();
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
