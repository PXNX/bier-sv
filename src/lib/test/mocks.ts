// Shared test doubles: an in-memory localStorage, fetch and a few browser APIs.
// Keeping them here means every test file exercises the same realistic mocks.
import type { StorageLike } from '../store/storage.ts';
import type { Tasting } from '../types.ts';

/** Build a complete Tasting with sensible defaults; override only what a test cares about. */
export function makeTasting(overrides: Partial<Tasting> = {}): Tasting {
  return {
    id: 't-test',
    name: 'Test Pils',
    brewery: 'Test Brauerei',
    logo: null,
    type: 'Lager',
    style: 'Pils',
    score: 4,
    flavors: ['Hoppy', 'Bitter'],
    notes: '',
    createdAt: 1_700_000_000_000,
    seed: false,
    ...overrides,
  };
}

/** A Storage-compatible Map with the same throwing-free behaviour as the browser. */
export class MemoryStorage implements StorageLike {
  data = new Map<string, string>();

  getItem(key: string): string | null {
    return this.data.has(key) ? (this.data.get(key) as string) : null;
  }

  setItem(key: string, value: string): void {
    this.data.set(key, String(value));
  }

  removeItem(key: string): void {
    this.data.delete(key);
  }

  clear(): void {
    this.data.clear();
  }

  get length(): number {
    return this.data.size;
  }

  key(index: number): string | null {
    return [...this.data.keys()][index] ?? null;
  }

  /** Fill the mock with JSON-encoded or raw values. */
  seed(values: Record<string, unknown>): this {
    for (const [key, value] of Object.entries(values)) {
      this.setItem(key, typeof value === 'string' ? value : JSON.stringify(value));
    }
    return this;
  }
}

let previousStorage: StorageLike | undefined;

/** Replace globalThis.localStorage and return the fresh mock. */
export function installLocalStorage(initial: Record<string, unknown> = {}): MemoryStorage {
  const storage = new MemoryStorage().seed(initial);
  previousStorage = (globalThis as { localStorage?: StorageLike }).localStorage;
  (globalThis as Record<string, unknown>).localStorage = storage;
  return storage;
}

/** Put the previous localStorage back (or remove it). */
export function restoreLocalStorage(): void {
  if (previousStorage) (globalThis as Record<string, unknown>).localStorage = previousStorage;
  else delete (globalThis as Record<string, unknown>).localStorage;
  previousStorage = undefined;
}

export function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  });
}

/** Swap global fetch for the duration of one test; returns the restore function. */
export function mockFetch(handler: (input: RequestInfo | URL, init?: RequestInit) => Promise<Response>) {
  const original = globalThis.fetch;
  globalThis.fetch = handler as typeof fetch;
  return () => {
    globalThis.fetch = original;
  };
}

/** Answer Open Food Facts lookups with a canned product. */
export function mockOpenFoodFacts(product: unknown, status = 1) {
  return mockFetch(async () => jsonResponse({ status, product }));
}

/** Freeze Date.now so ids and timestamps are deterministic; returns the restore function. */
export function freezeNow(value = 1_700_000_000_000) {
  const original = Date.now;
  Date.now = () => value;
  return () => {
    Date.now = original;
  };
}

/** A tiny deterministic PRNG for tests that need "random" but reproducible picks. */
export function seededRandom(seed = 42): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 0x1_0000_0000;
  };
}

/** Pretend the browser granted a geolocation fix. */
export function mockGeolocation(
  coords: { latitude: number; longitude: number } = { latitude: 48.1, longitude: 11.6 },
) {
  const original = navigator.geolocation;
  Object.defineProperty(navigator, 'geolocation', {
    configurable: true,
    value: {
      getCurrentPosition: (success: PositionCallback) =>
        success({
          coords: {
            ...coords,
            accuracy: 10,
            altitude: null,
            altitudeAccuracy: null,
            heading: null,
            speed: null,
          } as GeolocationCoordinates,
          timestamp: Date.now(),
        } as GeolocationPosition),
    },
  });
  return () => {
    Object.defineProperty(navigator, 'geolocation', { configurable: true, value: original });
  };
}
