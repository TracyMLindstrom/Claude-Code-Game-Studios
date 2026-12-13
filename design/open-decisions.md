# Open Decisions: Proposed Answers

*Created: 2026-12-09*
*Status: Updated 2026-12-10. Tracy's decisions are logged first; the original proposals follow, marked where a decision replaced them.*
*Source: section 12 of Tracy's design direction doc, plus two decisions the studio added (0 and E).*

Each decision has a **recommendation**, the **reasoning**, and **what it
costs us**. The prototype is the place to test the ones marked
*(prototype will tell us)*. All numbers live in data so they are cheap to
change later.

---

## Decision log (what Tracy decided, and what the prototype now does)

The prototype in PR #1 implements every row below; the numbers live in
`data/config.json` and `data/board_stops.json`.

| Area | Decided | Replaces |
|------|---------|----------|
| Week | **15 turns a week** (raised from 12 after a 200-game simulation showed a balanced player could not make rent; Tracy confirmed 2026-12-09) | Decision 4's 12 turns |
| Travel | Costs turns by distance: the car covers 6 spaces a turn, so most trips cost 1 and the far side costs 2. Every building shows its trip cost before you tap | Decision 4's flat 1 turn |
| Buying | Buying in a store takes no time; only driving, work, school and activities spend turns | Decision 4's 1-turn shopping |
| Work | **Each Work is 1 turn of 4 hours at an hourly wage** ($7.25/hr entry). The day's pay lands when you leave work | Decision 3's pay per shift |
| Hiring | Only at the Job Center. Workplaces show your title, Work and Ask for a promotion; never the job ladder. Customers see only customer actions | New |
| Rent | Every 4 weeks (a month's rent), at a separate Rent Office stop. Heads-up card the week it is due | Decision 5's weekly rent |
| Bad weekends | **One big hit per weekend**: no surprise bill or theft on a rent week or the week clothes give out; clothes hang on a week rather than wear out on rent week | New |
| Clothes | Last 6 weeks; when they give out you wear a shipping box and no employer lets you in | New |
| Goals | **Six goal sliders**: Wealth, Happiness, Education, Career, Love, Clout. A slider at 0 reads "Don't care" and is left out of winning. Open: whether picking an *ambition* presets the sliders | Decision 11's single goal |
| Love | Love.exe dating: swipe to match, dates build hidden spark shown as hearts, bios hint what each match likes, make it official, skip a week and they cool off or ghost you. Love 60+ lifts Happiness weekly; under 25 drains it; a partner splits groceries | Decision 8 |
| Clout | Clout 25+ brings weekly brand deals; creator pay rises with Clout | Decision 9 |
| Chapters | **Week 12 ends a chapter, not the game**: a Quarterly Life Review grades each part of life, awards a title earned from what you did, names three traits, then Continue your life or start over | Decision 11's game over |
| Rival | Ryder Di races you **in single-player only**; in multiplayer real players take his place | New |
| Information | Buttons show only time and price; stat changes happen behind the scenes and live on the Stats page (Tracy's rule, kept over the outside review) | Pillar 2's "see every cost" for stats |
| Characters | Six playable characters with a real starting trade-off each (see game-concept.md) | New |
| Balance guard | `tests/unit/balance.test.ts` plays 60 seeded games per strategy: a balanced player rarely misses rent and ends ahead; no job track earns 2x another; a broke, sick start can climb out | New |
| Ivory Lofts rent (2026-12-09) | 50% more than EconoNest: $450 a month (was $600) | New |
| Clerk faces (2026-12-09) | Every clerk has their own face; Rosa got curly hair and gold hoops (she shared Joy's) | New |
| Platform focus (2026-12-09) | Desktop first for now; phone layout comes later | New |
| North star (2026-12-12) | "A post-modern satirical look at trying to find balance in life, while also trying to have it all." Cozy, playful satire | New |
| Difficulty curve (2026-12-12) | Forgiving start (no surprise bills or thefts in weeks 1 to 2); from week 5 prices creep 1% a week | New |
| Mood word (2026-12-12) | The week recap ends with one word for how the week felt; love-life lines say how it felt, playfully | New |
| First-week hints (2026-12-12) | Gentle nudges beside the board in weeks 1 to 2 (job, food, rent, home) | New |
| Ryder on the board (2026-12-12) | Single-player only: his orange car parks at a new stop each week; the ticker spots him every other week. He never takes your job | New |
| Buildings (2026-12-12) | Taller buildings fill more of each lot; every one shows a roof (flat deck with AC units, pitched tiles, ribbed metal or a pediment) | New |
| News text size (2026-12-12) | Headline and pinned-note text enlarged; styling kept | New |
| Side buildings and bar (2026-12-12) | Side-column buildings a storey taller; no rooftop boxes; End week in road grey; Stats and sound are small icon buttons | New |
| Win condition (2026-12-12) | Race to 100%: the first to reach every goal (nothing in crisis) wins, any week. Every 12 weeks a quarterly review, then the race goes on. Solo: Ryder races too (rival_pace in config; a steady sim player beats him about 39 times in 40). Replaces the fixed 12-week game | Replaces "12 weeks" |
| Bank glitch (2026-12-12) | Rare "rounding incident": 6% a week after the grace weeks, at most once a chapter, only on an otherwise quiet weekend; takes 8 to 15% of savings, never cash | New |
| Downturns (2026-12-12) | Recession and a new "restructure" news event trim wages 8 to 10% for 2 to 3 weeks and have a 20 to 25% chance to lay you off; a layoff happens at most once a game and you keep your experience | New |
| Palette (2026-12-12) | Reset to Tracy's 16-color dusk swatch (src/palette.ts). All art and UI colors snap to it; greens become the purple ramp; End week is dusk purple. ?palette=classic shows the old colors. Replaces the Miami-vibes scheme | Replaces earlier |
| Green (2026-12-13) | Tracy picked sage: grass and trees use a sage ramp added to the dusk palette (GREENS in src/palette.ts; teal, moss, pine kept as ?green= options) | Decided |
| Hero size (2026-12-13) | Your character's portrait in the middle is larger | New |
| No scrolling, calmer colors (2026-12-13) | Everything fits on screen without scrolling. Start screen = two Job Center style boards (Who are you? / Your goals) with Start below. Art leaves out the three loudest pinks; page and start backdrops are dark and plain. Hero sized to fit above the buttons | New |
| Weekend card and Job Center (2026-12-13) | After the classic's screens Tracy shared: the turn opens on a banner card ("Well, That Was a Weekend!", whose weekend, the story, the cost, a small DONE). The Job Center shows a bannered list of employers, then each employer's roles with hourly wages | New |
| Hidden hiring (2026-12-13) | Who is hiring and a role's experience needs stay behind the scenes: every role looks the same; applying when you can't get it returns a vague line from Joy (job_rejections in board_stops.json). Experience count no longer shown | New |
| Entry jobs (2026-12-12) | Closed roles say "No openings this week"; Drop Zone (best entry pay) needs 4 shifts of experience first | New |
| Pass-and-play (2026-12-12) | 1 to 4 players at one screen, each picks a character, shared goals, take turns by week, final standings | New |
| Board shape (2026-12-12) | Wide rectangle, 7 lots across and 5 down, with 4 little parks; controls and news live in the middle; travel 7 spaces a turn | New |
| Notifications (2026-12-12) | Every card is exactly the middle's shape; the week recap reads as a short story beside your portrait | New |
| Trip times (2026-12-12) | Shown only when you point at a building | New |
| Clock and actions (2026-12-12) | Clock sits in the bottom-middle lot (where a park was); your character is centered; End week, Stats and sound run along the bottom of the middle | New |
| News look (2026-12-12) | Headlines are a clipping from "The Daily Scroll"; hints and rent notes are pinned paper notes | New |
| Ryder on the board (2026-12-12) | Removed: everyone starts their turn at home, so only your own car shows. Ryder still appears in the paper | Replaces the board-review call |

---

## Quick summary (original proposals)

| # | Decision | Recommendation |
|---|----------|----------------|
| 0 | Location names that echo real brands | **Agreed (Tracy, 2026-12-09):** names can change; all names are original |
| E | Engine | **Decided (2026-12-09):** Web (TypeScript + Vite), built here by Claude |
| 1 | Final 16 board stops | Classic kinds of stops with original names, plus modern edits to approve: see `design/board-roster.md` |
| 2 | Return home at week's end? | Finish anywhere; ending at home gives a small "rested" bonus |
| 3 | Job pay: per shift or weekly? | ~~Per shift~~ **Decided:** hourly wage, paid when you leave work (see log) |
| 4 | Turn cost per action | ~~1 to 3 turns; a work shift is 3~~ **Decided:** 15 turns a week, Work is 1 turn, travel by distance (see log) |
| 5 | Rent schedule | ~~Weekly~~ **Decided:** every 4 weeks at the Rent Office (see log) |
| 6 | Food: need or modifier? | A light weekly need with soft penalties |
| 7 | Health model | One score now; short-term conditions in the vertical slice |
| 8 | Relationships: one stat or several? | **Built:** one Love stat plus a status (single, talking, dating, committed) |
| 9 | Social media: stat, career or both? | **Built:** both (Clout stat, creator career, brand deals) |
| 10 | Random events and prices | One city event per week, gentle price drift, seeded |
| 11 | Game length and victory | **Decided (Tracy, 2026-12-09):** 12-week chapters; reach your goal targets with no stat in crisis to win; Quarterly Life Review, then continue |
| 12 | Change goal mid-game? | Not in the prototype; one paid "pivot" later |
| 13 | Multiplayer format | Asynchronous, competitive, same seeded city |

---

## Decision 0: Location names that echo real brands

**Status: Agreed by Tracy on 2026-12-09** ("location names can be changed"). Final names are in `design/board-roster.md`.

**Recommendation:** keep the satire, lose the brand echoes. Several working
names are clearly built on real companies ("Macrohard", "Worst Buy"). Parody
feels harmless, but app stores review intellectual property closely, and
"Macrohard" is now itself a real company name with a filed trademark (xAI
filed for it in 2025). A game that leans on brand puns also ages with those
brands.

**Proposed replacements** (react freely, these are starting points):

| Working name | Echoes | Proposed original name |
|---|---|---|
| Macrohard | A real tech company, and now a filed trademark | **Synergy Tower** (corporate office: "Where every meeting could have been an email") |
| Worst Buy | A real electronics chain | **Upsell Emporium** (electronics: "Now with extended warranty on the extended warranty") |
| Lowpayama | Low-wage work (fine, not a brand) | Folded into Grease Bucket and Thrifty Mart jobs (see roster) |
| Dr. Dollar | Close to dollar-store branding | **Copay Clinic** (or keep Dr. Dollar if you love it; it is the least risky of these) |

Names that are already original and can stay: Unemployment-to-Employment
Center, Totally Real University, EconoNest Apartments, The One Percent-ish,
Holistic Waffle, Gig Economy Depot, Influence Factory, Thrifty Mart,
Kwick-Buy, Grease Bucket, Buff Dude! Gym, Love.exe, Bank of Regrets, The
Funemployment Zone.

**Cost:** losing a couple of instant-recognition jokes. The upside is a world
that feels like its own place, which tends to be more memorable anyway.

---

## Decision E: Engine

**Status: Decided on 2026-12-09.** Tracy chose to build the whole game here
rather than in GDevelop, so the engine is **Web (TypeScript + Vite)**, one of
the four engines this studio framework supports.

**Why Web over Godot, Unity or Unreal:**
- **Mobile first, with no install.** The game runs in any phone browser from a
  link, so Tracy can play each new build on her own phone within minutes.
  It can be added to the home screen like an app.
- **Claude can build, run and check it end to end here.** The framework's web
  tooling builds the game, plays it in a headless browser and takes
  screenshots, which is how the studio's "launch it and look at it" rule is met.
- **The game's shape suits it.** A 2D board, a car sliding between stops,
  panels, text and stats is web-friendly work; no 3D or physics needed.
- **Pixel art and editable text are easy.** Crisp pixel scaling and real text
  for every label, as the design direction asks.
- **Path to the app stores.** When the game is ready, a wrapper such as
  Capacitor packages the same code as iOS and Android apps.

**Trade-offs:** app store release needs that extra wrapping step and store
accounts. Godot would export to phones natively, but it is harder to run and
verify from here, and the web build is faster to share for playtests.

## Decision 1: The final 16 board stops

**Moved to `design/board-roster.md`.** Tracy asked (2026-12-09) for the kinds
of stops to mirror the classic genre, with modern edits she approves or
denies. The roster and the approve/deny list live there.

## Decision 2: Return home at the end of each week?

**Recommendation:** finish anywhere. The car drives home overnight for free.
Ending the week *at* your home gives a small "rested" bonus (+5 Happiness,
+5 Health).

**Why:** forcing a trip home costs a turn every week and adds a rule players
will forget, which feels like a penalty on a phone. A bonus creates a real
choice ("one more shift, or go home and rest?") that fits Pillar 1.

---

## Decision 3: Do jobs pay per shift or per week?

**Recommendation:** per shift, paid immediately, for the prototype. Later,
top-tier jobs (Drop Zone Fulfillment's desk roles) switch to a weekly salary that
requires a minimum number of shifts, which is a nice satirical twist: the
salary is bigger, but "salaried" means unpaid extra hours.

**Why:** instant pay is the clearest cause and effect, which matters most
while players learn.

---

## Decision 4: How many turns each action costs

**Recommendation (starting values, prototype will tell us):**

| Action | Turns | Notes |
|--------|-------|-------|
| Travel to another stop | 1 | Any distance, as in Tracy's doc |
| Work a shift | 3 | The big trade-off; 2 shifts eat half a week |
| Gig | 2 | Shorter, variable pay |
| Take a class | 2 | |
| Apply for a job | 1 | |
| Buy groceries / shop | 1 | |
| Fast food meal | 1 | |
| Restaurant meal or date | 2 | |
| Work out | 2 | |
| Clinic visit | 2 | |
| Create content | 2 | |
| Banking | 0 to 1 | Deposits free, loans 1 |
| Rest at home | 2 | |

**Sample week:** drive to Grease Bucket (1), two shifts (6), eat (1), drive
to Kwick-Buy (1), groceries (1), drive home (1), 1 turn left. That feels
right: full, but with one real choice left.

---

## Decision 5: Rent schedule

**Recommendation:** weekly, charged at the end of each week. EconoNest
starts around $75 a week; The One Percent-ish around $300.

**Why:** weekly keeps the whole "earn, spend, pay" story inside one loop, so
new players see cause and effect. A monthly cycle (every 4 weeks) is more
realistic and creates a funny "rent week panic," so it is a good option to
try once the loop is solid.

**Missing rent:** one week of grace with a warning; a second missed week
means eviction to a friend's couch (worse rest, Happiness penalty) until you
rent again. No game over.

---

## Decision 6: Food

**Recommendation:** a light weekly need. You need at least one food purchase
per week (a grocery run covers the whole week; fast food covers it too). If
you skip food, you lose Health and Happiness at week's end. Better food gives
a small bonus.

**Why:** it creates a routine errand that competes for turns (good) without
becoming survival micromanagement (bad on a phone).

---

## Decision 7: Health

**Recommendation:** one Health score (0 to 100) for the prototype. In the
vertical slice, add a few short-term conditions that show as icons, such as
*Burnout* (from too many shifts in a row), *Food Coma*, or *Mystery Cough*,
each with a clear cure.

**Why:** conditions make health tell stories ("I overworked and got
Burnout"), but one score is enough to test the loop. Low Health makes actions
cost more (for example, shifts pay less when Health is under 30).

---

## Decision 8: Relationships

**Recommendation:** one Relationships stat (0 to 100) plus a relationship
status (Single, Dating, Committed). Friendships and romance both feed the
stat; status unlocks "Love" goal progress and some events.

**Why:** separate tracks for friends, romance and family would push the
stat count to nine or more, which is too much for a phone dashboard.

---

## Decision 9: Social media: stat, career or both?

**Recommendation:** both. Influence is a stat everyone has. The Influence
Factory offers a creator career whose pay scales with your Influence. Anyone
can post content for small gains; committing to the creator path turns
followers into income.

**Why:** it mirrors the real joke (everyone is a little bit of a creator now)
and makes Influence matter even for players chasing other goals.

---

## Decision 10: Random events and changing prices

**Recommendation:**
- One **city event** each week, announced by the news ticker at the start of
  the week, so players can plan around it (for example "Avocado shortage:
  Holistic Waffle prices +30% this week" or "Gig surge: Gig Depot pays double").
- A **personal event** sometimes (about 1 in 4 weeks), good or bad.
- **Price drift:** a slow inflation of about 1% a week, capped, shown in the ticker.
- Everything uses a **seed**, so a game can be replayed and, later, shared
  for fair multiplayer comparisons.

**Why:** announcing before it bites keeps randomness feeling like a puzzle,
not a punishment (Pillar 2).

---

## Decision 11: Game length and victory

**Status: Decided by Tracy on 2026-12-09.** Chosen over "play until you hit your goal" and "12 weeks, highest score wins."

**Decision:**
- **Standard game: 12 weeks** (about 25 to 35 minutes). Short (6 weeks) and
  Long (20 weeks) as options later.
- **Win:** reach your goal's target by the end, while no stat is in "crisis"
  (below 15). The crisis rule keeps trade-offs honest: you can't win by
  ignoring your health entirely.
- **Either way**, the game ends with a satirical **Life Review** that grades
  every stat and writes a funny verdict ("Achieved financial freedom. Has not
  seen a friend since Week 3.").

**Proposed goals and targets (starting values):**

| Goal | Target |
|------|--------|
| Get Rich | Net worth of $5,000 |
| Climb the Ladder | Reach Senior Manager of Throughput at Drop Zone Fulfillment (rung 4) |
| Go Viral | Influence 100 |
| Find Love | Committed relationship and Relationships 80 |
| Big Brain | Education level 4 (a "Totally Real Degree") |
| Live Your Best Life | Happiness 80 and Health 80 at the same time |

---

## Decision 12: Changing goals mid-game

**Recommendation:** not in the prototype. In the full game, allow one
"Pivot" (a rebrand at the Employment Center) that costs turns and Happiness.
The satire writes itself, and it gives a struggling player a way out without
making goals meaningless.

---

## Decision 13: Multiplayer format

**Recommendation:** when we get there, start with **asynchronous competitive**
play: everyone plays the same seeded city (same events and prices) on their
own time, then compares Life Reviews. It needs no real-time syncing, works
well on phones, and is far smaller to build than live multiplayer.

**What to do now:** nothing except keep events seeded (decision 10). Live
competitive or co-op modes can come after.

---

## Starting economy (original proposal; superseded)

> The live values are in `data/config.json` and `data/board_stops.json`:
> $200 start, 15 turns a week, EconoNest $300 a month, groceries $25,
> entry wages $7.25 to $8.50 an hour for 4-hour turns. The table below is
> the first proposal, kept for history.

| Value | Starting number |
|-------|-----------------|
| Starting cash | $200 |
| Turns per week | 12 |
| EconoNest rent | $75 / week |
| Groceries (covers the week) | $25 |
| Fast food meal | $8 |
| Grease Bucket shift (no requirements) | $45 |
| Thrifty Mart shift (no requirements) | $50 |
| Thrifty Mart shift is the second no-requirement job; gigs ($20 to $70, 2 turns) only if board edit 1 is approved | |
| Drop Zone Package Picker shift (no requirements) | $55, -2 Health |
| Drop Zone Airspace Coordinator shift (Education 1) | $90 |
| University class | $60, +25% toward the next Education level |
| Stats range | 0 to 100 |
| Crisis threshold | 15 |
| 2026-12-13 | Bianca and Dex restyled; character blurb box keeps one size | Tracy: "bianca looks insane, dex's hair is weird"; "keep the description box the same size across characters". Bianca: dark plum hair, no neon glasses, gold hoops, berry top. Dex: short dark hair. Hair colors now never snap to skin. All blurbs share one grid cell so the setup screen never shifts. |
| 2026-12-13 | Hero fits the middle; middle buttons become Job Center-style tabs | Tracy: characters "floating in the wrong spot" over End week; "i like the button placement on job center, can you mimic that?" Hero now sizes to the middle row (max 1.35 cell). Stats and sound are small tabs bottom-left, END WEEK › bottom-right, sitting on the panel edge like the ‹ EMPLOYERS tab. News and notes shrink on short screens instead of being cut off. |
| 2026-12-13 | Board closer to the classic genre: patchwork ground, footpath, framed middle, varied stores | Tracy asked for a review against the classic, then "let's start updating it". Each lot gets its own soft tint from her palette; the grey road is now a pale footpath; the middle is a framed panel on the ground; signs get their own lettering (italic, painted-on outline, ribbon banner, marquee bulbs) and some stores new silhouettes (university turrets, warehouse sawtooth roofs, factory smokestack, gym barrel roof, apartment balconies). Original art only. |
| 2026-12-13 | Store panels become classic-style counters in the house style | Part 3 of the classic comparison. Each stop: its name on a banner in its own color with a themed pattern, a dotted price list (buying is instant), other actions as compact rows, the clerk portrait and line on the right, one big picture of what they sell, DONE (and WORK) as tabs on the bottom edge. Fits without scrolling down to 1280x600. |
| 2026-12-13 | Ground patches are shades of green only | Tracy: "the ground should be different shades of green, not peach, grey and purple." Lot tints now come from a wider sage ramp (five greens); ramp colors stay exact under the palette lock. |
| 2026-12-13 | Fuller Grease Bucket menu; shorter bank; contrast pass | Tracy: "grease bucket should have more food items", "the bank menu is pretty wordsy", "check for accessibility contrast". Six new menu items (Regret Burger, Mystery Fries, Shake of Shame, Bottomless Soda, Kale-ish Salad, Family Bucket) with original icons. Bank rows are one word plus time/price tags; reasons for greyed rows moved to a hover tip. Text meets WCAG AA (production/qa/contrast-check-2026-12-13.md). |
| 2026-12-13 | Panels are pale lilac, not peach | Tracy: "i don't love the peach background"; shown lilac / pale sage / soft sage in context; "the lavender works well". Boards use --sheet #e7e1f6; the weekend card checker is lilac; the Job Center is the board alone with a DONE tab like the stores. |
| 2026-12-13 | Greens closer together; buildings vary in massing (towers, domes, insets, pole signs, rooftop bucket/billboard) | Tracy: ground too patchy, buildings too squared off | Done |
| 2026-12-13 | Real games use a random seed (?seed= or ?manual keep tests fixed) | Tracy: every first match was the same person | Done |
| 2026-12-13 | Love.exe and all store actions use the Job Center list format; match card sits in the side column; fits without scrolling | Tracy: Love.exe went off screen and didn't match | Done |
| 2026-12-13 | A turned-down application marks the row NOT HIRED and shows "No luck this time" with Joy's words | Tracy: no clear answer after clicking a job | Done |
| 2026-12-13 | Stats and Who's winning open as boards in the middle | Tracy's ask | Done |
| 2026-12-13 | Weekend card pattern rotated to diamonds | Tracy: keep it from copying the classic | Done |
| 2026-12-13 | Start screen uses the board's sage ground, soft green patches and frame; title in ink, tagline on a lilac plaque | Tracy: landing page didn't match the game | Done |
| 2026-12-13 | NOT HIRED stamp sits over the wage | Tracy's ask | Done |
