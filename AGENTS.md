# Macrillion

A daily McMaster trivia game modelled on [Krillion](https://krillion.io). Seven prompts, 25 seconds each. Rarer answers sink a grey eagle deeper, from the campus lawn to the reactor core.

Two friends are building this: one started it, the other is finishing it. Both work with coding agents, so this file is the shared context. Keep it current when you change how something works. The reasons behind the design are in [docs/design.md](docs/design.md).

## State of the project

Working and tested: the daily game from start to results, sharing, streaks, resuming after a refresh, and "did you mean" suggestions, animated dives with sound, a test mode, and a bank of 112 prompts (14 dives, plus 14 spare McMaster prompts).

**Not ready to launch.** Every prompt has `"reviewed": false`. An AI wrote the lists from public sources and general knowledge, and ranked every tier by judgment. A Mac student needs to check them.

### Next steps, in order

1. **Review the 112 prompts.** Fix wrong entries, add missing ones, argue about tiers, then set `"reviewed": true`. Start with prompts whose `sources` say "from memory" or "general knowledge". `npm run content` lists every prompt, and `grep -n "general knowledge\|from memory" content/prompts/*.json` finds those. Among the McMaster and Hamilton ones, check `campus-software`, `research-centres`, `alumni-screen`, `hamilton-landmarks`, `building-codes`, `acronyms`, `study-spots`, `ticats`, `high-schools`, `campus-roads`, `campus-rec`, `mountain-ways` and `hamilton-teams` first.
2. **Write more prompts.** The schedule repeats after 14 days. Aim for at least 30 dives before launch. With the 14 spare McMaster prompts, that takes 18 more McMaster, 32 Hamilton and 48 general. Ideas are at the bottom of this file.
3. **Set the launch date.** `epoch` in `content/schedule.json` is `null`, which means test mode. Set it to launch day so that day is #1. Don't change it after launch.
4. **Deploy.** Any Node host that runs Next.js works. Set `RUN_SECRET`. Add rate limiting to `/api/run`, because guesses are otherwise unlimited within the 25 seconds. `macrillion.ca`, `macrillion.com` and `macrillion.app` had no registry record on 2026-12-23, so they looked available then.
5. **Leaderboards**, if wanted. This needs a database. See "Trust" below first.
6. Later: archive, prompt submissions, friend groups, themed packs, a party mode.

## Commands

Needs Node 20.9 or newer.

```sh
npm install
npm run dev        # http://localhost:3000
npm run check      # types, tests and content report: run before every commit
npm run build
npm run content                                   # table of prompts, tier counts, review status
npm run content -- try waterfalls "websters"      # how one guess would score
```

## Where things are

| Path | What it holds |
|---|---|
| `content/prompts/*.json` | Prompts and answers, one file per topic |
| `content/schedule.json` | Launch date, and the 7 prompt ids for each dive |
| `src/lib/run.ts` | The game's rules: start, guess, advance, view, and token signing |
| `src/lib/match.ts` | Decides whether a guess counts |
| `src/lib/content.ts` | Loads and validates content. Server only |
| `src/lib/tiers.ts` | Tier names, points, round count, timer |
| `src/lib/daily.ts` | Hamilton time zone, dive numbers |
| `src/lib/zones.ts` | Depths and names of the places in the dive |
| `src/lib/motion.ts` | The dive: one moving depth that everything on screen follows |
| `src/lib/sound.ts` | Sound effects, made with Web Audio. No audio files |
| `src/lib/storage.ts` | Browser storage: current run, history, streak |
| `src/app/api/run/route.ts` | The only API endpoint |
| `src/components/Game.tsx` | Home, round and results screens |
| `src/components/World.tsx`, `Eagle.tsx`, `Squirrel.tsx` | All the artwork, as SVG |
| `src/components/Mascot.tsx` | Picks which character is in the game |
| `src/components/Particles.tsx` | Leaves, pages, steam, bubbles, streaks and sparks |

## How a dive works

The browser posts to `/api/run` with `start`, `guess`, `next` or `view`. Each reply has a signed `token` holding the whole run, and a `view` with only what the player may see. The server stores nothing.

- The server's clock decides whether a guess is in time, with 1.5 s of grace for slow networks. Whatever is typed at zero is submitted automatically, but a "did you mean" still needs the player's yes, so it scores nothing then.
- Prompts are sent one at a time, so nobody can look ahead without starting the clock.
- Answers are revealed only once all seven rounds are closed.
- Each rejected guess is logged as `{"event":"miss","prompt":...,"text":...}` with no player id. A "did you mean" is logged as `"close"`. Once live, read these to find missing answers.

### Trust

`entryFor` in `src/lib/storage.ts` allows one dive a day per browser, even with a second tab or a save that a deploy made unreadable. Test dives are saved apart from real ones, so they don't count towards a streak or best, or use up launch day.

The token stops people editing their time or score. It doesn't stop someone from starting again in a private window with the answers they just saw. A leaderboard would need server-side accounts or one stored run per player.

### Rules to keep

- Never import `src/lib/content.ts` or use a non-type import from `src/lib/run.ts` in a client component. It would ship every answer to the browser. After a build, `grep -r "Sugar Shack" .next/static` should find nothing.
- Never put an unanswered prompt's answers in the token. It is signed, not encrypted.

## Writing prompts

```json
{
  "id": "waterfalls",
  "text": "Name a Hamilton waterfall",
  "note": "There are over 100.",
  "set": "open",
  "optionalWords": ["falls", "cascade"],
  "sources": ["https://..."],
  "reviewed": false,
  "answers": {
    "frosh": ["Albion Falls"],
    "keen": ["Tew's Falls"],
    "upper": ["Tiffany Falls"],
    "super": ["Great Falls | Smokey Hollow"],
    "tunnel": ["Snake Falls"],
    "gem": ["Sugar Shack Falls"]
  }
}
```

- An answer is `"Name | alias | alias"`. The name is what players see.
- `optionalWords` are endings a player can leave off. "tiffany" matches "Tiffany Falls".
- `set` is `closed` when the list should be complete and `open` when fair answers may be missing.
- `note` is a short clarification under the prompt. Use it to settle what counts.

| Tier | Key | Points | Put here |
|---|---|---|---|
| Frosh | `frosh` | 10 | What most people say first |
| Too Keen | `keen` | 15 | The answer people pick to sound obscure. Usually just one |
| Upper Year | `upper` | 30 | Known after a year or two at Mac |
| Super Senior | `super` | 60 | Takes real familiarity |
| Tunnel Rat | `tunnel` | 85 | Very few people would get it |
| One in a Macrillion | `gem` | 100 | One or two. Rare, but satisfying and gettable. Pick for fun, not maximum obscurity |

General prompts need a student angle: would people argue about it at lunch? Skip world capitals and movie trivia, and keep opinion questions rare, because fair answers get rejected.

A good prompt has 15 or more answers, something easy for a first-year, and a gem worth telling a friend about. Check facts against a source and list it. If you can't verify an entry, leave it out. Never mark your own AI-written list as reviewed.

To schedule prompts, add a row of 7 ids to `dives`. Tests require 2 McMaster (`campus`, `academics` or `lore`), 2 Hamilton and 3 `general` prompts in each dive, starting and ending on McMaster, with no prompt used twice. The usual order is McMaster (easy), general, Hamilton, general, Hamilton, general, McMaster (hard). Keep general prompts in one dive on different subjects. `npm run content` marks spare prompts `(unscheduled)`, and a test fails once there are enough spares for another dive. Once live, only add rows to the end: the schedule is indexed by day number.

Until launch day, players get test dives: the last three rows (`TEST_DIVES`), in rotation, labelled "test dive". Keep the plainest prompts there so the good ones are still fresh at launch.

### How matching works

A guess is a hit, a close call or a miss. `src/lib/match.ts` tries, in order:

1. **Hit:** exact spelling, then ignoring spaces, without optional endings, and in any word order.
2. **Hit, small slip:** sounds the same ("guyat"), or a few typos: none under 5 letters, 1 up to 8, 2 up to 15, 3 beyond.
3. **Close call:** more typos, or a swapped letter in a short name (Wilson and Wilton). The player is asked "Did you mean ...?" and can press Enter to accept.

A suggestion shows the player an answer, so a guess must already have about 70% of the letters and the same first letter or sound. Keep that limit. The suggestion never says what the answer is worth.

Codes and numbers are never corrected, so "52" can't become "51" and MATH 1B03 can't become MATH 1A03. A guess equally close to two answers is a miss.

If a match feels wrong, add an alias. If a real but wrong answer is being turned into a right one, list it in the prompt's optional `decoys`. Thulium is stable, so it's a decoy for the radioactive elements.

### Motion and sound

`dive.to(depth)` in `src/lib/motion.ts` moves one number. The scenery, diver, particles, depth readout and sounds all follow it. To add an effect, listen with `dive.on(...)` for `start`, `mark` (every 100 m), `zone` and `land`. Don't add a second timer.

The world is drawn at 5 px per metre (`PX` in `World.tsx`), about 35,000 px in all. It is a stack of tiles, and only those near the diver are displayed. New scenery goes inside a tile.

With `prefers-reduced-motion`, dives jump straight to the new depth and particles are off. Sound can be muted with the corner button, which is remembered.

## Style

- Colours are maroon `#7A003C` and gold `#FDBF57`. Text is set in Barlow, headings and signs in Barlow Condensed.
- The eagle is original, but McMaster's own mascot is also an eagle. Get McMaster Athletics' OK before the public launch, or switch back to the squirrel in `Mascot.tsx`.
- Everything is original art. Don't use McMaster's crest, logo or mascot, or Krillion's assets. Keep the "not affiliated" line on the home page.
- The input stays in the top half of the screen so phone keyboards don't cover it.
- Copy is short and plain. Jokes go in tier names and scenery, not in instructions.

## Prompt ideas

Not yet written or checked:

- Campus: MSU presidents, faculty societies, Welcome Week events, things sold at Union Market, campus artworks, honorary degree recipients
- Academics: notorious courses, co-op employers, things on a Mac transcript
- Hamilton: Locke Street shops, breweries, HSR stops near campus, Ottawa Street shops, hospitals, golf courses
- Lore: bands that played campus, Marauders championships, Silhouette headlines
- General: laptop brands, U Sports football teams, pasta shapes, cereals, prime ministers, Linux distributions, algorithms and data structures, art movements

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
