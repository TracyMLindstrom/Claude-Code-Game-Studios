// Pixel-art sprites drawn in code: buildings, the electric car and the clock.
// Placeholder art for the prototype (production/prototype-scope.md); final
// sprites replace these after the art bible. All shapes here are original.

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
export function drawCar(ctx: CanvasRenderingContext2D): void {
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
  const pal: Record<string, string> = { k: '#1b1b2f', b: '#2ce8f5', l: '#c0f5ff', y: '#fee761', w: '#ffffff', d: '#5a6988' };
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
export function drawTile(ctx: CanvasRenderingContext2D, kind: string, main: string, accent: string, slot: number, dim = false): void {
  const px: Px = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(x, y, w, h); };
  ctx.clearRect(0, 0, 32, 32);
  const ground = dim ? '#8d8f84' : GROUNDS[slot % GROUNDS.length];
  px(0, 0, 32, 32, ground);
  // A little texture so the ground reads as grass or dirt.
  for (let i = 0; i < 18; i++) px((i * 13 + slot * 7) % 31, (i * 7 + slot * 5) % 31, 1, 1, dim ? '#7b7d72' : 'rgba(0,0,0,0.12)');
  if (dim) {
    // Empty lot: a fence and a sign post.
    for (let x = 3; x < 29; x += 3) px(x, 18, 1, 6, '#5d4037');
    px(2, 19, 28, 1, '#5d4037'); px(2, 22, 28, 1, '#5d4037');
    box(px, 10, 6, 12, 7, '#d7ccc8'); px(15, 13, 2, 5, '#5d4037');
    px(12, 8, 8, 1, '#8d6e63'); px(12, 10, 6, 1, '#8d6e63');
    tree(px, 1, 1, '#556b2f', '#6b8e23');
    return;
  }
  tree(px, 0, 1); tree(px, 26, 3, '#1b5e20', '#388e3c');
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
    default:
      box(px, 6, 8, 20, 20, main);
  }
}
