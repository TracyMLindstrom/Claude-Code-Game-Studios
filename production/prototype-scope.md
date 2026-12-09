# First Playable Prototype: Scope

*Created: 2026-12-09*
*Status: Draft, for Tracy's review*
*Engine: Web (TypeScript + Vite), built by Claude in this repo*
*Related: `design/gdd/game-concept.md`, `design/open-decisions.md`, `design/gdd/systems-index.md`*

---

## The one question this prototype answers

> **Is spending 12 turns a week around a city board, with visible costs and a
> ticking clock, a fun and funny planning puzzle that makes people want to
> play "one more week"?**

If yes, we invest in art, more locations and more systems. If no, we learn
why (too tight, too loose, too much reading, not enough choices) cheaply,
before any of that work.

Everything below serves that question. Anything that doesn't, waits.

---

## In scope

**Board**
- 8 stops on a simple road loop (placeholder art: colored boxes with labels are fine):
  EconoNest Apartments (home), Unemployment-to-Employment Center, Totally Real
  University, Grease Bucket, Drop Zone Fulfillment, Kwick-Buy, Thrifty Mart, Buff Dude! Gym
  (see `design/board-roster.md`).
- A car token that moves to the tapped stop. A simple slide is enough; no pathfinding.

**Clock and week**
- 12 turns per week. Travel costs 1 turn. Actions cost turns per the table in
  `design/open-decisions.md` (decision 4).
- A visible clock in the lower-middle of the dashboard, plus "Turns left: N" and "Week N".
- When turns run out (or the player taps "End week"), run the end-of-week summary.

**Stats and money**
- Money, Career, Education, Health, Happiness move in the prototype.
- Relationships and Influence are shown on the dashboard but greyed out ("coming soon"),
  so we can test whether 7 stats fit on a phone screen.

**One reusable location panel**
- Opens when the player taps the stop they are parked at.
- Shows: location name, one line of flavor text, and a list of actions.
- Each action shows its turn cost, money cost, stat effects and any requirement,
  **before** the player taps it. Actions the player can't afford are shown but disabled,
  with the reason ("Needs Education 1").
- After an action, a short result message (the place for jokes).

**Weekly cycle**
- Charge rent ($75), apply the food check, apply the "ended at home" bonus,
  then show a one-screen summary: money in, money out, stat changes.

**Jobs and education (minimal)**
- No-requirement shifts at Grease Bucket and Thrifty Mart.
- Apply at the Employment Center to start at Drop Zone Fulfillment; promotion to Airspace Coordinator needs Education 1).
- Classes at the University raise Education.

**One character, two goals**
- One placeholder character with no traits.
- Goal choice at the start: **Get Rich** or **Big Brain**. The chosen goal's stat is drawn
  large on the dashboard.

**Game end**
- 8 weeks (shorter than the planned 12 so playtests are quick).
- Win if the goal target is reached and no stat is in crisis; otherwise lose.
- A simple end screen with 2 or 3 lines of satirical verdict.

---

## Explicitly not in the prototype

Final pixel art, characters and traits, Relationships, Influence, dating,
shopping and inventory, banking, random events, news ticker, price drift,
save/load, sound, onboarding tutorial, settings, multiplayer, the second
housing tier, 16 stops.

These are all good ideas. They just don't help answer the one question.

---

## How it gets built (Web)

Claude builds the prototype in this repo; Tracy plays each build on her
phone and reacts. No coding needed on her side.

**Screens**
1. `Setup`: pick a goal (two big buttons).
2. `Board`: the road loop, stops, car, dashboard and clock. Most of the game lives here.
3. `End`: the verdict screen.

The location panel and end-of-week summary open on top of the board, not as
separate screens, so the board stays visible behind them.

**Game state** is one object: `week`, `turnsLeft`, `money`, `career`,
`education`, `health`, `happiness`, `goal`, `currentStop`, `ateThisWeek`.
The rules (travel, actions, end of week, win check) are plain functions that
take the state and return a new one, so they can be unit-tested without a
browser.

**Data, not copy-paste.** Locations and actions live in one data file
(JSON) instead of code per building. For example:

```json
{
  "grease_bucket": {
    "name": "Grease Bucket",
    "flavor": "Now hiring. Always hiring. Please.",
    "actions": [
      { "id": "eat", "label": "Eat a Bucket Meal", "turns": 1, "money": -8,
        "effects": { "Happiness": 3, "Health": -2 }, "feeds": true,
        "result": "Delicious. Your arteries file a complaint." },
      { "id": "shift", "label": "Work a shift", "turns": 3, "money": 45,
        "effects": { "Career": 2, "Happiness": -3 },
        "result": "Your manager calls you 'family.' Your pay does not." }
    ]
  }
}
```

The panel is written **once**: it reads the current stop's actions, shows a
row per action, checks turns and money, and applies effects. Adding a
building later means adding data, not code. This is Tracy's "reusable
content" principle from section 10 of the design direction.

**Build order (each step is playable before the next)**
1. Set up the Web engine in the framework (`/setup-engine web`) and the test runner.
2. Rules as tested functions: travel, actions, end of week, win/crisis check.
3. Board with 8 stops and a car that moves on tap; turns go down by 1 per trip.
4. Clock and dashboard showing Week, Turns left and stats.
5. Location panel driven by the data file, for all 8 stops.
6. End-of-week summary with rent and food.
7. Goal choice, 8-week limit, win/lose screen.
8. Screenshot every screen at phone size, then share a link Tracy can open on her phone.

## Done means

- [ ] A full 8-week game can be played start to finish on a phone without help.
- [ ] Every action shows its turn and money cost before it is chosen.
- [ ] Turns left, week, money and the goal stat are readable at phone size.
- [ ] All tunable numbers (turn costs, prices, pay, rent, targets) live in the data file or one config file, not scattered through code.
- [ ] Unit tests cover the rules: turn spending, costs, end of week, win and crisis checks.
- [ ] Screenshots of the board, location panel, week summary and end screen are saved to `production/qa/evidence/` (the studio's evidence rule).
- [ ] 3 to 5 people have played it, and notes are written up with `/playtest-report`.

## Playtest questions

1. Did the week feel too tight, too loose, or about right? Where did you run out of turns?
2. Did you ever feel tricked by a cost you didn't see coming?
3. Could you read the dashboard without squinting? Which stat did you ignore?
4. Did you want to play another week when one ended? Another game when it was over?
5. Which result message made you smile? Which one confused you?

## After the prototype

- **Proceed:** lock the core numbers, write full design docs for MVP systems
  (`/design-system`), start the art bible (`/art-bible`), grow to 16 stops.
- **Pivot:** change the clock (turns per week, travel cost) or the action list, re-test.
- **Stop:** unlikely given how strong the concept is, but the point of a prototype is to be allowed to.
