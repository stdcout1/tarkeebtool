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

export type Bank = 'ism' | 'fil' | 'harf';

/**
 * Starting values for a Notes card or a new bank entry. Only the word itself is filled in,
 * exactly as written; the learner types everything else (decided 2026-11-22).
 */
export function blankEntry(bank: 'ism', word?: string): IsmEntry;
export function blankEntry(bank: 'fil', word?: string): VerbEntry;
export function blankEntry(bank: 'harf', word?: string): ParticleEntry;
export function blankEntry(bank: Bank, word?: string): IsmEntry | VerbEntry | ParticleEntry;
export function blankEntry(bank: Bank, word = ''): IsmEntry | VerbEntry | ParticleEntry {
  if (bank === 'ism') {
    return { singular: word, soundPlurals: [], brokenPlurals: [], english: '', root: [] };
  }
  if (bank === 'fil') {
    return {
      past: word,
      present: '',
      masdars: [],
      english: '',
      root: [],
      formKind: 'simple',
      simplePattern: 1,
    };
  }
  return { particle: word, meaning: '' };
}
