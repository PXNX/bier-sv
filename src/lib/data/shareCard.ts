import { formatDate } from './beers.ts';
import { beerPalette, type BeerPalette } from './palette.ts';

export const SHARE_WIDTH = 1080;
export const SHARE_HEIGHT = 1350;

/** The fields a card needs; both a journal Tasting and a catalogue Beer fit. */
export type ShareInput = {
  name: string;
  brewery?: string;
  type: string;
  style?: string;
  accent?: string | null;
  score: number;
  flavors: string[];
  notes?: string;
  description?: string;
  createdAt?: number;
};

export type ShareCardText = {
  title: string;
  meta: string;
  score: string;
  flavours: string[];
  notes: string;
  date: string;
};

export function shareCardText(beer: ShareInput): ShareCardText {
  return {
    title: beer.name.trim() || 'Untitled pour',
    meta: [beer.brewery, beer.type].filter(Boolean).join(' · '),
    score: `${Math.min(5, Math.max(0, Number(beer.score))).toFixed(1)} / 5`,
    flavours: beer.flavors.slice(0, 6),
    notes: (beer.notes || beer.description || '').trim().replace(/\s+/g, ' ').slice(0, 220),
    date: formatDate(beer.createdAt ?? Date.now()),
  };
}

function hexToRgba(hex: string, alpha: number): string {
  const match = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  if (!match) return `rgba(224, 162, 60, ${alpha})`;
  return `rgba(${parseInt(match[1], 16)}, ${parseInt(match[2], 16)}, ${parseInt(match[3], 16)}, ${alpha})`;
}

function wrap(ctx: CanvasRenderingContext2D, text: string, maxWidth: number, maxLines: number): string[] {
  const words = text.split(' ');
  const lines: string[] = [];
  let line = '';
  for (const word of words) {
    const next = line ? `${line} ${word}` : word;
    if (ctx.measureText(next).width > maxWidth && line) {
      lines.push(line);
      line = word;
      if (lines.length === maxLines) return lines;
    } else {
      line = next;
    }
  }
  if (line && lines.length < maxLines) lines.push(line);
  return lines;
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number,
): void {
  ctx.beginPath();
  ctx.roundRect(x, y, width, height, radius);
}

/** A stylised pint: liquid gradient, a foam cap and a few rising bubbles. */
function drawGlass(ctx: CanvasRenderingContext2D, cx: number, top: number, palette: BeerPalette): void {
  const height = 300;
  const topHalf = 96;
  const bottomHalf = 78;
  const bottom = top + height;

  ctx.save();
  ctx.beginPath();
  ctx.moveTo(cx - topHalf, top);
  ctx.lineTo(cx - bottomHalf, bottom);
  ctx.quadraticCurveTo(cx, bottom + 14, cx + bottomHalf, bottom);
  ctx.lineTo(cx + topHalf, top);
  ctx.closePath();
  ctx.clip();

  const liquid = ctx.createLinearGradient(cx, top, cx, bottom);
  liquid.addColorStop(0, palette.liquid);
  liquid.addColorStop(1, hexToRgba(palette.glow, 0.9));
  ctx.fillStyle = liquid;
  ctx.fillRect(cx - topHalf, top + 26, topHalf * 2, height);

  // Foam cap.
  ctx.fillStyle = palette.foam;
  ctx.beginPath();
  ctx.ellipse(cx, top + 26, topHalf - 2, 18, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(cx - 40, top + 20, 30, 26, 0, 0, Math.PI * 2);
  ctx.ellipse(cx + 38, top + 18, 32, 24, 0, 0, Math.PI * 2);
  ctx.ellipse(cx + 2, top + 12, 40, 28, 0, 0, Math.PI * 2);
  ctx.fill();

  // Bubbles.
  ctx.fillStyle = 'rgba(255, 255, 255, 0.28)';
  for (const [x, y, r] of [
    [-30, 120, 4],
    [18, 170, 3],
    [-8, 220, 5],
    [34, 240, 3],
    [-40, 260, 3],
  ] as const) {
    ctx.beginPath();
    ctx.arc(cx + x, top + y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Glass outline and rim.
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(cx - topHalf, top);
  ctx.lineTo(cx - bottomHalf, bottom);
  ctx.quadraticCurveTo(cx, bottom + 14, cx + bottomHalf, bottom);
  ctx.lineTo(cx + topHalf, top);
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(cx, top, topHalf, 12, 0, 0, Math.PI * 2);
  ctx.stroke();
}

/** Paint a printable share card for one beer on a 2D canvas. */
export function drawShareCard(ctx: CanvasRenderingContext2D, beer: ShareInput): void {
  const palette = beerPalette(beer);
  const text = shareCardText(beer);
  const width = SHARE_WIDTH;
  const height = SHARE_HEIGHT;

  const background = ctx.createLinearGradient(0, 0, width, height);
  background.addColorStop(0, '#101a13');
  background.addColorStop(0.55, '#16231a');
  background.addColorStop(1, '#0c1410');
  ctx.fillStyle = background;
  ctx.fillRect(0, 0, width, height);

  const glow = ctx.createRadialGradient(width / 2, 430, 30, width / 2, 430, 430);
  glow.addColorStop(0, hexToRgba(palette.glow, 0.5));
  glow.addColorStop(1, hexToRgba(palette.glow, 0));
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, width, height);

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)';
  ctx.lineWidth = 2;
  ctx.strokeRect(36, 36, width - 72, height - 72);

  // Header.
  ctx.textBaseline = 'alphabetic';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#f4ecd8';
  ctx.font = '600 44px Fraunces, Georgia, serif';
  ctx.fillText('hopnote', 80, 118);
  ctx.textAlign = 'right';
  ctx.fillStyle = 'rgba(244, 236, 216, 0.5)';
  ctx.font = '22px "DM Mono", monospace';
  ctx.fillText(text.date.toUpperCase(), width - 80, 118);

  drawGlass(ctx, width / 2, 200, palette);

  // Name, up to two lines.
  ctx.textAlign = 'center';
  ctx.fillStyle = '#f4ecd8';
  ctx.font = '600 66px Fraunces, Georgia, serif';
  const titleLines = wrap(ctx, text.title, width - 160, 2);
  let y = 640;
  for (const line of titleLines) {
    ctx.fillText(line, width / 2, y);
    y += 76;
  }

  // Brewery and style.
  ctx.fillStyle = hexToRgba(palette.glow, 1);
  ctx.font = '24px "DM Mono", monospace';
  ctx.fillText(text.meta.toUpperCase(), width / 2, y + 8);
  y += 80;

  // Score and five glass pips.
  ctx.fillStyle = '#f4ecd8';
  ctx.font = '600 92px Fraunces, Georgia, serif';
  ctx.fillText(Number(beer.score).toFixed(1), width / 2 - 34, y + 60);
  ctx.fillStyle = 'rgba(244, 236, 216, 0.5)';
  ctx.font = '30px "DM Mono", monospace';
  ctx.fillText('/ 5', width / 2 + 62, y + 58);

  const pipWidth = 74;
  const pipGap = 14;
  const rowWidth = 5 * pipWidth + 4 * pipGap;
  const pipY = y + 86;
  for (let index = 0; index < 5; index += 1) {
    const x = width / 2 - rowWidth / 2 + index * (pipWidth + pipGap);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.12)';
    roundRect(ctx, x, pipY, pipWidth, 12, 6);
    ctx.fill();
    const fill = Math.min(1, Math.max(0, beer.score - index));
    if (fill > 0) {
      ctx.fillStyle = palette.liquid;
      roundRect(ctx, x, pipY, pipWidth * fill, 12, 6);
      ctx.fill();
    }
  }
  y = pipY + 60;

  // Flavour chips, centred in rows.
  ctx.font = '600 23px "DM Mono", monospace';
  const chipHeight = 42;
  const chipGap = 12;
  const rows: string[][] = [];
  let row: string[] = [];
  let rowWidthPx = 0;
  const chipWidth = (label: string): number => ctx.measureText(label).width + 36;
  for (const flavour of text.flavours) {
    const chipW = chipWidth(flavour);
    if (row.length && rowWidthPx + chipGap + chipW > width - 200) {
      rows.push(row);
      row = [];
      rowWidthPx = 0;
    }
    rowWidthPx += (row.length ? chipGap : 0) + chipW;
    row.push(flavour);
  }
  if (row.length) rows.push(row);
  for (const [rowIndex, labels] of rows.entries()) {
    const total = labels.reduce((sum, label) => sum + chipWidth(label), 0) + (labels.length - 1) * chipGap;
    let x = width / 2 - total / 2;
    for (const label of labels) {
      const chipW = chipWidth(label);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.07)';
      roundRect(ctx, x, y + rowIndex * (chipHeight + chipGap), chipW, chipHeight, 8);
      ctx.fill();
      ctx.fillStyle = 'rgba(244, 236, 216, 0.72)';
      ctx.textAlign = 'left';
      ctx.fillText(label, x + 18, y + rowIndex * (chipHeight + chipGap) + 28);
      x += chipW + chipGap;
    }
  }
  y += rows.length * (chipHeight + chipGap) + 34;

  // Notes, up to three quiet lines.
  if (text.notes) {
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(244, 236, 216, 0.68)';
    ctx.font = 'italic 29px Fraunces, Georgia, serif';
    for (const line of wrap(ctx, `“${text.notes}”`, width - 220, 3)) {
      ctx.fillText(line, width / 2, y);
      y += 42;
    }
  }

  // Footer.
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(244, 236, 216, 0.38)';
  ctx.font = '20px "DM Mono", monospace';
  ctx.fillText('TASTED WITH HOPNOTE · KEPT ON THIS DEVICE', width / 2, height - 70);
}

export function shareCardBlob(beer: ShareInput): Promise<Blob | null> {
  if (typeof document === 'undefined') return Promise.resolve(null);
  const canvas = document.createElement('canvas');
  canvas.width = SHARE_WIDTH;
  canvas.height = SHARE_HEIGHT;
  const ctx = canvas.getContext('2d');
  if (!ctx) return Promise.resolve(null);
  drawShareCard(ctx, beer);
  return new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
}

export type ShareOutcome = 'shared' | 'downloaded' | 'cancelled' | 'failed';

/** Hand the card to the system share sheet where possible, otherwise download it. */
export async function shareTasting(beer: ShareInput): Promise<ShareOutcome> {
  const blob = await shareCardBlob(beer);
  if (!blob) return 'failed';
  const fileName = `hopnote-${(beer.name.trim() || 'pour').toLowerCase().replace(/[^a-z0-9]+/g, '-')}.png`;
  const file = new File([blob], fileName, { type: 'image/png' });
  const nav = navigator as Navigator & { canShare?: (data: ShareData) => boolean };
  if (nav.share && nav.canShare?.({ files: [file] })) {
    try {
      await nav.share({ files: [file], title: beer.name });
      return 'shared';
    } catch {
      return 'cancelled';
    }
  }
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  link.click();
  URL.revokeObjectURL(url);
  return 'downloaded';
}
