import type { Tasting } from '../types';
import { longestStreak } from './streaks.ts';

export type AchievementTier = 'bronze' | 'silver' | 'gold';

/**
 * An achievement is a pure view over the journal: it reads the tastings that are
 * already stored and says how far along the taster is. Nothing is invented, so a
 * fresh journal simply has everything still locked.
 */
export type Achievement = {
  id: string;
  label: string;
  hint: string;
  tier: AchievementTier;
  target: number;
  value: (tastings: Tasting[]) => number;
};

export type AchievementProgress = {
  id: string;
  label: string;
  hint: string;
  tier: AchievementTier;
  value: number;
  target: number;
  done: boolean;
};

const distinct = (values: string[]): number => new Set(values.filter(Boolean)).size;

// Quick wins first, then the longer roads, so the grid fills up early and stays worth chasing.
export const achievements: Achievement[] = [
  {
    id: 'first-pour',
    label: 'First pour',
    hint: 'Your first tasting',
    tier: 'bronze',
    target: 1,
    value: (tastings) => tastings.length,
  },
  {
    id: 'ten-pours',
    label: 'Ten pours',
    hint: 'Ten tastings logged',
    tier: 'bronze',
    target: 10,
    value: (tastings) => tastings.length,
  },
  {
    id: 'fifty-pours',
    label: 'Fifty pours',
    hint: 'Fifty tastings logged',
    tier: 'silver',
    target: 50,
    value: (tastings) => tastings.length,
  },
  {
    id: 'hundred-pours',
    label: 'A full cellar',
    hint: 'A hundred tastings logged',
    tier: 'gold',
    target: 100,
    value: (tastings) => tastings.length,
  },
  {
    id: 'style-explorer',
    label: 'Style explorer',
    hint: 'Three different styles',
    tier: 'bronze',
    target: 3,
    value: (tastings) => distinct(tastings.map((tasting) => tasting.type)),
  },
  {
    id: 'all-styles',
    label: 'Every glass',
    hint: 'All six beer families',
    tier: 'gold',
    target: 6,
    value: (tastings) => distinct(tastings.map((tasting) => tasting.type)),
  },
  {
    id: 'flavour-hunter',
    label: 'Flavour hunter',
    hint: 'Six flavours noted',
    tier: 'bronze',
    target: 6,
    value: (tastings) => distinct(tastings.flatMap((tasting) => tasting.flavors)),
  },
  {
    id: 'flavour-scholar',
    label: 'Flavour scholar',
    hint: 'Twenty flavours noted',
    tier: 'silver',
    target: 20,
    value: (tastings) => distinct(tastings.flatMap((tasting) => tasting.flavors)),
  },
  {
    id: 'sour-adventurer',
    label: 'Sour adventurer',
    hint: 'A sour and wild pour',
    tier: 'silver',
    target: 1,
    value: (tastings) => tastings.filter((tasting) => tasting.type === 'Sour & wild').length,
  },
  {
    id: 'perfect-pour',
    label: 'Perfect pour',
    hint: 'A five-glass score',
    tier: 'silver',
    target: 1,
    value: (tastings) => tastings.filter((tasting) => Number(tasting.score) >= 5).length,
  },
  {
    id: 'streak-three',
    label: 'Three in a row',
    hint: 'Pour on three days straight',
    tier: 'bronze',
    target: 3,
    value: (tastings) => longestStreak(tastings),
  },
  {
    id: 'streak-week',
    label: 'A week of pours',
    hint: 'Pour on seven days straight',
    tier: 'silver',
    target: 7,
    value: (tastings) => longestStreak(tastings),
  },
  {
    id: 'note-taker',
    label: 'Note taker',
    hint: 'Ten tastings with notes',
    tier: 'bronze',
    target: 10,
    value: (tastings) => tastings.filter((tasting) => tasting.notes.trim().length > 0).length,
  },
  {
    id: 'brewery-tour',
    label: 'Brewery tour',
    hint: 'Ten different breweries',
    tier: 'silver',
    target: 10,
    value: (tastings) => distinct(tastings.map((tasting) => tasting.brewery.toLowerCase())),
  },
  {
    id: 'globetrotter',
    label: 'Globetrotter',
    hint: 'Five brewing towns',
    tier: 'gold',
    target: 5,
    value: (tastings) => distinct(tastings.map((tasting) => (tasting.city || '').toLowerCase())),
  },
];

/** Every achievement with the taster's current progress, capped at its target. */
export function achievementProgress(tastings: Tasting[]): AchievementProgress[] {
  return achievements.map((achievement) => {
    const value = Math.max(0, achievement.value(tastings));
    return {
      id: achievement.id,
      label: achievement.label,
      hint: achievement.hint,
      tier: achievement.tier,
      value: Math.min(value, achievement.target),
      target: achievement.target,
      done: value >= achievement.target,
    };
  });
}

/** The ids of every achievement the journal has already reached. */
export function earnedAchievements(tastings: Tasting[]): string[] {
  return achievementProgress(tastings)
    .filter((achievement) => achievement.done)
    .map((achievement) => achievement.id);
}

export function achievementLabel(id: string): string {
  return achievements.find((achievement) => achievement.id === id)?.label || id;
}
