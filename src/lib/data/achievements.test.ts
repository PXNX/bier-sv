import { describe, expect, test } from 'bun:test';
import { makeTasting } from '../test/mocks.ts';
import { achievementLabel, achievementProgress, achievements, earnedAchievements } from './achievements.ts';

describe('achievements', () => {
  test('have unique ids, copy and a positive target', () => {
    expect(new Set(achievements.map((achievement) => achievement.id)).size).toBe(achievements.length);
    for (const achievement of achievements) {
      expect(achievement.label.length).toBeGreaterThan(0);
      expect(achievement.hint.length).toBeGreaterThan(0);
      expect(achievement.target).toBeGreaterThan(0);
    }
  });

  test('an empty journal has earned nothing', () => {
    expect(earnedAchievements([])).toEqual([]);
    expect(achievementProgress([]).every((achievement) => achievement.value === 0)).toBe(true);
  });

  test('the first pour is rewarded immediately', () => {
    expect(earnedAchievements([makeTasting()])).toContain('first-pour');
    expect(earnedAchievements([makeTasting()])).not.toContain('ten-pours');
  });

  test('ten pours unlock the volume achievement', () => {
    const tastings = Array.from({ length: 10 }, (_, index) => makeTasting({ id: `t${index}` }));
    expect(earnedAchievements(tastings)).toContain('ten-pours');
    expect(earnedAchievements(tastings)).not.toContain('fifty-pours');
  });

  test('progress is capped at the target', () => {
    const tastings = Array.from({ length: 12 }, (_, index) => makeTasting({ id: `t${index}` }));
    const ten = achievementProgress(tastings).find((achievement) => achievement.id === 'ten-pours');
    expect(ten).toMatchObject({ value: 10, target: 10, done: true });
  });

  test('three different styles unlock the explorer, all six the gold one', () => {
    const three = [
      makeTasting({ type: 'Lager' }),
      makeTasting({ type: 'IPA' }),
      makeTasting({ type: 'Stout' }),
    ];
    expect(earnedAchievements(three)).toContain('style-explorer');
    expect(earnedAchievements(three)).not.toContain('all-styles');

    const six = ['Lager', 'IPA', 'Stout', 'Sour & wild', 'Wheat beer', 'Saison'].map((type) =>
      makeTasting({ type }),
    );
    expect(earnedAchievements(six)).toContain('all-styles');
  });

  test('six distinct flavours unlock the hunter', () => {
    const tastings = [makeTasting({ flavors: ['a', 'b', 'c', 'd', 'e', 'f'] })];
    expect(earnedAchievements(tastings)).toContain('flavour-hunter');
  });

  test('a sour pour and a perfect score unlock their achievements', () => {
    const earned = earnedAchievements([makeTasting({ type: 'Sour & wild', score: 5 })]);
    expect(earned).toContain('sour-adventurer');
    expect(earned).toContain('perfect-pour');
  });

  test('three pouring days in a row unlock the streak', () => {
    const day = 24 * 60 * 60 * 1000;
    const tastings = [0, 1, 2].map((offset) => makeTasting({ createdAt: 1_700_000_000_000 + offset * day }));
    expect(earnedAchievements(tastings)).toContain('streak-three');
    expect(earnedAchievements(tastings)).not.toContain('streak-week');
  });

  test('achievementLabel resolves known ids and passes unknown ones through', () => {
    expect(achievementLabel('first-pour')).toBe('First pour');
    expect(achievementLabel('unknown')).toBe('unknown');
  });
});
