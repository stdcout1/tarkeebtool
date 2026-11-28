/**
 * Fills a wording template (registry `projections.yaml`). `{slot}` is replaced by its value. A
 * part in square brackets is kept only when every slot inside it has a value, so optional words
 * come and go with what they introduce: "[ {necessity}]", "[ along with its {rest}]". Brackets
 * may nest. Nothing else is interpreted: choosing between templates is the renderer's work.
 */
export type Slots = Readonly<Record<string, string | null | undefined>>;

export function fill(template: string, slots: Slots): string {
  let i = 0;
  /** Reads up to the closing bracket (or the end); `ok` is false when a slot inside was empty. */
  const read = (nested: boolean): { text: string; ok: boolean } => {
    let text = '';
    let ok = true;
    while (i < template.length) {
      const ch = template[i] as string;
      if (ch === ']' && nested) {
        i++;
        return { text, ok };
      }
      if (ch === '[') {
        i++;
        const inner = read(true);
        if (inner.ok) text += inner.text;
      } else if (ch === '{') {
        const end = template.indexOf('}', i);
        if (end < 0) {
          text += template.slice(i);
          i = template.length;
          break;
        }
        const value = slots[template.slice(i + 1, end)];
        if (value) text += value;
        else ok = false;
        i = end + 1;
      } else {
        text += ch;
        i++;
      }
    }
    return { text, ok };
  };
  return read(false).text;
}

/** The slot names a template uses, for checking templates against what a renderer supplies. */
export const templateSlots = (template: string) =>
  [...template.matchAll(/\{([^{}]+)\}/g)].map((m) => m[1] as string);
