import { describe, expect, test } from 'bun:test';
import { changeLabels, releases, type ChangeKind } from './changelog.ts';

const kinds = Object.keys(changeLabels) as ChangeKind[];

describe('changelog', () => {
  test('has releases', () => {
    expect(releases.length).toBeGreaterThan(0);
  });

  test('is ordered newest first', () => {
    const dates = releases.map((release) => release.date);
    expect([...dates].sort().reverse()).toEqual(dates);
  });

  test('versions are unique', () => {
    expect(new Set(releases.map((release) => release.version)).size).toBe(releases.length);
  });

  test('every release has valid metadata', () => {
    for (const release of releases) {
      expect(release.version).toMatch(/^\d+\.\d+\.\d+$/);
      expect(Number.isNaN(new Date(`${release.date}T12:00:00`).getTime())).toBe(false);
      expect(release.title.length).toBeGreaterThan(0);
      expect(release.summary.length).toBeGreaterThan(0);
      expect(release.changes.length).toBeGreaterThan(0);
    }
  });

  test('every change has a known kind and text', () => {
    for (const release of releases) {
      for (const change of release.changes) {
        expect(kinds).toContain(change.kind);
        expect(change.text.trim().length).toBeGreaterThan(0);
      }
    }
  });

  test('labels exist for every kind', () => {
    expect(changeLabels).toEqual({
      added: 'Added',
      improved: 'Improved',
      fixed: 'Fixed',
      removed: 'Removed',
    });
  });
});
