import { describe, expect, it } from 'vitest';
import { newDoc } from '../src/model/create.ts';
import type { AnalysisDoc, CompositionNode, Node } from '../src/model/doc.ts';
import { integrityErrors } from '../src/model/integrity.ts';
import { applyOp, type Op, OpError } from '../src/ops/ops.ts';
import { narrativeText } from '../src/project/narrative.ts';
import { registry } from '../src/registry/index.ts';
import { exampleNames, fixture, loadExample } from './examples.ts';

/** Seeded PRNG (mulberry32), so failures reproduce. */
function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const comps = (d: AnalysisDoc) =>
  Object.values(d.nodes).filter((n): n is CompositionNode => n.kind === 'composition');

function randomOp(d: AnalysisDoc, r: () => number, n: number): Op | null {
  const pick = <T>(xs: T[]): T | undefined => xs[Math.floor(r() * xs.length)];
  const cs = comps(d);
  const edges = cs.flatMap((c) => c.children);
  const nodes = Object.values(d.nodes) as Node[];
  const id = (p: string) => `${p}${n}`;
  switch (Math.floor(r() * 12)) {
    case 0: {
      const e = pick(edges);
      return e
        ? {
            op: 'role.set',
            edgeId: e.id,
            role: r() < 0.2 ? null : (pick(registry.roles)?.id as string),
          }
        : null;
    }
    case 1: {
      const c = pick(cs);
      return c
        ? {
            op: 'construction.set',
            nodeId: c.id,
            construction: r() < 0.2 ? null : (pick(registry.constructions)?.id as string),
          }
        : null;
    }
    case 2: {
      const c = pick(cs.filter((x) => x.children.filter((e) => e.childId).length >= 2));
      if (!c) return null;
      const kids = c.children
        .filter((e) => e.childId)
        .filter(() => r() < 0.6)
        .slice(0, 3);
      if (!kids.length) return null;
      return {
        op: 'group',
        nodeId: id('g'),
        childIds: kids.map((e) => e.childId as string),
        edgeIds: kids.map((e) => e.id),
        construction: pick(registry.constructions)?.id ?? null,
        parentEdgeId: id('ge'),
      };
    }
    case 3: {
      const c = pick(cs.filter((x) => !d.roots.includes(x.id)));
      return c ? { op: 'ungroup', nodeId: c.id } : null;
    }
    case 4: {
      const a = pick(nodes);
      const b = pick(nodes);
      return a && b
        ? {
            op: 'relation.add',
            relation: {
              id: id('r'),
              type: pick(registry.relations)?.id as string,
              from: { node: a.id },
              to: { node: b.id },
            },
          }
        : null;
    }
    case 5: {
      const rel = pick(Object.keys(d.relations));
      return rel ? { op: 'relation.remove', relationId: rel } : null;
    }
    case 6: {
      const node = pick(nodes);
      const c = pick(cs);
      return node && c
        ? { op: 'reparent', nodeId: node.id, newParentId: c.id, edgeId: id('pe') }
        : null;
    }
    case 7: {
      const node = pick(nodes.filter((x) => !d.roots.includes(x.id)));
      return node
        ? { op: 'node.delete', nodeId: node.id, mode: r() < 0.5 ? 'cascade' : 'promoteChildren' }
        : null;
    }
    case 8: {
      const node = pick(nodes);
      return node
        ? {
            op: 'attr.set',
            target: { node: node.id },
            attr: 'attr/inflection_state',
            value: r() < 0.3 ? undefined : 'rafa',
          }
        : null;
    }
    case 9: {
      const node = pick(nodes.filter((x) => !d.roots.includes(x.id) && x.kind !== 'choice'));
      return node
        ? { op: 'choice.wrap', nodeId: node.id, choiceId: id('c'), alternativeId: id('a') }
        : null;
    }
    case 10: {
      const e = pick(edges);
      return e
        ? { op: 'override.add', target: { edge: e.id }, override: { rule: 'x#y', reason: 'test' } }
        : null;
    }
    default: {
      const e = pick(edges);
      return e
        ? { op: 'qualifiers.set', edgeId: e.id, qualifiers: r() < 0.5 ? [] : ['qual/muqaddam'] }
        : null;
    }
  }
}

describe('operations keep integrity and invert exactly', () => {
  const starts: [string, AnalysisDoc][] = [
    ...exampleNames.map((n) => [n, loadExample(n)] as [string, AnalysisDoc]),
    [
      'fresh',
      newDoc(
        'قَرَأَ الطَّالِبُ كِتَابَ النَّحْوِ',
        (() => {
          let i = 0;
          return () => `f${i++}`;
        })(),
      ),
    ],
  ];
  for (const [name, start] of starts) {
    it(`${name}: 150 random ops`, () => {
      const r = rng(name.length * 7919);
      let doc = start;
      let applied = 0;
      for (let n = 0; n < 150; n++) {
        const op = randomOp(doc, r, n);
        if (!op) continue;
        let res: ReturnType<typeof applyOp>;
        try {
          res = applyOp(doc, op);
        } catch (e) {
          if (e instanceof OpError) continue; // refused: integrity would break
          throw e;
        }
        expect(integrityErrors(res.doc)).toEqual([]);
        const back = applyOp(res.doc, res.inverse, { check: false }).doc;
        expect(back).toEqual(doc); // maps are unordered: deep equality, not key order
        expect(applyOp(doc, op).doc).toEqual(res.doc); // redo after undo is exact
        doc = res.doc;
        applied++;
      }
      expect(applied).toBeGreaterThan(20);
    });
  }
});

describe('building ex01 bottom-up with ops', () => {
  it('reproduces the narrative of the spec example', () => {
    let i = 0;
    let d = newDoc('قَرَأَ الطَّالِبُ كِتَابَ النَّحْوِ', () => `n${i++}`);
    const apply = (op: Op) => {
      d = applyOp(d, op).doc;
    };
    const sentence = d.nodes[d.roots[0] as string] as CompositionNode;
    const group = d.nodes[sentence.children[0]?.childId as string] as CompositionNode;
    const [qara, talib, kitab, nahw] = group.children.map((e) => e.childId as string);
    const edge = (child: string) =>
      comps(d)
        .flatMap((c) => c.children)
        .find((e) => e.childId === child)?.id as string;
    apply({
      op: 'attr.set',
      target: { node: qara as string },
      attr: 'attr/irab_status',
      value: 'mabni',
    });
    for (const [leaf, cls] of [
      [qara, 'class/fiil_madi'],
      [talib, 'class/ism'],
      [kitab, 'class/ism'],
      [nahw, 'class/ism'],
    ] as const) {
      d = {
        ...d,
        nodes: {
          ...d.nodes,
          [leaf as string]: { ...(d.nodes[leaf as string] as Node), wordClass: cls } as Node,
        },
      };
    }
    apply({ op: 'role.set', edgeId: edge(qara as string), role: 'role/fiil' });
    apply({ op: 'role.set', edgeId: edge(talib as string), role: 'role/fail' });
    apply({ op: 'role.set', edgeId: edge(kitab as string), role: 'role/mudaf' });
    apply({ op: 'role.set', edgeId: edge(nahw as string), role: 'role/mudaf_ilayh' });
    apply({
      op: 'group',
      nodeId: 'idafa',
      childIds: [kitab as string, nahw as string],
      edgeIds: [edge(kitab as string), edge(nahw as string)],
      construction: 'cx/murakkab_idafi',
      parentEdgeId: 'idafa-e',
    });
    apply({ op: 'role.set', edgeId: 'idafa-e', role: 'role/maful_bih' });
    apply({ op: 'construction.set', nodeId: group.id, construction: 'cx/jumla_fiiliyya' });
    // Until the sentence itself has its role, its name stops at خبرية.
    expect(narrativeText(d)).toMatch(/become a جملة فعلية خبرية \(Verbal Clause\)\.$/);
    apply({
      op: 'role.set',
      edgeId: sentence.children[0]?.id as string,
      role: 'role/jumla_ibtidaiyya',
    });
    expect(`${narrativeText(d)}\n`).toBe(fixture('narrative/ex01.txt'));
    expect(integrityErrors(d)).toEqual([]);
  });
});
