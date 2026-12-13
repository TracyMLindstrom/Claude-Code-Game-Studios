// The page: screens, board, dashboard, panels and sound. The rules are in
// game/rules.ts; what the checks drive is in hook.ts. Plain DOM and Canvas 2D,
// no library. Implements production/prototype-scope.md.

import './style.css';
import { GREENS, nearest, nearestApart, paletteLocked, readableOn, installPaletteLock } from './palette';
import config from '../data/config.json';
import data from '../data/board_stops.json';
import {
  ACTIVE_STATS, applyPerk, act, actionsAt, weeksToRent, pickTheft, rollHiring, rivalWeek, rivalProgress, hintFor, advanceMarket, currentEvent, portfolioValue, startMarket, rentNow, marketRent, pickSurprise, type MarketEvent, type MarketReport, type Rung, type Perk, blocker, degreeUnlocked, pickWeekend, crisisStats, endWeek, goalProgress, makeRng, netWorth, newState, preview, hourlyWage, payday,
  stopById, travel, travelCost, tuningFrom, verdict, lifeReview, continueLife, pickGlitch, rivalFinished, currentMatch, sparkHearts, type Match, type Action, type Content, GOAL_KEYS, defaultTargets, type GoalKey, type Targets, type StatKey, type State, type WeekReport,
} from './game/rules';
import { audioContext, install, params, seedFrom } from './hook';
// Tracy 12-12: one 16-color dusk palette for all the art. ?palette=classic shows the old colors.
if (params.get('palette') !== 'classic') {
  const ramp = GREENS[params.get('green') ?? ''] ?? GREENS.sage;
  installPaletteLock(undefined, params.get('green') ?? undefined);
  document.documentElement.style.setProperty('--grass', ramp[1]);
  document.documentElement.style.setProperty('--grass-dark', ramp[0]);
}
import { drawStorefront } from './storefront';
import { drawPortrait, type CharacterDef, type Mood } from './portraits';
import { drawAmbulance, drawBuilding, drawCar, drawRivalCar, drawPark, drawPerson, drawClock, drawRoom, drawSignHolder, drawTile, drawTown, drawWalker, drawIcon, RIVAL_LOOK, PLAYER_LOOK, POSE_FRAMES, type WalkerLook, type Pose, type Side } from './sprites';

// ---- Data -------------------------------------------------------------------------------
const tuning = tuningFrom(config);
const content = data as unknown as Content & { board: string[]; headlines: string[] };
const STAT_NAMES: Record<StatKey, string> = {
  career: 'Career', education: 'Education', health: 'Health', happiness: 'Happiness',
  relationships: 'Love', influence: 'Clout',
};
const GOAL_NAMES: Record<GoalKey, { name: string; low: string; high: string }> = {
  wealth: { name: 'Wealth', low: 'Rent money', high: 'Yacht money' },
  happiness: { name: 'Happiness', low: 'Coping', high: 'Glowing' },
  education: { name: 'Education', low: 'Street smart', high: 'Insufferable' },
  career: { name: 'Career', low: 'A job', high: 'Corner office' },
  love: { name: 'Love', low: 'A plant', high: 'Soulmate' },
  clout: { name: 'Clout', low: 'Lurker', high: 'Blue check' },
};

// ---- State ------------------------------------------------------------------------------
let scene = 'setup';
let state: State = newState(tuning);
let rng = makeRng(seedFrom(config.seed));
/** What the market did over the last weekend, for the summary screen. */
let market: MarketReport | undefined;
/** The scores last drawn, so a chip can pulse when its score changes. */
let shownStats: Record<StatKey, number> | null = null;
let panelOpen = false;
let lastResult: { text: string; money: number; effects: Partial<Record<StatKey, number>> } | null = null;
let report: WeekReport | null = null;
let moving = false;
/** The character picked on the setup screen. */
const CHARS = (content.characters ?? []) as unknown as (CharacterDef & { walker: Record<string, string>; perk?: Perk })[];
let charId = CHARS[0]?.id ?? '';
/** Pass-and-play: everyone at the table, and whose turn it is. One player = solo, with Ryder as the rival. */
let players: { charId: string; state: State }[] = [];
let cur = 0;
/** How many people are playing, and who has picked a character so far (setup only). */
let playerCount = 1;
const picks: string[] = [];
const multi = (): boolean => players.length > 1;
const nameOf = (id: string): string => CHARS.find(c => c.id === id)?.name ?? 'Player';
const me = (): (CharacterDef & { walker: Record<string, string>; perk?: Perk }) | undefined => CHARS.find(c => c.id === charId);
/** The walker palette for the picked character. */
const myLook = (): WalkerLook => ({ ...PLAYER_LOOK, ...(me()?.walker ?? {}) });

// ---- DOM helpers ------------------------------------------------------------------------
const app = document.querySelector<HTMLDivElement>('#app')!;
function h<K extends keyof HTMLElementTagNameMap>(tag: K, attrs: Record<string, string> = {}, ...kids: (Node | string)[]): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === 'class') el.className = v; else el.setAttribute(k, v);
  }
  el.append(...kids);
  return el;
}
function sprite(w: number, hgt: number, draw: (c: CanvasRenderingContext2D) => void, cls = ''): HTMLCanvasElement {
  const c = h('canvas', { class: `pixel ${cls}`, width: String(w), height: String(hgt) });
  draw(c.getContext('2d')!);
  return c;
}
const money = (n: number): string => (n < 0 ? `-$${-n}` : `$${n}`);
const signed = (n: number): string => (n > 0 ? `+${n}` : `${n}`);
/** An hourly wage: $7.25/hr, or $9/hr when it's whole dollars. */
const wage = (n: number): string => `$${Number.isInteger(n) ? n : n.toFixed(2)}/hr`;

// ---- Sound: started on the first tap, muted from the button -------------------------------
let audio: { ac: AudioContext; out: GainNode } | null = null, muted = false;
function startAudio(): void {
  try {
    if (!audio) {
      const ac = audioContext();
      const out = ac.createGain(); out.gain.value = config.volume.value * 0.4;
      out.connect(ac.destination); audio = { ac, out };
    }
    if (audio.ac.state === 'suspended') void audio.ac.resume();
  } catch { /* no audio on this device: play silently */ }
}
function tone(freq: number, dur = 0.08, type: OscillatorType = 'square'): void {
  if (!audio || muted) return;
  const t = audio.ac.currentTime, o = audio.ac.createOscillator(), g = audio.ac.createGain();
  o.type = type; o.frequency.value = freq;
  g.gain.setValueAtTime(0.25, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g).connect(audio.out); o.start(t); o.stop(t + dur);
}
addEventListener('pointerup', startAudio);

// ---- Screens ----------------------------------------------------------------------------
const setupEl = h('section', { class: 'screen', id: 'setup' });
const boardEl = h('section', { class: 'screen', id: 'board-screen' });
const endEl = h('section', { class: 'screen', id: 'end' });
const panelVeil = h('div', { class: 'veil panel-veil', id: 'panel' });
const summaryVeil = h('div', { class: 'veil', id: 'summary' });
const statsVeil = h('div', { class: 'veil', id: 'stats' });
app.append(setupEl, boardEl, endEl, panelVeil, summaryVeil, statsVeil);
statsVeil.addEventListener('click', e => { if (e.target === statsVeil) statsVeil.classList.remove('on'); });

function show(name: string): void {
  scene = name;
  for (const [n, el] of [['setup', setupEl], ['board', boardEl], ['end', endEl]] as const) el.classList.toggle('on', n === name || (name === 'summary' && n === 'board'));
  summaryVeil.classList.toggle('on', name === 'summary');
  panelVeil.classList.toggle('on', name === 'board' && panelOpen);
}

/** 1 to 4 players at one screen (pass-and-play). Changing it starts the picks over. */
function playersPick(): HTMLElement {
  return h('div', { class: 'players-pick' }, h('span', {}, 'Players:'), ...[1, 2, 3, 4].map(n => {
    const b = h('button', { class: n === playerCount ? 'on' : '', 'data-players': String(n), 'aria-label': `${n} player${n > 1 ? 's' : ''}` }, String(n));
    b.addEventListener('click', () => { playerCount = n; picks.length = 0; tone(660, 0.05); renderSetup(); });
    return b;
  }));
}

/** Four character cards; tapping one picks it. */
function charPicker(): HTMLElement {
  // Every character's blurb is stacked in the same spot and only the picked one shows,
  // so the box is always as tall as the longest blurb and the screen never shifts.
  const tag = h('div', { class: 'char-tag' }, ...CHARS.map(c => h('div', { class: `char-blurb${c.id === charId ? ' on' : ''}`, 'aria-hidden': c.id === charId ? 'false' : 'true' },
    h('div', {}, c.tagline ?? ''), c.perk ? h('div', { class: 'char-perk' }, c.perk.text) : '')));
  const cards = CHARS.filter(c => !picks.includes(c.id)).map(c => {
    const b = h('button', { class: `char-card${c.id === charId ? ' on' : ''}`, 'data-char': c.id, 'aria-label': c.name },
      sprite(48, 48, ctx => drawPortrait(ctx, c, c.id === charId ? 'happy' : 'idle'), 'char-face'),
      h('span', {}, c.name));
    b.addEventListener('click', () => { charId = c.id; tone(660, 0.05); renderSetup(); });
    return b;
  });
  return h('div', { class: 'char-pick' }, h('div', { class: 'char-grid' }, ...cards), tag);
}

function renderSetup(): void {
  // Two columns so everything fits on one screen with no scrolling (Tracy 12-13):
  // who you are on the left, what you're going for on the right.
  const sliders = GOAL_KEYS.map(k => {
    // All the way left is "Don't care": that goal is left out of winning.
    const shown = (v: number): string => (v === 0 ? "Don't care" : String(v));
    const out = h('b', { class: 'slider-val' }, shown(targets[k]));
    const input = h('input', { type: 'range', min: '0', max: '100', step: '10', value: String(targets[k]), 'data-slider': k, 'aria-label': GOAL_NAMES[k].name });
    input.addEventListener('input', () => { targets[k] = Number(input.value); out.textContent = shown(targets[k]); });
    return h('label', { class: 'slider' }, h('div', { class: 'slider-head' }, h('span', {}, GOAL_NAMES[k].name), out), input,
      h('div', { class: 'slider-ends' }, h('span', {}, GOAL_NAMES[k].low), h('span', {}, GOAL_NAMES[k].high)));
  });
  const last = picks.length >= playerCount - 1;
  const start = h('button', { class: 'big', id: 'start-game' }, last ? 'Start your life' : `${nameOf(charId)} it is. Next player`);
  start.addEventListener('click', () => {
    if (last) { startGame({ ...targets }); return; }
    picks.push(charId);
    charId = CHARS.find(c => !picks.includes(c.id))?.id ?? charId;
    renderSetup();
  });
  // Styled like the Job Center's board: a banner over a paper sheet (Tracy 12-13).
  const board = (title: string, ...kids: (Node | string)[]): HTMLElement =>
    h('div', { class: 'job-board setup-board' }, h('div', { class: 'job-banner' }, title), h('div', { class: 'job-sheet' }, ...kids));
  setupEl.replaceChildren(
    h('div', { class: 'setup-title' }, sprite(16, 10, drawCar, 'setup-car'), h('h1', { class: 'retro' }, 'FAST FORWARD'),
      h('p', {}, 'First to 100% of their goals wins. No deadline, just vibes.')),
    h('div', { class: 'setup-cols' },
      board('WHO ARE YOU?', playersPick(),
        playerCount > 1 ? h('div', { class: 'pick-who' }, `Player ${picks.length + 1} of ${playerCount}, pick who you are`) : '',
        charPicker()),
      board('YOUR GOALS', h('div', { class: 'slider-grid' }, ...sliders))),
    start);
}

/** The sliders' current values on the setup screen. */
const targets: Targets = defaultTargets(tuning);

function startGame(goal: Targets): void {
  rng = makeRng(seedFrom(config.seed));
  const ids = [...picks, charId].slice(0, Math.max(1, playerCount));
  picks.length = 0;
  players = ids.map(id => {
    const s = applyPerk(newState(tuning, { ...goal }), CHARS.find(c => c.id === id)?.perk);
    startMarket(s, content, tuning, rng);
    rollHiring(s, content, rng);
    return { charId: id, state: s };
  });
  cur = 0; state = players[0].state; charId = players[0].charId;
  if (!multi()) state.rival.at = content.rival_haunts?.[0];
  market = undefined; shownStats = null;
  panelOpen = false; lastResult = null; report = null;
  tone(523); tone(784, 0.12);
  buildBoard();
  startBlink();
  show('board');
  placeCar(slotOf(state.at), false);
}

// ---- Board ------------------------------------------------------------------------------
let clockLot: HTMLElement | null = null;
let rivalCarEl: HTMLCanvasElement | null = null, rivalTagEl: HTMLElement | null = null;
let boardGrid: HTMLDivElement, carEl: HTMLCanvasElement, walkerEl: HTMLCanvasElement, walkerX = 18, dashEl: HTMLDivElement, belowEl: HTMLDivElement;
const stopEls: HTMLButtonElement[] = [];

/** The board is a wide rectangle (Tracy 2026-12-12): COLS lots across, ROWS down. */
const COLS = 7, ROWS = 5;

/** Grid row and column (1-based) of perimeter slot i, clockwise from the top-left. */
function cellOf(i: number): [number, number] {
  const side = ROWS - 2;
  if (i < COLS) return [1, i + 1];
  if (i < COLS + side) return [i - COLS + 2, COLS];
  if (i < COLS * 2 + side) return [ROWS, COLS * 2 + side - i];
  return [ROWS - (i - (COLS * 2 + side)) - 1, 1];
}

function buildBoard(): void {
  boardGrid = h('div', { class: 'board', style: `--cols:${COLS};--rows:${ROWS}` });
  boardGrid.append(sprite(COLS * 32, ROWS * 32, ctx => drawTown(ctx, content.board.map((_, i) => roadPt(i)), COLS, ROWS), 'streets'));
  stopEls.length = 0;
  content.board.forEach((slot, i) => {
    const [r, c] = cellOf(i);
    if (slot === 'clock') { // the week clock sits in the bottom-middle lot, like the classic
      clockLot = h('div', { class: 'clock-lot', style: `grid-row:${r};grid-column:${c}` });
      boardGrid.append(clockLot);
      return;
    }
    if (slot.startsWith('park:')) { // a little park between the buildings: nothing to visit
      boardGrid.append(h('div', { class: 'park', style: `grid-row:${r};grid-column:${c}`, 'aria-hidden': 'true' }, sprite(32, 32, ctx => drawPark(ctx, i), 'tile')));
      return;
    }
    const lot = slot.startsWith('lot:');
    const stop = lot ? null : stopById(content, slot);
    const name = lot ? slot.slice(4) : stop!.short;
    const el = h('button', { class: `stop${lot ? ' lot' : ''}`, style: `grid-row:${r};grid-column:${c}`, 'data-stop': slot, 'aria-label': lot ? `${name}, coming soon` : stop!.name },
      lot ? sprite(32, 32, ctx => drawTile(ctx, 'lot', '#555', '#888', i, true, sideOf(r, c)), 'tile')
        : sprite(64, 64, ctx => drawStorefront(ctx, stop!.sprite, stop!.colors[0], stop!.colors[1], stop!.sign ?? stop!.short, r > 1 && r < ROWS), 'tile'),
      // A building's name is painted on its own sign; empty lots keep a label.
      lot ? h('span', {}, name) : '');
    if (!lot) el.addEventListener('click', () => onStop(slot));
    stopEls.push(el);
    boardGrid.append(el);
  });
  dashEl = h('div', { class: 'dash' });
  carEl = sprite(16, 10, drawCar, 'car');
  walkerEl = sprite(16, 24, ctx => drawWalker(ctx, 'idle', 0, myLook()), 'walker');
  walkerEl.style.left = `${walkerX}%`;
  boardGrid.append(dashEl, h('div', { class: 'stage' }, walkerEl), carEl);
  // Everyone starts their turn at home, so the board shows only your own car (Tracy 12-12).
  // Ryder still turns up in the paper; his car no longer parks on the board.
  rivalCarEl = null; rivalTagEl = null;
  belowEl = h('div', { class: 'dash-controls' });
  boardEl.replaceChildren(boardGrid);
  placeCar(slotOf(state.at), false);
  if (state.rival.at) placeRival(slotOf(state.rival.at));
  renderHud();
}

const slotOf = (id: string): number => content.board.indexOf(id);

/** Which side of the board a cell is on; corners count as their row. */
function sideOf(r: number, c: number): Side {
  return r === 1 ? 'top' : r === ROWS ? 'bottom' : c === COLS ? 'right' : 'left';
}

/**
 * The street beside slot i, in cell units. The road hugs the lots: it swings out
 * into each corner to reach the corner lot, and wanders a little in and out along
 * the sides, so the loop reads as an organic street rather than a ruler square.
 */
function roadPt(i: number): [number, number] {
  const [r, c] = cellOf(i);
  const corner = (r === 1 || r === ROWS) && (c === 1 || c === COLS);
  if (corner) return [c === 1 ? 1.08 : COLS - 1.08, r === 1 ? 1.08 : ROWS - 1.08];
  const w = [0, 0.05, -0.02][i % 3]; // + bends toward the middle
  const d = 1.2 + w;
  if (r === 1) return [c - 0.5, d];
  if (r === ROWS) return [c - 0.5, ROWS - d];
  if (c === 1) return [d, r - 0.5];
  return [COLS - d, r - 0.5];
}

/** Where the car sits on the ring road beside slot i, in board pixels. */
function posOf(i: number): [number, number] {
  const cell = boardGrid.clientWidth / COLS;
  const [x, y] = roadPt(i);
  return [x * cell, y * cell];
}

/** Ryder's car beside slot i, nudged off your lane so the two cars never sit on top of each other. */
function placeRival(i: number): void {
  if (!rivalCarEl || !rivalTagEl || i < 0) return;
  const [x, y] = posOf(i), cell = boardGrid.clientWidth / COLS;
  const [cx, cy] = [x + (x < cell * COLS / 2 ? cell * 0.28 : -cell * 0.28), y + (y < cell * ROWS / 2 ? cell * 0.22 : -cell * 0.22)];
  for (const el of [rivalCarEl, rivalTagEl]) { el.style.left = `${cx}px`; el.style.top = `${cy}px`; }
}
/** Ryder drives to his new stop, one space at a time, the short way round. */
function driveRival(from: number, to: number): void {
  const n = content.board.length;
  if (from < 0 || params.get('manual') === '1') { placeRival(to); return; }
  const fwd = (to - from + n) % n, back = (from - to + n) % n, dir = fwd <= back ? 1 : -1, steps = Math.min(fwd, back);
  for (let k = 1; k <= steps; k++) setTimeout(() => placeRival((from + dir * k + n) % n), k * 190);
}

/** Puts the car on the road beside slot i. */
function placeCar(i: number, animate: boolean): void {
  const [x, y] = posOf(i);
  carEl.style.transition = animate ? '' : 'none';
  carEl.style.left = `${x}px`; carEl.style.top = `${y}px`;
  // The board may have just been laid out: keep Ryder's parked car beside his stop too.
  if (!animate && state.rival.at) placeRival(slotOf(state.rival.at));
}

// ---- The walker's poses: a frame timer that redraws the token's canvas ----------------
let pose: Pose = 'idle', poseFrame = 0, poseTimer = 0, poseBack = 0;
let heroEl: HTMLCanvasElement | null = null, mood: Mood = 'idle', moodBack = 0, blinkTimer = 0;
/** Redraws the portrait in the middle of the board. */
function drawHero(m: Mood = mood): void { const c = me(); if (heroEl && c) drawPortrait(heroEl.getContext('2d')!, c, m); }
/** The portrait reacts: happy on arrival, a wince when money goes out; back to idle after `ms`. */
function setMood(m: Mood, ms = 0): void {
  mood = m; drawHero(); clearTimeout(moodBack);
  if (ms && m !== 'idle') moodBack = window.setTimeout(() => { mood = 'idle'; drawHero(); }, Math.max(ms, 900));
}
/** Blinks now and then, so the middle of the board feels alive. */
function startBlink(): void {
  clearInterval(blinkTimer);
  blinkTimer = window.setInterval(() => { if (mood !== 'idle') return; drawHero('blink'); setTimeout(() => drawHero(), 140); }, 3200);
}
/** Strikes a pose and loops its frames; with `ms`, returns to idle afterwards. */
function setPose(p: Pose, flip = false, ms = 0): void {
  if (!walkerEl) return;
  pose = p; poseFrame = 0;
  walkerEl.classList.toggle('flip', flip);
  const draw = (): void => drawWalker(walkerEl.getContext('2d')!, pose, poseFrame, myLook());
  setMood(p === 'wave' ? 'happy' : p === 'crouch' ? 'wince' : 'idle', ms);
  draw();
  clearInterval(poseTimer); clearTimeout(poseBack);
  if (POSE_FRAMES[p] > 1) poseTimer = window.setInterval(() => { poseFrame += 1; draw(); }, p === 'wave' ? 220 : 110);
  if (ms) poseBack = window.setTimeout(() => setPose('idle'), ms);
}

/** Drives slot by slot the short way round, then calls done. */
function driveTo(from: number, to: number, done: () => void, cost = 0): void {
  const n = content.board.length;
  const fwd = (to - from + n) % n, back = (from - to + n) % n;
  const dir = fwd <= back ? 1 : -1, steps = Math.min(fwd, back);
  if (params.get('manual') === '1' || steps === 0) { placeCar(to, false); setPose('idle'); done(); return; }
  moving = true;
  // While the car drives, the character strolls across the middle of the board.
  const goRight = walkerX < 50, hopMs = 210;
  walkerX = goRight ? 82 : 18;
  walkerEl.style.transition = `left ${steps * hopMs}ms linear`;
  walkerEl.style.left = `${walkerX}%`;
  setPose('side', !goRight);
  // The route lights up ahead of the car, and the time it costs pops over the destination.
  const crumbs = Array.from({ length: steps }, (_, i) => {
    const [x, y] = posOf((from + dir * (i + 1) + n) % n);
    const el = h('i', { class: 'crumb', style: `left:${x}px;top:${y}px;animation-delay:${i * 40}ms` });
    boardGrid.append(el);
    return el;
  });
  if (cost) {
    const pop = h('span', { class: 'cost-pop retro' }, `−${cost} turn${cost === 1 ? '' : 's'}`);
    stopEls[to]?.append(pop);
    setTimeout(() => pop.remove(), steps * hopMs + 900);
  }
  let k = 0;
  const hop = (): void => {
    crumbs[k]?.remove();
    const a = posOf((from + dir * k + n) % n);
    k += 1;
    const b = posOf((from + dir * k + n) % n);
    const dx = b[0] - a[0], dy = b[1] - a[1];
    // Point the car the way it drives.
    const rot = Math.abs(dx) >= Math.abs(dy) ? 0 : dy > 0 ? 90 : -90;
    carEl.style.setProperty('--rot', `${rot}deg`);
    carEl.style.setProperty('--sx', rot === 0 && dx < 0 ? '-1' : '1');
    placeCar((from + dir * k + n) % n, true);
    tone(220 + k * 20, 0.04, 'triangle');
    if (k < steps) setTimeout(hop, hopMs); else setTimeout(() => { moving = false; setPose('wave', false, 900); done(); }, hopMs + 10);
  };
  hop();
}

function onStop(id: string): void {
  if (moving || state.over) return;
  if (state.at === id) { openPanel(); return; }
  const from = slotOf(state.at);
  const cost = travelCost(content.board, state.at, id, tuning.slotsPerTurn);
  const out = travel(state, id, cost);
  if (!out.ok) { flashTicker(out.reason ?? ''); tone(110, 0.15); return; }
  lastResult = null;
  renderHud();
  if (cost > 1) flashTicker(`A long drive: ${cost} turns.`);
  driveTo(from, slotOf(id), () => { openPanel(); }, cost);
}

/** Your love life in a few words, for the hub. */
function loveLine(): string {
  const m = currentMatch(state, content), st = state.romance.status;
  if (!m) return '💘 Single';
  return st === 'committed' ? `💍 With ${m.name}` : st === 'dating' ? `💘 Seeing ${m.name}` : `💬 Talking to ${m.name}`;
}

/** Your match at Love.exe: their face, bio and hearts. The hearts are all you get; no numbers. */
function matchCard(m: Match): HTMLElement {
  const hearts = sparkHearts(state, content);
  const st = state.romance.status;
  return h('div', { class: 'match-card', 'data-testid': 'match-card' },
    sprite(48, 48, ctx => drawPortrait(ctx, m.portrait as unknown as CharacterDef, hearts >= 3 ? 'happy' : 'idle'), 'match-face'),
    h('div', { class: 'match-info' },
      h('b', {}, `${m.name}, ${m.age}`),
      h('span', { class: 'match-bio' }, `"${m.bio}"`),
      h('span', { class: 'match-hearts', 'aria-label': `${hearts} of 5 hearts` }, '♥'.repeat(hearts) + '♡'.repeat(5 - hearts),
        h('small', {}, st === 'committed' ? ' official' : st === 'dating' ? ' a thing' : ' talking'))));
}

function renderHud(): void {
  stopEls.forEach(el => el.classList.toggle('here', el.dataset.stop === state.at));
  // Every building shows what the drive there costs from where you are, before you commit.
  stopEls.forEach(el => {
    el.querySelector('.trip')?.remove();
    const id = el.dataset.stop!;
    if (id === state.at || state.over) return;
    const cost = travelCost(content.board, state.at, id, tuning.slotsPerTurn);
    el.append(h('i', { class: `trip${cost > 1 ? ' far' : ''}${cost > state.turnsLeft ? ' cant' : ''}`, 'data-testid': 'trip', 'aria-hidden': 'true' }, `⏱${cost}`));
    el.setAttribute('aria-label', `${stopById(content, id).name}, ${cost} turn${cost === 1 ? '' : 's'} away`);
  });
  // The board shows only what a person would glance at: goal, cash, time. Scores live on the Stats page.
  const c = me();
  heroEl = c ? sprite(48, 48, ctx => drawPortrait(ctx, c, mood), 'hero') : null;
  const jobLine = state.job ? content.jobs[state.job.id].rungs[state.job.rung].title : 'No job yet';
  const total = tuning.turnsPerWeek + state.bonusTurns;
  // The Stats button pulses when a score changes behind the scenes.
  const was = shownStats ?? state.stats;
  const up = ACTIVE_STATS.some(k => state.stats[k] > was[k]), down = ACTIVE_STATS.some(k => state.stats[k] < was[k]);
  shownStats = { ...state.stats };
  const crisis = crisisStats(state, tuning).length > 0;
  const statsBtn = h('button', { class: `big alt stats-btn${down ? ' fell' : up ? ' rose' : ''}${crisis ? ' crisis' : ''}`, id: 'open-stats', 'aria-label': 'Stats', title: 'Stats' }, '📊');
  statsBtn.addEventListener('click', openStats);
  const endBtn = h('button', { class: 'big', id: 'end-week' }, 'End week ›');
  endBtn.addEventListener('click', onEndWeek);
  const muteBtn = h('button', { class: 'big alt', 'aria-label': muted ? 'Sound off' : 'Sound on' }, muted ? '🔇' : '🔊');
  muteBtn.addEventListener('click', () => { muted = !muted; renderHud(); });
  const where = h('div', { class: 'where retro' }, `WEEK ${weekNo()} · ${multi() ? `${nameOf(charId).toUpperCase()} ` : ''}AT ${stopById(content, state.at).short.toUpperCase()}`);
  // Your life at a glance on the left, you in the middle, the news on the right.
  const life = h('div', { class: 'life' },
    h('div', { class: 'goal-value', 'data-testid': 'money' }, money(state.money)),
    h('div', { class: 'life-line' }, `💼 ${jobLine}`),
    h('div', { class: 'life-line' }, `🏠 ${stopById(content, state.home).short}`),
    h('div', { class: 'life-line', 'data-testid': 'love-line' }, loveLine()),
    state.savings ? h('div', { class: 'life-line' }, `🐷 ${money(state.savings)} saved`) : '',
    state.debt ? h('div', { class: 'life-line owe' }, `⚠ ${money(state.debt)} owed`) : '');
  const news = h('div', { class: 'dash-news' },
    // The news is a little clipping from the town paper, not a terminal readout.
    h('div', { class: 'clipping' },
      h('div', { class: 'clip-mast' }, currentEvent(state, content) ? 'The Daily Scroll · EXTRA!' : 'The Daily Scroll'),
      h('div', { class: 'ticker', id: 'ticker' }, currentEvent(state, content) ? currentEvent(state, content)!.news
        : !multi() && state.rival.at && content.rival_watch && state.week > 1 && state.week % 2 === 0 ? content.rival_watch.replace('{stop}', stopById(content, state.rival.at).name).replace(/^RYDER WATCH: /, '')
        : content.headlines[(state.week - 1) % content.headlines.length])),
    hintFor(state, content, tuning) ? h('div', { class: 'hint', 'data-testid': 'hint' }, `💡 ${hintFor(state, content, tuning)}`) : '',
    weeksToRent(state, tuning) <= 2 && !state.over
      ? h('div', { class: `chip${weeksToRent(state, tuning) === 1 && state.money < rentNow(state, tuning) + state.debt ? ' crisis' : ''}`, 'data-testid': 'rent-chip' },
        `🏠 Rent ${money(rentNow(state, tuning))} due ${weeksToRent(state, tuning) === 1 ? 'at the end of this week' : 'next week'}.`) : '',
    state.debt > 0 ? h('div', { class: 'chip crisis' }, `You owe $${state.debt} in unpaid bills. It comes out first next week.`) : '');
  // Along the bottom, like the classic: actions on either side, the week clock in the middle.
  const bar = h('div', { class: 'dash-bar' }, h('div', { class: 'tabs-left' }, statsBtn, muteBtn), endBtn);
  // The week clock lives in its own lot at the bottom middle of the board.
  clockLot?.replaceChildren(
    sprite(32, 32, ctx => drawClock(ctx, total, state.turnsLeft), 'clock'),
    h('div', { class: 'turns', 'data-testid': 'turns' }, String(state.turnsLeft), h('small', {}, `of ${total} left`)));
  const wide = matchMedia('(min-aspect-ratio: 1/1)').matches;
  dashEl.replaceChildren(where,
    h('div', { class: 'dash-mid' }, life, heroEl ? h('div', { class: 'hero-wrap' }, heroEl) : h('div', {}), wide ? news : h('div', {})),
    wide ? bar : '');
  // Tall phone screens: the bar and the news sit under the board instead.
  if (wide) belowEl.remove();
  else { belowEl.replaceChildren(bar, news); boardEl.append(belowEl); }
}

/** Shows a house-style board in the middle of the board, over the stats veil. */
function statsBoard(label: string, board: HTMLElement): void {
  const sheet = h('div', { class: 'sheet store', role: 'dialog', 'aria-label': label }, h('div', { class: 'sheet-scroll' }, board));
  statsVeil.replaceChildren(sheet);
  statsVeil.classList.add('on');
  inMiddle(sheet, true);
}

/** Who's winning, in the middle (Tracy 12-13): one bar per player toward 100%. No checklist. */
function openProgress(): void {
  const g = goalProgress(state, tuning);
  const pct = Math.max(0, Math.min(100, Math.round((g.value / g.target) * 100)));
  const col = (name: string, p: number | null): HTMLElement => h('div', { class: 'prog-col' },
    h('div', { class: 'prog-pct retro' }, p === null ? '?' : `${p}%`),
    h('div', { class: 'prog-bar' + (p === null ? ' empty' : '') }, h('i', { style: `height:${p ?? 0}%` })),
    h('div', { class: 'prog-name' }, name));
  const back = h('button', { class: 'job-back', id: 'progress-back' }, '‹ STATS');
  back.addEventListener('click', () => openStats());
  const done = h('button', { class: 'house-tab close', id: 'progress-done' }, 'DONE');
  done.addEventListener('click', () => statsVeil.classList.remove('on'));
  statsBoard("Who's winning", h('div', { class: 'job-board store-board stats-board' },
    h('div', { class: 'job-banner' }, "WHO'S WINNING?"),
    h('div', { class: 'job-sheet prog-sheet' },
      h('div', { class: 'job-head' }, `Week ${weekNo()}. First to 100% wins.`),
      multi()
        ? h('div', { class: 'prog-cols' }, ...players.map(p => { const pg = goalProgress(p.state, tuning); return col(nameOf(p.charId), Math.max(0, Math.min(100, Math.round((pg.value / pg.target) * 100)))); }))
        : h('div', { class: 'prog-cols' }, col('You', pct), col(content.rival?.name ?? 'Rival', rivalProgress(state)))),
    back, h('div', { class: 'store-tabs' }, done)));
}

/** The Stats board, in the middle (Tracy 12-13): your money on the left, you on the right. Never says how close you are to winning. */
function openStats(): void {
  const goods = state.items.reduce((sum, id) => sum + (content.items?.[id]?.price ?? 0), 0);
  const job = state.job ? content.jobs[state.job.id] : null;
  const rung = job && state.job ? job.rungs[state.job.rung] : null;
  const line = (label: string, value: string, extra: Record<string, string> = {}): HTMLElement =>
    h('div', { class: 'job-row stat-row', ...extra }, h('span', { class: 'job-title' }, label), h('span', { class: 'job-dots' }), h('span', { class: 'job-pay' }, value));
  const crisis = crisisStats(state, tuning);
  const done = h('button', { class: 'house-tab close', id: 'stats-done' }, 'DONE');
  done.addEventListener('click', () => statsVeil.classList.remove('on'));
  const progressBtn = h('button', { class: 'job-back', id: 'open-progress' }, "WHO'S WINNING? ›");
  progressBtn.addEventListener('click', openProgress);
  const loanName = state.loanLabel ? state.loanLabel[0].toUpperCase() + state.loanLabel.slice(1) : 'Bank loan';
  statsBoard('Statistics', h('div', { class: 'job-board store-board stats-board' },
    h('div', { class: 'job-banner' }, `STATS · WEEK ${weekNo()}`),
    h('div', { class: 'stats-split' },
      h('div', { class: 'job-sheet' },
        h('div', { class: 'emp-label' }, 'MONEY'),
        job && rung ? line(stopById(content, job.employer).short, rung.title) : line('Job', 'None yet'),
        line('Wage', rung ? wage(hourlyWage(state, content, tuning)) : '$0'),
        line('Cash', money(state.money)),
        line('Savings', money(state.savings)),
        line('Rent', `${money(rentNow(state, tuning))}/mo`),
        state.debt ? line('Rent owed', money(state.debt)) : '',
        state.bankLoan ? line(loanName, money(state.bankLoan)) : '',
        state.loan ? line('Student loan', money(state.loan)) : '',
        line('Stuff', `${state.items.length} things, ${money(goods)}`),
        line('Investments', money(portfolioValue(state))),
        line('Net worth', money(netWorth(state)))),
      h('div', { class: 'job-sheet' },
        h('div', { class: 'emp-label' }, 'YOU'),
        ...(['education', 'career', 'health', 'happiness', 'relationships', 'influence'] as StatKey[]).map(k =>
          h('div', { class: `job-row stat-row${crisis.includes(k) ? ' crisis' : ''}`, 'data-stat': k },
            h('span', { class: 'job-title' }, STAT_NAMES[k]), h('span', { class: 'job-dots' }), h('span', { class: 'job-pay' }, String(state.stats[k])))),
        line('Outfit', state.outfit === 'box' ? content.outfits.box.name : `${content.outfits[state.outfit].name}, ${state.outfitWeeksLeft} wk`))),
    progressBtn, h('div', { class: 'store-tabs' }, done)));
}

function flashTicker(text: string): void {
  const t = document.getElementById('ticker');
  if (t) t.textContent = text;
}

// ---- Location panel -------------------------------------------------------------------
function openPanel(): void { panelOpen = true; clerkLine = pickLine(content.clerks?.[state.at]?.lines); renderPanel(); show('board'); }
/** What the stop's clerk said when you walked in. */
let clerkLine = '';
const pickLine = (lines?: string[]): string => lines?.length ? lines[Math.floor(Math.random() * lines.length)] : '';
/** A clerk's look: the player's palette with the clerk's overrides. */
const clerkLook = (id: string): WalkerLook => ({ ...PLAYER_LOOK, ...(content.clerks?.[id]?.look ?? {}) });
/** The clerk, front and center at the counter: a full portrait talking to you in a big speech bubble. */
function clerkRow(id: string): HTMLElement | string {
  const c = content.clerks?.[id];
  if (!c || !clerkLine) return '';
  const face = c.portrait
    ? sprite(48, 48, ctx => drawPortrait(ctx, c.portrait as unknown as CharacterDef, 'idle'), 'clerk-face')
    : sprite(16, 24, ctx => drawWalker(ctx, 'front', 0, clerkLook(id)), 'clerk-fig');
  if (c.portrait) {
    let talk = 0;
    const t = window.setInterval(() => {
      if (!face.isConnected) { clearInterval(t); return; }
      talk += 1;
      drawPortrait(face.getContext('2d')!, c.portrait as unknown as CharacterDef, talk < 6 ? (talk % 2 ? 'happy' : 'idle') : talk % 12 === 0 ? 'blink' : 'idle');
    }, 180);
  }
  return h('div', { class: 'clerk counter', 'data-testid': 'clerk' }, face,
    h('div', { class: 'bubble' }, h('b', {}, c.name), h('span', {}, clerkLine)));
}

function closePanel(): void {
  const hours = state.today.hours;
  const paid = payday(state);
  panelOpen = false; brokerOpen = false; jobPick = null; lastResult = null; show('board');
  if (paid) {
    renderHud();
    flashTicker(`PAYDAY: +${money(paid)} for ${hours} hours. Spend it wisely (you won't).`);
    tone(784, 0.08); setTimeout(() => tone(988, 0.12), 90);
  }
}

/** The broker: a table of stocks with prices and your holdings; pick a row, then Buy or Sell. */
let brokerOpen = false;
/** The business picked at the Job Center, or null for the list of businesses. */
let jobPick: string | null = null;
/** Joy's answer to an application that didn't work out, shown once on the job board. */
let jobNo = '';
/** Which role the last no was for, so that row says so (Tracy 12-13: a click must always answer). */
let jobNoId = '';
let brokerPick = '';
function renderBroker(title: string, close: HTMLElement): void {
  const stocks = Object.entries(content.stocks ?? {});
  if (!brokerPick) brokerPick = stocks[0]?.[0] ?? '';
  const lot = content.shares_per_trade ?? 5;
  const rows = stocks.map(([t, st]) => {
    const r = h('tr', { class: t === brokerPick ? 'picked' : '', 'data-ticker': t },
      h('td', {}, h('b', {}, t), h('div', { class: 'blurb' }, st.name)),
      h('td', { class: 'num' }, money(state.prices[t] ?? st.price)),
      h('td', { class: 'num' }, String(state.shares[t] ?? 0)));
    r.addEventListener('click', () => { brokerPick = t; renderPanel(); });
    return r;
  });
  const pick = actionsAt(state, content, 'bank');
  const btn = (side: 'buy' | 'sell', label: string): HTMLButtonElement => {
    const a = pick.find(x => x.id === `${side}:${brokerPick}`);
    const b = h('button', { class: 'big' + (side === 'sell' ? ' alt' : ''), id: `broker-${side}` }, label);
    if (!a || blocker(state, content, tuning, a)) b.disabled = true;
    else b.addEventListener('click', () => doAction(a.id));
    return b;
  };
  const done = h('button', { class: 'big alt', id: 'broker-done' }, 'Done');
  done.addEventListener('click', () => { brokerOpen = false; lastResult = null; renderPanel(); });
  const blurb = content.stocks?.[brokerPick]?.blurb ?? '';
  panelVeil.replaceChildren(h('div', { class: 'sheet', role: 'dialog', 'aria-label': 'Broker' },
    h('div', { class: 'sheet-head' }, h('div', {}, h('h2', { class: 'retro' }, 'THE BROKER'), h('p', {}, `${title}. "Past performance is a vibe."`)), close),
    h('div', { class: 'sheet-meta' }, h('span', {}, `💵 ${money(state.money)}`), h('span', {}, `${lot} shares a trade`)),
    h('table', { class: 'broker' }, h('thead', {}, h('tr', {}, h('th', {}, 'Investment'), h('th', { class: 'num' }, 'Price'), h('th', { class: 'num' }, 'You own'))), h('tbody', {}, ...rows)),
    h('p', { class: 'blurb', style: 'margin:6px 0 8px' }, blurb),
    h('div', { class: 'row' }, btn('buy', `Buy ${lot}`), btn('sell', `Sell ${lot}`), done),
    lastResult ? h('div', { class: 'result', 'data-testid': 'result' }, lastResult.text) : ''));
}
panelVeil.addEventListener('click', e => { if (e.target === panelVeil) closePanel(); });
// Escape leaves the stop, same as Done (keyboard players).
document.addEventListener('keydown', e => { if (e.key === 'Escape' && panelVeil.classList.contains('on')) closePanel(); });

function effectTags(m: number, effects: Partial<Record<StatKey, number>>): HTMLElement[] {
  const tags: HTMLElement[] = [];
  if (m) tags.push(h('span', { class: `tag ${m > 0 ? 'up' : 'down'}` }, m > 0 ? `+$${m}` : `-$${-m}`));
  for (const [k, d] of Object.entries(effects) as [StatKey, number][]) {
    if (d) tags.push(h('span', { class: `tag ${d > 0 ? 'up' : 'down'}` }, `${signed(d)} ${STAT_NAMES[k]}`));
  }
  return tags;
}

function renderPanel(): void {
  const stop = stopById(content, state.at);
  const close = h('button', { class: 'close', 'aria-label': 'Close' }, '✕');
  close.addEventListener('click', closePanel);
  const meta: HTMLElement[] = [
    h('span', {}, `⏱ ${state.turnsLeft} turns left`),
    h('span', {}, `💵 ${money(state.money)}`),
  ];
  if (stop.id === 'university') {
    meta.push(h('span', {}, `🎓 Diplomas: ${state.diplomas.length ? state.diplomas.map(dg => content.degrees[dg].short).join(', ') : 'none yet'}`));
  }
  if (stop.id === 'kwick_buy') meta.push(h('span', {}, state.pantry ? `🥫 Food stocked for ${state.pantry} more week${state.pantry === 1 ? '' : 's'}` : state.ateThisWeek ? '🥫 Fed this week' : '🥫 No food yet this week'));
  // Love and Clout stops say where you stand, and roughly what it gets you.
  const so = content.social;
  if (stop.id === 'love_exe') meta.push(h('span', { 'data-testid': 'love-stat' }, `💘 Love ${state.stats.relationships}${so ? (state.stats.relationships >= so.close_at ? ': your people have your back' : state.stats.relationships < so.lonely_at ? ': lonely' : '') : ''}`));
  if (stop.id === 'influence_factory' || stop.id === 'haul_hall') meta.push(h('span', { 'data-testid': 'clout-stat' }, `📣 Clout ${state.stats.influence}${so ? (state.stats.influence >= so.sponsor_at ? ': brands are paying you weekly' : ': brands are starting to notice') : ''}`));
  if (stop.id === 'bank') meta.push(h('span', {}, `🐷 Savings ${money(state.savings)}`), h('span', {}, `📈 Shares ${money(portfolioValue(state))}`), h('span', {}, `💳 ${state.loanLabel ? state.loanLabel[0].toUpperCase() + state.loanLabel.slice(1) : 'Loan'} ${money(state.bankLoan)}`));
  if (stop.rent !== undefined && state.home === stop.id) meta.push(h('span', {}, `🏠 Rent: $${rentNow(state, tuning)} a month, due ${weeksToRent(state, tuning) === 1 ? 'this week' : `in ${weeksToRent(state, tuning)} weeks`}`));
  if (stop.rent !== undefined && state.home !== stop.id) meta.push(h('span', {}, `🔑 $${marketRent(state, stop)} a month. Leases at the Rent Office.`));
  if (stop.id === 'rent_office') meta.push(h('span', {}, `🏠 ${stopById(content, state.home).short}: $${rentNow(state, tuning)} a month, due ${weeksToRent(state, tuning) === 1 ? 'this week' : `in ${weeksToRent(state, tuning)} weeks`}`));
  const all = actionsAt(state, content, stop.id).filter(a => !a.trade && (!a.apply || a.apply === jobPick));
  // Work and promotions only show where you actually have the job.
  const work = all.find(a => a.shift && state.job?.id === a.shift);
  // No ladder: just your title here, the chance to work, and maybe a promotion.
  if (work && state.job) meta.push(h('span', { 'data-testid': 'my-title' }, `💼 You're ${content.jobs[state.job.id].rungs[state.job.rung].title}`));
  if (work && state.today.hours) meta.push(h('span', { 'data-testid': 'today-pay' }, `🕒 Today: ${state.today.hours} hrs, ${money(Math.round(state.today.pay))} when you clock out`));
  // Love.exe: dates and the big talks only appear once there's someone to have them with.
  const ro = state.romance;
  const loveOk = (a: Action): boolean => {
    if ((a.date || a.breakup || a.dtr) && !ro.match) return false;
    return !(a.dtr && ro.status !== 'dating');
  };
  const m = stop.id === 'love_exe' ? currentMatch(state, content) : undefined;
  const shelf = all.filter(a => a.icon);
  const actions: HTMLElement[] = all.filter(a => !a.icon && !a.shift && !(a.promote && state.job?.id !== a.promote) && loveOk(a)).map(a => actionButton(a));
  if (m) {
    // Dates sit under your match's card, with a header of their own.
    const first = actions.findIndex(b => b.dataset.action && all.find(a => a.id === b.dataset.action)?.date);
    if (first >= 0) actions.splice(first, 0, h('div', { class: 'group-h retro' }, `Dates with ${m.name}`));
  }
  // Grouped by purpose: things for sale, then things to do here.
  if (actions.length && stop.id !== 'employment') actions.unshift(h('div', { class: 'group-h retro' }, 'Things to do'));
  if (shelf.length) actions.unshift(h('div', { class: 'group-h retro' }, 'For sale'), h('div', { class: 'shop-grid' }, ...shelf.map(productTile)));
  if (stop.id === 'employment') {
    if (state.job) meta.push(h('span', {}, `💼 ${content.jobs[state.job.id].rungs[state.job.rung].title}, ${stopById(content, content.jobs[state.job.id].employer).short}`));
    if (jobPick) {
      const back = h('button', { class: 'job-back', 'data-action': 'businesses', 'aria-label': 'All businesses' }, '‹ EMPLOYERS');
      back.addEventListener('click', () => { jobPick = null; lastResult = null; renderPanel(); });
      // A posted job board, like the classic: each role and its hourly wage, in one clean list.
      const job = content.jobs[jobPick];
      const rows = all.filter(a => a.apply === jobPick).map(a => {
        const why = blocker(state, content, tuning, a);
        const rg = job.rungs[a.rung ?? 0];
        // Who's hiring and how much experience a role wants stay behind the scenes (Tracy 12-13):
        // every role looks the same until you apply, and a no comes back as a vague line.
        const row = h('button', { class: 'job-row', 'data-action': a.id, title: `Apply: ${rg.title}` },
          h('span', { class: 'job-title' }, rg.title), h('span', { class: 'job-dots' }), h('span', { class: 'job-pay' }, `${wage(rg.pay).replace('/hr', '')} Hr.`),
          jobNo && jobNoId === a.id ? h('span', { class: 'job-stamp' }, 'NOT HIRED') : '');
        if (jobNo && jobNoId === a.id) row.classList.add('turned-down');
        row.addEventListener('click', () => {
          if (!why) { doAction(a.id); return; }
          const no = content.job_rejections ?? {};
          const text = /openings/i.test(why) ? (no.closed ?? "They aren't hiring for that one right now.")
            : /experience|shifts/i.test(why) ? (no.experience ?? 'They went with someone who has a little more experience.')
            : why;
          jobNo = text; jobNoId = a.id;
          renderPanel();
        });
        return row;
      });
      for (let k = actions.length - 1; k >= 0; k--) if (all.find(a => a.id === actions[k].dataset.action)?.apply !== undefined) actions.splice(k, 1);
      actions.unshift(h('div', { class: 'job-board' },
        h('div', { class: 'job-banner' }, 'JOB CENTER'),
        h('div', { class: 'job-sheet' }, h('div', { class: 'job-head' }, `${stopById(content, job.employer).short} Jobs Available:`), ...rows,
          jobNo ? h('p', { class: 'job-no', 'data-testid': 'job-no' }, h('b', {}, 'No luck this time. '), `Joy: “${jobNo}”`) : ''), back));
      jobNo = ''; jobNoId = '';
    } else {
      // The employers, as one centered list under a banner (Tracy 12-13, after the classic).
      const names = Object.entries(content.jobs).map(([jid, job]) => {
        const b = h('button', { class: 'emp-row', 'data-business': jid, title: 'See the jobs' }, stopById(content, job.employer).name);
        b.addEventListener('click', () => { jobPick = jid; lastResult = null; renderPanel(); });
        return b;
      });
      // Joy and her one-liner sit beside the list, like the classic's office (Tracy 12-13).
      actions.push(h('div', { class: 'job-board' },
        h('div', { class: 'job-banner' }, 'JOB CENTER'),
        h('div', { class: 'job-split' },
          h('div', { class: 'job-sheet' }, h('div', { class: 'emp-label' }, 'EMPLOYERS'), ...names),
          h('div', { class: 'job-clerk' }, clerkRow(stop.id)))));
    }
  }
  if (stop.id === 'bank') {
    const broker = h('button', { class: 'action', 'data-action': 'broker' }, h('div', { class: 'label' }, 'See the broker'), h('div', { class: 'tags' }, h('span', { class: 'tag time' }, 'quick')));
    broker.addEventListener('click', () => { brokerOpen = true; lastResult = null; renderPanel(); });
    actions.push(broker);
  }
  if (stop.id === 'bank' && brokerOpen) { renderBroker(stop.name, close); return; }
  // Every other stop gets the classic-style counter (Tracy 2026-12-13): its name on a themed
  // banner, a dotted price list, one big picture of what they sell, and the clerk beside it.
  if (stop.id !== 'employment') {
    const menu = shelf.map(menuRow);
    // Short and quiet (Tracy 12-13: the bank read too wordy): no section header when there's
    // no price list above it, and a greyed-out row keeps its reason in a hover tip instead.
    const others = actions.filter(e => !e.classList.contains('shop-grid') && !(e.classList.contains('group-h') && (e.textContent === 'For sale' || (e.textContent === 'Things to do' && !shelf.length))));
    const hero = shelf[0]?.icon;
    const board = h('div', { class: `job-board store-board kind-${stop.sprite}`, style: `--c1:${bannerBg(stop.colors[0])};--c1-ink:${readableOn(bannerBg(stop.colors[0]))}` },
      h('div', { class: 'job-banner store-banner' }, stop.name.toUpperCase()),
      h('div', { class: 'store-split' },
        h('div', { class: 'job-sheet store-sheet' },
          lastResult ? h('div', { class: 'store-result', 'data-testid': 'result' }, lastResult.text) : '',
          h('div', { class: 'store-meta' }, ...meta),
          stop.rent !== undefined && state.home === stop.id ? sprite(64, 40, ctx => drawRoom(ctx, (stop.home_bonus ?? 0) > tuning.homeBonus, state.items), 'room') : '',
          menu.length ? h('div', { class: 'store-menu' }, ...menu) : '',
          h('div', { class: 'actions store-actions' }, ...others, ...lockedDegrees(stop.id))),
        h('div', { class: 'store-side' },
          // At Love.exe your match takes the spotlight; elsewhere the clerk does.
          m ? matchCard(m) : h('div', { class: 'job-clerk' }, clerkRow(stop.id)),
          hero && !m ? h('div', { class: 'store-pic' }, sprite(12, 12, ctx => drawIcon(ctx, hero), 'store-pic-art')) : '')));
    const tabs: HTMLElement[] = [];
    if (work) {
      const why = blocker(state, content, tuning, work);
      const wb = h('button', { class: 'house-tab work', 'data-action': work.id, title: why ?? '' }, `WORK ${tuning.workHours} HRS`);
      if (why) wb.disabled = true;
      wb.addEventListener('click', () => doAction(work.id));
      tabs.push(wb);
    }
    close.textContent = 'DONE'; close.className = 'house-tab close';
    tabs.push(close);
    board.append(h('div', { class: 'store-tabs' }, ...tabs));
    const sheet = h('div', { class: 'sheet store', role: 'dialog', 'aria-label': stop.name }, h('div', { class: 'sheet-scroll' }, board));
    panelVeil.replaceChildren(sheet);
    inMiddle(sheet, true);
    return;
  }
  // The Job Center is the board alone too, with DONE as a tab on its edge like every store.
  const jb = actions.find(e => e.classList.contains('job-board'));
  if (stop.id === 'employment' && jb) {
    close.textContent = 'DONE'; close.className = 'house-tab close';
    jb.append(h('div', { class: 'store-tabs' }, close));
    const sheet = h('div', { class: 'sheet store', role: 'dialog', 'aria-label': stop.name }, h('div', { class: 'sheet-scroll' },
      lastResult ? h('div', { class: 'store-result', 'data-testid': 'result' }, lastResult.text) : '', jb));
    panelVeil.replaceChildren(sheet);
    inMiddle(sheet, true);
    return;
  }
  const body: (Node | string)[] = [
    // You walk into the place: its storefront and the clerk behind the counter.
    // At the Job Center the clerk stands beside the job board instead, so the board gets the room.
    stop.id === 'employment' ? '' : h('div', { class: 'scene', style: `--tint:${stop.colors[1]}` },
      sprite(64, 64, ctx => drawStorefront(ctx, stop.sprite, stop.colors[0], stop.colors[1], stop.sign ?? stop.short), 'scene-front'),
      clerkRow(stop.id)),
    h('div', { class: 'sheet-head' }, h('div', {}, h('h2', {}, stop.name), h('p', {}, `"${stop.flavor}"`))),
    h('div', { class: 'sheet-meta' }, ...meta),
    m ? matchCard(m) : '',
    stop.rent !== undefined && state.home === stop.id
      ? sprite(64, 40, ctx => drawRoom(ctx, (stop.home_bonus ?? 0) > tuning.homeBonus, state.items), 'room') : '',
    h('div', { class: 'actions' }, ...actions, ...lockedDegrees(stop.id)),
  ];
  if (lastResult) {
    body.splice(1, 0, h('div', { class: 'result', 'data-testid': 'result' }, lastResult.text));
  }
  // Little buttons along the bottom: Work (where you have a job) and Done.
  const foot: (HTMLElement | string)[] = [];
  if (work) {
    const why = blocker(state, content, tuning, work);
    const label = state.job?.id === work.shift ? `Work ${tuning.workHours} hrs (${wage(hourlyWage(state, content, tuning))})` : 'Work';
    const wb = h('button', { class: 'mini work', 'data-action': work.id }, label, why ? h('small', {}, why) : '');
    if (why) wb.disabled = true;
    wb.addEventListener('click', () => doAction(work.id));
    foot.push(wb);
  }
  close.textContent = 'Done'; close.className = 'mini close';
  foot.push(close);
  const sheet = h('div', { class: 'sheet', role: 'dialog', 'aria-label': stop.name }, h('div', { class: 'sheet-scroll' }, ...body), h('div', { class: 'sheet-foot' }, ...foot));
  panelVeil.replaceChildren(sheet);
  inMiddle(sheet, true);
}

/** What a rung asks for, in plain words. */
function rungNeeds(r: Rung): string {
  const n = r.needs ?? {};
  const parts: string[] = [];
  if (n.shifts) parts.push(`${n.shifts} shifts worked`);
  if (n.degree) parts.push(n.degree.map(dg => content.degrees[dg].short).join(' or '));
  if (n.education) parts.push(`Education ${n.education}`);
  if (n.career) parts.push(`Career ${n.career}`);
  if (r.dress) parts.push(content.outfits[r.dress].name);
  return parts.length ? parts.join(', ') : 'Anyone can start here';
}

/** A workplace's career ladder, top rung first, with where the player stands. */
function careerLadder(stopId: string): HTMLElement[] {
  const entry = Object.entries(content.jobs).find(([, j]) => j.employer === stopId);
  if (!entry) return [];
  const [id, job] = entry;
  const mine = state.job?.id === id ? state.job.rung : -1;
  // A place you don't work at shows what a customer can do, not its org chart.
  if (mine < 0) return [];
  const rows = job.rungs.map((r, i) => h('li', { class: i === mine ? 'here' : i < mine ? 'done' : '' },
    h('div', { class: 'rung-title' }, `${i === mine ? '👉 ' : ''}${r.title}`, h('span', { class: 'rung-pay' }, wage(r.pay))),
    h('div', { class: 'rung-needs' }, rungNeeds(r)))).reverse();
  return [h('div', { class: 'ladder', 'data-testid': 'ladder' }, h('b', {}, 'Career ladder'), h('ol', {}, ...rows))];
}

/** The University's locked degrees, so the player can see the tree ahead. */
function lockedDegrees(stopId: string): HTMLElement[] {
  if (stopId !== 'university') return [];
  return Object.values(content.degrees)
    .filter(dg => !degreeUnlocked(state, dg))
    .map(dg => h('div', { class: 'locked' }, '🔒 ', h('b', {}, dg.name), ` (${dg.track}). Needs a diploma: ${dg.requires.map(r => content.degrees[r].short).join(' or ')}.`));
}

/** A shelf item: its pixel picture, a short name and the price. */
/** A store banner's color, snapped to the palette when the lock is on. */
function bannerBg(c: string): string {
  return paletteLocked() ? nearest(nearestApart(c, ['#efb290', '#0f0a18'])) : c;
}

/** One line of a store's price list: name, dotted leader, price. Buying takes no time. */
function menuRow(a: Action): HTMLButtonElement {
  const why = blocker(state, content, tuning, a);
  const p = preview(state, content, tuning, a);
  const b = h('button', { class: 'job-row menu-row', 'data-action': a.id, title: why ?? a.label },
    h('span', { class: 'job-title' }, a.short ?? a.label), h('span', { class: 'job-dots' }), h('span', { class: 'job-pay' }, p.money < 0 ? `$${-p.money}` : 'free'),
    why ? h('span', { class: 'job-why' }, why) : '');
  if (why) b.disabled = true;
  b.addEventListener('click', () => doAction(a.id));
  return b;
}

function productTile(a: Action): HTMLButtonElement {
  const why = blocker(state, content, tuning, a);
  const p = preview(state, content, tuning, a);
  const b = h('button', { class: 'product', 'data-action': a.id, title: why ?? a.label },
    sprite(12, 12, ctx => drawIcon(ctx, a.icon!), 'prod-icon'),
    h('div', { class: 'prod-name' }, a.short ?? a.label),
    h('div', { class: 'prod-price' }, p.money < 0 ? `$${-p.money}` : 'free'),
    why ? h('div', { class: 'why' }, why) : '');
  if (why) b.disabled = true;
  b.addEventListener('click', () => doAction(a.id));
  return b;
}

function actionButton(a: Action): HTMLButtonElement {
  const why = blocker(state, content, tuning, a);
  const p = preview(state, content, tuning, a);
  let label = a.label;
  if (a.shift && state.job?.id === a.shift) label = `${a.label} as ${content.jobs[a.shift].rungs[state.job.rung].title}`;
  if (a.apply !== undefined) label = `${a.label} (${wage(content.jobs[a.apply].rungs[a.rung ?? 0].pay)})`;
  if (a.promote && state.job?.id === a.promote) {
    const next = content.jobs[a.promote].rungs[state.job.rung + 1];
    if (next) label = `${a.label} to ${next.title} (${wage(next.pay)})`;
  }
  // Only time and price show; stat changes happen behind the scenes on the score chips.
  const tags = [h('span', { class: 'tag time' }, a.turns ? `${a.turns} turn${a.turns === 1 ? '' : 's'}` : 'quick')];
  if (p.money) tags.push(h('span', { class: `tag ${p.money > 0 ? 'up' : 'down'}` }, p.money > 0 ? `+$${p.money}` : `$${-p.money}`));
  if (a.enroll && content.degrees[a.enroll].loan) tags.push(h('span', { class: 'tag down' }, `$${content.degrees[a.enroll].cost} student loan`));
  const b = h('button', { class: 'action', 'data-action': a.id }, h('div', { class: 'label' }, label), h('div', { class: 'tags' }, ...tags));
  if (why) { b.disabled = true; b.title = why; b.append(h('div', { class: 'why' }, why)); }
  b.addEventListener('click', () => doAction(a.id));
  return b;
}

function doAction(id: string): void {
  const a0 = actionsAt(state, content, state.at).find(x => x.id === id);
  const out = act(state, content, tuning, id, rng);
  if (!out.ok) { tone(110, 0.15); return; }
  tone(660, 0.06); tone(880, 0.08);
  lastResult = { text: out.message, money: out.money, effects: out.effects };
  renderHud(); renderPanel();
  if (out.money < 0) setPose('crouch', false, 450);
  if (out.diploma) showDiploma(out.diploma);
  if (a0?.apply !== undefined || a0?.promote) showHired(!!a0.promote);
  if (out.headline) showNews(out.headline);
  if (out.romance === 'match' || out.romance === 'official') showLove(out.romance);
}

const diplomaVeil = h('div', { class: 'veil diploma-veil', id: 'diploma' });
app.append(diplomaVeil);

/** The diploma moment: a parchment certificate, what it unlocks, and a Done button. */
function showDiploma(id: string): void {
  const deg = content.degrees[id];
  const unlocks = Object.entries(content.degrees).filter(([, d]) => d.requires.includes(id)).map(([, d]) => d.name);
  const jobs = Object.values(content.jobs).flatMap(j => j.rungs.filter(r => r.needs?.degree?.includes(id)).map(r => `${r.title} (${wage(r.pay)})`));
  const done = h('button', { class: 'big', id: 'diploma-done' }, 'Frame it');
  done.addEventListener('click', () => diplomaVeil.classList.remove('on'));
  tone(523, 0.1); setTimeout(() => tone(659, 0.1), 110); setTimeout(() => tone(784, 0.2), 220);
  diplomaVeil.replaceChildren(h('div', { class: 'diploma', role: 'dialog', 'aria-label': 'Diploma' },
    h('div', { class: 'diploma-school retro' }, 'TOTALLY REAL UNIVERSITY'),
    h('div', { class: 'diploma-small' }, 'hereby certifies that you have mostly completed'),
    h('div', { class: 'diploma-name' }, deg.name),
    h('div', { class: 'diploma-small' }, `with honors, probably. Education +${deg.diploma_bonus}.`),
    h('div', { class: 'diploma-seal' }, 'TRU'),
    unlocks.length || jobs.length ? h('div', { class: 'diploma-unlocks' },
      h('b', {}, 'Now unlocked:'),
      h('ul', {}, ...unlocks.map(u => h('li', {}, `🎓 ${u}`)), ...jobs.map(j => h('li', {}, `💼 ${j}`)))) : '',
    h('div', { class: 'row', style: 'margin-top:10px' }, done)));
  diplomaVeil.classList.add('on');
}

const hiredVeil = h('div', { class: 'veil hired-veil', id: 'hired' });
app.append(hiredVeil);

/** The full-screen moment you land a job (or a promotion): the workplace, your new boss, and the pay. */
function showHired(promoted: boolean): void {
  if (!state.job) return;
  const job = content.jobs[state.job.id], rung = job.rungs[state.job.rung], boss = job.employer;
  const place = stopById(content, boss), clerk = content.clerks?.[boss];
  const done = h('button', { class: 'big', id: 'hired-done' }, promoted ? 'Act surprised' : 'Clock in');
  const fig = sprite(16, 24, ctx => drawWalker(ctx, 'wave', 0, clerkLook(boss)), 'hired-boss');
  const meFig = sprite(16, 24, ctx => drawWalker(ctx, 'wave', 0, myLook()), 'hired-me');
  let f = 0;
  const timer = window.setInterval(() => { f += 1; drawWalker(fig.getContext('2d')!, 'wave', f, clerkLook(boss)); drawWalker(meFig.getContext('2d')!, 'wave', f + 1, myLook()); }, 260);
  done.addEventListener('click', () => { clearInterval(timer); hiredVeil.classList.remove('on'); });
  hiredVeil.replaceChildren(h('div', { class: 'hired', role: 'dialog', 'aria-label': promoted ? 'Promoted' : 'Hired' },
    h('div', { class: 'hired-burst retro' }, promoted ? 'PROMOTED!' : "YOU'RE HIRED!"),
    sprite(64, 64, ctx => drawStorefront(ctx, place.sprite, place.colors[0], place.colors[1], place.sign ?? place.short), 'hired-building'),
    h('div', { class: 'hired-pair portraits' },
      clerk?.portrait ? sprite(48, 48, ctx => drawPortrait(ctx, clerk.portrait as unknown as CharacterDef, 'happy'), 'hired-face') : fig,
      me() ? sprite(48, 48, ctx => drawPortrait(ctx, me()!, 'happy'), 'hired-face') : meFig),
    h('div', { class: 'hired-title' }, rung.title),
    h('div', { class: 'hired-place' }, place.name),
    h('div', { class: 'hired-pay retro' }, `${wage(rung.pay)}`),
    clerk ? h('p', { class: 'hired-quote' }, h('b', {}, `${clerk.name}: `), `"${pickLine(clerk.hire ?? clerk.lines)}"`) : '',
    h('div', { class: 'hired-tip' }, `Each Work is ${tuning.workHours} hours. You get the day's pay when you leave.`),
    h('div', { class: 'row', style: 'margin-top:12px' }, done)));
  hiredVeil.classList.add('on');
  tone(523, 0.1); setTimeout(() => tone(659, 0.1), 110); setTimeout(() => tone(784, 0.18), 220);
}

/** The full-screen love moment: a new match, or making it official. */
function showLove(kind: 'match' | 'official'): void {
  const m = currentMatch(state, content);
  if (!m) return;
  const done = h('button', { class: 'big', id: 'love-done' }, kind === 'match' ? 'Say hi back' : 'Change your status');
  done.addEventListener('click', () => hiredVeil.classList.remove('on'));
  hiredVeil.replaceChildren(h('div', { class: 'hired love', role: 'dialog', 'aria-label': kind === 'match' ? 'New match' : 'Official' },
    h('div', { class: 'hired-burst retro' }, kind === 'match' ? "IT'S A MATCH!" : "IT'S OFFICIAL!"),
    h('div', { class: 'hired-pair portraits love-pair' },
      me() ? sprite(48, 48, ctx => drawPortrait(ctx, me()!, 'happy'), 'hired-face') : '',
      h('div', { class: 'love-heart' }, '♥'),
      sprite(48, 48, ctx => drawPortrait(ctx, m.portrait as unknown as CharacterDef, 'happy'), 'hired-face')),
    h('div', { class: 'hired-title' }, `${m.name}, ${m.age}`),
    h('p', { class: 'hired-quote' }, kind === 'match' ? `"${m.bio}"` : m.yes),
    h('div', { class: 'hired-tip' }, kind === 'match' ? 'Read the bio. Plan a date they would like. Don\'t go a week without one.' : 'Life together lifts you up every week. Still plan dates.'),
    h('div', { class: 'row', style: 'margin-top:12px' }, done)));
  hiredVeil.classList.add('on');
  tone(659, 0.1); setTimeout(() => tone(784, 0.1), 110); setTimeout(() => tone(1047, 0.2), 220);
}

/** Ghosted: held up like a sign over the weekend. */
function showGhosted(then: () => void): void {
  const id = report?.ghosted;
  const m = content.matches?.find(x => x.id === id);
  if (!m) { then(); return; }
  showSign({ id: 'ghosted', sign: `${m.name.toUpperCase()} GHOSTED YOU`, text: `${m.ghost} You never made time for a date.`, button: 'Delete their number' }, then);
}

// ---- Between weeks: the weekend card, then any big news, in the middle of the board ----
const newsVeil = h('div', { class: 'veil news-veil', id: 'news' });
const weekendVeil = h('div', { class: 'veil news-veil', id: 'weekend' });
app.append(weekendVeil, newsVeil);

/** Centers a card on the board itself, not the screen. */
/** Places a card inside the middle of the board (the town's center), not as a pop-up. */
function inMiddle(card: HTMLElement, fill = false): void {
  if (!boardGrid) return;
  const m = dashEl.getBoundingClientRect(), a = app.getBoundingClientRect();
  // Notifications take exactly the middle's shape; a stop you walk into also covers the road around it.
  const cell = boardGrid.clientWidth / COLS, grow = fill ? cell * 0.62 : 0;
  const b = { left: m.left - grow, top: m.top - grow, width: m.width + grow * 2, height: m.height + grow * 2 };
  card.classList.add('in-middle');
  card.style.left = `${b.left - a.left}px`;
  card.style.top = `${b.top - a.top}px`;
  card.style.width = `${b.width}px`;
  card.style.maxHeight = `${b.height}px`;
  // Every card is exactly the middle's shape; anything longer scrolls inside it.
  card.style.height = `${b.height}px`;
  if (fill) return;
  // A short card sits centered in the middle of the board, not pinned to the top.
  requestAnimationFrame(() => {
    const free = b.height - card.offsetHeight;
    card.style.top = `${b.top - a.top + Math.max(0, free / 2)}px`;
  });
}
const centerOnBoard = (card: HTMLElement): void => inMiddle(card);

/** The held-up sign: a warning the week before clothes give out, or the box once they have. */
function showWardrobe(then: () => void): void {
  const w = report?.wardrobe;
  if (!w) { then(); return; }
  const boxed = w === 'worn';
  showSign({
    id: 'wardrobe', sign: boxed ? 'NO SHIRT, NO SHOES, NO SHIFTS' : 'THESE CLOTHES ARE DONE', boxed,
    text: boxed
      ? 'Well. It was a nice wardrobe while it lasted.'
      : 'Your favorite hoodie has more holes than a plot twist.',
    button: boxed ? 'Ugh. Fine.' : 'Noted',
  }, then);
}

/** The scratch-off result, announced the week after: only when you won. */
function showLottery(then: () => void): void {
  const l = report?.lottery;
  if (!l || !l.won) { then(); return; }
  showSign({ id: 'lottery', sign: `SCRATCH-OFF PAID: +${money(l.won)}`, text: "Last week's ticket hit. You are now insufferable about it.", button: 'Act natural' }, then);
}

/** The rent sign, when rent came up short. */
function showRent(then: () => void): void {
  const r = report?.rentShort;
  if (!r) { then(); return; }
  showSign({
    id: 'rent', sign: `RENT IS DUE: ${money(r.owed)}`,
    text: 'Your landlord sent a sad face emoji. And a late fee.',
    button: 'I know. I KNOW.',
  }, then);
}

/** The heads-up at the start of a rent week: how much, and that it comes out of your wallet. */
function showRentDue(then: () => void): void {
  if (state.over || weeksToRent(state, tuning) !== 1) { then(); return; }
  const owed = rentNow(state, tuning) + state.debt, short = state.money < owed;
  showSign({
    id: 'rent-due', sign: `RENT DUE THIS WEEK: ${money(owed)}`,
    text: short
      ? `It comes out of your wallet when the week ends. You have ${money(state.money)}. Mr. Grimwell is already smiling.`
      : 'It comes out of your wallet when the week ends. Try not to spend it on snacks.',
    button: short ? 'I will find it' : 'Got it',
  }, then);
}

/** One held-up sign in the middle of the board: the pattern every announcement uses. */
function showSign(o: { id: string; sign: string; text: string; button: string; boxed?: boolean }, then: () => void): void {
  const done = h('button', { class: 'big', id: `${o.id}-done` }, o.button);
  done.addEventListener('click', () => { weekendVeil.classList.remove('on'); then(); });
  const card = h('div', { class: 'weekend-card sign-card', role: 'dialog', 'aria-label': o.sign },
    h('div', { class: 'held-sign retro' }, o.sign),
    sprite(24, 28, ctx => drawSignHolder(ctx, !!o.boxed), 'sign-holder'),
    h('p', {}, o.text),
    h('div', { class: 'row', style: 'margin-top:6px' }, done));
  weekendVeil.replaceChildren(card);
  weekendVeil.classList.add('on');
  centerOnBoard(card);
  tone(220, 0.12); setTimeout(() => tone(196, 0.16), 120);
}

/** A surprise bill, held up like a sign, while an ambulance (or a tow truck of feelings) drives past. */
function showBill(then: () => void): void {
  const sb = report?.surprise;
  if (!sb) { then(); return; }
  const done = h('button', { class: 'big', id: 'bill-done' }, sb.owed ? 'Put the rest on my tab' : 'Pay it');
  done.addEventListener('click', () => { weekendVeil.classList.remove('on'); then(); });
  const card = h('div', { class: 'weekend-card bill-card', role: 'dialog', 'aria-label': 'Surprise bill' },
    sb.bill.medical ? sprite(20, 10, drawAmbulance, 'ambulance') : '',
    h('div', { class: 'bill-paper' },
      h('div', { class: 'bill-title retro' }, sb.bill.title),
      h('div', { class: 'bill-from' }, sb.bill.from),
      h('div', { class: 'bill-rule' }),
      h('p', {}, sb.bill.text),
      h('div', { class: 'bill-small' }, 'PLEASE PAY THE AMOUNT SHOWN. OR ELSE. (NICELY.)'),
      h('div', { class: 'bill-amount retro' }, money(sb.paid + sb.owed))),
    h('div', { class: 'row', style: 'margin-top:8px' }, done));
  weekendVeil.replaceChildren(card);
  weekendVeil.classList.add('on');
  centerOnBoard(card);
  if (sb.bill.medical) { tone(988, 0.15); setTimeout(() => tone(784, 0.15), 180); setTimeout(() => tone(988, 0.15), 360); }
  else tone(196, 0.2);
}

/** A porch pirate or a scam took some cash: a short, rueful card. */
function showTheft(then: () => void): void {
  const t = report?.theft;
  if (!t) { then(); return; }
  const done = h('button', { class: 'big', id: 'theft-done' }, 'Note to self: use the bank');
  done.addEventListener('click', () => { weekendVeil.classList.remove('on'); then(); });
  const card = h('div', { class: 'weekend-card bill-card', role: 'dialog', 'aria-label': 'Stolen cash' },
    h('div', { class: 'bill-paper' },
      h('div', { class: 'bill-title retro' }, t.theft.title),
      h('div', { class: 'bill-rule' }),
      h('p', {}, t.theft.text),
      h('div', { class: 'bill-amount retro' }, `-${money(t.amount)}`)),
    h('div', { class: 'row', style: 'margin-top:8px' }, done));
  weekendVeil.replaceChildren(card);
  weekendVeil.classList.add('on');
  centerOnBoard(card);
  tone(220, 0.15); setTimeout(() => tone(165, 0.25), 160);
}

/** The bank's rare rounding incident: a notice on bank letterhead. */
function showGlitch(then: () => void): void {
  const g = report?.glitch;
  if (!g) { then(); return; }
  const done = h('button', { class: 'big', id: 'glitch-done' }, 'Call customer service (hold music)');
  done.addEventListener('click', () => { weekendVeil.classList.remove('on'); then(); });
  const card = h('div', { class: 'weekend-card bill-card', role: 'dialog', 'aria-label': 'Bank notice' },
    h('div', { class: 'bill-paper' },
      h('div', { class: 'bill-title retro' }, 'BANK OF REGRETS: A NOTICE'),
      h('div', { class: 'bill-rule' }),
      h('p', {}, g.line),
      h('div', { class: 'bill-small' }, 'FROM YOUR SAVINGS. WE REGRET THE REGRET.'),
      h('div', { class: 'bill-amount retro' }, `-${money(g.amount)}`)),
    h('div', { class: 'row', style: 'margin-top:8px' }, done));
  weekendVeil.replaceChildren(card);
  weekendVeil.classList.add('on');
  centerOnBoard(card);
  tone(330, 0.12); setTimeout(() => tone(262, 0.2), 140);
}

/** A downturn took your job: a pink slip, with the reminder that your experience stays. */
function showLayoff(then?: () => void): void {
  const l = market?.layoff;
  if (!l) { then?.(); return; }
  showSign({ id: 'layoff', sign: `LAID OFF: ${l.job.toUpperCase()}`, text: `${l.line} The Job Center still has your file.`, button: 'Update my profile to "open to work"', boxed: true }, () => then?.());
}

/** Ryder Di's turn: the rival waves from the middle of the board and brags about the week. */
function showRival(then: () => void): void {
  const r = content.rival;
  if (!r || !state.rival.line) { then(); return; }
  const done = h('button', { class: 'big', id: 'rival-done' }, 'Sure, Ryder');
  const fig = sprite(16, 24, ctx => drawWalker(ctx, 'wave', 0, RIVAL_LOOK), 'rival-fig');
  let f = 0; const timer = window.setInterval(() => { f += 1; drawWalker(fig.getContext('2d')!, 'wave', f, RIVAL_LOOK); }, 260);
  done.addEventListener('click', () => { clearInterval(timer); weekendVeil.classList.remove('on'); then(); });
  const card = h('div', { class: 'weekend-card rival-card', role: 'dialog', 'aria-label': `${r.name}'s week` },
    fig,
    h('div', { class: 'weekend-kicker retro' }, `${r.name.toUpperCase()}'S WEEK`),
    h('p', {}, state.rival.line),
    h('div', { class: 'row', style: 'margin-top:8px' }, done));
  weekendVeil.replaceChildren(card);
  weekendVeil.classList.add('on');
  centerOnBoard(card);
}

/** The weekend card, then the clothes sign and the front page when they apply. */
function afterWeekend(then?: () => void): void {
  const wk = report?.weekend;
  const next = (): void => { weekendVeil.classList.remove('on'); showLottery(() => showGhosted(() => showRent(() => showWardrobe(() => showBill(() => showTheft(() => showGlitch(() => showRival(() => showRentDue(() => { if (market?.event) showNews(market.event, () => showLayoff(then)); else showLayoff(then); }))))))))); };
  if (!wk) { next(); return; }
  // The turn opens on the weekend, like the classic: a banner, whose weekend it was, the story, the bill.
  const done = h('button', { class: 'wow-done', id: 'weekend-done', 'aria-label': `On to week ${state.week}` }, 'DONE');
  done.addEventListener('click', next);
  const spent = wk.money < 0 ? `You spent ${money(-wk.money)}.` : wk.money > 0 ? `You somehow made ${money(wk.money)}.` : 'It cost nothing. Suspicious.';
  const who = multi() ? nameOf(charId) : (me()?.name ?? 'You');
  const card = h('div', { class: 'weekend-card wow-card', role: 'dialog', 'aria-label': 'Your weekend' },
    h('div', { class: 'wow-banner' }, h('span', {}, 'Well, That Was a Weekend!')),
    h('div', { class: 'wow-body' },
      h('div', { class: 'wow-who' }, who),
      h('p', { class: 'wow-story' }, wk.text),
      h('div', { class: `wow-spent${wk.money < 0 ? ' down' : ''}` }, spent)),
    done);
  weekendVeil.replaceChildren(card);
  weekendVeil.classList.add('on');
  centerOnBoard(card);
  tone(440, 0.08); setTimeout(() => tone(554, 0.1), 90);
}

/** The front page for big news, 1 to 3 times a game. */
function showNews(ev: MarketEvent | string, then?: () => void): void {
  const headline = typeof ev === 'string' ? ev : ev.news;
  const extra = typeof ev !== 'string';
  const done = h('button', { class: 'big', id: 'news-done' }, 'Done');
  done.addEventListener('click', () => { newsVeil.classList.remove('on'); then?.(); });
  tone(330, 0.12); setTimeout(() => tone(262, 0.2), 130);
  const filler = () => h('div', { class: 'news-col' }, ...Array.from({ length: 7 }, (_, i) => h('i', { style: `width:${70 + ((i * 37) % 30)}%` })));
  const paper = h('div', { class: 'newspaper', role: 'dialog', 'aria-label': extra ? 'Breaking news' : 'Newspaper' },
    h('div', { class: 'news-mast' }, 'The Daily Scroll'),
    h('div', { class: 'news-dateline' }, `WEEK ${state.week} · ${extra ? 'EXTRA! EXTRA!' : 'MORNING EDITION'} · STILL FREE ONLINE, SOMEHOW`),
    h('div', { class: 'news-head retro' }, headline),
    h('div', { class: 'news-cols' }, filler(), filler(), filler()),
    h('div', { class: 'row', style: 'margin-top:10px' }, done));
  newsVeil.replaceChildren(paper);
  newsVeil.classList.add('on');
  centerOnBoard(paper);
}

// ---- Week summary and end ------------------------------------------------------------
/** Where Ryder's car was before the weekend, so it can drive to his new stop. */
let rivalFrom = -1;

/** The week number across chapters: the race has no deadline, so it just keeps counting. */
function weekNo(s: State = state): number {
  return (s.chapter - 1) * tuning.weeksPerGame + s.week;
}

/** True once someone has reached 100% (or Ryder has): the race is decided for everyone. */
let raceOver = false;

function onEndWeek(): void {
  if (moving) return;
  panelOpen = false; lastResult = null;
  report = endWeek(state, tuning, pickWeekend(content, rng), content.bank, pickSurprise(state, content, tuning, rng), pickTheft(state, content, rng), content, pickGlitch(state, content, tuning, rng));
  market = report.over ? undefined : advanceMarket(state, content, rng);
  rivalFrom = state.rival.at ? slotOf(state.rival.at) : -1;
  if (!report.over) {
    rollHiring(state, content, rng);
    if (!multi()) {
      rivalWeek(state, content, rng, tuning.rivalPace);
      // Ryder crossed the line first: the race is his.
      if (rivalFinished(state)) { state.over = true; report.over = true; report.rivalWon = true; market = undefined; }
    }
  }
  if (report.raceWon || report.rivalWon) raceOver = true;
  tone(392, 0.1); tone(330, 0.14);
  renderSummary();
  show('summary');
}

/** Pass-and-play: hand the screen to the next player still living their life. */
function passOn(): void {
  const n = players.length;
  let j = cur;
  for (let k = 1; k <= n; k++) { const i = (cur + k) % n; if (!players[i].state.over) { j = i; break; } }
  if (players[j].state.over) { renderEnd(); show('end'); return; }
  if (j === cur) return;
  cur = j; state = players[j].state; charId = players[j].charId;
  shownStats = null; report = null; market = undefined; lastResult = null; panelOpen = false;
  buildBoard(); startBlink(); show('board');
  const c = me();
  const go = h('button', { class: 'big', id: 'pass-go' }, `I'm ${nameOf(charId)}. Let's go`);
  go.addEventListener('click', () => weekendVeil.classList.remove('on'));
  const card = h('div', { class: 'weekend-card pass-card', role: 'dialog', 'aria-label': 'Pass the screen' },
    c ? sprite(48, 48, ctx => drawPortrait(ctx, c, 'happy'), 'pass-face') : '',
    h('div', { class: 'weekend-title retro' }, `PASS TO ${nameOf(charId).toUpperCase()}`),
    h('p', {}, `Week ${state.week}. No peeking at anyone else's bank account.`),
    h('div', { class: 'row', style: 'margin-top:8px' }, go));
  weekendVeil.replaceChildren(card);
  weekendVeil.classList.add('on');
  centerOnBoard(card);
  tone(523, 0.08); setTimeout(() => tone(659, 0.1), 90);
}

function renderSummary(): void {
  if (!report) return;
  const allOver = players.every(p => p.state.over);
  const label = report.raceWon ? (multi() ? 'See the final standings' : 'See how your life turned out')
    : report.rivalWon ? 'See who won'
    : report.chapterEnd ? (multi() ? (allOver ? `On to chapter ${state.chapter + 1}` : 'Pass it on') : 'Quarterly review time')
    : `Start week ${state.week}`;
  const next = h('button', { class: 'big', id: 'next-week' }, label);
  next.addEventListener('click', () => {
    if (raceOver) { for (const pl of players) pl.state.over = true; renderEnd(); show('end'); return; }
    if (report?.chapterEnd && multi()) {
      // Pass-and-play skips the review mid-race: once everyone has finished the chapter, the next one starts.
      if (!allOver) { passOn(); return; }
      for (const pl of players) { continueLife(pl.state, tuning, content, rng); rollHiring(pl.state, content, rng); }
      flashTicker(`CHAPTER ${state.chapter}: The race goes on.`);
      passOn(); return;
    }
    if (report?.over) { renderEnd(); show('end'); }
    else {
      renderHud(); show('board'); placeCar(slotOf(state.at), false);
      if (state.rival.at) driveRival(rivalFrom, slotOf(state.rival.at));
      afterWeekend(multi() ? passOn : undefined);
    }
  });
  const face = me();
  const sumSheet = h('div', { class: 'sheet summary-sheet', role: 'dialog', 'aria-label': 'Week summary' },
    face ? sprite(48, 48, ctx => drawPortrait(ctx, face, report!.mood && /glow|good/.test(report!.mood.word) ? 'happy' : report!.mood && /run|empty|frazz/.test(report!.mood.word) ? 'wince' : 'idle'), 'summary-face') : '',
    h('h2', { class: 'retro', style: 'margin:0' }, multi() ? `${nameOf(charId).toUpperCase()}'S WEEK ${report.week} IS OVER` : `WEEK ${report.week} IS OVER`),
    report.mood ? h('p', { class: 'mood-line', 'data-testid': 'mood' }, report.mood.line.split(report.mood.word)[0], h('b', {}, report.mood.word), report.mood.line.split(report.mood.word)[1] ?? '') : '',
    h('p', { class: 'summary-story' }, ...report.lines.flatMap(l => {
      const text = /[.!?"]$/.test(l.label) ? l.label : `${l.label}.`;
      const cash = l.money ? h('span', { class: `story-cash ${l.money < 0 ? 'down' : 'up'}` }, ` (${l.money < 0 ? '−' : '+'}${money(Math.abs(l.money))})`) : '';
      return [h('span', {}, text), cash, ' '];
    })),
    market && Object.values(state.shares).some(n => n > 0) ? h('div', { class: 'result market', style: 'margin:0 0 10px' }, h('b', {}, 'Your stocks over the weekend'),
      h('div', { class: 'tags' }, ...market.moves.filter(m => (state.shares[m.ticker] ?? 0) > 0).map(m => h('span', { class: `tag ${m.to > m.from ? 'up' : m.to < m.from ? 'down' : ''}` }, `${m.ticker} $${m.from}→$${m.to}`)))) : '',
    h('p', { style: 'margin:0 0 10px;font-size:14px' }, `Money now: ${money(state.money)}.`),
    h('div', { class: 'row' }, next));
  summaryVeil.replaceChildren(sumSheet);
  requestAnimationFrame(() => inMiddle(sumSheet));
}

/** The podium: the winner stands on it under stars; the other one has a sore-loser moment. */
function podium(): HTMLElement {
  const rival = content.rival!;
  const youWin = state.won || goalProgress(state, tuning).value >= rivalProgress(state);
  const stand = (who: 'you' | 'rival', top: boolean): HTMLElement => h('div', { class: `pod-spot${top ? ' top' : ''}` },
    sprite(16, 24, ctx => drawWalker(ctx, top ? 'wave' : 'crouch', 0, who === 'rival' ? RIVAL_LOOK : myLook()), `pod-person${top ? '' : ' sulk'}`),
    top ? h('div', { class: 'pod-block retro' }, 'WINNER') : h('div', { class: 'pod-floor' }),
    h('div', { class: 'pod-name' }, who === 'you' ? (me()?.name ?? 'You') : rival.name));
  return h('div', { class: 'podium-scene' },
    h('div', { class: 'stars' }, ...Array.from({ length: 7 }, (_, i) => h('i', { style: `left:${8 + i * 13}%;animation-delay:${i * 0.17}s` }, '★'))),
    h('div', { class: 'pod-row' }, youWin ? stand('you', true) : stand('rival', true), youWin ? stand('rival', false) : stand('you', false)),
    h('p', { class: 'pod-quote' }, youWin ? `${rival.name}: ${rival.sore_loser}` : `${rival.name}: ${rival.smug_winner}`));
}

/** The end of a chapter: a satirical quarterly performance review of your life, then keep going or start over. */
function renderEnd(): void {
  const rv = lifeReview(state, content, tuning);
  const cont = h('button', { class: 'big', id: 'continue-life', style: 'flex:none;width:min(360px,100%)' }, 'Keep racing');
  cont.addEventListener('click', () => {
    continueLife(state, tuning, content, rng);
    rollHiring(state, content, rng);
    report = null; lastResult = null;
    show('board'); placeCar(slotOf(state.at), false); renderHud();
    flashTicker(`CHAPTER ${state.chapter}: The economy has not improved.`);
  });
  const again = h('button', { class: raceOver ? 'big' : 'big alt', id: 'again', style: 'flex:none;width:min(360px,100%)' }, 'Start a new life');
  again.addEventListener('click', () => { playerCount = players.length; raceOver = false; renderSetup(); show('setup'); });
  const rivalWon = raceOver && !players.some(p => p.state.won);
  const title = state.won ? '100%. You have it all. Allegedly.'
    : rivalWon ? `${content.rival?.name ?? 'Your rival'} got there first.`
    : raceOver ? 'Someone else got there first.'
    : "Congratulations. You're a Person.";
  const sub = raceOver ? `${weekNo()} weeks of questionable financial and personal decisions.`
    : `${tuning.weeksPerGame} weeks down, and nobody has it all yet. The race goes on.`;
  // Pass-and-play: everyone's standing, then each player's own review.
  const pctOf = (s: State): number => { const g = goalProgress(s, tuning); return Math.max(0, Math.min(100, Math.round((g.value / g.target) * 100))); };
  const table = multi() ? h('table', { class: 'standings', 'data-testid': 'standings' },
    h('tr', {}, h('th', {}, ''), h('th', {}, 'Player'), h('th', {}, 'Goals'), h('th', {}, 'Net worth')),
    ...[...players].sort((a, b) => Number(b.state.won) - Number(a.state.won) || pctOf(b.state) - pctOf(a.state)).map((p, i) => h('tr', {}, h('td', {}, i === 0 ? '🏆' : String(i + 1)), h('td', {}, nameOf(p.charId)), h('td', {}, `${pctOf(p.state)}%`), h('td', {}, money(netWorth(p.state)))))) : '';
  const others = multi() ? players.map((p, i) => {
    if (i === cur) return '';
    const b = h('button', { class: 'big alt', style: 'flex:none;width:min(360px,100%)' }, `See ${nameOf(p.charId)}'s review`);
    b.addEventListener('click', () => { cur = i; state = p.state; charId = p.charId; renderEnd(); });
    return b;
  }) : [];
  endEl.replaceChildren(
    h('div', { class: 'review', 'data-testid': 'life-review' },
      h('div', { class: 'review-kicker retro' }, `FAST FORWARD · ${raceOver ? 'FINAL LIFE REVIEW' : 'QUARTERLY LIFE REVIEW'} · CHAPTER ${state.chapter}${multi() ? ` · ${nameOf(charId).toUpperCase()}` : ''}`),
      h('h1', { class: 'retro' }, title),
      h('p', { class: 'review-sub' }, sub),
      raceOver && !multi() && content.rival ? podium() : '',
      h('div', { class: 'review-grades' }, ...rv.grades.map(g => h('div', { class: 'review-row' }, h('span', {}, g.label), h('b', {}, g.text)))),
      h('div', { class: 'review-award' }, h('div', { class: 'review-trophy' }, '🏆'), h('b', {}, rv.award.title), h('p', {}, rv.award.why)),
      h('div', { class: 'review-traits' }, h('span', {}, 'Your personality this chapter:'), ...rv.traits.map(t => h('i', {}, t))),
      h('div', { class: 'verdict' }, ...verdict(state, tuning).map(t => h('p', {}, t)))),
    ...(multi() ? [...others, again] : raceOver ? [again] : [cont, again]));
  if (table) endEl.prepend(h('h2', { class: 'retro', style: 'color:#fff;margin:12px 0 0' }, 'FINAL STANDINGS'), table);
}

// ---- Hook for the checks ---------------------------------------------------------------
install({
  get scene() { return scene; },
  get state() { return state; },
  press(code) { if (scene === 'setup' && (code === 'Enter' || code === 'Space')) startGame({ ...targets }); },
  hold() { /* turn-based: nothing is held */ },
  step() { /* turn-based: nothing runs between taps */ },
});

addEventListener('resize', () => { if (boardGrid) { placeCar(slotOf(state.at), false); renderHud(); } });

renderSetup();
const asked = params.get('scene');
if (asked === 'board') startGame({ ...targets });
else show('setup');
