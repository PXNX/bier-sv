import { describe, expect, test } from 'bun:test';
import type { GlassKind } from './beers.ts';
import { GLASSES, glassTraits } from './glassware.ts';

const kinds = Object.keys(GLASSES) as GlassKind[];

describe('glassware', () => {
  test('has one glass per beer family', () => {
    expect(kinds.sort()).toEqual([
      'alt',
      'goblet',
      'kolsch',
      'mug',
      'pils',
      'stout',
      'tulip',
      'weizen',
      'wine',
    ]);
  });

  test('every glass has a label and an outer silhouette', () => {
    for (const kind of kinds) {
      expect(GLASSES[kind].label.length).toBeGreaterThan(0);
      expect(GLASSES[kind].body.startsWith('M')).toBe(true);
      expect(GLASSES[kind].body.endsWith('Z')).toBe(true);
    }
  });

  test('glass names are unique', () => {
    const labels = kinds.map((kind) => GLASSES[kind].label);
    expect(new Set(labels).size).toBe(labels.length);
  });

  test('every glass has a distinct silhouette', () => {
    const bodies = kinds.map((kind) => GLASSES[kind].body);
    expect(new Set(bodies).size).toBe(bodies.length);
  });

  test('liquid sits between the rim and the base', () => {
    for (const kind of kinds) {
      expect(GLASSES[kind].liquidTop).toBeGreaterThan(0);
      expect(GLASSES[kind].liquidTop).toBeLessThan(130);
    }
  });

  test('foam heads sit above the liquid and only exist when styled', () => {
    for (const kind of kinds) {
      const glass = GLASSES[kind];
      const { foamStyle } = glassTraits(kind);
      if (foamStyle === 'none') {
        expect(glass.foamRx).toBe(0);
      } else {
        expect(glass.foamRx).toBeGreaterThan(0);
        expect(glass.foamY).toBeGreaterThan(0);
        expect(glass.foamY).toBeLessThan(glass.liquidTop);
      }
    }
  });

  test('traits describe each glass', () => {
    expect(glassTraits('weizen')).toMatchObject({ foamStyle: 'crown', haze: true });
    expect(glassTraits('stout')).toMatchObject({ foamStyle: 'creamy', surge: true });
    expect(glassTraits('mug')).toMatchObject({ dimples: true });
    expect(glassTraits('wine')).toMatchObject({ foamStyle: 'none' });
  });

  test('only the stein has a handle and only stemmed glasses have stems', () => {
    expect(GLASSES.mug.handle).toBeDefined();
    for (const kind of kinds.filter((item) => item !== 'mug')) {
      expect(GLASSES[kind].handle).toBeUndefined();
    }
    for (const kind of ['tulip', 'goblet', 'wine'] as GlassKind[]) {
      expect(GLASSES[kind].stem).toBeDefined();
    }
    expect(GLASSES.pils.stem).toBeUndefined();
  });
});
