// The page: screens, board, dashboard, panels and sound. The rules are in
// game/rules.ts; what the checks drive is in hook.ts. Plain DOM and Canvas 2D,
// no library. Implements production/prototype-scope.md.

import './style.css';
import config from '../data/config.json';
import data from '../data/board_stops.json';
import {
  ACTIVE_STATS, act, actionsAt, blocker, degreeUnlocked, pickWeekend, crisisStats, endWeek, goalProgress, makeRng, netWorth, newState, preview, shiftPay,
  stopById, travel, tuningFrom, verdict, type Action, type Content, type GoalId, type StatKey, type State, type WeekReport,
} from './game/rules';
import { audioContext, install, params, seedFrom } from './hook';
import { drawBuilding, drawCar, drawClock } from './sprites';

// ---- Data -------------------------------------------------------------------------------
const tuning = tuningFrom(config);
const content = data as unknown as Content & { board: string[]; headlines: string[] };
const STAT_NAMES: Record<StatKey, string> = {
  career: 'Career', education: 'Education', health: 'Health', happiness: 'Happiness',
  relationships: 'Love', influence: 'Clout',
};
const GOALS: Record<GoalId, { name: string; blurb: string }> = {
  rich: { name: 'Get Rich', blurb: `Reach a net worth of $${tuning.goalRichTarget}. Money can't buy happiness, but it can pay rent.` },
  brain: { name: 'Big Brain', blurb: `Reach Education ${tuning.goalBrainTarget}. Become the most credentialed person at every party.` },
};

// ---- State ------------------------------------------------------------------------------
let scene = 'setup';
let state: State = newState(tuning);
let rng = makeRng(seedFrom(config.seed));
let panelOpen = false;
let lastResult: { text: string; money: number; effects: Partial<Record<StatKey, number>> } | null = null;
let report: WeekReport | null = null;
let moving = false;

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
const panelVeil = h('div', { class: 'veil', id: 'panel' });
const summaryVeil = h('div', { class: 'veil', id: 'summary' });
app.append(setupEl, boardEl, endEl, panelVeil, summaryVeil);

function show(name: string): void {
  scene = name;
  for (const [n, el] of [['setup', setupEl], ['board', boardEl], ['end', endEl]] as const) el.classList.toggle('on', n === name || (name === 'summary' && n === 'board'));
  summaryVeil.classList.toggle('on', name === 'summary');
  panelVeil.classList.toggle('on', name === 'board' && panelOpen);
}

function renderSetup(): void {
  setupEl.replaceChildren(
    sprite(16, 10, drawCar, 'setup-car'),
    h('h1', { class: 'retro' }, 'FAST FORWARD'),
    h('p', {}, `You have ${tuning.weeksPerGame} weeks and ${tuning.turnsPerWeek} turns a week to get your life together. Every trip costs a turn. Rent is due every week. Choose your life goal:`),
    ...(Object.keys(GOALS) as GoalId[]).map(id => {
      const b = h('button', { class: 'goal-btn', 'data-goal': id }, h('b', {}, GOALS[id].name), GOALS[id].blurb);
      b.addEventListener('click', () => startGame(id));
      return b;
    }),
    h('p', { style: 'font-size:12px;opacity:.7' }, 'Prototype: 8 of 16 stops are open. Placeholder art.'),
  );
}

function startGame(goal: GoalId): void {
  rng = makeRng(seedFrom(config.seed));
  state = newState(tuning, goal);
  panelOpen = false; lastResult = null; report = null;
  tone(523); tone(784, 0.12);
  buildBoard();
  show('board');
  placeCar(slotOf(state.at), false);
}

// ---- Board ------------------------------------------------------------------------------
let boardGrid: HTMLDivElement, carEl: HTMLCanvasElement, dashEl: HTMLDivElement, belowEl: HTMLDivElement;
const stopEls: HTMLButtonElement[] = [];

/** Grid row and column (1-based) of perimeter slot i, clockwise from the top-left. */
function cellOf(i: number): [number, number] {
  if (i <= 4) return [1, i + 1];
  if (i <= 7) return [i - 3, 5];
  if (i <= 12) return [5, 13 - i];
  return [17 - i, 1];
}

function buildBoard(): void {
  boardGrid = h('div', { class: 'board' });
  boardGrid.append(h('div', { class: 'road' }));
  stopEls.length = 0;
  content.board.forEach((slot, i) => {
    const [r, c] = cellOf(i);
    const lot = slot.startsWith('lot:');
    const stop = lot ? null : stopById(content, slot);
    const name = lot ? slot.slice(4) : stop!.short;
    const el = h('button', { class: `stop${lot ? ' lot' : ''}`, style: `grid-row:${r};grid-column:${c}`, 'data-stop': slot, 'aria-label': lot ? `${name}, coming soon` : stop!.name },
      sprite(20, 20, ctx => drawBuilding(ctx, lot ? 'lot' : stop!.sprite, lot ? '#555' : stop!.colors[0], lot ? '#888' : stop!.colors[1], lot)),
      h('span', {}, name));
    if (!lot) el.addEventListener('click', () => onStop(slot));
    stopEls.push(el);
    boardGrid.append(el);
  });
  dashEl = h('div', { class: 'dash' });
  carEl = sprite(16, 10, drawCar, 'car');
  boardGrid.append(dashEl, carEl);
  belowEl = h('div', { class: 'below' });
  boardEl.replaceChildren(boardGrid, belowEl);
  placeCar(slotOf(state.at), false);
  renderHud();
}

const slotOf = (id: string): number => content.board.indexOf(id);

/** Puts the car on the road beside slot i. */
function placeCar(i: number, animate: boolean): void {
  const [r, c] = cellOf(i);
  const cell = boardGrid.clientWidth / 5;
  let x = (c - 0.5) * cell, y = (r - 0.5) * cell;
  const pull = cell * 0.48;
  if (r === 1) y += pull; else if (r === 5) y -= pull;
  if (c === 1) x += pull; else if (c === 5) x -= pull;
  carEl.style.transition = animate ? '' : 'none';
  carEl.style.left = `${x}px`; carEl.style.top = `${y}px`;
}

/** Drives slot by slot the short way round, then calls done. */
function driveTo(from: number, to: number, done: () => void): void {
  const n = content.board.length;
  const fwd = (to - from + n) % n, back = (from - to + n) % n;
  const dir = fwd <= back ? 1 : -1, steps = Math.min(fwd, back);
  carEl.classList.toggle('flip', dir < 0);
  if (params.get('manual') === '1' || steps === 0) { placeCar(to, false); done(); return; }
  moving = true;
  let k = 0;
  const hop = (): void => {
    k += 1;
    placeCar((from + dir * k + n) % n, true);
    tone(220 + k * 20, 0.04, 'triangle');
    if (k < steps) setTimeout(hop, 140); else setTimeout(() => { moving = false; done(); }, 150);
  };
  hop();
}

function onStop(id: string): void {
  if (moving || state.over) return;
  if (state.at === id) { openPanel(); return; }
  const from = slotOf(state.at);
  const out = travel(state, id);
  if (!out.ok) { flashTicker(out.reason ?? ''); tone(110, 0.15); return; }
  lastResult = null;
  renderHud();
  driveTo(from, slotOf(id), () => { openPanel(); });
}

function renderHud(): void {
  stopEls.forEach(el => el.classList.toggle('here', el.dataset.stop === state.at));
  const g = goalProgress(state, tuning);
  const pct = Math.max(0, Math.min(100, (g.value / g.target) * 100));
  const goalText = state.goal === 'rich' ? money(g.value) : String(g.value);
  const targetText = state.goal === 'rich' ? money(g.target) : String(g.target);
  dashEl.replaceChildren(
    h('div', {},
      h('div', { class: 'goal-name' }, `Goal: ${GOALS[state.goal].name}`),
      h('div', { class: 'goal-value', 'data-testid': 'goal-value' }, goalText),
      h('div', { class: 'goal-target' }, `${state.goal === 'rich' ? 'net worth' : 'education'} of ${targetText}`),
      h('div', { class: 'bar' }, h('i', { style: `width:${pct}%` }))),
    h('div', { class: 'clock-row' },
      sprite(32, 32, ctx => drawClock(ctx, tuning.turnsPerWeek, state.turnsLeft), 'clock'),
      h('div', { class: 'turns', 'data-testid': 'turns' }, String(state.turnsLeft), h('small', {}, 'turns left'))),
    h('div', { class: 'week retro' }, `WEEK ${state.week} OF ${tuning.weeksPerGame}`),
  );

  const crisis = crisisStats(state, tuning);
  const chips: HTMLElement[] = [
    h('div', { class: `chip${state.goal === 'rich' ? ' goal' : ''}` }, 'Money', h('b', { 'data-testid': 'money' }, money(state.money))),
  ];
  for (const k of ['education', 'career', 'health', 'happiness'] as StatKey[]) {
    const goal = state.goal === 'brain' && k === 'education';
    chips.push(h('div', { class: `chip${goal ? ' goal' : ''}${crisis.includes(k) ? ' crisis' : ''}` }, STAT_NAMES[k], h('b', {}, String(state.stats[k]))));
  }
  chips.push(h('div', { class: 'chip' }, 'Job', h('b', { style: 'font-size:11px' }, state.job ? content.jobs[state.job.id].rungs[state.job.rung].title : 'None')));
  const fit = content.outfits[state.outfit];
  chips.push(h('div', { class: 'chip', title: fit.detail }, 'Outfit', h('b', { style: 'font-size:11px' }, state.outfit === 'comfy' ? fit.name : `${fit.name} (${state.outfitWeeksLeft} wk)`)));
  for (const k of ['relationships'] as StatKey[]) {
    chips.push(h('div', { class: 'chip soon', title: 'Coming soon' }, STAT_NAMES[k], h('b', {}, 'soon')));
  }
  const endBtn = h('button', { class: 'big', id: 'end-week' }, state.turnsLeft === 0 ? 'End week (no turns left)' : `End week (${state.turnsLeft} unused)`);
  endBtn.addEventListener('click', onEndWeek);
  const muteBtn = h('button', { class: 'big alt', 'aria-label': muted ? 'Sound off' : 'Sound on' }, muted ? '🔇' : '🔊');
  muteBtn.addEventListener('click', () => { muted = !muted; renderHud(); });
  belowEl.replaceChildren(
    h('div', { class: 'stats' }, ...chips),
    h('div', { class: 'ticker retro', id: 'ticker' }, `NEWS: ${content.headlines[(state.week - 1) % content.headlines.length]}`),
    h('div', { class: 'row' }, endBtn, muteBtn),
    state.debt > 0 ? h('div', { class: 'chip crisis' }, `You owe $${state.debt} in back rent. It comes out first next week.`) : '',
  );
}

function flashTicker(text: string): void {
  const t = document.getElementById('ticker');
  if (t) t.textContent = text;
}

// ---- Location panel -------------------------------------------------------------------
function openPanel(): void { panelOpen = true; renderPanel(); show('board'); }
function closePanel(): void { panelOpen = false; lastResult = null; show('board'); }
panelVeil.addEventListener('click', e => { if (e.target === panelVeil) closePanel(); });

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
  if (stop.id === 'econonest') meta.push(h('span', {}, `Rent: $${tuning.rent}/week, charged at week's end`));
  const actions = actionsAt(state, content, stop.id).map(a => actionButton(a));
  const body: (Node | string)[] = [
    h('div', { class: 'sheet-head' },
      sprite(20, 20, ctx => drawBuilding(ctx, stop.sprite, stop.colors[0], stop.colors[1])),
      h('div', {}, h('h2', {}, stop.name), h('p', {}, `"${stop.flavor}"`)), close),
    h('div', { class: 'sheet-meta' }, ...meta),
    h('div', { class: 'actions' }, ...actions, ...lockedDegrees(stop.id)),
  ];
  if (lastResult) {
    body.push(h('div', { class: 'result', 'data-testid': 'result' }, lastResult.text, h('div', { class: 'tags' }, ...effectTags(lastResult.money, lastResult.effects))));
  }
  panelVeil.replaceChildren(h('div', { class: 'sheet', role: 'dialog', 'aria-label': stop.name }, ...body));
}

/** The University's locked degrees, so the player can see the tree ahead. */
function lockedDegrees(stopId: string): HTMLElement[] {
  if (stopId !== 'university') return [];
  return Object.values(content.degrees)
    .filter(dg => !degreeUnlocked(state, dg))
    .map(dg => h('div', { class: 'locked' }, '🔒 ', h('b', {}, dg.name), ` (${dg.track}). Needs a diploma: ${dg.requires.map(r => content.degrees[r].short).join(' or ')}.`));
}

function actionButton(a: Action): HTMLButtonElement {
  const why = blocker(state, content, tuning, a);
  const p = preview(state, content, tuning, a);
  let label = a.label;
  if (a.shift && state.job?.id === a.shift) label = `${a.label} as ${content.jobs[a.shift].rungs[state.job.rung].title}`;
  if (a.promote && state.job?.id === a.promote) {
    const next = content.jobs[a.promote].rungs[state.job.rung + 1];
    if (next) label = `${a.label} to ${next.title} ($${next.pay}/shift)`;
  }
  const tags = [h('span', { class: 'tag time' }, `${a.turns} turn${a.turns === 1 ? '' : 's'}`), ...effectTags(p.money, p.effects)];
  if (a.shift && state.job?.id === a.shift && shiftPay(state, content, tuning) < content.jobs[a.shift].rungs[state.job.rung].pay) {
    tags.push(h('span', { class: 'tag down' }, 'Low health: pay cut'));
  }
  if (a.degree) {
    const deg = content.degrees[a.degree];
    if (deg.loan) tags.push(h('span', { class: 'tag down' }, `+$${deg.cost} student loan`));
    if (deg.distraction) tags.push(h('span', { class: 'tag' }, `${Math.round(deg.distraction * 100)}% doomscroll risk`));
    tags.push(h('span', { class: 'tag note' }, `${deg.track}: ${deg.blurb}`));
  }
  if (a.outfit) tags.push(h('span', { class: 'tag' }, `In style for ${tuning.outfitWeeks} weeks`));
  if (a.lottery) tags.push(h('span', { class: 'tag' }, `${Math.round(a.lottery.chance * 100)}% chance of $${a.lottery.prize}`));
  if (a.feeds) tags.push(h('span', { class: 'tag up' }, state.ateThisWeek ? 'Fed this week ✓' : 'Counts as food'));
  const b = h('button', { class: 'action', 'data-action': a.id }, h('div', { class: 'label' }, label), h('div', { class: 'tags' }, ...tags));
  if (why) { b.disabled = true; b.append(h('div', { class: 'why' }, why)); }
  b.addEventListener('click', () => doAction(a.id));
  return b;
}

function doAction(id: string): void {
  const out = act(state, content, tuning, id, rng);
  if (!out.ok) { tone(110, 0.15); return; }
  tone(660, 0.06); tone(880, 0.08);
  lastResult = { text: out.message, money: out.money, effects: out.effects };
  renderHud(); renderPanel();
  if (out.diploma) showDiploma(out.diploma);
}

const diplomaVeil = h('div', { class: 'veil diploma-veil', id: 'diploma' });
app.append(diplomaVeil);

/** The diploma moment: a parchment certificate, what it unlocks, and a Done button. */
function showDiploma(id: string): void {
  const deg = content.degrees[id];
  const unlocks = Object.entries(content.degrees).filter(([, d]) => d.requires.includes(id)).map(([, d]) => d.name);
  const jobs = Object.values(content.jobs).flatMap(j => j.rungs.filter(r => r.needs?.degree?.includes(id)).map(r => `${r.title} ($${r.pay}/shift)`));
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

// ---- Week summary and end ------------------------------------------------------------
function onEndWeek(): void {
  if (moving) return;
  panelOpen = false; lastResult = null;
  report = endWeek(state, tuning, pickWeekend(content, rng));
  tone(392, 0.1); tone(330, 0.14);
  renderSummary();
  show('summary');
}

function renderSummary(): void {
  if (!report) return;
  const next = h('button', { class: 'big', id: 'next-week' }, report.over ? 'See how your life turned out' : `Start week ${state.week}`);
  next.addEventListener('click', () => {
    if (report?.over) { renderEnd(); show('end'); }
    else { renderHud(); show('board'); placeCar(slotOf(state.at), false); }
  });
  summaryVeil.replaceChildren(h('div', { class: 'sheet', role: 'dialog', 'aria-label': 'Week summary' },
    h('h2', { class: 'retro', style: 'margin:0' }, `WEEK ${report.week} IS OVER`),
    h('ul', { class: 'summary-lines' }, ...report.lines.map(l => h('li', {}, l.label, h('div', { class: 'tags' }, ...effectTags(l.money ?? 0, l.effects ?? {}))))),
    report.weekend ? h('div', { class: 'result', style: 'margin:0 0 10px' }, h('b', {}, 'Your weekend: '), report.weekend.text,
      h('div', { class: 'tags' }, ...effectTags(report.weekend.money, report.weekend.effects))) : '',
    h('p', { style: 'margin:0 0 10px;font-size:14px' }, `Money now: ${money(state.money)}. ${GOALS[state.goal].name}: ${state.goal === 'rich' ? money(netWorth(state)) : state.stats.education} of ${state.goal === 'rich' ? money(tuning.goalRichTarget) : tuning.goalBrainTarget}.`),
    h('div', { class: 'row' }, next)));
}

function renderEnd(): void {
  const again = h('button', { class: 'big', id: 'again', style: 'flex:none;width:min(360px,100%)' }, 'Live another life');
  again.addEventListener('click', () => { renderSetup(); show('setup'); });
  endEl.replaceChildren(
    h('h1', { class: 'retro' }, state.won ? 'YOU MADE IT' : 'LIFE REVIEW'),
    h('div', { style: 'font-weight:700' }, state.won ? `Goal reached: ${GOALS[state.goal].name}` : `Goal not reached: ${GOALS[state.goal].name}`),
    h('div', { class: 'verdict' }, ...verdict(state, tuning).map(t => h('p', {}, t))),
    h('div', { class: 'stats' },
      h('div', { class: 'chip' }, 'Money', h('b', {}, money(state.money))),
      ...ACTIVE_STATS.map(k => h('div', { class: 'chip' }, STAT_NAMES[k], h('b', {}, String(state.stats[k]))))),
    again);
}

// ---- Hook for the checks ---------------------------------------------------------------
install({
  get scene() { return scene; },
  get state() { return state; },
  press(code) { if (scene === 'setup' && (code === 'Enter' || code === 'Space')) startGame('rich'); },
  hold() { /* turn-based: nothing is held */ },
  step() { /* turn-based: nothing runs between taps */ },
});

addEventListener('resize', () => { if (boardGrid) placeCar(slotOf(state.at), false); });

renderSetup();
const asked = params.get('scene');
if (asked === 'board') startGame((params.get('goal') as GoalId) || 'rich');
else show('setup');
