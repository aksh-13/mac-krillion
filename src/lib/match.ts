import type { Answer } from "./content";

const MAX_INPUT = 80;

export function normalize(s: string): string {
  return s
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/['’‘`.]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .replace(/^the(?: |$)/, "")
    .trim();
}

const squash = (s: string) => s.replace(/ /g, "");
const digits = (s: string) => s.replace(/\D+/g, " ").trim();
const allowedTypos = (len: number) => (len < 6 ? 0 : len <= 10 ? 1 : 2);

/** Edit distance where swapping two neighbouring letters counts as one typo. */
export function editDistance(a: string, b: string): number {
  let prev2: number[] = [];
  let prev = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const row = [i];
    for (let j = 1; j <= b.length; j++) {
      const same = a[i - 1] === b[j - 1];
      let d = Math.min(prev[j]! + 1, row[j - 1]! + 1, prev[j - 1]! + (same ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d = Math.min(d, prev2[j - 2]! + 1);
      row.push(d);
    }
    prev2 = prev;
    prev = row;
  }
  return prev[b.length]!;
}

/** Removes optional trailing words ("Sterling Street" -> "sterling") but never empties the string. */
function trimTail(s: string, optional: Set<string>): string {
  const words = s.split(" ");
  while (words.length > 1 && optional.has(words.at(-1)!)) words.pop();
  return words.join(" ");
}

/** The one answer that satisfies `test`, or null when none or several do. */
function only(answers: Answer[], test: (key: string) => boolean): Answer | null {
  const hits = answers.filter((a) => [a.name, ...a.aliases].some((s) => test(normalize(s))));
  return hits.length === 1 ? hits[0]! : null;
}

/**
 * Exact spelling first, then ignoring spaces, then without optional trailing words, then typos.
 * Anything ambiguous is rejected: a wrong accept feels worse than asking the player to be specific.
 */
export function matchAnswer(input: string, answers: Answer[], optionalWords: string[] = []): Answer | null {
  if (input.length > MAX_INPUT) return null;
  const text = normalize(input);
  if (!text) return null;
  const optional = new Set(optionalWords.map(normalize));
  if (optional.has(text)) return null;
  const short = trimTail(text, optional);

  const exact =
    only(answers, (k) => k === text) ??
    only(answers, (k) => squash(k) === squash(text)) ??
    only(answers, (k) => trimTail(k, optional) === short);
  if (exact) return exact;

  let best: Answer | null = null;
  let bestDistance = Infinity;
  let tied = false;
  for (const answer of answers) {
    let distance = Infinity;
    for (const spelling of [answer.name, ...answer.aliases]) {
      const full = normalize(spelling);
      for (const [x, y] of [[text, full], [short, trimTail(full, optional)]] as const) {
        if (digits(x) !== digits(y)) continue;
        const limit = allowedTypos(Math.min(x.length, y.length));
        if (Math.abs(x.length - y.length) > limit) continue;
        const d = editDistance(x, y);
        if (d <= limit) distance = Math.min(distance, d);
      }
    }
    if (distance < bestDistance) [best, bestDistance, tied] = [answer, distance, false];
    else if (distance === bestDistance && distance !== Infinity) tied = true;
  }
  return tied ? null : best;
}
