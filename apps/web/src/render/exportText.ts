import { type AnalysisDoc, irab, narrative, type View } from '@tarkeeb/core';

/**
 * The generated text as plain text (export, copy): the sentence, then the iʿrāb word by word,
 * then the tarkīb narrative bottom-up, as the Generated text card shows them.
 */
export function exportText(doc: AnalysisDoc, view: View): string {
  const lines = irab(doc, view).filter((l) => l.body !== '.');
  const story = narrative(doc, view);
  return [
    doc.source.text,
    '',
    'الإعراب',
    ...lines.map((l) => l.text),
    '',
    'Tarkib',
    ...story.map((l) => l.text),
    '',
  ].join('\n');
}
