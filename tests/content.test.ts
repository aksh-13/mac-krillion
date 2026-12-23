import assert from "node:assert/strict";
import { test } from "node:test";
import { findCollisions, getPrompt, prompts, schedule } from "../src/lib/content";
import { diveIds, diveNumber, hamiltonDate } from "../src/lib/daily";
import { matchAnswer } from "../src/lib/match";

test("prompt ids are unique", () => assert.equal(new Set(prompts.map((p) => p.id)).size, prompts.length));
test("no two answers in a prompt share a spelling", () => assert.deepEqual(prompts.flatMap(findCollisions), []));
test("every spelling scores as its own answer", () => {
  for (const p of prompts) for (const a of p.answers) for (const s of [a.name, ...a.aliases]) assert.equal(matchAnswer(s, p.answers, p.optionalWords)?.name, a.name, `${p.id}: ${s}`);
});
test("every dive uses known prompts, no repeats, and covers all four topics", () => {
  for (const [i, ids] of schedule.dives.entries()) {
    assert.equal(new Set(ids).size, ids.length, `dive ${i + 1} repeats a prompt`);
    assert.equal(new Set(ids.map((id) => getPrompt(id).topic)).size, 4, `dive ${i + 1} misses a topic`);
  }
});
test("the day rolls over at midnight in Hamilton, in winter and summer", () => {
  assert.equal(hamiltonDate(Date.parse("2027-01-05T04:59:59Z")), "2027-01-04");
  assert.equal(hamiltonDate(Date.parse("2027-01-05T05:00:00Z")), "2027-01-05");
  assert.equal(hamiltonDate(Date.parse("2027-07-05T04:00:00Z")), "2027-07-05");
});
test("dive numbers count from the epoch and the schedule wraps", () => {
  assert.equal(diveNumber("2027-01-04", "2027-01-04"), 1);
  assert.equal(diveNumber("2027-01-14", "2027-01-04"), 11);
  assert.equal(diveNumber("2026-01-01", "2027-01-04"), 1);
  assert.deepEqual(diveIds(3, [["a"], ["b"]]), ["a"]);
});
