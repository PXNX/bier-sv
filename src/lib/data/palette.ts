export type BeerPalette = {
  liquid: string;
  foam: string;
  glow: string;
};

/** Style-aware colours so a stout, a wheat beer and a sour never look alike. */
export function beerPalette(beer: { style?: string; type: string; accent?: string | null }): BeerPalette {
  const style = (beer.style || '').toLowerCase();
  const type = beer.type || '';

  if (/stout|porter|imperial/.test(style) || type === 'Stout') {
    return { liquid: '#633b25', foam: '#e6d4b2', glow: '#8a5a3b' };
  }
  if (/schwarz|dunkel/.test(style)) {
    return { liquid: '#7a4a26', foam: '#e8d6b8', glow: '#6b3f22' };
  }
  if (/doppelbock|bock/.test(style)) {
    return { liquid: '#a65a22', foam: '#f0ddba', glow: '#8f4a1a' };
  }
  if (/altbier/.test(style)) {
    return { liquid: '#b8742f', foam: '#f4e3c2', glow: '#9c5a26' };
  }
  if (/weizen|weiss|weiß|wheat|wit/.test(style) || type === 'Wheat beer') {
    return { liquid: '#edbe5d', foam: '#fff4dc', glow: '#dcb551' };
  }
  if (/sour|sauer|gose|berliner|lambic|geuze/.test(style) || type === 'Sour & wild') {
    return { liquid: '#df9276', foam: '#ffe8d9', glow: '#c9614f' };
  }
  if (/ipa|pale ale|hop/.test(style) || type === 'IPA') {
    return { liquid: '#d98b2b', foam: '#f8e6bb', glow: '#d98b2b' };
  }
  if (/saison|farmhouse|bière de garde/.test(style) || type === 'Saison') {
    return { liquid: '#d8c05f', foam: '#fff1cd', glow: '#b6a447' };
  }
  if (/kölsch|kolsch/.test(style)) {
    return { liquid: '#ecc85f', foam: '#fdf3d6', glow: '#e0b951' };
  }
  if (/helles|pils/.test(style)) {
    return { liquid: '#e9c05a', foam: '#fcf2d4', glow: '#e3b54e' };
  }
  if (/keller|lager|export/.test(style) || type === 'Lager') {
    return { liquid: '#e6b34a', foam: '#fbf0d2', glow: '#e6b34a' };
  }
  return { liquid: beer.accent || '#e0a23c', foam: '#fbf0d2', glow: beer.accent || '#e0a23c' };
}
