import { diveName } from "./daily";
import type { SummaryView } from "./run";
import { METRES_PER_POINT, tierById } from "./tiers";
import { formatDepth, zoneAt } from "./zones";

export function shareText(s: SummaryView, url: string): string {
  const depth = s.points * METRES_PER_POINT;
  const squares = s.rounds.map((r) => (r.pick ? tierById(r.pick.tier).emoji : "⬛")).join("");
  return `Macrillion ${diveName(s.n)}\n${formatDepth(depth)} · ${zoneAt(depth)}\n${squares}\n${url}`;
}
