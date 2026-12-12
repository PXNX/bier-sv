import { afterEach, describe, expect, test } from 'bun:test';
import { installLocalStorage, MemoryStorage, restoreLocalStorage } from '../test/mocks.ts';
import { browserStorage, readJson, writeJson } from './storage.ts';

afterEach(restoreLocalStorage);

describe('browserStorage', () => {
  test('returns the installed localStorage', () => {
    const storage = installLocalStorage();
    expect(browserStorage()).toBe(storage);
  });

  test('returns undefined when no storage is available', () => {
    const saved = (globalThis as { localStorage?: Storage }).localStorage;
    delete (globalThis as { localStorage?: Storage }).localStorage;
    expect(browserStorage()).toBeUndefined();
    if (saved) (globalThis as { localStorage?: Storage }).localStorage = saved;
  });
});

describe('readJson', () => {
  test('returns the fallback without storage', () => {
    expect(readJson(undefined, 'missing', { seeds: true })).toEqual({ seeds: true });
  });

  test('parses a stored value', () => {
    const storage = new MemoryStorage().seed({ key: { a: 1, b: ['x'] } });
    expect(readJson<Record<string, unknown> | null>(storage, 'key', null)).toEqual({ a: 1, b: ['x'] });
  });

  test('returns the fallback for missing keys', () => {
    expect(readJson(new MemoryStorage(), 'nope', 42)).toBe(42);
  });

  test('returns the fallback for corrupt JSON', () => {
    const storage = new MemoryStorage().seed({ key: '{not json' });
    expect(readJson(storage, 'key', 'fallback')).toBe('fallback');
  });

  test('returns the fallback when getItem throws', () => {
    const storage = {
      getItem: () => {
        throw new Error('blocked');
      },
      setItem: () => {},
      removeItem: () => {},
    };
    expect(readJson(storage, 'key', 'safe')).toBe('safe');
  });
});

describe('writeJson', () => {
  test('persists JSON and reports success', () => {
    const storage = new MemoryStorage();
    expect(writeJson(storage, 'key', { hello: 'world' })).toBe(true);
    expect(storage.getItem('key')).toBe('{"hello":"world"}');
  });

  test('reports failure when storage is unavailable', () => {
    expect(writeJson(undefined, 'key', 1)).toBe(false);
  });

  test('reports failure when setItem throws (quota / private mode)', () => {
    const storage = {
      getItem: () => null,
      setItem: () => {
        throw new Error('QuotaExceededError');
      },
      removeItem: () => {},
    };
    expect(writeJson(storage, 'key', 'x')).toBe(false);
  });
});
