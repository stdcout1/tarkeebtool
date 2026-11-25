import { execFileSync } from 'node:child_process';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { cmRoles, contentModel } from '../src/advise/contentModel.ts';
import { registry, slugOf, termKinds } from '../src/registry/index.ts';

/** The registry cross-reference checks of tools/validate.py (spec §12.3 step 2). */
describe('grammar registry', () => {
  it('registry.json is up to date with docs/tarkib-spec/registry/*.yaml', () => {
    const script = join(import.meta.dirname, '../scripts/build-registry.ts');
    expect(() =>
      execFileSync(process.execPath, [script, '--check'], { stdio: 'pipe' }),
    ).not.toThrow();
  });

  it('has the spec v0.2 counts', () => {
    expect(
      [
        registry.roles,
        registry.constructions,
        registry.presets,
        registry.classes,
        registry.relations,
        registry.attributes,
        registry.facets,
        registry.qualifiers,
        registry.predicates,
      ].map((x) => x.length),
    ).toEqual([112, 38, 8, 76, 13, 27, 7, 40, 20]);
  });

  it('every content model parses, uses known roles, and has its head as a slot', () => {
    for (const cx of registry.constructions) {
      const cm = contentModel(cx.content);
      expect(cm, cx.id).not.toBeNull();
      const slots = cmRoles(cm as never);
      for (const s of slots) expect(termKinds.get(`role/${s}`), `${cx.id} → ${s}`).toBe('role');
      if (cx.head) expect(slots.has(slugOf(cx.head)), `${cx.id} head`).toBe(true);
    }
  });

  it('every role parent, accepted construction and class resolves', () => {
    for (const r of registry.roles) {
      for (const p of r.parents)
        if (p !== 'any' && p !== 'any_clause')
          expect(termKinds.get(p), `${r.id} parent ${p}`).toBe('construction');
      for (const a of r.accepts ?? []) {
        if (a.cx) expect(termKinds.get(a.cx), a.cx).toBe('construction');
        for (const c of [a.class ?? []].flat()) expect(termKinds.get(c), c).toBe('class');
      }
    }
  });
});

describe('custom terms (spec §12 user overlays)', async () => {
  const { applyOverlay, roleOf, constructionOf, classOf, classAncestry, registry, termLabel } =
    await import('../src/registry/index.ts');
  const { rolesOfferedBy } = await import('../src/advise/compat.ts');
  const before = registry.roles.length;

  it('merges roles, constructions and classes, and replaces them on the next call', () => {
    applyOverlay([
      { id: 'user/cx/qasam', kind: 'cx', ar: 'جملة القسم' },
      {
        id: 'user/role/muqsam_bihi',
        kind: 'role',
        ar: 'مقسم به',
        family: 'fam/umda',
        case: 'jarr',
        parents: ['user/cx/qasam'],
      },
      { id: 'user/class/harf_qasam', kind: 'class', ar: 'حرف قسم', parent: 'class/harf' },
      { id: 'role/fail', kind: 'role', ar: 'clash' } as never,
    ]);
    expect(roleOf('user/role/muqsam_bihi')?.case).toBe('jarr');
    expect(termLabel('user/cx/qasam')).toBe('جملة القسم');
    expect(rolesOfferedBy('user/cx/qasam').map((r) => r.id)).toEqual(['user/role/muqsam_bihi']);
    expect(classAncestry('user/class/harf_qasam').at(-1)).toBe('class/harf');
    expect(roleOf('role/fail')?.ar).toBe('فاعل');
    expect(registry.roles.length).toBe(before + 1);

    applyOverlay([]);
    expect(roleOf('user/role/muqsam_bihi')).toBeUndefined();
    expect(constructionOf('user/cx/qasam')).toBeUndefined();
    expect(classOf('user/class/harf_qasam')).toBeUndefined();
    expect(registry.roles.length).toBe(before);
  });
});
