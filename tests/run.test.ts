import assert from "node:assert/strict";
import { test } from "node:test";
import { GRACE_MS, advance, guess, openToken, sealToken, startRun, viewRun, type Run } from "../src/lib/run";
import { ROUNDS, ROUND_MS } from "../src/lib/tiers";
import { getPrompt } from "../src/lib/content";

const T0 = Date.UTC(2027, 0, 4, 17);
const best = (r: Run) => getPrompt(r.ids[r.picks.length]!).answers.find((a) => a.tier === "gem")!.name;

test("a perfect dive reaches 700 points and reveals answers only at the end", () => {
  let run = startRun(T0), now = T0;
  for (let i = 0; i < ROUNDS; i++) {
    const v = viewRun(run, now);
    assert.equal(v.done, false);
    assert.equal(JSON.stringify(v).includes(best(run)), false, "round view must not leak the gem");
    const g = guess(run, best(run), (now += 3000));
    assert.equal(g.status, "hit");
    if (g.status !== "hit") return;
    run = advance(g.run, (now += 1000));
  }
  const end = viewRun(run, now);
  assert.equal(end.done, true);
  if (!end.done) return;
  assert.equal(end.points, 700);
  assert.equal(end.rounds.length, ROUNDS);
  assert.ok(end.rounds[0]!.reveal.some((r) => r.tier === "gem" && r.examples.length > 0));
});
test("wrong guesses keep the round open and cost nothing", () => {
  const run = startRun(T0);
  assert.equal(guess(run, "zzzzzzzz", T0 + 1000).status, "miss");
  assert.equal(guess(run, best(run), T0 + 2000).status, "hit");
});
test("guesses after the deadline plus grace are refused", () => {
  const run = startRun(T0);
  assert.equal(guess(run, best(run), T0 + ROUND_MS + GRACE_MS).status, "hit");
  assert.equal(guess(run, best(run), T0 + ROUND_MS + GRACE_MS + 1).status, "late");
});
test("a round can only be answered once", () => {
  const run = startRun(T0);
  const g = guess(run, best(run), T0 + 1);
  assert.ok(g.status === "hit" && guess(g.run, best(run), T0 + 2).status === "late");
});
test("advancing without an answer scores zero", () => {
  let run = startRun(T0);
  for (let i = 0; i < ROUNDS; i++) run = advance(run, T0 + i);
  const v = viewRun(run, T0 + 99);
  assert.ok(v.done && v.points === 0 && v.rounds.every((r) => r.pick === null));
  assert.deepEqual(advance(run, T0 + 100), run);
});
test("a run whose prompt no longer exists can't be opened", () => {
  assert.equal(openToken(sealToken({ ...startRun(T0), ids: ["deleted-prompt"] })), null);
});
test("tokens round-trip and reject tampering", () => {
  const run = startRun(T0), token = sealToken(run);
  assert.deepEqual(openToken(token), run);
  const [body, sig] = token.split(".") as [string, string];
  const forged = Buffer.from(JSON.stringify({ ...run, startedAt: T0 + 1e9 })).toString("base64url");
  assert.equal(openToken(`${forged}.${sig}`), null);
  for (const bad of ["", "a.b", body, `${body}.`, `${body}.${sig}x`]) assert.equal(openToken(bad), null);
});
