/**
 * Transcribing one page: two independent readings (A at 200 DPI, B at 300 DPI with another
 * seed), aligned line by line; every line they disagree on goes to a third call that looks at the
 * page again and decides. Lines both readings agree on are taken as they are.
 */
import { readFileSync } from 'node:fs';
import { addUsage, chat, noUsage, pngPart, type Usage } from './openrouter.ts';
import {
  Adjudication,
  PageReading,
  type PageReadingT,
  type ReadLineT,
  type VerdictT,
} from './schemas.ts';
import { normalizeLine, similarity, toArabicDigits, toWesternDigits } from './text.ts';

const prompt = (name: string) =>
  readFileSync(new URL(`./prompts/${name}.md`, import.meta.url), 'utf8');
export const TRANSCRIBE_PROMPT = prompt('transcribe');
export const ADJUDICATE_PROMPT = `${prompt('adjudicate')}\n${TRANSCRIBE_PROMPT}`;

/** "[الأنبياء: ٥٩]" → "الأنبياء ٥٩"; Arabic-Indic digits, en dash for a range. */
export function normalizeCitation(c: string): string {
  return toArabicDigits(
    normalizeLine(c.replace(/[[\]()﴿﴾{}]/g, ' ').replace(/[:：،,]/g, ' ')).replace(
      /([0-9٠-٩])\s*[-–—]\s*([0-9٠-٩])/g,
      '$1–$2',
    ),
  );
}

/** A reading's line in canonical form: what two readings are compared on. */
export function normalizeRead(line: ReadLineT): ReadLineT {
  return {
    text: normalizeLine(line.text),
    role: line.role,
    number: line.number ? toWesternDigits(normalizeLine(line.number)) || null : null,
    citations: line.citations.map(normalizeCitation).filter(Boolean),
  };
}

export function normalizeReading(r: PageReadingT): PageReadingT {
  return {
    printedPage: r.printedPage ? normalizeLine(r.printedPage) || null : null,
    lines: r.lines.map(normalizeRead).filter((l) => l.text),
  };
}

export const sameLine = (x: ReadLineT, y: ReadLineT) =>
  x.text === y.text &&
  x.role === y.role &&
  x.number === y.number &&
  x.citations.join('|') === y.citations.join('|');

export interface Pair {
  a: ReadLineT | null;
  b: ReadLineT | null;
}

/**
 * Aligns two readings' lines in order, pairing lines that are at least half alike (on letters):
 * the alignment with the most likeness wins. Unpaired lines come out with a null partner.
 */
export function alignLines(a: ReadLineT[], b: ReadLineT[], threshold = 0.5): Pair[] {
  const n = a.length;
  const m = b.length;
  const sim = a.map((x) => b.map((y) => similarity(x.text, y.text)));
  const best = Array.from({ length: n + 1 }, () => new Array<number>(m + 1).fill(0));
  for (let i = n - 1; i >= 0; i--)
    for (let j = m - 1; j >= 0; j--) {
      const s = (sim[i] as number[])[j] as number;
      const row = best[i] as number[];
      row[j] = Math.max(
        (best[i + 1] as number[])[j] as number,
        row[j + 1] as number,
        s >= threshold ? s + ((best[i + 1] as number[])[j + 1] as number) : -1,
      );
    }
  const out: Pair[] = [];
  let i = 0;
  let j = 0;
  while (i < n && j < m) {
    const s = (sim[i] as number[])[j] as number;
    const here = (best[i] as number[])[j] as number;
    if (s >= threshold && here === s + ((best[i + 1] as number[])[j + 1] as number))
      out.push({ a: a[i++] as ReadLineT, b: b[j++] as ReadLineT });
    else if (here === ((best[i + 1] as number[])[j] as number))
      out.push({ a: a[i++] as ReadLineT, b: null });
    else out.push({ a: null, b: b[j++] as ReadLineT });
  }
  while (i < n) out.push({ a: a[i++] as ReadLineT, b: null });
  while (j < m) out.push({ a: null, b: b[j++] as ReadLineT });
  return out;
}

export interface Dispute {
  id: string;
  /** The agreed line before it, to find the place on the page. */
  after: string | null;
  a: ReadLineT | null;
  b: ReadLineT | null;
  verdict: VerdictT | null;
}

export interface PageTranscript {
  pdfPage: number;
  printedPage: string | null;
  a: PageReadingT;
  b: PageReadingT;
  disputes: Dispute[];
  /** The final reading. */
  lines: ReadLineT[];
  usage: Usage;
}

/** The final lines from aligned pairs and the verdicts on their disputes. */
export function resolve(pairs: Pair[], disputes: Dispute[]): ReadLineT[] {
  const byPair = new Map<number, Dispute>();
  let d = 0;
  pairs.forEach((p, i) => {
    if (!(p.a && p.b && sameLine(p.a, p.b))) byPair.set(i, disputes[d++] as Dispute);
  });
  const out: ReadLineT[] = [];
  pairs.forEach((p, i) => {
    const dispute = byPair.get(i);
    if (!dispute) {
      out.push(p.a as ReadLineT);
      return;
    }
    const v = dispute.verdict;
    // No verdict: keep what a reading has (A first); the dispute stays flagged for a person.
    const pick = !v
      ? (p.a ?? p.b)
      : v.choice === 'a'
        ? p.a
        : v.choice === 'b'
          ? p.b
          : v.choice === 'other'
            ? v.line && normalizeRead(v.line)
            : null;
    if (pick?.text) out.push(pick);
  });
  return out;
}

export function disputesOf(pairs: Pair[]): Dispute[] {
  const out: Dispute[] = [];
  let after: string | null = null;
  for (const p of pairs) {
    if (p.a && p.b && sameLine(p.a, p.b)) {
      after = p.a.text;
      continue;
    }
    out.push({ id: `d${out.length + 1}`, after, a: p.a, b: p.b, verdict: null });
  }
  return out;
}

export interface TranscribeOptions {
  apiKey: string;
  model: string;
  fetch?: typeof fetch;
}

const read = (o: TranscribeOptions, png: Buffer, seed: number) =>
  chat({
    apiKey: o.apiKey,
    model: o.model,
    name: 'page_reading',
    schema: PageReading,
    system: TRANSCRIBE_PROMPT,
    content: [{ type: 'text', text: 'Transcribe this page.' }, pngPart(png)],
    seed,
    reasoning: 'low',
    maxTokens: 16000,
    ...(o.fetch ? { fetch: o.fetch } : {}),
  });

export async function transcribePage(
  o: TranscribeOptions,
  pdfPage: number,
  png200: Buffer,
  png300: Buffer,
): Promise<PageTranscript> {
  const [ra, rb] = await Promise.all([read(o, png200, 1), read(o, png300, 2)]);
  const a = normalizeReading(ra.data);
  const b = normalizeReading(rb.data);
  let usage = addUsage(addUsage(noUsage(), ra.usage), rb.usage);
  const pairs = alignLines(a.lines, b.lines);
  const disputes = disputesOf(pairs);
  if (disputes.length) {
    const list = disputes.map((d) => ({ id: d.id, after: d.after, a: d.a, b: d.b }));
    const r = await chat({
      apiKey: o.apiKey,
      model: o.model,
      name: 'adjudication',
      schema: Adjudication,
      system: ADJUDICATE_PROMPT,
      content: [
        {
          type: 'text',
          text: `The disagreements ("after" is the agreed line just before, null at the top of the page):\n${JSON.stringify(list, null, 1)}`,
        },
        pngPart(png300),
      ],
      reasoning: 'high',
      maxTokens: 32000,
      ...(o.fetch ? { fetch: o.fetch } : {}),
    });
    usage = addUsage(usage, r.usage);
    const verdicts = new Map(r.data.verdicts.map((v) => [v.id, v]));
    for (const d of disputes) d.verdict = verdicts.get(d.id) ?? null;
  }
  const printedPage =
    a.printedPage === b.printedPage ? a.printedPage : (a.printedPage ?? b.printedPage);
  return { pdfPage, printedPage, a, b, disputes, lines: resolve(pairs, disputes), usage };
}
