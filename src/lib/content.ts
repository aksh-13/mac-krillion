import { z } from "zod";
import campus from "../../content/prompts/campus.json";
import academics from "../../content/prompts/academics.json";
import hamilton from "../../content/prompts/hamilton.json";
import lore from "../../content/prompts/lore.json";
import general from "../../content/prompts/general.json";
import scheduleJson from "../../content/schedule.json";
import { normalize } from "./match";
import { ROUNDS, TIERS, type TierId } from "./tiers";

/** Server-only: this module holds every answer. Never import it from a client component. */

const entry = z.string().min(1);
const promptSchema = z.strictObject({
  id: z.string().regex(/^[a-z0-9-]+$/),
  text: z.string().min(5).max(90),
  note: z.string().max(110).optional(),
  /** closed: the list should be complete. open: fair answers may still be missing. */
  set: z.enum(["closed", "open"]),
  /** Trailing words a player may leave off, like "street" or "falls". */
  optionalWords: z.array(z.string()).optional(),
  /** Real things that are wrong answers but look like right ones, so typo matching must leave them alone. */
  decoys: z.array(z.string()).optional(),
  sources: z.array(z.string().min(3)).min(1),
  reviewed: z.boolean(),
  answers: z.strictObject({
    frosh: z.array(entry).min(1),
    keen: z.array(entry).min(1),
    upper: z.array(entry).min(1),
    super: z.array(entry).min(1),
    tunnel: z.array(entry).min(1),
    gem: z.array(entry).min(1).max(2),
  }),
});
const scheduleSchema = z.strictObject({
  /** Launch day. Until then (or while null) the site runs test dives. */
  epoch: z.iso.date().nullable(),
  dives: z.array(z.array(z.string()).length(ROUNDS)).min(1),
});

export type RawPrompt = z.infer<typeof promptSchema>;
export type Topic = "campus" | "academics" | "hamilton" | "lore" | "general";
export type Answer = { name: string; aliases: string[]; tier: TierId };
export type Prompt = Omit<RawPrompt, "answers"> & { topic: Topic; answers: Answer[] };

/** "Name | alias | alias" */
export function parseEntry(raw: string, tier: TierId): Answer {
  const [name = "", ...aliases] = raw.split("|").map((s) => s.trim());
  return { name, aliases: aliases.filter(Boolean), tier };
}

export function parsePrompt(raw: unknown, topic: Topic): Prompt {
  const p = promptSchema.parse(raw);
  return { ...p, topic, answers: TIERS.flatMap((t) => p.answers[t.id].map((a) => parseEntry(a, t.id))) };
}

/** Two answers must never share a spelling, or scoring would depend on file order. */
export function findCollisions(prompt: Prompt): string[] {
  const seen = new Map<string, string>();
  const out: string[] = [];
  for (const a of prompt.answers) {
    for (const key of new Set([a.name, ...a.aliases].map(normalize))) {
      if (!key) out.push(`${prompt.id}: "${a.name}" has a spelling that normalizes to nothing`);
      const other = seen.get(key);
      if (other !== undefined) out.push(`${prompt.id}: "${key}" belongs to both "${other}" and "${a.name}"`);
      seen.set(key, a.name);
    }
  }
  return out;
}

const files: [Topic, unknown[]][] = [
  ["campus", campus],
  ["academics", academics],
  ["hamilton", hamilton],
  ["lore", lore],
  ["general", general],
];

export const prompts: Prompt[] = files.flatMap(([topic, list]) => list.map((p) => parsePrompt(p, topic)));
export const schedule = scheduleSchema.parse(scheduleJson);

const byId = new Map(prompts.map((p) => [p.id, p]));
export const hasPrompt = (id: string): boolean => byId.has(id);
export function getPrompt(id: string): Prompt {
  const p = byId.get(id);
  if (!p) throw new Error(`Unknown prompt "${id}"`);
  return p;
}
