# Education: Degrees, Diplomas and the Unlock Tree

*Created: 2026-12-09*
*Status: Built into the prototype. Names and numbers are drafts for Tracy to react to.*
*Source: Tracy's direction (2026-12-09): "finishing a degree gets you a diploma and new
education options that lead to higher paying roles." Data lives in `data/board_stops.json`
(`degrees`), rules in `src/game/rules.ts`.*

## How it works

- At Totally Real University, each degree you can enroll in shows as "class N of M."
  Each class costs turns and money and adds a little Education.
- Finishing the last class shows a **diploma moment**: a certificate from Totally Real
  University, an Education bonus, and a list of what just unlocked (new degrees and
  better-paying job rungs).
- Locked degrees stay visible with a padlock and what they need, so players can plan
  the path ahead.
- The library is a free way to study, but it never counts toward a diploma.

## The tree

| Degree | Track | Classes | Cost per class | Needs | Unlocks |
|---|---|---|---|---|---|
| Certificate in Vibes Management | Certificate Mill | 3 | $40 | Nothing | Airspace Coordinator at Drop Zone ($90/shift) |
| Online Bootcamp in Prompt Whispering | Online Bootcamp | 4 | $70 | Nothing | Airspace Coordinator; Bachelor's in Applied Algorithms. 1 in 4 classes is lost to doomscrolling |
| Associate's in General Studies | Community College | 5 | $60 | Nothing | Airspace Coordinator; both Bachelor's degrees |
| Bachelor's in Business Synergy | Bachelor's | 6 | $90 | Associate's | Senior Manager of Throughput ($120/shift); MBA |
| Bachelor's in Applied Algorithms | Bachelor's | 6 | $90 | Associate's or Bootcamp | Senior Manager of Throughput; MBA |
| Master of Buzzword Administration | Master's | 6 | $150 as a student loan | Either Bachelor's | Regional VP of Synergy ($160/shift, also needs Career 80) |

The student loan counts against net worth, so an MBA is a real trade-off for a Get Rich player.

## Ideas for later (not built)

- **Credential inflation:** as weeks pass, job listings ask for more ("Entry level. Master's preferred.").
- **Certificates fade:** the Vibes Certificate stops counting for promotions after a while.
- **More employers using degrees** once Gig Economy Depot, Influence Factory and the others open.
