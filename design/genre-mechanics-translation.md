# Genre Mechanics: Classic to Modern Translation

*Created: 2026-12-09*
*Status: Proposal for Tracy's review*
*Purpose: Tracy shared a gameplay video of the classic 1990 life-sim board
game she's inspired by. The video itself couldn't be played from here, so
this is built from published descriptions of how that game plays
(Wikipedia, Hardcore Gaming 101). It translates **mechanics only**. Every
name, line of text and piece of art in our game stays original.*

---

## How the classic plays, in one paragraph

Each turn is one week. A clock shows how much time you have left, and both
travel between buildings and every action spend it. Up to four players
(or one player against a strong computer rival) race to reach targets in
four goals that they set at the start: Wealth, Happiness, Education and
Career. Players find work through an employment agency, earn degrees by
attending classes many times, and climb a job's ladder toward management.
Rent is due every four weeks, food must be bought each week or you lose
time, clothes wear out and better jobs demand better clothes, and every
weekend brings a short, funny "what you did this weekend" event that costs
money. Prices drift with the economy, cash not in the bank can be stolen,
and there is no true game over.

---

## Mechanic by mechanic

| Mechanic | How the classic does it | How we do it (current plan) | Proposed change |
|---|---|---|---|
| **Turn = week, time budget** | A week of time on a visible clock | 12 turns a week on a clock face | Keep. Our clock face has 12 hours, one per turn |
| **Travel costs time** | Moving between buildings spends time; either direction | 1 turn per trip, any distance | Keep. Consider distance-based travel later if routes feel flat |
| **Goals** | Four goals, all must be reached; player sets each target | One primary goal, chosen at start; others still matter | Keep ours (Tracy's design). Our crisis rule keeps the others relevant |
| **Goal visibility** | Progress is hidden, so the ending can feel abrupt | Goal stat is the biggest thing on the dashboard | Keep ours. A clear improvement |
| **Rival** | A computer rival plays the same city and races you | Not planned for single-player | **New: an original AI rival** (see A below) |
| **Jobs via agency** | Start at an agency; openings are random; better jobs need degrees and experience | Employment Center with fixed openings | **Make openings change weekly** (see B) |
| **Career ladder** | Climb to management | Drop Zone's 5-rung ladder | Keep |
| **Education** | Each degree needs many class sessions | Classes add Education points | Keep. Optionally name degree milestones every 25 points |
| **Rent** | Due every 4 weeks; can ask for more time at a cost | Weekly rent | Consider **monthly rent** in the vertical slice; keep weekly in the prototype |
| **Rent lock-in** | Sign while prices are low and keep that rate | Not planned | **New: lock in your lease** (see C) |
| **Food** | Eat each week or lose time; a fridge stores groceries | Eat once a week or lose Health and Happiness | Consider the classic's sharper rule: **skip food and start next week with fewer turns** (see D) |
| **Clothing** | New outfit every 8 weeks; better jobs need better clothes | Approved edit 7: outfits go out of style | Keep. Tie dress codes to Drop Zone's upper rungs |
| **Weekend events** | A funny recap of your weekend, which costs money, at the start of each week | City event each week via the ticker | **New: a weekend recap card** (see E) |
| **Theft** | Cash not in the bank can be stolen | Not planned | **New: porch pirates and phone scams** (see F) |
| **Economy** | Prices, rent and wages rise and fall | Gentle price drift | Keep, plus the lease lock (C) |
| **Appliances** | Buy goods that raise Happiness or save errands (a fridge) | Approved gadgets list | Keep. Gadget 11b already plays the fridge's role |
| **Debt and failure** | No game over; family bails you out | Debt with late fees; couch-surfing | Keep |
| **Multiplayer** | Up to 4 on one computer | Async later | Keep. The rival (A) is good practice for it |

---

## Proposed additions (approve or deny each)

**A. An original AI rival.** A computer character plays the same city, and
their progress shows as a small marker on your goal bar. Example concept:
*"Your Cousin Brayden,"* who has never had a bad week on social media.
Beating them is optional bragging rights in single-player, and it is good
groundwork for multiplayer later.

**B. Job openings that change weekly.** The Employment Center lists 2 or 3
openings each week, chosen at random, so landing the right job takes some
planning and luck.

**C. Lock in your lease.** When the ticker says rents dropped, you can sign
a lease that keeps that rate for the rest of the game. It's a smart-player
reward that plays well with price drift.

**D. Hunger costs time.** If you didn't eat last week, you start the week
with 2 fewer turns ("You spent Monday morning staring into an empty
fridge"). It's sharper than a stat penalty and fits the clock pillar.

**E. Weekend recap card.** *(Built into the prototype on 2026-12-09, with 14 original recaps in `data/board_stops.json`.)* Each new week opens with a short, funny card
about your weekend, shaped by what you bought ("You used the ring light for
nine hours. Influence +3, eyesight -1"). It's a great home for the writing.

**F. Porch pirates and phone scams.** Sometimes cash you're carrying (not
in Bank of Regrets) goes missing. This gives the bank a real reason to
exist, and the satire writes itself.

**G. Rival with three difficulty levels.** (From Tracy's screenshots: the
classic asks at the start whether you want to take on the computer rival.)
At setup, an optional "Race a rival?" choice with three levels: *Chill*
(the rival has bad weeks often), *Competitive*, and *Insufferable* (the
rival almost never wastes a turn). Saying no keeps the game a solo puzzle.
This builds on A.

**H. Goal sliders, adapted to our one-goal design.** (Also from the
screenshots: the classic gives you a pool of goal points to spread across
four sliders, and you must hit all four targets to win.) Tracy's design
picks *one* primary goal and wins on that goal plus "no stat in crisis"
after 12 weeks, so a straight copy would conflict. Two ways to bring the
idea in, both optional:

- **H1. Ambition slider (recommended).** After picking your goal, one
  slider sets how high its target is: *Modest*, *Standard* or *Delusional*.
  Higher ambition means a bigger target and a bigger score in the Life
  Review. It keeps the single-goal dashboard and works as a difficulty
  setting.
- **H2. A "Balanced Life" goal.** One extra goal in the goal list that
  works like the classic: spread a fixed pool of points across Wealth,
  Career, Education and Happiness, and you must reach all four targets in
  12 weeks. The dashboard shows four small bars instead of one big one.
  Fans of the classic get their mode, and the other goals stay simple.

**Board layout note.** The screenshots show buildings around the edge of
the screen with the clock at the bottom center. Our prototype board uses
the same arrangement (16 stops around a 5 by 5 grid), with the dashboard in
the middle and the clock in the dashboard's lower half, as Tracy's design
doc specified. The art, names and style are all our own.

### The rival: original character options (for proposal A and G)

Tracy wants her own generic rival, nothing like the classic's. When the
rival takes a turn, the center dashboard shows their portrait and a
humblebrag post about their week. Three options to pick from:

| Option | Who they are | Look (pixel portrait) | Sample turn post |
|---|---|---|---|
| **Chase Kingsley-Park** (recommended) | "Your overachieving cousin." Up at 5 a.m., three side hustles, posts gratitude about all of them | Slicked hair, fleece vest over a quarter-zip, earbuds that never come out, an oat-milk latte in hand | "Quick life update: promoted again. Truly humbled. Anyway, here's my morning routine (14 steps)." |
| **Sloane Ahead** | The friend from school who is always exactly one step ahead of you | Quiet Luxury beige, sleek ponytail, a matcha she never seems to finish | "Closed on a condo! Not to brag, but I did manifest it." |
| **Ryder Grindset** | A hustle-culture podcaster who treats sleep as a weakness | Bucket hat, hoodie with his own podcast logo, a ring light permanently behind him | "Rise and grind. Slept 3 hours. Feeling unstoppable and slightly see-through." |

Difficulty (proposal G) changes how efficiently the rival plays, not who
they are: *Chill* (often wastes turns), *Competitive*, *Insufferable*
(never wastes a turn, and posts about it).

---

## What this changes in the prototype

Nothing yet. The prototype stays focused on the one question (is a 12-turn
week fun?). Whatever Tracy approves here goes into the vertical slice. The
exception is D, which is one line of rules and could be tried in the
prototype if she wants.

Sources: Tracy's gameplay screenshots (mechanics only), [Wikipedia](https://en.wikipedia.org/wiki/Jones_in_the_Fast_Lane),
[Hardcore Gaming 101](https://www.hardcoregaming101.net/jones-in-the-fast-lane/).
