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

const TASTINGS_KEY = 'hopnote.tastings.v1';
const FAVORITES_KEY = 'hopnote.favorites.v1';
const DUELS_KEY = 'hopnote.duels.v1';

export class HopnoteState {
  tastings = $state<Tasting[]>(readJson(browserStorage(), TASTINGS_KEY, seedTastings()));
  favorites = $state<string[]>(readJson(browserStorage(), FAVORITES_KEY, []));
  duels = $state<DuelVote[]>(readJson(browserStorage(), DUELS_KEY, []));
  private lastDeleted: { tasting: Tasting; index: number; favorite: boolean } | null = null;

  catalog = $derived(catalogFor(this.tastings, seedBeers, germanBeers));
  avgScore = $derived(averageScore(this.tastings));
  flavorCounts = $derived(flavorCounts(this.tastings));
  axisProfile = $derived(axisProfile(this.tastings));
  topStyle = $derived(topStyle(this.tastings));
  topFlavor = $derived(topFlavor(this.tastings));

  addTasting(data: TastingDraft): Tasting {
    const name = (data.name || '').trim();
    const match = this.catalog.find((beer) => beer.name.toLowerCase() === name.toLowerCase());
    const tasting = {
      id: `t-${Date.now()}`,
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
    writeJson(browserStorage(), TASTINGS_KEY, this.tastings);
    return tasting;
  }

  updateTasting(id: string, data: TastingDraft): void {
    this.tastings = this.tastings.map((tasting) =>
      tasting.id === id
        ? {
            ...tasting,
            name: (data.name || '').trim() || tasting.name,
            type: data.type,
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
    writeJson(browserStorage(), TASTINGS_KEY, this.tastings);
  }

  removeTasting(id: string): Tasting | null {
    const index = this.tastings.findIndex((tasting) => tasting.id === id);
    if (index < 0) return null;
    const { list, removed } = removeAt(this.tastings, index);
    if (!removed) return null;
    this.lastDeleted = { tasting: removed, index, favorite: this.favorites.includes(id) };
    this.tastings = list;
    writeJson(browserStorage(), TASTINGS_KEY, this.tastings);
    this.favorites = this.favorites.filter((favorite) => favorite !== id);
    writeJson(browserStorage(), FAVORITES_KEY, this.favorites);
    return removed;
  }

  undoDelete(): void {
    if (!this.lastDeleted) return;
    const { tasting, index, favorite } = this.lastDeleted;
    this.tastings = insertAt(this.tastings, index, tasting);
    writeJson(browserStorage(), TASTINGS_KEY, this.tastings);
    if (favorite && !this.favorites.includes(tasting.id)) {
      this.favorites = [...this.favorites, tasting.id];
      writeJson(browserStorage(), FAVORITES_KEY, this.favorites);
    }
    this.lastDeleted = null;
  }

  toggleFavorite(id: string): void {
    this.favorites = this.favorites.includes(id)
      ? this.favorites.filter((favorite) => favorite !== id)
      : [...this.favorites, id];
    writeJson(browserStorage(), FAVORITES_KEY, this.favorites);
  }

  recordDuel(winnerId: string, loserId: string): void {
    this.duels = [...this.duels, { winnerId, loserId, at: Date.now() }];
    writeJson(browserStorage(), DUELS_KEY, this.duels);
  }
}

export const state = new HopnoteState();
