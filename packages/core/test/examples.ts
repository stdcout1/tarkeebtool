import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { AnalysisDoc } from '../src/model/doc.ts';

/** The spec's eight worked analyses (docs/tarkib-spec/examples), read as raw JSON text. */
export const EXAMPLES_DIR = join(import.meta.dirname, '../../../docs/tarkib-spec/examples');
export const exampleNames = readdirSync(EXAMPLES_DIR)
  .filter((f) => f.endsWith('.json'))
  .map((f) => f.replace('.json', ''))
  .sort();
export const exampleText = (name: string) =>
  readFileSync(join(EXAMPLES_DIR, `${name}.json`), 'utf8');
export const loadExample = (name: string) => JSON.parse(exampleText(name)) as AnalysisDoc;
export const fixture = (path: string) =>
  readFileSync(join(import.meta.dirname, 'fixtures', path), 'utf8');
