# Open Decisions: Proposed Answers

*Created: 2026-12-09*
*Status: Proposals for Tracy to react to. Nothing here is locked.*
*Source: section 12 of Tracy's design direction doc, plus two decisions the studio added (0 and E).*

Each decision has a **recommendation**, the **reasoning**, and **what it
costs us**. The prototype is the place to test the ones marked
*(prototype will tell us)*. All numbers live in data so they are cheap to
change later.

---

## Quick summary

| # | Decision | Recommendation |
|---|----------|----------------|
| 0 | Location names that echo real brands | Replace with fully original satirical names |
| E | Engine | **Decided (2026-12-09):** Web (TypeScript + Vite), built here by Claude |
| 1 | Final 16 board stops | Roster below; every business doubles as an employer |
| 2 | Return home at week's end? | Finish anywhere; ending at home gives a small "rested" bonus |
| 3 | Job pay: per shift or weekly? | Per shift now; weekly salary for top-tier jobs later |
| 4 | Turn cost per action | 1 to 3 turns; a work shift is 3 |
| 5 | Rent schedule | Weekly, charged at week's end |
| 6 | Food: need or modifier? | A light weekly need with soft penalties |
| 7 | Health model | One score now; short-term conditions in the vertical slice |
| 8 | Relationships: one stat or several? | One stat plus a relationship status |
| 9 | Social media: stat, career or both? | Both |
| 10 | Random events and prices | One city event per week, gentle price drift, seeded |
| 11 | Game length and victory | **Decided (Tracy, 2026-12-09):** 12 weeks; reach your goal target with no stat in crisis to win; life review either way |
| 12 | Change goal mid-game? | Not in the prototype; one paid "pivot" later |
| 13 | Multiplayer format | Asynchronous, competitive, same seeded city |

---

## Decision 0: Location names that echo real brands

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

**Recommendation:** make every business also an employer, the way real
cities work. That removes the need for separate "workplace" stops and frees
space for health, money and social stops.

| # | Stop | Role | Example actions |
|---|------|------|-----------------|
| 1 | EconoNest Apartments | Cheap housing (start here) | Rest, pay rent, move in |
| 2 | The One Percent-ish | Luxury housing | Rest (better), move in |
| 3 | Unemployment-to-Employment Center | Find and change jobs | Browse openings, apply, temp shift |
| 4 | Totally Real University | Education | Take a class, enroll in a program |
| 5 | Synergy Tower | Corporate career ladder | Work shift, ask for promotion |
| 6 | Gig Economy Depot | Flexible, variable pay | Pick up a gig (random pay) |
| 7 | Influence Factory | Content creation and creator career | Post content, collab, livestream |
| 8 | Grease Bucket | Fast food; entry-level jobs | Eat cheap, work shift |
| 9 | Holistic Waffle | Upscale brunch; service jobs | Eat well, date spot, work shift |
| 10 | Kwick-Buy | Groceries and convenience | Buy groceries, lottery ticket, newspaper |
| 11 | Thrifty Mart | Cheap goods; retail jobs | Clothes, basics, work shift |
| 12 | Upsell Emporium | Expensive goods; status items | Electronics, appliances |
| 13 | Buff Dude! Gym | Health | Work out, class |
| 14 | Copay Clinic | Medical care | Checkup, treatment |
| 15 | Love.exe | Dating and social life | Swipe, go on a date, hang with friends |
| 16 | Bank of Regrets | Money | Save, borrow, pay debt |

**Left out:** The Funemployment Zone (entertainment). Happiness comes from
dining, dating, shopping, rest and content. If playtests show Happiness is
too hard to raise, the Funemployment Zone is first in line to replace the
Bank or to become an extra stop.

**Board order (proposal):** group by daily routines so smart routes exist.
Going around the loop: EconoNest, Kwick-Buy, Grease Bucket, Gig Depot,
Employment Center, University, Synergy Tower, Bank, The One Percent-ish,
Upsell Emporium, Holistic Waffle, Love.exe, Influence Factory, Gym, Clinic,
Thrifty Mart. Cheap life clusters near EconoNest; aspirational life clusters
near The One Percent-ish.

---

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
top-tier jobs (Synergy Tower senior roles) switch to a weekly salary that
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
| Climb the Ladder | Reach Senior level at Synergy Tower (career tier 4) |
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

## Starting economy (prototype values, to be tuned)

| Value | Starting number |
|-------|-----------------|
| Starting cash | $200 |
| Turns per week | 12 |
| EconoNest rent | $75 / week |
| Groceries (covers the week) | $25 |
| Fast food meal | $8 |
| Grease Bucket shift (no requirements) | $45 |
| Thrifty Mart shift (no requirements) | $50 |
| Gig (2 turns) | $20 to $70, random |
| Synergy Tower entry shift (Education 1) | $90 |
| University class | $60, +25% toward the next Education level |
| Stats range | 0 to 100 |
| Crisis threshold | 15 |
