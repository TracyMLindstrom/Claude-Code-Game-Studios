// Economy balance: a steady, sensible player should be able to keep up.
// Plays whole games with simple strategies across many seeds and checks the money curve.
// Design: Tracy's feedback 2026-12-09 ("I feel like I'm falling behind quickly").
import { describe, expect, it } from 'vitest';
import config from '../../data/config.json';
import stops from '../../data/board_stops.json';
import {
  act, actionsAt, blocker, endWeek, makeRng, newState, pickSurprise, pickTheft, pickWeekend, rollHiring, travel, travelCost, tuningFrom,
  type Content, type State, type Tuning,
} from '../../src/game/rules';

const CONTENT = stops as unknown as Content;
const TUNING = tuningFrom(config);

/** How the simulated player spends a week. */
export interface Strategy {
  /** Rest at home this many times a week (2 turns each). */
  rests: number;
  /** Take a class at the University each week (first open degree). */
  school: boolean;
  /** Only take this job (otherwise the best-paying open entry job). */
  job?: string;
  /** Changes the starting state, e.g. a bad start. */
  setup?: (s: State) => void;
}

/** Works every spare turn and nothing else. */
export const GRINDER: Strategy = { rests: 0, school: false };
/** A sensible life: one rest and one class a week, the rest at work. */
export const BALANCED: Strategy = { rests: 1, school: true };

/** One simulated game: cash curve, rent shortfalls, ending net worth and health. */
export interface GameResult { cash: number[]; short: number; net: number; health: number; happiness: number }

/** Plays one full game with a strategy; content and tuning default to the shipped data. */
export function playGame(seed: number, strat: Strategy, content: Content = CONTENT, tuning: Tuning = TUNING): GameResult {
  const rng = makeRng(seed);
  const s = newState(tuning);
  strat.setup?.(s);
  const go = (to: string): boolean => s.at === to || travel(s, to, travelCost(content.board, s.at, to, tuning.slotsPerTurn)).ok;
  const tryAct = (id: string): boolean => {
    const a = actionsAt(s, content, s.at).find(x => x.id === id);
    return !!a && !blocker(s, content, tuning, a) && act(s, content, tuning, id, rng).ok;
  };
  const week = (): void => {
    // A dress-coded job needs the outfit first (Thrifty Mart sells Tech Bro).
    const dress = strat.job ? content.jobs[strat.job].rungs[s.job?.rung ?? 0].dress : undefined;
    if (dress === 'biz' && content.outfits[s.outfit].rank < content.outfits.biz.rank && go('thrifty_mart')) tryAct('buy_biz');
    // No job yet, or a stepping-stone job while the wanted one needs experience first.
    if ((!s.job || (strat.job && s.job.id !== strat.job)) && go('employment')) {
      const open = actionsAt(s, content, 'employment').filter(a => a.apply !== undefined && !blocker(s, content, tuning, a));
      const wanted = open.filter(a => !strat.job || a.apply === strat.job);
      const applies = wanted.length ? wanted : s.job ? [] : open;
      applies.sort((a, b) => content.jobs[b.apply!].rungs[b.rung ?? 0].pay - content.jobs[a.apply!].rungs[a.rung ?? 0].pay);
      if (applies[0]) act(s, content, tuning, applies[0].id, rng);
    }
    if ((s.outfit === 'box' || s.outfitWeeksLeft <= 1) && go('thrifty_mart')) tryAct(dress === 'biz' ? 'buy_biz' : 'buy_comfy');
    if (!s.ateThisWeek && !s.pantry && go('kwick_buy')) { if (!(s.money > 250 && tryAct('groceries_4'))) tryAct('groceries'); }
    if (strat.school && go('university')) {
      const cls = actionsAt(s, content, 'university').find(a => !blocker(s, content, tuning, a) && (a.degree || a.enroll));
      if (cls) {
        tryAct(cls.id);
        const next = cls.enroll ? actionsAt(s, content, 'university').find(a => a.degree === cls.enroll) : undefined;
        if (next) tryAct(next.id);
      }
    }
    if (s.job && go(content.jobs[s.job.id].employer)) {
      tryAct('promote');
      // Leave room to get home and rest, if this player rests.
      const reserve = strat.rests ? strat.rests * 2 + travelCost(content.board, s.at, s.home, tuning.slotsPerTurn) : 0;
      while (s.turnsLeft - reserve >= 2 && tryAct('shift')) { /* work */ }
    }
    for (let i = 0; i < strat.rests; i++) if (go(s.home)) tryAct('rest');
  };
  rollHiring(s, content, rng);
  const cash: number[] = [];
  let short = 0;
  while (!s.over) {
    week();
    const r = endWeek(s, tuning, pickWeekend(content, rng), content.bank, pickSurprise(s, content, tuning, rng), pickTheft(s, content, rng), content);
    if (r.rentShort) short += 1;
    cash.push(s.money + s.savings - s.debt);
    if (!r.over) rollHiring(s, content, rng);
  }
  return { cash, short, net: s.money + s.savings - s.debt - s.bankLoan, health: s.stats.health, happiness: s.stats.happiness };
}

/** Median of a list of numbers. */
export function median(xs: number[]): number {
  const s = [...xs].sort((a, b) => a - b);
  return s[Math.floor(s.length / 2)];
}

const SEEDS = Array.from({ length: 60 }, (_, i) => 1000 + i);

describe('no free money and no dead buys', () => {
  it('the scratch-off loses money on average (it costs no time, so a winning one would be infinite money)', () => {
    for (const st of CONTENT.stops) for (const a of st.actions) {
      if (a.lottery) expect(a.lottery.chance * a.lottery.prize).toBeLessThan(-(a.money ?? 0));
    }
  });

  it('no gadget is beaten on every count by a cheaper one', () => {
    const items = Object.entries(CONTENT.items ?? {});
    const value = (it: (typeof items)[number][1]): Record<string, number> => ({ turns: it.turns ?? 0, happiness: it.happiness, ...Object.fromEntries(Object.entries(it.weekly ?? {}).map(([k, v]) => [`w_${k}`, v])) });
    for (const [id, a] of items) for (const [other, b] of items) {
      // Decor (no turns, no weekly effect) is bought for how the apartment looks; only gadgets are judged.
      if (id === other || b.price >= a.price || (!a.turns && !a.weekly)) continue;
      const va = value(a), vb = value(b);
      const keys = new Set([...Object.keys(va), ...Object.keys(vb)]);
      const dominated = [...keys].every(k => (vb[k] ?? 0) >= (va[k] ?? 0));
      expect(dominated, `${id} (${a.price}) is beaten on every count by ${other} (${b.price})`).toBe(false);
    }
  });
});

describe('economy balance', () => {
  const balanced = SEEDS.map(seed => playGame(seed, BALANCED));
  const grinder = SEEDS.map(seed => playGame(seed, GRINDER));

  it('a balanced player rarely comes up short on rent', () => {
    expect(balanced.filter(g => g.short > 0).length / balanced.length).toBeLessThanOrEqual(0.15);
  });

  it('a balanced player ends the game ahead of where they started', () => {
    expect(median(balanced.map(g => g.net))).toBeGreaterThan(TUNING.startMoney);
  });

  it('a balanced player has a month of rent saved by mid-game', () => {
    const mid = Math.floor(TUNING.weeksPerGame / 2) - 1;
    expect(median(balanced.map(g => g.cash[mid]))).toBeGreaterThanOrEqual(TUNING.rent);
  });

  it('no job track is obviously best: median earnings stay within 2x of each other', () => {
    const nets = Object.keys(CONTENT.jobs).map(job => median(SEEDS.map(seed => playGame(seed, { ...BALANCED, job }).net)));
    expect(Math.max(...nets) / Math.min(...nets)).toBeLessThan(2);
    expect(Math.min(...nets)).toBeGreaterThan(0);
  });

  it('a broke, sick start can still climb out (no death spiral)', () => {
    const rough = SEEDS.map(seed => playGame(seed, { ...BALANCED, setup: s => { s.money = 0; s.debt = 150; s.stats.health = 30; s.stats.happiness = 30; } }));
    expect(median(rough.map(g => g.net))).toBeGreaterThan(0);
    expect(median(rough.map(g => g.health))).toBeGreaterThan(TUNING.crisisThreshold);
  });

  it('grinding out-earns a balanced life but costs health', () => {
    expect(median(grinder.map(g => g.net))).toBeGreaterThan(median(balanced.map(g => g.net)));
    expect(median(grinder.map(g => g.health))).toBeLessThan(median(balanced.map(g => g.health)));
  });
});
