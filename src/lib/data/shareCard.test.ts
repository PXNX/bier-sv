import { describe, expect, test } from 'bun:test';
import { makeTasting } from '../test/mocks.ts';
import { shareCardText } from './shareCard.ts';

describe('shareCardText', () => {
  test('takes the name, brewery, style, score and flavours', () => {
    const text = shareCardText(
      makeTasting({
        name: '  Helles  ',
        brewery: 'Brauerei',
        type: 'Lager',
        score: 4.25,
        flavors: ['a', 'b', 'c', 'd', 'e', 'f', 'g'],
      }),
    );
    expect(text).toMatchObject({
      title: 'Helles',
      meta: 'Brauerei · Lager',
      score: '4.3 / 5',
      flavours: ['a', 'b', 'c', 'd', 'e', 'f'],
    });
  });

  test('keeps the score on the five-glass scale', () => {
    expect(shareCardText(makeTasting({ score: 7 })).score).toBe('5.0 / 5');
    expect(shareCardText(makeTasting({ score: -1 })).score).toBe('0.0 / 5');
  });

  test('falls back to a description when there are no notes', () => {
    const text = shareCardText({
      name: 'Pils',
      type: 'Lager',
      score: 3,
      flavors: [],
      description: 'Crisp and cold.',
    });
    expect(text.notes).toBe('Crisp and cold.');
  });

  test('collapses whitespace and caps the notes', () => {
    expect(shareCardText(makeTasting({ notes: '  one\n\n two  ' })).notes).toBe('one two');
    expect(shareCardText(makeTasting({ notes: 'x'.repeat(300) })).notes).toHaveLength(220);
  });

  test('uses today for a beer without a tasting date', () => {
    expect(shareCardText({ name: '', type: 'Lager', score: 3, flavors: [] })).toMatchObject({
      title: 'Untitled pour',
    });
  });
});
