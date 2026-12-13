/**
 * The game's palette: 16 dusk colors (Tracy 2026-12-12, from the "duskramps16" swatch
 * she shared). Every solid color the art paints is snapped to the nearest of these,
 * so the whole town, the faces and the UI read as one dusky, VGA-era picture.
 */

/** The 16 colors: two rows of the swatch, dark to light. */
export const PALETTE: readonly string[] = [
  '#0f0a18', '#4e4859', '#9790a4', '#e7e1f6', '#17093b', '#483084', '#985cab', '#de99b6',
  '#3d0c2b', '#872d4f', '#c76a4f', '#efb290', '#3e224c', '#804888', '#d0789f', '#fec1c1',
];

type Lab = [number, number, number];

/**
 * Green ramps added to the palette for grass and trees (Tracy 12-13: "add a suitable
 * green... that purple is too much"). Each is dark, mid, light, picked to sit in the
 * dusk palette's muted, slightly cool light. 'dusk' keeps the all-purple look.
 */
export const GREENS: Record<string, string[]> = {
  sage: ['#2c3b35', '#4f6b58', '#657f66', '#7d9a7a', '#839f7f', '#89a484', '#8fa989', '#97ad8e', '#b0c2a4'],
  teal: ['#1f3a3d', '#3d6b62', '#6f9c88'],
  moss: ['#33361f', '#5b6638', '#8b9658'],
  pine: ['#1c2a33', '#35504f', '#5e7f6e'],
  dusk: ['#17093b', '#3e224c', '#483084', '#804888', '#985cab'],
};

let DUSK = GREENS.sage;

/** sRGB hex to CIE Lab, so "nearest" means nearest to the eye, not to the numbers. */
function lab(hex: string): Lab {
  const lin = (i: number): number => { const v = parseInt(hex.slice(i, i + 2), 16) / 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
  const [r, g, b] = [lin(1), lin(3), lin(5)];
  const f = (t: number): number => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
  const x = f((r * 0.4124 + g * 0.3576 + b * 0.1805) / 0.95047), y = f(r * 0.2126 + g * 0.7152 + b * 0.0722), z = f((r * 0.0193 + g * 0.1192 + b * 0.9505) / 1.08883);
  return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
}

/**
 * Tracy 12-13: "too wild and bright". The art leaves out the three loudest pinks, so
 * walls, sidewalks and signs settle on the muted neighbors; the UI can still use them.
 */
const ART = PALETTE.filter(c => !['#fec1c1', '#de99b6', '#d0789f'].includes(c));
const ART_LAB = ART.map(lab);
const PAL_LAB = PALETTE.map(lab);
let locked = false;
const memo = new Map<string, string>();

/** The palette color nearest to a #rrggbb (or #rgb) color. Anything else comes back unchanged. */
export function nearest(color: string): string {
  let hex = color.trim().toLowerCase();
  if (/^#[0-9a-f]{3}$/.test(hex)) hex = `#${hex[1]}${hex[1]}${hex[2]}${hex[2]}${hex[3]}${hex[3]}`;
  if (!/^#[0-9a-f]{6}$/.test(hex)) return color;
  const hit = memo.get(hex);
  if (hit) return hit;
  // The chosen green ramp is part of the palette: its own colors stay as they are.
  if (DUSK.includes(hex)) return hex;
  const [l, a, b] = lab(hex);
  // Greens (grass, trees, bushes) snap to the chosen green ramp by lightness.
  if (a < -12 && Math.abs(a) > Math.abs(b) * 0.5) {
    const pick = DUSK.reduce((p, c) => (Math.abs(lab(c)[0] - l) < Math.abs(lab(p)[0] - l) ? c : p));
    memo.set(hex, pick);
    return pick;
  }
  let best = 0, bestD = Infinity;
  ART_LAB.forEach(([l2, a2, b2], i) => { const d = (l - l2) ** 2 + (a - a2) ** 2 + (b - b2) ** 2; if (d < bestD) { bestD = d; best = i; } });
  memo.set(hex, ART[best]);
  return ART[best];
}

/**
 * Snaps every solid fill and stroke the game paints to the palette. Translucent
 * colors (shadows, glows) pass through. Call once, before anything is drawn.
 */
export function installPaletteLock(proto: CanvasRenderingContext2D = CanvasRenderingContext2D.prototype, green = 'sage'): void {
  locked = true;
  DUSK = GREENS[green] ?? GREENS.sage;
  for (const key of ['fillStyle', 'strokeStyle'] as const) {
    const d = Object.getOwnPropertyDescriptor(proto, key);
    if (!d?.set || !d.get) continue;
    Object.defineProperty(proto, key, {
      configurable: true, enumerable: d.enumerable,
      get() { return d.get!.call(this); },
      set(v: unknown) { d.set!.call(this, typeof v === 'string' ? nearest(v) : v); },
    });
  }
}


/** True once the palette lock is on. */
export function paletteLocked(): boolean { return locked; }

/** Snaps every opaque pixel already on a canvas to the palette (for art painted pixel by pixel). */
export function snapCanvas(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  if (!locked) return;
  const img = ctx.getImageData(0, 0, w, h), d = img.data;
  const to2 = (n: number): string => n.toString(16).padStart(2, '0');
  for (let i = 0; i < d.length; i += 4) {
    if (d[i + 3] < 200) continue;
    const c = nearest(`#${to2(d[i])}${to2(d[i + 1])}${to2(d[i + 2])}`);
    d[i] = parseInt(c.slice(1, 3), 16); d[i + 1] = parseInt(c.slice(3, 5), 16); d[i + 2] = parseInt(c.slice(5, 7), 16);
  }
  ctx.putImageData(img, 0, 0);
}

/**
 * The palette color nearest to `color` that isn't what any of `avoid` snaps to, so
 * clothes never melt into skin or hair (Tracy 12-13). Unchanged when the lock is off.
 */
export function nearestApart(color: string, avoid: string[]): string {
  if (!locked || !/^#[0-9a-f]{6}$/i.test(color)) return color;
  // Too close to skin or hair to read as clothing: the same color or a near neighbor.
  const avoidLab = avoid.map(c => lab(nearest(c).toLowerCase()));
  const near = (c: string): boolean => { const [l, a, b] = lab(c); return avoidLab.some(([l2, a2, b2]) => (l - l2) ** 2 + (a - a2) ** 2 + (b - b2) ** 2 < 30 ** 2); };
  const taken = new Set(PALETTE.filter(near));
  if (!taken.has(nearest(color))) return color;
  const [l, a, b] = lab(color.toLowerCase());
  let best = color, bestD = Infinity;
  PALETTE.forEach((c, i) => {
    if (taken.has(c)) return;
    const [l2, a2, b2] = PAL_LAB[i];
    const d = (l - l2) ** 2 + (a - a2) ** 2 + (b - b2) ** 2;
    if (d < bestD) { bestD = d; best = c; }
  });
  return best;
}

/** WCAG relative luminance of a #rrggbb color. */
function luminance(hex: string): number {
  const f = (c: number): number => { c /= 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
  const [r, g, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
}

/** WCAG contrast ratio between two #rrggbb colors (1 to 21). */
export function contrast(a: string, b: string): number {
  const [x, y] = [luminance(a), luminance(b)];
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}

/**
 * The first of `choices` that reads on `bg` at `min` contrast (WCAG AA is 4.5 for
 * body text, 3 for large), or else whichever choice has the most contrast.
 */
export function readableOn(bg: string, choices: string[] = ['#efb290', '#e7e1f6', '#0f0a18'], min = 4.5): string {
  const hit = choices.find(c => contrast(c, bg) >= min);
  return hit ?? choices.reduce((p, c) => (contrast(c, bg) > contrast(p, bg) ? c : p));
}
