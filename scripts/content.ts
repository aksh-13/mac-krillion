/**
 * npm run content                          content report
 * npm run content -- try waterfalls "tews" how one guess would score
 */
import { prompts, schedule, getPrompt } from "../src/lib/content";
import { matchAnswer } from "../src/lib/match";
import { TIERS } from "../src/lib/tiers";

const [cmd, id, ...words] = process.argv.slice(2);
if (cmd === "try" && id) {
  const p = getPrompt(id);
  const hit = matchAnswer(words.join(" "), p.answers, p.optionalWords);
  console.log(hit ? `${hit.name} (${TIERS.find((t) => t.id === hit.tier)!.name})` : "No match");
} else {
  const used = new Set(schedule.dives.flat());
  console.log("prompt".padEnd(26) + "topic".padEnd(11) + "set".padEnd(8) + TIERS.map((t) => t.id.padStart(7)).join("") + "  reviewed");
  for (const p of prompts) {
    const counts = TIERS.map((t) => String(p.answers.filter((a) => a.tier === t.id).length).padStart(7)).join("");
    console.log(p.id.padEnd(26) + p.topic.padEnd(11) + p.set.padEnd(8) + counts + (p.reviewed ? "  yes" : "  NO") + (used.has(p.id) ? "" : "  (unscheduled)"));
  }
  console.log(`\n${prompts.length} prompts, ${prompts.reduce((n, p) => n + p.answers.length, 0)} answers, ${prompts.filter((p) => !p.reviewed).length} awaiting human review.`);
  console.log(`${schedule.dives.length} dives from ${schedule.epoch}, then the schedule repeats.`);
}
