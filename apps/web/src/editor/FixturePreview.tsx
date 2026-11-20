import { Analysis } from '@tarkeeb/core';
import sample from '@tarkeeb/core/fixtures/sample-1.json';
import { useState } from 'react';
import { EditorView } from './EditorView.tsx';
import { loadDoc, useUi } from './store.ts';

/** The golden fixture in the editor, for visual checks. Edits are not saved anywhere. */
export function FixturePreview() {
  const [ready] = useState(() => {
    loadDoc(null, Analysis.parse(sample));
    useUi.getState().reset();
    return true;
  });
  if (!ready) return null;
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
