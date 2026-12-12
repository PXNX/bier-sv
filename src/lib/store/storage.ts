/** A minimal subset of the Web Storage API that the journal actually needs. */
export type StorageLike = {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
};

/** The browser's localStorage, or undefined during prerendering / tests without a DOM. */
export function browserStorage(): StorageLike | undefined {
  try {
    return typeof localStorage === 'undefined' ? undefined : localStorage;
  } catch {
    // Access can throw when storage is disabled by privacy settings.
    return undefined;
  }
}

/** Read and parse JSON, falling back quietly when the value is missing or corrupt. */
export function readJson<T>(storage: StorageLike | undefined, key: string, fallback: T): T {
  if (!storage) return fallback;
  try {
    const raw = storage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

/** Persist JSON. Returns false when storage is full or unavailable. */
export function writeJson(storage: StorageLike | undefined, key: string, value: unknown): boolean {
  if (!storage) return false;
  try {
    storage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}
