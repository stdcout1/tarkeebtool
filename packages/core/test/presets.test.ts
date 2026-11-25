import { describe, expect, it } from 'vitest';
import { newDoc } from '../src/model/create.ts';
import { integrityErrors } from '../src/model/integrity.ts';
import { makeView } from '../src/model/view.ts';
import { groupOp, partsInOrder } from '../src/ops/edit.ts';
import { applyOp } from '../src/ops/ops.ts';
import { expandPresetOps, parsePreset, presetArity, presets } from '../src/ops/presets.ts';
import { narrativeText } from '../src/project/narrative.ts';

describe('presets from the registry (spec §5)', () => {
  it('parses every preset in the registry', () => {
    for (const p of presets()) expect(() => parsePreset(p.expands_to), p.id).not.toThrow();
    expect(presetArity('preset/khabar_shibh_jumla_ism')).toBe(2);
    expect(presetArity('preset/tahdhir')).toBe(1);
  });

  it('builds the shibh-jumla khabar with an implied كائن and a hidden pronoun (ex05, first analysis)', () => {
    let i = 0;
    const newId = () => `p${i++}`;
    let doc = newDoc('زَيْدٌ فِي الدَّارِ', newId);
    const [zayd, fi, dar] = partsInOrder(makeView(doc)).map((p) => p.id) as [
      string,
      string,
      string,
    ];
    const pp = groupOp(makeView(doc), [fi, dar], 'cx/jar_majrur', newId);
    doc = applyOp(doc, pp as never).doc;
    const ppId = (pp as { nodeId: string }).nodeId;
    const op = expandPresetOps(makeView(doc), 'preset/khabar_shibh_jumla_ism', [zayd, ppId], newId);
    doc = applyOp(doc, op as never).doc;
    expect(integrityErrors(doc)).toEqual([]);
    const v = makeView(doc);
    const parts = partsInOrder(v).map((p) => p.text);
    expect(parts).toEqual(
      ['زَيْدٌ', '(كائن)', '()', 'فِي', 'الدَّارِ'].map((x) => (x === '()' ? '(∅)' : x)),
    );
    expect(v.parentOf.get(zayd)?.child.role).toBe('role/mubtada');
    expect(v.parentOf.get(ppId)?.child.role).toBe('role/mutaalliq');
    const sentence = v.parentOf.get(zayd)?.parent;
    expect(sentence?.construction).toBe('cx/jumla_ismiyya');
    expect(narrativeText(doc)).toContain('join up to become the خبر');
  });

  it('tahdhir wraps one noun in an imperative clause with an implied verb', () => {
    let i = 0;
    const newId = () => `t${i++}`;
    let doc = newDoc('الأَسَدَ', newId);
    const [asad] = partsInOrder(makeView(doc)).map((p) => p.id) as [string];
    doc = applyOp(
      doc,
      expandPresetOps(makeView(doc), 'preset/tahdhir', [asad], newId) as never,
    ).doc;
    const v = makeView(doc);
    expect(v.parentOf.get(asad)?.child.role).toBe('role/maful_bih');
    expect(partsInOrder(v).map((p) => p.text)).toEqual(['(احذر)', '(∅)', 'الأَسَدَ']);
  });
});
