/**
 * PDF pages as images, with poppler (devenv). The model only ever sees these images: a PDF's
 * text layer is never used as text (docs/book-format.md); here it only gives a letter count to
 * check a reading against.
 */
import { execFile } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { promisify } from 'node:util';

const run = promisify(execFile);

async function tool(cmd: string, args: string[]): Promise<string> {
  try {
    const { stdout } = await run(cmd, args, { maxBuffer: 64 * 1024 * 1024 });
    return stdout;
  } catch (e) {
    const err = e as NodeJS.ErrnoException & { stderr?: string };
    if (err.code === 'ENOENT')
      throw new Error(`${cmd} not found: it comes from poppler-utils in the devenv shell`);
    throw new Error(`${cmd} failed: ${err.stderr || err.message}`);
  }
}

export async function pageCount(pdf: string): Promise<number> {
  const out = await tool('pdfinfo', [pdf]);
  const m = /^Pages:\s+(\d+)/m.exec(out);
  if (!m) throw new Error(`pdfinfo: no page count for ${pdf}`);
  return Number(m[1]);
}

/** Renders one page (1-based) to `<dir>/p<dpi>-<page>.png` and returns its bytes. */
export async function renderPage(pdf: string, page: number, dpi: number, dir: string) {
  const base = join(dir, `p${dpi}-${page}`);
  await tool('pdftoppm', [
    '-r',
    String(dpi),
    '-png',
    '-f',
    String(page),
    '-l',
    String(page),
    '-singlefile',
    pdf,
    base,
  ]);
  return readFile(`${base}.png`);
}

/** The text layer of one page: for counting only. Empty when the PDF has none. */
export async function textLayer(pdf: string, page: number): Promise<string> {
  return tool('pdftotext', ['-enc', 'UTF-8', '-f', String(page), '-l', String(page), pdf, '-']);
}
