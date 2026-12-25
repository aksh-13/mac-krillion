import assert from "node:assert/strict";
import { test } from "node:test";
import { shareText } from "../src/lib/share";
import { entryFor, streak } from "../src/lib/storage";
import { zoneAt } from "../src/lib/zones";

test("share text shows depth, zone and one square per round, never the answers", () => {
  const round = (tier: "frosh" | "gem" | null) => ({ text: "Q", pick: tier && { name: "SECRET", tier, points: tier === "gem" ? 100 : 10 }, reveal: [] });
  const text = shareText({ done: true, n: 12, date: "2027-01-04", points: 110, rounds: [round("gem"), round(null), round("frosh")] }, "https://x.ca");
  assert.equal(text, "Macrillion #12\n1,100 m · Library basement\n🟦⬛🟨\nhttps://x.ca");
});
test("zones start at their boundary", () => {
  assert.equal(zoneAt(0), "Campus lawn");
  assert.equal(zoneAt(4499), "The tunnels");
  assert.equal(zoneAt(7000), "The core");
});
test("streak counts back from today, or from yesterday if today is unplayed", () => {
  const h = { "2027-02-27": 1, "2027-02-28": 0, "2027-03-01": 5 };
  assert.equal(streak(h, "2027-03-01"), 3);
  assert.equal(streak(h, "2027-03-02"), 3);
  assert.equal(streak(h, "2027-03-03"), 0);
});
test("one dive a day, whatever happened to the save", () => {
  const today = "2027-01-04", yesterday = "2027-01-03", save = (date: string, done: boolean) => ({ token: "t", date, done });
  const kind = (...a: Parameters<typeof entryFor>) => entryFor(...a).kind;
  assert.equal(kind(null, {}, today), "start");
  assert.equal(kind(save(today, true), { [today]: 50 }, today), "resume");
  assert.equal(kind(save(today, false), {}, today), "resume");
  assert.equal(kind(save(yesterday, false), {}, today), "resume");
  assert.equal(kind(save(yesterday, true), { [yesterday]: 50 }, today), "start");
  assert.deepEqual(entryFor(null, { [today]: 0 }, today), { kind: "played", points: 0 });
  assert.equal(kind(save(today, false), { [today]: 50 }, today), "played");
});
test("a test dive never counts once the game has launched", () => {
  const day = "2027-01-04", save = { token: "t", date: day, done: true, test: true };
  assert.equal(entryFor(save, {}, day, true).kind, "resume");
  assert.equal(entryFor(save, {}, day, false).kind, "start");
  assert.equal(entryFor({ ...save, done: false }, {}, day, false).kind, "start");
});
