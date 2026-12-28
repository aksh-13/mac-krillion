# Macrillion design

Status: approved on 2026-12-23.

## Intent

A McMaster version of [Krillion](https://krillion.io), built for a real launch to Mac students. Waterloo has [Goosillion](https://goosillion.enhebai.com/) and Warwick has [Woxbrillion](https://theboar.org/2026/12/students-launch-warwick-themed-version-of-viral-quiz-game-krillion/). No McMaster version turned up in our searches. It should feel like it was made by people who go here.

## How Krillion works

From its [FAQ](https://krillion.io/faq) and the [open dataset](https://github.com/StruggleYang/krillion-dataset):

- Seven prompts a day, the same for everyone, 25 seconds each. Wrong guesses can be retried until time runs out.
- Tiers: Plankton 10, Too Clever 15, Schooler 30, Rare 60, Deep Cut 85, One in a Krillion 100. One point is 10 m, so a perfect dive is 7,000 m.
- Rarity is set in advance, not measured from live players. Lists are merged from datasets, then ranked with word-familiarity data, an LLM and a manual pass.
- "Too Clever" is the go-to obscure pick that isn't actually obscure.
- The top answer is chosen partly for fun, so that a few people do land on it.
- Common complaints: a fair answer is missing, or autocorrect turns a guess into something unexpected.

## What makes this one Mac

The dive goes through the campus: lawn, library basement (1,000 m), tunnels (2,500 m), reactor pool (4,500 m), core (7,000 m). The diver is a grumpy grey eagle in maroon overalls and a headlamp. The first version, a black squirrel in a hazmat suit, is kept as a fallback.

Tiers: Frosh 10, Too Keen 15, Upper Year 30, Super Senior 60, Tunnel Rat 85, One in a Macrillion 100.

Every dive has two McMaster prompts (campus, academics or lore), two Hamilton and three general. It starts and ends on McMaster. It began as three McMaster and two general, but good McMaster prompts are the hardest to write, and this mix makes them last longer. General prompts are things students would argue about at lunch, like energy drinks or fonts, not world capitals.

## Approaches considered

| Choice | Picked | Why | Passed over |
|---|---|---|---|
| Theme | Dive through campus to the reactor | Few campuses have a reactor, and it keeps the depth idea | Reactor pool only; climbing the Escarpment (too close to Goosillion's upward flight) |
| Rarity | Curated tiers | Works with zero players on day one | Live rarity, which needs lots of players and a database |
| State | Signed run token held by the browser | No database, but the server still owns time and score | All in the browser (answers leak); a database (needed later for leaderboards) |
| Content | JSON files in the repo | Reviewable in a pull request and checked by tests | A CMS or admin page |

## Not in this version

Leaderboards, accounts, archive, multiplayer, prompt submissions, analytics, deployment.

## Never

- Copy Krillion's art, code, name or answer lists.
- Use McMaster's crest, logo or Mac the Marauder, or imply the university endorses this.
- Write prompts that mock or expose private individuals. Named people must be public figures.
