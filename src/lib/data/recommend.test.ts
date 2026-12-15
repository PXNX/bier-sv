import { describe, expect, test } from 'bun:test';
import { makeTasting } from '../test/mocks.ts';
import type { Beer } from '../types';
import {
  palateProfile,
  recommendBeers,
  seasonalFlavours,
  seasonalPicks,
  seasonFor,
  seasonLabel,
} from './recommend.ts';

function beer(overrides: Partial<Beer> = {}): Beer {
  return {
    id: 'beer',
    name: 'Test Beer',
    type: 'Lager',
    style: 'Pils',
    score: 4,
    reviews: 3,
    accent: '#e0a23c',
    flavors: [],
    ...overrides,
  };
}

describe('palateProfile', () => {
  test('weighs a well-scored pour more than a weak one', () => {
    const profile = palateProfile([
      makeTasting({ score: 5, flavors: ['Hoppy'] }),
      makeTasting({ score: 1, flavors: ['Malty'] }),
    ]);
    expect(profile.flavours.get('Hoppy')).toBe(1);
    expect(profile.flavours.get('Malty')).toBeLessThan(0.1);
  });

  test('remembers which names were already poured', () => {
    const profile = palateProfile([makeTasting({ name: 'Helles' })]);
    expect(profile.poured.has('helles')).toBe(true);
  });
});

describe('recommendBeers', () => {
  const catalog = [
    beer({ id: 'ipa', name: 'Hop Bomb', type: 'IPA', flavors: ['Hoppy', 'Bitter'] }),
    beer({ id: 'stout', name: 'Night Roast', type: 'Stout', flavors: ['Roasted'] }),
    beer({ id: 'plain', name: 'Plain Pils', type: 'Lager', flavors: ['Mild'] }),
  ];

  test('needs a palate before it suggests anything', () => {
    expect(recommendBeers(catalog, [])).toEqual([]);
  });

  test('ranks beers that echo your flavours first and explains why', () => {
    const tastings = [makeTasting({ score: 5, type: 'IPA', flavors: ['Hoppy', 'Bitter'] })];
    const picks = recommendBeers(catalog, tastings);
    expect(picks[0].beer.id).toBe('ipa');
    expect(picks[0].reason).toContain('You often note');
  });

  test('never suggests a beer already in the journal', () => {
    const tastings = [makeTasting({ name: 'Hop Bomb', score: 5, flavors: ['Hoppy'] })];
    const picks = recommendBeers(catalog, tastings);
    expect(picks.map((pick) => pick.beer.id)).not.toContain('ipa');
  });

  test('respects the limit', () => {
    const tastings = [makeTasting({ score: 4, flavors: ['Hoppy'] })];
    expect(recommendBeers(catalog, tastings, 1)).toHaveLength(1);
  });
});

describe('seasons', () => {
  test('maps the months to the four seasons', () => {
    expect(seasonFor(new Date(2026, 0, 15))).toBe('winter');
    expect(seasonFor(new Date(2026, 3, 15))).toBe('spring');
    expect(seasonFor(new Date(2026, 6, 15))).toBe('summer');
    expect(seasonFor(new Date(2026, 9, 15))).toBe('autumn');
    expect(seasonLabel(new Date(2026, 6, 15))).toBe('Summer');
  });

  test('every season has flavours', () => {
    for (const month of [1, 4, 7, 10]) {
      expect(seasonalFlavours(new Date(2026, month, 1)).length).toBeGreaterThan(0);
    }
  });

  test('summer picks lean on summer flavours', () => {
    const summer = new Date(2026, 6, 15);
    const catalog = [
      beer({ id: 'fresh', name: 'Lemon Sour', flavors: ['Sour', 'Citrusy'], score: 3 }),
      beer({ id: 'warm', name: 'Winter Bock', flavors: ['Roasted', 'Malty'], score: 5 }),
    ];
    const picks = seasonalPicks(catalog, [], summer, 3);
    expect(picks.map((pick) => pick.beer.id)).toEqual(['fresh']);
    expect(picks[0].reason).toContain('Summer pick');
  });
});
