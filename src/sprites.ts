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
