// Pure journal statistics. Everything here takes a plain array so it can be
// unit-tested without runes, a DOM or localStorage.
import type { Beer, Tasting } from '../types';
import { flavorAxes, flavors, typeAccent } from '../data/beers.ts';

/** Merge the user's own tastings with the two read-only catalogues. */
export function catalogFor(tastings: Tasting[], seedBeers: Beer[], germanBeers: Beer[]): Beer[] {
  const own: Beer[] = tastings
    .filter((tasting) => !tasting.seed)
    .map((tasting) => ({
      ...tasting,
      accent: typeAccent(tasting.type),
      reviews: 1,
      userMade: true,
      description: tasting.notes || `A ${tasting.type.toLowerCase()} you logged by flavour.`,
    }));
  return [...own, ...seedBeers, ...germanBeers];
}

export function averageScore(tastings: Tasting[]): number {
  if (!tastings.length) return 0;
  let total = 0;
  for (const tasting of tastings) total += Number(tasting.score);
  return total / tastings.length;
}

export function flavorCounts(tastings: Tasting[]): { id: string; count: number }[] {
  const counts = new Map<string, number>(flavors.map((flavor) => [flavor.id, 0]));
  for (const tasting of tastings) {
    for (const flavor of tasting.flavors) {
      if (counts.has(flavor)) counts.set(flavor, (counts.get(flavor) as number) + 1);
    }
  }
  return flavors
    .map((flavor) => ({ id: flavor.id, count: counts.get(flavor.id) as number }))
    .sort((a, b) => b.count - a.count);
}

export function axisProfile(tastings: Tasting[]): { id: string; value: number }[] {
  if (!tastings.length) return flavorAxes.map((axis) => ({ id: axis.id, value: 0 }));
  return flavorAxes.map((axis) => {
    let hits = 0;
    for (const tasting of tastings) {
      if (axis.flavors.some((flavor) => tasting.flavors.includes(flavor))) hits += 1;
    }
    return { id: axis.id, value: hits / tastings.length };
  });
}

/** The most frequent value, or an em dash when there is nothing to count. */
export function mostCommon(values: string[]): string {
  const counts = new Map<string, number>();
  for (const value of values) counts.set(value, (counts.get(value) || 0) + 1);
  let best = '—';
  let bestCount = 0;
  for (const [value, count] of counts) {
    if (count > bestCount) {
      best = value;
      bestCount = count;
    }
  }
  return best;
}

export function topStyle(tastings: Tasting[]): string {
  return mostCommon(tastings.map((tasting) => tasting.type));
}

export function topFlavor(tastings: Tasting[]): string {
  const [first] = flavorCounts(tastings);
  return first && first.count > 0 ? first.id : '—';
}

/** Remove one entry and return the list plus what was removed (for undo). */
export function removeAt<T>(list: T[], index: number): { list: T[]; removed: T | null } {
  if (index < 0 || index >= list.length) return { list, removed: null };
  return { list: [...list.slice(0, index), ...list.slice(index + 1)], removed: list[index] };
}

/** Re-insert an entry at its old position, clamped to the current length. */
export function insertAt<T>(list: T[], index: number, value: T): T[] {
  const at = Math.max(0, Math.min(index, list.length));
  return [...list.slice(0, at), value, ...list.slice(at)];
}
