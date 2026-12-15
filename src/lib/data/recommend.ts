import type { Beer, Tasting } from '../types';

export type Recommendation = { beer: Beer; reason: string };

export type PalateProfile = {
  /** Flavour id -> weight, normalised to the strongest flavour. */
  flavours: Map<string, number>;
  /** Beer type -> weight, normalised to the strongest type. */
  types: Map<string, number>;
  /** Lowercase names already in the journal, so a suggestion is always new. */
  poured: Set<string>;
};

function normalized(map: Map<string, number>): Map<string, number> {
  const max = Math.max(1, ...map.values());
  return new Map([...map].map(([key, value]) => [key, value / max]));
}

/**
 * A taste profile from the journal, weighted by score: a four-glass pour says
 * more about your palate than a two-glass one. Repeat pours add up.
 */
export function palateProfile(tastings: Tasting[]): PalateProfile {
  const flavours = new Map<string, number>();
  const types = new Map<string, number>();
  for (const tasting of tastings) {
    const weight = Math.max(0.25, Number(tasting.score) ** 2);
    for (const flavour of tasting.flavors) flavours.set(flavour, (flavours.get(flavour) || 0) + weight);
    types.set(tasting.type, (types.get(tasting.type) || 0) + weight);
  }
  return {
    flavours: normalized(flavours),
    types: normalized(types),
    poured: new Set(tastings.map((tasting) => tasting.name.trim().toLowerCase())),
  };
}

/** How well one catalogue beer fits the profile: flavours first, then style, then its own rating. */
export function recommendationScore(beer: Beer, profile: PalateProfile): number {
  const flavorScore =
    beer.flavors.reduce((sum, flavour) => sum + (profile.flavours.get(flavour) ?? 0), 0) /
    Math.max(1, beer.flavors.length);
  const typeScore = profile.types.get(beer.type) ?? 0;
  return flavorScore * 2 + typeScore + beer.score * 0.1;
}

function reasonFor(beer: Beer, profile: PalateProfile): string {
  const matches = beer.flavors.filter((flavour) => (profile.flavours.get(flavour) ?? 0) > 0);
  if (matches.length) return `You often note ${matches.slice(0, 2).join(' and ')}`;
  if (profile.types.has(beer.type)) return `A ${beer.type.toLowerCase()} you tend to rate well`;
  return 'Something new to try';
}

/** Beers from the board that echo your palate, never one you already logged. */
export function recommendBeers(catalog: Beer[], tastings: Tasting[], limit = 3): Recommendation[] {
  if (!tastings.length) return [];
  const profile = palateProfile(tastings);
  return catalog
    .filter((beer) => !profile.poured.has(beer.name.trim().toLowerCase()))
    .map((beer) => ({ beer, score: recommendationScore(beer, profile) }))
    .filter((item) => item.score > 0.2)
    .sort(
      (a, b) => b.score - a.score || b.beer.score - a.beer.score || a.beer.name.localeCompare(b.beer.name),
    )
    .slice(0, limit)
    .map(({ beer }) => ({ beer, reason: reasonFor(beer, profile) }));
}

export type Season = 'winter' | 'spring' | 'summer' | 'autumn';

export function seasonFor(date = new Date()): Season {
  const month = date.getMonth();
  if (month === 11 || month <= 1) return 'winter';
  if (month <= 4) return 'spring';
  if (month <= 7) return 'summer';
  return 'autumn';
}

const SEASON_LABELS: Record<Season, string> = {
  winter: 'Winter',
  spring: 'Spring',
  summer: 'Summer',
  autumn: 'Autumn',
};

export function seasonLabel(date = new Date()): string {
  return SEASON_LABELS[seasonFor(date)];
}

/** The flavours that suit the season: warming in winter, bright and tart in summer. */
export function seasonalFlavours(date = new Date()): string[] {
  switch (seasonFor(date)) {
    case 'winter':
      return ['Roasted', 'Malty', 'Sweet'];
    case 'spring':
      return ['Hoppy', 'Citrusy', 'Mild'];
    case 'summer':
      return ['Carbonated', 'Fruity', 'Sour', 'Dry'];
    case 'autumn':
      return ['Malty', 'Spiced', 'Sweet'];
  }
}

/** Season-appropriate beers, nudged towards the flavours this taster already likes. */
export function seasonalPicks(
  catalog: Beer[],
  tastings: Tasting[],
  date = new Date(),
  limit = 3,
): Recommendation[] {
  const seasonal = seasonalFlavours(date);
  const profile = palateProfile(tastings);
  const label = seasonLabel(date);
  return catalog
    .filter((beer) => !profile.poured.has(beer.name.trim().toLowerCase()))
    .map((beer) => {
      const inSeason = beer.flavors.filter((flavour) => seasonal.includes(flavour)).length;
      const familiar = beer.flavors.filter((flavour) => (profile.flavours.get(flavour) ?? 0) > 0).length;
      return { beer, score: inSeason * 2 + familiar };
    })
    .filter((item) => item.score >= 2)
    .sort(
      (a, b) => b.score - a.score || b.beer.score - a.beer.score || a.beer.name.localeCompare(b.beer.name),
    )
    .slice(0, limit)
    .map(({ beer }) => ({
      beer,
      reason: `${label} pick · ${beer.flavors
        .filter((flavour) => seasonal.includes(flavour))
        .slice(0, 2)
        .join(' and ')}`,
    }));
}
