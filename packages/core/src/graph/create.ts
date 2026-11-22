import { nanoid } from 'nanoid';
import type { Analysis } from '../schema/analysis.ts';

/** A fresh analysis: one unlabelled part per whitespace-separated word. */
export function newAnalysis(sentence: string, id: () => string = () => nanoid(10)): Analysis {
  const text = sentence.trim().replace(/\s+/g, ' ');
  return {
    schemaVersion: 1,
    sentence,
    words: text.split(' ').map((w) => ({
      id: id(),
      kind: 'token',
      text: w,
      segments: [{ id: id(), text: w }],
    })),
    phrases: [],
    edges: [],
    notes: {},
    dismissed: [],
  };
}
