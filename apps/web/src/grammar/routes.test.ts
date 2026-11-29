import type { GraphView } from '@tarkeeb/core';
import { beforeEach, describe, expect, it } from 'vitest';
import {
  allOpen,
  flip,
  loadOpen,
  loadViewport,
  noneOpen,
  saveOpen,
  saveViewport,
} from './mapState.ts';
import { viewFromPath, viewPath } from './routes.ts';

describe('addresses', () => {
  it.each<GraphView>([
    { kind: 'map' },
    { kind: 'overview' },
    { kind: 'construction', id: 'cx/jumla_ismiyya' },
  ])('%o round-trips', (v) => {
    expect(viewFromPath(viewPath(v).replace(/^\/grammar\/?/, ''))).toEqual(v);
  });

  it('an unknown construction is no view', () => {
    expect(viewFromPath('cx/no_such_thing')).toBeNull();
  });
});

describe('what the map keeps open', () => {
  beforeEach(() => sessionStorage.clear());

  it('starts folded, and remembers what was opened', () => {
    expect(loadOpen()).toEqual(noneOpen());
    const o = flip(noneOpen(), 'family', 'fam/umda');
    expect(o.families.has('fam/umda')).toBe(true);
    saveOpen(o);
    expect(loadOpen().families.has('fam/umda')).toBe(true);
    expect(flip(o, 'family', 'fam/umda').families.size).toBe(0);
  });

  it('Open all opens every family and every word class with subclasses', () => {
    const all = allOpen();
    expect(all.families.size).toBe(8);
    expect(all.classes.has('class/ism')).toBe(true);
  });

  it('remembers the camera of the map, never of a construction', () => {
    saveViewport({ kind: 'map' }, { x: 1, y: 2, zoom: 0.5 });
    saveViewport({ kind: 'construction', id: 'cx/idafa' }, { x: 3, y: 4, zoom: 1 });
    expect(loadViewport({ kind: 'map' })).toEqual({ x: 1, y: 2, zoom: 0.5 });
    expect(loadViewport({ kind: 'construction', id: 'cx/idafa' })).toBeUndefined();
  });
});
