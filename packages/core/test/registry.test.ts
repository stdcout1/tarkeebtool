import { execFileSync } from 'node:child_process';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { cmRoles, contentModel } from '../src/advise/contentModel.ts';
import { templateSlots } from '../src/project/fill.ts';
import { IRAB_PROJECTION, IRAB_TEMPLATES } from '../src/project/irab.ts';
import { NARRATIVE_PROJECTION, NARRATIVE_TEMPLATES } from '../src/project/narrative.ts';
import {
  attributeOf,
  categoryOf,
  facetOf,
  findValue,
  particleOf,
  projectionOf,
  proseLabel,
  registry,
  slugOf,
  termKinds,
} from '../src/registry/index.ts';
import { stripMarks } from '../src/text/arabic.ts';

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
    ).toEqual([112, 38, 8, 79, 13, 28, 7, 40, 20]);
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

  it('every clause function is a facet value, and every facet value has a role that yields it', () => {
    const values = new Set(
      registry.facets.find((f) => f.id === 'facet/clause_function')?.values?.map((v) => v.id),
    );
    const yielded = new Set<string>();
    for (const r of registry.roles) {
      const cf = r.clause_function;
      if (!cf) continue;
      const own =
        typeof cf === 'object'
          ? (Object.values(cf.by_position) as string[])
          : cf === 'follows'
            ? ['tabia_li_mufrad', 'tabia_li_jumla_dhat_mahall', 'tabia_li_ma_la_mahall']
            : [cf];
      for (const v of own) {
        expect(values.has(v), `${r.id} → ${v}`).toBe(true);
        yielded.add(v);
      }
    }
    expect([...values].filter((v) => !yielded.has(v))).toEqual([]);
  });

  it('every slot of a content model is offered by its role (parents)', () => {
    for (const cx of registry.constructions) {
      for (const s of cmRoles(contentModel(cx.content) as never)) {
        const parents = registry.roles.find((r) => r.id === `role/${s}`)?.parents ?? [];
        const ok =
          parents.includes(cx.id) ||
          parents.includes('any') ||
          (cx.kind === 'clause' && parents.includes('any_clause'));
        expect(ok, `${cx.id} offers ${s}`).toBe(true);
      }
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

  it('each projection has every template its renderer fills, with only the slots it supplies', () => {
    for (const [id, needs] of [
      [IRAB_PROJECTION, IRAB_TEMPLATES],
      [NARRATIVE_PROJECTION, NARRATIVE_TEMPLATES],
    ] as const) {
      const templates = projectionOf(id)?.templates ?? {};
      expect(Object.keys(templates).sort(), id).toEqual(Object.keys(needs).sort());
      for (const [key, slots] of Object.entries(needs))
        for (const slot of templateSlots(templates[key] as string))
          expect(slots, `${id} ${key} {${slot}}`).toContain(slot);
    }
  });

  it('each projection’s word tables and term overrides name things the registry has', () => {
    const values = (attr: string) => (id: string) => !!findValue(attributeOf(attr)?.values, id);
    const irabWords = projectionOf(IRAB_PROJECTION)?.words ?? {};
    for (const id of Object.keys(irabWords.state ?? {}))
      expect(values('attr/position')(id), id).toBe(true);
    for (const id of Object.keys(irabWords.state_noun ?? {}))
      expect(values('attr/position')(id), id).toBe(true);
    for (const [sign, kinds] of Object.entries(irabWords.sign_kind ?? {})) {
      expect(values('attr/irab_sign')(sign), sign).toBe(true);
      for (const kind of Object.keys(kinds))
        expect(values('attr/inflection_kind')(kind), kind).toBe(true);
    }
    for (const id of [...Object.keys(irabWords.lead ?? {}), ...Object.keys(irabWords.dual ?? {})])
      expect(id === 'other' || !!categoryOf(id) || termKinds.has(id), id).toBe(true);
    for (const p of registry.projections)
      for (const id of Object.keys(p.terms ?? {})) {
        const [term, value] = id.split(':');
        expect(termKinds.has(term as string), `${p.id} ${id}`).toBe(true);
        if (value)
          expect(
            !!findValue((facetOf(term as string) ?? attributeOf(term as string))?.values, value),
            `${p.id} ${id}`,
          ).toBe(true);
      }
  });

  it('the narrative glosses every core role, and each `of` names a sibling role', () => {
    const terms = projectionOf(NARRATIVE_PROJECTION)?.terms ?? {};
    for (const r of registry.roles) {
      if ((r as { status?: string }).status === 'core') {
        const own = terms[r.id];
        expect(own?.en || (own && 'ar' in own && own.ar === null), r.id).toBeTruthy();
      }
      for (const other of r.of ?? []) {
        const sibling = registry.roles.find((x) => x.id === other);
        expect(sibling, `${r.id} of ${other}`).toBeDefined();
        expect(
          r.parents.some((p) => sibling?.parents.includes(p)),
          `${r.id} of ${other}: no shared construction`,
        ).toBe(true);
      }
    }
  });

  it('each listed particle is unvowelled, has a known class and role, and is unique under them', () => {
    const seen = new Set<string>();
    for (const p of registry.particles) {
      expect(stripMarks(p.form), p.form).toBe(p.form);
      expect(stripMarks(p.cite), p.cite).toBe(p.form);
      expect(p.class || p.role, p.form).toBeTruthy();
      if (p.class) expect(termKinds.get(p.class), `${p.form} ${p.class}`).toBe('class');
      if (p.role) expect(termKinds.get(p.role), `${p.form} ${p.role}`).toBe('role');
      for (const key of [p.class, p.role]) {
        if (!key) continue;
        expect(seen.has(`${p.form}|${key}`), `${p.form} ${key}`).toBe(false);
        seen.add(`${p.form}|${key}`);
      }
      // It words the learner's choice: no match without the class or the role.
      expect(particleOf(p.form, undefined, undefined), p.form).toBeUndefined();
      expect(particleOf(p.form, p.class, undefined) ?? particleOf(p.form, undefined, p.role)).toBe(
        p,
      );
    }
  });

  it('every label can be said in running text: no bracket or second name survives', () => {
    for (const t of [
      ...registry.roles,
      ...registry.constructions,
      ...registry.classes,
      ...registry.qualifiers,
      ...registry.relations,
    ])
      for (const label of [t.ar, ...(t.alt ?? []).map((a) => a.ar)])
        for (const name of label.split(' / ')) {
          const said = proseLabel(name);
          expect(said, t.id).not.toBe('');
          expect(said, t.id).not.toMatch(/[()]| \/ /);
        }
  });
});
