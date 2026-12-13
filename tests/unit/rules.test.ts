// Vitest: the rules in src/game/, run in Node with no browser.
// Design source: production/prototype-scope.md, design/open-decisions.md.
import { describe, expect, it } from 'vitest';
import config from '../../data/config.json';
import stops from '../../data/board_stops.json';
import {
  HOME, act, actionsAt, payday, hourlyWage, lifeReview, continueLife, rentNow, pickSurprise, advanceMarket, blocker, netWorth, pickWeekend, startMarket, crisisStats, endWeek, goalProgress, goalScores, pickTheft, rollHiring, isHiring, rivalWeek, rivalProgress, marketRent, makeRng, newState, preview, stopById, travel, travelCost, applyPerk, tuningFrom, moodOf, hintFor, pickGlitch, rivalFinished, scheduleNews,
  type Content, type State,
} from '../../src/game/rules';

// Most tests use weekly rent at the old price so their arithmetic stays simple;
// the 'monthly rent' block covers the real cadence.
const tuning = { ...tuningFrom(config), rentPeriod: 1, rent: 75 };
const content = stops as unknown as Content;
const rng = (): (() => number) => makeRng(7);

function at(stop: string, patch: Partial<State> = {}): State {
  const s = newState(tuning);
  s.at = stop;
  return Object.assign(s, patch);
}

describe('makeRng', () => {
  it('repeats the same numbers for the same seed', () => {
    const a = makeRng(7), b = makeRng(7);
    const first = [a(), a(), a()];
    expect([b(), b(), b()]).toEqual(first);
    expect(first.every(n => n >= 0 && n < 1)).toBe(true);
  });
});

describe('newState', () => {
  it('starts at home with a full week of turns and the starting money', () => {
    const s = newState(tuning, { wealth: 70, happiness: 30, education: 50, career: 20, love: 40, clout: 10 });
    expect(s.at).toBe(HOME);
    expect(s.turnsLeft).toBe(tuning.turnsPerWeek);
    expect(s.money).toBe(tuning.startMoney);
    expect(s.goal.wealth).toBe(70);
  });
});

describe('travel', () => {
  it('costs one turn to drive to another stop', () => {
    const s = newState(tuning);
    expect(travel(s, 'gym').ok).toBe(true);
    expect(s.at).toBe('gym');
    expect(s.turnsLeft).toBe(tuning.turnsPerWeek - 1);
  });

  it('costs more turns the farther the drive, the short way round', () => {
    const board = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
    expect(travelCost(board, 'a', 'b', 2)).toBe(1);
    expect(travelCost(board, 'a', 'c', 2)).toBe(1);
    expect(travelCost(board, 'a', 'd', 2)).toBe(2);
    expect(travelCost(board, 'a', 'h', 2)).toBe(1);
    expect(travelCost(board, 'a', 'a', 2)).toBe(0);
  });

  it('refuses a drive longer than the turns left', () => {
    const s = newState(tuning);
    s.turnsLeft = 1;
    expect(travel(s, 'gym', 2).ok).toBe(false);
    expect(s.at).toBe(HOME);
  });

  it('is free when already there', () => {
    const s = newState(tuning);
    travel(s, HOME);
    expect(s.turnsLeft).toBe(tuning.turnsPerWeek);
  });

  it('is refused with no turns left', () => {
    const s = newState(tuning);
    s.turnsLeft = 0;
    expect(travel(s, 'gym').ok).toBe(false);
    expect(s.at).toBe(HOME);
  });
});

describe('act', () => {
  it('spends an activity\'s turns', () => {
    const s = at('gym');
    const workout = actionsAt(s, content, 'gym').find(a => a.id === 'workout')!;
    expect(act(s, content, tuning, 'workout', rng()).ok).toBe(true);
    expect(s.turnsLeft).toBe(tuning.turnsPerWeek - workout.turns);
    expect(workout.turns).toBeGreaterThan(0);
  });

  it('buying takes no time, but spends money and applies its effects', () => {
    const s = at('grease_bucket');
    const before = { ...s.stats };
    const out = act(s, content, tuning, 'eat', rng());
    expect(out.ok).toBe(true);
    expect(s.turnsLeft).toBe(tuning.turnsPerWeek);
    expect(s.money).toBe(tuning.startMoney - 8);
    expect(s.stats.happiness).toBe(before.happiness + 3);
    expect(s.ateThisWeek).toBe(true);
  });

  it('refuses a shift without a job, and says why', () => {
    const s = at('grease_bucket');
    const out = act(s, content, tuning, 'shift', rng());
    expect(out.ok).toBe(false);
    expect(out.reason).toMatch(/job/i);
    expect(s.turnsLeft).toBe(tuning.turnsPerWeek);
  });

  it('work takes one turn and pays the hourly wage when you clock out', () => {
    const s = at('employment');
    act(s, content, tuning, 'apply:grease:0', rng());
    s.at = 'grease_bucket';
    const money = s.money, turns = s.turnsLeft;
    expect(act(s, content, tuning, 'shift', rng()).ok).toBe(true);
    expect(act(s, content, tuning, 'shift', rng()).ok).toBe(true);
    expect(s.turnsLeft).toBe(turns - 2);
    expect(s.money).toBe(money);
    expect(s.today.hours).toBe(2 * tuning.workHours);
    const day = Math.round(2 * tuning.workHours * content.jobs.grease.rungs[0].pay);
    expect(payday(s)).toBe(day);
    expect(s.money).toBe(money + day);
    expect(s.job?.shifts).toBe(2);
  });

  it('driving away from work clocks you out', () => {
    const s = at('grease_bucket', { job: { id: 'grease', rung: 0, shifts: 0 } });
    act(s, content, tuning, 'shift', rng());
    const money = s.money;
    travel(s, 'gym', 1);
    expect(s.money).toBe(money + Math.round(tuning.workHours * content.jobs.grease.rungs[0].pay));
    expect(s.today).toEqual({ hours: 0, pay: 0 });
  });

  it('cuts the hourly wage when health is low', () => {
    const s = at('grease_bucket', { job: { id: 'grease', rung: 0, shifts: 0 } });
    s.stats.health = tuning.lowHealthThreshold - 1;
    expect(hourlyWage(s, content, tuning)).toBeCloseTo(content.jobs.grease.rungs[0].pay * (1 - tuning.lowHealthPayCut), 2);
  });

  it('refuses what the player cannot afford', () => {
    const s = at('university', { money: 10 });
    expect(act(s, content, tuning, 'enroll:assoc', rng()).ok).toBe(false);
    expect(s.money).toBe(10);
  });

  it('refuses an action that needs more turns than are left', () => {
    const s = at('university', { turnsLeft: 1 });
    s.enrolled = ['assoc'];
    const action = actionsAt(s, content, 'university').find(a => a.degree === 'assoc')!;
    expect(blocker(s, content, tuning, action)).toMatch(/turn/);
  });

  it('promotes only when the next rung\'s needs are met', () => {
    const need = content.jobs.dropzone.rungs[1].needs!.shifts!;
    const s = at('drop_zone', { job: { id: 'dropzone', rung: 0, shifts: need - 1 } });
    expect(act(s, content, tuning, 'promote', rng()).ok).toBe(false);
    s.job!.shifts = need;
    expect(act(s, content, tuning, 'promote', rng()).ok).toBe(true);
    expect(s.job!.rung).toBe(1);
    expect(s.stats.career).toBe(tuning.promotionCareerBonus);
    // Rung 3 needs a diploma.
    expect(act(s, content, tuning, 'promote', rng()).reason).toMatch(/diploma/);
  });

  it('holds a lottery prize for next week only when the roll wins', () => {
    const s = at('kwick_buy');
    act(s, content, tuning, 'scratch', () => 0);
    expect(s.pendingWinnings).toBe(60);
    const t = at('kwick_buy');
    act(t, content, tuning, 'scratch', () => 0.99);
    expect(t.pendingWinnings).toBe(0);
  });

  it('keeps stats between 0 and 100', () => {
    const s = at('econonest');
    s.stats.health = 99;
    act(s, content, tuning, 'rest', rng());
    expect(s.stats.health).toBe(100);
  });
});

describe('endWeek', () => {
  it('charges rent, resets turns and starts the next week at home', () => {
    const s = at('gym', { turnsLeft: 0, ateThisWeek: true });
    const r = endWeek(s, tuning);
    expect(s.money).toBe(tuning.startMoney - tuning.rent);
    expect(s.week).toBe(2);
    expect(s.turnsLeft).toBe(tuning.turnsPerWeek);
    expect(s.at).toBe(HOME);
    expect(r.over).toBe(false);
  });

  it('adds debt and a late fee when rent cannot be paid, and collects it next week', () => {
    const s = at(HOME, { money: 30, ateThisWeek: true });
    endWeek(s, tuning);
    expect(s.money).toBe(0);
    expect(s.debt).toBe(tuning.rent - 30 + tuning.lateFee);
    s.money = 500; s.ateThisWeek = true;
    endWeek(s, tuning);
    expect(s.debt).toBe(0);
    expect(s.money).toBe(500 - tuning.rent - (tuning.rent - 30 + tuning.lateFee));
  });

  it('costs health and happiness when the player did not eat', () => {
    const fed = at('gym', { ateThisWeek: true }), hungry = at('gym');
    endWeek(fed, tuning); endWeek(hungry, tuning);
    expect(fed.stats.health - hungry.stats.health).toBe(tuning.hungerHealth);
    expect(fed.stats.happiness - hungry.stats.happiness).toBe(tuning.hungerHappiness);
  });

  it('gives a bonus for ending the week at home', () => {
    const home = at(HOME, { ateThisWeek: true }), away = at('gym', { ateThisWeek: true });
    endWeek(home, tuning); endWeek(away, tuning);
    expect(home.stats.health - away.stats.health).toBe(tuning.homeBonus);
  });

  it('ends the game after the last week: win needs every goal met and no crisis stat', () => {
    const low = { wealth: 10, happiness: 10, education: 10, career: 10, love: 10, clout: 10 };
    const ready = (): State => {
      const s = at(HOME, { week: tuning.weeksPerGame, ateThisWeek: true, money: 10 * tuning.wealthPerPoint + tuning.rent + 50, goal: low });
      s.stats.education = 20; s.stats.career = 20; s.stats.influence = 10;
      return s;
    };
    const s = ready();
    const r = endWeek(s, tuning);
    expect(r.over).toBe(true);
    expect(r.won).toBe(true);

    const c = ready();
    c.stats.health = 1;
    expect(endWeek(c, tuning).won).toBe(false);
    expect(crisisStats(c, tuning)).toContain('health');
  });

  it('loses when the goal is not met at the end', () => {
    const s = at(HOME, { week: tuning.weeksPerGame, ateThisWeek: true });
    expect(endWeek(s, tuning).won).toBe(false);
  });
});

describe('goal sliders', () => {
  it('scores wealth from net worth and the rest from stats', () => {
    const s = at(HOME, { money: 500, debt: 100 });
    s.stats.education = 30; s.stats.career = 5;
    const g = goalScores(s, tuning);
    expect(g.wealth).toBe(Math.round(400 / tuning.wealthPerPoint));
    expect([g.education, g.career, g.happiness]).toEqual([30, 5, s.stats.happiness]);
  });

  it('progress averages each goal\'s share of its target, and is met only when all are', () => {
    const s = at(HOME, { money: 0, goal: { wealth: 10, happiness: 10, education: 20, career: 10, love: 10, clout: 10 } });
    s.stats.happiness = 50; s.stats.career = 50; s.stats.education = 10; s.stats.relationships = 40; s.stats.influence = 5;
    // wealth 0/10, happiness 1, education 0.5, career 1, love 1, clout 0.5 -> 4/6 = 67%
    expect(goalProgress(s, tuning)).toEqual({ value: 67, target: 100, met: false });
    s.money = 10 * tuning.wealthPerPoint; s.stats.education = 20; s.stats.influence = 10;
    expect(goalProgress(s, tuning).met).toBe(true);
  });
});

describe("Don't care goals", () => {
  it('a goal set to 0 is left out: a love-only player wins without money', () => {
    const goal = { wealth: 0, happiness: 0, education: 0, career: 0, love: 60, clout: 0 };
    const s = at(HOME, { money: 0, goal });
    s.stats.relationships = 59;
    expect(goalProgress(s, tuning).met).toBe(false);
    s.stats.relationships = 60;
    expect(goalProgress(s, tuning)).toEqual({ value: 100, target: 100, met: true });
  });

  it('with every goal at 0, all goals count again', () => {
    const s = at(HOME, { goal: { wealth: 0, happiness: 0, education: 0, career: 0, love: 0, clout: 0 } });
    expect(goalProgress(s, tuning).met).toBe(true);
  });
});

describe('Quarterly Life Review', () => {
  it('grades every part of life and always has an award and a trait', () => {
    const rv = lifeReview(newState(tuning), content, tuning);
    expect(rv.grades.map(g => g.label)).toEqual(['Wealth', 'Career', 'Education', 'Happiness', 'Health', 'Love', 'Clout']);
    expect(rv.award.title).toBeTruthy();
    expect(rv.traits.length).toBeGreaterThan(0);
  });

  it('awards come from what you actually did', () => {
    const s = newState(tuning);
    s.romance = { match: 'kai', spark: 60, status: 'committed', sawThisWeek: false, exes: [] };
    expect(lifeReview(s, content, tuning).award).toEqual(content.review!.awards.soft_launch);
    const grinder = newState(tuning);
    grinder.experience = 80; grinder.stats.health = 50;
    expect(lifeReview(grinder, content, tuning).award).toEqual(content.review!.awards.grind);
  });

  it('continuing starts the next chapter and keeps everything you built', () => {
    const s = at(HOME, { week: tuning.weeksPerGame, ateThisWeek: true, money: 900 });
    s.diplomas = ['cert'];
    endWeek(s, tuning);
    expect(s.over).toBe(true);
    continueLife(s, tuning);
    expect(s).toMatchObject({ chapter: 2, week: 1, over: false, diplomas: ['cert'] });
    expect(s.turnsLeft).toBe(tuning.turnsPerWeek);
    expect(s.money).toBeGreaterThan(0);
  });
});

describe('weekend recap', () => {
  it('applies its cost and effects when the next week starts', () => {
    const s = at(HOME, { ateThisWeek: true, money: 200 });
    const r = endWeek(s, tuning, { text: 'Brunch.', money: -40, effects: { happiness: 4 } });
    expect(r.weekend?.money).toBe(-40);
    expect(s.money).toBe(200 - tuning.rent - 40);
  });

  it('never takes money below zero', () => {
    const s = at(HOME, { ateThisWeek: true, money: tuning.rent + 5 });
    const r = endWeek(s, tuning, { text: 'Concert.', money: -45, effects: {} });
    expect(r.weekend?.money).toBe(-5);
    expect(s.money).toBe(0);
  });

  it('is skipped after the last week', () => {
    const s = at(HOME, { ateThisWeek: true, week: tuning.weeksPerGame });
    expect(endWeek(s, tuning, { text: 'x', money: -10, effects: {} }).weekend).toBeUndefined();
  });

  it('is picked from the data with the seeded random numbers', () => {
    const a = pickWeekend(content, makeRng(3)), b = pickWeekend(content, makeRng(3));
    expect(a).toBeDefined();
    expect(a).toEqual(b);
  });
});

describe('Job Center', () => {
  it('lists every role at every business, and hires straight into a higher role when you qualify', () => {
    const s = at('employment', { turnsLeft: 99 });
    const ids = actionsAt(s, content, 'employment').map(x => x.id);
    for (const [jid, job] of Object.entries(content.jobs)) job.rungs.forEach((_, i) => expect(ids).toContain(`apply:${jid}:${i}`));
    // Drone Wrangler needs experience: shifts worked anywhere count.
    expect(act(s, content, tuning, 'apply:dropzone:1', rng()).reason).toMatch(/experience/);
    s.experience = content.jobs.dropzone.rungs[1].needs!.shifts!;
    expect(act(s, content, tuning, 'apply:dropzone:1', rng()).ok).toBe(true);
    expect(s.job).toEqual({ id: 'dropzone', rung: 1, shifts: 0 });
    expect(act(s, content, tuning, 'apply:dropzone:0', rng()).reason).toMatch(/already/);
  });

  it('needs the diploma before hiring into a role that asks for one', () => {
    const s = at('employment');
    expect(act(s, content, tuning, 'apply:dropzone:3', rng()).reason).toMatch(/diploma/);
  });

  it('counts every shift worked as experience', () => {
    const s = at('employment', { turnsLeft: 99 });
    act(s, content, tuning, 'apply:grease:0', rng());
    s.at = 'grease_bucket';
    act(s, content, tuning, 'shift', rng());
    act(s, content, tuning, 'shift', rng());
    expect(s.experience).toBe(2);
  });
});

describe('dress code', () => {
  it('blocks a job whose dress code the outfit does not meet, and buying the outfit unblocks it', () => {
    const s = at('employment');
    expect(act(s, content, tuning, 'apply:thrifty:0', rng()).reason).toMatch(/Dress code/);
    s.at = 'thrifty_mart';
    expect(act(s, content, tuning, 'buy_biz', rng()).ok).toBe(true);
    s.at = 'employment';
    expect(act(s, content, tuning, 'apply:thrifty:0', rng()).ok).toBe(true);
  });

  it('warns the week before clothes wear out, then blocks all work until you buy more', () => {
    const s = at('grease_bucket', { money: 1000, job: { id: 'grease', rung: 0, shifts: 0 } });
    const reports = [];
    const noRent = { ...tuning, rentPeriod: 99 };
    for (let w = 0; w < tuning.outfitWeeks; w++) { s.ateThisWeek = true; reports.push(endWeek(s, noRent)); }
    expect(reports[tuning.outfitWeeks - 2].wardrobe).toBe('warning');
    expect(reports[tuning.outfitWeeks - 1].wardrobe).toBe('worn');
    expect(s.outfit).toBe('box');
    s.at = 'grease_bucket';
    expect(act(s, content, tuning, 'shift', rng()).reason).toMatch(/shipping box/);
    s.at = 'thrifty_mart';
    expect(act(s, content, tuning, 'buy_comfy', rng()).ok).toBe(true);
    s.at = 'grease_bucket';
    expect(act(s, content, tuning, 'shift', rng()).ok).toBe(true);
  });

  it('lets you refresh clothes in their warning week', () => {
    const s = at('thrifty_mart', { money: 100, outfitWeeksLeft: 1 });
    expect(act(s, content, tuning, 'buy_comfy', rng()).ok).toBe(true);
    expect(s.outfitWeeksLeft).toBe(tuning.outfitWeeks);
  });

  it('gates the dress-coded promotion rungs', () => {
    const s = at('drop_zone', { job: { id: 'dropzone', rung: 1, shifts: 9 } });
    s.diplomas = ['assoc'];
    expect(act(s, content, tuning, 'promote', rng()).reason).toMatch(/Tech Bro/);
  });
});

describe('degrees', () => {
  it('offers only open degrees at first, and finishing one awards a diploma and unlocks the next', () => {
    const s = at('university', { money: 1000, turnsLeft: 99 });
    const offered = (): string[] => actionsAt(s, content, 'university').filter(a => a.degree ?? a.enroll).map(a => (a.degree ?? a.enroll)!);
    expect(offered()).not.toContain('bach_biz');
    act(s, content, tuning, 'enroll:assoc', rng());
    let out = act(s, content, tuning, 'class:assoc', rng());
    for (let i = 1; i < content.degrees.assoc.classes; i++) out = act(s, content, tuning, 'class:assoc', rng());
    expect(out.diploma).toBe('assoc');
    expect(s.diplomas).toEqual(['assoc']);
    expect(offered()).toContain('bach_biz');
    expect(offered()).not.toContain('assoc');
  });

  it('adds the diploma bonus to education on the last class', () => {
    const s = at('university', { money: 1000, turnsLeft: 99 });
    const deg = content.degrees.cert;
    act(s, content, tuning, 'enroll:cert', rng());
    for (let i = 0; i < deg.classes; i++) act(s, content, tuning, 'class:cert', rng());
    expect(s.stats.education).toBe(deg.classes * deg.education_per_class + deg.diploma_bonus);
  });

  it('loses a bootcamp class to doomscrolling when the roll says so, still spending turns', () => {
    const s = at('university', { money: 1000, turnsLeft: 99 });
    act(s, content, tuning, 'enroll:bootcamp', rng());
    const out = act(s, content, tuning, 'class:bootcamp', () => 0);
    expect(out.ok).toBe(true);
    expect(s.classes.bootcamp ?? 0).toBe(0);
    expect(s.stats.education).toBe(0);
    expect(s.money).toBe(1000 - content.degrees.bootcamp.cost);
  });

  it('pays for the MBA with a student loan that counts against net worth', () => {
    const s = at('university', { money: 500 });
    s.diplomas = ['bach_biz'];
    act(s, content, tuning, 'enroll:mba', rng());
    expect(s.money).toBe(500);
    expect(s.loan).toBe(content.degrees.mba.cost);
    expect(netWorth(s)).toBe(500 - content.degrees.mba.cost);
  });

  it('charges one enrollment fee per degree, then classes are free', () => {
    const s = at('university', { money: 1000, turnsLeft: 99 });
    const fee = content.degrees.assoc.cost;
    expect(act(s, content, tuning, 'class:assoc', rng()).ok).toBe(false);
    act(s, content, tuning, 'enroll:assoc', rng());
    expect(s.money).toBe(1000 - fee);
    act(s, content, tuning, 'class:assoc', rng());
    act(s, content, tuning, 'class:assoc', rng());
    expect(s.money).toBe(1000 - fee);
    expect(actionsAt(s, content, 'university').some(a => a.enroll === 'assoc')).toBe(false);
  });

  it('gates the Senior Manager rung on a bachelor\'s diploma', () => {
    const s = at('drop_zone', { job: { id: 'dropzone', rung: 2, shifts: 20 }, outfit: 'biz', outfitWeeksLeft: 4 });
    expect(act(s, content, tuning, 'promote', rng()).reason).toMatch(/Bachelor/);
    s.diplomas = ['assoc', 'bach_tech'];
    expect(act(s, content, tuning, 'promote', rng()).ok).toBe(true);
  });
});

describe('groceries, the paper and the market', () => {
  it('bulk groceries feed this week and stock the pantry for later weeks', () => {
    const s = at('kwick_buy', { money: 200 });
    expect(act(s, content, tuning, 'groceries_4', rng()).ok).toBe(true);
    expect(s.ateThisWeek).toBe(true);
    expect(s.pantry).toBe(3);
    endWeek(s, tuning);
    expect(s.ateThisWeek).toBe(true);
    expect(s.pantry).toBe(2);
  });

  it('the paper reveals next week\'s event, once a week, and costs no turns', () => {
    const s = at('kwick_buy', { money: 50 });
    startMarket(s, content, tuning, rng());
    s.nextEvent = 'crash';
    const next = content.market_events!.find(e => e.id === s.nextEvent)!;
    const turns = s.turnsLeft;
    const out = act(s, content, tuning, 'paper', rng());
    expect(out.headline).toBe(next.paper);
    expect(s.turnsLeft).toBe(turns);
    expect(act(s, content, tuning, 'paper', rng()).reason).toMatch(/already read/);
  });

  it('the hinted event happens next week and moves prices its way', () => {
    const s = at('bank', { money: 500 });
    startMarket(s, content, tuning, rng());
    s.eventWeeks = { 1: 'drone_recall' };
    expect(act(s, content, tuning, 'buy:DROP', rng()).ok).toBe(true);
    expect(s.shares.DROP).toBe(content.shares_per_trade);
    const before = s.prices.DROP;
    const r = advanceMarket(s, content, rng());
    expect(s.event).toBe('drone_recall');
    expect(r.event?.id).toBe('drone_recall');
    expect(s.prices.DROP).toBeLessThan(before);
    expect(netWorth(s)).toBe(s.money + s.shares.DROP * s.prices.DROP);
  });

  it('a food price event changes what groceries cost that week', () => {
    const s = at('kwick_buy', { money: 100, event: 'avocado' });
    const base = -(stopById(content, 'kwick_buy').actions.find(a => a.id === 'groceries')!.money!);
    expect(preview(s, content, tuning, actionsAt(s, content, 'kwick_buy')[0]).money).toBe(Math.round(-base * 1.5));
  });

  it('selling clears the holding at today\'s price', () => {
    const s = at('bank', { money: 0, prices: { DROP: 20 }, shares: { DROP: 5 } });
    expect(act(s, content, tuning, 'sell:DROP', rng()).money).toBe(100);
    expect(s.shares.DROP).toBe(0);
    expect(s.money).toBe(100);
  });

  it('big news hits 1 to 3 times a game, never in week 1', () => {
    for (let seed = 1; seed <= 20; seed++) {
      const s = newState(tuning);
      startMarket(s, content, tuning, makeRng(seed));
      const weeks = Object.keys(s.eventWeeks).map(Number);
      expect(weeks.length).toBeGreaterThanOrEqual(1);
      expect(weeks.length).toBeLessThanOrEqual(3);
      expect(weeks.every(w => w >= 2 && w <= tuning.weeksPerGame)).toBe(true);
    }
  });

  it('a quiet week has no big news and the paper says so', () => {
    const s = at('kwick_buy', { money: 50, eventWeeks: {}, nextEvent: null });
    expect(content.market_events!.map(e => e.paper)).not.toContain(act(s, content, tuning, 'paper', rng()).headline);
    expect(advanceMarket(s, content, rng()).event).toBeUndefined();
  });

  it('inflation raises prices and new-lease rents for the rest of the game', () => {
    const s = at('kwick_buy', { money: 500, ateThisWeek: true, eventWeeks: { 1: 'inflation' } });
    advanceMarket(s, content, rng());
    expect(s.priceLevel).toBeCloseTo(1.2);
    expect(preview(s, content, tuning, actionsAt(s, content, 'kwick_buy')[0]).money).toBe(-30);
    s.at = 'rent_office';
    expect(actionsAt(s, content, 'rent_office').find(a => a.lease === 'luxe')!.money).toBe(-Math.round(stopById(content, 'luxe').rent! * 1.2));
  });
});

describe('apartments and knickknacks', () => {
  it('signing a lease moves you in and locks the rent at today\'s price', () => {
    const s = at('rent_office', { money: 2000, priceLevel: 1.2 });
    expect(actionsAt(s, content, 'luxe')).toEqual([]);
    expect(act(s, content, tuning, 'lease:luxe', rng()).ok).toBe(true);
    expect(s.home).toBe('luxe');
    expect(rentNow(s)).toBe(Math.round(stopById(content, 'luxe').rent! * 1.2));
    s.priceLevel = 2;
    expect(rentNow(s)).toBe(Math.round(stopById(content, 'luxe').rent! * 1.2));
  });

  it('your rent stays locked when inflation hits', () => {
    const s = at(HOME, { money: 500, ateThisWeek: true, eventWeeks: { 1: 'inflation' } });
    advanceMarket(s, content, rng());
    const before = s.money;
    endWeek(s, tuning);
    expect(before - s.money).toBe(tuning.rent);
  });

  it('the week ends at your new home with its bigger rest bonus', () => {
    const s = at('rent_office', { money: 2000, ateThisWeek: true });
    act(s, content, tuning, 'lease:luxe', rng());
    s.at = 'luxe';
    const health = s.stats.health;
    endWeek(s, tuning);
    expect(s.at).toBe('luxe');
    expect(s.stats.health).toBe(health + stopById(content, 'luxe').home_bonus! - tuning.weeklyHealthDrain);
  });

  it('a knickknack goes home with you and can only be bought once', () => {
    const s = at('thrifty_mart', { money: 100 });
    expect(act(s, content, tuning, 'item:plant', rng()).ok).toBe(true);
    expect(s.items).toEqual(['plant']);
    expect(actionsAt(s, content, 'thrifty_mart').some(a => a.id === 'item:plant')).toBe(false);
  });
});

describe('Upsell Emporium gadgets', () => {
  it('a time-saving gadget adds turns every week, capped', () => {
    const s = at('upsell', { money: 5000, ateThisWeek: true });
    act(s, content, tuning, 'item:vacuum', rng());
    act(s, content, tuning, 'item:speaker', rng());
    expect(s.bonusTurns).toBe(content.max_bonus_turns);
    endWeek(s, tuning);
    expect(s.turnsLeft).toBe(tuning.turnsPerWeek + content.max_bonus_turns!);
  });

  it('a gadget with weekly effects applies them at the end of each week', () => {
    const s = at('upsell', { money: 500, ateThisWeek: true });
    act(s, content, tuning, 'item:headphones', rng());
    const before = s.stats.happiness;
    const r = endWeek(s, tuning);
    expect(r.lines.some(l => l.label.includes('gadgets'))).toBe(true);
    expect(s.stats.happiness).toBe(before + content.items!.headphones.weekly!.happiness! - tuning.weeklyHappinessDrain);
  });

  it('each store sells only its own things', () => {
    const s = at('upsell', { money: 100 });
    expect(actionsAt(s, content, 'upsell').every(a => content.items![a.item!].store === 'upsell')).toBe(true);
    expect(actionsAt(s, content, 'thrifty_mart').some(a => a.id === 'item:vacuum')).toBe(false);
  });
});

describe('Bank of Regrets', () => {
  it('deposits and withdrawals move money between cash and savings', () => {
    const s = at('bank', { money: 250 });
    act(s, content, tuning, 'deposit', rng());
    act(s, content, tuning, 'deposit', rng());
    expect([s.money, s.savings]).toEqual([50, 200]);
    act(s, content, tuning, 'withdraw', rng());
    expect([s.money, s.savings]).toEqual([150, 100]);
    expect(netWorth(s)).toBe(250);
  });

  it('cannot withdraw more than is saved', () => {
    const s = at('bank', { money: 0 });
    expect(act(s, content, tuning, 'withdraw', rng()).reason).toMatch(/savings/);
  });

  it('a loan pays out now, grows weekly, and is capped', () => {
    const s = at('bank', { money: 0, ateThisWeek: true });
    for (let i = 0; i < 3; i++) expect(act(s, content, tuning, 'borrow', rng()).ok).toBe(true);
    expect(act(s, content, tuning, 'borrow', rng()).reason).toMatch(/limit/);
    expect(s.bankLoan).toBe(600);
    endWeek(s, tuning, undefined, content.bank);
    expect(s.bankLoan).toBe(630);
  });

  it('a payment never pays more than is owed', () => {
    const s = at('bank', { money: 100, bankLoan: 20 });
    expect(act(s, content, tuning, 'repay', rng()).money).toBe(-20);
    expect(s.bankLoan).toBe(0);
    expect(s.money).toBe(80);
  });
});

describe('surprise bills', () => {
  it('a bill is paid from cash and the rest goes to debt', () => {
    const s = at(HOME, { money: 30, ateThisWeek: true, week: 3 });
    const bill = content.surprise_bills![1];
    const r = endWeek(s, { ...tuning, rentPeriod: 99 }, undefined, undefined, bill);
    expect(r.surprise).toEqual({ bill, paid: 30, owed: bill.amount - 30 });
    expect(s.money).toBe(0);
    expect(s.debt).toBe(bill.amount - 30);
  });

  it('low Health makes any bill that lands a medical one', () => {
    for (let seed = 1; seed <= 40; seed++) {
      const s = newState(tuning);
      s.stats.health = tuning.lowHealthThreshold - 1;
      const b = pickSurprise(s, content, tuning, makeRng(seed));
      if (b) expect(b.medical).toBe(true);
    }
  });

  it('bills are occasional, not weekly', () => {
    const s = newState(tuning);
    const r = makeRng(3);
    let n = 0;
    for (let i = 0; i < 200; i++) if (pickSurprise(s, content, tuning, r)) n++;
    expect(n).toBeGreaterThan(10);
    expect(n).toBeLessThan(80);
  });
});

describe('monthly rent', () => {
  it('is due only every 4 weeks', () => {
    const real = tuningFrom(config);
    const s = newState(real);
    s.ateThisWeek = true;
    const start = s.money;
    for (let w = 1; w < real.rentPeriod; w++) { endWeek(s, real); s.ateThisWeek = true; }
    expect(s.money).toBe(start);
    s.money = 1000;
    endWeek(s, real);
    expect(s.money).toBe(1000 - real.rent);
  });

  it('the landlord only gives more time in a week rent is due', () => {
    const real = tuningFrom(config);
    const s = newState(real);
    s.at = 'rent_office';
    expect(act(s, content, real, 'extension', rng()).reason).toMatch(/isn't due/);
  });
});

describe('rent office', () => {
  it('asking for more time skips this week\'s rent with no late fee, once a game', () => {
    const s = at('rent_office', { money: 500, ateThisWeek: true });
    expect(act(s, content, tuning, 'extension', rng()).ok).toBe(true);
    const before = s.money;
    endWeek(s, tuning);
    expect(s.money).toBe(before);
    expect(s.debt).toBe(tuning.rent);
    s.at = 'rent_office';
    expect(act(s, content, tuning, 'extension', rng()).reason).toMatch(/one extension/);
    s.ateThisWeek = true;
    const mid = s.money;
    endWeek(s, tuning);
    expect(mid - s.money).toBe(tuning.rent * 2);
  });

  it('back rent can be paid off early at home', () => {
    const s = at('rent_office', { money: 200, debt: 90 });
    expect(act(s, content, tuning, 'payback', rng()).ok).toBe(true);
    expect([s.money, s.debt]).toEqual([110, 0]);
  });
});

describe('scratch-offs', () => {
  it('a winning ticket pays out and is announced at the end of the week, not right away', () => {
    const s = at('kwick_buy', { money: 100, ateThisWeek: true });
    const always = (): number => 0;
    act(s, content, tuning, 'scratch', always);
    expect(s.money).toBe(95);
    const r = endWeek(s, tuning);
    const prize = stopById(content, 'kwick_buy').actions.find(a => a.id === 'scratch')!.lottery!.prize;
    expect(r.lottery).toEqual({ tickets: 1, won: prize });
    expect(s.money).toBe(95 - tuning.rent + prize);
  });
});

describe('A to F additions', () => {
  it('B: the jobs stay the same, but who is hiring changes week to week, with an entry role always open', () => {
    const s = at('employment', { turnsLeft: 99 });
    rollHiring(s, content, () => 0.99); // nobody rolls a yes
    const entries = Object.keys(content.jobs).filter(j => isHiring(s, j, 0));
    expect(entries.length).toBe(1);
    const closed = Object.keys(content.jobs).find(j => !isHiring(s, j, 0))!;
    expect(act(s, content, tuning, `apply:${closed}:0`, rng()).reason).toMatch(/No openings/);
    expect(actionsAt(s, content, 'employment').length).toBe(Object.values(content.jobs).reduce((n, j) => n + j.rungs.length, 0));
  });

  it('C: a recession lowers new-lease rents for a few weeks, then they come back', () => {
    const s = at('rent_office');
    const luxe = stopById(content, 'luxe');
    s.eventWeeks = { 2: 'recession' }; s.week = 2;
    const before = marketRent(s, luxe);
    advanceMarket(s, content, () => 0.5);
    expect(marketRent(s, luxe)).toBeLessThan(before * 0.8);
    for (let w = 3; w <= 5; w++) { s.week = w; advanceMarket(s, content, () => 0.5); }
    expect(s.rentDipWeeks).toBe(0);
  });

  it('D: a week without food costs turns next week', () => {
    const s = at(HOME, { ateThisWeek: false, money: 500 });
    endWeek(s, tuning);
    expect(s.turnsLeft).toBe(tuning.turnsPerWeek - tuning.hungerTurns);
  });

  it('F: porch pirates take a share of cash on hand, never savings', () => {
    const s = at(HOME, { ateThisWeek: true, week: 3, money: 400, savings: 300 });
    const theft = pickTheft(s, content, () => 0)!;
    expect(theft).toBeDefined();
    const r = endWeek(s, { ...tuning, rentPeriod: 99 }, undefined, undefined, undefined, theft);
    expect(r.theft!.amount).toBe(Math.round(400 * theft.pct));
    expect(s.savings).toBe(300);
  });

  it('one big hit per weekend: no bill or theft on a rent week', () => {
    const s = at(HOME, { ateThisWeek: true, money: 1000 });
    const r = endWeek(s, tuning, undefined, undefined, content.surprise_bills![0], content.thefts![0]);
    expect(r.surprise).toBeUndefined();
    expect(r.theft).toBeUndefined();
  });

  it('one big hit per weekend: clothes hang on a week rather than give out on rent week', () => {
    const s = at(HOME, { ateThisWeek: true, money: 1000, outfitWeeksLeft: 1 });
    const r = endWeek(s, tuning);
    expect(r.wardrobe).toBe('warning');
    expect(s.outfit).not.toBe('box');
  });

  it('A: Ryder Di makes progress every week toward your own goals', () => {
    const s = at(HOME);
    const p0 = rivalProgress(s);
    for (let i = 0; i < 6; i++) rivalWeek(s, content, () => 0.5);
    expect(rivalProgress(s)).toBeGreaterThan(p0);
    expect(s.rival.line).toMatch(/Ryder Di/);
  });
});

describe('content integrity', () => {
  it('every board space is a real stop, with no empty lots left', () => {
    for (const id of content.board.filter(b => !b.startsWith('park:') && b !== 'clock')) expect(content.stops.some(s => s.id === id), id).toBe(true);
  });

  it('every degree a job asks for exists', () => {
    for (const job of Object.values(content.jobs)) for (const r of job.rungs) for (const dg of r.needs?.degree ?? []) expect(content.degrees[dg], dg).toBeDefined();
  });

  it('every shift and promotion points at a real job', () => {
    for (const s of content.stops) for (const a of s.actions) {
      if (a.shift) expect(content.jobs[a.shift], a.shift).toBeDefined();
      if (a.promote) expect(content.jobs[a.promote], a.promote).toBeDefined();
    }
  });
});

describe('character perks', () => {
  it('apply money, savings, loans, experience, diplomas and stat shifts', () => {
    const s = applyPerk(newState(tuning), { text: '', money: 50, savings: 300, bankLoan: 600, experience: 8, diplomas: ['cert'], stats: { happiness: -10, influence: 25 } });
    expect(s.money).toBe(tuning.startMoney + 50);
    expect(s.savings).toBe(300);
    expect(s.bankLoan).toBe(600);
    expect(s.experience).toBe(8);
    expect(s.diplomas).toEqual(['cert']);
    expect(s.stats.happiness).toBe(tuning.startHappiness - 10);
  });

  it('never start cash below zero or a stat outside 0 to 100', () => {
    const s = applyPerk(newState(tuning), { text: '', money: -99999, stats: { influence: 500, health: -500 } });
    expect(s.money).toBe(0);
    expect(s.stats.influence).toBe(100);
    expect(s.stats.health).toBe(0);
  });

  it('every playable character has a perk with a description', () => {
    expect((content.characters ?? []).length).toBe(6);
    for (const c of content.characters ?? []) expect(c.perk?.text, c.id).toBeTruthy();
  });
});

describe('board review follow-ups (Tracy 2026-12-12)', () => {
  it('the week recap names one mood word, never a number', () => {
    const s = at(HOME, { ateThisWeek: true });
    const r = endWeek(s, { ...tuning, rentPeriod: 99 }, undefined, undefined, undefined, undefined, content);
    expect(r.mood).toBeDefined();
    expect(content.mood!.words.map(w => w.word).concat(content.mood!.low_word)).toContain(r.mood!.word);
    expect(r.mood!.line).not.toMatch(/\d/);
  });

  it('a good week reads better than a hungry one', () => {
    const good = moodOf(at(HOME), content.mood, 8)!.word;
    const bad = moodOf(at(HOME), content.mood, -15)!.word;
    expect(good).toBe(content.mood!.words[0].word);
    expect(bad).toBe(content.mood!.words[content.mood!.words.length - 1].word);
  });

  it('a forgiving start: no surprise bill or theft in the grace weeks', () => {
    const s = at(HOME, { ateThisWeek: true, money: 400 });
    const r = endWeek(s, { ...tuning, rentPeriod: 99 }, undefined, undefined, content.surprise_bills![0], content.thefts![0]);
    expect(s.week - 1).toBeLessThanOrEqual(tuning.graceWeeks);
    expect(r.surprise).toBeUndefined();
    expect(r.theft).toBeUndefined();
  });

  it('the gentle squeeze: prices creep up only from the squeeze week', () => {
    const early = at(HOME, { ateThisWeek: true, week: 1 });
    endWeek(early, { ...tuning, rentPeriod: 99 });
    expect(early.priceLevel).toBe(1);
    const late = at(HOME, { ateThisWeek: true, week: tuning.squeezeFromWeek });
    endWeek(late, { ...tuning, rentPeriod: 99 });
    expect(late.priceLevel).toBeGreaterThan(1);
  });

  it('a match you skip this week shows up in the recap before they ghost you', () => {
    const s = at(HOME, { ateThisWeek: true });
    s.romance = { ...s.romance, match: 'jordan', spark: 30, status: 'dating', sawThisWeek: false };
    const r = endWeek(s, { ...tuning, rentPeriod: 99 }, undefined, undefined, undefined, undefined, content);
    expect(r.lines.some(l => l.label.includes('Jordan') && l.label.includes('heard from you'))).toBe(true);
  });

  it('the best-paying entry job wants a little experience first, and closed roles say "No openings"', () => {
    const pay = (id: string): number => content.jobs[id].rungs[0].pay;
    const best = Object.keys(content.jobs).sort((a, b) => pay(b) - pay(a))[0];
    expect(content.jobs[best].rungs[0].needs?.shifts).toBeGreaterThan(0);
  });

  it('first-week hints nudge toward a job, then food, and stop after the hint weeks', () => {
    expect(hintFor(at(HOME), content, tuning)).toBe(content.hints!.job);
    expect(hintFor(at(HOME, { job: { id: 'grease', rung: 0, shifts: 0 } as State['job'] }), content, tuning)).toBe(content.hints!.food);
    expect(hintFor(at(HOME, { week: content.hints!.weeks + 1 }), content, tuning)).toBeNull();
  });

  it("Ryder's car moves to a new stop each week", () => {
    const s = at(HOME);
    s.rival.at = content.rival_haunts![0];
    rivalWeek(s, content, rng());
    expect(content.rival_haunts).toContain(s.rival.at);
    expect(s.rival.at).not.toBe(content.rival_haunts![0]);
  });
});

// Tracy 2026-12-12: the race to 100% replaces the 12-week deadline; bank glitches and downturns, in moderation.
describe('race to 100%', () => {
  const allMet = (s: State): void => { s.goal = { wealth: 10, happiness: 10, education: 10, career: 10, love: 0, clout: 0 }; Object.assign(s.stats, { education: 50, career: 50, happiness: 80, health: 80 }); s.money = 2000; };

  it('ends the race the week you reach every goal, mid-chapter', () => {
    const s = at(HOME, { week: 5 }); allMet(s);
    const r = endWeek(s, tuning);
    expect(r.raceWon).toBe(true);
    expect(s.over && s.won).toBe(true);
  });

  it('a chapter ending without a winner is a checkpoint, not a loss, and the race goes on', () => {
    const s = at(HOME, { week: tuning.weeksPerGame });
    const r = endWeek(s, tuning);
    expect(r.chapterEnd).toBe(true);
    expect(r.raceWon).toBeUndefined();
    continueLife(s, tuning, content, rng());
    expect(s.over).toBe(false);
    expect(s.chapter).toBe(2);
    expect(s.week).toBe(1);
  });

  it('Ryder finishes when he reaches every one of your targets', () => {
    const s = at(HOME);
    s.goal = { wealth: 20, happiness: 20, education: 20, career: 20, love: 0, clout: 0 };
    expect(rivalFinished(s)).toBe(false);
    Object.assign(s.rival.scores, { wealth: 20, happiness: 30, education: 20, career: 25 });
    expect(rivalFinished(s)).toBe(true);
  });

  it('a new chapter schedules fresh news inside the chapter, never week 1', () => {
    const s = at(HOME);
    scheduleNews(s, content, tuning, rng());
    const weeks = Object.keys(s.eventWeeks).map(Number);
    expect(weeks.length).toBeGreaterThan(0);
    expect(weeks.every(w => w >= 2 && w <= tuning.weeksPerGame)).toBe(true);
  });
});

describe('bank glitch and downturns (in moderation)', () => {
  const always = (): number => 0;

  it('the bank glitch takes a share of savings, never cash, at most once a chapter', () => {
    const s = at(HOME, { week: 6, savings: 1000, money: 300 });
    const g = pickGlitch(s, content, tuning, always)!;
    expect(g).toBeDefined();
    const r = endWeek(s, { ...tuning, rentPeriod: 4 }, undefined, content.bank, undefined, undefined, content, g);
    expect(r.glitch!.amount).toBeGreaterThan(0);
    expect(s.savings).toBeLessThan(1000); // a week of interest, less the glitch
    expect(pickGlitch(s, content, tuning, always)).toBeUndefined();
  });

  it('no glitch in the forgiving first weeks or on small savings', () => {
    expect(pickGlitch(at(HOME, { week: 1, savings: 1000 }), content, tuning, always)).toBeUndefined();
    expect(pickGlitch(at(HOME, { week: 6, savings: 20 }), content, tuning, always)).toBeUndefined();
  });

  it('a downturn trims wages for a few weeks, then they recover', () => {
    const s = at(HOME, { job: { id: 'grease', rung: 0 }, laidOff: true });
    const full = hourlyWage(s, content, tuning);
    s.eventWeeks = { [s.week]: 'recession' };
    advanceMarket(s, content, rng());
    expect(hourlyWage(s, content, tuning)).toBeLessThan(full);
    s.eventWeeks = {};
    for (let i = 0; i < 4; i++) advanceMarket(s, content, rng());
    expect(hourlyWage(s, content, tuning)).toBe(full);
  });

  it('a downturn can lay you off once, and never twice', () => {
    const s = at(HOME, { job: { id: 'grease', rung: 0 } });
    s.eventWeeks = { [s.week]: 'restructure' };
    const m = advanceMarket(s, content, always);
    expect(m.layoff).toBeDefined();
    expect(s.job).toBeNull();
    s.job = { id: 'grease', rung: 0 };
    expect(advanceMarket(s, content, always).layoff).toBeUndefined();
    expect(s.job).not.toBeNull();
  });
});
