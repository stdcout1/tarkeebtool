import { makeView } from '@tarkeeb/core';
import { describe, expect, it } from 'vitest';
import { examples } from '../../app/examples.ts';
import { roleMenu } from './RoleStep.tsx';

const doc = examples.ex01 as NonNullable<typeof examples.ex01>;
const view = makeView(doc);
const id = 'ex01:n2';
const node = view.doc.nodes[id] as NonNullable<(typeof view.doc.nodes)[string]>;
const parentId = view.parentOf.get(id)?.parent.id;

describe('role menu ranking by use (gap G17)', () => {
  it('moves a role the learner uses often to the front of its family group', () => {
    const plain = roleMenu(view, node, parentId, '');
    const family = plain.find((g) => g.id !== 'here' && g.roles.length > 1);
    expect(family).toBeDefined();
    const last = family?.roles.at(-1)?.role.id as string;
    const ranked = roleMenu(view, node, parentId, '', { [last]: 5 });
    expect(ranked.find((g) => g.id === family?.id)?.roles[0]?.role.id).toBe(last);
  });

  it('keeps registry order when nothing has been used', () => {
    const a = roleMenu(view, node, parentId, '').map((g) => g.roles.map((r) => r.role.id));
    const b = roleMenu(view, node, parentId, '', {}).map((g) => g.roles.map((r) => r.role.id));
    expect(b).toEqual(a);
  });
});
