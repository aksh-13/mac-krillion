import assert from "node:assert/strict";
import { test } from "node:test";
import { shareText } from "../src/lib/share";
import { streak } from "../src/lib/storage";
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
