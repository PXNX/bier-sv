import { afterEach, describe, expect, test } from 'bun:test';
import { installLocalStorage, makeTasting, restoreLocalStorage } from '../test/mocks.ts';
import { AchievementsState } from './achievements.svelte.ts';

const EARNED_KEY = 'hopnote.achievements.v1';
const NOW = 1_700_000_000_000;

afterEach(restoreLocalStorage);

describe('AchievementsState', () => {
  test('starts empty', () => {
    installLocalStorage();
    const state = new AchievementsState();
    expect(state.earnedFor(null)).toEqual({});
    expect(state.earnedCount(null)).toBe(0);
  });

  test('reads persisted records and drops damaged entries', () => {
    installLocalStorage({
      [EARNED_KEY]: {
        'google-1': { 'first-pour': NOW, broken: 'yesterday' },
        'google-2': 'not-a-record',
      },
    });
    const state = new AchievementsState();
    expect(state.earnedFor('google-1')).toEqual({ 'first-pour': NOW });
    expect(state.earnedFor('google-2')).toEqual({});
  });

  test('records what the journal has reached and reports only new ids', () => {
    const storage = installLocalStorage();
    const state = new AchievementsState();
    const tastings = [makeTasting({ type: 'Sour & wild', score: 5 })];

    const fresh = state.sync('google-1', tastings, NOW);
    expect(fresh).toContain('first-pour');
    expect(fresh).toContain('sour-adventurer');
    expect(state.earnedFor('google-1')['first-pour']).toBe(NOW);
    expect(JSON.parse(storage.getItem(EARNED_KEY) || '{}')['google-1']).toHaveProperty('first-pour');

    expect(state.sync('google-1', tastings, NOW + 1000)).toEqual([]);
  });

  test('keeps every account apart, with the device as the signed-out key', () => {
    installLocalStorage();
    const state = new AchievementsState();
    state.sync(null, [makeTasting()], NOW);
    state.sync('google-1', [makeTasting()], NOW + 1);

    expect(state.earnedCount(null)).toBeGreaterThan(0);
    expect(state.earnedCount('google-1')).toBeGreaterThan(0);
    expect(state.earnedFor(null)).not.toEqual(state.earnedFor('google-1'));
    expect(state.earnedFor('google-1')['first-pour']).toBe(NOW + 1);
  });

  test('merges a backup keeping the earliest date a badge was earned', () => {
    installLocalStorage({ [EARNED_KEY]: { 'google-1': { 'first-pour': NOW } } });
    const state = new AchievementsState();
    expect(
      state.merge({
        'google-1': { 'first-pour': NOW + 5, 'ten-pours': NOW },
        'google-2': { 'first-pour': NOW },
        broken: 'nope',
      }),
    ).toBe(2);
    expect(state.earnedFor('google-1')).toEqual({ 'first-pour': NOW, 'ten-pours': NOW });
    expect(state.earnedFor('google-2')).toEqual({ 'first-pour': NOW });
    expect(state.merge('nope')).toBe(0);
  });

  test('snapshot returns a copy that cannot change the store', () => {
    installLocalStorage({ [EARNED_KEY]: { 'google-1': { 'first-pour': NOW } } });
    const state = new AchievementsState();
    const snapshot = state.snapshot();
    snapshot['google-1']['first-pour'] = 0;
    expect(state.earnedFor('google-1')['first-pour']).toBe(NOW);
  });
});
