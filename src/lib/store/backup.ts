export const BACKUP_APP = 'hopnote';
export const BACKUP_VERSION = 1;

/**
 * The portable shape of a journal. It is deliberately semantic (not the raw
 * localStorage keys), so the backup format can stay stable while the internal
 * storage layout changes. The signed-in Google account is left out: it is a
 * session, not journal content.
 */
export type Backup = {
  app: typeof BACKUP_APP;
  version: number;
  exportedAt: number;
  journal: {
    tastings: unknown;
    favorites: unknown;
    wishlist: unknown;
    duels: unknown;
  };
  achievements: unknown;
};

export type BackupInput = {
  tastings: unknown;
  favorites: unknown;
  wishlist: unknown;
  duels: unknown;
  achievements: unknown;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

export function createBackup(input: BackupInput, exportedAt = Date.now()): Backup {
  return {
    app: BACKUP_APP,
    version: BACKUP_VERSION,
    exportedAt,
    journal: {
      tastings: input.tastings,
      favorites: input.favorites,
      wishlist: input.wishlist,
      duels: input.duels,
    },
    achievements: input.achievements,
  };
}

export function backupFileName(exportedAt: number): string {
  const date = new Date(exportedAt);
  const day = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
  return `hopnote-backup-${day}.json`;
}

/** Accept only files this app wrote, with a journal object we can merge from. */
export function parseBackup(text: string): Backup | null {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return null;
  }
  if (!isRecord(raw) || raw.app !== BACKUP_APP || !isRecord(raw.journal)) return null;
  const journal = raw.journal;
  return {
    app: BACKUP_APP,
    version: typeof raw.version === 'number' ? raw.version : 1,
    exportedAt: typeof raw.exportedAt === 'number' ? raw.exportedAt : 0,
    journal: {
      tastings: journal.tastings,
      favorites: journal.favorites,
      wishlist: journal.wishlist,
      duels: journal.duels,
    },
    achievements: raw.achievements,
  };
}

/** A short, human summary of what a parsed backup brings, shown before restoring. */
export function backupSummary(backup: Backup): { tastings: number; favourites: number; wanted: number } {
  const count = (value: unknown): number => (Array.isArray(value) ? value.length : 0);
  return {
    tastings: count(backup.journal.tastings),
    favourites: count(backup.journal.favorites),
    wanted: count(backup.journal.wishlist),
  };
}
