# Game Concept: Fast Forward (working title)

*Created: 2026-12-09*
*Status: Draft, updated 2026-12-10 to match the prototype and Tracy's decisions (see `design/open-decisions.md`, Decision log)*
*Source: Tracy's design direction doc (Modern Life-Sim Board Game), translated into the studio template*

> **Working title note.** "Fast Forward" is a placeholder so the docs have
> something to call the game. Rename freely. Other candidates: *Twelve Turns*,
> *Adulting Avenue*, *The Weekly Grind*, *Charge & Hustle*.

---

## Elevator Pitch

> **North star (Tracy, 2026-12-12):** A post-modern satirical look at trying to
> find balance in life, while also trying to have it all. Cozy at heart: forgiving
> early, a little harder to balance later. Playful satire, never deep.

> It's a pixel-art life-sim board game where you drive a tiny electric car
> around a satirical city, spending twelve precious turns a week trying to get
> rich, educated, healthy, loved, or internet-famous, while the city does
> everything it can to make that difficult.

---

## Core Identity

| Aspect | Detail |
| ---- | ---- |
| **Genre** | Life simulation + turn-based board game, with light strategy and satire |
| **Platform** | Mobile first (iOS and Android); desktop/web builds come free from the engine |
| **Target Audience** | Young adults (roughly 18 to 34) who enjoy cozy strategy, internet humor and "one more week" games. See Target Player Profile |
| **Player Count** | Single-player first. Multiplayer later (asynchronous is the proposed first format, see `design/open-decisions.md`) |
| **Session Length** | One week of play is about 2 to 3 minutes; a standard game is about 25 to 35 minutes |
| **Monetization** | None yet. Decide after the prototype proves the loop is fun |
| **Estimated Scope** | Medium (3 to 9 months for one person learning as they go) |
| **Comparable Titles** | Classic 1990s computer life-sim board games (genre ancestor), the board-game structure of family "life" games, modern cozy management sims. Sales figures: not researched |

---

## Core Fantasy

You are a young adult trying to "make it" in a city whose systems are equal
parts opportunity and absurdity. The fantasy is not being a superhero; it is
being **the person who finally figures adulthood out**: the one who learns to
budget a week, plan a route, pick the right job, and still make time for the
gym and a date. The satisfaction comes from outsmarting a system that is
clearly rigged to be silly, and laughing at it while you do.

---

## Unique Hook

It's like a classic life-sim board game, **and also** your week is a literal
clock you can watch run out, with a dashboard that reshapes itself around the
one life goal you chose, set in a city that roasts hustle culture, credential
inflation, algorithmic fame and wellness fads.

The hook affects play, not just presentation: the visible 12-turn clock turns
every trip into a trade-off, and the goal-driven dashboard means a player
chasing Influence and a player chasing Education see (and play) a different
game on the same board.

---

## Player Experience Analysis (MDA Framework)

### Target Aesthetics (What the player FEELS)

| Aesthetic | Priority | How We Deliver It |
| ---- | ---- | ---- |
| **Challenge** | 1 | Twelve turns a week versus seven stats, money and rent. Every week is a small optimization puzzle |
| **Fantasy** | 2 | Playable characters with personality, a life goal of your choosing, a city that reacts to you |
| **Discovery** | 3 | Funny flavor text, news ticker headlines, events and combos to find (which job plus which apartment works?) |
| **Narrative** | 4 | Player-made stories: "the week I got promoted and got food poisoning." End-of-game satirical life review |
| **Sensation** | 5 | Pixel-art board, the little car gliding between stops, a satisfying clock tick |
| **Expression** | 6 | Choice of character and goal, lifestyle choices (cheap apartment and savings vs. luxury and debt) |
| **Submission** | 7 | Turn-based, no time pressure in real life. Playable on a bus |
| **Fellowship** | N/A for now | Returns with multiplayer |

### Key Dynamics (Emergent player behaviors)

- Players will **batch errands** to save travel turns ("I'll eat at the restaurant I also work at").
- Players will **plan around rent day**, saving money as the week ends.
- Players will **specialize, then patch weaknesses** when a neglected stat (health, relationships) starts causing trouble.
- Players will **compare characters**, discovering which character suits which goal.
- Players will **share funny headlines and life reviews** (screenshot moments).

### Core Mechanics (Systems we build)

1. **Turn clock**: 12 turns per week; travel costs 1 turn; actions cost turns.
2. **Board and travel**: ~16 stops on a road loop; tap to drive, tap to enter.
3. **Location actions**: a reusable, data-driven action panel (cost, time, effects, requirements).
4. **Stats and goal**: seven stats; one chosen goal stat emphasized; win thresholds.
5. **Weekly cycle**: income, rent, food, events and price changes resolve at week's end.

---

## Player Motivation Profile

### Primary Psychological Needs Served

| Need | How This Game Satisfies It | Strength |
| ---- | ---- | ---- |
| **Autonomy** | You pick the character, the goal, the route and every action. No "right" path | Core |
| **Competence** | Weeks get more efficient as you learn the city; visible stat growth; promotion ladders | Core |
| **Relatedness** | Characters, dating and relationships in single-player; shared comparisons in multiplayer later | Supporting |

### Player Type Appeal (Bartle Taxonomy)

- [x] **Achievers**: goal thresholds, promotions, education levels, "best life review"
- [x] **Explorers**: finding the best job/housing/route combos, discovering events and jokes
- [ ] **Socializers**: later, with multiplayer and shared cities
- [ ] **Competitors**: later, with asynchronous leaderboards

### Flow State Design

- **Onboarding curve**: Week 1 is a guided week. The game suggests three stops (Employment Center, a workplace, Kwick-Buy) and explains the clock as it ticks.
- **Difficulty scaling**: Prices drift up slowly, better jobs need education, rent tiers rise with lifestyle. Difficulty setting changes starting money and event harshness.
- **Feedback clarity**: Every action shows cost and effects before you commit; the clock and turns-remaining are always visible; end-of-week summary shows what changed and why.
- **Recovery from failure**: No game over mid-week. A bad week hurts but there is always a cheap way back (temp work, cheaper apartment, a clinic visit).

---

## Core Loop

### Moment-to-Moment (30 seconds)
Look at the clock and dashboard, tap a building (each shows its trip cost in
turns), watch the car drive there, and the stop opens: its storefront, a
clerk with an opinion, and what you can do there with its time and price.
Pick an action. Get a joke; the stat change happens behind the scenes.

### Short-Term (2 to 3 minutes: one week)
Spend 15 turns. Work pays by the hour (each Work is a 4-hour turn) and the
day's pay lands when you leave. Juggle money, school, rest, dates and food.
The week ends: a weekend recap, at most one big hit (rent, worn-out clothes,
a surprise bill or a theft), and sometimes a newspaper.

### Session-Level (25 to 35 minutes: one chapter)
12 weeks is a chapter. Build from broke toward the goals you set on six
sliders (or mark some "Don't care"). The chapter ends with a Quarterly Life
Review: a grade for each part of your life, an award earned from what you
actually did, three personality traits. Then continue the same life into the
next chapter, or start a new one.

### Long-Term Progression
Try a different character with a different goal. Unlock harder difficulty and
new events. Later: multiplayer seeds and shared-city comparisons.

### Retention Hooks
- **Curiosity**: unseen events, headlines and endings for each goal.
- **Investment**: a mid-game life you have built (job, apartment, partner).
- **Social**: shareable life review card; later, async challenges.
- **Mastery**: better scores and faster goal completion on harder difficulty.

---

## Game Pillars

> **Note on Pillar 2 (Tracy, 2026-12-09):** costs of *time and money* are
> always visible before you commit. *Stat* changes are deliberately hidden
> on buttons and show on the Stats page; players learn the world by playing.

Derived from Tracy's ten guiding principles, condensed to four.

### Pillar 1: The clock is the game
Time is the scarcest resource, and the player should feel each turn leave.

*Design test*: If a feature adds a way to do things without spending turns,
it needs a strong reason. Free actions are the exception, not the rule.

### Pillar 2: Every choice is a visible trade-off
Time, money and wellbeing pull against each other, and the player can always
see the costs before committing.

*Design test*: If we are debating hiding a cost to create surprise, we show
the cost and put the surprise in events instead.

### Pillar 3: Satire serves the simulation
Jokes make the world memorable, but rules stay clear. The satire targets
systems (hustle culture, rent, algorithms, credential inflation), never people
in hardship.

*Design test*: If a joke makes an action's effect harder to understand, the
rule text wins and the joke moves to flavor text.

### Pillar 4: Readable on a phone, playable on a bus
One-thumb play, big tap targets, editable text, and no screen that needs a
tutorial to read.

*Design test*: If a screen cannot be understood at phone size in five
seconds, it gets simplified, not shrunk.

### Anti-Pillars (What This Game Is NOT)

- **NOT a real-time game**: no timers in real life; the clock is turn-based.
- **NOT a punishment simulator**: hardship is satirized, not grinded; recovery is always possible.
- **NOT a parody of specific real companies or people**: the city is original. Satire aims at behaviors and systems.
- **NOT multiplayer first**: the single-player loop must be fun on its own.

---

## Inspiration and References

| Reference | What We Take From It | What We Do Differently | Why It Matters |
| ---- | ---- | ---- | ---- |
| Classic 1990s life-sim board games (genre ancestor Tracy named in her doc) | The board-of-locations structure, time as a weekly budget, jobs/education/housing loop | Original city, characters, writing and art; one chosen goal that reshapes the dashboard; Gen Z satire; mobile-first | Proves the core structure is compelling and nostalgic |
| Family "game of life" style board games | Life milestones as a board journey | Player chooses where to go; no dice | Familiar mental model for new players |
| Cozy management sims | Low-stress, one-more-turn rhythm | Sharper satire and tighter time budget | Validates the casual mobile audience |

**Non-game inspirations**: workplace satire, internet culture and meme formats,
local newspaper "weird news" headlines, 16-bit era game UI.

> **Originality note.** Everything shipped (names, art, text, characters,
> numbers) is original to this project. We borrow genre structure, never
> another game's content. See `design/open-decisions.md` decision 0 about
> location names that echo real brands.

---

## Playable Characters (as built)

Tracy picked first names over career labels. Each has a starting trade-off,
in `data/board_stops.json` `characters[].perk`:

| Character | Tagline | Starting trade-off |
| ---- | ---- | ---- |
| **Skye** | Works from anywhere. Mostly cafes with outlets. | +$150 from freelance gigs; friends drifted (Love down) |
| **Dex** | Has seen things. Drinks coffee at 4 AM like it is noon. | Starts with a Certificate and 6 shifts of experience; running on fumes (Happiness down) |
| **Bianca** | Living for the content. The content is rent. | Starts with a following (Clout up); $100 less |
| **Dave** | Flies 500 miles an hour. Still late on rent. (A pilot with a mustache.) | $300 in savings and 8 shifts of experience; owes $600 on flight school |
| **Marisol** | Makes a perfect oat latte. Writes poems about it. | Love and Happiness up; $75 less |
| **Theo** | Fresh Associate's degree. Fresh student loan. | Starts with an Associate's degree; owes $800 in student loans |

### First draft (superseded)

The table below was the first proposal, kept for its ideas.

| Character | Archetype | Traits | Strength | Drawback |
| ---- | ---- | ---- | ---- | ---- |
| **Sage Wilder** | Eco-conscious | "Composts their feelings"; "Owns four reusable straws, uses none" | Thrifty Mart prices -20% | Buying at the premium electronics store costs Happiness (guilt) |
| **Devon "Lagspike" Marsh** | Online-native, meme culture | "Chronically online"; "Speaks fluent reaction GIF" | Influence gains +25% | Health drops 2 extra per week (screen time) |
| **Coco Vale** | Fashion and self-presentation | "Considers an outfit repeat a crisis"; "Mirror selfie technician" | Starts with +10 Influence; dates succeed more often | Needs a new outfit every 4 weeks or loses Happiness |
| **Marcus Bell** | Hustle, side projects | "Has a Notes app business plan"; "Calls naps 'strategic downtime'" | Side-hustle pay +20% (gigs and retail shifts) | Resting gives half the usual Happiness |
| **Priya Anand** | Tech and laptop | "Overshares on professional networks"; "Has 47 browser tabs open, emotionally" | Starts with +1 Education level | Relationship gains -25% |
| **Rio Sunday** | Wellness and self-optimization | "Buys supplements instead of sleeping"; "Has a morning routine with 14 steps" | Gym gives +50% Health | Pays a weekly "wellness subscription" fee |

---

## Target Player Profile

| Attribute | Detail |
| ---- | ---- |
| **Age range** | 18 to 34 core; nostalgic 35 to 50 secondary |
| **Gaming experience** | Casual to mid-core |
| **Time availability** | 5 to 30 minute sessions on a phone |
| **Platform preference** | Mobile |
| **Current games they play** | Cozy sims, puzzle and strategy games, digital board games (not researched in detail) |
| **What they're looking for** | A funny, smart game about the thing they are living through: adulting |
| **What would turn them away** | Aggressive monetization, mean-spirited humor, tiny unreadable UI |

---

## Technical Considerations

| Consideration | Assessment |
| ---- | ---- |
| **Recommended Engine** | Web (TypeScript + Vite), built by Claude in this repo. Plays in any phone browser from a link, can be installed to the home screen, and can be wrapped for the App Store and Google Play later. See `design/open-decisions.md` decision E |
| **Key Technical Challenges** | Data-driven location panels (one panel, many locations); readable layout on small screens; save/resume mid-game |
| **Art Style** | 2D pixel art, 16-bit era palette |
| **Art Pipeline Complexity** | Medium: custom 2D sprites (16 buildings, 6 characters, car, road tiles, UI). Concept images are references; final assets are separate sprites, text is never baked in |
| **Audio Needs** | Moderate: chiptune loop, clock tick, car hum, UI blips |
| **Networking** | None for v1; async multiplayer later |
| **Content Volume** | ~16 locations, ~60 to 80 actions, ~20 jobs, ~40 events, ~100 headlines, 6 characters, 5 to 6 goals |
| **Procedural Systems** | Weighted random events and price drift, seedable for fairness |

---

## Risks and Open Questions

### Design Risks
- The 12-turn week could feel too tight (stressful) or too loose (no trade-offs). Prototype tunes this first.
- Seven stats may be too many to track on a phone. Goal emphasis helps; the prototype tests readability.
- Satire can age quickly or land as mean. A tone check on all text before release.

### Technical Risks
- Data-driven panels need a deliberate data format (locations and actions as JSON). The prototype proves the pattern on one location before scaling.
- Getting into the app stores needs a wrapper (such as Capacitor) and store accounts. Deferred until the game is fun in the browser.
- Save/load of a whole game state on mobile.

### Market Risks
- Life-sim and cozy markets are crowded (not researched).
- Parody names that echo real brands could cause app store review problems (see open decision 0).

### Scope Risks
- 16 buildings x pixel art x 6 characters is a lot of art for one person. Placeholder art first.
- Multiplayer could double the scope; it is explicitly deferred.

### Open Questions
See `design/open-decisions.md` for proposed answers to every open question from
the design direction doc.

---

## MVP Definition

**Core hypothesis**: Spending 12 turns a week across a city board, with visible
costs and a ticking clock, is a satisfying and funny planning puzzle that makes
players want to play "one more week."

**Required for MVP**: see `production/prototype-scope.md`.

### Scope Tiers

| Tier | Content | Features | Timeline (estimate) |
| ---- | ---- | ---- | ---- |
| **Prototype (MVP)** | 8 stops, 1 character, 2 goals, placeholder art | Clock, travel, actions, weekly cycle, win/lose | 3 to 5 weeks |
| **Vertical Slice** | 16 stops, 2 characters, 3 goals, final art for half the board | Events, news ticker, save/load, life review | +6 to 8 weeks |
| **Alpha** | All content, mixed art | All goals and characters, difficulty | +8 to 12 weeks |
| **Full Vision** | Polished art, audio, writing | Store-ready mobile build; async multiplayer later | +8 weeks |

---

## Next Steps

- [ ] Tracy reviews this concept and the proposals in `design/open-decisions.md`
- [ ] Lock the prototype rules (`production/prototype-scope.md`)
- [ ] Set up the Web engine (`/setup-engine web`) and build the prototype with placeholder art
- [ ] Playtest 3 to 5 people (`/playtest-report`)
- [ ] Then design each system in depth (`/design-system [system]`), starting with the order in `design/gdd/systems-index.md`
- [ ] Author the art bible (`/art-bible`) before final sprites
