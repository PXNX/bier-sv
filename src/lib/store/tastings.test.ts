import { afterEach, describe, expect, test } from 'bun:test';
import { seedTastings } from '../data/beers.ts';
import {
  freezeNow,
  installLocalStorage,
  makeTasting,
  restoreLocalStorage,
  type MemoryStorage,
} from '../test/mocks.ts';
import { HopnoteState } from './tastings.svelte.ts';

const TASTINGS_KEY = 'hopnote.tastings.v1';
const FAVORITES_KEY = 'hopnote.favorites.v1';
const WISHLIST_KEY = 'hopnote.wishlist.v1';
const DUELS_KEY = 'hopnote.duels.v1';

afterEach(restoreLocalStorage);

function setup(initial: Record<string, unknown> = {}): { storage: MemoryStorage; store: HopnoteState } {
  const storage = installLocalStorage(initial);
  return { storage, store: new HopnoteState() };
}

describe('HopnoteState initialisation', () => {
  test('falls back to the seed journal', () => {
    const { store } = setup();
    expect(store.tastings).toHaveLength(seedTastings().length);
    expect(store.favorites).toEqual([]);
    expect(store.duels).toEqual([]);
  });

  test('reads persisted tastings, favourites and duels', () => {
    const tasting = makeTasting({ id: 'persisted' });
    const { store } = setup({
      [TASTINGS_KEY]: [tasting],
      [FAVORITES_KEY]: ['persisted'],
      [DUELS_KEY]: [{ winnerId: 'a', loserId: 'b', at: 1 }],
    });
    expect(store.tastings).toEqual([tasting]);
    expect(store.favorites).toEqual(['persisted']);
    expect(store.duels).toHaveLength(1);
  });

  test('ignores corrupt storage entries', () => {
    const { store } = setup({ [TASTINGS_KEY]: '{broken', [FAVORITES_KEY]: 'also broken' });
    expect(store.tastings).toHaveLength(seedTastings().length);
    expect(store.favorites).toEqual([]);
  });

  test('drops persisted entries with the wrong shape', () => {
    const { store } = setup({
      [TASTINGS_KEY]: [{ id: 'x' }, null, 'nope', { ...makeTasting({ id: 'ok' }), flavors: 'not-an-array' }],
      [FAVORITES_KEY]: ['a', 42, null],
      [DUELS_KEY]: [{ winnerId: 'a' }, { winnerId: 'a', loserId: 'b', at: 1 }],
    });
    expect(store.tastings).toHaveLength(1);
    expect(store.tastings[0].id).toBe('ok');
    expect(store.tastings[0].flavors).toEqual([]);
    expect(store.favorites).toEqual(['a']);
    expect(store.duels).toEqual([{ winnerId: 'a', loserId: 'b', at: 1 }]);
  });

  test('falls back to the seed journal when the stored value is not a list', () => {
    const { store } = setup({ [TASTINGS_KEY]: { id: 'not-a-list' } });
    expect(store.tastings).toHaveLength(seedTastings().length);
  });

  test('computes the derived statistics from the journal', () => {
    const { store } = setup({
      [TASTINGS_KEY]: [
        makeTasting({ id: 'a', type: 'IPA', score: 5, flavors: ['Hoppy', 'Bitter'] }),
        makeTasting({ id: 'b', type: 'Lager', score: 3, flavors: ['Hoppy', 'Malty'] }),
      ],
    });
    expect(store.avgScore).toBe(4);
    expect(store.topStyle).toBe('IPA');
    expect(store.topFlavor).toBe('Hoppy');
    expect(store.flavorCounts.find((entry) => entry.id === 'Hoppy')?.count).toBe(2);
    expect(store.axisProfile.length).toBeGreaterThan(0);
  });

  test('merges user tastings into the catalog ahead of the seed beers', () => {
    const { store } = setup({ [TASTINGS_KEY]: [makeTasting({ id: 'mine', name: 'My Beer' })] });
    expect(store.catalog[0]).toMatchObject({ id: 'mine', userMade: true });
  });
});

describe('addTasting', () => {
  test('prepends a tasting, trims the name and persists it', () => {
    const { store, storage } = setup();
    const restore = freezeNow(1_700_000_000_000);
    const saved = store.addTasting({
      name: '  Weihenstephaner Helles  ',
      type: 'Lager',
      score: 4.5,
      flavors: ['Malty'],
      notes: '  soft  ',
    });
    restore();

    expect(saved.name).toBe('Weihenstephaner Helles');
    expect(saved.brewery).toBe('Weihenstephan');
    expect(saved.score).toBe(4.5);
    expect(saved.notes).toBe('soft');
    expect(saved.seed).toBe(false);
    expect(saved.createdAt).toBe(1_700_000_000_000);
    expect(store.tastings[0]).toBe(saved);
    expect(JSON.parse(storage.getItem(TASTINGS_KEY) || '[]')[0].name).toBe('Weihenstephaner Helles');
  });

  test('names a blank tasting after its style', () => {
    const { store } = setup();
    const saved = store.addTasting({ name: '   ', type: 'Stout', score: 3, flavors: [], notes: '' });
    expect(saved.name).toBe('Untitled Stout');
  });

  test('keeps EAN, image, quantity, price and ABV', () => {
    const { store } = setup();
    const saved = store.addTasting({
      name: 'Scanned',
      type: 'IPA',
      score: 4,
      flavors: ['Hoppy'],
      notes: '',
      ean: '4006381333931',
      image: 'https://example.com/beer.jpg',
      quantity: '500 ml',
      price: 3.49,
      abv: 6.2,
    });
    expect(saved).toMatchObject({
      ean: '4006381333931',
      image: 'https://example.com/beer.jpg',
      quantity: '500 ml',
      price: 3.49,
      abv: 6.2,
    });
  });

  test('survives storage that refuses to write', () => {
    const storage = installLocalStorage();
    storage.setItem = () => {
      throw new Error('QuotaExceededError');
    };
    const store = new HopnoteState();
    const saved = store.addTasting({ name: 'Still here', type: 'Lager', score: 4, flavors: [], notes: '' });
    expect(store.tastings[0]).toBe(saved);
  });
});

describe('updateTasting', () => {
  test('updates editable fields and persists', () => {
    const { store, storage } = setup({ [TASTINGS_KEY]: [makeTasting({ id: 'edit-me', name: 'Old' })] });
    store.updateTasting('edit-me', {
      name: 'New name',
      type: 'IPA',
      score: 5,
      flavors: ['Hoppy'],
      notes: 'better',
      brewery: 'New Brewery',
      price: 4,
      abv: 7,
    });
    expect(store.tastings[0]).toMatchObject({
      name: 'New name',
      type: 'IPA',
      score: 5,
      flavors: ['Hoppy'],
      notes: 'better',
      brewery: 'New Brewery',
      price: 4,
      abv: 7,
    });
    expect(JSON.parse(storage.getItem(TASTINGS_KEY) || '[]')[0].name).toBe('New name');
  });

  test('keeps the old name when the new one is blank', () => {
    const { store } = setup({ [TASTINGS_KEY]: [makeTasting({ id: 'keep-name', name: 'Keep me' })] });
    store.updateTasting('keep-name', { name: '  ', type: 'Lager', score: 3, flavors: [], notes: '' });
    expect(store.tastings[0].name).toBe('Keep me');
  });

  test('leaves other tastings untouched', () => {
    const { store } = setup({
      [TASTINGS_KEY]: [makeTasting({ id: 'a', name: 'A' }), makeTasting({ id: 'b', name: 'B' })],
    });
    store.updateTasting('a', { name: 'A2', type: 'Lager', score: 3, flavors: [], notes: '' });
    expect(store.tastings[1].name).toBe('B');
  });
});

describe('removeTasting and undoDelete', () => {
  test('removes by id, drops the favourite and persists', () => {
    const { store, storage } = setup({
      [TASTINGS_KEY]: [makeTasting({ id: 'keep' }), makeTasting({ id: 'gone' })],
      [FAVORITES_KEY]: ['gone'],
    });
    const removed = store.removeTasting('gone');
    expect(removed?.id).toBe('gone');
    expect(store.tastings.map((tasting) => tasting.id)).toEqual(['keep']);
    expect(store.favorites).toEqual([]);
    expect(JSON.parse(storage.getItem(TASTINGS_KEY) || '[]')).toHaveLength(1);
  });

  test('returns null for an unknown id', () => {
    const { store } = setup();
    expect(store.removeTasting('nope')).toBeNull();
  });

  test('undo puts the tasting back at its old index and restores the favourite', () => {
    const { store } = setup({
      [TASTINGS_KEY]: [makeTasting({ id: 'a' }), makeTasting({ id: 'b' }), makeTasting({ id: 'c' })],
      [FAVORITES_KEY]: ['b'],
    });
    store.removeTasting('b');
    store.undoDelete();
    expect(store.tastings.map((tasting) => tasting.id)).toEqual(['a', 'b', 'c']);
    expect(store.favorites).toEqual(['b']);
  });

  test('undo is a no-op when nothing was deleted', () => {
    const { store } = setup();
    const before = store.tastings;
    store.undoDelete();
    expect(store.tastings).toBe(before);
  });
});

describe('merge (restored backup)', () => {
  test('adds unknown tastings, keeps the existing and sorts newest first', () => {
    const { store } = setup({ [TASTINGS_KEY]: [makeTasting({ id: 'old', createdAt: 100 })] });
    const added = store.merge({
      tastings: [makeTasting({ id: 'new', createdAt: 300 }), makeTasting({ id: 'old', createdAt: 100 })],
    });
    expect(added).toBe(1);
    expect(store.tastings.map((tasting) => tasting.id)).toEqual(['new', 'old']);
  });

  test('unions favourites and want-to-try and ignores damaged entries', () => {
    const { store } = setup({ [FAVORITES_KEY]: ['a'], [WISHLIST_KEY]: ['w1'] });
    store.merge({ favorites: ['a', 'b', 42], wishlist: ['w2'] });
    expect(store.favorites).toEqual(['a', 'b']);
    expect(store.wishlist).toEqual(['w1', 'w2']);
  });

  test('adds only duels that are not already recorded', () => {
    const duel = { winnerId: 'a', loserId: 'b', at: 1 };
    const { store } = setup({ [DUELS_KEY]: [duel] });
    store.merge({ duels: [duel, { winnerId: 'b', loserId: 'c', at: 2 }] });
    expect(store.duels).toHaveLength(2);
  });

  test('ignores a journal that is not an object of lists', () => {
    const { store } = setup();
    expect(store.merge({ tastings: 'nope', favorites: 7, duels: {} })).toBe(0);
  });
});

describe('favourites and duels', () => {
  test('toggleFavorite adds then removes and persists', () => {
    const { store, storage } = setup();
    store.toggleFavorite('beer-1');
    expect(store.favorites).toEqual(['beer-1']);
    expect(JSON.parse(storage.getItem(FAVORITES_KEY) || '[]')).toEqual(['beer-1']);
    store.toggleFavorite('beer-1');
    expect(store.favorites).toEqual([]);
  });

  test('toggleWish adds, removes and persists', () => {
    const { store, storage } = setup();
    store.toggleWish('beer-2');
    expect(store.wishlist).toEqual(['beer-2']);
    expect(JSON.parse(storage.getItem(WISHLIST_KEY) || '[]')).toEqual(['beer-2']);
    store.toggleWish('beer-2');
    expect(store.wishlist).toEqual([]);
  });

  test('unwish drops a beer once it is poured', () => {
    const { store } = setup({ [WISHLIST_KEY]: ['beer-2'] });
    store.unwish('beer-2');
    expect(store.wishlist).toEqual([]);
  });

  test('undo restores the want-to-try bookmark too', () => {
    const { store } = setup({
      [TASTINGS_KEY]: [makeTasting({ id: 'b' })],
      [WISHLIST_KEY]: ['b'],
    });
    store.removeTasting('b');
    expect(store.wishlist).toEqual([]);
    store.undoDelete();
    expect(store.wishlist).toEqual(['b']);
  });

  test('recordDuel appends a vote with a timestamp', () => {
    const { store, storage } = setup();
    const restore = freezeNow(1234);
    store.recordDuel('winner', 'loser');
    restore();
    expect(store.duels).toEqual([{ winnerId: 'winner', loserId: 'loser', at: 1234 }]);
    expect(JSON.parse(storage.getItem(DUELS_KEY) || '[]')).toHaveLength(1);
  });
});
