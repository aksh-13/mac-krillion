import { ZONES } from "./zones";

/**
 * The one moving number behind the dive. The scenery, particles, diver, depth readout and sounds all
 * follow it, so they stay in step. Client only.
 */
export type DiveEvent =
  | { type: "start"; from: number; to: number; ms: number }
  | { type: "mark"; depth: number }
  | { type: "zone"; name: string; index: number }
  | { type: "land"; depth: number; force: number };

const MARK_EVERY = 100; // metres between the notes you hear on the way down
const WIND_UP = 0.08; // share of the dive spent crouching before the plunge

/** About 2 s for a Frosh answer and 5 s for a gem. The next prompt only starts when asked for, so a long fall costs no time. */
export const diveMs = (metres: number) => Math.min(5200, 700 + Math.sqrt(Math.abs(metres)) * 130);
/** Drops away quickly, then takes its time slowing down. */
const smooth = (t: number) => { const u = t ** 0.76; return u < 0.5 ? 4 * u ** 3 : 1 - (-2 * u + 2) ** 3 / 2; };
/** 0 to 1, with a small hop upwards first. `hop` is a fraction of the whole distance. */
export const divePath = (t: number, hop: number) => (t < WIND_UP ? -hop * Math.sin((Math.PI * t) / WIND_UP) : smooth((t - WIND_UP) / (1 - WIND_UP)));

let depth = 0;
let target = 0;
let speed = 0; // 0 to 1
let frame = 0;
const watchers = new Set<() => void>();
const listeners = new Set<(e: DiveEvent) => void>();
const tell = (e: DiveEvent) => listeners.forEach((f) => f(e));
const set = (d: number, v: number) => {
  depth = d;
  speed = v;
  watchers.forEach((f) => f());
};

export const reducedMotion = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

export const dive = {
  depth: () => depth,
  speed: () => speed,
  /** Whole tens of metres, so readouts only re-render when the number they show changes. */
  shown: () => Math.max(0, Math.round(depth / 10) * 10),
  watch(f: () => void) {
    watchers.add(f);
    return () => void watchers.delete(f);
  },
  on(f: (e: DiveEvent) => void) {
    listeners.add(f);
    return () => void listeners.delete(f);
  },
  /** Goes to a depth without falling there, for picking a dive back up after a refresh. */
  jump(next: number) {
    cancelAnimationFrame(frame);
    target = next;
    set(next, 0);
  },
  to(next: number) {
    if (next === target) return;
    cancelAnimationFrame(frame);
    target = next;
    const from = depth;
    const distance = next - from;
    // A hidden tab gets no animation frames, so it would never arrive.
    if (distance <= 0 || reducedMotion() || document.hidden) {
      set(next, 0);
      if (distance > 0) tell({ type: "land", depth: next, force: 0 });
      return;
    }
    const ms = diveMs(distance);
    const hop = Math.min(16, distance * 0.06) / distance;
    const force = 0.55 + 0.45 * Math.min(1, distance / 1000);
    const t0 = performance.now();
    tell({ type: "start", from, to: next, ms });
    const step = (now: number) => {
      const t = document.hidden ? 1 : Math.min(1, Math.max(0, (now - t0) / ms));
      const before = depth;
      const slope = t < WIND_UP ? 0 : (smooth(Math.min(1, (t - WIND_UP) / (1 - WIND_UP) + 0.01)) - smooth(Math.max(0, (t - WIND_UP) / (1 - WIND_UP) - 0.01))) / 0.06;
      set(t === 1 ? next : from + distance * divePath(t, hop), t === 1 ? 0 : Math.min(1, slope) * force);
      if (Math.floor(depth / MARK_EVERY) > Math.floor(Math.max(from, before) / MARK_EVERY)) tell({ type: "mark", depth });
      ZONES.forEach((z, index) => index > 0 && before < z.from && depth >= z.from && tell({ type: "zone", name: z.name, index }));
      if (t < 1) frame = requestAnimationFrame(step);
      else tell({ type: "land", depth: next, force: Math.min(1, distance / 1000) });
    };
    frame = requestAnimationFrame(step);
  },
};
