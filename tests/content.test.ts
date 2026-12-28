import assert from "node:assert/strict";
import { test } from "node:test";
import { findCollisions, getPrompt, prompts, schedule } from "../src/lib/content";
import { diveIds, diveNumber, hamiltonDate, testIds } from "../src/lib/daily";
import { findMatch, matchAnswer } from "../src/lib/match";

test("prompt ids are unique", () => assert.equal(new Set(prompts.map((p) => p.id)).size, prompts.length));
test("no two answers in a prompt share a spelling", () => assert.deepEqual(prompts.flatMap(findCollisions), []));
test("every spelling scores as its own answer", () => {
  for (const p of prompts) for (const a of p.answers) for (const s of [a.name, ...a.aliases]) assert.equal(matchAnswer(s, p.answers, p.optionalWords, p.decoys)?.name, a.name, `${p.id}: ${s}`);
});
test("a decoy is never a right answer", () => {
  for (const p of prompts) for (const d of p.decoys ?? []) assert.equal(findMatch(d, p.answers, p).kind, "miss", `${p.id}: ${d}`);
});
const group = (id: string) => { const { topic } = getPrompt(id); return topic === "hamilton" || topic === "general" ? topic : "mac"; };
test("every dive has 2 McMaster, 2 Hamilton and 3 general prompts, and starts and ends on McMaster", () => {
  for (const [i, ids] of schedule.dives.entries()) {
    assert.equal(new Set(ids).size, ids.length, `dive ${i + 1} repeats a prompt`);
    const groups = ids.map(group);
    assert.deepEqual([...groups].sort(), ["general", "general", "general", "hamilton", "hamilton", "mac", "mac"], `dive ${i + 1} has the wrong mix`);
    assert.deepEqual([groups[0], groups[6]], ["mac", "mac"], `dive ${i + 1} should start and end on McMaster`);
  }
});
test("no prompt is scheduled twice, and the spares can't make another dive", () => {
  const used = new Set(schedule.dives.flat());
  assert.equal(used.size, schedule.dives.flat().length);
  const spare = prompts.filter((p) => !used.has(p.id)).map((p) => group(p.id));
  const count = (g: string) => spare.filter((s) => s === g).length;
  assert.ok(count("mac") < 2 || count("hamilton") < 2 || count("general") < 3, "there are enough spare prompts to schedule another dive");
});
test("the day rolls over at midnight in Hamilton, in winter and summer", () => {
  assert.equal(hamiltonDate(Date.parse("2027-01-05T04:59:59Z")), "2027-01-04");
  assert.equal(hamiltonDate(Date.parse("2027-01-05T05:00:00Z")), "2027-01-05");
  assert.equal(hamiltonDate(Date.parse("2027-07-05T04:00:00Z")), "2027-07-05");
});
test("dive numbers count from the epoch and the schedule wraps", () => {
  assert.equal(diveNumber("2027-01-04", "2027-01-04"), 1);
  assert.equal(diveNumber("2027-01-14", "2027-01-04"), 11);
  assert.deepEqual(diveIds(3, [["a"], ["b"]]), ["a"]);
});
test("before launch, only the last three dives are used", () => {
  assert.equal(diveNumber("2027-01-03", "2027-01-04"), 0);
  assert.equal(diveNumber("2027-01-04", null), 0);
  const dives = [["a"], ["b"], ["c"], ["d"], ["e"]];
  assert.deepEqual(["2027-01-01", "2027-01-02", "2027-01-03", "2027-01-04"].map((d) => testIds(d, dives)[0]).sort().filter((x, i, all) => x !== all[i - 1]), ["c", "d", "e"]);
});
test("look-alikes of real answers don't score, and last names do", () => {
  const find = (id: string, text: string) => findMatch(text, getPrompt(id).answers, getPrompt(id));
  for (const [id, text] of [["shakespeare", "Edward II"], ["shakespeare", "Henry III"], ["amino-acids", "Histamine"], ["social-apps", "RemNote"], ["philosophers", "Hawking"], ["cell-parts", "Stoma"], ["chocolate-bars", "Milk Chocolate"], ["hormones", "Rennin"]] as const) assert.equal(find(id, text).kind, "miss", text);
  for (const [id, text, name] of [["ticats", "Evans", "Dane Evans"], ["ticats", "White", "Tim White"], ["famous-faculty", "Kim", "Joe Kim"], ["excel-functions", "ISERROR", "ISERROR"], ["muscles", "abductor", "Abductors"], ["philosophers", "More", "Thomas More"], ["streaming-services", "prime", "Prime Video"], ["canadian-banks", "Hamilton Bank", "Bank of Hamilton"]] as const) {
    const m = find(id, text);
    assert.equal(m.kind === "hit" && m.answer.name, name, text);
  }
});
