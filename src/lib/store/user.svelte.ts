import { browserStorage, readJson, writeJson } from './storage.ts';

const USER_KEY = 'hopnote.user.v1';

/** The Google account shown in the app, reduced to what the interface needs. */
export type GoogleUser = {
  /** The stable Google account id (`sub`), used to keep achievements apart. */
  id: string;
  name: string;
  email: string;
  picture: string | null;
  signedInAt: number;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function decodeBase64Url(value: string): string {
  const padded = value
    .replace(/-/g, '+')
    .replace(/_/g, '/')
    .padEnd(Math.ceil(value.length / 4) * 4, '=');
  const binary = atob(padded);
  return new TextDecoder().decode(Uint8Array.from(binary, (char) => char.charCodeAt(0)));
}

/**
 * Read the account out of a Google Identity Services credential (a JWT).
 *
 * The payload is decoded, not verified: this app is entirely on the device and
 * the account only labels the interface and keeps achievements apart, so there
 * is no server-side secret that the token could grant access to. Expired tokens
 * are still rejected so a stale credential cannot sign someone in.
 */
export function decodeGoogleCredential(credential: string, now = Date.now()): GoogleUser | null {
  const parts = credential.split('.');
  if (parts.length !== 3) return null;
  let payload: Record<string, unknown>;
  try {
    payload = JSON.parse(decodeBase64Url(parts[1])) as Record<string, unknown>;
  } catch {
    return null;
  }
  if (typeof payload.sub !== 'string' || typeof payload.email !== 'string') return null;
  if (typeof payload.exp === 'number' && payload.exp * 1000 <= now) return null;
  const name = typeof payload.name === 'string' && payload.name.trim() ? payload.name.trim() : payload.email;
  return {
    id: payload.sub,
    name,
    email: payload.email,
    picture: typeof payload.picture === 'string' ? payload.picture : null,
    signedInAt: now,
  };
}

function readUser(): GoogleUser | null {
  const raw = readJson<unknown>(browserStorage(), USER_KEY, null);
  if (!isRecord(raw)) return null;
  if (typeof raw.id !== 'string' || typeof raw.email !== 'string' || typeof raw.name !== 'string')
    return null;
  return {
    id: raw.id,
    name: raw.name,
    email: raw.email,
    picture: typeof raw.picture === 'string' ? raw.picture : null,
    signedInAt: typeof raw.signedInAt === 'number' ? raw.signedInAt : 0,
  };
}

export class UserState {
  user = $state<GoogleUser | null>(readUser());

  /** Keep the decoded account for this session and the next visit. */
  signIn(credential: string, now = Date.now()): GoogleUser | null {
    const user = decodeGoogleCredential(credential, now);
    if (!user) return null;
    this.user = user;
    writeJson(browserStorage(), USER_KEY, user);
    return user;
  }

  signOut(): void {
    this.user = null;
    browserStorage()?.removeItem(USER_KEY);
  }
}

export const userState = new UserState();
