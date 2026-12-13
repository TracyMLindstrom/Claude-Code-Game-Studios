# Newspaper, Market Events and Bank of Regrets

*Created: 2026-12-09. Status: built into the prototype; names and numbers are drafts for Tracy.*
*Source: Tracy (2026-12-09): papers have funny headlines and sometimes hint that stocks
might crash or the economy is in trouble. Data: `data/board_stops.json` (`stocks`,
`market_events`), rules: `src/game/rules.ts` (`startMarket`, `advanceMarket`).*

- **Ticker (free):** a funny headline every week; the week an event hits, it shows the event instead.
- **Newspaper ($2 at Kwick-Buy, no turn):** its front page hints at next week's event. Readers can
  sell before a crash or buy before a boom. Once a week; not sold in the final week.
- **Events:** crash, rally, drone boom, drone recall, avocado shortage (food costs 1.5x),
  Kwick-Buy sale (food 0.6x), viral hype, trend dies, bad news (DOOM up), slow news week.
- **Bank of Regrets:** buy 5 shares at a time, sell all of one ticker. DROP, VIBE, DOOM, TOAST,
  SNORE. Prices move each weekend by the event, a steady trend and a random swing. Shares count
  toward net worth.
- **Groceries:** 1, 2 or 4 weeks at once ($25, $45, $85), like the classic genre's bulk food.

## Tracy's direction on information (2026-12-09)

- Actions show only time and price. Stat changes happen behind the scenes; the Stats button pulses.
- The board does not spell out the win. Scores and a vague goal bar live on the Stats page.
- No temp shift. Each workplace shows its own career ladder and you apply in person there.
  The Job Center is a "now hiring" board that points you to each business.

## Big news is rare (Tracy, 2026-12-09)

- Big news hits only 1 to 3 times a game, on random weeks (never week 1). Most papers have
  nothing big coming and say so.
- It arrives as a front page, *The Daily Scroll*, that spins in over the middle of the board
  before the week's first turn. Inflation and recession change every price for the rest of the game.
- The weekend recap is its own card in the middle of the board, with how much it cost.
