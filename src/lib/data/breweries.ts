import type { Beer } from '../types';
import { germanBeers } from './germanBeers.ts';
import { seedBeers } from './beers.ts';

export type BreweryEntry = {
  slug: string;
  name: string;
  city: string;
  coords: [number, number] | null;
  beers: Beer[];
};

/** A URL-safe key for a brewery name: umlauts spelled out, everything else dashed. */
export function brewerySlug(name: string): string {
  return name
    .toLowerCase()
    .replace(/ä/g, 'ae')
    .replace(/ö/g, 'oe')
    .replace(/ü/g, 'ue')
    .replace(/ß/g, 'ss')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/** The catalogue's breweries, each with all of its beers, sorted by name. */
export function breweryIndex(catalog?: Beer[]): BreweryEntry[] {
  // Without an explicit catalogue the atlas is indexed once and reused: callers
  // treat the result as read-only (breweryBySlug does, as does the map page).
  if (!catalog) return (atlas ??= buildIndex([...germanBeers, ...seedBeers]));
  return buildIndex(catalog);
}

let atlas: BreweryEntry[] | undefined;

function buildIndex(catalog: Beer[]): BreweryEntry[] {
  const bySlug = new Map<string, BreweryEntry>();
  for (const beer of catalog) {
    const name = (beer.brewery || '').trim();
    if (!name) continue;
    const slug = brewerySlug(name);
    if (!slug) continue;
    const entry = bySlug.get(slug) ?? {
      slug,
      name,
      city: beer.city || '',
      coords: beer.coords ?? null,
      beers: [],
    };
    entry.beers.push(beer);
    if (!entry.city && beer.city) entry.city = beer.city;
    if (!entry.coords && beer.coords) entry.coords = beer.coords;
    bySlug.set(slug, entry);
  }
  return [...bySlug.values()].sort((a, b) => a.name.localeCompare(b.name, 'de'));
}

export function breweryBySlug(slug: string, catalog?: Beer[]): BreweryEntry | undefined {
  return breweryIndex(catalog).find((entry) => entry.slug === slug);
}
