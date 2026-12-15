import { describe, expect, test } from 'bun:test';
import { makeTasting } from '../test/mocks.ts';
import { MONTH_LABELS, tastingsIn, yearReview, yearsIn } from './review.ts';

function at(year: number, month: number, day: number): number {
  return new Date(year, month, day, 12).getTime();
}

const journal = [
  makeTasting({
    id: 'a',
    name: 'Helles',
    brewery: 'Brau A',
    type: 'Lager',
    score: 4,
    flavors: ['Malty'],
    createdAt: at(2025, 0, 2),
  }),
  makeTasting({
    id: 'b',
    name: 'Helles',
    brewery: 'Brau A',
    type: 'Lager',
    score: 5,
    flavors: ['Malty', 'Hoppy'],
    createdAt: at(2025, 0, 3),
  }),
  makeTasting({
    id: 'c',
    name: 'Gose',
    brewery: 'Brau B',
    type: 'Sour & wild',
    score: 3,
    flavors: ['Sour'],
    createdAt: at(2025, 5, 10),
  }),
  makeTasting({
    id: 'd',
    name: 'Pils',
    brewery: 'Brau C',
    type: 'Lager',
    score: 4,
    flavors: ['Bitter'],
    createdAt: at(2026, 1, 1),
  }),
];

describe('yearsIn', () => {
  test('lists each year once, newest first', () => {
    expect(yearsIn(journal)).toEqual([2026, 2025]);
    expect(yearsIn([])).toEqual([]);
  });
});

describe('tastingsIn', () => {
  test('keeps only that calendar year', () => {
    expect(tastingsIn(journal, 2025).map((tasting) => tasting.id)).toEqual(['a', 'b', 'c']);
  });
});

describe('yearReview', () => {
  test('summarises one year of pouring', () => {
    const review = yearReview(journal, 2025);
    expect(review).toMatchObject({
      year: 2025,
      pours: 3,
      beers: 2,
      breweries: 2,
      averageScore: 4,
      topStyle: 'Lager',
      topFlavour: 'Malty',
      bestStreak: 2,
    });
    expect(review.best?.id).toBe('b');
    expect(review.months[0]).toMatchObject({ label: MONTH_LABELS[0], count: 2 });
    expect(review.months[5]).toMatchObject({ label: MONTH_LABELS[5], count: 1 });
    expect(review.topFlavours[0]).toEqual({ id: 'Malty', count: 2 });
    expect(review.topBreweries[0]).toEqual({ id: 'Brau A', count: 2 });
  });

  test('a quiet year is all zeros and no best pour', () => {
    const review = yearReview(journal, 2024);
    expect(review).toMatchObject({
      pours: 0,
      beers: 0,
      breweries: 0,
      averageScore: 0,
      best: null,
      bestStreak: 0,
      topStyle: 'No pour yet',
      topFlavour: 'No flavour yet',
    });
    expect(review.months.every((month) => month.count === 0)).toBe(true);
  });
});
