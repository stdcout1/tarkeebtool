import { describe, expect, it } from 'vitest';
import { positionOf, readingOrder, terminals } from '../src/model/derive.ts';
import type { AnalysisDoc } from '../src/model/doc.ts';
import { makeView, type ViewSpec } from '../src/model/view.ts';
import { partsInOrder } from '../src/ops/edit.ts';
import { analysisFacts } from '../src/project/facts.ts';
import { exampleNames, loadExample } from './examples.ts';

/** Every view worth checking: the default, each reading, and each alternative on its own. */
const specsOf = (doc: AnalysisDoc): ViewSpec[] => [
  {},
  ...Object.values(doc.readings ?? {}).map((r) => ({ readingId: r.id })),
  ...Object.values(doc.nodes).flatMap((n) =>
    n.kind === 'choice' ? n.alternatives.map((a) => ({ select: { [n.id]: a.id } })) : [],
  ),
];

const word = (doc: AnalysisDoc, text: string) => {
  const facts = analysisFacts(makeView(doc));
  const hit = facts.words.find((w) => {
    const n = w.node;
    return n.kind === 'leaf'
      ? doc.source.text.slice(
          doc.segments[n.segmentId]?.span.start,
          doc.segments[n.segmentId]?.span.end,
        ) === text
      : n.text === text;
  });
  if (!hit) throw new Error(`no word ${text}`);
  return hit;
};

describe('analysis facts (what the projections say)', () => {
  it('lists the words in the reading order the cursor uses, in every view', () => {
    for (const name of exampleNames) {
      const doc = loadExample(name);
      for (const spec of specsOf(doc)) {
        const view = makeView(doc, spec);
        const facts = analysisFacts(view);
        const ids = facts.words.map((w) => w.id);
        expect(ids, name).toEqual(readingOrder(view).map((n) => n.id));
        expect(ids, name).toEqual(partsInOrder(view).map((p) => p.id));
        expect(
          facts.words.map((w) => w.index),
          name,
        ).toEqual(ids.map((_, i) => i));
      }
    }
  });

  it('a head word carries its group’s role and keeps its own as an inner role', () => {
    const doc = loadExample('ex01');
    const kitab = word(doc, 'كِتَابَ');
    expect(kitab.edge?.role).toBe('role/mudaf');
    expect(kitab.carried?.role).toBe('role/maful_bih');
    expect(kitab.inner).toEqual(['role/mudaf']);
    expect(kitab.position).toBe('nasb');
    const nahw = word(doc, 'النَّحْوِ');
    expect(nahw.carried?.role).toBe('role/mudaf_ilayh');
    expect(nahw.inner).toEqual([]);
    expect(nahw.position).toBe('jarr');
  });

  it('position is the carried edge’s, for words and groups alike', () => {
    for (const name of exampleNames) {
      const doc = loadExample(name);
      for (const spec of specsOf(doc)) {
        const view = makeView(doc, spec);
        const facts = analysisFacts(view);
        for (const f of [...facts.words, ...facts.groups])
          expect(f.position, `${name} ${f.id}`).toBe(
            f.carried ? positionOf(view, f.carried.node.id) : undefined,
          );
      }
    }
    // ex08: the call clause heads «نداء + منادى», which is the مقولة of قال.
    const ex08 = analysisFacts(makeView(loadExample('ex08')));
    const call = ex08.groups.find((g) => g.node.construction === 'cx/jumla_nida');
    expect(call?.carried?.role).toBe('role/maqula');
    expect(call?.position).toBe('nasb');
  });

  it('groups come children first, each knowing its last word', () => {
    for (const name of exampleNames) {
      const doc = loadExample(name);
      const view = makeView(doc);
      const facts = analysisFacts(view);
      const seen = new Set<string>();
      for (const g of facts.groups) {
        for (const m of g.members)
          if (m.node.kind === 'composition') expect(seen.has(m.node.id), name).toBe(true);
        seen.add(g.id);
        const last = Math.max(
          -1,
          ...terminals(view, g.node).map((t) =>
            facts.get(t.id)?.kind === 'word' ? (facts.get(t.id) as { index: number }).index : -1,
          ),
        );
        expect(g.last, `${name} ${g.id}`).toBe(last);
      }
    }
  });

  it('a drawn تعلق is on the group it starts from', () => {
    const doc = loadExample('ex04');
    const facts = analysisFacts(makeView(doc));
    const pp = facts.groups.find((g) => g.attach);
    expect(pp?.category).toBe('cat/shibh_jumla');
    expect(pp?.attach?.to && facts.get(pp.attach.to)?.kind).toBe('word');
  });

  it('the evidence for an elided word is a relation of the elided word, drawn either way', () => {
    const doc = loadExample('ex07');
    const now = word(doc, 'أَحْمَدُ').relations;
    expect(now.map((r) => r.type)).toEqual(['rel/dalil']);
    expect(word(doc, 'حَامِدًا').relations).toEqual([]);
    const old = structuredClone(doc);
    for (const r of Object.values(old.relations ?? {}))
      if (r.type === 'rel/dalil') [r.from, r.to] = [r.to, r.from];
    expect(word(old, 'أَحْمَدُ').relations).toEqual(now);
  });
});
