import { describe, expect, test } from 'bun:test';
import { selectableTypes } from './beers.ts';
import { germanBeers } from './germanBeers.ts';

describe('german brewery catalogue', () => {
  test('contains 1374 breweries', () => {
    expect(germanBeers).toHaveLength(1374);
  });

  test('has unique ids and names', () => {
    expect(new Set(germanBeers.map((beer) => beer.id)).size).toBe(germanBeers.length);
    expect(new Set(germanBeers.map((beer) => beer.name)).size).toBe(germanBeers.length);
  });

  test('every entry is complete enough to render', () => {
    const types = new Set(selectableTypes.map((type) => type.id));
    for (const beer of germanBeers) {
      expect(beer.name.length).toBeGreaterThan(0);
      expect(beer.brewery?.length).toBeGreaterThan(0);
      expect(typeof beer.city).toBe('string');
      expect(types.has(beer.type as (typeof selectableTypes)[number]['id'])).toBe(true);
      expect(beer.style.length).toBeGreaterThan(0);
      expect(beer.score).toBeGreaterThanOrEqual(0);
      expect(beer.score).toBeLessThanOrEqual(5);
      expect(beer.accent).toMatch(/^#[0-9a-f]{6}$/i);
      expect(beer.flavors.length).toBeGreaterThan(0);
    }
  });

  test('most entries name their town', () => {
    expect(germanBeers.filter((beer) => beer.city).length).toBeGreaterThan(150);
  });

  test('coordinates, when present, fall inside Germany', () => {
    for (const beer of germanBeers) {
      if (!beer.coords) continue;
      const [lat, lon] = beer.coords;
      expect(lat).toBeGreaterThan(47);
      expect(lat).toBeLessThan(55.2);
      expect(lon).toBeGreaterThan(5.5);
      expect(lon).toBeLessThan(15.5);
    }
  });

  test('logos, when present, are local paths', () => {
    for (const beer of germanBeers) {
      if (!beer.logo) continue;
      expect(beer.logo.startsWith('/')).toBe(true);
    }
  });
});
