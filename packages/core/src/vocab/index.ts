import { FATHA, finalMark, stripMarks, withFinalMark } from '../irab/arabic.ts';
import T from '../irab/templates.json';
import type { Segment } from '../schema/analysis.ts';
import type { IsmEntry, ParticleEntry, VerbEntry } from '../schema/vocab.ts';
import patterns from './patterns.json';

export interface SimplePattern {
  n: number;
  example: string;
  pattern: string;
  past: 'a' | 'i' | 'u';
  present: 'a' | 'i' | 'u';
}
export interface ComplexForm {
  n: number;
  roman: string;
  pattern: string;
}

export const simplePatterns = patterns.simple as SimplePattern[];
export const complexForms = patterns.complex as ComplexForm[];

const VOWEL: Record<string, 'a' | 'i' | 'u'> = { 'َ': 'a', 'ِ': 'i', 'ُ': 'u' };
const graphemes = new Intl.Segmenter('ar', { granularity: 'grapheme' });
const letters = (s: string) => [...graphemes.segment(s.trim())].map((g) => g.segment);
const vowelOf = (g: string | undefined) => {
  for (const ch of g ?? '') if (VOWEL[ch]) return VOWEL[ch];
  return undefined;
};

/**
 * The simple pattern (باب) suggested by the middle-radical vowels: past فَعَلَ → 2nd letter,
 * present يَفْعَلُ → 3rd letter (after the prefix and the first radical).
 */
export function suggestPattern(past: string, present: string): number | undefined {
  const p = vowelOf(letters(past)[1]);
  const q = vowelOf(letters(present)[2]);
  return simplePatterns.find((s) => s.past === p && s.present === q)?.n;
}

/** Bare root letters guessed from a triliteral past tense (ذَهَبَ → ذ ه ب). */
export function guessRoot(past: string): string[] {
  const bare = [...stripMarks(past)].filter((c) => /[ء-ي]/.test(c));
  return bare.length === 3 ? bare : [];
}

/** Drop the article and the case ending: البَيْتِ → بَيْت. */
export function citationIsm(text: string): string {
  let t = text.trim();
  if (stripMarks(t).startsWith('ال')) t = t.replace(/^ا[ً-ٟ]*ل[ً-ٟ]*/, '');
  const mark = finalMark(t);
  return mark && mark !== 'ْ' ? t.replace(/[ً-ِ]+$/, '') : t;
}

const particleName = (text: string) =>
  (T.particles as Record<string, { name: string }>)[stripMarks(text)]?.name ?? text;

export type Bank = 'ism' | 'fil' | 'harf';

/** Starting values for the Notes card, from the part as written. */
export function draftIsm(s: Segment): IsmEntry {
  return {
    singular: citationIsm(s.text),
    soundPlurals: [],
    brokenPlurals: [],
    english: '',
    root: [],
  };
}

export function draftVerb(s: Segment): VerbEntry {
  const past = s.role === 'fil_madi' ? withFinalMark(s.text, FATHA) : s.text;
  return {
    past,
    present: '',
    masdars: [],
    english: '',
    root: guessRoot(past),
    formKind: 'simple',
    simplePattern: 1,
  };
}

export function draftParticle(s: Segment): ParticleEntry {
  return { particle: particleName(s.text), meaning: '' };
}
