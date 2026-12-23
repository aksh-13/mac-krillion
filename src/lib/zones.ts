export const MAX_DEPTH = 7000;

/** Places the dive passes through. `from` is in metres. */
export const ZONES = [
  { from: 0, name: "Campus lawn" },
  { from: 1000, name: "Library basement" },
  { from: 2500, name: "The tunnels" },
  { from: 4500, name: "Reactor pool" },
  { from: MAX_DEPTH, name: "The core" },
] as const;

export const zoneAt = (depth: number): string => ZONES.findLast((z) => depth >= z.from)!.name;
export const formatDepth = (depth: number): string => `${depth.toLocaleString("en-CA")} m`;
