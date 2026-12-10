// Vitest: dating at Love.exe. Swipe to match, date to build a hidden spark,
// make it official, or get ghosted after a week with no date.
// Design: Tracy's ask 2026-12-09 ("work on the dating aspect"); data/board_stops.json "dating".
import { describe, expect, it } from 'vitest';
import config from '../../data/config.json';
import stops from '../../data/board_stops.json';
import { act, actionsAt, blocker, currentMatch, endWeek, newState, sparkHearts, tuningFrom, type Content, type State } from '../../src/game/rules';

const tuning = tuningFrom(config);
const content = stops as unknown as Content;
const d = content.dating!;
/** An rng that always returns this value: 0 always matches, 0.99 never does. */
const fixed = (v: number) => (): number => v;

function atLove(patch: Partial<State> = {}): State {
  const s = newState(tuning);
  s.at = 'love_exe';
  s.money = 500;
  return Object.assign(s, patch);
}
function withMatch(id: string, spark: number, status: State['romance']['status'] = 'talking'): State {
  const s = atLove();
  s.romance = { match: id, spark, status, sawThisWeek: false, exes: [] };
  return s;
}
const dateOf = (kind: string): string => actionsAt(newState(tuning), content, 'love_exe').find(a => a.date === kind)!.id;

describe('Love.exe dating', () => {
  it('swiping with luck starts talking to a match', () => {
    const s = atLove();
    const out = act(s, content, tuning, 'swipe', fixed(0));
    expect(out.romance).toBe('match');
    expect(s.romance.status).toBe('talking');
    expect(s.romance.spark).toBe(d.start_spark);
    expect(currentMatch(s, content)).toBeDefined();
  });

  it('swiping without luck leaves you single', () => {
    const s = atLove();
    act(s, content, tuning, 'swipe', fixed(0.99));
    expect(s.romance.match).toBeNull();
  });

  it('blocks dates until you have a match', () => {
    const s = atLove();
    const coffee = actionsAt(s, content, 'love_exe').find(a => a.id === dateOf('cheap'))!;
    expect(blocker(s, content, tuning, coffee)).toMatch(/Swipe first/);
  });

  it('a date they like builds more spark than one they don\'t', () => {
    const kai = content.matches!.find(m => m.id === 'kai')!;
    const liked = withMatch('kai', 10), meh = withMatch('kai', 10);
    const disliked = (['fancy', 'brainy', 'homebody'] as const).find(k => !kai.likes.includes(k))!;
    act(liked, content, tuning, dateOf(kai.likes[0]), fixed(0.5));
    act(meh, content, tuning, dateOf(disliked), fixed(0.5));
    expect(liked.romance.spark - 10).toBe(d.date_spark + d.like_bonus);
    expect(meh.romance.spark - 10).toBe(d.date_spark);
  });

  it('enough spark turns talking into dating', () => {
    const s = withMatch('kai', d.dating_at - 1);
    const out = act(s, content, tuning, dateOf('cheap'), fixed(0.5));
    expect(out.romance).toBe('dating');
    expect(s.romance.status).toBe('dating');
  });

  it('asking to make it official needs enough spark', () => {
    const early = withMatch('noor', d.committed_at - 1, 'dating');
    const dtr = actionsAt(early, content, 'love_exe').find(a => a.dtr)!;
    expect(blocker(early, content, tuning, dtr)).toMatch(/Too soon/);
    const ready = withMatch('noor', d.committed_at, 'dating');
    expect(act(ready, content, tuning, 'dtr', fixed(0.5)).romance).toBe('official');
    expect(ready.romance.status).toBe('committed');
  });

  it('swiping while taken costs spark', () => {
    const s = withMatch('remy', 40, 'dating');
    expect(act(s, content, tuning, 'swipe', fixed(0)).romance).toBe('caught');
    expect(s.romance.spark).toBe(40 - d.swipe_while_taken);
    expect(s.romance.match).toBe('remy');
  });

  it('a week with no date cools things off, and at zero they ghost you', () => {
    const cooling = withMatch('lola', 30, 'dating');
    endWeek(cooling, tuning, undefined, undefined, undefined, undefined, content);
    expect(cooling.romance.spark).toBe(30 - d.weekly_fade);
    const gone = withMatch('lola', d.weekly_fade, 'talking');
    const r = endWeek(gone, tuning, undefined, undefined, undefined, undefined, content);
    expect(r.ghosted).toBe('lola');
    expect(gone.romance).toMatchObject({ match: null, status: 'single', exes: ['lola'] });
  });

  it('a week with a date keeps the spark and dating lifts happiness', () => {
    const s = withMatch('marcus', 40, 'dating');
    s.romance.sawThisWeek = true;
    s.ateThisWeek = true;
    const before = s.stats.happiness;
    endWeek(s, tuning, undefined, undefined, undefined, undefined, content);
    expect(s.romance.spark).toBe(40);
    expect(s.stats.happiness).toBe(before + d.weekly_happiness.dating - tuning.weeklyHappinessDrain);
    expect(s.romance.sawThisWeek).toBe(false);
  });

  it('an ex never comes back as a new match', () => {
    const s = atLove();
    s.romance.exes = content.matches!.filter(m => m.id !== 'jordan').map(m => m.id);
    act(s, content, tuning, 'swipe', fixed(0));
    expect(s.romance.match).toBe('jordan');
  });

  it('shows spark as 0 to 5 hearts', () => {
    expect(sparkHearts(withMatch('kai', 0), content)).toBe(0);
    expect(sparkHearts(withMatch('kai', d.committed_at), content)).toBe(5);
    expect(sparkHearts(withMatch('kai', d.committed_at * 3), content)).toBe(5);
  });

  it('every match likes at least one kind of date Love.exe offers', () => {
    const kinds = new Set(actionsAt(newState(tuning), content, 'love_exe').map(a => a.date).filter(Boolean));
    for (const m of content.matches!) expect(m.likes.some(k => kinds.has(k))).toBe(true);
  });
});

describe('what Love and Clout do each week', () => {
  const so = content.social!;
  const fed = (patch: Partial<State['stats']>): State => { const s = newState(tuning); s.ateThisWeek = true; s.at = 'gym'; Object.assign(s.stats, patch); return s; };

  it('pays brand deals once Clout reaches the line', () => {
    const s = fed({ influence: so.sponsor_at + 9 });
    const before = s.money;
    const r = endWeek(s, tuning, undefined, undefined, undefined, undefined, content);
    expect(r.sponsor).toBe(10 * so.sponsor_per_point);
    expect(s.money).toBe(before + 10 * so.sponsor_per_point);
  });

  it('pays nothing below the Clout line', () => {
    const r = endWeek(fed({ influence: so.sponsor_at - 1 }), tuning, undefined, undefined, undefined, undefined, content);
    expect(r.sponsor).toBeUndefined();
  });

  it('high Love lifts happiness and low Love drains it', () => {
    const close = fed({ relationships: so.close_at, happiness: 50 });
    const lonely = fed({ relationships: so.lonely_at - 1, happiness: 50 });
    endWeek(close, tuning, undefined, undefined, undefined, undefined, content);
    endWeek(lonely, tuning, undefined, undefined, undefined, undefined, content);
    expect(close.stats.happiness).toBe(50 + so.close_happiness - tuning.weeklyHappinessDrain);
    expect(lonely.stats.happiness).toBe(50 - so.lonely_happiness - tuning.weeklyHappinessDrain);
  });

  it('a committed partner splits the groceries', () => {
    const s = fed({ relationships: 40 });
    s.romance = { match: 'kai', spark: 60, status: 'committed', sawThisWeek: true, exes: [] };
    const before = s.money;
    endWeek(s, tuning, undefined, undefined, undefined, undefined, content);
    expect(s.money).toBe(before + so.partner_split);
  });

  it('creator shifts pay more with more Clout', () => {
    const low = newState(tuning), high = newState(tuning);
    for (const s of [low, high]) { s.job = { id: 'creator', rung: 0, shifts: 0 }; s.at = 'influence_factory'; }
    high.stats.influence = 60;
    const shift = actionsAt(low, content, 'influence_factory').find(a => a.shift)!;
    act(low, content, tuning, shift.id, fixed(0.5)); act(high, content, tuning, shift.id, fixed(0.5));
    expect(high.today.pay).toBeGreaterThan(low.today.pay);
  });
});
