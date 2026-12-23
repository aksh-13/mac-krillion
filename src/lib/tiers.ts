/** Rarity tiers, shallowest first. Points match the original Krillion; 1 point = 10 metres. */
export const TIERS = [
  { id: "frosh", name: "Frosh", points: 10, emoji: "🟨", blurb: "Everyone says this one." },
  { id: "keen", name: "Too Keen", points: 15, emoji: "🟧", blurb: "The obvious pick for sounding obscure." },
  { id: "upper", name: "Upper Year", points: 30, emoji: "🟥", blurb: "You've been around." },
  { id: "super", name: "Super Senior", points: 60, emoji: "🟪", blurb: "You should have graduated by now." },
  { id: "tunnel", name: "Tunnel Rat", points: 85, emoji: "🟫", blurb: "How do you even know that?" },
  { id: "gem", name: "One in a Macrillion", points: 100, emoji: "🟦", blurb: "The best answer on our list." },
] as const;

export type Tier = (typeof TIERS)[number];
export type TierId = Tier["id"];

export const ROUNDS = 7;
export const ROUND_MS = 25_000;
export const METRES_PER_POINT = 10;
export const MAX_POINTS = ROUNDS * 100;

export const tierById = (id: TierId): Tier => TIERS.find((t) => t.id === id)!;
