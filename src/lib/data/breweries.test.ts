import { describe, expect, test } from 'bun:test';
import type { Beer } from '../types';
import { breweryBySlug, breweryIndex, brewerySlug } from './breweries.ts';

function beer(overrides: Partial<Beer> = {}): Beer {
  return {
    id: 'b',
    name: 'Helles',
    brewery: 'Brauerei Sonne',
    city: 'Bamberg',
    coords: [49.9, 10.9],
    type: 'Lager',
    style: 'Helles',
    score: 4,
    reviews: 1,
    accent: '#e0a23c',
    flavors: ['Malty'],
    ...overrides,
  };
}

describe('brewerySlug', () => {
  test('spells umlauts out and dashes the rest', () => {
    expect(brewerySlug('Brauerei Größenwahn & Söhne')).toBe('brauerei-groessenwahn-soehne');
    expect(brewerySlug('  Mühlen-Bräu  ')).toBe('muehlen-braeu');
    expect(brewerySlug('!!!')).toBe('');
  });
});

describe('breweryIndex', () => {
  test('groups beers under one brewery and keeps town and position', () => {
    const index = breweryIndex([beer({ id: 'a' }), beer({ id: 'b', name: 'Pils' })]);
    expect(index).toHaveLength(1);
    expect(index[0]).toMatchObject({ slug: 'brauerei-sonne', name: 'Brauerei Sonne', city: 'Bamberg' });
    expect(index[0].beers.map((item) => item.id)).toEqual(['a', 'b']);
    expect(index[0].coords).toEqual([49.9, 10.9]);
  });

  test('sorts by name and skips beers without a brewery', () => {
    const index = breweryIndex([
      beer({ brewery: 'Zebra Bräu' }),
      beer({ brewery: '' }),
      beer({ brewery: 'Alpha Brauerei' }),
    ]);
    expect(index.map((entry) => entry.name)).toEqual(['Alpha Brauerei', 'Zebra Bräu']);
  });

  test('the real catalogue has unique slugs and finds one by slug', () => {
    const index = breweryIndex();
    expect(index.length).toBeGreaterThan(1000);
    expect(new Set(index.map((entry) => entry.slug)).size).toBe(index.length);
    expect(breweryBySlug(index[0].slug)?.name).toBe(index[0].name);
    expect(breweryBySlug('does-not-exist')).toBeUndefined();
  });
});
