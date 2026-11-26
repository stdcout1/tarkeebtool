// Runs core's checkImportText over every non-empty line of each OCR system's page files.
// Usage: npx tsx data/ocr/scripts/importcheck.ts DIR [DIR ...]
import { readdirSync, readFileSync } from 'node:fs';
import { basename, join } from 'node:path';
import { checkImportText } from '../../../packages/core/src/text/importCheck.ts';

const out: Record<string, { lines: number; rejected: number; byCode: Record<string, number> }> = {};
for (const dir of process.argv.slice(2)) {
  const r = { lines: 0, rejected: 0, byCode: {} as Record<string, number> };
  for (const f of readdirSync(dir).filter((f) => /^page-\d+\.txt$/.test(f))) {
    // Qari emits HTML: block tags end a line, inline tags (<b>, <i>, <u>) are dropped (as score.py)
    const text = readFileSync(join(dir, f), 'utf8')
      .replace(/<br\s*\/?>|<\/?(?:h\d|p|div|li|ul|ol|tr|td|table)\b[^>]*>/gi, '\n')
      .replace(/<\/?[a-z][^>]*>/gi, '');
    for (const line of text.split('\n')) {
      const t = line.trim();
      if (!t || /^[\d٠-٩]+$/.test(t)) continue;
      r.lines++;
      const issues = checkImportText(t);
      if (issues.length) r.rejected++;
      for (const i of issues) r.byCode[i.code] = (r.byCode[i.code] ?? 0) + 1;
    }
  }
  out[basename(dir)] = r;
}
console.log(JSON.stringify(out, null, 1));
