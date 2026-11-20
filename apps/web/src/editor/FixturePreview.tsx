import { Analysis } from '@tarkeeb/core';
import sample from '@tarkeeb/core/fixtures/sample-1.json';
import { EditorView } from './EditorView.tsx';

const analysis = Analysis.parse(sample);

/** The golden fixture rendered read-only, for visual checks against the design. */
export function FixturePreview() {
  return (
    <EditorView
      analysis={analysis}
      bookTitle="Practice sentences"
      position={1}
      total={1}
      prevHref={null}
      nextHref={null}
    />
  );
}
