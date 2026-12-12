import { describe, expect, mock, test } from 'bun:test';

const goto = mock(async (_path: string) => {});
mock.module('$app/navigation', () => ({ goto }));

const { navigate, pathFor } = await import('./navigation.ts');

describe('pathFor', () => {
  test('maps the overview to the root path', () => {
    expect(pathFor('overview')).toBe('/');
  });

  test('maps every other view to its own path', () => {
    expect(pathFor('discover')).toBe('/discover');
    expect(pathFor('journal')).toBe('/journal');
    expect(pathFor('saved')).toBe('/saved');
    expect(pathFor('insights')).toBe('/insights');
  });

  test('passes arbitrary paths through', () => {
    expect(pathFor('changelog')).toBe('/changelog');
    expect(pathFor('/already/absolute')).toBe('//already/absolute');
  });
});

describe('navigate', () => {
  test('calls SvelteKit goto with the matching path', async () => {
    goto.mockClear();
    await navigate('journal');
    expect(goto).toHaveBeenCalledTimes(1);
    expect(goto.mock.calls[0]).toEqual(['/journal']);
  });

  test('navigates to the overview root', async () => {
    goto.mockClear();
    await navigate('overview');
    expect(goto.mock.calls[0]).toEqual(['/']);
  });
});
