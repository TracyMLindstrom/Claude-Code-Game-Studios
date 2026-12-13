/**
 * Character portraits: 48x48 head-and-shoulders busts in a 16-bit style, drawn in
 * code. Four original modern archetypes the player picks from at the start. Each
 * has a few expressions so the portrait in the middle of the board can react.
 */

import { nearestApart } from './palette';
const INK = '#1b1b2f';
type Px = (x: number, y: number, w: number, h: number, c: string) => void;

/** How a portrait is feeling right now. */
export type Mood = 'idle' | 'blink' | 'happy' | 'wince';

/** One playable character: who they are and the palette for their portrait and walker. */
export interface CharacterDef {
  id: string;
  name: string;
  tagline: string;
  hair: 'ponytail' | 'spiky' | 'long' | 'pomp' | 'short' | 'bald' | 'bun' | 'curly';
  glasses: 'none' | 'thin' | 'neon' | 'tint';
  outfit: 'tank' | 'scrubs' | 'top' | 'blazer' | 'pilot';
  skin: string; hairColor: string; top: string; accent: string;
  /** A proud mustache, in the hair color. */
  mustache?: boolean;
  /** Big gold hoop earrings. */
  hoops?: boolean;
  /** A hat worn over the hair. */
  hat?: 'pilot';
}

/** Fills every pixel inside an ellipse. */
function ell(px: Px, cx: number, cy: number, rx: number, ry: number, c: string, maxY = 99, minY = -99): void {
  for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) {
    if (y > maxY || y < minY) continue;
    const t = 1 - ((y + 0.5 - cy) / ry) ** 2;
    if (t <= 0) continue;
    const half = rx * Math.sqrt(t);
    const x0 = Math.round(cx - half), x1 = Math.round(cx + half);
    if (x1 > x0) px(x0, y, x1 - x0, 1, c);
  }
}

/** Darkens (f < 1) or lightens (f > 1) a #rrggbb color. */
function tint(hex: string, f: number): string {
  const n = [1, 3, 5].map(i => Math.max(0, Math.min(255, Math.round(parseInt(hex.slice(i, i + 2), 16) * f))));
  return `#${n.map(v => v.toString(16).padStart(2, '0')).join('')}`;
}

/** Draws `ch` as a 48x48 portrait with the given mood. */
export function drawPortrait(ctx: CanvasRenderingContext2D, ch: CharacterDef, mood: Mood = 'idle'): void {
  // Clothes keep their own color under the palette lock, apart from skin and hair.
  ch = { ...ch, hairColor: ch.hair === 'bald' ? ch.hairColor : nearestApart(ch.hairColor, [ch.skin]) };
  ch = { ...ch, top: nearestApart(ch.top, [ch.skin, ch.hairColor]) };
  const px: Px = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(x, y, w, h); };
  ctx.clearRect(0, 0, 48, 48);
  const skin = ch.skin, skinD = tint(skin, 0.82), hair = ch.hairColor, hairD = tint(hair, 0.7), hairL = tint(hair, 1.25);

  // Hair that falls behind the head and shoulders.
  if (ch.hair === 'long') { ell(px, 24, 28, 15, 19, INK); ell(px, 24, 28, 14, 18, hair); for (let y = 16; y < 46; y += 4) { px(11, y, 2, 2, hairD); px(35, y + 2, 2, 2, hairD); } }
  if (ch.hair === 'ponytail') { ell(px, 34, 13, 5, 6, INK); ell(px, 34, 13, 4, 5, hair); ell(px, 37, 24, 4, 10, INK); ell(px, 37, 24, 3, 9, hair); px(36, 18, 2, 10, hairD); px(32, 8, 3, 2, '#ffd166'); }

  if (ch.hair === 'curly') {
    ell(px, 24, 22, 18, 17, INK); ell(px, 24, 22, 17, 16, hair);
    for (const [cx, cy] of [[9, 20], [10, 30], [13, 12], [38, 20], [37, 30], [34, 12], [18, 7], [24, 5], [30, 7]] as const) { ell(px, cx, cy, 4, 4, INK); ell(px, cx, cy, 3, 3, hair); px(cx - 1, cy - 1, 2, 1, hairL); }
    for (let y = 10; y < 36; y += 3) { px(8 + (y % 2), y, 2, 1, hairD); px(38 - (y % 2), y + 1, 2, 1, hairD); }
  }
  // Shoulders and outfit.
  ell(px, 24, 51, 21, 15, INK);
  const body = ch.outfit === 'tank' ? skin : ch.top;
  ell(px, 24, 51, 20, 14, body);
  if (ch.outfit === 'tank') {
    ell(px, 24, 53, 12, 14, INK); ell(px, 24, 53, 11, 13, ch.top);
    px(14, 37, 2, 6, ch.top); px(32, 37, 2, 6, ch.top);
    ell(px, 24, 50, 7, 3, tint(ch.top, 1.15), 48, 47);
  }
  if (ch.outfit === 'scrubs') {
    for (let k = 0; k < 7; k++) px(20 + k, 37 + k, 9 - k * 2 > 0 ? 9 - k * 2 : 1, 1, k < 2 ? skin : '#9aa3ad');
    for (let k = 0; k < 6; k++) { px(19 + Math.floor(k / 2), 37 + k, 1, 1, INK); px(29 - Math.floor(k / 2), 37 + k, 1, 1, INK); }
    // Stethoscope round the neck, and a name badge.
    for (let y = 37; y < 46; y++) { px(16 - (y > 41 ? 1 : 0), y, 1, 1, '#2b2b3a'); px(32 + (y > 41 ? 1 : 0), y, 1, 1, '#2b2b3a'); }
    px(14, 45, 3, 2, '#c0cbdc'); px(31, 41, 7, 3, '#ffffff'); px(31, 41, 7, 1, INK);
  }
  if (ch.outfit === 'top') { ell(px, 24, 40, 8, 3, skin, 41); px(16, 41, 16, 1, tint(ch.top, 0.8)); }
  if (ch.outfit === 'blazer') {
    px(18, 33, 12, 15, '#101018'); for (let y = 34; y < 48; y += 2) px(18, y, 12, 1, '#1d1d2a');
    for (let k = 0; k < 9; k++) { px(13 + k, 38 + k, 2, 1, tint(ch.top, 1.4)); px(33 - k, 38 + k, 2, 1, tint(ch.top, 1.4)); }
    for (let k = 0; k < 6; k++) { px(20 + k, 38 + Math.round(k * 0.9), 1, 1, '#e0e6ef'); px(28 - k, 38 + Math.round(k * 0.9), 1, 1, '#e0e6ef'); }
    px(23, 43, 2, 2, '#ffffff');
  }

  if (ch.outfit === 'pilot') {
    // White shirt and dark tie in a V, gold epaulets and gold wings on the chest.
    for (let k = 0; k < 10; k++) px(24 - Math.ceil(k * 0.6), 34 + k, Math.ceil(k * 1.2) + 1, 1, '#f4f4f8');
    px(23, 35, 3, 2, '#141428'); px(23, 37, 3, 9, '#141428'); px(24, 37, 1, 9, '#2a2a48');
    for (const x of [6, 36]) { px(x, 37, 7, 3, INK); px(x + 1, 37, 5, 1, '#ffd166'); px(x + 1, 39, 5, 1, '#ffd166'); }
    px(12, 42, 7, 1, '#ffd166'); px(14, 41, 3, 1, '#ffd166'); px(15, 43, 1, 1, '#ffd166');
  }
  // Neck, ears and head with a soft shadow on the right.
  if (ch.outfit !== 'blazer' && ch.outfit !== 'pilot') { px(19, 29, 10, 9, INK); px(20, 29, 8, 9, skin); px(25, 29, 3, 9, skinD); }
  else { px(19, 29, 10, 5, INK); px(20, 29, 8, 5, skin); }
  ell(px, 14.5, 22, 2, 3, INK); ell(px, 14.5, 22, 1.2, 2, skinD);
  ell(px, 33.5, 22, 2, 3, INK); ell(px, 33.5, 22, 1.2, 2, skinD);
  ell(px, 24, 21, 10, 12, INK); ell(px, 24, 21, 9, 11, skin);
  for (let y = 14; y < 31; y++) px(29 + (y < 18 || y > 27 ? 0 : 1), y, 2, 1, (y & 1) ? skinD : skin);
  px(18, 30, 12, 1, skinD);

  // Hair on top.
  if (ch.hair === 'ponytail' || ch.hair === 'long') {
    ell(px, 24, 14, 11, 7, INK, 18); ell(px, 24, 14, 10, 6, hair, 18);
    px(14, 14, 3, ch.hair === 'long' ? 16 : 10, hair); px(31, 14, 3, ch.hair === 'long' ? 16 : 8, hair);
    if (ch.hair === 'long') px(23, 9, 2, 7, hairD); else for (let k = 0; k < 6; k++) px(17 + k * 2, 16 + (k % 2), 2, 2, hair);
    px(18, 10, 6, 1, hairL);
  }
  if (ch.hair === 'spiky') {
    ell(px, 24, 13, 11, 6, INK, 17); ell(px, 24, 13, 10, 5, hair, 17);
    for (const [x, h] of [[15, 6], [18, 9], [21, 11], [24, 12], [27, 10], [30, 8], [33, 5]] as const) { px(x - 1, 12 - h, 4, h, INK); px(x, 13 - h, 2, h, hair); px(x, 13 - h, 1, h - 1, hairL); }
    px(15, 14, 2, 4, hair); px(31, 14, 2, 4, hair);
  }
  if (ch.hair === 'short' || ch.hair === 'bun') {
    ell(px, 24, 13, 11, 6, INK, 17); ell(px, 24, 13, 10, 5, hair, 17);
    px(14, 13, 2, 6, hair); px(32, 13, 2, 6, hair); px(17, 10, 7, 1, hairL);
    if (ch.hair === 'bun') { ell(px, 24, 5, 5, 4, INK); ell(px, 24, 5, 4, 3, hair); px(22, 3, 3, 1, hairL); }
  }
  if (ch.hair === 'curly') {
    ell(px, 24, 13, 11, 6, INK, 17); ell(px, 24, 13, 10, 5, hair, 17);
    for (const x of [16, 20, 24, 28, 32]) { ell(px, x, 13, 2.5, 2.5, hairD); px(x - 1, 12, 2, 1, hairL); }
    px(14, 13, 2, 7, hair); px(32, 13, 2, 7, hair);
  }
  if (ch.hair === 'bald') { px(14, 15, 2, 7, hair); px(32, 15, 2, 7, hair); px(19, 11, 5, 1, tint(skin, 1.12)); }
  if (ch.hair === 'pomp') {
    ell(px, 24, 12, 11, 6, INK, 17); ell(px, 24, 12, 10, 5, hair, 17);
    ell(px, 27, 7, 8, 4, INK); ell(px, 27, 7, 7, 3, hair); px(22, 5, 9, 1, hairL); px(24, 8, 6, 1, hairL);
    px(14, 13, 2, 7, hair); px(32, 13, 2, 7, hair);
  }

  // Pilot's cap: a navy crown, gold band and badge, and a black brim.
  if (ch.hat === 'pilot') {
    ell(px, 24, 9, 13, 5, INK); ell(px, 24, 9, 12, 4, '#1d2a5c'); px(14, 7, 20, 1, '#2c3d7a');
    px(13, 11, 22, 3, INK); px(14, 12, 20, 1, '#ffd166');
    px(22, 7, 4, 4, INK); px(23, 8, 2, 2, '#ffd166');
    px(14, 14, 20, 2, INK); px(16, 15, 16, 1, '#2a2a3a');
  }
  // Brows, eyes, nose, mouth.
  const brow = tint(hair, 0.6);
  const by = mood === 'wince' ? 18 : 17;
  px(18, by, 4, 1, brow); px(26, by, 4, 1, brow);
  if (mood === 'blink' || mood === 'wince') { px(18, 21, 4, 1, INK); px(26, 21, 4, 1, INK); }
  else {
    px(18, 20, 4, 2, '#ffffff'); px(26, 20, 4, 2, '#ffffff');
    px(20, 20, 2, 2, '#3a2a52'); px(28, 20, 2, 2, '#3a2a52'); px(20, 20, 1, 1, '#ffffff'); px(28, 20, 1, 1, '#ffffff');
  }
  px(24, 23, 1, 3, skinD); px(23, 25, 2, 1, skinD);
  const lip = ch.outfit === 'top' ? '#e0457b' : tint(skin, 0.7);
  if (mood === 'happy') { px(21, 27, 6, 1, INK); px(20, 26, 1, 1, INK); px(27, 26, 1, 1, INK); px(22, 28, 4, 1, lip); }
  else if (mood === 'wince') { px(21, 28, 2, 1, INK); px(23, 27, 2, 1, INK); px(25, 28, 2, 1, INK); }
  else { px(22, 27, 5, 1, lip); px(22, 28, 4, 1, tint(lip, 0.8)); }

  // Mustache: a thick bar under the nose with curled ends.
  if (ch.mustache) { px(20, 25, 9, 2, INK); px(21, 25, 7, 1, hair); px(19, 27, 2, 1, INK); px(28, 27, 2, 1, INK); px(22, 26, 5, 1, hairD); }
  // Gold hoops hanging from both ears.
  if (ch.hoops) for (const cx of [14.5, 33.5]) { ell(px, cx, 27, 2.5, 3, '#ffd166'); ell(px, cx, 27, 1.5, 2, skin); px(Math.floor(cx), 24, 1, 1, '#ffd166'); }
  // Glasses.
  if (ch.glasses === 'thin') { for (const x of [17, 25]) { px(x, 19, 6, 1, INK); px(x, 23, 6, 1, INK); px(x, 19, 1, 5, INK); px(x + 5, 19, 1, 5, INK); } px(23, 20, 2, 1, INK); }
  if (ch.glasses === 'tint') { for (const x of [17, 25]) { px(x, 19, 7, 5, INK); px(x + 1, 20, 5, 3, '#5b3a7a'); px(x + 1, 20, 2, 1, '#a77bd0'); } px(23, 20, 2, 1, INK); }
  if (ch.glasses === 'neon') {
    for (const cx of [19.5, 28.5]) { ell(px, cx, 21, 5, 4.5, '#ff3db8'); ell(px, cx, 21, 4, 3.5, '#ffd1f0'); ell(px, cx, 21, 3, 2.5, '#7af7ff'); }
    if (mood === 'blink' || mood === 'wince') { px(17, 21, 4, 1, INK); px(26, 21, 4, 1, INK); }
    else { px(19, 20, 2, 2, '#3a2a52'); px(28, 20, 2, 2, '#3a2a52'); }
    px(23, 20, 2, 1, '#ff3db8');
  }

  // The digital nomad's laptop, held in front.
  if (ch.id === 'nomad') {
    for (let k = 0; k < 12; k++) px(26 + Math.round(k * 0.3), 33 + k, 19 - Math.round(k * 0.3), 1, INK);
    for (let k = 1; k < 11; k++) px(27 + Math.round(k * 0.3), 33 + k, 16 - Math.round(k * 0.3), 1, '#5c6b80');
    px(36, 38, 2, 2, '#2ce8f5'); px(24, 45, 22, 2, INK); px(25, 45, 20, 1, '#8a96a8');
  }
  // The nurse keeps a red pen in the scrubs pocket.
  if (ch.id === 'nurse') px(36, 39, 1, 3, '#e53935');
}
