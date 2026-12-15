import type { DuelVote, Tasting, TastingDraft } from '../types';
import { seedBeers, seedTastings } from '../data/beers.ts';
import { germanBeers } from '../data/germanBeers.ts';
import {
  averageScore,
  axisProfile,
  catalogFor,
  flavorCounts,
  insertAt,
  removeAt,
  topFlavor,
  topStyle,
} from './journal.ts';
import { browserStorage, readJson, writeJson } from './storage.ts';
import { notify } from './ui.svelte.ts';

const TASTINGS_KEY = 'hopnote.tastings.v1';
const FAVORITES_KEY = 'hopnote.favorites.v1';
const WISHLIST_KEY = 'hopnote.wishlist.v1';
const DUELS_KEY = 'hopnote.duels.v1';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

const text = (value: unknown, fallback = '') => (typeof value === 'string' ? value : fallback);
const count = (value: unknown) => (typeof value === 'number' && Number.isFinite(value) ? value : null);

/** Rebuild one stored tasting, dropping anything that would break a view later. */
function normalizeTasting(value: unknown): Tasting | null {
  if (!isRecord(value) || typeof value.id !== 'string' || typeof value.name !== 'string') return null;
  const score = Number(value.score);
  const createdAt = Number(value.createdAt);
  if (!Number.isFinite(score) || !Number.isFinite(createdAt)) return null;
  const type = text(value.type, 'Lager');
  const coords =
    Array.isArray(value.coords) &&
    value.coords.length === 2 &&
    value.coords.every((point) => typeof point === 'number')
      ? ([value.coords[0], value.coords[1]] as [number, number])
      : undefined;
  const tasting: Tasting = {
    id: value.id,
    name: value.name,
    brewery: text(value.brewery),
    logo: text(value.logo) || null,
    type,
    style: text(value.style, type),
    score: Math.min(5, Math.max(0, score)),
    flavors: Array.isArray(value.flavors)
      ? value.flavors.filter((flavor): flavor is string => typeof flavor === 'string')
      : [],
    notes: text(value.notes),
    createdAt,
    seed: value.seed === true,
  };
  // Keep optional fields absent when they were never stored, so a round trip is lossless.
  if (typeof value.ean === 'string') tasting.ean = value.ean;
  if (typeof value.image === 'string') tasting.image = value.image;
  if (typeof value.quantity === 'string') tasting.quantity = value.quantity;
  if (typeof value.city === 'string') tasting.city = value.city;
  if (coords) tasting.coords = coords;
  if (typeof value.accent === 'string') tasting.accent = value.accent;
  if (count(value.reviews) !== null) tasting.reviews = count(value.reviews) as number;
  if (typeof value.description === 'string') tasting.description = value.description;
  if (count(value.price) !== null) tasting.price = count(value.price);
  if (count(value.abv) !== null) tasting.abv = count(value.abv);
  return tasting;
}

function readTastings(): Tasting[] {
  const raw = readJson<unknown>(browserStorage(), TASTINGS_KEY, null);
  if (!Array.isArray(raw)) return seedTastings();
  return raw.map(normalizeTasting).filter((tasting): tasting is Tasting => tasting !== null);
}

function readStrings(key: string): string[] {
  const raw = readJson<unknown>(browserStorage(), key, []);
  return Array.isArray(raw) ? raw.filter((item): item is string => typeof item === 'string') : [];
}

function toDuelVote(value: unknown): DuelVote | null {
  if (!isRecord(value) || typeof value.winnerId !== 'string' || typeof value.loserId !== 'string')
    return null;
  return {
    winnerId: value.winnerId,
    loserId: value.loserId,
    at: typeof value.at === 'number' && Number.isFinite(value.at) ? value.at : 0,
  };
}

function readDuels(): DuelVote[] {
  const raw = readJson<unknown>(browserStorage(), DUELS_KEY, []);
  return Array.isArray(raw) ? raw.map(toDuelVote).filter((vote): vote is DuelVote => vote !== null) : [];
}

export class HopnoteState {
  tastings = $state<Tasting[]>(readTastings());
  favorites = $state<string[]>(readStrings(FAVORITES_KEY));
  wishlist = $state<string[]>(readStrings(WISHLIST_KEY));
  duels = $state<DuelVote[]>(readDuels());
  private lastDeleted: { tasting: Tasting; index: number; favorite: boolean; wished: boolean } | null = null;

  catalog = $derived(catalogFor(this.tastings, seedBeers, germanBeers));
  avgScore = $derived(averageScore(this.tastings));
  flavorCounts = $derived(flavorCounts(this.tastings));
  axisProfile = $derived(axisProfile(this.tastings));
  topStyle = $derived(topStyle(this.tastings));
  topFlavor = $derived(topFlavor(this.tastings));

  private save(key: string, value: unknown): void {
    if (!writeJson(browserStorage(), key, value)) {
      notify('Could not save on this device - storage may be full');
    }
  }

  addTasting(data: TastingDraft): Tasting {
    const name = (data.name || '').trim();
    const match = this.catalog.find((beer) => beer.name.toLowerCase() === name.toLowerCase());
    const id =
      typeof crypto !== 'undefined' && 'randomUUID' in crypto
        ? `t-${crypto.randomUUID()}`
        : `t-${Date.now()}-${Math.round(Math.random() * 1e6)}`;
    const tasting = {
      id,
      name: name || `Untitled ${data.type}`,
      brewery: data.brewery || match?.brewery || '',
      logo: match?.logo || null,
      ean: data.ean || null,
      image: data.image || null,
      quantity: data.quantity || '',
      price: data.price ?? null,
      abv: data.abv ?? null,
      type: data.type,
      style: data.type,
      score: Number(data.score),
      flavors: [...data.flavors],
      notes: data.notes.trim(),
      createdAt: Date.now(),
      seed: false,
    };
    this.tastings = [tasting, ...this.tastings];
    this.save(TASTINGS_KEY, this.tastings);
    return tasting;
  }

  updateTasting(id: string, data: TastingDraft): void {
    this.tastings = this.tastings.map((tasting) =>
      tasting.id === id
        ? {
            ...tasting,
            name: (data.name || '').trim() || tasting.name,
            type: data.type,
            style: data.type,
            score: Number(data.score),
            flavors: [...data.flavors],
            notes: data.notes.trim(),
            ean: data.ean || null,
            brewery: data.brewery || tasting.brewery,
            image: data.image || null,
            quantity: data.quantity || '',
            price: data.price ?? null,
            abv: data.abv ?? null,
          }
        : tasting,
    );
    this.save(TASTINGS_KEY, this.tastings);
  }

  removeTasting(id: string): Tasting | null {
    const index = this.tastings.findIndex((tasting) => tasting.id === id);
    if (index < 0) return null;
    const { list, removed } = removeAt(this.tastings, index);
    if (!removed) return null;
    this.lastDeleted = {
      tasting: removed,
      index,
      favorite: this.favorites.includes(id),
      wished: this.wishlist.includes(id),
    };
    this.tastings = list;
    this.save(TASTINGS_KEY, this.tastings);
    this.favorites = this.favorites.filter((favorite) => favorite !== id);
    this.save(FAVORITES_KEY, this.favorites);
    this.wishlist = this.wishlist.filter((wished) => wished !== id);
    this.save(WISHLIST_KEY, this.wishlist);
    return removed;
  }

  undoDelete(): void {
    if (!this.lastDeleted) return;
    const { tasting, index, favorite, wished } = this.lastDeleted;
    this.tastings = insertAt(this.tastings, index, tasting);
    this.save(TASTINGS_KEY, this.tastings);
    if (favorite && !this.favorites.includes(tasting.id)) {
      this.favorites = [...this.favorites, tasting.id];
      this.save(FAVORITES_KEY, this.favorites);
    }
    if (wished && !this.wishlist.includes(tasting.id)) {
      this.wishlist = [...this.wishlist, tasting.id];
      this.save(WISHLIST_KEY, this.wishlist);
    }
    this.lastDeleted = null;
  }

  toggleFavorite(id: string): void {
    this.favorites = this.favorites.includes(id)
      ? this.favorites.filter((favorite) => favorite !== id)
      : [...this.favorites, id];
    this.save(FAVORITES_KEY, this.favorites);
  }

  toggleWish(id: string): void {
    this.wishlist = this.wishlist.includes(id)
      ? this.wishlist.filter((wished) => wished !== id)
      : [...this.wishlist, id];
    this.save(WISHLIST_KEY, this.wishlist);
  }

  /** Once a beer is poured, it leaves the want-to-try shelf. */
  unwish(id: string): void {
    if (!this.wishlist.includes(id)) return;
    this.wishlist = this.wishlist.filter((wished) => wished !== id);
    this.save(WISHLIST_KEY, this.wishlist);
  }

  recordDuel(winnerId: string, loserId: string): void {
    this.duels = [...this.duels, { winnerId, loserId, at: Date.now() }];
    this.save(DUELS_KEY, this.duels);
  }

  /** Everything a backup file needs, as plain data. */
  snapshot(): { tastings: Tasting[]; favorites: string[]; wishlist: string[]; duels: DuelVote[] } {
    return {
      tastings: [...this.tastings],
      favorites: [...this.favorites],
      wishlist: [...this.wishlist],
      duels: [...this.duels],
    };
  }

  /**
   * Fold a restored backup into this device without dropping anything already
   * here. Unknown entries are ignored like any other damaged stored data.
   * Returns how many tastings were new.
   */
  merge(journal: { tastings?: unknown; favorites?: unknown; wishlist?: unknown; duels?: unknown }): number {
    const incoming = Array.isArray(journal.tastings)
      ? journal.tastings.map(normalizeTasting).filter((tasting): tasting is Tasting => tasting !== null)
      : [];
    const known = new Set(this.tastings.map((tasting) => tasting.id));
    const added = incoming.filter((tasting) => !known.has(tasting.id));
    if (added.length) {
      this.tastings = [...this.tastings, ...added].sort((a, b) => b.createdAt - a.createdAt);
      this.save(TASTINGS_KEY, this.tastings);
    }

    const merged = (current: string[], value: unknown): string[] => [
      ...new Set([
        ...current,
        ...(Array.isArray(value) ? value.filter((item): item is string => typeof item === 'string') : []),
      ]),
    ];
    const favorites = merged(this.favorites, journal.favorites);
    if (favorites.length !== this.favorites.length) {
      this.favorites = favorites;
      this.save(FAVORITES_KEY, favorites);
    }
    const wishlist = merged(this.wishlist, journal.wishlist);
    if (wishlist.length !== this.wishlist.length) {
      this.wishlist = wishlist;
      this.save(WISHLIST_KEY, wishlist);
    }

    const duelKey = (vote: DuelVote): string => `${vote.winnerId}>${vote.loserId}@${vote.at}`;
    const seen = new Set(this.duels.map(duelKey));
    const freshDuels = (Array.isArray(journal.duels) ? journal.duels : [])
      .map(toDuelVote)
      .filter((vote): vote is DuelVote => vote !== null && !seen.has(duelKey(vote)));
    if (freshDuels.length) {
      this.duels = [...this.duels, ...freshDuels];
      this.save(DUELS_KEY, this.duels);
    }

    return added.length;
  }
}

export const state = new HopnoteState();
