import { describe, expect, test } from 'bun:test';
import { makeTasting } from '../test/mocks.ts';
import { earnedMilestones, milestoneLabel, milestones } from './milestones.ts';

describe('milestones', () => {
  test('have unique ids and copy', () => {
    expect(new Set(milestones.map((milestone) => milestone.id)).size).toBe(milestones.length);
    for (const milestone of milestones) {
      expect(milestone.label.length).toBeGreaterThan(0);
      expect(milestone.hint.length).toBeGreaterThan(0);
    }
  });

  test('an empty journal has earned nothing', () => {
    expect(earnedMilestones([])).toEqual([]);
  });

  test('the first pour is rewarded immediately', () => {
    expect(earnedMilestones([makeTasting()])).toContain('first');
    expect(earnedMilestones([makeTasting()])).not.toContain('ten');
  });

  test('ten pours unlock the volume milestone', () => {
    const tastings = Array.from({ length: 10 }, (_, index) => makeTasting({ id: `t${index}` }));
    expect(earnedMilestones(tastings)).toContain('ten');
  });

  test('three different styles unlock the explorer', () => {
    const tastings = [
      makeTasting({ type: 'Lager' }),
      makeTasting({ type: 'IPA' }),
      makeTasting({ type: 'Stout' }),
    ];
    expect(earnedMilestones(tastings)).toContain('styles');
  });

  test('six distinct flavours unlock the hunter', () => {
    expect(earnedMilestones([makeTasting({ flavors: ['a', 'b', 'c', 'd', 'e', 'f'] })])).toContain(
      'flavours',
    );
  });

  test('a sour pour and a perfect score unlock their milestones', () => {
    const earned = earnedMilestones([makeTasting({ type: 'Sour & wild', score: 5 })]);
    expect(earned).toContain('sour');
    expect(earned).toContain('perfect');
  });

  test('milestoneLabel resolves known ids and passes unknown ones through', () => {
    expect(milestoneLabel('first')).toBe('First pour');
    expect(milestoneLabel('unknown')).toBe('unknown');
  });
});
