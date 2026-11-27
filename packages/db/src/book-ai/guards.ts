/**
 * Checks on a page's final reading, from the lessons of data/ocr/OCR.md: vision models loop,
 * skip lines and merge lines without saying so. An "error" blocks the import (unless --force);
 * a "warning" is only reported.
 */
import { checkImportText } from '@tarkeeb/core';
import type { ReadLineT } from './schemas.ts';
import { skeletonCount, toWesternDigits } from './text.ts';

export interface Flag {
  page: number | null;
  level: 'error' | 'warning';
  code: string;
  message: string;
}

/** A word run four times in a row, or a 2–6-word phrase three times in a row: a model loop. */
export function loopFlags(page: number, lines: ReadLineT[]): Flag[] {
  const out: Flag[] = [];
  for (const [i, line] of lines.entries()) {
    const w = line.text.split(' ');
    let found: string | null = null;
    for (let n = 1; n <= 6 && !found; n++) {
      const times = n === 1 ? 4 : 3;
      for (let s = 0; s + n * times <= w.length && !found; s++) {
        const gram = w.slice(s, s + n).join(' ');
        let k = 1;
        while (k < times && w.slice(s + k * n, s + (k + 1) * n).join(' ') === gram) k++;
        if (k === times) found = gram;
      }
    }
    if (found)
      out.push({
        page,
        level: 'error',
        code: 'loop',
        message: `line ${i + 1} repeats “${found}”: the model may have looped`,
      });
    if (line.text.length > 3000)
      out.push({
        page,
        level: 'error',
        code: 'loop',
        message: `line ${i + 1} is ${line.text.length} characters long`,
      });
  }
  return out;
}

/** Errors when the reading's letter count is more than `tolerance` off the text layer's. */
export const COUNT_TOLERANCE = 0.1;

export function countCheck(
  page: number,
  lines: ReadLineT[],
  layer: string,
): { reading: number; layer: number; ratio: number | null; flags: Flag[] } {
  const reading = skeletonCount(lines.map((l) => l.text).join(' '));
  const layerCount = skeletonCount(layer);
  // A page with (almost) no text layer is a scan or an image: nothing to compare with.
  if (layerCount < 10) return { reading, layer: layerCount, ratio: null, flags: [] };
  const ratio = reading / layerCount;
  const flags: Flag[] =
    Math.abs(1 - ratio) > COUNT_TOLERANCE
      ? [
          {
            page,
            level: 'error',
            code: 'letter-count',
            message: `the reading has ${reading} letters where the PDF's text layer has ${layerCount} (${Math.round(
              (ratio - 1) * 100,
            )}%): text may be missing or invented`,
          },
        ]
      : [];
  return { reading, layer: layerCount, ratio, flags };
}

export function textFlags(page: number, lines: ReadLineT[]): Flag[] {
  const out: Flag[] = [];
  for (const [i, line] of lines.entries())
    for (const issue of checkImportText(line.text))
      out.push({
        page,
        level: 'error',
        code: `text:${issue.code}`,
        message: `line ${i + 1}: ${issue.message}`,
      });
  return out;
}

/**
 * The printed page of every PDF page. Printed numbers should be the PDF page plus one offset;
 * the offset most pages agree on wins, and a page that disagrees (a misread digit) or prints no
 * number gets PDF page + offset.
 */
export function reconcilePages(pages: { pdfPage: number; printedPage: string | null }[]): {
  printed: Map<number, string>;
  offset: number;
  flags: Flag[];
} {
  const votes = new Map<number, number>();
  for (const p of pages) {
    const n = p.printedPage ? Number(toWesternDigits(p.printedPage).trim()) : Number.NaN;
    if (Number.isInteger(n)) votes.set(n - p.pdfPage, (votes.get(n - p.pdfPage) ?? 0) + 1);
  }
  const best = [...votes.entries()].sort((a, b) => b[1] - a[1])[0];
  const offset = best && best[1] >= 2 ? best[0] : 0;
  const flags: Flag[] = [];
  if (!best || best[1] < 2)
    flags.push({
      page: null,
      level: 'warning',
      code: 'page-numbers',
      message: 'too few printed page numbers to agree on: pages are PDF pages',
    });
  const printed = new Map<number, string>();
  for (const p of pages) {
    const expected = p.pdfPage + offset;
    const n = p.printedPage ? Number(toWesternDigits(p.printedPage).trim()) : Number.NaN;
    if (Number.isInteger(n) && n !== expected)
      flags.push({
        page: p.pdfPage,
        level: 'warning',
        code: 'page-numbers',
        message: `printed page read as ${p.printedPage}, expected ${expected}: using ${expected}`,
      });
    printed.set(p.pdfPage, String(expected));
  }
  return { printed, offset, flags };
}
