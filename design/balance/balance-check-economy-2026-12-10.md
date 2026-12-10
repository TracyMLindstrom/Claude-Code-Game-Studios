## Balance Check: Economy (Fast Forward prototype)

*Run 2026-12-10 with `/balance-check`. Note: the skill's inline shell step did not run (this repository is not trusted in the cloud session), so its scripted context is missing from this report; every number below was read directly from the files listed.*

### Data Sources Analyzed
- `data/config.json` (FOUND): turns, rent, drains, wages per turn, goals
- `data/board_stops.json` (FOUND): jobs and wages, prices, items, degrees, bills, thefts, weekend recaps, bank, stocks, dating, social
- `tests/unit/balance.test.ts` (FOUND): seeded 12-week simulation of balanced and grinding players, each job track, and a broke, sick start
- `design/registry/entities.yaml` (FOUND, **empty**: no constants or formulas)
- Economy GDD in `design/gdd/` (**ABSENT**: no system GDD exists yet)
- `design/open-decisions.md` Decision log (FOUND): Tracy's decided values

### Health Summary: CRITICAL ISSUES (now fixed)

One infinite-money loop was found and fixed in the same change. The rest are
tuning concerns. Target-based outlier checks are **NOT ASSESSED** because no
GDD or registry states target ranges.

### Outliers Detected
**NOT ASSESSED — NO DATA.** No economy GDD in `design/gdd/` and an empty
`design/registry/entities.yaml`, so no value has a stated target range.
`/design-system` writes both. The only targets that exist are the behavioural
ones the simulation tests enforce (below), and those pass.

### Degenerate Strategies Found
1. **Scratch-off printing money (CRITICAL, fixed).** A ticket cost $5, paid
   $60 at 10%: expected value +$1 a ticket. Buying costs no turns, so a player
   could buy unlimited tickets every week for unlimited profit. Fixed: chance
   7% (expected value $4.20 on $5).
2. **Dominated gadgets (CONCERN, fixed).** Never worth buying, because a
   cheaper item beat them on every count:
   - Robot vacuum ($320, +1 turn) vs smart speaker ($140, +1 turn). Vacuum now gives +2 turns.
   - Smartwatch ($160, Health +2/wk, Happiness -1/wk) vs air fryer ($90, Health +2/wk). Watch now Health +3/wk.
   - Fridge ($650, Health +1/wk) and standing desk ($250, Health +1/wk) vs air fryer. Fridge now Health +2, Happiness +1 weekly; desk adds Career +1 weekly.
   - Gaming PC ($900, Happiness +1/wk) vs headphones ($180, Happiness +2/wk). PC now Happiness +3 weekly.
   - Ring light ($60) and folding phone ($700) did nothing but one-time Happiness. Now they add Clout weekly (+1, +2), which pays through brand deals.
3. **Grinding** (work every turn, never rest) earns about 3x a balanced life
   but ends with Health and Happiness near 0, which blocks a win and triggers
   the low-health pay cut and medical bills. Working as intended: a real
   trade-off, not a dominant strategy.

### Faucets and Sinks
| Faucets | Rate |
|---------|------|
| Wages | $7.25 to $24.50 an hour, 4 hours a turn ($29 to $98 a turn) |
| Brand deals | (Clout - 24) x $1.50 a week from Clout 25; max about $114/wk at Clout 100 |
| Partner splits groceries | $15 a week when committed |
| Savings interest | 1% a week |
| Stocks | trend 0 to 1% a week with volatility |
| Bank loan | up to $600 (debt, 5% a week) |

| Sinks | Rate |
|-------|------|
| Rent | EconoNest $300 / Ivory Lofts $600 every 4 weeks |
| Food | $25 a week groceries (or $8 meals) |
| Clothes | $30 / $60 / $150 every 6 weeks |
| Weekend recap | average -$18 (range -$50 to +$10) |
| Surprise bills | 12% of non-rent weeks, $45 to $210 |
| Theft | 7% of non-rent weeks, 20 to 30% of cash on hand |
| School, dates, gym, gadgets | optional |

No loop has an unbounded faucet after fix 1. Clout feeds creator pay and
brand deals, but Clout is capped at 100, so the loop is bounded.

### Progression Analysis
Simulated medians over 12 weeks (60 to 200 seeds):

| Strategy | Median net | Missed rent at least once |
|----------|-----------|---------------------------|
| Balanced (rest + class weekly) | about +$900 | about 7% of games |
| Grinder | about +$3,100, Health 0 | 0% |
| Each job track (balanced) | +$833 to +$1,470 (all within 2x) | 6 to 34% |
| Broke, sick start | about +$40 | most games, but recovers |

Drop Zone pays the most per hour but nets least of the jobs, because it is
2 turns from home; location is doing its job.

### Recommendations
| Priority | Issue | Suggested Fix | Impact |
|----------|-------|--------------|--------|
| 1 | Scratch-off infinite money | **Done:** 7% chance | Removes the exploit |
| 2 | Five dominated gadgets | **Done:** retuned (see above) | Every gadget has a reason |
| 3 | No stated targets | Write an Economy GDD with `/design-system` and register the key constants | Lets future checks judge outliers |
| 4 | Ivory Lofts value | Check in play whether $300 more a month for +5/+5 rest is ever worth it | Housing choice matters |
| 5 | Broke start misses rent often | Watch in playtests; the rent extension and bank loan are the outs | Hardship stays recoverable |

### Values That Need Attention
- `luxe.rent` 600 and `home_bonus` 10: **no stated range — not judged.** Likely a pure luxury; decide whether it should pay back.
- `social.sponsor_per_point` 1.5: **no stated range — not judged.** Retuned 2026-12-09 so creators don't dominate.
- Guards added: `tests/unit/balance.test.ts` now fails if a scratch-off ever has positive expected value, or if a gadget is beaten on every count by a cheaper one.

Re-run `/balance-check` after fixes to verify.
