/**
 * Storefronts: each stop drawn as an upright, front-facing pixel building at 64x64,
 * in the spirit of a 1990s VGA town: a painted name sign, glass windows with a
 * glint, a door, sometimes an awning or a tiled roof, a shaded side wall and a
 * lit roof edge for a three-quarter feel. All art is drawn in code and original.
 */

import { nearest, paletteLocked, readableOn } from './palette';

const INK = '#1b1b2f';
type Px = (x: number, y: number, w: number, h: number, c: string) => void;

/** A 5x7 pixel font for sign lettering: uppercase, digits and a little punctuation. */
const FONT: Record<string, string> = {
  A: '01110100011000111111100011000110001', B: '11110100011000111110100011000111110', C: '01110100011000010000100001000101110',
  D: '11110100011000110001100011000111110', E: '11111100001000011110100001000011111', F: '11111100001000011110100001000010000',
  G: '01110100011000010111100011000101111', H: '10001100011000111111100011000110001', I: '01110001000010000100001000010001110',
  J: '00111000100001000010000101001001100', K: '10001100101010011000101001001010001', L: '10000100001000010000100001000011111',
  M: '10001110111010110101100011000110001', N: '10001100011100110101100111000110001', O: '01110100011000110001100011000101110',
  P: '11110100011000111110100001000010000', Q: '01110100011000110001101011001001101', R: '11110100011000111110101001001010001',
  S: '01111100001000001110000010000111110', T: '11111001000010000100001000010000100', U: '10001100011000110001100011000101110',
  V: '10001100011000110001100010101000100', W: '10001100011000110101101011010101010', X: '10001100010101000100010101000110001',
  Y: '10001100010101000100001000010000100', Z: '11111000010001000100010001000011111',
  '0': '01110100011001110101110011000101110', '1': '00100011000010000100001000010001110', '2': '01110100010000100010001000100011111',
  '!': '00100001000010000100001000000000100', '-': '00000000000000001110000000000000000', '.': '00000000000000000000000000110001100',
  "'": '00100001000000000000000000000000000', ' ': '00000000000000000000000000000000000',
};

/** Paints `text` in the pixel font at (x, y); each glyph is 5x7 on a 6 px pitch. */
function pixelText(px: Px, text: string, x: number, y: number, c: string, italic = false): void {
  [...text.toUpperCase()].forEach((ch, k) => {
    const g = FONT[ch] ?? FONT[' '];
    for (let i = 0; i < 35; i++) {
      const row = Math.floor(i / 5), lean = italic ? Math.floor((6 - row) / 3) : 0;
      if (g[i] === '1') px(x + k * 6 + (i % 5) + lean - (italic ? 1 : 0), y + row, 1, 1, c);
    }
  });
}

/** Sign lettering styles, so every stop's name looks like its own logo (Tracy 2026-12-13). */
type SignStyle = 'box' | 'italic' | 'outline' | 'banner' | 'marquee';
/** Building silhouettes beyond the plain block. */
type Shape = 'turrets' | 'sawtooth' | 'stack' | 'arch' | 'balconies';
/** Extra massing so the skyline isn't a row of boxes (Tracy 2026-12-13). */
type Mass = { inset?: number; tower?: 'left' | 'right'; dome?: boolean; pole?: boolean; rooftop?: 'bucket' | 'billboard' };

/** Splits a name into at most two sign lines of `max` characters. */
function signLines(name: string, max: number): string[] {
  const words = name.toUpperCase().split(' ');
  const lines: string[] = [];
  for (const w of words) {
    const last = lines[lines.length - 1];
    if (last !== undefined && (last + ' ' + w).length <= max) lines[lines.length - 1] = `${last} ${w}`;
    else lines.push(w);
  }
  if (lines.length > 2) return [lines[0], lines.slice(1).join(' ')];
  return lines;
}

/** Darkens (f < 1) or lightens (f > 1) a #rrggbb color. */
function tint(hex: string, f: number): string {
  const n = [1, 3, 5].map(i => Math.max(0, Math.min(255, Math.round(parseInt(hex.slice(i, i + 2), 16) * f))));
  return `#${n.map(v => v.toString(16).padStart(2, '0')).join('')}`;
}

/** How each building kind is built: wall, height, sign, ground floor and extras. */
interface Plan {
  wall: string; top: number; signBg: string; signFg: string; sign: 'top' | 'mid' | 'roof';
  floor: 'shop' | 'door' | 'rollup' | 'columns'; uppers: number; roof?: 'tile' | 'pediment' | 'metal'; roofColor?: string;
  awning?: [string, string]; brick?: boolean; style?: SignStyle; shape?: Shape; mass?: Mass; extra?: 'lotto' | 'forrent' | 'coin' | 'dumbbell' | 'screen' | 'gold' | 'drone' | 'bucket' | 'pin' | 'ring' | 'heart';
}

function plan(kind: string, main: string, accent: string): Plan {
  switch (kind) {
    case 'home': return { mass: { tower: 'left' }, style: 'banner', shape: 'balconies', wall: '#d9b98a', top: 9, signBg: '#6d4c41', signFg: '#fff3c4', sign: 'top', floor: 'door', uppers: 3, brick: true };
    case 'loft': return { mass: { inset: 7 }, style: 'outline', wall: '#3c3f4f', top: 6, signBg: '#26283a', signFg: accent, sign: 'mid', floor: 'door', uppers: 4, extra: 'gold' };
    case 'cart': return { mass: { pole: true, inset: 2 }, style: 'italic', wall: '#e8d2a6', top: 15, signBg: '#f4672a', signFg: '#ffffff', sign: 'top', floor: 'shop', uppers: 0, brick: true, extra: 'lotto' };
    case 'burger': return { mass: { rooftop: 'bucket' }, style: 'marquee', wall: '#f0c060', top: 15, signBg: '#c0392b', signFg: '#fee761', sign: 'top', floor: 'shop', uppers: 0, roof: 'tile', extra: 'bucket' };
    case 'tag': return { mass: { tower: 'right' }, style: 'italic', wall: '#e6d3b0', top: 11, signBg: main, signFg: '#ffffff', sign: 'mid', floor: 'shop', uppers: 1 };
    case 'key': return { mass: { inset: 8 }, roofColor: '#4a6b3a', wall: accent, top: 15, signBg: '#3e5a32', signFg: '#fff3c4', sign: 'top', floor: 'door', uppers: 0, roof: 'tile', extra: 'forrent' };
    case 'briefcase': return { mass: { tower: 'right', inset: 2 }, wall: '#c9b48e', top: 10, signBg: '#5b4636', signFg: '#ffffff', sign: 'top', floor: 'door', uppers: 2 };
    case 'cap': return { shape: 'turrets', wall: '#e9e2d0', top: 15, signBg: main, signFg: '#fff3c4', sign: 'top', floor: 'columns', uppers: 0, roof: 'pediment' };
    case 'box': return { style: 'italic', shape: 'sawtooth', roof: 'metal', wall: '#b8bec8', top: 15, signBg: main, signFg: '#ffffff', sign: 'top', floor: 'rollup', uppers: 0, extra: 'drone' };
    case 'bank': return { mass: { dome: true }, wall: '#dfe3ea', top: 15, signBg: main, signFg: '#ffffff', sign: 'top', floor: 'columns', uppers: 0, roof: 'pediment', extra: 'coin' };
    case 'dumbbell': return { style: 'outline', shape: 'arch', wall: '#2b2f45', top: 12, signBg: '#111322', signFg: accent, sign: 'top', floor: 'shop', uppers: 1, extra: 'dumbbell' };
    case 'tv': return { mass: { rooftop: 'billboard' }, style: 'marquee', wall: main, top: 13, signBg: '#1b1b2f', signFg: accent, sign: 'top', floor: 'shop', uppers: 1, awning: ['#e53935', '#ffffff'], extra: 'screen' };
    case 'gig': return { style: 'banner', shape: 'sawtooth', roof: 'metal', wall: '#d8d2c4', top: 15, signBg: main, signFg: '#ffffff', sign: 'top', floor: 'rollup', uppers: 0, brick: true, extra: 'pin' };
    case 'haul': return { mass: { pole: true, inset: 3 }, style: 'italic', roof: 'tile', roofColor: '#8e3b6b', wall: '#f8e1ec', top: 15, signBg: main, signFg: '#ffffff', sign: 'top', floor: 'shop', uppers: 1, awning: ['#c2185b', '#ffffff'] };
    case 'studio': return { style: 'outline', shape: 'stack', wall: '#2a1b3d', top: 13, signBg: '#111322', signFg: accent, sign: 'top', floor: 'door', uppers: 1, extra: 'ring' };
    case 'heart': return { mass: { inset: 5 }, style: 'marquee', roofColor: '#b0306a', wall: '#ffe4ec', top: 16, signBg: main, signFg: '#ffffff', sign: 'top', floor: 'shop', uppers: 0, roof: 'tile', awning: ['#d81b60', '#ffffff'], extra: 'heart' };
    default: return { wall: accent, top: 16, signBg: main, signFg: '#ffffff', sign: 'top', floor: 'door', uppers: 1 };
  }
}

/** One glass window with a frame and a diagonal glint. */
function pane(px: Px, x: number, y: number, w: number, h: number, frame = INK): void {
  px(x, y, w, h, frame); px(x + 1, y + 1, w - 2, h - 2, '#2f6fbf');
  px(x + 1, y + 1, w - 2, 1, '#5b9be0');
  for (let k = 0; k < Math.min(w, h) - 3; k++) px(x + 2 + k, y + h - 3 - k, 1, 1, '#9fd0ff');
}

/**
 * Draws one stop's storefront into a 64x64 canvas, with `name` painted on its sign.
 * `tall` stretches it up a storey (the side lots, Tracy 12-12), so the board reads denser.
 */
export function drawStorefront(ctx: CanvasRenderingContext2D, kind: string, main: string, accent: string, name: string, tall = false): void {
  const px: Px = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(x, y, w, h); };
  ctx.clearRect(0, 0, 64, 64);
  const p = plan(kind, main, accent);
  // Sign lettering always reads against its board (Tracy 12-13, contrast check): if the
  // snapped colors are too close, letter in whichever of light or ink reads best.
  if (paletteLocked()) {
    const bg = nearest(p.style === 'outline' ? INK : p.signBg), fg = nearest(p.signFg);
    p.signFg = readableOn(bg, [fg, '#e7e1f6', '#0f0a18'], 3);
  }
  if (tall) { const t = Math.max(p.roof === 'tile' || p.roof === 'pediment' ? 12 : 4, p.top - 8); p.uppers += Math.round((p.top - t) / 9) + (p.uppers ? 0 : 1); p.top = t; }
  const ins = p.mass?.inset ?? 0;
  const x0 = 3 + ins, x1 = 55 - ins, base = 59, side = 6, lift = 6;
  // Low buildings with something on the roof sit lower, so the roof piece has room.
  const top = p.mass?.rooftop ? Math.max(p.top, 16) : p.top;
  const wall = p.wall, dark = tint(wall, 0.62), lit = tint(wall, 1.15);

  // A taller wing behind one side of the building.
  if (p.mass?.tower) {
    const tw = 18, tx = p.mass.tower === 'left' ? x0 - 2 : x1 - tw + 4, tt = Math.max(2, top - 16), tc = tint(wall, 0.85);
    px(tx, tt, tw, base - tt, INK); px(tx + 1, tt + 1, tw - 2, base - tt - 2, tc);
    px(tx - 1, tt, tw + 2, 2, INK); px(tx, tt + 2, tw, 1, tint(tc, 1.2));
    for (let y = tt + 4; y < top - 2; y += 7) for (const wx of [tx + 3, tx + 10]) pane(px, wx, y, 5, 5);
    if (p.mass.tower === 'right') for (let y = tt; y < base; y++) px(tx + tw, y, 2, 1, (y % 2) ? tint(tc, 0.6) : tint(tc, 0.7));
  }

  // Cast shadow, side wall (dithered) and the lit roof edge give the three-quarter view.
  px(x1 + 1, base - 1, side + 2, 3, 'rgba(0,0,0,0.22)');
  for (let k = 0; k < side; k++) {
    const sk = Math.round((k / side) * lift);
    for (let y = top - sk; y < base - sk; y++) px(x1 + k, y, 1, 1, (k + y) % 2 ? dark : tint(wall, 0.7));
  }
  for (let k = 0; k < side; k++) { const sk = Math.round((k / side) * lift); px(x1 + k, top - sk - 1, 1, 1, INK); px(x1 + k, base - sk - 1, 1, 1, INK); }
  px(x1 + side - 1, top - lift, 1, base - top, INK);

  // Front wall.
  px(x0, top, x1 - x0, base - top, INK);
  px(x0 + 1, top + 1, x1 - x0 - 2, base - top - 2, wall);
  if (p.brick) for (let y = top + 3; y < base - 2; y += 3) for (let x = x0 + 2 + ((y / 3) % 2 ? 3 : 0); x < x1 - 2; x += 6) px(x, y, 4, 1, tint(wall, 0.9));
  // Parapet / cornice and roof edge.
  px(x0 - 1, top, x1 - x0 + 2, 3, INK); px(x0, top + 1, x1 - x0, 1, lit);
  for (let k = 0; k < side; k++) { const sk = Math.round((k / side) * lift); px(x1 + k, top - sk, 1, 2, lit); }

  // Roofs. Every building gets one you can see from above: a flat deck with rooftop
  // clutter, a pitched tile roof, a warehouse's ribbed metal, or a temple's pediment.
  const deck = (c1: string, c2: string): void => {
    for (let k = 1; k <= lift; k++) {
      const dx = Math.round((k / lift) * side);
      for (let x = x0 + dx; x < x1 + dx; x++) px(x, top - k, 1, 1, (x + k) % 2 ? c1 : c2);
      px(x0 + dx - 1, top - k, 1, 1, INK); px(x1 + dx, top - k, 1, 1, INK);
    }
    px(x0 + side - 1, top - lift - 1, x1 - x0 + 2, 1, INK);
  };
  if (p.roof === 'tile') {
    const rc = p.roofColor ?? '#c0392b', rh = Math.min(top - 2, 14), ridge = top - rh;
    for (let r = 0; r <= rh; r++) {
      const y = top - r, inset = Math.round((r / rh) * 7);
      const a = x0 - 3 + inset, b = x1 + 3 + side - inset;
      px(a, y, b - a, 1, INK);
      if (r > 0 && r < rh) {
        px(a + 1, y, Math.max(0, x1 + 2 - inset - a), 1, r % 3 === 0 ? tint(rc, 0.78) : rc);
        px(x1 + 2 - inset, y, Math.max(0, b - 1 - (x1 + 2 - inset)), 1, (r + y) % 2 ? tint(rc, 0.62) : tint(rc, 0.7));
      }
    }
    for (let x = x0; x < x1; x += 5) px(x, ridge + 2, 1, rh - 3, tint(rc, 0.85));
    px(x0 + 4, ridge, x1 - x0 + side - 8, 1, tint(rc, 1.25));
    // a little chimney
    px(x1 - 10, ridge - 3, 5, 6, INK); px(x1 - 9, ridge - 2, 3, 4, '#8d6e63');
  } else if (p.shape === 'sawtooth') {
    // A factory's sawtooth roof: glazed north lights in a row.
    for (let t = 0; t < 4; t++) {
      const tx = x0 + 1 + t * 14;
      for (let r = 0; r < 9; r++) { px(tx + r, top - r - 1, 14 - r, 1, r === 0 ? INK : (r % 2 ? '#9aa0aa' : '#7d838e')); px(tx + r, top - r - 1, 1, 1, INK); }
      px(tx + 8, top - 9, 1, 9, INK); px(tx + 9, top - 8, 2, 7, '#5b9be0');
    }
    px(x0 - 1, top - 1, x1 - x0 + side + 2, 1, INK);
  } else if (p.shape === 'arch') {
    // A barrel-vault roof, like an old gym.
    const cx = (x0 + x1 + side) / 2, rx = (x1 + side - x0) / 2 + 1, ry = Math.min(top - 1, 10);
    for (let y = 0; y <= ry; y++) {
      const half = Math.round(rx * Math.sqrt(1 - (y / ry) ** 2));
      px(Math.round(cx - half), top - y, half * 2, 1, INK);
      if (y > 0 && half > 2) for (let x = Math.round(cx - half) + 1; x < Math.round(cx + half) - 1; x++) px(x, top - y, 1, 1, (x % 4 === 0) ? '#4e4859' : '#9790a4');
    }
  } else if (p.roof === 'metal') {
    deck('#9aa0aa', '#7d838e');
    for (let x = x0 + 4; x < x1 + 2; x += 4) for (let k = 1; k <= lift; k++) px(x + Math.round((k / lift) * side), top - k, 1, 1, '#5d626d');
  } else {
    deck(tint(wall, 0.55), tint(wall, 0.48));
  }
  if (p.roof === 'pediment') {
    const mid = Math.round((x0 + x1) / 2), ph = Math.min(top - 2, 12);
    for (let r = 0; r < ph; r++) {
      const half = Math.round(((r + 1) / ph) * ((x1 - x0) / 2 + 2));
      px(mid - half, top - ph + r, half * 2 + 1, 1, INK);
      if (r > 0 && r < ph - 1) px(mid - half + 2, top - ph + r, Math.max(0, half * 2 - 3), 1, r % 4 === 0 ? tint(lit, 0.85) : lit);
    }
  }

  // Massing extras: a dome, a pole sign, or something big on the roof.
  const cxm = Math.round((x0 + x1 + side) / 2);
  if (p.mass?.dome) {
    const r = 11, dy = Math.max(r + 1, top - (p.roof === 'pediment' ? 11 : 1));
    for (let y = 0; y <= r; y++) { const hw = Math.round(Math.sqrt(r * r - y * y)); px(cxm - hw - 1, dy - y, hw * 2 + 2, 1, INK); if (hw > 1) px(cxm - hw, dy - y, hw * 2, 1, y % 3 === 0 ? tint(lit, 0.85) : lit); }
    px(cxm - 3, dy - r - 1, 6, 1, INK); px(cxm, dy - r - 6, 1, 6, INK); px(cxm + 1, dy - r - 6, 4, 3, accent);
  }
  if (p.mass?.pole) {
    const pxl = x1 + side + 1;
    px(pxl, 6, 2, base - 6, INK);
    px(pxl - 6, 1, 13, 9, INK); px(pxl - 5, 2, 11, 7, accent); px(pxl - 3, 4, 7, 1, tint(accent, 0.6)); px(pxl - 3, 6, 5, 1, tint(accent, 0.6));
  }
  if (p.mass?.rooftop === 'bucket') {
    const bw = 20, bx = cxm - bw / 2 - 2, bt = Math.max(3, top - 13);
    px(bx - 2, bt, bw + 4, 3, INK);
    for (let y = bt + 3; y < top - 1; y++) { const t = Math.round(((y - bt) / (top - bt)) * 3); px(bx + t - 1, y, bw - t * 2 + 2, 1, INK); for (let x = bx + t; x < bx + bw - t; x++) px(x, y, 1, 1, Math.floor((x - bx) / 3) % 2 ? '#c76a4f' : '#e7e1f6'); }
    for (let k = 0; k < 5; k++) px(bx + 2 + k * 4, bt - 3, 3, 3, '#efb290');
  }
  if (p.mass?.rooftop === 'billboard') {
    const bw = 34, bx = cxm - bw / 2 - 2, bt = Math.max(1, top - 14);
    px(bx + 5, bt + 11, 2, top - bt - 11, INK); px(bx + bw - 7, bt + 11, 2, top - bt - 11, INK);
    px(bx, bt, bw, 12, INK); px(bx + 1, bt + 1, bw - 2, 10, '#483084'); px(bx + 3, bt + 3, 12, 2, '#efb290'); px(bx + 3, bt + 7, 20, 1, '#e7e1f6'); px(bx + bw - 9, bt + 3, 6, 6, '#de99b6');
  }

  // Silhouettes that make a stop recognizable from across the board.
  if (p.shape === 'turrets') for (const tx of [x0 - 2, x1 - 6]) {
    const tt = Math.max(1, top - 16);
    px(tx, tt, 10, top - tt + 2, INK); px(tx + 1, tt + 1, 8, top - tt, tint(wall, 0.92));
    for (let c = 0; c < 3; c++) px(tx + c * 4, tt - 2, 2, 3, INK);
    px(tx + 3, tt + 5, 4, 6, INK); px(tx + 4, tt + 6, 2, 4, '#2f6fbf');
  }
  if (p.shape === 'stack') {
    const sx2 = x1 - 9, st = 1;
    px(sx2, st, 7, top - st, INK); px(sx2 + 1, st + 1, 5, top - st - 1, '#c76a4f');
    for (let y = st + 3; y < top; y += 4) px(sx2 + 1, y, 5, 1, '#872d4f');
    px(sx2 + 1, st + 1, 5, 1, '#e7e1f6');
  }

  // The sign, with the stop's name in pixel letters.
  const lines = signLines(name, 8);
  const sh = lines.length * 9 + 3, sw = Math.max(...lines.map(l => l.length)) * 6 + 5;
  const sx = Math.round((x0 + x1) / 2 - sw / 2);
  const sy = p.sign === 'roof' ? top - sh - 6 : p.sign === 'mid' ? Math.round((top + base) / 2) - sh + 2 : top + 3;
  const style = p.style ?? 'box';
  const at = (l: string, k: number): [number, number] => [sx + 3 + Math.round((sw - 5 - l.length * 6 + 1) / 2), sy + 2 + k * 9];
  if (style === 'outline') {
    // Letters painted straight onto the wall with a dark outline, like neon or gilt.
    lines.forEach((l, k) => { const [tx, ty] = at(l, k); for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1], [1, 1]]) pixelText(px, l, tx + dx, ty + dy, INK); pixelText(px, l, tx, ty, p.signFg); });
  } else {
    if (style === 'banner') {
      // A ribbon: the sign with notched tails folding behind it.
      for (const [tx, dir] of [[sx - 6, 1], [sx + sw, -1]] as const) {
        px(tx, sy + 3, 6, sh - 2, INK); px(tx + 1, sy + 4, 4, sh - 4, tint(p.signBg, 0.7));
        px(dir > 0 ? tx : tx + 4, sy + Math.round(sh / 2), 2, 2, 'rgba(0,0,0,0)');
      }
    }
    px(sx - 1, sy - 1, sw + 2, sh + 2, INK); px(sx, sy, sw, sh, p.signBg); px(sx, sy, sw, 1, tint(p.signBg, 1.3));
    if (style === 'marquee') for (let x = sx; x < sx + sw; x += 3) { px(x, sy, 1, 1, '#efb290'); px(x, sy + sh - 1, 1, 1, '#efb290'); }
    lines.forEach((l, k) => { const [tx, ty] = at(l, k); pixelText(px, l, tx, ty, p.signFg, style === 'italic'); });
  }
  if (p.sign === 'roof') { px(sx + 6, sy + sh + 1, 2, 6, INK); px(sx + sw - 8, sy + sh + 1, 2, 6, INK); }

  // Upper floors: rows of windows between the sign and the ground floor.
  const groundTop = base - 20;
  const signBottom = p.sign === 'top' ? sy + sh + 2 : top + 3;
  if (p.uppers > 0) {
    const free = groundTop - signBottom - 1, rows = Math.max(0, Math.min(p.uppers, Math.floor(free / 9)));
    for (let r = 0; r < rows; r++) {
      const wy = signBottom + 1 + r * 9;
      if (p.sign === 'mid' && wy + 7 > sy - 1 && wy < sy + sh + 1) continue;
      for (let c = 0; c < 4; c++) pane(px, x0 + 4 + c * 12, wy, 9, 7);
    }
  }
  if (p.shape === 'balconies' && p.uppers > 0) {
    const free = groundTop - signBottom - 1, rows = Math.max(0, Math.min(p.uppers, Math.floor(free / 9)));
    for (let r = 0; r < rows; r++) {
      const ry = signBottom + 1 + r * 9 + 7;
      for (const bx of [x0 + 3, x0 + 27]) { px(bx, ry, 23, 1, INK); for (let x = bx; x < bx + 23; x += 3) px(x, ry - 2, 1, 2, INK); }
    }
  }
  if (p.sign === 'mid') for (let c = 0; c < 4; c++) if (top + 4 + 7 < sy - 1) pane(px, x0 + 4 + c * 12, top + 4, 9, 7);

  // Ground floor.
  const mid = Math.round((x0 + x1) / 2);
  if (p.floor === 'shop') {
    pane(px, x0 + 3, groundTop + 4, 17, 13); pane(px, x1 - 20, groundTop + 4, 17, 13);
    px(mid - 5, groundTop + 3, 10, 17, INK); px(mid - 4, groundTop + 4, 8, 16, '#2f6fbf'); px(mid, groundTop + 4, 1, 16, INK); px(mid + 2, groundTop + 11, 1, 2, '#fee761');
  } else if (p.floor === 'door') {
    pane(px, x0 + 3, groundTop + 5, 12, 10); pane(px, x1 - 15, groundTop + 5, 12, 10);
    px(mid - 5, groundTop + 3, 10, 17, INK); px(mid - 4, groundTop + 4, 8, 16, '#3b5b8c'); px(mid, groundTop + 4, 1, 16, INK);
    px(mid - 2, groundTop + 11, 1, 2, '#fee761'); px(mid + 2, groundTop + 11, 1, 2, '#fee761');
  } else if (p.floor === 'rollup') {
    for (const dx of [x0 + 4, mid + 2]) { px(dx, groundTop + 2, 18, 18, INK); for (let y = 0; y < 17; y += 2) px(dx + 1, groundTop + 3 + y, 16, 1, '#8a8f99'); }
  } else {
    px(x0 + 2, groundTop + 1, x1 - x0 - 4, 2, INK);
    for (let c = 0; c < 6; c++) { px(x0 + 5 + c * 8, groundTop + 3, 4, 15, '#ffffff'); px(x0 + 8 + c * 8, groundTop + 3, 1, 15, '#b8b8c8'); }
    px(mid - 4, groundTop + 6, 8, 12, '#3b2a20');
  }
  // Steps and the front stoop.
  px(mid - 7, base - 2, 14, 2, '#a89f8b');

  // Awning over the ground floor.
  if (p.awning || kind === 'cart' || kind === 'burger') {
    const [a, b] = p.awning ?? (kind === 'cart' ? ['#3e8948', '#ffffff'] : ['#feae34', '#e43b44']);
    for (let x = x0 + 1; x < x1 - 1; x++) px(x, groundTop - 1, 1, 4, Math.floor((x - x0) / 3) % 2 ? a : b);
    px(x0, groundTop - 2, x1 - x0, 1, INK); px(x0, groundTop + 3, x1 - x0, 1, INK);
  }

  // Little extras that tell you what the place is.
  switch (p.extra) {
    case 'lotto': px(x0 + 5, groundTop + 6, 8, 6, '#fff3c4'); px(x0 + 6, groundTop + 7, 6, 1, '#e43b44'); px(x0 + 6, groundTop + 9, 4, 1, INK); break;
    case 'forrent': px(x1 - 18, groundTop + 6, 13, 7, '#ffffff'); px(x1 - 17, groundTop + 7, 11, 1, '#e43b44'); px(x1 - 17, groundTop + 9, 8, 1, INK); px(x1 - 17, groundTop + 11, 9, 1, INK); break;
    case 'coin': px(mid - 3, top - 6, 6, 5, INK); px(mid - 2, top - 5, 4, 3, '#fee761'); break;
    case 'dumbbell': px(x1 - 18, top - 6, 14, 2, '#c0cbdc'); px(x1 - 20, top - 8, 3, 6, INK); px(x1 - 5, top - 8, 3, 6, INK); break;
    case 'screen': px(x0 + 3, top - 9, 20, 9, INK); px(x0 + 4, top - 8, 18, 7, '#2ce8f5'); px(x0 + 6, top - 6, 8, 1, '#ffffff'); px(x0 + 6, top - 4, 12, 1, '#e43b44'); break;
    case 'gold': px(x0 + 1, top + 1, x1 - x0 - 2, 1, '#c9a227'); px(x0 + 1, base - 22, x1 - x0 - 2, 1, '#c9a227'); break;
    case 'drone': px(x1 - 14, top - 9, 10, 2, INK); px(x1 - 16, top - 11, 4, 1, '#c0cbdc'); px(x1 - 6, top - 11, 4, 1, '#c0cbdc'); px(x1 - 11, top - 7, 4, 3, '#feae34'); break;
    case 'bucket': break;
    case 'pin': px(x1 - 12, top - 12, 9, 9, INK); px(x1 - 11, top - 11, 7, 7, '#e53935'); px(x1 - 9, top - 9, 3, 3, '#ffffff'); px(x1 - 9, top - 3, 3, 3, INK); break;
    case 'ring': ell2(px, x0 + 10, top - 6, 6, '#fff3c4'); px(x0 + 9, top, 2, 2, INK); break;
    case 'heart': { const ht = Math.max(1, top - 16); px(mid - 6, ht + 0, 5, 3, '#e53935'); px(mid + 1, ht + 0, 5, 3, '#e53935'); px(mid - 7, ht + 2, 14, 3, '#e53935'); px(mid - 5, ht + 5, 10, 2, '#e53935'); px(mid - 3, ht + 7, 6, 2, '#e53935'); px(mid - 1, ht + 9, 2, 1, '#e53935'); px(mid - 5, ht + 1, 2, 1, '#ffffff'); break; }
  }
  // Bushes at the base.
  for (const bx of [x0 - 3, x1 - 2]) { px(bx, base - 5, 7, 5, INK); px(bx + 1, base - 4, 5, 3, '#2e7d32'); px(bx + 1, base - 4, 3, 1, '#4caf50'); }
}

/** A ring of pixels: the influence studio's ring light. */
function ell2(px: Px, cx: number, cy: number, r: number, c: string): void {
  for (let a = 0; a < 64; a++) { const t = (a / 64) * Math.PI * 2; px(Math.round(cx + Math.cos(t) * r), Math.round(cy + Math.sin(t) * r), 1, 1, c); }
  for (let a = 0; a < 64; a++) { const t = (a / 64) * Math.PI * 2; px(Math.round(cx + Math.cos(t) * (r + 1)), Math.round(cy + Math.sin(t) * (r + 1)), 1, 1, INK); }
}
