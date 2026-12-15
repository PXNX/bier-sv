import type { Tasting } from '../types';
import { longestStreak } from './streaks.ts';

export const MONTH_LABELS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

export type MonthCount = { month: number; label: string; count: number };
export type Counted = { id: string; count: number };

export type YearReview = {
  year: number;
  pours: number;
  beers: number;
  breweries: number;
  averageScore: number;
  best: Tasting | null;
  topStyle: string;
  topFlavour: string;
  bestStreak: number;
  months: MonthCount[];
  topFlavours: Counted[];
  topBreweries: Counted[];
};

/** Every year with a pour, newest first - the years the review can show. */
export function yearsIn(tastings: Tasting[]): number[] {
  return [...new Set(tastings.map((tasting) => new Date(tasting.createdAt).getFullYear()))].sort(
    (a, b) => b - a,
  );
}

export function tastingsIn(tastings: Tasting[], year: number): Tasting[] {
  return tastings.filter((tasting) => new Date(tasting.createdAt).getFullYear() === year);
}

function counted(values: string[], limit: number): Counted[] {
  const counts = new Map<string, { id: string; count: number }>();
  for (const value of values) {
    const key = value.trim().toLowerCase();
    if (!key) continue;
    const entry = counts.get(key) || { id: value.trim(), count: 0 };
    entry.count += 1;
    counts.set(key, entry);
  }
  return [...counts.values()].sort((a, b) => b.count - a.count || a.id.localeCompare(b.id)).slice(0, limit);
}

export function yearReview(tastings: Tasting[], year: number): YearReview {
  const inYear = tastingsIn(tastings, year);
  const months: MonthCount[] = MONTH_LABELS.map((label, month) => ({ month, label, count: 0 }));
  for (const tasting of inYear) months[new Date(tasting.createdAt).getMonth()].count += 1;
  const flavours = counted(
    inYear.flatMap((tasting) => tasting.flavors),
    6,
  );
  const breweries = counted(
    inYear.map((tasting) => tasting.brewery),
    5,
  );
  const styles = counted(
    inYear.map((tasting) => tasting.type),
    1,
  );
  const best = inYear.reduce<Tasting | null>(
    (leader, tasting) => (!leader || tasting.score > leader.score ? tasting : leader),
    null,
  );
  return {
    year,
    pours: inYear.length,
    beers: new Set(inYear.map((tasting) => tasting.name.trim().toLowerCase())).size,
    breweries: new Set(inYear.map((tasting) => tasting.brewery.trim().toLowerCase()).filter(Boolean)).size,
    averageScore: inYear.length
      ? inYear.reduce((sum, tasting) => sum + Number(tasting.score), 0) / inYear.length
      : 0,
    best,
    topStyle: styles[0]?.id || 'No pour yet',
    topFlavour: flavours[0]?.id || 'No flavour yet',
    bestStreak: longestStreak(inYear),
    months,
    topFlavours: flavours,
    topBreweries: breweries,
  };
}
