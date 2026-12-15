import type { Tasting } from '../types';
import { earnedAchievements } from '../data/achievements.ts';
import { browserStorage, readJson, writeJson } from './storage.ts';

const EARNED_KEY = 'hopnote.achievements.v1';

/** Achievement id -> when it was first earned (ms since epoch). */
export type EarnedAchievements = Record<string, number>;
type Records = Record<string, EarnedAchievements>;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function readRecords(): Records {
  const raw = readJson<unknown>(browserStorage(), EARNED_KEY, {});
  if (!isRecord(raw)) return {};
  const records: Records = {};
  for (const [key, value] of Object.entries(raw)) {
    if (!isRecord(value)) continue;
    const earned: EarnedAchievements = {};
    for (const [id, at] of Object.entries(value)) {
      if (typeof at === 'number' && Number.isFinite(at)) earned[id] = at;
    }
    records[key] = earned;
  }
  return records;
}

export class AchievementsState {
  records = $state<Records>(readRecords());

  /** Achievements are kept per Google account; signed-out tasters share the device key. */
  static keyFor(userId: string | null): string {
    return userId || 'device';
  }

  earnedFor(userId: string | null): EarnedAchievements {
    return this.records[AchievementsState.keyFor(userId)] || {};
  }

  earnedCount(userId: string | null): number {
    return Object.keys(this.earnedFor(userId)).length;
  }

  /** A copy of the earned records, for a backup file. */
  snapshot(): Record<string, EarnedAchievements> {
    return Object.fromEntries(Object.entries(this.records).map(([key, earned]) => [key, { ...earned }]));
  }

  /** Fold backed-up records in, keeping the earliest date each badge was earned. */
  merge(records: unknown): number {
    if (!isRecord(records)) return 0;
    const next: Records = { ...this.records };
    let added = 0;
    let changed = false;
    for (const [key, value] of Object.entries(records)) {
      if (!isRecord(value)) continue;
      const current = { ...(next[key] || {}) };
      for (const [id, at] of Object.entries(value)) {
        if (typeof at !== 'number' || !Number.isFinite(at)) continue;
        if (current[id] === undefined) {
          current[id] = at;
          added += 1;
          changed = true;
        } else if (at < current[id]) {
          current[id] = at;
          changed = true;
        }
      }
      next[key] = current;
    }
    if (!changed) return 0;
    this.records = next;
    writeJson(browserStorage(), EARNED_KEY, next);
    return added;
  }

  /** Record everything the journal has reached; returns the ids that were new. */
  sync(userId: string | null, tastings: Tasting[], now = Date.now()): string[] {
    const key = AchievementsState.keyFor(userId);
    const earned = this.records[key] || {};
    const fresh = earnedAchievements(tastings).filter((id) => !(id in earned));
    if (!fresh.length) return [];
    const next = { ...earned };
    for (const id of fresh) next[id] = now;
    this.records = { ...this.records, [key]: next };
    writeJson(browserStorage(), EARNED_KEY, this.records);
    return fresh;
  }
}

export const achievementsState = new AchievementsState();
