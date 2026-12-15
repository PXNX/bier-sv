import { describe, expect, test } from 'bun:test';
import { backupFileName, backupSummary, createBackup, parseBackup } from './backup.ts';

const input = {
  tastings: [{ id: 'a' }],
  favorites: ['a'],
  wishlist: ['b'],
  duels: [{ winnerId: 'a', loserId: 'b', at: 1 }],
  achievements: { device: { 'first-pour': 1 } },
};

describe('backup', () => {
  test('round-trips through JSON', () => {
    const backup = createBackup(input, 1_700_000_000_000);
    expect(parseBackup(JSON.stringify(backup))).toEqual(backup);
  });

  test('names the file after the export day', () => {
    expect(backupFileName(new Date(2026, 11, 15, 12).getTime())).toBe('hopnote-backup-2026-12-15.json');
  });

  test('rejects files this app did not write', () => {
    expect(parseBackup('not json')).toBeNull();
    expect(parseBackup('{}')).toBeNull();
    expect(parseBackup(JSON.stringify({ app: 'other', journal: {} }))).toBeNull();
    expect(parseBackup(JSON.stringify({ app: 'hopnote' }))).toBeNull();
  });

  test('tolerates a missing version and date', () => {
    const parsed = parseBackup(JSON.stringify({ app: 'hopnote', journal: { tastings: [] } }));
    expect(parsed).toMatchObject({ version: 1, exportedAt: 0 });
  });

  test('summarises what the file brings', () => {
    expect(backupSummary(createBackup(input))).toEqual({ tastings: 1, favourites: 1, wanted: 1 });
    expect(backupSummary(createBackup({ ...input, tastings: 'nope' }))).toEqual({
      tastings: 0,
      favourites: 1,
      wanted: 1,
    });
  });
});
