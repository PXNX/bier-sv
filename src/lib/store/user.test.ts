import { afterEach, describe, expect, test } from 'bun:test';
import { installLocalStorage, restoreLocalStorage } from '../test/mocks.ts';
import { decodeGoogleCredential, UserState, type GoogleUser } from './user.svelte.ts';

const USER_KEY = 'hopnote.user.v1';
const NOW = 1_700_000_000_000;

afterEach(restoreLocalStorage);

function encode(value: unknown): string {
  const bytes = new TextEncoder().encode(JSON.stringify(value));
  const binary = Array.from(bytes, (byte) => String.fromCharCode(byte)).join('');
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

/** Build an unsigned JWT with the given payload, the way Google hands one back. */
function credential(payload: Record<string, unknown>): string {
  return `${encode({ alg: 'RS256', typ: 'JWT' })}.${encode(payload)}.signature`;
}

const payload = {
  sub: 'google-123',
  name: 'Jürgen Müller',
  email: 'juergen@example.com',
  picture: 'https://example.com/avatar.png',
  exp: Math.floor(NOW / 1000) + 3600,
};

describe('decodeGoogleCredential', () => {
  test('reads the account out of a Google credential', () => {
    expect(decodeGoogleCredential(credential(payload), NOW)).toEqual({
      id: 'google-123',
      name: 'Jürgen Müller',
      email: 'juergen@example.com',
      picture: 'https://example.com/avatar.png',
      signedInAt: NOW,
    });
  });

  test('falls back to the email when the account has no name', () => {
    const user = decodeGoogleCredential(credential({ ...payload, name: '  ' }), NOW);
    expect(user?.name).toBe('juergen@example.com');
  });

  test('keeps a missing picture as null', () => {
    const user = decodeGoogleCredential(credential({ ...payload, picture: undefined }), NOW);
    expect(user?.picture).toBeNull();
  });

  test('rejects malformed credentials', () => {
    expect(decodeGoogleCredential('not-a-jwt', NOW)).toBeNull();
    expect(decodeGoogleCredential('a.b.c', NOW)).toBeNull();
    expect(decodeGoogleCredential(credential({ name: 'No id' }), NOW)).toBeNull();
    expect(decodeGoogleCredential(credential({ sub: 'x', name: 'No email' }), NOW)).toBeNull();
  });

  test('rejects an expired credential', () => {
    const expired = { ...payload, exp: Math.floor(NOW / 1000) - 1 };
    expect(decodeGoogleCredential(credential(expired), NOW)).toBeNull();
  });
});

describe('UserState', () => {
  test('starts signed out when nothing is stored', () => {
    installLocalStorage();
    expect(new UserState().user).toBeNull();
  });

  test('reads a persisted account', () => {
    const stored: GoogleUser = {
      id: 'google-123',
      name: 'Jürgen Müller',
      email: 'juergen@example.com',
      picture: null,
      signedInAt: NOW,
    };
    installLocalStorage({ [USER_KEY]: stored });
    expect(new UserState().user).toEqual(stored);
  });

  test('ignores a damaged stored account', () => {
    installLocalStorage({ [USER_KEY]: { id: 42 } });
    expect(new UserState().user).toBeNull();
  });

  test('signs in, persists the account and signs out again', () => {
    const storage = installLocalStorage();
    const user = new UserState();

    expect(user.signIn(credential(payload), NOW)?.id).toBe('google-123');
    expect(JSON.parse(storage.getItem(USER_KEY) || '{}')).toMatchObject({ id: 'google-123' });

    user.signOut();
    expect(user.user).toBeNull();
    expect(storage.getItem(USER_KEY)).toBeNull();
  });

  test('a rejected credential leaves the previous account alone', () => {
    installLocalStorage();
    const user = new UserState();
    user.signIn(credential(payload), NOW);
    expect(user.signIn('broken', NOW)).toBeNull();
    expect(user.user?.id).toBe('google-123');
  });
});
