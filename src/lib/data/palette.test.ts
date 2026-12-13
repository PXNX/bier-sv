import { describe, expect, test } from 'bun:test';
import { beerPalette } from './palette.ts';

describe('beerPalette', () => {
  test('gives each family its own colours', () => {
    expect(beerPalette({ style: 'Imperial Stout', type: 'Stout' }).liquid).toBe('#633b25');
    expect(beerPalette({ style: 'Hefeweizen', type: 'Wheat beer' }).liquid).toBe('#edbe5d');
    expect(beerPalette({ style: 'Gose', type: 'Sour & wild' }).liquid).toBe('#df9276');
    expect(beerPalette({ style: 'West Coast IPA', type: 'IPA' }).liquid).toBe('#d98b2b');
    expect(beerPalette({ style: 'Farmhouse Ale', type: 'Saison' }).liquid).toBe('#d8c05f');
  });

  test('distinguishes the darker and paler lager families', () => {
    expect(beerPalette({ style: 'Altbier', type: 'Lager' }).liquid).toBe('#b8742f');
    expect(beerPalette({ style: 'Dunkel', type: 'Lager' }).liquid).toBe('#7a4a26');
    expect(beerPalette({ style: 'Doppelbock', type: 'Lager' }).liquid).toBe('#a65a22');
    expect(beerPalette({ style: 'Kölsch', type: 'Lager' }).liquid).toBe('#ecc85f');
    expect(beerPalette({ style: 'Helles', type: 'Lager' }).liquid).toBe('#e9c05a');
  });

  test('falls back to the curated accent for other styles', () => {
    expect(beerPalette({ style: 'Draught', type: 'Lager', accent: '#ff0000' }).liquid).toBe('#e6b34a');
    expect(beerPalette({ style: 'Mystery', type: 'Unknown' as never, accent: '#123456' }).liquid).toBe(
      '#123456',
    );
  });
});
