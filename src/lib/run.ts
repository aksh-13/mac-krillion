import { createHmac, timingSafeEqual } from "node:crypto";
import { getPrompt, hasPrompt, schedule } from "./content";
import { diveIds, diveNumber, hamiltonDate, testIds } from "./daily";
import { findMatch } from "./match";
import { ROUNDS, ROUND_MS, TIERS, tierById, type TierId } from "./tiers";

/**
 * A run is the whole state of one player's dive. The server keeps nothing: it signs the run and hands
 * it to the browser, which sends it back with every request. Signing stops edits to time or score.
 * The payload is readable by the player, so it must never contain an answer they haven't given.
 */

export const GRACE_MS = 1_500; // network allowance on top of the visible timer
const REVEAL_PER_TIER = 4;

export type Pick = { name: string; tier: TierId };
export type Run = { n: number; date: string; ids: string[]; picks: (Pick | null)[]; current: Pick | null; startedAt: number };

export type ScoredPick = Pick & { points: number };
export type RoundView = {
  done: false; n: number; date: string; round: number; text: string; note?: string;
  remainingMs: number; points: number; current: ScoredPick | null;
};
export type SummaryView = {
  done: true; n: number; date: string; points: number;
  rounds: { text: string; pick: ScoredPick | null; reveal: { tier: TierId; count: number; examples: string[] }[] }[];
};
export type RunView = RoundView | SummaryView;
export type Guess = { status: "hit"; run: Run } | { status: "close"; suggestion: string } | { status: "miss" } | { status: "late" };

const score = (p: Pick): ScoredPick => ({ ...p, points: tierById(p.tier).points });
const total = (picks: (Pick | null)[]) => picks.reduce((sum, p) => sum + (p ? tierById(p.tier).points : 0), 0);

export function startRun(now: number): Run {
  const date = hamiltonDate(now);
  const n = diveNumber(date, schedule.epoch);
  return { n, date, ids: n === 0 ? testIds(date, schedule.dives) : diveIds(n, schedule.dives), picks: [], current: null, startedAt: now };
}

export function guess(run: Run, text: string, now: number): Guess {
  if (run.picks.length >= ROUNDS || run.current || now > run.startedAt + ROUND_MS + GRACE_MS) return { status: "late" };
  const prompt = getPrompt(run.ids[run.picks.length]!);
  const match = findMatch(text, prompt.answers, prompt);
  if (match.kind === "miss") return { status: "miss" };
  const { name, tier } = match.answer;
  // Only the name goes back, never the tier: knowing it's worth 10 would tell the player to keep looking.
  return match.kind === "close" ? { status: "close", suggestion: name } : { status: "hit", run: { ...run, current: { name, tier } } };
}

/** Closes the current round, answered or not, and starts the next timer. */
export function advance(run: Run, now: number): Run {
  if (run.picks.length >= ROUNDS) return run;
  return { ...run, picks: [...run.picks, run.current], current: null, startedAt: now };
}

export function viewRun(run: Run, now: number): RunView {
  const { n, date } = run;
  if (run.picks.length < ROUNDS) {
    const prompt = getPrompt(run.ids[run.picks.length]!);
    return {
      done: false, n, date, round: run.picks.length, text: prompt.text, note: prompt.note,
      remainingMs: Math.max(0, run.startedAt + ROUND_MS - now),
      points: total([...run.picks, run.current]),
      current: run.current && score(run.current),
    };
  }
  return {
    done: true, n, date, points: total(run.picks),
    rounds: run.ids.map((id, i) => {
      const prompt = getPrompt(id);
      const pick = run.picks[i] ?? null;
      return {
        text: prompt.text,
        pick: pick && score(pick),
        reveal: [...TIERS].reverse().map((t) => {
          const names = prompt.answers.filter((a) => a.tier === t.id).map((a) => a.name);
          return { tier: t.id, count: names.length, examples: names.slice(0, REVEAL_PER_TIER) };
        }),
      };
    }),
  };
}

function secret(): string {
  if (process.env.RUN_SECRET) return process.env.RUN_SECRET;
  if (process.env.NODE_ENV === "production") throw new Error("RUN_SECRET is not set");
  return "dev-only-secret";
}
const sign = (body: string) => createHmac("sha256", secret()).update(body).digest();

export function sealToken(run: Run): string {
  const body = Buffer.from(JSON.stringify(run)).toString("base64url");
  return `${body}.${sign(body).toString("base64url")}`;
}

export function openToken(token: string): Run | null {
  const [body, sig, extra] = token.split(".");
  if (!body || !sig || extra !== undefined) return null;
  const given = Buffer.from(sig, "base64url");
  const expected = sign(body);
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) return null;
  const run = JSON.parse(Buffer.from(body, "base64url").toString()) as Run;
  // A deploy can remove a prompt while someone is mid-dive. Treat that run as unusable, not as a crash.
  return run.ids.every(hasPrompt) ? run : null;
}
