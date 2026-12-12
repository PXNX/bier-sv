import { describe, expect, test } from 'bun:test';
import { jsonResponse, mockFetch, mockOpenFoodFacts } from '../test/mocks.ts';
import {
  inferBeerType,
  isValidGtin,
  looksLikeBeer,
  lookupOpenFoodFacts,
  normalizeEan,
  productToDraft,
} from './ean.ts';

describe('normalizeEan', () => {
  test('keeps only digits', () => {
    expect(normalizeEan(' 4006-381 333.931 ')).toBe('4006381333931');
  });
});

describe('isValidGtin', () => {
  test('accepts valid EAN-13, EAN-8 and UPC-A codes', () => {
    expect(isValidGtin('4006381333931')).toBe(true);
    expect(isValidGtin('96385074')).toBe(true);
    expect(isValidGtin('036000291452')).toBe(true);
  });

  test('rejects a wrong check digit and unsupported lengths', () => {
    expect(isValidGtin('4006381333932')).toBe(false);
    expect(isValidGtin('12345')).toBe(false);
    expect(isValidGtin('')).toBe(false);
  });
});

describe('inferBeerType', () => {
  test('maps common category words to Hopnote types', () => {
    expect(inferBeerType({ name: 'Hazy Crane', categories: 'Beers, India Pale Ale' })).toBe('IPA');
    expect(inferBeerType({ name: 'Midnight', categories: 'Beers, Stout' })).toBe('Stout');
    expect(inferBeerType({ name: 'Weizen', categories: 'Beer' })).toBe('Wheat beer');
    expect(inferBeerType({ name: 'Something', categories: 'Beverages, Beers' })).toBe('Lager');
  });
});

describe('looksLikeBeer', () => {
  test('recognises beer categories and stays quiet for other products', () => {
    expect(looksLikeBeer({ name: 'Pils', categories: 'Beers' })).toBe(true);
    expect(looksLikeBeer({ name: 'Würzsalz', categories: 'Gels' })).toBe(false);
  });
});

describe('productToDraft', () => {
  test('builds a new-tasting draft from a lookup result', () => {
    const draft = productToDraft(
      {
        code: '4006381333931',
        name: 'Rothaus Tannenzäpfle',
        brand: 'Rothaus',
        image: 'https://example.com/front.jpg',
        quantity: '500 ml',
        categories: 'Beers, Pils',
        countries: 'Germany',
      },
      '4006381333931',
    );
    expect(draft).toEqual({
      name: 'Rothaus Tannenzäpfle',
      type: 'Lager',
      brewery: 'Rothaus',
      ean: '4006381333931',
      image: 'https://example.com/front.jpg',
      quantity: '500 ml',
      notes: '',
    });
  });

  test('still returns a usable draft when the product was not found', () => {
    expect(productToDraft(null, '4006381333931')).toMatchObject({
      name: '',
      type: 'Lager',
      ean: '4006381333931',
    });
  });
});

describe('lookupOpenFoodFacts', () => {
  test('returns null for an empty code without touching the network', async () => {
    const restore = mockFetch(async () => {
      throw new Error('should not fetch');
    });
    try {
      expect(await lookupOpenFoodFacts('')).toBeNull();
    } finally {
      restore();
    }
  });

  test('maps a product payload into Hopnote fields', async () => {
    const restore = mockOpenFoodFacts({
      product_name: 'Rothaus Tannenzäpfle',
      brands: 'Rothaus, Badische Staatsbrauerei',
      image_front_url: 'https://example.com/front.jpg',
      quantity: 500,
      categories: 'Beers, Pils',
      countries: 'Germany',
    });
    try {
      const product = await lookupOpenFoodFacts(' 4006-381 333931 ');
      expect(product).toEqual({
        code: '4006381333931',
        name: 'Rothaus Tannenzäpfle',
        brand: 'Rothaus',
        image: 'https://example.com/front.jpg',
        quantity: '500',
        categories: 'Beers, Pils',
        countries: 'Germany',
      });
    } finally {
      restore();
    }
  });

  test('returns null when Open Food Facts does not know the code', async () => {
    const restore = mockFetch(async () => jsonResponse({ status: 0 }));
    try {
      expect(await lookupOpenFoodFacts('4006381333931')).toBeNull();
    } finally {
      restore();
    }
  });

  test('throws when the API answers with an HTTP error', async () => {
    const restore = mockFetch(async () => jsonResponse({}, 503));
    try {
      await expect(lookupOpenFoodFacts('4006381333931')).rejects.toThrow('Open Food Facts returned 503');
    } finally {
      restore();
    }
  });

  test('prefers the German product name', async () => {
    const restore = mockOpenFoodFacts({
      product_name: 'Helles',
      product_name_de: 'Helles Lagerbier',
      product_name_en: 'Pale lager',
    });
    try {
      expect((await lookupOpenFoodFacts('1'))?.name).toBe('Helles Lagerbier');
    } finally {
      restore();
    }
  });
});
