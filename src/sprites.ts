// Pixel-art sprites drawn in code: buildings, the electric car and the clock.
// Placeholder art for the prototype (production/prototype-scope.md); final
// sprites replace these after the art bible. All shapes here are original.

import { snapCanvas } from './palette';

/** 5x5 sign icons: '#' is a lit pixel. */
const ICONS: Record<string, string[]> = {
  home: ['..#..', '.###.', '#####', '.#.#.', '.###.'],
  cart: ['#....', '####.', '#..#.', '####.', '.#.#.'],
  burger: ['.###.', '#####', '.....', '#####', '.###.'],
  tag: ['###..', '#.##.', '####.', '.####', '..###'],
  briefcase: ['.###.', '#####', '#...#', '#####', '#####'],
  cap: ['..#..', '#####', '.###.', '.#.#.', '.###.'],
  box: ['#####', '#.#.#', '#####', '#.#.#', '#####'],
  dumbbell: ['.....', '#...#', '#####', '#...#', '.....'],
  bank: ['..#..', '.###.', '#####', '#.#.#', '#####'],
  lot: ['#.#.#', '.#.#.', '#.#.#', '.#.#.', '#.#.#'],
};

/** Draws a 20x20 building: roof, wall, windows, door and a sign icon. */
export function drawBuilding(ctx: CanvasRenderingContext2D, icon: string, roof: string, sign: string, dim = false): void {
  const px = (x: number, y: number, w: number, h: number, c: string): void => { ctx.fillStyle = c; ctx.fillRect(x, y, w, h); };
  ctx.clearRect(0, 0, 20, 20);
  const outline = '#1b1b2f', wall = dim ? '#6b6f80' : '#efe6d2', win = dim ? '#4a4e60' : '#2ce8f5';
  px(2, 5, 16, 14, outline);          // body outline
  px(3, 6, 14, 12, wall);             // wall
  px(1, 3, 18, 3, outline);           // roof outline
  px(2, 4, 16, 2, dim ? '#55596a' : roof);
  px(5, 7, 10, 7, outline);           // sign board
  px(6, 8, 8, 5, dim ? '#55596a' : roof);
  const g = ICONS[icon] ?? ICONS.lot;
  g.forEach((row, y) => [...row].forEach((c, x) => { if (c === '#') px(7.5 + x, 8 + y, 1, 1, dim ? '#8a8ea0' : sign); }));
  px(4, 15, 2, 2, win); px(14, 15, 2, 2, win); // windows
  px(8, 15, 4, 4, outline); px(9, 16, 2, 3, dim ? '#55596a' : roof); // door
}

/** Draws the 16x10 electric car, facing right. */
/** Ryder Di's car: the same little coupe in show-off orange. */
export function drawRivalCar(ctx: CanvasRenderingContext2D): void {
  drawCar(ctx, { b: '#ff8a1f', l: '#ffe2b8', y: '#ffffff' });
}

export function drawCar(ctx: CanvasRenderingContext2D, colors: Record<string, string> = {}): void {
  const rows = [
    '................',
    '....kkkkkkk.....',
    '...kbllbllbk....',
    '..kbbllbllbbkk..',
    '.kbbbbbbbbbbbbk.',
    'kbbbbbbyybbbbbwk',
    'kbbbbbyybbbbbbbk',
    'kkkkkkkkkkkkkkkk',
    '..kddk....kddk..',
    '...kk......kk...',
  ];
  const pal: Record<string, string> = { k: '#1b1b2f', b: '#2ce8f5', l: '#c0f5ff', y: '#fee761', w: '#ffffff', d: '#5a6988', ...colors };
  ctx.clearRect(0, 0, 16, 10);
  rows.forEach((row, y) => [...row].forEach((c, x) => {
    if (pal[c]) { ctx.fillStyle = pal[c]; ctx.fillRect(x, y, 1, 1); }
  }));
}

/**
 * Draws the 12-hour week clock, 32x32: one tick per turn, spent turns shaded,
 * the hand pointing at the current turn.
 */
export function drawClock(ctx: CanvasRenderingContext2D, turnsTotal: number, turnsLeft: number): void {
  ctx.clearRect(0, 0, 32, 32);
  const cx = 16, cy = 16, r = 14;
  const spent = turnsTotal - turnsLeft;
  // Spent wedge.
  ctx.fillStyle = '#efe6d2';
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
  if (spent > 0) {
    ctx.fillStyle = '#f77622';
    ctx.beginPath(); ctx.moveTo(cx, cy);
    ctx.arc(cx, cy, r, -Math.PI / 2, -Math.PI / 2 + (Math.PI * 2 * spent) / turnsTotal);
    ctx.closePath(); ctx.fill();
  }
  // Rim.
  ctx.strokeStyle = '#1b1b2f'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
  // Ticks.
  ctx.fillStyle = '#1b1b2f';
  for (let i = 0; i < turnsTotal; i++) {
    const a = -Math.PI / 2 + (Math.PI * 2 * i) / turnsTotal;
    ctx.fillRect(Math.round(cx + Math.cos(a) * (r - 3)) - 1, Math.round(cy + Math.sin(a) * (r - 3)) - 1, 2, 2);
  }
  // Hand.
  const a = -Math.PI / 2 + (Math.PI * 2 * spent) / turnsTotal;
  ctx.strokeStyle = '#1b1b2f'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(a) * (r - 4), cy + Math.sin(a) * (r - 4)); ctx.stroke();
  ctx.fillRect(cx - 2, cy - 2, 4, 4);
}

// ---- Board tiles ----------------------------------------------------------------------
// Each perimeter cell is a 32x32 scene: a patch of ground, trees, and the stop's own
// building. Original art in the spirit of a dense, colorful pixel-art town.

const INK = '#1b1b2f';
/** Ground colors, cycled around the board so neighbors differ. */
const GROUNDS = ['#7fc97f', '#a8d8b9', '#f2c79b', '#b9b3e6', '#9fd3e8', '#e8b4c8', '#c8dc8a', '#f5d98b'];

type Px = (x: number, y: number, w: number, h: number, c: string) => void;

function tree(px: Px, x: number, y: number, dark = '#2e7d32', light = '#4caf50'): void {
  px(x + 1, y, 4, 1, INK); px(x, y + 1, 6, 4, INK); px(x + 1, y + 5, 4, 1, INK);
  px(x + 1, y + 1, 4, 4, dark); px(x + 1, y + 1, 3, 2, light);
  px(x + 2, y + 6, 2, 2, '#6d4c41');
}

/** Outlined box with a fill. */
function box(px: Px, x: number, y: number, w: number, h: number, fill: string): void {
  px(x, y, w, h, INK); px(x + 1, y + 1, w - 2, h - 2, fill);
}

function windows(px: Px, x0: number, y0: number, cols: number, rows: number, dx: number, dy: number, c = '#c0f5ff'): void {
  for (let r = 0; r < rows; r++) for (let c2 = 0; c2 < cols; c2++) { px(x0 + c2 * dx, y0 + r * dy, 2, 2, INK); px(x0 + c2 * dx, y0 + r * dy, 2, 1, c); }
}

/** Draws one board tile, 32x32, for a stop's building kind. */
/** Which side of the board a tile sits on: the street runs along its inner edge. */
export type Side = 'top' | 'right' | 'bottom' | 'left';

/** A sidewalk from the building's front door to the street, on the tile's ground. */
function sidewalk(px: Px, side: Side): void {
  const walk = (x: number, y: number, w: number, h: number): void => { px(x, y, w, h, '#b8a57d'); px(x + 1, y + 1, w - 2, h - 2, '#e2d3ab'); };
  if (side === 'top') walk(13, 26, 6, 6);
  if (side === 'right') { walk(0, 27, 19, 5); }
  if (side === 'left') { walk(13, 27, 19, 5); }
  if (side === 'bottom') { walk(0, 27, 19, 5); walk(0, 0, 5, 32); }
}

export function drawTile(ctx: CanvasRenderingContext2D, kind: string, main: string, accent: string, slot: number, dim = false, side: Side = 'top'): void {
  const px: Px = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(x, y, w, h); };
  ctx.clearRect(0, 0, 32, 32);
  // The ground itself is one continuous town layer (drawTown), so a tile only adds
  // its lot: a soft patch of yard, never a hard square.
  const ground = dim ? '#8d8f84' : GROUNDS[slot % GROUNDS.length];
  if (dim) { px(4, 3, 24, 25, ground); px(3, 5, 26, 21, ground); px(5, 2, 22, 27, ground); }
  if (dim) for (let i = 0; i < 12; i++) px(5 + (i * 13 + slot * 7) % 22, 4 + (i * 7 + slot * 5) % 22, 1, 1, dim ? '#7b7d72' : 'rgba(0,0,0,0.12)');
  if (dim) {
    // Empty lot: a fence and a sign post.
    for (let x = 3; x < 29; x += 3) px(x, 18, 1, 6, '#5d4037');
    px(2, 19, 28, 1, '#5d4037'); px(2, 22, 28, 1, '#5d4037');
    box(px, 10, 6, 12, 7, '#d7ccc8'); px(15, 13, 2, 5, '#5d4037');
    px(12, 8, 8, 1, '#8d6e63'); px(12, 10, 6, 1, '#8d6e63');
    tree(px, 1, 1, '#556b2f', '#6b8e23');
    return;
  }
  void side; void sidewalk;
  if (side === 'bottom') tree(px, 26, 1, '#1b5e20', '#388e3c'); else { tree(px, 0, 1); tree(px, 26, 3, '#1b5e20', '#388e3c'); }
  // The building's facade is drawn flat on its own canvas, then extruded into a
  // three-quarter view: a lit roof, a shaded, dithered side wall and a cast shadow.
  const off = ctx.canvas.ownerDocument.createElement('canvas');
  off.width = 32; off.height = 32;
  const o = off.getContext('2d', { willReadFrequently: true })!;
  const fpx: Px = (x, y, w, h, c) => { o.fillStyle = c; o.fillRect(x, y, w, h); };
  facade(fpx, kind, main, accent);
  extrude(ctx, o.getImageData(0, 0, 32, 32));
}

/** The flat front of each building kind, 32x32, before it is extruded. */
function facade(px: Px, kind: string, main: string, accent: string): void {
  switch (kind) {
    case 'home': // a small apartment block
      box(px, 7, 4, 18, 24, '#c97b5a');
      px(7, 3, 18, 2, INK); px(8, 4, 16, 1, main);
      windows(px, 10, 7, 4, 4, 4, 4);
      box(px, 14, 22, 5, 6, '#6d4c41');
      break;
    case 'cart': // corner store with a striped awning
      box(px, 4, 9, 24, 19, '#fafafa');
      box(px, 4, 6, 24, 5, main);
      for (let x = 5; x < 27; x += 4) { px(x, 13, 2, 3, accent); px(x + 2, 13, 2, 3, '#ffffff'); }
      px(4, 16, 24, 1, INK);
      box(px, 6, 18, 9, 8, '#c0f5ff'); box(px, 18, 18, 7, 10, '#6d4c41');
      break;
    case 'burger': // diner with a giant bucket on the roof
      box(px, 4, 13, 24, 15, main);
      px(5, 18, 22, 1, '#ffffff');
      box(px, 6, 20, 8, 6, '#c0f5ff'); box(px, 18, 20, 6, 8, '#6d4c41');
      box(px, 11, 2, 10, 11, '#ffffff');
      for (let x = 12; x < 20; x += 3) px(x, 3, 1, 9, main);
      px(10, 2, 12, 1, INK); px(13, 0, 6, 2, accent);
      break;
    case 'tag': // department store with big glass
      box(px, 3, 7, 26, 21, '#e3f2fd');
      box(px, 3, 5, 26, 5, main);
      px(8, 6, 16, 2, accent);
      box(px, 5, 13, 22, 9, '#8fd3ff'); px(16, 13, 1, 9, INK);
      box(px, 13, 22, 6, 6, '#455a64');
      break;
    case 'briefcase': // office with a flag
      box(px, 6, 6, 20, 22, '#cfd8dc');
      px(6, 5, 20, 2, INK); px(7, 6, 18, 1, main);
      windows(px, 9, 9, 4, 3, 4, 4, '#90caf9');
      box(px, 13, 22, 6, 6, '#455a64');
      px(25, 0, 1, 7, INK); px(26, 0, 4, 3, accent);
      break;
    case 'cap': // university: pediment, columns, steps
      px(4, 9, 24, 1, INK);
      for (let i = 0; i < 6; i++) px(16 - i * 2 - 2, 3 + i, 4 + i * 4, 1, i === 0 ? INK : '#f5f0e6');
      px(4, 8, 24, 1, INK); px(5, 9, 22, 2, main);
      for (let x = 6; x < 27; x += 5) { px(x, 11, 3, 12, '#f5f0e6'); px(x + 2, 11, 1, 12, '#bdb6a6'); }
      px(4, 23, 24, 2, '#bdb6a6'); px(3, 25, 26, 3, '#d7d0c0'); px(3, 27, 26, 1, INK);
      px(15, 5, 2, 2, accent);
      break;
    case 'box': // warehouse with roll-up doors and a drone
      box(px, 3, 11, 26, 17, '#ffcc80');
      for (let x = 4; x < 28; x += 2) px(x, 12, 1, 3, main);
      px(3, 11, 26, 1, INK);
      box(px, 6, 18, 8, 10, '#8d6e63'); box(px, 18, 18, 8, 10, '#8d6e63');
      for (let y = 20; y < 27; y += 2) { px(7, y, 6, 1, '#6d4c41'); px(19, y, 6, 1, '#6d4c41'); }
      px(12, 4, 8, 2, INK); px(10, 3, 3, 1, INK); px(19, 3, 3, 1, INK); px(14, 6, 4, 2, accent);
      break;
    case 'bank': // marble bank with a gold coin
      px(3, 9, 26, 2, INK);
      for (let i = 0; i < 5; i++) px(16 - i * 3 - 1, 4 + i, 2 + i * 6, 1, i === 0 ? INK : '#e0e0e0');
      px(4, 10, 24, 1, main);
      for (let x = 5; x < 28; x += 5) { px(x, 11, 3, 13, '#eeeeee'); px(x + 2, 11, 1, 13, '#9e9e9e'); }
      px(3, 24, 26, 4, '#bdbdbd'); px(3, 27, 26, 1, INK);
      px(14, 5, 4, 3, '#fee761'); px(15, 6, 2, 1, '#c9a227');
      break;
    case 'dumbbell': // gym with a dumbbell sign on the roof
      box(px, 4, 11, 24, 17, main);
      box(px, 6, 15, 20, 6, '#c0f5ff'); px(16, 15, 1, 6, INK);
      box(px, 13, 21, 6, 7, '#37474f');
      px(8, 5, 16, 2, INK); box(px, 6, 3, 4, 6, accent); box(px, 22, 3, 4, 6, accent);
      px(15, 7, 2, 4, INK);
      break;
    case 'tv': // electronics superstore with a giant screen
      box(px, 3, 8, 26, 20, main);
      box(px, 7, 2, 18, 9, INK); px(8, 3, 16, 7, '#00e5ff'); px(10, 5, 5, 1, accent); px(16, 7, 6, 1, '#ff4081');
      box(px, 6, 15, 20, 7, '#e1f5fe'); px(16, 15, 1, 7, INK);
      box(px, 13, 22, 6, 6, '#37474f');
      break;
    case 'key': // a squat property office with a giant key sign and a FOR RENT placard
      box(px, 5, 11, 22, 17, '#e8d9a8');
      px(5, 9, 22, 3, INK); px(6, 10, 20, 1, main);
      box(px, 7, 15, 8, 6, '#c0f5ff'); box(px, 18, 17, 6, 11, '#6d4c41');
      box(px, 8, 22, 7, 4, '#ffffff'); px(9, 23, 5, 1, '#c62828'); px(9, 24, 3, 1, '#c62828');
      // the key: a ring and a toothy shaft on the roof
      box(px, 9, 1, 6, 6, accent); px(11, 3, 2, 2, main);
      px(15, 3, 10, 2, INK); px(15, 3, 9, 1, accent); px(21, 5, 1, 2, INK); px(24, 5, 1, 2, INK);
      break;
    case 'loft': // glassy luxury tower with gold trim
      box(px, 8, 2, 16, 26, '#90caf9');
      for (let y = 4; y < 26; y += 3) px(9, y, 14, 1, '#e3f2fd');
      px(15, 3, 1, 23, INK);
      px(8, 2, 16, 1, main); px(8, 27, 16, 1, main);
      box(px, 13, 22, 6, 6, main);
      px(5, 26, 3, 2, '#81c784'); px(24, 26, 3, 2, '#81c784');
      break;
    default:
      box(px, 6, 8, 20, 20, main);
  }
}

const shade = (v: number, f: number): number => Math.max(0, Math.min(255, Math.round(v * f)));

/**
 * Paints a flat facade onto the tile in three-quarter view: the front sits low and
 * left, copies stepped up and right become the roof (lit) and side wall (shaded,
 * with a checker dither), the outer edge gets an ink line and the ground a shadow.
 */
function extrude(ctx: CanvasRenderingContext2D, src: ImageData, d = 3, ox = -1, oy = 2): void {
  const out = ctx.getImageData(0, 0, 32, 32);
  const S = src.data, O = out.data;
  const at = (x: number, y: number): number => (x < 0 || y < 0 || x > 31 || y > 31 ? -1 : (y * 32 + x) * 4);
  const solid = (x: number, y: number): boolean => { const i = at(x, y); return i >= 0 && S[i + 3] > 0; };
  const ink = (x: number, y: number): boolean => { const i = at(x, y); return i >= 0 && S[i] === 0x1b && S[i + 1] === 0x1b && S[i + 2] === 0x2f; };
  const mask = new Uint8Array(1024);
  const put = (x: number, y: number, i: number, f: number): void => {
    const j = at(x, y); O[j] = shade(S[i], f); O[j + 1] = shade(S[i + 1], f); O[j + 2] = shade(S[i + 2], f); O[j + 3] = 255;
  };
  for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) {
    if (solid(x - ox, y - oy)) { put(x, y, at(x - ox, y - oy), 1); mask[y * 32 + x] = 1; continue; }
    let hit = false;
    for (let k = 1; k <= d && !hit; k++) {
      const sx = x - ox - k, sy = y - oy + k;
      if (!solid(sx, sy)) continue;
      hit = true;
      const top = !solid(sx, sy - 1);
      let cx = sx, cy = sy;
      // Sample just inside the outline, so walls and roofs take the building's color.
      if (ink(sx, sy)) {
        if (!top && solid(sx - 1, sy) && !ink(sx - 1, sy)) cx = sx - 1;
        else if (top && solid(sx, sy + 1) && !ink(sx, sy + 1)) cy = sy + 1;
      }
      const dither = (x + y) & 1;
      put(x, y, at(cx, cy), top ? (dither ? 1.2 : 1.1) : (dither ? 0.56 : 0.66));
      mask[y * 32 + x] = 2;
    }
    if (!hit && solid(x - ox - d - 1, y - oy - 1)) {
      // The cast shadow on the ground, to the lower right.
      const j = at(x, y); O[j] = shade(O[j], 0.72); O[j + 1] = shade(O[j + 1], 0.72); O[j + 2] = shade(O[j + 2], 0.78);
    }
  }
  const m = (x: number, y: number): number => (x < 0 || y < 0 || x > 31 || y > 31 ? 0 : mask[y * 32 + x]);
  for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) {
    if (m(x, y) === 2 && (!m(x + 1, y) || !m(x, y - 1) || !m(x + 1, y - 1) || !m(x, y + 1))) {
      const j = at(x, y); O[j] = 0x1b; O[j + 1] = 0x1b; O[j + 2] = 0x2f; O[j + 3] = 255;
    }
  }
  ctx.putImageData(out, 0, 0);
  snapCanvas(ctx, 32, 32);
}

/**
 * Draws the inside of your apartment, 64x40: the room itself depends on how fancy the
 * place is, and every knickknack you own shows up in it.
 */
export function drawRoom(ctx: CanvasRenderingContext2D, fancy: boolean, items: string[]): void {
  const px: Px = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(x, y, w, h); };
  const has = (id: string): boolean => items.includes(id);
  ctx.clearRect(0, 0, 64, 40);
  px(0, 0, 64, 28, fancy ? '#efe6d2' : '#cbbf8f');
  px(0, 28, 64, 12, fancy ? '#6d4c41' : '#8d6e63');
  for (let x = 0; x < 64; x += 8) px(x, 28, 1, 12, fancy ? '#5d4037' : '#795548');
  px(0, 27, 64, 1, INK);
  if (!fancy) { px(44, 4, 5, 3, '#b0a170'); px(46, 7, 2, 4, '#b0a170'); } // a water stain
  if (fancy) {
    box(px, 4, 3, 26, 20, '#ffd59e');
    for (const [x, hh] of [[6, 10], [10, 14], [15, 8], [19, 16], [24, 11]] as const) px(x, 22 - hh, 4, hh, '#5c6bc0');
    px(16, 3, 1, 20, INK);
  } else {
    box(px, 6, 5, 12, 10, '#9fd3e8');
    for (let y = 6; y < 13; y += 2) px(7, y, 10, 1, '#efefef');
    px(12, 9, 5, 1, '#9fd3e8'); // a bent slat
  }
  if (has('rug')) { px(14, 31, 32, 6, INK); px(15, 32, 30, 4, '#c0392b'); px(17, 33, 26, 2, '#f1c40f'); }
  if (fancy) {
    box(px, 20, 18, 28, 12, '#26a69a'); px(21, 19, 26, 4, '#4db6ac'); px(20, 29, 2, 2, INK); px(46, 29, 2, 2, INK);
  } else {
    box(px, 20, 19, 26, 11, '#8d6e63'); px(21, 20, 24, 3, '#a1887f'); px(30, 24, 5, 3, '#6d4c41'); // a patch
  }
  if (has('neon')) { px(36, 4, 22, 7, INK); px(37, 5, 20, 5, '#2a1b3d'); px(38, 6, 6, 1, '#ff4fd8'); px(45, 6, 4, 1, '#ff4fd8'); px(50, 6, 6, 1, '#ff4fd8'); px(39, 8, 16, 1, '#5ff4ff'); }
  if (has('cat_clock')) { px(31, 6, 5, 7, INK); px(32, 7, 3, 4, '#fafafa'); px(31, 5, 1, 1, INK); px(35, 5, 1, 1, INK); px(32, 8, 1, 1, INK); px(34, 8, 1, 1, INK); }
  if (has('ring_light')) { px(23, 7, 7, 7, INK); px(24, 8, 5, 5, '#fffde7'); px(25, 9, 3, 3, INK); px(26, 14, 1, 5, INK); }
  if (has('fridge')) { box(px, 57, 8, 7, 22, '#eceff1'); px(58, 16, 5, 1, INK); px(62, 11, 1, 3, '#90a4ae'); px(59, 12, 2, 1, '#4fc3f7'); }
  if (has('air_fryer')) { box(px, 57, 3, 6, 5, '#263238'); px(58, 4, 4, 1, '#ff7043'); }
  if (has('standing_desk') || has('gaming_pc')) { px(0, 21, 11, 2, INK); px(1, 22, 9, 1, '#a1887f'); px(2, 23, 1, 7, INK); px(8, 23, 1, 7, INK); }
  if (has('gaming_pc')) { box(px, 1, 13, 8, 7, '#1a237e'); px(2, 14, 6, 1, '#00e5ff'); px(2, 16, 4, 1, '#ff4081'); px(4, 20, 2, 1, INK); px(10, 15, 1, 6, INK); }
  if (has('speaker')) { box(px, 47, 14, 3, 5, '#37474f'); px(48, 14, 1, 1, '#00e5ff'); }
  if (has('headphones')) { px(34, 17, 5, 1, INK); px(33, 18, 2, 3, '#e53935'); px(38, 18, 2, 3, '#e53935'); }
  if (has('vacuum')) { px(38, 35, 7, 3, INK); px(39, 35, 5, 2, '#90a4ae'); px(41, 35, 1, 1, '#76ff03'); }
  if (has('watch')) { px(15, 24, 3, 2, INK); px(16, 24, 1, 1, '#76ff03'); }
  if (has('fold_phone')) { px(42, 26, 3, 2, INK); px(43, 26, 1, 1, '#00e5ff'); }
  if (has('lava')) { px(10, 18, 4, 8, INK); px(11, 19, 2, 6, '#ff7043'); px(11, 21, 1, 2, '#ffd54f'); px(10, 26, 4, 3, '#78909c'); }
  if (has('plant')) { px(50, 25, 6, 6, '#a1522d'); px(49, 24, 8, 1, INK); for (const [x, y] of [[49, 18], [52, 15], [55, 18], [51, 20], [54, 21]] as const) px(x, y, 3, 4, '#43a047'); }
  if (has('beanbag')) { px(2, 30, 12, 8, INK); px(3, 31, 10, 6, '#7e57c2'); px(4, 31, 6, 2, '#9575cd'); }
}

/** Draws a 24x28 person holding a sign over their head; in the box outfit when `boxed`. */
export function drawSignHolder(ctx: CanvasRenderingContext2D, boxed: boolean): void {
  const px: Px = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(x, y, w, h); };
  ctx.clearRect(0, 0, 24, 28);
  const skin = '#e0a878';
  px(3, 0, 2, 7, skin); px(19, 0, 2, 7, skin);            // arms up, holding the sign above
  px(8, 3, 8, 8, INK); px(9, 4, 6, 6, skin);               // head
  px(9, 4, 6, 2, '#4e342e');                               // hair
  px(10, 7, 1, 1, INK); px(13, 7, 1, 1, INK); px(11, 9, 2, 1, '#8d4a3a');
  px(4, 7, 4, 2, skin); px(16, 7, 4, 2, skin);
  if (boxed) {
    px(5, 11, 14, 12, INK); px(6, 12, 12, 10, '#c49a6c'); px(6, 15, 12, 1, '#a1784e'); px(11, 12, 2, 3, '#e8d1a7');
    px(8, 23, 2, 2, skin); px(14, 23, 2, 2, skin);
    px(6, 25, 5, 3, '#43d17a'); px(13, 25, 5, 3, '#43d17a'); px(7, 25, 1, 1, '#1b8a4a'); px(15, 25, 1, 1, '#1b8a4a');
  } else {
    px(6, 11, 12, 9, INK); px(7, 12, 10, 7, '#7e57c2'); px(9, 14, 1, 1, '#b39ddb'); px(14, 16, 2, 1, '#b39ddb'); // a tired hoodie
    px(7, 20, 4, 6, '#37474f'); px(13, 20, 4, 6, '#37474f'); px(12, 22, 1, 2, skin); // a hole in the knee
    px(6, 26, 5, 2, INK); px(13, 26, 5, 2, INK);
  }
}

/** Draws a 20x10 ambulance, facing right. */
export function drawAmbulance(ctx: CanvasRenderingContext2D): void {
  const rows = [
    '....................',
    '.kkkkkkkkkkkk.......',
    '.kwwwwwwwwwwkkkkk...',
    '.kwwwrwwwwwwkllwkk..',
    '.kwwrrrwwwwwkllwwwk.',
    '.kwwwrwwwwwwkwwwwwk.',
    '.krrrrrrrrrrrrrrrrk.',
    '.kkkkkkkkkkkkkkkkkk.',
    '...kddk......kddk...',
    '....kk........kk....',
  ];
  const pal: Record<string, string> = { k: INK, w: '#fafafa', r: '#e53935', l: '#9fd3e8', d: '#5a6988' };
  ctx.clearRect(0, 0, 20, 10);
  rows.forEach((row, y) => [...row].forEach((c, x) => { if (pal[c]) { ctx.fillStyle = pal[c]; ctx.fillRect(x, y, 1, 1); } }));
}

/** Draws a 16x24 person. `rival` dresses them as the finance-bro rival; `cheer` raises their arms. */
export function drawPerson(ctx: CanvasRenderingContext2D, rival: boolean, cheer: boolean): void {
  const px: Px = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(x, y, w, h); };
  ctx.clearRect(0, 0, 16, 24);
  const skin = rival ? '#f1c27d' : '#e0a878';
  const hair = rival ? '#f2d16b' : '#4e342e';
  const top = rival ? '#1e3a8a' : '#7e57c2';
  const legs = rival ? '#c8b28a' : '#37474f';
  px(4, 1, 8, 8, INK); px(5, 2, 6, 6, skin); px(5, 2, 6, 2, hair);
  if (rival) px(10, 2, 2, 1, hair); // the swoop
  if (cheer) { px(6, 4, 1, 1, INK); px(9, 4, 1, 1, INK); px(6, 6, 4, 1, '#8d4a3a'); }
  else { px(6, 5, 1, 1, INK); px(9, 5, 1, 1, INK); px(7, 7, 2, 1, '#8d4a3a'); px(5, 4, 2, 1, INK); px(9, 4, 2, 1, INK); } // a scowl
  px(3, 9, 10, 8, INK); px(4, 10, 8, 6, top);
  if (rival) { px(4, 10, 2, 6, '#e3f2fd'); px(10, 10, 2, 6, '#e3f2fd'); } // a vest over a dress shirt
  if (cheer) { px(1, 2, 2, 8, skin); px(13, 2, 2, 8, skin); }
  else { px(1, 10, 2, 6, skin); px(13, 10, 2, 6, skin); }
  px(4, 17, 3, 6, legs); px(9, 17, 3, 6, legs);
  px(3, 23, 4, 1, INK); px(9, 23, 4, 1, INK);
}

// ---- The walking character -------------------------------------------------------------
// Our own character: a tired purple hoodie, dark jeans and white sneakers. Poses follow a
// classic adventure-game set: walk cycles facing side, front and back, idle, wave, crouch.

/** The poses the walker can strike. */
export type Pose = 'side' | 'front' | 'back' | 'idle' | 'wave' | 'crouch';
/** Frames in each pose's loop. */
export const POSE_FRAMES: Record<Pose, number> = { side: 4, front: 4, back: 4, idle: 1, wave: 2, crouch: 1 };

/** Colors for one walker; the player and the rival can differ. */
export interface WalkerLook { skin: string; hair: string; top: string; topDark: string; legs: string; legsDark: string; shoe: string }
export const PLAYER_LOOK: WalkerLook = { skin: '#e0a878', hair: '#4e342e', top: '#7e57c2', topDark: '#5e35b1', legs: '#3f5a7a', legsDark: '#2c3f57', shoe: '#f5f5f5' };
/** Ryder Di: a navy fleece vest, khakis and very white sneakers. */
export const RIVAL_LOOK: WalkerLook = { skin: '#f1c27d', hair: '#f2d16b', top: '#1e3a8a', topDark: '#172c66', legs: '#c8b28a', legsDark: '#a8936c', shoe: '#ffffff' };

/** Draws one 16x24 frame of the walker in `pose`, facing right for 'side', with an ink outline. */
export function drawWalker(ctx: CanvasRenderingContext2D, pose: Pose, frame: number, look: WalkerLook = PLAYER_LOOK): void {
  const px: Px = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(x, y, w, h); };
  const line = (x0: number, y0: number, x1: number, y1: number, w: number, c: string): void => {
    const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
    for (let i = 0; i <= n; i++) px(Math.round(x0 + ((x1 - x0) * i) / n), Math.round(y0 + ((y1 - y0) * i) / n), w, 1, c);
  };
  ctx.clearRect(0, 0, 16, 24);
  const f = frame % POSE_FRAMES[pose];
  const L = look, mouth = '#8d4a3a';
  if (pose === 'side') {
    const b = f % 2 ? -1 : 0;
    const near = [[10, 21], [6, 20], [4, 21], [7, 21]][f], far = [[4, 21], [7, 21], [10, 21], [6, 20]][f];
    const nearHand = [[5, 13], [7, 14], [10, 13], [7, 14]][f], farHand = [[10, 13], [7, 14], [5, 13], [7, 14]][f];
    line(7, 15 + b, far[0], far[1], 2, L.legsDark); px(far[0], far[1] + 1, 3, 1, '#c9c9c9');
    line(7, 9 + b, farHand[0], farHand[1] + b, 2, L.topDark); px(farHand[0], farHand[1] + b + 1, 2, 1, L.skin);
    px(5, 8 + b, 6, 8, L.top); px(4, 8 + b, 2, 3, L.topDark); px(5, 14 + b, 6, 1, L.topDark);
    line(7, 15 + b, near[0], near[1], 2, L.legs); px(near[0], near[1] + 1, 3, 1, L.shoe);
    line(7, 9 + b, nearHand[0], nearHand[1] + b, 2, L.top); px(nearHand[0], nearHand[1] + b + 1, 2, 1, L.skin);
    px(5, 1 + b, 6, 7, L.skin); px(5, 1 + b, 6, 2, L.hair); px(5, 1 + b, 3, 5, L.hair); px(11, 4 + b, 1, 1, L.skin);
    px(9, 4 + b, 1, 1, INK); px(9, 6 + b, 2, 1, mouth);
  } else if (pose === 'crouch') {
    px(4, 6, 8, 7, L.skin); px(4, 6, 8, 2, L.hair); px(4, 8, 1, 2, L.hair); px(11, 8, 1, 2, L.hair);
    px(6, 9, 1, 1, INK); px(9, 9, 1, 1, INK); px(7, 11, 2, 1, mouth);
    px(4, 13, 8, 6, L.top); px(6, 16, 4, 1, L.topDark);
    line(5, 19, 2, 21, 2, L.legs); line(10, 19, 12, 21, 2, L.legs);
    px(1, 22, 3, 1, L.shoe); px(12, 22, 3, 1, L.shoe);
    px(2, 14, 2, 6, L.top); px(12, 14, 2, 6, L.top); px(2, 20, 2, 1, L.skin); px(12, 20, 2, 1, L.skin);
  } else {
    const walking = pose === 'front' || pose === 'back';
    const b = walking && f % 2 ? -1 : 0;
    const lf = walking && f === 2 ? 20 : 21, rf = walking && f === 0 ? 20 : 21;
    const la = walking ? [15, 14, 13, 14][f] : 14, ra = walking ? [13, 14, 15, 14][f] : 14;
    px(5, 15 + b, 2, lf - 15 - b, L.legs); px(9, 15 + b, 2, rf - 15 - b, L.legs); px(7, 15 + b, 2, 1, L.legsDark);
    px(4, lf + 1, 3, 1, L.shoe); px(9, rf + 1, 3, 1, L.shoe);
    px(4, 8 + b, 8, 7, L.top);
    px(2, 9 + b, 2, la - 9, L.top); px(2, la + b, 2, 1, L.skin);
    if (pose === 'wave') {
      const hx = f ? 14 : 13;
      line(12, 9, hx, 3, 2, L.top); px(hx, 1, 2, 2, L.skin);
    } else { px(12, 9 + b, 2, ra - 9, L.top); px(12, ra + b, 2, 1, L.skin); }
    if (pose === 'back') {
      px(4, 1 + b, 8, 7, L.hair); px(5, 7 + b, 6, 1, L.skin); px(5, 8 + b, 6, 3, L.topDark);
    } else {
      px(6, 12 + b, 4, 2, L.topDark); px(7, 8 + b, 2, 2, L.topDark);
      px(4, 1 + b, 8, 7, L.skin); px(4, 1 + b, 8, 2, L.hair); px(4, 3 + b, 1, 2, L.hair); px(11, 3 + b, 1, 2, L.hair);
      px(6, 4 + b, 1, 1, INK); px(9, 4 + b, 1, 1, INK);
      if (pose === 'wave') px(6, 6, 4, 1, mouth); else px(7, 6 + b, 2, 1, mouth);
    }
  }
  outline(ctx, 16, 24);
}

/** Adds a one-pixel ink outline around everything drawn on the canvas. */
function outline(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  const img = ctx.getImageData(0, 0, w, h), d = img.data;
  const on = (x: number, y: number): boolean => x >= 0 && y >= 0 && x < w && y < h && d[(y * w + x) * 4 + 3] > 0 && !(d[(y * w + x) * 4] === 0x1b && d[(y * w + x) * 4 + 2] === 0x2f && d[(y * w + x) * 4 + 3] === 254);
  const add: number[] = [];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (d[(y * w + x) * 4 + 3] === 0 && (on(x - 1, y) || on(x + 1, y) || on(x, y - 1) || on(x, y + 1))) add.push(x, y);
  }
  ctx.fillStyle = INK;
  for (let i = 0; i < add.length; i += 2) ctx.fillRect(add[i], add[i + 1], 1, 1);
}

// ---- Shop icons ---------------------------------------------------------------------------
// Little 12x12 pixel pictures for everything you can buy. Original art.

const ICON_PAL: Record<string, string> = {
  k: INK, w: '#fafafa', r: '#e53935', o: '#fb8c00', y: '#fdd835', g: '#43a047', G: '#1b5e20', b: '#42a5f5', B: '#1e3a8a',
  p: '#7e57c2', P: '#f06292', n: '#8d6e63', N: '#5d4037', t: '#d7c4a3', e: '#9e9e9e', E: '#424242', c: '#4dd0e1',
};

const SHOP_ICONS: Record<string, string[]> = {
  bag: ['...yy..G....', '...yy.GgG...', '...yy..G....', '.kkkkkkkkkk.', '.kttttttttk.', '.kttttttttk.', '.ktteeeettk.', '.ktteeeettk.', '.kttttttttk.', '.kttttttttk.', '.kkkkkkkkkk.'],
  paper: ['.kkkkkkkkkk.', '.kwwwwwwwwk.', '.kwkkkkkkwk.', '.kwwwwwwwwk.', '.kweewkkkwk.', '.kweewwwwwk.', '.kweewkkkwk.', '.kwwwwwwwwk.', '.kwkkkwkkwk.', '.kwwwwwwwwk.', '.kkkkkkkkkk.'],
  ticket: ['kkkkkkkkkkkk', 'kyyyyyyyyyyk', 'kyeeeeyrryyk', 'kyeeeeyrryyk', 'kyyyyyyyyyyk', 'kyeeeeyyyyyk', 'kyyyyyyyyyyk', 'kkkkkkkkkkkk'],
  bucket: ['..y.y.y.y..', '.yoyoyoyoy.', 'kkkkkkkkkkk', '.kwrwrwrwk.', '.kwrwrwrwk.', '.kwrwrwrwk.', '..kwrwrwk..', '..kwrwrwk..', '..kwrwrwk..', '..kkkkkkk..'],
  hoodie: ['...kkkkkk...', '..kppppppk..', '.kppkkkkppk.', 'kpppk..kpppk', 'kppppkkppppk', 'kppppppppppk', 'kpkppppppkpk', 'kpkppppppkpk', 'kpkppPPppkpk', 'kpkppppppkpk', '.kkppppppkk.', '...kkkkkk...'],
  vest: ['...kk..kk...', '..kwwkkwwk..', '.kBBwwwwBBk.', 'kBBBkwwkBBBk', 'kBBBkwwkBBBk', 'kBBBkwwkBBBk', 'kBBBkwwkBBBk', 'kBBBkwwkBBBk', 'kBBBkwwkBBBk', 'kkkkkkkkkkkk'],
  sweater: ['...kkkkkk...', '..kttkkttk..', '.kttttttttk.', 'kttttttttttk', 'kttttttttttk', 'ktkttttttktk', 'ktkttttttktk', 'ktkttttttktk', 'ktkttttttktk', '.kkttttttkk.', '...kkkkkk...'],
  sneaker: ['............', '......kkk...', '.....kwwwk..', '....kwPPwwk.', '..kkwwwwwwk.', '.kwwwwPwwwwk', 'kwwwwwwwwwwk', 'kkkkkkkkkkkk', '.kPPPPPPPPk.', '..kkkkkkkk..'],
  jacket: ['...kkkkkk...', '..knnkknnk..', '.knnnkknnnk.', 'knnnnkknnnnk', 'knnnnkknnnnk', 'knknnkknnknk', 'knknnwknnknk', 'knknnkknnknk', 'knknnwknnknk', '.kknnkknnkk.', '...kkkkkk...'],
  cupcake: ['....r....', '...PPP...', '..PPPPP..', '.PPwPPwP.', '.PPPPPPP.', '.kkkkkkk.', '.kyykyyk.', '..kyyyk..', '..kyyyk..', '..kkkkk..'],
  dumbbell: ['kk......kk', 'kEk....kEk', 'kEkkkkkkEk', 'kEkeeeekEk', 'kEkkkkkkEk', 'kEk....kEk', 'kk......kk'],
  smoothie: ['....k...', '...k....', 'kkkkkkk.', 'kPPPPPk.', 'kPwPPPk.', '.kPPPk..', '.kPPPk..', '.kPPPk..', '.kPPPk..', '.kkkkk..'],
  plant: ['..G.g...', '.GgGgG..', 'gGgGgGg.', '.gGgGg..', '..GgG...', '...g....', '.kkkkk..', '.knnnk..', '.knnnk..', '..knk...'],
  lava: ['..kkk..', '.krrrk.', '.kroyk.', '.kryrk.', 'kroooyk', 'kryyyrk', 'krooork', '.kkkkk.', 'kEEEEEk', 'kkkkkkk'],
  neon: ['kkkkkkkkkkkk', 'kPPkkPkkPPPk', 'kPkkkPkkPkkk', 'kPkkkPkkPPkk', 'kPkkkPkkPkkk', 'kPPkkPkkPkkk', 'kkkkkkkkkkkk'],
  beanbag: ['...kkkkk...', '..kpppppk..', '.kpppPpppk.', 'kppppppppk.', 'kpppppppppk', 'kpppppppppk', '.kkkkkkkkk.'],
  cat_clock: ['k.......k', 'kk.....kk', 'kkkkkkkkk', 'kkwkkkwkk', 'kkykkkykk', 'kkkkkkkkk', '.kkwwwkk.', '.kwkwkwk.', '.kwwkwwk.', '.kkwwwkk.', '..kkkkk..', '....k....', '...k.....'],
  rug: ['w.w.w.w.w.w', 'rrrrrrrrrrr', 'ryyyyyyyyyr', 'ryrrrrrrryr', 'ryryyyyyryr', 'ryrrrrrrryr', 'ryyyyyyyyyr', 'rrrrrrrrrrr', 'w.w.w.w.w.w'],
  vacuum: ['..kkkkkk..', '.keeeeeek.', 'keeEEEEeek', 'keEcEEcEek', 'keeEEEEeek', '.keeeeeek.', '..kkkkkk..'],
  speaker: ['..kkkk..', '.kEEEEk.', 'kEccccEk', 'kEEEEEEk', 'kEkEEkEk', 'kEEEEEEk', 'kEkEEkEk', 'kEEEEEEk', '.kkkkkk.'],
  air_fryer: ['.kkkkkkk.', 'kEEEEEEEk', 'kEccEEEEk', 'kEEEEEEEk', 'kkkkkkkkk', 'kEeeeeeEk', 'kEekkkeEk', 'kEeeeeeEk', 'kkkkkkkkk'],
  watch: ['..kkk..', '..kEk..', '.kkkkk.', 'kgggggk', 'kgkgkgk', 'kgggggk', '.kkkkk.', '..kEk..', '..kkk..'],
  headphones: ['..kkkkk..', '.k.....k.', 'k.......k', 'k.......k', 'kk.....kk', 'kEk...kEk', 'kEk...kEk', 'kk.....kk'],
  standing_desk: ['kkkkkkkkkkk', 'knnnnnnnnnk', 'kkkkkkkkkkk', '...kEk.....', '...kEk.....', '...kEk.....', '...kEk.....', '.kkkkkkk...'],
  fridge: ['kkkkkkk', 'kwwwwwk', 'kwwwwkk', 'kwwwwwk', 'kkkkkkk', 'kwcwwwk', 'kwcwwwk', 'kwwwwwk', 'kwwwwwk', 'kkkkkkk'],
  gaming_pc: ['kkkkkkk', 'kEPEcEk', 'kEEEEEk', 'kEcEgEk', 'kEEEEEk', 'kEyEPEk', 'kEEEEEk', 'kkkkkkk'],
  ring_light: ['..kkkkk..', '.kwwwwwk.', 'kwk...kwk', 'kwk...kwk', 'kwk...kwk', '.kwwwwwk.', '..kkkkk..', '....k....', '....k....', '..kkkkk..'],
  burger: ['...kkkkkk...', '.kkttttttkk.', 'kttwttttwttk', 'kttttttttttk', 'kkkkkkkkkkkk', 'kgGgGgGgGgGk', 'kNNNNNNNNNNk', 'kyyyyyyyyyyk', 'kkkkkkkkkkkk', '.kttttttttk.', '..kkkkkkkk..'],
  fries: ['.y.y.y.y.', '.yky.yky.', 'kykykykyk', 'kyyyyyyyk', 'krrrrrrrk', 'krrwwwrrk', 'krwrrrwrk', 'krrwwwrrk', '.krrrrrk.', '.kkkkkkk.'],
  shake: ['.....k..', '....k...', '..kkkkk.', '.kwwwwwk', '.kPPPPPk', '..kPwPk.', '..kPPPk.', '..kPPPk.', '..kPPPk.', '..kkkkk.'],
  soda: ['....kk..', '...k....', '.kkkkkk.', '.kbbbbk.', '.kwwwwk.', '.kbrrbk.', '.kbbbbk.', '.kbbbbk.', '.kbbbbk.', '.kkkkkk.'],
  salad: ['..g.G.g...', '.gGgGgGg..', 'gGgrgGgyg.', 'kkkkkkkkkk', 'kwwwwwwwwk', '.kwwwwwwk.', '..kkkkkk..'],
  fold_phone: ['kkkkkkkkk', 'kccckccck', 'kccceccck', 'kccceccck', 'kccceccck', 'kkkkkkkkk'],
};

/** True when there is a picture for this icon id. */
export function hasIcon(id: string): boolean { return id in SHOP_ICONS; }

/** Draws a shop icon centered on a 12x12 canvas. */
export function drawIcon(ctx: CanvasRenderingContext2D, id: string): void {
  ctx.clearRect(0, 0, 12, 12);
  const rows = SHOP_ICONS[id] ?? SHOP_ICONS.bag;
  const w = Math.max(...rows.map(r => r.length)), h = rows.length;
  const ox = Math.floor((12 - w) / 2), oy = Math.floor((12 - h) / 2);
  rows.forEach((row, y) => [...row].forEach((ch, x) => {
    const c = ICON_PAL[ch];
    if (c) { ctx.fillStyle = c; ctx.fillRect(ox + x, oy + y, 1, 1); }
  }));
}

/**
 * The town's street plan, in cell units on the 5x5 board: a ring road whose
 * centerline is a rounded square inset D from the edge, with corner radius R and
 * half-width HW. Lots, sidewalks and the middle panel all follow this one shape.
 */
export const TOWN = { D: 1.2, R: 0.8, HW: 0.18, CURB: 0.04, WALK: 0.13 };

/** Signed distance (cells) from the road's centerline: positive is the town side. */
export function townDist(x: number, y: number): number {
  const b = 2.5 - TOWN.D - TOWN.R;
  const qx = Math.abs(x - 2.5) - b, qy = Math.abs(y - 2.5) - b;
  return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - TOWN.R;
}

/** A point on the road's centerline toward board point (x, y). */
export function roadPoint(x: number, y: number): [number, number] {
  const b = 2.5 - TOWN.D - TOWN.R;
  const dx = x - 2.5, dy = y - 2.5;
  const cx = Math.max(-b, Math.min(b, dx)), cy = Math.max(-b, Math.min(b, dy));
  let vx = dx - cx, vy = dy - cy;
  if (Math.abs(dx) <= b && Math.abs(dy) <= b) { vx = 0; vy = dy < 0 ? -1 : 1; }
  const len = Math.hypot(vx, vy) || 1;
  return [2.5 + cx + (vx / len) * TOWN.R, 2.5 + cy + (vy / len) * TOWN.R];
}

/** A closed Catmull-Rom curve through `pts` (cells), sampled `per` times per span. */
export function roadCurve(pts: [number, number][], per = 16): [number, number][] {
  const n = pts.length, at = (k: number): [number, number] => pts[(k + n) % n], out: [number, number][] = [];
  for (let k = 0; k < n; k++) {
    const [p0, p1, p2, p3] = [at(k - 1), at(k), at(k + 1), at(k + 2)];
    for (let j = 0; j < per; j++) {
      const t = j / per, t2 = t * t, t3 = t2 * t;
      const f = (a: number, b: number, c: number, d: number): number => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (3 * b - a - 3 * c + d) * t3);
      out.push([f(p0[0], p1[0], p2[0], p3[0]), f(p0[1], p1[1], p2[1], p3[1])]);
    }
  }
  return out;
}

/**
 * Soft ground tints for the lots, one per lot, in the classic genre's patchwork
 * style (Tracy 2026-12-13): close shades of sage green only (her call: green, and not patchy).
 */
export const LOT_TINTS: readonly [string, string][] = [
  ['#839f7f', '#89a484'], ['#89a484', '#8fa989'], ['#7d9a7a', '#839f7f'], ['#8fa989', '#89a484'],
  ['#839f7f', '#7d9a7a'], ['#89a484', '#839f7f'], ['#7d9a7a', '#89a484'], ['#8fa989', '#839f7f'],
];

/**
 * Draws the whole town floor, 32 px per cell: each lot is its own soft color
 * patch, a pale winding path runs through `pts` (one point per lot, in cells)
 * like a footpath rather than a street, trees fill the gaps, and the middle
 * panel sits on the ground inside the loop.
 */
export function drawTown(ctx: CanvasRenderingContext2D, pts: [number, number][], cols = 5, rows = 5): void {
  const S = 32, W = cols * S, H = rows * S, img = ctx.createImageData(W, H);
  const hex = (h: string): number[] => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const PATH = hex('#e7e1f6'), PATH2 = hex('#d9d2ea'), EDGE = hex('#9790a4');
  const tints = LOT_TINTS.map(([a, b]) => [hex(a), hex(b)]);
  const HW = 0.15;
  const line = roadCurve(pts), m = line.length;
  const open = new Uint8Array(W * H);
  for (let py = 0; py < H; py++) for (let px = 0; px < W; px++) {
    const x = (px + 0.5) / S, y = (py + 0.5) / S;
    let best = 1e9, inside = false;
    for (let k = 0; k < m; k++) {
      const [ax, ay] = line[k], [bx, by] = line[(k + 1) % m];
      const vx = bx - ax, vy = by - ay, l2 = vx * vx + vy * vy || 1e-9;
      const t = Math.max(0, Math.min(1, ((x - ax) * vx + (y - ay) * vy) / l2));
      const d = Math.hypot(x - ax - t * vx, y - ay - t * vy);
      if (d < best) best = d;
      if ((ay > y) !== (by > y) && x < ax + ((y - ay) * vx) / (vy || 1e-9)) inside = !inside;
    }
    // Each lot's patch, with a gentle wobble on its edges so the quilt looks hand-drawn.
    const wob = 0.06 * Math.sin(py * 0.45) + 0.05 * Math.cos(px * 0.37);
    const lx = Math.min(cols - 1, Math.max(0, Math.floor(x + wob))), ly = Math.min(rows - 1, Math.max(0, Math.floor(y - wob)));
    const [t1, t2] = tints[(lx * 3 + ly * 5) % tints.length];
    let c: number[];
    if (best < HW) c = best < HW - 0.03 ? ((px * 3 + py * 5) % 11 === 0 ? PATH2 : PATH) : EDGE;
    else c = (px + py) % 2 === 0 && (px * 5 + py * 11) % 7 < 2 ? t2 : t1;
    const o = (py * W + px) * 4;
    img.data[o] = c[0]; img.data[o + 1] = c[1]; img.data[o + 2] = c[2]; img.data[o + 3] = 255;
    open[py * W + px] = c === t1 || c === t2 ? 1 : 0;
  }
  ctx.putImageData(img, 0, 0);
  snapCanvas(ctx, W, H);
  // Round trees with dark outlines in the open ground between buildings and path.
  const px = (x: number, y: number, w: number, h: number, c: string): void => { ctx.fillStyle = c; ctx.fillRect(x, y, w, h); };
  const clear = (x: number, y: number, w: number, h: number): boolean => {
    for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) if (i < 0 || j < 0 || i >= W || j >= H || !open[j * W + i]) return false;
    return true;
  };
  for (let y = 1; y < H - 9; y += 6) for (let x = 1 + ((y / 6) % 2) * 3; x < W - 8; x += 6) {
    if (((x * 13 + y * 7) % 5) > 2 || !clear(x, y, 8, 10)) continue;
    px(x + 1, y + 8, 7, 2, 'rgba(15,10,24,0.3)');
    px(x + 3, y + 6, 2, 3, '#3e224c');
    px(x, y + 1, 8, 5, '#0f0a18'); px(x + 1, y, 6, 7, '#0f0a18');
    px(x + 1, y + 1, 6, 5, '#4f6b58'); px(x + 2, y + 1, 3, 2, '#7d9a7a'); px(x + 2, y + 1, 1, 1, '#e7e1f6');
  }
}

/** A little park for an empty lot, 32x32 on a transparent ground: two round trees, a bench and a lamp. */
export function drawPark(ctx: CanvasRenderingContext2D, seed = 0): void {
  const px = (x: number, y: number, w: number, h: number, c: string): void => { ctx.fillStyle = c; ctx.fillRect(x, y, w, h); };
  ctx.clearRect(0, 0, 32, 32);
  const tree = (x: number, y: number): void => {
    px(x + 1, y + 9, 7, 2, 'rgba(0,0,0,0.25)'); px(x + 3, y + 6, 2, 4, '#6b4226');
    px(x, y + 1, 8, 5, '#1b1b2f'); px(x + 1, y, 6, 7, '#1b1b2f');
    px(x + 1, y + 1, 6, 5, '#2f6b2a'); px(x + 2, y + 1, 3, 2, '#4f9a3a'); px(x + 2, y + 1, 1, 1, '#8fd16a');
  };
  tree(seed % 2 ? 4 : 6, 5); tree(seed % 2 ? 19 : 17, 8);
  px(10, 20, 11, 2, '#1b1b2f'); px(11, 20, 9, 1, '#c8843c'); px(11, 22, 1, 2, '#1b1b2f'); px(19, 22, 1, 2, '#1b1b2f');
  px(10, 18, 11, 1, '#8a5a2b');
  px(26, 15, 1, 9, '#1b1b2f'); px(25, 14, 3, 1, '#1b1b2f'); px(26, 13, 1, 1, '#fee761');
  px(5, 22, 3, 2, '#e85a9a'); px(7, 21, 1, 1, '#ffd166');
}
