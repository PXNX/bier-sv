import type { GlassKind } from './beers.ts';

export type FoamStyle = 'dome' | 'crown' | 'creamy' | 'ring' | 'none';

export type GlassConfig = {
  /** Human name for the glassware, used as the SVG label. */
  label: string;
  /** Outer silhouette of the glass. */
  body: string;
  /** y of the liquid surface inside the glass. */
  liquidTop: number;
  /** y of the foam head; 0 when the glass shows no head. */
  foamY: number;
  /** Horizontal and vertical radius of the foam head. */
  foamRx: number;
  foamRy?: number;
  foamStyle?: FoamStyle;
  stem?: string;
  base?: string;
  handle?: string;
  /** Circles pressed into a stein. */
  dimples?: boolean;
  /** How many rising bubbles to draw. */
  bubbles?: number;
  /** Radius multiplier for the rising bubbles. */
  bubbleScale?: number;
  /** Dense cascading micro-foam, as in a nitro stout. */
  surge?: boolean;
  /** Cloudy liquid, as in a wheat beer. */
  haze?: boolean;
  shadowY?: number;
  shadowRx?: number;
};

/**
 * One silhouette per beer family, shaped after the glass the style is
 * traditionally served in: a tall pils flute, a weizen vase, a stange for
 * Kölsch and Altbier, a tulip for IPAs, a pint for stout, a dimpled stein,
 * a bock goblet and a stemmed glass for sours.
 */
export const GLASSES: Record<GlassKind, GlassConfig> = {
  pils: {
    label: 'Pilsner flute',
    body: 'M35 18 L65 18 L59 120 Q59 130 50 130 Q41 130 41 120 Z',
    liquidTop: 28,
    foamY: 23,
    foamRx: 14,
    foamRy: 5,
    foamStyle: 'dome',
    bubbles: 6,
    bubbleScale: 0.85,
    shadowY: 134,
    shadowRx: 24,
  },
  weizen: {
    label: 'Weizen vase',
    body: 'M26 22 C26 13 37 9 50 9 C63 9 74 13 74 22 C74 38 63 46 61 60 C59 74 65 92 65 108 C65 120 58 128 50 128 C42 128 35 120 35 108 C35 92 41 74 39 60 C37 46 26 38 26 22 Z',
    liquidTop: 30,
    foamY: 20,
    foamRx: 23,
    foamRy: 7,
    foamStyle: 'crown',
    bubbles: 4,
    bubbleScale: 0.8,
    haze: true,
    shadowY: 134,
    shadowRx: 28,
  },
  kolsch: {
    label: 'Kölsch stange',
    body: 'M38 26 L62 26 L62 120 Q62 128 55 128 L45 128 Q38 128 38 120 Z',
    liquidTop: 38,
    foamY: 33,
    foamRx: 10,
    foamRy: 4,
    foamStyle: 'dome',
    bubbles: 5,
    bubbleScale: 0.7,
    shadowY: 132,
    shadowRx: 18,
  },
  alt: {
    label: 'Altbier stange',
    body: 'M34 42 L66 42 L63 119 Q63 127 56 127 L44 127 Q37 127 37 119 Z',
    liquidTop: 52,
    foamY: 47,
    foamRx: 15,
    foamRy: 4.5,
    foamStyle: 'dome',
    bubbles: 5,
    bubbleScale: 0.8,
    shadowY: 131,
    shadowRx: 20,
  },
  tulip: {
    label: 'Tulip glass',
    body: 'M27 20 C27 11 37 7 50 7 C63 7 73 11 73 20 C73 36 65 49 57 59 C54 63 52 68 50 72 C48 68 46 63 43 59 C35 49 27 36 27 20 Z',
    liquidTop: 34,
    foamY: 26,
    foamRx: 22,
    foamRy: 6,
    foamStyle: 'dome',
    stem: 'M50 72 L50 116 M36 118 Q50 112 64 118',
    bubbles: 6,
    bubbleScale: 0.85,
    shadowY: 126,
    shadowRx: 22,
  },
  stout: {
    label: 'Stout pint',
    body: 'M33 25 L67 25 L63 121 Q63 130 56 130 L44 130 Q37 130 37 121 Z',
    liquidTop: 38,
    foamY: 31,
    foamRx: 18,
    foamRy: 7,
    foamStyle: 'creamy',
    surge: true,
    shadowY: 134,
    shadowRx: 24,
  },
  mug: {
    label: 'Beer stein',
    body: 'M30 26 L70 26 L70 124 Q70 130 63 130 L37 130 Q30 130 30 124 Z',
    liquidTop: 38,
    foamY: 32,
    foamRx: 21,
    foamRy: 6.5,
    foamStyle: 'dome',
    handle: 'M70 44 C90 44 90 82 70 82',
    dimples: true,
    bubbles: 5,
    bubbleScale: 0.9,
    shadowY: 134,
    shadowRx: 27,
  },
  goblet: {
    label: 'Bock goblet',
    body: 'M24 22 C24 12 36 8 50 8 C64 8 76 12 76 22 C76 46 66 64 50 70 C34 64 24 46 24 22 Z',
    liquidTop: 34,
    foamY: 25,
    foamRx: 23,
    foamRy: 6,
    foamStyle: 'dome',
    stem: 'M50 70 L50 116 M34 120 Q50 112 66 120',
    bubbles: 4,
    bubbleScale: 0.85,
    shadowY: 126,
    shadowRx: 22,
  },
  wine: {
    label: 'Sour wine glass',
    body: 'M29 20 C29 12 38 9 50 9 C62 9 71 12 71 20 C71 44 63 58 50 58 C37 58 29 44 29 20 Z',
    liquidTop: 33,
    foamY: 0,
    foamRx: 0,
    foamStyle: 'none',
    stem: 'M50 58 L50 120 M37 122 Q50 116 63 122',
    bubbles: 3,
    bubbleScale: 0.6,
    shadowY: 128,
    shadowRx: 18,
  },
};

/** The traits a glass should show, with safe defaults for anything unset. */
export function glassTraits(
  kind: GlassKind,
): Required<Pick<GlassConfig, 'foamStyle' | 'bubbles' | 'bubbleScale' | 'surge' | 'haze' | 'dimples'>> {
  const glass = GLASSES[kind];
  return {
    foamStyle: glass.foamStyle ?? 'dome',
    bubbles: glass.bubbles ?? 0,
    bubbleScale: glass.bubbleScale ?? 1,
    surge: glass.surge ?? false,
    haze: glass.haze ?? false,
    dimples: glass.dimples ?? false,
  };
}
