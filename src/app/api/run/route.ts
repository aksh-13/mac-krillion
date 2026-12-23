import { z } from "zod";
import { advance, guess, openToken, sealToken, startRun, viewRun, type Run, type RunView } from "@/lib/run";

export const dynamic = "force-dynamic";

const body = z.discriminatedUnion("action", [
  z.object({ action: z.literal("start") }),
  z.object({ action: z.literal("view"), token: z.string().max(8000) }),
  z.object({ action: z.literal("guess"), token: z.string().max(8000), text: z.string().max(80) }),
  z.object({ action: z.literal("next"), token: z.string().max(8000) }),
]);

export type RunRequest = z.infer<typeof body>;
export type RunResponse = { token: string; view: RunView; result?: "hit" | "close" | "miss" | "late"; suggestion?: string };

const reply = (run: Run, now: number, result?: RunResponse["result"], suggestion?: string) =>
  Response.json({ token: sealToken(run), view: viewRun(run, now), result, suggestion } satisfies RunResponse);

export async function POST(request: Request) {
  const parsed = body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Bad request" }, { status: 400 });
  const req = parsed.data;
  const now = Date.now();
  if (req.action === "start") return reply(startRun(now), now);

  const run = openToken(req.token);
  if (!run) return Response.json({ error: "Unknown run" }, { status: 400 });
  if (req.action === "view") return reply(run, now);
  if (req.action === "next") return reply(advance(run, now), now);

  const g = guess(run, req.text, now);
  // Rejected answers are the best source of missing content. No player id is logged.
  if (g.status === "miss" || g.status === "close") console.info(JSON.stringify({ event: g.status, prompt: run.ids[run.picks.length], text: req.text }));
  return reply(g.status === "hit" ? g.run : run, now, g.status, g.status === "close" ? g.suggestion : undefined);
}
