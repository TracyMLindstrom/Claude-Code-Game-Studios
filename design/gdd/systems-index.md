# Systems Index: Fast Forward (working title)

> **Status**: Draft
> **Created**: 2026-12-09
> **Last Updated**: 2026-12-09
> **Source Concept**: design/gdd/game-concept.md

---

## Overview

Fast Forward is a turn-budget game: almost every system either spends the
player's 12 weekly turns, spends or earns money, or moves one of seven stats.
The foundation is the turn clock and the stat/money model; the board, travel
and a reusable location-action panel sit on top; the weekly cycle (rent, food,
income, events) closes each loop; goals and the life review give the game an
end. Everything a designer would tune (prices, turn costs, pay, thresholds)
lives in data files, not in event logic, so the 16 locations share one flow.

---

## Systems Enumeration

*Status column updated 2026-12-10 from the prototype in PR #1. "Prototyped" means playable in the build, with unit tests; no system has its own GDD yet.*

| # | System Name | Category | Priority | Status | Design Doc | Depends On |
|---|-------------|----------|----------|--------|------------|------------|
| 1 | Turn Clock and Week | Core | MVP | Prototyped: 15 turns, big clock | - | - |
| 2 | Stats and Money | Core | MVP | Prototyped: six stats, Stats page | - | - |
| 3 | Game Data (locations, actions, jobs as data) (inferred) | Core | MVP | Prototyped: data/*.json | - | - |
| 4 | Board and Travel | Gameplay | MVP | Prototyped: 16 stops, travel by distance, trip costs shown | - | Turn Clock, Game Data |
| 5 | Location Action Panel | Gameplay | MVP | Prototyped: storefront, clerk, For sale / Things to do | - | Turn Clock, Stats and Money, Game Data |
| 6 | Jobs and Career Ladder | Progression | MVP | Prototyped: 6 jobs, hourly pay, Job Center hiring | - | Location Action Panel, Stats and Money |
| 7 | Education | Progression | MVP | Prototyped: degrees, enrollment fee | - | Location Action Panel, Stats and Money |
| 8 | Housing and Rent | Economy | MVP | Prototyped: monthly rent, Rent Office | - | Stats and Money, Weekly Cycle |
| 9 | Food and Hunger | Economy | MVP | Prototyped | - | Stats and Money, Weekly Cycle |
| 10 | Weekly Cycle (end-of-week resolution) | Core | MVP | Prototyped: one big hit per weekend | - | Turn Clock, Stats and Money |
| 11 | Goals and Victory | Progression | MVP | Prototyped: six sliders, Don't care | - | Stats and Money, Weekly Cycle |
| 12 | Dashboard HUD (clock, goal stat, stats) | UI | MVP | Prototyped | - | Turn Clock, Stats and Money, Goals |
| 13 | Health and Conditions | Gameplay | Vertical Slice | Partial: one score, low-health pay cut | - | Stats and Money, Weekly Cycle |
| 14 | Relationships and Dating | Gameplay | Vertical Slice | Prototyped: Love.exe dating | - | Location Action Panel, Stats and Money |
| 15 | Influence and Content Creation | Gameplay | Vertical Slice | Prototyped: Clout, brand deals | - | Location Action Panel, Jobs |
| 16 | Shopping and Inventory | Economy | Vertical Slice | Prototyped | - | Location Action Panel, Stats and Money |
| 17 | Banking (savings, loans) | Economy | Vertical Slice | Prototyped: savings, loans, stocks | - | Stats and Money, Weekly Cycle |
| 18 | Random Events and Price Drift | Economy | Vertical Slice | Prototyped | - | Weekly Cycle, Game Data |
| 19 | News Ticker and Headlines | Narrative | Vertical Slice | Prototyped | - | Random Events |
| 20 | Characters and Traits | Gameplay | Vertical Slice | Prototyped: 6 characters with perks | - | Stats and Money, Game Data |
| 21 | Life Review (end-of-game evaluation) | Narrative | Vertical Slice | Prototyped: Quarterly Life Review, chapters | - | Goals and Victory |
| 22 | Save and Resume | Persistence | Vertical Slice | Not Started | - | All state-holding systems |
| 23 | Onboarding (guided first week) | Meta | Alpha | Not Started | - | Board, Panel, HUD |
| 24 | Settings and Accessibility (text size, color-safe stats) | Meta | Alpha | Not Started | - | HUD |
| 25 | Audio (music, clock tick, SFX) | Audio | Alpha | Not Started | - | - |
| 26 | Asynchronous Multiplayer | Meta | Full Vision | Not Started | - | Random Events (seeded), Save |

---

## Priority Tiers

| Tier | Definition | Target Milestone |
|------|------------|------------------|
| **MVP** | Needed to test "is a 12-turn week fun?" | First playable prototype |
| **Vertical Slice** | The full single-player experience on a complete board | Demo |
| **Alpha** | Everything present, rough | Alpha |
| **Full Vision** | Polish and multiplayer | Release and beyond |

---

## Dependency Map

### Foundation Layer (no dependencies)
1. Turn Clock and Week: every action is measured in turns.
2. Stats and Money: every action changes these.
3. Game Data: locations, actions, jobs and prices as data so one panel serves all stops.

### Core Layer
1. Board and Travel: depends on Turn Clock, Game Data
2. Location Action Panel: depends on Turn Clock, Stats and Money, Game Data
3. Weekly Cycle: depends on Turn Clock, Stats and Money

### Feature Layer
1. Jobs, Education, Housing, Food, Goals (MVP)
2. Health, Relationships, Influence, Shopping, Banking, Events, Characters (Vertical Slice)

### Presentation Layer
1. Dashboard HUD, News Ticker, Life Review

### Polish Layer
1. Onboarding, Settings and Accessibility, Audio, Save and Resume, Multiplayer

---

## Recommended Design Order

| Order | System | Priority | Layer | Agent(s) | Est. Effort |
|-------|--------|----------|-------|----------|-------------|
| 1 | Turn Clock and Week | MVP | Foundation | Prototyped: 15 turns, big clock | S |
| 2 | Stats and Money | MVP | Foundation | Prototyped: six stats, Stats page | S |
| 3 | Game Data format | MVP | Foundation | Prototyped: data/*.json | S |
| 4 | Location Action Panel | MVP | Core | game-designer, ux-designer | M |
| 5 | Board and Travel | MVP | Core | game-designer, level-designer | S |
| 6 | Weekly Cycle | MVP | Core | systems-designer | S |
| 7 | Jobs and Career Ladder | MVP | Feature | economy-designer | M |
| 8 | Housing, Food, Education | MVP | Feature | economy-designer | M |
| 9 | Goals and Victory | MVP | Feature | game-designer | S |
| 10 | Dashboard HUD | MVP | Presentation | ux-designer | M |

---

## Circular Dependencies

- Jobs <-> Education: better jobs need education; education costs money that jobs provide. Not a true cycle in code (education is a requirement check on a job), so design Education's levels first and reference them from Jobs.

---

## High-Risk Systems

| System | Risk Type | Risk Description | Mitigation |
|--------|-----------|-----------------|------------|
| Turn Clock and Week | Design | 12 turns may feel too tight or too loose | Make turns-per-week and every action's turn cost data; tune in the prototype |
| Location Action Panel | Technical | One data-driven panel is the pattern everything relies on | Prove it with 3 locations before building the rest |
| Dashboard HUD | Design | Seven stats plus clock on a phone screen | Goal stat large, others compact; test at phone size early |
| Random Events and Price Drift | Design | Randomness can feel unfair | Show events before they bite; cap price changes per week |

---

## Progress Tracker

| Metric | Count |
|--------|-------|
| Total systems identified | 26 |
| Design docs started | 0 |
| Design docs reviewed | 0 |
| Design docs approved | 0 |
| MVP systems designed | 0/12 |
| Vertical Slice systems designed | 0/10 |

---

## Next Steps

- [ ] Tracy reviews and approves this list
- [ ] Settle the open decisions (`design/open-decisions.md`), since several feed these systems
- [ ] Build the prototype (`production/prototype-scope.md`) before writing full GDDs
- [ ] Then `/design-system [system-name]` in the order above
