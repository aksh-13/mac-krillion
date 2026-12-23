import assert from "node:assert/strict";
import { test } from "node:test";
import { findCollisions, getPrompt, prompts, schedule } from "../src/lib/content";
import { diveIds, diveNumber, hamiltonDate } from "../src/lib/daily";
import { findMatch, matchAnswer } from "../src/lib/match";

test("prompt ids are unique", () => assert.equal(new Set(prompts.map((p) => p.id)).size, prompts.length));
test("no two answers in a prompt share a spelling", () => assert.deepEqual(prompts.flatMap(findCollisions), []));
test("every spelling scores as its own answer", () => {
  for (const p of prompts) for (const a of p.answers) for (const s of [a.name, ...a.aliases]) assert.equal(matchAnswer(s, p.answers, p.optionalWords, p.decoys)?.name, a.name, `${p.id}: ${s}`);
});
test("a decoy is never a right answer", () => {
  for (const p of prompts) for (const d of p.decoys ?? []) assert.equal(findMatch(d, p.answers, p).kind, "miss", `${p.id}: ${d}`);
});
test("every dive has 3 McMaster, 2 Hamilton and 2 general prompts, and starts and ends on McMaster", () => {
  const group = (id: string) => { const { topic } = getPrompt(id); return topic === "hamilton" || topic === "general" ? topic : "mac"; };
  for (const [i, ids] of schedule.dives.entries()) {
    assert.equal(new Set(ids).size, ids.length, `dive ${i + 1} repeats a prompt`);
    const groups = ids.map(group);
    assert.deepEqual([...groups].sort(), ["general", "general", "hamilton", "hamilton", "mac", "mac", "mac"], `dive ${i + 1} has the wrong mix`);
    assert.deepEqual([groups[0], groups[6]], ["mac", "mac"], `dive ${i + 1} should start and end on McMaster`);
  }
});
test("no prompt is scheduled twice, and none is left out", () => {
  assert.deepEqual(schedule.dives.flat().sort(), prompts.map((p) => p.id).sort());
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
