import { describe, expect, test } from 'bun:test';
import { makeTasting } from '../test/mocks.ts';
import { topPours } from './rankings.ts';

describe('topPours', () => {
  test('is empty for an empty journal', () => {
    expect(topPours([])).toEqual([]);
  });

  test('averages repeated pours of the same beer, ignoring case', () => {
    const ranked = topPours([
      makeTasting({ id: '1', name: 'Pils', score: 4 }),
      makeTasting({ id: '2', name: 'pils', score: 5 }),
    ]);
    expect(ranked).toHaveLength(1);
    expect(ranked[0]).toMatchObject({ name: 'Pils', score: 4.5, times: 2 });
  });

  test('sorts by average score first', () => {
    const ranked = topPours([
      makeTasting({ id: '1', name: 'Meh', score: 3 }),
      makeTasting({ id: '2', name: 'Great', score: 5 }),
    ]);
    expect(ranked.map((pour) => pour.name)).toEqual(['Great', 'Meh']);
  });

  test('breaks score ties by how often you poured it, then by name', () => {
    const ranked = topPours([
      makeTasting({ id: '1', name: 'Zeta', score: 4 }),
      makeTasting({ id: '2', name: 'Alpha', score: 4 }),
      makeTasting({ id: '3', name: 'Alpha', score: 4 }),
      makeTasting({ id: '4', name: 'Beta', score: 4 }),
    ]);
    expect(ranked.map((pour) => pour.name)).toEqual(['Alpha', 'Beta', 'Zeta']);
  });

  test('respects the limit', () => {
    const tastings = Array.from({ length: 10 }, (_, index) =>
      makeTasting({ id: `${index}`, name: `Beer ${index}`, score: index / 2 }),
    );
    expect(topPours(tastings)).toHaveLength(5);
    expect(topPours(tastings, 2)).toHaveLength(2);
  });
});
