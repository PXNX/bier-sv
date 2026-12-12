import { describe, expect, test } from 'bun:test';
import { flavorAxes, flavors } from '../data/beers.ts';
import { makeTasting } from '../test/mocks.ts';
import type { Beer } from '../types.ts';
import {
  averageScore,
  axisProfile,
  catalogFor,
  flavorCounts,
  insertAt,
  mostCommon,
  removeAt,
  topFlavor,
  topStyle,
} from './journal.ts';

const catalogBeer = (id: string): Beer => ({
  id,
  name: id,
  type: 'Lager',
  style: 'Pils',
  score: 4,
  reviews: 1,
  accent: '#fff',
  flavors: [],
});

describe('catalogFor', () => {
  test('keeps user tastings first, then both catalogues', () => {
    const catalog = catalogFor(
      [makeTasting({ id: 'mine', name: 'Mine' })],
      [catalogBeer('seed')],
      [catalogBeer('german')],
    );
    expect(catalog.map((beer) => beer.id)).toEqual(['mine', 'seed', 'german']);
    expect(catalog[0]).toMatchObject({ userMade: true, reviews: 1, accent: expect.any(String) });
  });

  test('skips seeded tastings and uses notes as the description', () => {
    const catalog = catalogFor(
      [
        makeTasting({ id: 'seed', seed: true }),
        makeTasting({ id: 'note', notes: 'Bready and soft' }),
        makeTasting({ id: 'empty', notes: '', type: 'IPA' }),
      ],
      [],
      [],
    );
    expect(catalog.map((beer) => beer.id)).toEqual(['note', 'empty']);
    expect(catalog[0].description).toBe('Bready and soft');
    expect(catalog[1].description).toBe('A ipa you logged by flavour.');
  });
});

describe('averageScore', () => {
  test('is zero for an empty journal', () => {
    expect(averageScore([])).toBe(0);
  });

  test('averages numeric scores', () => {
    expect(averageScore([makeTasting({ score: 4 }), makeTasting({ score: 2 })])).toBe(3);
    expect(averageScore([makeTasting({ score: 4.5 }), makeTasting({ score: 4 })])).toBe(4.25);
  });
});

describe('flavorCounts', () => {
  test('counts every known flavour and ignores unknown ones', () => {
    const counts = flavorCounts([
      makeTasting({ flavors: ['Hoppy', 'Bitter'] }),
      makeTasting({ flavors: ['Hoppy', 'Mystery'] }),
    ]);
    expect(counts).toHaveLength(flavors.length);
    expect(counts.find((entry) => entry.id === 'Hoppy')?.count).toBe(2);
    expect(counts.find((entry) => entry.id === 'Bitter')?.count).toBe(1);
    expect(counts.find((entry) => entry.id === 'Sweet')?.count).toBe(0);
    expect(counts[0].id).toBe('Hoppy');
  });

  test('is sorted by count descending', () => {
    const counts = flavorCounts([
      makeTasting({ flavors: ['Sweet'] }),
      makeTasting({ flavors: ['Sweet'] }),
      makeTasting({ flavors: ['Bitter'] }),
    ]);
    expect(counts[0]).toEqual({ id: 'Sweet', count: 2 });
    expect(counts[1]).toEqual({ id: 'Bitter', count: 1 });
  });
});

describe('axisProfile', () => {
  test('is all zeros for an empty journal', () => {
    expect(axisProfile([])).toEqual(flavorAxes.map((axis) => ({ id: axis.id, value: 0 })));
  });

  test('measures the share of tastings touching each axis', () => {
    const profile = axisProfile([
      makeTasting({ flavors: [flavorAxes[0].flavors[0]] }),
      makeTasting({ flavors: [] }),
    ]);
    expect(profile).toHaveLength(flavorAxes.length);
    expect(profile[0]).toEqual({ id: flavorAxes[0].id, value: 0.5 });
  });
});

describe('mostCommon', () => {
  test('handles empty input', () => {
    expect(mostCommon([])).toBe('—');
  });

  test('returns the most frequent value', () => {
    expect(mostCommon(['a', 'b', 'b', 'a', 'b'])).toBe('b');
  });

  test('breaks ties deterministically by first appearance', () => {
    expect(mostCommon(['b', 'a'])).toBe('b');
  });
});

describe('topStyle and topFlavor', () => {
  test('summarises the journal', () => {
    const tastings = [
      makeTasting({ type: 'IPA', flavors: ['Hoppy'] }),
      makeTasting({ type: 'IPA', flavors: ['Hoppy'] }),
      makeTasting({ type: 'Lager', flavors: ['Malty'] }),
    ];
    expect(topStyle(tastings)).toBe('IPA');
    expect(topFlavor(tastings)).toBe('Hoppy');
  });

  test('falls back on an empty journal', () => {
    expect(topStyle([])).toBe('—');
    expect(topFlavor([])).toBe(flavors[0].id);
  });
});

describe('removeAt and insertAt', () => {
  test('removeAt returns the list and the removed item', () => {
    const { list, removed } = removeAt(['a', 'b', 'c'], 1);
    expect(list).toEqual(['a', 'c']);
    expect(removed).toBe('b');
  });

  test('removeAt leaves the list alone for an invalid index', () => {
    const list = ['a'];
    expect(removeAt(list, 5).list).toBe(list);
    expect(removeAt(list, -1).removed).toBeNull();
  });

  test('insertAt puts the item back at its old position and clamps', () => {
    expect(insertAt(['a', 'c'], 1, 'b')).toEqual(['a', 'b', 'c']);
    expect(insertAt(['a'], 99, 'z')).toEqual(['a', 'z']);
    expect(insertAt([], 0, 'first')).toEqual(['first']);
  });
});
