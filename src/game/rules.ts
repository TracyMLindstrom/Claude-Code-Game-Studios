// The game's rules: plain TypeScript with no browser in it, so Vitest can run
// them in Node (tests/unit/). Everything that touches the page is in main.ts.
// Design source: design/open-decisions.md, production/prototype-scope.md.

/** The 0-100 stats. Relationships and influence are shown but frozen in the prototype. */
export type StatKey = 'career' | 'education' | 'health' | 'happiness' | 'relationships' | 'influence';

/** The two goals the prototype offers. */
/** The six life goals the player sets with sliders at the start: the classic four, plus Love and Clout (Tracy, 12-09). */
export type GoalKey = 'wealth' | 'happiness' | 'education' | 'career' | 'love' | 'clout';
export const GOAL_KEYS: GoalKey[] = ['wealth', 'happiness', 'education', 'career', 'love', 'clout'];
/** The player's targets, 10 to 100 each. Wealth points are net worth divided by `wealthPerPoint`. */
export type Targets = Record<GoalKey, number>;

/** One rung of a job's promotion ladder. */
export interface Rung {
  title: string;
  /** Hourly wage in dollars (cents allowed). */
  pay: number;
  /** Extra dollars an hour for each point of Clout (creator work). */
  clout_pay?: number;
  /** Health change per turn of work on this rung (physical work). */
  health?: number;
  /** The outfit id this rung's dress code needs (data outfits). */
  dress?: string;
  needs?: { shifts?: number; education?: number; career?: number; /** Any one of these degree ids. */ degree?: string[] };
}

/** A job the player can hold. */
export interface Job {
  title: string;
  employer: string;
  rungs: Rung[];
  /** What the hiring manager says when you get any role here. */
  hired?: string;
}

/** One thing to do at a stop. */
export interface Action {
  id: string;
  label: string;
  turns: number;
  /** Money change; a shift's pay comes from the job instead. */
  money?: number;
  effects: Partial<Record<StatKey, number>>;
  /** Counts as food: true or 1 for this week, a number for that many weeks. */
  feeds?: boolean | number;
  /** Buy the paper: it reveals next week's market headline. */
  paper?: boolean;
  /** Rent at home: pay back rent now, or ask the landlord for more time. */
  rentDesk?: 'payback' | 'extension';
  /** Sign a lease at this apartment. */
  /** A pixel icon id: shown as a picture tile with `short` and the price, like a shop shelf. */
  icon?: string;
  short?: string;
  /** Move into this apartment's stop id, signed at the rent office. */
  lease?: string;
  /** Buy this knickknack id for your apartment. */
  item?: string;
  /** A Bank of Regrets service. */
  bank?: 'deposit' | 'withdraw' | 'borrow' | 'repay';
  /** Buy or sell shares of this ticker. */
  trade?: { ticker: string; side: 'buy' | 'sell' };
  /** Work a shift of this job id. */
  shift?: string;
  /** Apply for this job id. */
  apply?: string;
  /** The rung applied for, 0 for the entry role. */
  rung?: number;
  /** Ask for a promotion at this job id. */
  promote?: string;
  /** Buy this outfit id. */
  outfit?: string;
  /** Attend one class toward this degree id. Classes are free once enrolled. */
  degree?: string;
  /** Pay this degree's one-time enrollment fee. */
  enroll?: string;
  lottery?: { chance: number; prize: number };
  /** Love.exe: swipe for a match (or, if you have one, get caught swiping). */
  swipe?: boolean;
  /** Love.exe: a date of this kind with your current match. */
  date?: DateKind;
  /** Love.exe: ask your match to make it official. */
  dtr?: boolean;
  /** Love.exe: end it with your current match. */
  breakup?: boolean;
  result: string;
  win_result?: string;
}

/** The kinds of date Love.exe offers. Each match secretly prefers some of them. */
export type DateKind = 'cheap' | 'fancy' | 'active' | 'brainy' | 'homebody';

/** Someone you can match with at Love.exe. Their bio hints at the dates they like; it never says. */
export interface Match {
  id: string;
  name: string;
  age: number;
  bio: string;
  likes: DateKind[];
  /** Said when it becomes official. */
  yes: string;
  /** Left on read when they ghost you. */
  ghost: string;
  portrait: Record<string, string>;
}

/** Love.exe's knobs (data/board_stops.json "dating"). */
export interface DatingTuning {
  /** Weekly lines that say how your love life felt; {name} is the match. */
  feel?: { dating?: string; committed?: string; fading?: string; ghosted?: string };
  match_chance: number;
  start_spark: number;
  date_spark: number;
  like_bonus: number;
  dating_at: number;
  committed_at: number;
  weekly_fade: number;
  swipe_while_taken: number;
  weekly_happiness: { dating: number; committed: number };
}

/** Where your love life stands. Spark is hidden; the game shows it only as hearts. */
export interface Romance {
  match: string | null;
  spark: number;
  status: 'single' | 'talking' | 'dating' | 'committed';
  sawThisWeek: boolean;
  exes: string[];
}

/** Love and Clout's weekly payoffs: brand deals, friends who show up, loneliness, a partner who splits groceries. */
export interface SocialTuning {
  /** Weekly lines that say how your people made you feel. */
  feel?: { close?: string; lonely?: string; split?: string };
  sponsor_at: number;
  sponsor_per_point: number;
  close_at: number;
  close_happiness: number;
  lonely_at: number;
  lonely_happiness: number;
  partner_split: number;
}

/** Grade tiers: the first entry whose `min` the score reaches wins (list them high to low). */
export type Tiers = { min: number; text: string }[];
/** The Quarterly Life Review's words. Which award and traits apply is decided in code from what you did. */
export interface ReviewText {
  grades: Record<'wealth' | 'career' | 'education' | 'happiness' | 'health' | 'love' | 'clout', Tiers>;
  awards: Record<string, { title: string; why: string }>;
  traits: Record<string, string>;
}

/** A stop on the board. */
export interface Stop {
  id: string;
  name: string;
  short: string;
  /** What its painted sign says, when not `short`. */
  sign?: string;
  kind?: string;
  sprite: string;
  colors: [string, string];
  flavor: string;
  actions: Action[];
  /** For apartments: base weekly rent before inflation, and the rest bonus for ending the week here. */
  rent?: number;
  home_bonus?: number;
}

/** A knickknack you can buy; it shows up in your apartment. */
export interface Item {
  name: string;
  /** A short shelf label. */
  short?: string;
  price: number;
  /** One-time Happiness when bought. */
  happiness: number;
  /** The stop that sells it. */
  store: string;
  /** Extra turns every week (all items together are capped by max_bonus_turns). */
  turns?: number;
  /** Stat changes every week you own it. */
  weekly?: Partial<Record<StatKey, number>>;
  result: string;
}

/** A degree at Totally Real University: attend `classes` classes to earn its diploma. */
export interface Degree {
  name: string;
  short: string;
  track: string;
  classes: number;
  /** One-time enrollment fee for the whole degree; classes themselves are free. */
  cost: number;
  turns: number;
  education_per_class: number;
  diploma_bonus: number;
  /** Any one of these degrees unlocks this one; empty means open to all. */
  requires: string[];
  /** Chance a class is lost to doomscrolling. */
  distraction?: number;
  /** Paid with a student loan instead of cash. */
  loan?: boolean;
  blurb: string;
}

/** A short, funny recap of the player's weekend, shown when a new week starts. */
export interface WeekendRecap {
  text: string;
  money: number;
  effects: Partial<Record<StatKey, number>>;
}

/** A funny stock at Bank of Regrets. */
export interface Stock {
  name: string;
  /** Starting price. */
  price: number;
  /** Random weekly swing, as a fraction of price. */
  volatility: number;
  /** Steady weekly drift, as a fraction of price. */
  trend: number;
  blurb: string;
}

/** A city event that moves the market; the paper hints at it a week early. */
export interface MarketEvent {
  id: string;
  /** The paper's hint, read the week before. */
  paper: string;
  /** The ticker headline the week it happens. */
  news: string;
  /** Price change per ticker, as a fraction. */
  moves: Record<string, number>;
  /** Multiplies the price of food that week. */
  food_price?: number;
  /** Multiplies every price, rent included, for the rest of the game. */
  price_level?: number;
  /** Multiplies new-lease rents for a few weeks (a recession), and for how many. */
  rent_dip?: number;
  rent_dip_weeks?: number;
  /** A downturn: wages run at this fraction for `wage_weeks` weeks. */
  wage_cut?: number;
  wage_weeks?: number;
  /** A downturn's chance to lay you off (at most once a game), and the line that says so. */
  layoff_chance?: number;
  layoff_line?: string;
}

/** A porch pirate or scam: takes this share of your cash on hand. */
export interface Theft { title: string; text: string; pct: number }

/** The AI rival's progress toward the same goals the player set. */
export interface RivalState { scores: Targets; line: string; /** The stop where Ryder's car is parked this week. */ at?: string }

/** The Bank of Regrets' rare "rounding incident": a weekly chance, at most once a chapter. */
export interface BankGlitchTuning { chance: number; pct_min: number; pct_max: number; min_savings: number; lines: string[] }

/** A glitch picked for this weekend: what share of savings it eats, and its line. */
export interface BankGlitch { pct: number; line: string }

/** What the market did over the weekend, for the summary screen. */
export interface MarketReport {
  /** The big news that hit this week, if any. */
  event?: MarketEvent;
  moves: { ticker: string; from: number; to: number }[];
  /** The downturn cost you your job: its title and the paper's line. */
  layoff?: { job: string; line: string };
}

/** A surprise bill that lands at the start of a week. */
export interface SurpriseBill {
  title: string;
  from: string;
  text: string;
  amount: number;
  /** Medical bills are more likely when Health is low. */
  medical: boolean;
}

/** Everything the rules read from data/board_stops.json. */
export interface Content {
  /** What the Job Center says when an application is turned down; the real reason stays hidden. */
  job_rejections?: { closed?: string; experience?: string };
  surprise_bills?: SurpriseBill[];
  /** Chance each weekend that some of your cash on hand is stolen; the bank is safe. */
  theft_chance?: number;
  thefts?: Theft[];
  /** Chance each role is hiring in a given week: entry roles, and the rest. */
  hiring?: { entry_chance: number; other_chance: number };
  /** People you can match with at Love.exe, and how dating behaves. */
  matches?: Match[];
  dating?: DatingTuning;
  /** The Quarterly Life Review's words: grade tiers per category, awards and traits (data "review"). */
  review?: ReviewText;
  /** What Love and Clout do for you each week (data "social"). */
  social?: SocialTuning;
  /** The week's mood word. */
  mood?: MoodTuning;
  /** Ryder's usual stops: his car parks at one each week (single-player). */
  rival_haunts?: string[];
  /** The ticker line when Ryder's car is spotted; {stop} is the stop's name. */
  rival_watch?: string;
  /** Gentle first-week nudges, shown in the middle of the board. */
  hints?: { weeks: number; job: string; food: string; home: string; rent: string };
  /** Playable characters picked at the start (portrait and walker palettes; cosmetic). */
  characters?: { id: string; name: string; tagline: string; walker: Record<string, string>; perk?: Perk; [k: string]: unknown }[];
  /** One character behind each stop's counter: snarky greetings, and lines for the hire card. */
  clerks?: Record<string, { name: string; look?: Record<string, string>; lines: string[]; hire?: string[]; portrait?: Record<string, string> }>;
  /** The AI rival. */
  rival?: { name: string; tagline: string; sore_loser: string; smug_winner: string; week_lines: string[] };
  surprise_chance?: number;
  stocks?: Record<string, Stock>;
  items?: Record<string, Item>;
  bank?: { step: number; loan_step: number; loan_max: number; repay_step: number; savings_rate: number; loan_rate: number; glitch?: BankGlitchTuning };
  /** The cap on extra weekly turns from gadgets. */
  max_bonus_turns?: number;
  market_events?: MarketEvent[];
  /** Shares bought per tap. */
  shares_per_trade?: number;
  /** How many big news events a game has. */
  events_per_game?: { min: number; max: number };
  headlines?: string[];
  jobs: Record<string, Job>;
  stops: Stop[];
  weekend_recaps?: WeekendRecap[];
  degrees: Record<string, Degree>;
  /** Outfits by id; a higher rank meets any lower dress code. */
  outfits: Record<string, { name: string; detail: string; rank: number }>;
}

/** Every tuning value the rules read, from data/config.json. */
/** The week's mood word: thresholds on the week's Health + Happiness change (data: mood). */
export interface MoodTuning { words: { at_least: number; word: string }[]; low_at: number; low_word: string; line: string }

export interface Tuning {
  turnsPerWeek: number;
  /** Hours in one turn of work. */
  workHours: number;
  /** Board spaces the car covers per turn of travel. */
  slotsPerTurn: number;
  weeksPerGame: number;
  /** How fast the rival grows: 1 is his natural pace. */
  rivalPace: number;
  startMoney: number;
  rent: number;
  /** Rent is due at the end of every this-many weeks. */
  rentPeriod: number;
  lateFee: number;
  shortRentHappiness: number;
  startHealth: number;
  startHappiness: number;
  weeklyHealthDrain: number;
  weeklyHappinessDrain: number;
  hungerHealth: number;
  /** Turns lost next week after a week without food. */
  hungerTurns: number;
  hungerHappiness: number;
  homeBonus: number;
  crisisThreshold: number;
  lowHealthThreshold: number;
  lowHealthPayCut: number;
  promotionCareerBonus: number;
  outfitWeeks: number;
  /** Each goal slider starts here. */
  goalDefault: number;
  /** Starting slider values for Love and Clout, which start at different places than the others. */
  loveGoalDefault: number; cloutGoalDefault: number;
  /** Dollars of net worth per wealth point. */
  wealthPerPoint: number;
  /** No surprise bills or thefts in the first this-many weeks (a forgiving start). */
  graceWeeks: number;
  /** From this week on, every price creeps up by weeklyPriceCreep each week. */
  squeezeFromWeek: number; weeklyPriceCreep: number;
}

/** The player's job: which one and which rung. */
export interface HeldJob {
  id: string;
  rung: number;
  shifts: number;
}

/** The game's own state; window.game.state reports it to the checks. */
export interface State {
  /** Your love life at Love.exe. */
  romance: Romance;
  /** Which 12-week chapter of this life you're in (1 for the first). */
  chapter: number;
  /** Hours worked and pay earned today, paid out when you leave work. */
  today: { hours: number; pay: number };
  week: number;
  turnsLeft: number;
  money: number;
  debt: number;
  stats: Record<StatKey, number>;
  goal: Targets;
  /** The stop the car is parked at. */
  at: string;
  ateThisWeek: boolean;
  /** Extra weeks of food already bought. */
  pantry: number;
  job: HeldJob | null;
  /** The outfit being worn, and the weeks before it goes out of style. */
  outfit: string;
  outfitWeeksLeft: number;
  /** Classes attended per degree id. */
  classes: Record<string, number>;
  /** Shifts worked at any job this game: experience that counts when applying. */
  experience: number;
  /** Degree ids the player has paid the enrollment fee for. */
  enrolled: string[];
  /** Degree ids earned, in order. */
  diplomas: string[];
  /** Student loan balance: counts against net worth. */
  loan: number;
  /** Share prices and shares owned, by ticker. */
  prices: Record<string, number>;
  shares: Record<string, number>;
  /** This week's market event id, and next week's (the paper hints at it). */
  event: string | null;
  nextEvent: string | null;
  /** The week the paper was last read. */
  paperWeek: number;
  /** Which weeks big news hits, by week number. */
  eventWeeks: Record<number, string>;
  /** Every price, rent included, is multiplied by this (inflation). */
  priceLevel: number;
  /** New-lease rents are multiplied by `rentDip` while `rentDipWeeks` is above 0 (a recession). */
  rentDip: number;
  rentDipWeeks: number;
  /** Wages run at this fraction during a downturn, for this many more weeks. */
  wageLevel: number;
  wageWeeks: number;
  /** A downturn has already laid you off once (it never happens twice). */
  laidOff: boolean;
  /** The chapter the bank last glitched in (0 for never). */
  glitchChapter: number;
  /** Which roles are hiring this week, by `job:rung`; a missing key means hiring. */
  hiring: Record<string, boolean>;
  /** The AI rival. */
  rival: RivalState;
  /** The apartment you rent, the weekly rent locked in when you signed, and its rest bonus. */
  home: string;
  rent: number;
  homeBonus: number;
  /** Knickknacks and gadgets owned, in the order bought. */
  items: string[];
  /** This week's rent is deferred a week, and whether the one extension a game is used up. */
  extension: boolean;
  extensionUsed: boolean;
  /** Scratch-offs bought this week, and what they quietly won (announced next week). */
  tickets: number;
  pendingWinnings: number;
  /** Money in savings, and the bank loan owed. */
  savings: number;
  bankLoan: number;
  /** What the loan is called: a character's starting debt keeps its own name, e.g. "flight school loan". */
  loanLabel?: string;
  /** Extra turns each week from gadgets, and stat changes every week from them. */
  bonusTurns: number;
  weeklyFx: Partial<Record<StatKey, number>>;
  over: boolean;
  won: boolean;
}

/** What one action did, for the result message. */
export interface Outcome {
  ok: boolean;
  /** Why it could not be done, when ok is false. */
  reason?: string;
  message: string;
  money: number;
  effects: Partial<Record<StatKey, number>>;
  /** The degree id just finished, when this class earned a diploma. */
  diploma?: string;
  /** The front-page headline, when this was buying the paper. */
  headline?: string;
  /** A love-life moment worth a full card: a new match, or making it official. */
  romance?: 'match' | 'dating' | 'official' | 'caught' | 'breakup';
}

/** What the end of a week did, for the summary screen. */
export interface WeekReport {
  week: number;
  /** The weekend before the next week, when there is a next week. */
  weekend?: { text: string; money: number; effects: Partial<Record<StatKey, number>> };
  /** A surprise bill that landed this weekend, and what was paid now versus added to debt. */
  surprise?: { bill: SurpriseBill; paid: number; owed: number };
  /** Scratch-off winnings announced this weekend. */
  lottery?: { tickets: number; won: number };
  /** Cash stolen this weekend. */
  theft?: { theft: Theft; amount: number };
  /** You skipped food, so next week has fewer turns. */
  hungryTurns?: number;
  /** Rent you could not cover this week: what you paid and what you now owe. */
  rentShort?: { paid: number; owed: number };
  /** Brand-deal money from your Clout this week. */
  sponsor?: number;
  /** Your match ghosted you this weekend (their id). */
  ghosted?: string;
  /** One word for how the week left you, and the line that says it. Never a number. */
  mood?: { word: string; line: string };
  /** 'warning': your clothes give out after next week. 'worn': they gave out; you're in the box. */
  wardrobe?: 'warning' | 'worn';
  /** The bank's rounding incident this weekend: what it took from savings. */
  glitch?: { amount: number; line: string };
  /** The race is over: you reached 100% of your goals. */
  raceWon?: boolean;
  /** The race is over: your rival got there first. */
  rivalWon?: boolean;
  /** A 12-week chapter ended with the race still on: time for the quarterly review. */
  chapterEnd?: boolean;
  lines: { label: string; money?: number; effects?: Partial<Record<StatKey, number>> }[];
  over: boolean;
  won: boolean;
}

/** The stats that can be "in crisis" and block a win. */
export const CRISIS_STATS: StatKey[] = ['health', 'happiness'];

/** The stats that move: all six, Love and Clout included. */
export const ACTIVE_STATS: StatKey[] = ['career', 'education', 'health', 'happiness', 'relationships', 'influence'];

/** The rent office's stop id: leases, back rent and asking for more time. */
export const RENT_OFFICE = 'rent_office';

/** The home stop's id. */
export const HOME = 'econonest';

/** Reads data/config.json's { value } entries into Tuning. */
export function tuningFrom(config: Record<string, unknown>): Tuning {
  const v = (k: string, fallback?: number): number => (config[k] as { value: number } | undefined)?.value ?? fallback ?? NaN;
  return {
    turnsPerWeek: v('turns_per_week'), workHours: v('work_hours_per_turn'), weeksPerGame: v('weeks_per_game'), rivalPace: v('rival_pace', 1), slotsPerTurn: v('travel_slots_per_turn'),
    startMoney: v('start_money'), rent: v('rent'), rentPeriod: v('rent_period_weeks'), lateFee: v('late_fee'), shortRentHappiness: v('short_rent_happiness'),
    startHealth: v('start_health'), startHappiness: v('start_happiness'),
    weeklyHealthDrain: v('weekly_health_drain'), weeklyHappinessDrain: v('weekly_happiness_drain'),
    hungerHealth: v('hunger_health'), hungerTurns: v('hunger_turns'), hungerHappiness: v('hunger_happiness'),
    homeBonus: v('home_bonus'), crisisThreshold: v('crisis_threshold'),
    lowHealthThreshold: v('low_health_threshold'), lowHealthPayCut: v('low_health_pay_cut'),
    promotionCareerBonus: v('promotion_career_bonus'), outfitWeeks: v('outfit_weeks'),
    goalDefault: v('goal_default'), loveGoalDefault: v('goal_default_love'), cloutGoalDefault: v('goal_default_clout'), wealthPerPoint: v('wealth_per_point'),
    graceWeeks: v('grace_weeks', 0), squeezeFromWeek: v('squeeze_from_week', 99), weeklyPriceCreep: v('weekly_price_creep', 0),
  };
}

/**
 * A seeded random number generator (mulberry32). Every gameplay random call
 * reads one of these, never Math.random, so a replay repeats exactly.
 */
export function makeRng(seed: number): () => number {
  let s = seed | 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), s | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A new game's state. */
/** Every slider at its starting value. */
export function defaultTargets(tuning: Tuning): Targets {
  return { wealth: tuning.goalDefault, happiness: tuning.goalDefault, education: tuning.goalDefault, career: tuning.goalDefault, love: tuning.loveGoalDefault, clout: tuning.cloutGoalDefault };
}

/** A character's starting trade-off: what they begin the game with, good and bad. */
export interface Perk {
  /** One line the setup screen shows, e.g. "+$300 savings, owes $400 on flight school". */
  text: string;
  money?: number; savings?: number; bankLoan?: number; experience?: number;
  /** Names a starting loan, e.g. "flight school loan", so it never reads as one you took out. */
  loanLabel?: string;
  diplomas?: string[];
  stats?: Partial<Record<StatKey, number>>;
}

/** Applies a character's perk to a fresh state. Stats stay within 0 to 100; cash never starts below zero. */
export function applyPerk(state: State, perk?: Perk): State {
  if (!perk) return state;
  state.money = Math.max(0, state.money + (perk.money ?? 0));
  state.savings += perk.savings ?? 0;
  state.bankLoan += perk.bankLoan ?? 0;
  if (perk.bankLoan && perk.loanLabel) state.loanLabel = perk.loanLabel;
  state.experience += perk.experience ?? 0;
  for (const dg of perk.diplomas ?? []) if (!state.diplomas.includes(dg)) state.diplomas.push(dg);
  for (const [k, v] of Object.entries(perk.stats ?? {}) as [StatKey, number][]) state.stats[k] = Math.max(0, Math.min(100, state.stats[k] + v));
  return state;
}

export function newState(tuning: Tuning, goal: Targets = defaultTargets(tuning)): State {
  return {
    romance: { match: null, spark: 0, status: 'single', sawThisWeek: false, exes: [] },
    today: { hours: 0, pay: 0 }, chapter: 1,
    week: 1, turnsLeft: tuning.turnsPerWeek, money: tuning.startMoney, debt: 0,
    stats: { career: 0, education: 0, health: tuning.startHealth, happiness: tuning.startHappiness, relationships: 40, influence: 5 },
    goal, at: HOME, ateThisWeek: false, pantry: 0, job: null, outfit: 'comfy', outfitWeeksLeft: tuning.outfitWeeks, classes: {}, experience: 0, enrolled: [], diplomas: [], loan: 0, prices: {}, shares: {}, event: null, nextEvent: null, paperWeek: 0, eventWeeks: {}, priceLevel: 1, rentDip: 1, rentDipWeeks: 0, wageLevel: 1, wageWeeks: 0, laidOff: false, glitchChapter: 0, hiring: {}, rival: { scores: { wealth: Math.round(tuning.startMoney / tuning.wealthPerPoint), happiness: tuning.startHappiness, education: 0, career: 0, love: 40, clout: 5 }, line: '' }, home: HOME, rent: tuning.rent, homeBonus: tuning.homeBonus, items: [], extension: false, extensionUsed: false, tickets: 0, pendingWinnings: 0, savings: 0, bankLoan: 0, bonusTurns: 0, weeklyFx: {}, over: false, won: false,
  };
}

/** True when the player can enroll in this degree: open, or a required degree earned. */
export function degreeUnlocked(state: State, degree: Degree): boolean {
  return degree.requires.length === 0 || degree.requires.some(r => state.diplomas.includes(r));
}

/** The University's actions now: enroll in an unlocked degree once (a fee), then attend its free classes. */
export function degreeActions(state: State, content: Content): Action[] {
  return Object.entries(content.degrees)
    .filter(([id, deg]) => degreeUnlocked(state, deg) && !state.diplomas.includes(id))
    .map(([id, deg]): Action => !state.enrolled.includes(id) ? ({
      id: `enroll:${id}`,
      label: `Enroll: ${deg.name}`,
      turns: 1,
      money: deg.loan ? 0 : -deg.cost,
      effects: {},
      enroll: id,
      result: 'Enrolled. You got a lanyard and an email address you will never check.',
    }) : ({
      id: `class:${id}`,
      label: `${deg.short}: class ${(state.classes[id] ?? 0) + 1} of ${deg.classes}`,
      turns: deg.turns,
      money: 0,
      effects: { education: deg.education_per_class },
      degree: id,
      result: 'Class attended. You took notes, or at least photos of the slides.',
    }));
}

/** The trades Bank of Regrets offers now: buy a lot of each stock, sell what you own. */
export function stockActions(state: State, content: Content): Action[] {
  const lot = content.shares_per_trade ?? 5;
  const out: Action[] = [];
  for (const [t, st] of Object.entries(content.stocks ?? {})) {
    const price = state.prices[t] ?? st.price;
    out.push({ id: `buy:${t}`, label: `Buy ${lot} ${t} (${st.name}) at $${price}`, turns: 0, money: -price * lot, effects: {},
      trade: { ticker: t, side: 'buy' }, result: `You own ${t} now. You will check it constantly.` });
    const own = state.shares[t] ?? 0;
    if (own) {
      const n = Math.min(lot, own);
      out.push({ id: `sell:${t}`, label: `Sell ${n} ${t} at $${price}`, turns: 0, money: price * n, effects: {},
        trade: { ticker: t, side: 'sell' }, result: 'Sold. You will now watch it go up without you.' });
    }
  }
  return out;
}

/** Weekly rent for a new lease at an apartment today, after inflation. */
export function marketRent(state: State, stop: Stop): number {
  return Math.round((stop.rent ?? 0) * state.priceLevel * (state.rentDipWeeks > 0 ? state.rentDip : 1));
}

/** Things for sale at a store that you don't own yet. */
export function itemActions(state: State, content: Content, stopId: string): Action[] {
  return Object.entries(content.items ?? {}).filter(([id, it]) => it.store === stopId && !state.items.includes(id)).map(([id, it]) => ({
    id: `item:${id}`, label: `Buy ${it.name}`, short: it.short ?? it.name, icon: id, turns: 0, money: -it.price, effects: { happiness: it.happiness }, item: id, result: it.result,
  }));
}

/** The Job Center's openings: every role at every business, entry roles first. */
export function hireActions(content: Content): Action[] {
  return Object.entries(content.jobs).flatMap(([id, job]) => job.rungs.map((rg, i) => ({
    id: `apply:${id}:${i}`, label: `Apply: ${rg.title}`, turns: 1, money: 0, effects: {}, apply: id, rung: i,
    result: job.hired ?? 'You got the job.',
  })));
}

/** Why a role's needs are not met, or null. `worked` is the shifts that count toward it. */
export function rungBlocker(state: State, content: Content, rg: Rung, worked: number, workedWhat: string): string | null {
  const n = rg.needs ?? {};
  if (n.shifts && worked < n.shifts) return `Needs ${n.shifts} ${workedWhat} (${worked} so far)`;
  if (n.education && state.stats.education < n.education) return `Needs Education ${n.education}`;
  if (n.degree && !n.degree.some(dg => state.diplomas.includes(dg))) {
    return `Needs a diploma: ${n.degree.map(dg => content.degrees[dg].short).join(' or ')}`;
  }
  if (n.career && state.stats.career < n.career) return `Needs Career ${n.career}`;
  return dressBlocker(state, content, rg.dress);
}

/** Every action at a stop right now: its own, plus degree classes, trades, leases or knickknacks. */
export function actionsAt(state: State, content: Content, stopId: string): Action[] {
  const stop = stopById(content, stopId);
  const own = stop.actions;
  // An apartment you don't rent is just a building: leases are signed at the rent office.
  if (stop.rent !== undefined && state.home !== stopId) return [];
  const items = itemActions(state, content, stopId);
  if (items.length) return [...own, ...items];
  if (stopId === 'university') return [...degreeActions(state, content), ...own];
  if (stopId === 'employment') return [...hireActions(content), ...own];
  if (stopId === RENT_OFFICE) {
    const desk: Action[] = content.stops.filter(st => st.rent !== undefined && st.id !== state.home).map(st => ({
      id: `lease:${st.id}`, label: `Move to ${st.name}: $${marketRent(state, st)} a month, locked in`, turns: 1, money: -marketRent(state, st),
      effects: {}, lease: st.id, result: 'Lease signed. The deposit is gone forever, as is tradition.',
    }));
    if (state.debt > 0) desk.push({ id: 'payback', label: `Pay what you owe ($${state.debt})`, turns: 0, money: -state.debt, effects: {}, rentDesk: 'payback',
      result: 'Paid in full. Your landlord replied with a thumbs-up, the most emotion they have ever shown.' });
    desk.push({ id: 'extension', label: 'Ask the landlord for more time', turns: 1, money: 0, effects: { happiness: -3 }, rentDesk: 'extension',
      result: 'The landlord sighed and said "just this once." Lots of eye contact.' });
    return [...own, ...desk];
  }
  if (stopId === 'bank') return [...own, ...stockActions(state, content)];
  return own;
}

/** This week's market event, if any. */
export function currentEvent(state: State, content: Content): MarketEvent | undefined {
  return content.market_events?.find(e => e.id === state.event);
}

/** Sets starting prices and picks the 1 to 3 weeks big news will hit (never week 1). */
export function startMarket(state: State, content: Content, tuning: Tuning, rng: () => number): void {
  for (const [t, st] of Object.entries(content.stocks ?? {})) state.prices[t] = st.price;
  scheduleNews(state, content, tuning, rng);
}

/** Picks the 1 to 3 weeks of this chapter that big news will hit (never week 1). */
export function scheduleNews(state: State, content: Content, tuning: Tuning, rng: () => number): void {
  const { min, max } = content.events_per_game ?? { min: 1, max: 3 };
  const weeks = Array.from({ length: Math.max(0, tuning.weeksPerGame - 1) }, (_, i) => i + 2);
  const count = Math.min(weeks.length, min + Math.floor(rng() * (max - min + 1)));
  const pool = [...(content.market_events ?? [])];
  state.eventWeeks = {};
  for (let i = 0; i < count && pool.length; i++) {
    const w = weeks.splice(Math.floor(rng() * weeks.length), 1)[0];
    state.eventWeeks[w] = pool.splice(Math.floor(rng() * pool.length), 1)[0].id;
  }
  state.nextEvent = state.eventWeeks[state.week + 1] ?? null;
}

/**
 * Starts the new week's market: any big news scheduled for this week hits, prices move
 * by it plus their trend and a random swing, and the paper learns about next week.
 */
export function advanceMarket(state: State, content: Content, rng: () => number): MarketReport {
  const ev = content.market_events?.find(e => e.id === state.eventWeeks[state.week]);
  state.event = ev?.id ?? null;
  if (state.rentDipWeeks > 0) state.rentDipWeeks -= 1;
  if (ev?.rent_dip) { state.rentDip = ev.rent_dip; state.rentDipWeeks = ev.rent_dip_weeks ?? 3; }
  if (ev?.price_level) state.priceLevel = Math.round(state.priceLevel * ev.price_level * 100) / 100;
  // Downturns: wages dip for a few weeks, and rarely (once a game at most) the job goes too.
  if (state.wageWeeks > 0) { state.wageWeeks -= 1; if (state.wageWeeks === 0) state.wageLevel = 1; }
  if (ev?.wage_cut) { state.wageLevel = ev.wage_cut; state.wageWeeks = ev.wage_weeks ?? 3; }
  let layoff: MarketReport['layoff'];
  if (ev?.layoff_chance && state.job && !state.laidOff && rng() < ev.layoff_chance) {
    const title = content.jobs[state.job.id]?.rungs[state.job.rung]?.title ?? 'your job';
    state.job = null; state.laidOff = true;
    layoff = { job: title, line: ev.layoff_line ?? 'Your position has been "sunset." Your experience stays with you.' };
  }
  const moves: MarketReport['moves'] = [];
  for (const [t, st] of Object.entries(content.stocks ?? {})) {
    const from = state.prices[t] ?? st.price;
    const change = (ev?.moves[t] ?? 0) + st.trend + (rng() * 2 - 1) * st.volatility;
    const to = Math.max(1, Math.round(from * (1 + change)));
    state.prices[t] = to;
    moves.push({ ticker: t, from, to });
  }
  state.nextEvent = state.eventWeeks[state.week + 1] ?? null;
  return { event: ev, moves, layoff };
}

/** True when rent is due at the end of this week: every `rentPeriod` weeks. */
export function rentDue(state: State, tuning: Tuning): boolean {
  return state.week % tuning.rentPeriod === 0;
}

/** Weeks until rent is next due, counting this one (1 means at the end of this week). */
export function weeksToRent(state: State, tuning: Tuning): number {
  return tuning.rentPeriod - ((state.week - 1) % tuning.rentPeriod);
}

/** Your rent per period: locked at what you signed for, whatever inflation does. */
export function rentNow(state: State, _tuning?: Tuning): number {
  return state.rent;
}

/** The value of all shares owned at today's prices. */
export function portfolioValue(state: State): number {
  return Object.entries(state.shares).reduce((sum, [t, n]) => sum + n * (state.prices[t] ?? 0), 0);
}

/** Finds a stop by id. */
export function stopById(content: Content, id: string): Stop {
  const s = content.stops.find(x => x.id === id);
  if (!s) throw new Error(`No stop ${id}`);
  return s;
}

/** Drives to another stop: one turn, or nothing when already there. */
/**
 * Turns a drive costs: the short way round the board, `slotsPerTurn` spaces per
 * turn, at least one. Travel spends the same weekly time as everything else, so
 * where you go is a real choice.
 */
export function travelCost(board: string[], from: string, to: string, slotsPerTurn: number): number {
  const n = board.length, a = board.indexOf(from), b = board.indexOf(to);
  if (a < 0 || b < 0 || a === b) return a === b ? 0 : 1;
  const steps = Math.min((b - a + n) % n, (a - b + n) % n);
  return Math.max(1, Math.ceil(steps / Math.max(1, slotsPerTurn)));
}

export function travel(state: State, to: string, cost = 1): Outcome {
  if (state.over) return fail('The game is over.');
  if (state.at === to) return { ok: true, message: '', money: 0, effects: {} };
  if (state.turnsLeft < 1) return fail('No turns left this week.');
  if (state.turnsLeft < cost) return fail(`That drive takes ${cost} turns. You have ${state.turnsLeft}.`);
  const paid = payday(state);
  state.turnsLeft -= cost;
  state.at = to;
  return { ok: true, message: '', money: paid, effects: {} };
}

/** Clocks out: today's pay lands in your cash, rounded to the dollar. Returns what was paid. */
export function payday(state: State): number {
  const paid = Math.round(state.today.pay);
  state.money += paid;
  state.today = { hours: 0, pay: 0 };
  return paid;
}

/** The held job's hourly wage right now: base, plus Clout for creators, less any low-health cut. */
export function hourlyWage(state: State, content: Content, tuning: Tuning): number {
  if (!state.job) return 0;
  const rung = content.jobs[state.job.id].rungs[state.job.rung];
  const cut = state.stats.health < tuning.lowHealthThreshold ? tuning.lowHealthPayCut : 0;
  const clout = rung.clout_pay ? state.stats.influence * rung.clout_pay : 0;
  return Math.round((rung.pay + clout) * (1 - cut) * (state.wageLevel ?? 1) * 100) / 100;
}

/** What one Work (one turn) earns right now: the hourly wage times the hours in a turn, unrounded. */
export function shiftPay(state: State, content: Content, tuning: Tuning): number {
  return hourlyWage(state, content, tuning) * tuning.workHours;
}

/** The money and stat changes an action would make, shown before the player commits. */
export function preview(state: State, content: Content, tuning: Tuning, action: Action): { money: number; effects: Partial<Record<StatKey, number>> } {
  const effects = { ...action.effects };
  let money = action.money ?? 0;
  const ev = currentEvent(state, content);
  if (action.bank === 'repay') money = -Math.min(-money, state.bankLoan);
  if (money < 0 && !action.trade && !action.lease && !action.bank) money = Math.round(money * state.priceLevel);
  if (action.feeds && ev?.food_price && money < 0) money = Math.round(money * ev.food_price);
  if (action.shift && state.job?.id === action.shift) {
    money = 0; // the day's pay lands when you leave work
    const rung = content.jobs[action.shift].rungs[state.job.rung];
    if (rung.health) effects.health = (effects.health ?? 0) + rung.health;
  }
  return { money, effects };
}

/** Why the current outfit fails a dress code, or null when it passes. */
export function dressBlocker(state: State, content: Content, dress?: string): string | null {
  const have = content.outfits[state.outfit];
  if (have.rank < 0) return 'You are wearing a shipping box. Buy clothes at Thrifty Mart';
  if (!dress) return null;
  const need = content.outfits[dress];
  return have.rank >= need.rank ? null : `Dress code: needs ${need.name} (Thrifty Mart)`;
}

/** Why an action can't be done now, or null when it can. */
export function blocker(state: State, content: Content, tuning: Tuning, action: Action): string | null {
  if (state.over) return 'The game is over.';
  if (state.turnsLeft < action.turns) return `Needs ${action.turns} turn${action.turns === 1 ? '' : 's'}`;
  if (action.shift && state.job?.id !== action.shift) return 'Needs a job here (apply at the Job Center)';
  if (action.shift && state.job) {
    const dress = dressBlocker(state, content, content.jobs[state.job.id].rungs[state.job.rung].dress);
    if (dress) return dress;
  }
  if (action.apply && state.job?.id === action.apply && state.job.rung >= (action.rung ?? 0)) return 'You already have this job or better';
  if (action.item && state.items.includes(action.item)) return 'You already own one';
  if (action.bank === 'withdraw' && state.savings < (action.money ?? 0)) return `You have $${state.savings} in savings`;
  if (action.bank === 'repay' && state.bankLoan <= 0) return 'You have no bank loan';
  if (action.bank === 'borrow' && content.bank && state.bankLoan + (action.money ?? 0) > content.bank.loan_max) return `The bank's limit is $${content.bank.loan_max}`;
  if (action.rentDesk === 'extension' && state.extensionUsed) return 'You already used your one extension this game';
  if (action.rentDesk === 'extension' && !rentDue(state, tuning)) return 'Rent isn\'t due this week';
  if (action.rentDesk === 'extension' && state.week >= tuning.weeksPerGame) return 'No next week to push it to';
  if (action.date && !state.romance.match) return 'Swipe first. Rosa insists.';
  if (action.dtr && !state.romance.match) return 'There is no one to ask. Yet.';
  if (action.dtr && state.romance.status === 'committed') return 'You are already official';
  if (action.dtr && state.romance.spark < (content.dating?.committed_at ?? 0)) return 'Too soon. Way too soon.';
  if (action.breakup && !state.romance.match) return 'You are already single';
  if (action.paper && state.paperWeek === state.week) return 'You already read this week\'s paper';
  if (action.paper && state.week >= tuning.weeksPerGame) return 'Final week: no next week to read about';
  if (action.apply && !isHiring(state, action.apply, action.rung ?? 0)) return 'No openings this week';
  if (action.apply) {
    const why = rungBlocker(state, content, content.jobs[action.apply].rungs[action.rung ?? 0], state.experience, 'shifts of experience');
    if (why) return why;
  }
  if (action.outfit && content.outfits[state.outfit].rank >= content.outfits[action.outfit].rank && state.outfitWeeksLeft > 1) {
    return 'You already own something this nice';
  }
  if (action.promote) {
    if (state.job?.id !== action.promote) return 'You need to work here first';
    const next = content.jobs[action.promote].rungs[state.job.rung + 1];
    if (!next) return 'You are already at the top';
    const why = rungBlocker(state, content, next, state.job.shifts, 'shifts worked here');
    if (why) return why;
  }
  const { money } = preview(state, content, tuning, action);
  if (money < 0 && state.money < -money) return `Needs $${-money}`;
  return null;
}

/** Does an action at the current stop, spending its turns and applying its effects. */
export function act(state: State, content: Content, tuning: Tuning, actionId: string, rng: () => number): Outcome {
  const action = actionsAt(state, content, state.at).find(a => a.id === actionId);
  if (!action) return fail('That is not done here.');
  const why = blocker(state, content, tuning, action);
  if (why) return fail(why);
  const { money, effects } = preview(state, content, tuning, action);
  state.turnsLeft -= action.turns;
  state.money += money;
  applyEffects(state, effects);
  let message = action.result;
  let headline: string | undefined;
  if (action.feeds) {
    let weeks = action.feeds === true ? 1 : action.feeds;
    if (!state.ateThisWeek) { state.ateThisWeek = true; weeks -= 1; }
    state.pantry += weeks;
  }
  if (action.paper) {
    state.paperWeek = state.week;
    const next = content.market_events?.find(e => e.id === state.nextEvent);
    const filler = content.headlines?.length ? content.headlines[(state.week * 3) % content.headlines.length] : 'Nothing Happened, Sources Say';
    headline = next ? next.paper : filler;
    message = 'You bought the paper. The cashier looked at you like a time traveler.';
  }
  if (action.lease) {
    const stop = stopById(content, action.lease);
    state.home = stop.id;
    state.rent = marketRent(state, stop);
    state.homeBonus = stop.home_bonus ?? tuning.homeBonus;
  }
  if (action.rentDesk === 'payback') state.debt = 0;
  if (action.rentDesk === 'extension') { state.extension = true; state.extensionUsed = true; }
  if (action.bank === 'deposit') state.savings += -money;
  if (action.bank === 'withdraw') state.savings -= money;
  if (action.bank === 'borrow') { state.bankLoan += money; if (state.loanLabel) state.loanLabel = 'loans'; }
  if (action.bank === 'repay') state.bankLoan += money;
  if (action.item) {
    state.items.push(action.item);
    const it = content.items![action.item];
    if (it.turns) state.bonusTurns = Math.min(content.max_bonus_turns ?? 2, state.bonusTurns + it.turns);
    for (const [k, v] of Object.entries(it.weekly ?? {}) as [StatKey, number][]) state.weeklyFx[k] = (state.weeklyFx[k] ?? 0) + v;
  }
  if (action.trade) {
    const { ticker, side } = action.trade;
    const lot = content.shares_per_trade ?? 5, own = state.shares[ticker] ?? 0;
    state.shares[ticker] = side === 'buy' ? own + lot : own - Math.min(lot, own);
  }
  if (action.shift && state.job) {
    state.job.shifts += 1; state.experience += 1;
    state.today.hours += tuning.workHours;
    state.today.pay += shiftPay(state, content, tuning);
  }
  if (action.apply) {
    state.job = { id: action.apply, rung: action.rung ?? 0, shifts: 0 };
  }
  if (action.outfit) {
    state.outfit = action.outfit;
    state.outfitWeeksLeft = tuning.outfitWeeks;
  }
  if (action.promote && state.job) {
    state.job.rung += 1;
    const bonus = { career: tuning.promotionCareerBonus };
    applyEffects(state, bonus);
    Object.assign(effects, bonus);
    message = `${message} You are now ${content.jobs[state.job.id].rungs[state.job.rung].title}.`;
  }
  let diploma: string | undefined;
  if (action.enroll) {
    const deg = content.degrees[action.enroll];
    state.enrolled.push(action.enroll);
    if (deg.loan) state.loan += deg.cost;
  }
  if (action.degree) {
    const deg = content.degrees[action.degree];
    if (deg.distraction && rng() < deg.distraction) {
      applyEffects(state, { education: -deg.education_per_class });
      delete effects.education;
      message = 'You opened the lecture, then your phone. Two hours of videos later, class was over. No credit.';
    } else {
      state.classes[action.degree] = (state.classes[action.degree] ?? 0) + 1;
      if (state.classes[action.degree] >= deg.classes) {
        state.diplomas.push(action.degree);
        diploma = action.degree;
        applyEffects(state, { education: deg.diploma_bonus });
        effects.education = (effects.education ?? 0) + deg.diploma_bonus;
        message = `You earned your ${deg.name}!`;
      }
    }
  }
  let romance: Outcome['romance'];
  if (action.swipe || action.date || action.dtr || action.breakup) {
    const r = dateAction(state, content, action, rng);
    if (r.message) message = r.message;
    romance = r.romance;
  }
  let gained = money;
  // Scratch-offs are scratched now but the result is announced next week.
  if (action.lottery) {
    state.tickets += 1;
    if (rng() < action.lottery.chance) state.pendingWinnings += action.lottery.prize;
  }
  return { ok: true, message, money: gained, effects, diploma, headline, romance };
}

/** Net worth: cash and shares, less debt and loans. The Get Rich goal reads this. */
export function netWorth(state: State): number {
  return state.money + state.savings + portfolioValue(state) - state.debt - state.loan - state.bankLoan;
}

/** Where each goal stands, 0 to 100: wealth from net worth, the rest from the stats. */
export function goalScores(state: State, tuning: Tuning): Targets {
  const wealth = Math.max(0, Math.min(100, Math.round(netWorth(state) / tuning.wealthPerPoint)));
  return { wealth, happiness: state.stats.happiness, education: state.stats.education, career: state.stats.career, love: state.stats.relationships, clout: state.stats.influence };
}

/**
 * Overall progress, 0 to 100: the average of each goal's share of its target, capped
 * at its target. `met` only when every goal is reached.
 */
export function goalProgress(state: State, tuning: Tuning): { value: number; target: number; met: boolean } {
  const score = goalScores(state, tuning);
  return shareProgress(activeGoals(state).map(k => score[k] / state.goal[k]));
}

/** The goals the player cares about: a slider set to 0 ("Don't care") is left out of winning. */
export function activeGoals(state: State): GoalKey[] {
  const on = GOAL_KEYS.filter(k => state.goal[k] > 0);
  return on.length ? on : GOAL_KEYS;
}

/** Averages each goal's share of its target (capped at 1); met when every share is full. */
function shareProgress(raw: number[]): { value: number; target: number; met: boolean } {
  const shares = raw.map(r => Math.min(1, Number.isFinite(r) ? r : 1));
  const value = Math.round((shares.reduce((a, b) => a + b, 0) / Math.max(1, shares.length)) * 100);
  return { value, target: 100, met: shares.every(s => s >= 1) };
}

/** The stats below the crisis line. Any one of them blocks a win. */
export function crisisStats(state: State, tuning: Tuning): StatKey[] {
  return CRISIS_STATS.filter(k => state.stats[k] < tuning.crisisThreshold);
}

/**
 * Ends the week: rent, food, home bonus, drains, then the weekend recap and the
 * next week, or the end of the game. The recap's cost never takes money below zero.
 */
export function endWeek(state: State, tuning: Tuning, weekend?: WeekendRecap, bank?: Content['bank'], surprise?: SurpriseBill, theft?: Theft, content?: Content, glitch?: BankGlitch): WeekReport {
  const report: WeekReport = { week: state.week, lines: [], over: false, won: false };
  if (state.over) { report.over = true; report.won = state.won; return report; }
  const feltBefore = state.stats.health + state.stats.happiness;
  const wages = payday(state);
  if (wages) report.lines.push({ label: 'Pay for your last day of work', money: wages });

  // Rent, after any debt from last week.
  const due = rentDue(state, tuning) ? rentNow(state, tuning) : 0;
  const deferred = state.extension ? due : 0;
  state.extension = false;
  if (deferred) report.lines.push({ label: 'Rent pushed to next week (thanks, landlord)' });
  const owed = due - deferred + state.debt;
  if (state.money >= owed) {
    state.money -= owed;
    if (owed) report.lines.push({ label: state.debt ? 'Rent and last week\'s unpaid bills' : 'Rent', money: -owed });
    state.debt = deferred;
  } else {
    const paid = state.money;
    state.debt = owed - paid + tuning.lateFee + deferred;
    state.money = 0;
    const fx = { happiness: -tuning.shortRentHappiness };
    applyEffects(state, fx);
    report.lines.push({ label: `Short on rent! Paid $${paid}, owe $${state.debt} (incl. late fee)`, money: -paid, effects: fx });
    report.rentShort = { paid, owed: state.debt };
  }

  // Food.
  if (!state.ateThisWeek) {
    const fx = { health: -tuning.hungerHealth, happiness: -tuning.hungerHappiness };
    applyEffects(state, fx);
    report.lines.push({ label: 'You forgot to eat this week', effects: fx });
    report.hungryTurns = tuning.hungerTurns;
  }

  // Ending the week at home.
  if (state.at === state.home) {
    const fx = { health: state.homeBonus, happiness: state.homeBonus };
    applyEffects(state, fx);
    report.lines.push({ label: 'Rested at home', effects: fx });
  }

  // Clothes wear out. A warning comes the week before; after that it's the shipping box.
  // One big hit per weekend: clothes never give out on a rent week (they hang on one more).
  if (state.outfit !== 'box') {
    state.outfitWeeksLeft -= 1;
    if (state.outfitWeeksLeft <= 0 && due > 0) state.outfitWeeksLeft = 1;
    if (state.outfitWeeksLeft <= 0) {
      report.lines.push({ label: 'Your clothes gave out. You are now wearing a shipping box and foam clogs.' });
      report.wardrobe = 'worn';
      state.outfit = 'box';
      state.outfitWeeksLeft = 0;
    } else if (state.outfitWeeksLeft === 1) {
      report.wardrobe = 'warning';
    }
  }

  // The bank: savings grow a little, the loan grows a lot.
  if (bank && state.savings > 0) {
    const interest = Math.round(state.savings * bank.savings_rate);
    state.savings += interest;
    if (interest) report.lines.push({ label: `Savings interest (now $${state.savings} saved)` });
  }
  if (bank && state.bankLoan > 0) {
    state.bankLoan += Math.round(state.bankLoan * bank.loan_rate);
    const what = state.loanLabel ?? 'bank loan';
    report.lines.push({ label: `Your ${what} grew to $${state.bankLoan}` });
  }

  // Gadgets at home do their thing.
  if (Object.keys(state.weeklyFx).length) {
    applyEffects(state, state.weeklyFx);
    report.lines.push({ label: 'Your gadgets did their thing', effects: { ...state.weeklyFx } });
  }

  // Love life: dating lifts you up; a match you never saw this week cools off, and may ghost.
  loveWeek(state, content, report);
  socialWeek(state, content, report);

  // Adulting fatigue.
  const drain = { health: -tuning.weeklyHealthDrain, happiness: -tuning.weeklyHappinessDrain };
  applyEffects(state, drain);
  report.lines.push({ label: 'The general weight of adulthood', effects: drain });

  // The race: the first to 100% of their goals (with nothing in crisis) wins, any week.
  // Every 12 weeks the chapter ends for a quarterly review, and the race goes on.
  const done = goalProgress(state, tuning).met && crisisStats(state, tuning).length === 0;
  if (done || state.week >= tuning.weeksPerGame) {
    state.over = true;
    state.won = done;
    report.over = true;
    report.won = done;
    if (done) report.raceWon = true; else report.chapterEnd = true;
  } else {
    if (weekend) {
      const cost = weekend.money < 0 ? -Math.min(-weekend.money, state.money) : weekend.money;
      state.money += cost;
      applyEffects(state, weekend.effects);
      report.weekend = { text: weekend.text, money: cost, effects: weekend.effects };
    }
    if (state.tickets) {
      report.lottery = { tickets: state.tickets, won: state.pendingWinnings };
      state.money += state.pendingWinnings;
      state.tickets = 0; state.pendingWinnings = 0;
    }
    // One big hit per weekend: no surprise bill or theft on a rent week or the week your clothes give out.
    const hit = due > 0 || report.wardrobe === 'worn' || state.week <= tuning.graceWeeks;
    if (hit) { surprise = undefined; theft = undefined; }
    if (surprise) {
      const amount = Math.round(surprise.amount * state.priceLevel);
      const paid = Math.min(amount, state.money);
      state.money -= paid;
      state.debt += amount - paid;
      report.surprise = { bill: surprise, paid, owed: amount - paid };
    }
    if (theft && state.money > 0) {
      const amount = Math.min(state.money, Math.max(1, Math.round(state.money * theft.pct)));
      state.money -= amount;
      report.theft = { theft, amount };
    }
    // The bank's rounding incident: only on a quiet weekend, at most once a chapter.
    if (glitch && !hit && !report.surprise && !report.theft && state.savings > 0 && state.glitchChapter !== state.chapter) {
      const amount = Math.max(1, Math.round(state.savings * glitch.pct));
      state.savings -= amount;
      state.glitchChapter = state.chapter;
      report.glitch = { amount, line: glitch.line };
    }
    state.week += 1;
    // The gentle squeeze: a fuller life costs a little more as the chapter goes on.
    if (state.week >= tuning.squeezeFromWeek && tuning.weeklyPriceCreep) state.priceLevel = Math.round(state.priceLevel * (1 + tuning.weeklyPriceCreep) * 1000) / 1000;
    state.turnsLeft = Math.max(1, tuning.turnsPerWeek + state.bonusTurns - (report.hungryTurns ?? 0));
    state.ateThisWeek = state.pantry > 0;
    if (state.pantry > 0) state.pantry -= 1;
    state.at = state.home; // the car drives home overnight, free
  }
  report.mood = moodOf(state, content?.mood, state.stats.health + state.stats.happiness - feltBefore);
  return report;
}

/** One word for how the week felt: from the week's Health + Happiness change, or 'running on empty' when both are low. */
export function moodOf(state: State, mood: MoodTuning | undefined, change: number): WeekReport['mood'] {
  if (!mood) return undefined;
  const low = state.stats.health < mood.low_at && state.stats.happiness < mood.low_at && change < 2;
  const word = low ? mood.low_word : (mood.words.find(w => change >= w.at_least) ?? mood.words[mood.words.length - 1]).word;
  return { word, line: mood.line.replace('{word}', word) };
}

/** Your current match, if any. */
export function currentMatch(state: State, content: Content): Match | undefined {
  return content.matches?.find(m => m.id === state.romance.match);
}

/** Hearts shown for your spark with your match, 0 to 5. The number itself stays hidden. */
export function sparkHearts(state: State, content: Content): number {
  const top = content.dating?.committed_at ?? 100;
  return Math.max(0, Math.min(5, Math.round((state.romance.spark / top) * 5)));
}

/** Does a Love.exe action's dating part: swiping, a date, making it official, or a breakup. */
export function dateAction(state: State, content: Content, action: Action, rng: () => number): { message?: string; romance?: Outcome['romance'] } {
  const d = content.dating;
  const ro = state.romance;
  if (!d) return {};
  if (action.swipe) {
    if (ro.match) {
      ro.spark = Math.max(1, ro.spark - d.swipe_while_taken);
      return { message: `${currentMatch(state, content)?.name ?? 'Your match'} saw you were "active now." That's a conversation for later.`, romance: 'caught' };
    }
    const pool = (content.matches ?? []).filter(m => !ro.exes.includes(m.id));
    if (!pool.length || rng() >= d.match_chance) return {};
    const m = pool[Math.floor(rng() * pool.length)];
    Object.assign(ro, { match: m.id, spark: d.start_spark, status: 'talking', sawThisWeek: true });
    return { message: `It's a match! ${m.name} said hi first, which feels like a green flag.`, romance: 'match' };
  }
  const m = currentMatch(state, content);
  if (!m) return {};
  if (action.date) {
    const liked = m.likes.includes(action.date);
    ro.spark += d.date_spark + (liked ? d.like_bonus : 0);
    ro.sawThisWeek = true;
    if (ro.status === 'talking' && ro.spark >= d.dating_at) {
      ro.status = 'dating';
      return { message: `${m.name} called it "a thing." You are now officially unofficial.`, romance: 'dating' };
    }
    return { message: liked ? `${m.name} is still texting about it. Good sign.` : `${m.name} said it was "fun." Just fun. Hm.` };
  }
  if (action.dtr) {
    ro.status = 'committed';
    ro.sawThisWeek = true;
    return { message: m.yes, romance: 'official' };
  }
  if (action.breakup) {
    ro.exes.push(m.id);
    Object.assign(ro, { match: null, spark: 0, status: 'single', sawThisWeek: false });
    return { message: `You and ${m.name} agreed to "stay friends." You will not stay friends.`, romance: 'breakup' };
  }
  return {};
}

/** The weekly love-life tick: a happiness lift while dating, and cooling off if you never met up. */
/** A feeling line from data with the match's name filled in, or the fallback. */
const feel = (line: string | undefined, m: Match | undefined, fallback: string): string => line ? line.replace('{name}', m?.name ?? 'Your match') : fallback;

export function loveWeek(state: State, content: Content | undefined, report: WeekReport): void {
  const d = content?.dating, ro = state.romance;
  if (!d || !ro.match) return;
  const m = currentMatch(state, content!);
  if (!ro.sawThisWeek) {
    ro.spark -= ro.status === 'committed' ? Math.ceil(d.weekly_fade / 2) : d.weekly_fade;
    if (ro.spark <= 0) {
      report.ghosted = ro.match;
      report.lines.push({ label: feel(d.feel?.ghosted, m, `${m?.name ?? 'Your match'} ghosted you`), effects: { happiness: -5 } });
      applyEffects(state, { happiness: -5 });
      ro.exes.push(ro.match);
      Object.assign(ro, { match: null, spark: 0, status: 'single' });
      return;
    }
    report.lines.push({ label: feel(d.feel?.fading, m, `${m?.name ?? 'Your match'} hasn't heard from you`) });
  }
  const lift = ro.status === 'committed' ? d.weekly_happiness.committed : ro.status === 'dating' ? d.weekly_happiness.dating : 0;
  if (lift) {
    const fx = { happiness: lift, relationships: lift };
    applyEffects(state, fx);
    report.lines.push({ label: ro.status === 'committed' ? feel(d.feel?.committed, m, `Life with ${m?.name}`) : feel(d.feel?.dating, m, `Seeing ${m?.name}`), effects: fx });
  }
  ro.sawThisWeek = false;
}

/**
 * What Love and Clout do each week. Clout past a line brings brand deals (money).
 * High Love keeps you happy; low Love makes you lonely. A committed partner splits groceries.
 */
export function socialWeek(state: State, content: Content | undefined, report: WeekReport): void {
  const t = content?.social;
  if (!t) return;
  const clout = state.stats.influence;
  if (clout >= t.sponsor_at) {
    const pay = Math.round((clout - t.sponsor_at + 1) * t.sponsor_per_point);
    state.money += pay;
    report.sponsor = pay;
    report.lines.push({ label: 'A brand paid you to mention a water bottle', money: pay });
  }
  const love = state.stats.relationships;
  if (love >= t.close_at) {
    const fx = { happiness: t.close_happiness };
    applyEffects(state, fx);
    report.lines.push({ label: t.feel?.close ?? 'Your people showed up for you', effects: fx });
  } else if (love < t.lonely_at) {
    const fx = { happiness: -t.lonely_happiness };
    applyEffects(state, fx);
    report.lines.push({ label: t.feel?.lonely ?? 'Lonely week. Your phone only buzzed for bills', effects: fx });
  }
  if (state.romance.status === 'committed' && t.partner_split) {
    state.money += t.partner_split;
    report.lines.push({ label: t.feel?.split ?? 'Your partner split the groceries', money: t.partner_split });
  }
}

/** Maybe picks a porch pirate or scam for this weekend. Only cash on hand is at risk. */
export function pickTheft(state: State, content: Content, rng: () => number): Theft | undefined {
  const list = content.thefts ?? [];
  if (!list.length || state.money < 20 || rng() >= (content.theft_chance ?? 0)) return undefined;
  return list[Math.floor(rng() * list.length)];
}

/** Maybe picks the bank's rare glitch for this weekend: never in the grace weeks, at most once a chapter. */
export function pickGlitch(state: State, content: Content, tuning: Tuning, rng: () => number): BankGlitch | undefined {
  const g = content.bank?.glitch;
  if (!g || !g.lines.length || state.savings < g.min_savings || state.week <= tuning.graceWeeks || state.glitchChapter === state.chapter) return undefined;
  if (rng() >= g.chance) return undefined;
  const pct = g.pct_min + rng() * (g.pct_max - g.pct_min);
  return { pct: Math.round(pct * 100) / 100, line: g.lines[Math.floor(rng() * g.lines.length)] };
}

/** Rolls which roles are hiring this week: the jobs never change, their openings do. At least one entry role is always open. */
export function rollHiring(state: State, content: Content, rng: () => number): void {
  const odds = content.hiring ?? { entry_chance: 1, other_chance: 1 };
  state.hiring = {};
  const entries: string[] = [];
  for (const [id, job] of Object.entries(content.jobs)) job.rungs.forEach((_, i) => {
    const key = `${id}:${i}`;
    state.hiring[key] = rng() < (i === 0 ? odds.entry_chance : odds.other_chance);
    if (i === 0) entries.push(key);
  });
  if (entries.length && !entries.some(k => state.hiring[k])) state.hiring[entries[Math.floor(rng() * entries.length)]] = true;
}

/** True when this role is hiring this week. */
export function isHiring(state: State, job: string, rung: number): boolean {
  return state.hiring[`${job}:${rung}`] !== false;
}

/** The rival's week: steady, slightly smug progress on every goal, and a line about it. */
export function rivalWeek(state: State, content: Content, rng: () => number, pace = 1): string {
  const s = state.rival.scores;
  const clamp = (v: number): number => Math.max(0, Math.min(100, v));
  const grow = (n: number): number => Math.round(n * pace);
  s.wealth = clamp(s.wealth + grow(2 + Math.floor(rng() * 5)));
  s.education = clamp(s.education + grow(Math.floor(rng() * 6)));
  s.career = clamp(s.career + grow(1 + Math.floor(rng() * 5)));
  s.happiness = clamp(s.happiness + Math.floor(rng() * 7) - 2);
  s.love = clamp(s.love + grow(Math.floor(rng() * 5) - 1));
  s.clout = clamp(s.clout + grow(Math.floor(rng() * 5)));
  const lines = content.rival?.week_lines ?? [];
  state.rival.line = lines.length ? lines[Math.floor(rng() * lines.length)] : '';
  const haunts = (content.rival_haunts ?? []).filter(id => id !== state.rival.at);
  if (haunts.length) state.rival.at = haunts[Math.floor(rng() * haunts.length)];
  return state.rival.line;
}

/** A gentle nudge for a new player, or null: only in the first few weeks, never a number. */
export function hintFor(state: State, content: Content, tuning: Tuning): string | null {
  const h = content.hints;
  if (!h || state.week > h.weeks || state.over) return null;
  if (!state.job) return h.job;
  if (!state.ateThisWeek && state.pantry === 0) return h.food;
  if (weeksToRent(state, tuning) === 1 && state.money < rentNow(state, tuning)) return h.rent;
  if (state.turnsLeft <= 3 && state.at !== state.home) return h.home;
  return null;
}

/** True when the rival has reached every one of the player's own targets: he wins the race. */
export function rivalFinished(state: State): boolean {
  return shareProgress(activeGoals(state).map(k => state.rival.scores[k] / state.goal[k])).met;
}

/** The rival's overall progress toward the player's own targets, 0 to 100. */
export function rivalProgress(state: State): number {
  return shareProgress(activeGoals(state).map(k => state.rival.scores[k] / state.goal[k])).value;
}

/** A short satirical verdict for the end screen. */
export function verdict(state: State, tuning: Tuning): string[] {
  const g = goalProgress(state, tuning);
  const lines: string[] = [];
  const crisis = crisisStats(state, tuning);
  const score = goalScores(state, tuning);
  const short = activeGoals(state).filter(k => score[k] < state.goal[k]);
  if (state.won) {
    lines.push(`You hit every goal you set. A financial influencer has already called it "a solid start."`);
  } else if (!g.met) {
    const words: Record<GoalKey, string> = {
      wealth: `Net worth ${usd(netWorth(state))}. You call it "a minimalist era."`,
      happiness: 'Happiness fell short. You have a lot of saved self-care videos.',
      education: 'Education fell short. You have a Totally Real Certificate of Participation.',
      career: 'Career fell short. Your LinkedIn headline now says "Open to Opportunities."',
      love: 'Love fell short. Your closest relationship is with your delivery driver.',
      clout: 'Clout fell short. Your last post got four likes, two of them from bots.',
    };
    for (const k of short) lines.push(words[k]);
  } else {
    lines.push('You hit your goal, but at what cost? (Specifically: your ' + crisis.join(' and ') + '.)');
  }
  const ro = state.romance;
  if (ro.status === 'committed') lines.push('You are in a committed relationship. Your shared calendar is color-coded.');
  else if (ro.status === 'dating') lines.push('You are "seeing someone." Neither of you has said what that means.');
  else if (ro.exes.length) lines.push(`Single, with ${ro.exes.length} ex${ro.exes.length === 1 ? '' : 'es'} who still watch your stories.`);
  if (state.stats.health < 40) lines.push('Your doctor would like a word. Several words, actually.');
  else if (state.stats.health > 75) lines.push('You are disgustingly well-rested and everyone can tell.');
  if (state.stats.happiness < 40) lines.push('Happiness is low, but your coping mechanisms have never been more efficient.');
  else if (state.stats.happiness > 75) lines.push('You are, against all odds, kind of thriving.');
  return lines.filter(Boolean);
}

/** The Quarterly Life Review, built from what you actually did this chapter. */
export interface LifeReview {
  grades: { label: string; text: string }[];
  award: { title: string; why: string };
  traits: string[];
}

/** Grades each part of your life, picks the award you earned and three words for your chapter. */
export function lifeReview(state: State, content: Content, tuning: Tuning): LifeReview {
  const r = content.review!;
  const st = state.stats, nw = netWorth(state);
  const tier = (t: Tiers, v: number): string => (t.find(x => v >= x.min) ?? t[t.length - 1]).text;
  const grades = [
    { label: 'Wealth', text: tier(r.grades.wealth, nw) },
    { label: 'Career', text: tier(r.grades.career, st.career) },
    { label: 'Education', text: tier(r.grades.education, st.education) },
    { label: 'Happiness', text: tier(r.grades.happiness, st.happiness) },
    { label: 'Health', text: tier(r.grades.health, st.health) },
    { label: 'Love', text: tier(r.grades.love, st.relationships) },
    { label: 'Clout', text: tier(r.grades.clout, st.influence) },
  ];
  // Earned awards, most specific first: the first that fits is yours.
  const owes = state.debt + state.bankLoan + state.loan;
  const checks: [string, boolean][] = [
    ['wellness', st.health >= 75 && st.happiness >= 75],
    ['soft_launch', state.romance.status === 'committed'],
    ['situationship', state.romance.exes.length >= 2],
    ['blue_check', st.influence >= 50],
    ['diploma', state.diplomas.length > 0 && state.loan > 0],
    ['grind', state.experience >= 60],
    ['emergency_fund', state.savings >= 500],
    ['illusion', owes > 0 && state.items.length > 0],
    ['burnout', st.health < 30],
  ];
  const id = checks.find(([, ok]) => ok)?.[0] ?? 'participation';
  const traitChecks: [string, boolean][] = [
    ['ambitious', !!state.job && state.job.rung > 0],
    ['overextended', state.experience >= 50 || st.health < 40],
    ['online', st.influence >= 30],
    ['romantic', state.romance.match !== null || state.romance.exes.length > 0],
    ['scholarly', state.diplomas.length > 0 || st.education >= 30],
    ['thrifty', state.savings >= 200],
    ['in_debt', owes > 0],
    ['rested', st.health >= 70],
    ['lonely', st.relationships < 25],
  ];
  const traits = traitChecks.filter(([, ok]) => ok).map(([k]) => r.traits[k]).slice(0, 3);
  if (!traits.length) traits.push(r.traits.mysterious);
  return { grades, award: r.awards[id], traits };
}

/** Starts the next 12-week chapter of the same life, mid-race: everything you built carries over. */
export function continueLife(state: State, tuning: Tuning, content?: Content, rng?: () => number): void {
  state.chapter += 1;
  if (content && rng) scheduleNews(state, content, tuning, rng); // fresh headlines for the new chapter
  state.week = 1;
  state.over = false;
  state.won = false;
  state.turnsLeft = tuning.turnsPerWeek + state.bonusTurns;
  state.at = state.home;
}

/** Maybe picks a surprise bill for the coming week; low Health makes a medical one likelier. */
export function pickSurprise(state: State, content: Content, tuning: Tuning, rng: () => number): SurpriseBill | undefined {
  const list = content.surprise_bills ?? [];
  const sick = state.stats.health < tuning.lowHealthThreshold;
  const chance = (content.surprise_chance ?? 0) * (sick ? 2 : 1);
  if (!list.length || rng() >= chance) return undefined;
  const pool = sick ? list.filter(b => b.medical) : list;
  return pool[Math.floor(rng() * pool.length)];
}

/** Picks this weekend's recap with the game's seeded random numbers. */
export function pickWeekend(content: Content, rng: () => number): WeekendRecap | undefined {
  const list = content.weekend_recaps ?? [];
  return list.length ? list[Math.floor(rng() * list.length)] : undefined;
}

/** Formats dollars with the sign in front: -$350. */
export function usd(n: number): string {
  return n < 0 ? `-$${-n}` : `$${n}`;
}

function applyEffects(state: State, effects: Partial<Record<StatKey, number>>): void {
  for (const [k, d] of Object.entries(effects) as [StatKey, number][]) {
    state.stats[k] = Math.max(0, Math.min(100, state.stats[k] + d));
  }
}

function fail(reason: string): Outcome {
  return { ok: false, reason, message: reason, money: 0, effects: {} };
}
