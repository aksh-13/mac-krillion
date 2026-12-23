import type { DiveEvent } from "./motion";
import type { TierId } from "./tiers";

/** Every sound is made here with Web Audio. There are no audio files, and nothing is copied from Krillion. */
const KEY = "macrillion:muted";
let ctx: AudioContext | null = null;
let out: GainNode | null = null;
let noise: AudioBuffer | null = null;
let muted = false;
let lastMark = 0;

export function loadMuted(): boolean {
  try {
    muted = localStorage.getItem(KEY) === "1";
  } catch {
    // Storage blocked: sound stays on for this visit.
  }
  return muted;
}
export function setMuted(next: boolean) {
  muted = next;
  if (ctx && out) out.gain.setTargetAtTime(next ? 0 : 0.5, ctx.currentTime, 0.02);
  try {
    localStorage.setItem(KEY, next ? "1" : "0");
  } catch {
    // Same as above.
  }
}

/** Browsers only allow sound after a tap or key press, so call this from one. */
export function unlockSound() {
  if (!ctx) {
    if (typeof AudioContext === "undefined") return;
    ctx = new AudioContext();
    out = ctx.createGain();
    out.gain.value = muted ? 0 : 0.5;
    const limit = ctx.createDynamicsCompressor();
    out.connect(limit).connect(ctx.destination);
    noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  }
  if (ctx.state === "suspended") void ctx.resume();
}

type Note = { hz: number; to?: number; at?: number; s: number; vol: number; type?: OscillatorType };
function play({ hz, to, at = 0, s, vol, type = "sine" }: Note) {
  if (!ctx || !out || muted) return;
  const t = ctx.currentTime + at;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(hz, t);
  if (to) osc.frequency.exponentialRampToValueAtTime(to, t + s);
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(vol, t + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + s);
  osc.connect(gain).connect(out);
  osc.start(t);
  osc.stop(t + s + 0.05);
}

/** Air, then water, rushing past. It gets duller the deeper you are. */
function whoosh(from: number, to: number, s: number) {
  if (!ctx || !out || !noise || muted) return;
  const t = ctx.currentTime;
  const src = ctx.createBufferSource();
  const filter = ctx.createBiquadFilter();
  const gain = ctx.createGain();
  src.buffer = noise;
  src.loop = true;
  filter.type = "bandpass";
  filter.Q.value = 0.8;
  const bright = (d: number) => 1500 - (d / 7000) * 1150;
  filter.frequency.setValueAtTime(bright(from) * 0.5, t);
  filter.frequency.exponentialRampToValueAtTime(bright(from) * 1.5, t + s * 0.5);
  filter.frequency.exponentialRampToValueAtTime(bright(to) * 0.4, t + s);
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(0.2, t + s * 0.5);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + s);
  src.connect(filter).connect(gain).connect(out);
  src.start(t);
  src.stop(t + s + 0.05);
}

const SCALE = [0, 3, 5, 7, 10]; // minor pentatonic: any two notes sound fine together
/** 0 m is a high A. Every 100 m is one step down the scale, so 7,000 m is a long way under it. */
function noteAt(depth: number): number {
  const step = Math.round((depth / 7000) * 22);
  const octave = Math.floor(step / 5);
  return 1046 * 2 ** (-(octave * 12 + SCALE[step % 5]!) / 12);
}

export function diveSound(e: DiveEvent) {
  if (!ctx) return;
  if (e.type === "start") return whoosh(e.from, e.to, e.ms / 1000);
  if (e.type === "mark") {
    // Fast falls pass several marks per frame's worth of time. Spacing them keeps it a ripple, not a buzz.
    if (ctx.currentTime - lastMark < 0.07) return;
    lastMark = ctx.currentTime;
    return play({ hz: noteAt(e.depth), to: noteAt(e.depth) * 0.94, s: 0.22, vol: 0.12, type: "triangle" });
  }
  if (e.type === "zone") {
    const root = 220 / 2 ** (e.index / 3);
    return [1, 1.5, 2.01].forEach((r, i) => play({ hz: root * r, s: 1.6 - i * 0.3, vol: 0.2 / (i + 1), at: i * 0.05 }));
  }
  // Bigger falls land harder.
  play({ hz: 130, to: 40, s: 0.32 + e.force * 0.5, vol: 0.28 + e.force * 0.3 });
}

const CHORDS: Record<TierId, number[]> = { frosh: [523], keen: [523, 587], upper: [523, 659], super: [523, 659, 784], tunnel: [523, 659, 784, 988], gem: [523, 659, 784, 1047, 1319, 1568] };
export const sound = {
  hit: (tier: TierId) => CHORDS[tier].forEach((hz, i) => play({ hz, at: i * 0.075, s: 0.5, vol: 0.16, type: "triangle" })),
  miss: () => play({ hz: 180, to: 110, s: 0.2, vol: 0.16, type: "square" }),
  close: () => [440, 554].forEach((hz, i) => play({ hz, at: i * 0.1, s: 0.22, vol: 0.14, type: "triangle" })),
  tick: () => play({ hz: 880, s: 0.06, vol: 0.09, type: "square" }),
  timeUp: () => [330, 247].forEach((hz, i) => play({ hz, at: i * 0.16, s: 0.35, vol: 0.15, type: "triangle" })),
  next: () => play({ hz: 392, to: 587, s: 0.14, vol: 0.08 }),
};
