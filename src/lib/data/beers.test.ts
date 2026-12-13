import { describe, expect, test } from 'bun:test';
import { freezeNow } from '../test/mocks.ts';
import {
  beerTypes,
  distanceKm,
  flavorAccent,
  flavorAxes,
  flavors,
  formatDate,
  glassFor,
  profileFromFlavors,
  relativeDay,
  seedBeers,
  seedTastings,
  selectableTypes,
  typeAccent,
} from './beers.ts';

const DAY = 24 * 60 * 60 * 1000;

describe('beer types', () => {
  test('start with the All types filter', () => {
    expect(beerTypes[0].id).toBe('All types');
    expect(selectableTypes).toHaveLength(beerTypes.length - 1);
    expect(selectableTypes.some((type) => type.id === 'All types')).toBe(false);
  });

  test('have unique ids, an accent and a description', () => {
    expect(new Set(beerTypes.map((type) => type.id)).size).toBe(beerTypes.length);
    for (const type of beerTypes) {
      expect(type.accent).toMatch(/^#[0-9a-f]{6}$/i);
      expect(type.description.length).toBeGreaterThan(10);
    }
  });
});

describe('flavours and axes', () => {
  test('have unique ids and accents', () => {
    expect(new Set(flavors.map((flavor) => flavor.id)).size).toBe(flavors.length);
    for (const flavor of flavors) expect(flavor.accent).toMatch(/^#[0-9a-f]{6}$/i);
  });

  test('every axis references known flavours', () => {
    const known = new Set(flavors.map((flavor) => flavor.id));
    for (const axis of flavorAxes) {
      expect(axis.flavors.length).toBeGreaterThan(0);
      for (const flavor of axis.flavors) expect(known.has(flavor)).toBe(true);
    }
  });

  test('profileFromFlavors lights up the matching axes', () => {
    const first = flavorAxes[0];
    const profile = profileFromFlavors([first.flavors[0]]);
    expect(profile[0].value).toBe(1);
    expect(profile.slice(1).every((axis) => axis.value === 0)).toBe(true);
  });
});

describe('seed catalogue', () => {
  test('has unique ids and valid scores', () => {
    expect(seedBeers.length).toBeGreaterThan(0);
    expect(new Set(seedBeers.map((beer) => beer.id)).size).toBe(seedBeers.length);
    for (const beer of seedBeers) {
      expect(beer.score).toBeGreaterThanOrEqual(0);
      expect(beer.score).toBeLessThanOrEqual(5);
      expect(beer.name.length).toBeGreaterThan(0);
      expect(beer.accent).toMatch(/^#[0-9a-f]{6}$/i);
    }
  });

  test('seedTastings returns a fresh copy every call', () => {
    const first = seedTastings();
    const second = seedTastings();
    expect(first).not.toBe(second);
    expect(first).toHaveLength(second.length);
    first[0].name = 'mutated';
    expect(second[0].name).not.toBe('mutated');
  });

  test('seeded tastings are marked as seeds', () => {
    expect(seedTastings().every((tasting) => tasting.seed)).toBe(true);
  });
});

describe('date helpers', () => {
  test('relativeDay describes recent days plainly', () => {
    const restore = freezeNow(1_700_000_000_000);
    try {
      expect(relativeDay(1_700_000_000_000)).toBe('Today');
      expect(relativeDay(1_700_000_000_000 - DAY)).toBe('Yesterday');
      expect(relativeDay(1_700_000_000_000 - 3 * DAY)).toBe('3 days ago');
      expect(relativeDay(1_700_000_000_000 - 40 * DAY)).toBe(formatDate(1_700_000_000_000 - 40 * DAY));
    } finally {
      restore();
    }
  });

  test('relativeDay treats future timestamps as today', () => {
    const restore = freezeNow(1_000);
    try {
      expect(relativeDay(2_000)).toBe('Today');
    } finally {
      restore();
    }
  });

  test('formatDate includes the year', () => {
    expect(formatDate(1_700_000_000_000)).toContain('2023');
  });
});

describe('accents and glassware', () => {
  test('typeAccent knows the styles and falls back to amber', () => {
    expect(typeAccent('IPA')).toBe(beerTypes.find((type) => type.id === 'IPA')!.accent);
    expect(typeAccent('Not a style')).toBe('#e0a23c');
  });

  test('flavorAccent knows the flavours and falls back', () => {
    expect(flavorAccent('Hoppy')).toBe(flavors.find((flavor) => flavor.id === 'Hoppy')!.accent);
    expect(flavorAccent('Unknown')).toBe('#a8b6a0');
  });

  test('glassFor picks a glass for every style', () => {
    expect(glassFor({ type: 'Wheat beer', style: 'Weizen' })).toBe('weizen');
    expect(glassFor({ type: 'Lager', style: 'Kölsch' })).toBe('kolsch');
    expect(glassFor({ type: 'Stout', style: 'Stout' })).toBe('stout');
    expect(glassFor({ type: 'Sour & wild', style: 'Gose' })).toBe('wine');
    expect(glassFor({ type: 'IPA', style: 'IPA' })).toBe('tulip');
    expect(glassFor({ type: 'Lager', style: 'Pils' })).toBe('pils');
    expect(glassFor({ type: 'Lager', style: 'Märzen' })).toBe('mug');
  });

  test('glassFor matches the traditional glass of more styles', () => {
    expect(glassFor({ type: 'Sour & wild', style: 'Berliner Weisse' })).toBe('wine');
    expect(glassFor({ type: 'Wheat beer', style: 'Witbier' })).toBe('weizen');
    expect(glassFor({ type: 'Stout', style: 'Porter' })).toBe('stout');
    expect(glassFor({ type: 'Lager', style: 'Dunkel' })).toBe('goblet');
    expect(glassFor({ type: 'Lager', style: 'Helles' })).toBe('pils');
    expect(glassFor({ type: 'Lager', style: 'Pale Ale' })).toBe('tulip');
    expect(glassFor({ type: 'Lager', style: 'Kellerbier' })).toBe('mug');
    expect(glassFor({ type: 'Saison', style: 'Dubbel' })).toBe('goblet');
  });
});

describe('distanceKm', () => {
  test('is zero for the same point', () => {
    expect(distanceKm({ lat: 48, lon: 11 }, { lat: 48, lon: 11 })).toBe(0);
  });

  test('is roughly right between Berlin and Munich', () => {
    const distance = distanceKm({ lat: 52.52, lon: 13.405 }, { lat: 48.137, lon: 11.575 });
    expect(distance).toBeGreaterThan(480);
    expect(distance).toBeLessThan(530);
  });

  test('is symmetric', () => {
    const a = { lat: 48, lon: 11 };
    const b = { lat: 52, lon: 13 };
    expect(distanceKm(a, b)).toBeCloseTo(distanceKm(b, a), 6);
  });
});
