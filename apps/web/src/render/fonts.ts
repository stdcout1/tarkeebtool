import amiri400 from '@fontsource/amiri/files/amiri-arabic-400-normal.woff2?url';
import amiri700 from '@fontsource/amiri/files/amiri-arabic-700-normal.woff2?url';

async function dataUrl(url: string): Promise<string> {
  const blob = await (await fetch(url)).blob();
  return new Promise((ok, fail) => {
    const r = new FileReader();
    r.onload = () => ok(String(r.result));
    r.onerror = () => fail(r.error);
    r.readAsDataURL(blob);
  });
}

/** Amiri 400 and 700 as `@font-face` rules with the fonts inlined, so an exported SVG travels. */
export async function embeddedAmiriCss(): Promise<string> {
  const [regular, bold] = await Promise.all([dataUrl(amiri400), dataUrl(amiri700)]);
  return [
    `@font-face{font-family:Amiri;font-weight:400;src:url(${regular}) format('woff2')}`,
    `@font-face{font-family:Amiri;font-weight:700;src:url(${bold}) format('woff2')}`,
  ].join('');
}
