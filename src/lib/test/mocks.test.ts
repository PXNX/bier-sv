import { afterEach, describe, expect, test } from 'bun:test';
import {
  freezeNow,
  installLocalStorage,
  jsonResponse,
  makeTasting,
  MemoryStorage,
  mockFetch,
  mockOpenFoodFacts,
  restoreLocalStorage,
  seededRandom,
} from './mocks.ts';

afterEach(restoreLocalStorage);

describe('MemoryStorage', () => {
  test('behaves like a Web Storage', () => {
    const storage = new MemoryStorage();
    expect(storage.getItem('missing')).toBeNull();
    storage.setItem('a', '1');
    storage.setItem('b', '2');
    expect(storage.length).toBe(2);
    expect(storage.key(0)).toBe('a');
    expect(storage.key(9)).toBeNull();
    storage.removeItem('a');
    expect(storage.getItem('a')).toBeNull();
    storage.clear();
    expect(storage.length).toBe(0);
  });

  test('seed JSON-encodes objects and keeps strings raw', () => {
    const storage = new MemoryStorage().seed({ object: { a: 1 }, raw: 'text' });
    expect(storage.getItem('object')).toBe('{"a":1}');
    expect(storage.getItem('raw')).toBe('text');
  });
});

describe('installLocalStorage', () => {
  test('installs and restores the global storage', () => {
    const storage = installLocalStorage({ hello: 'world' });
    expect((globalThis as unknown as { localStorage?: MemoryStorage }).localStorage).toBe(storage);
    expect(storage.getItem('hello')).toBe('world');
    restoreLocalStorage();
    expect((globalThis as unknown as { localStorage?: MemoryStorage }).localStorage).toBeUndefined();
  });
});

describe('fetch mocks', () => {
  test('jsonResponse returns JSON with the given status', async () => {
    const response = jsonResponse({ ok: true }, 201);
    expect(response.status).toBe(201);
    expect(response.headers.get('content-type')).toContain('application/json');
    expect(await response.json()).toEqual({ ok: true });
  });

  test('mockFetch swaps fetch and restores it', async () => {
    const original = globalThis.fetch;
    const restore = mockFetch(async () => jsonResponse('hi'));
    expect(await (await fetch('https://example.com')).json()).toBe('hi');
    restore();
    expect(globalThis.fetch).toBe(original);
  });

  test('mockOpenFoodFacts answers with a product payload', async () => {
    const restore = mockOpenFoodFacts({ product_name: 'Pils' });
    const body = await (await fetch('https://world.openfoodfacts.org/api/v2/product/1')).json();
    expect(body).toEqual({ status: 1, product: { product_name: 'Pils' } });
    restore();
  });
});

describe('time and randomness mocks', () => {
  test('freezeNow pins Date.now and restores it', () => {
    const original = Date.now;
    const restore = freezeNow(42);
    expect(Date.now()).toBe(42);
    restore();
    expect(Date.now).toBe(original);
  });

  test('seededRandom is deterministic and bounded', () => {
    const first = seededRandom(7);
    const second = seededRandom(7);
    for (let index = 0; index < 20; index += 1) {
      const value = first();
      expect(value).toBe(second());
      expect(value).toBeGreaterThanOrEqual(0);
      expect(value).toBeLessThan(1);
    }
    expect(seededRandom(1)()).not.toBe(seededRandom(2)());
  });
});

describe('makeTasting', () => {
  test('fills every required field with defaults', () => {
    const tasting = makeTasting();
    expect(tasting).toMatchObject({
      id: 't-test',
      name: 'Test Pils',
      type: 'Lager',
      style: 'Pils',
      score: 4,
      seed: false,
    });
    expect(tasting.flavors.length).toBeGreaterThan(0);
  });

  test('applies overrides without dropping defaults', () => {
    const tasting = makeTasting({ id: 'custom', score: 1, flavors: ['Sweet'] });
    expect(tasting.id).toBe('custom');
    expect(tasting.score).toBe(1);
    expect(tasting.flavors).toEqual(['Sweet']);
    expect(tasting.name).toBe('Test Pils');
  });
});
