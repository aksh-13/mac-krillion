import type { Answer } from "./content";

const MAX_INPUT = 80;

/** American spellings, so "student center" and "labor studies" need no aliases. */
const SPELLINGS: Record<string, string> = { center: "centre", theater: "theatre", labor: "labour", harbor: "harbour", color: "colour", neighborhood: "neighbourhood", mt: "mount" };

export function normalize(s: string): string {
  return s
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/\+/g, " plus ") // C, C++ and C# are three answers, not one
    .replace(/([a-z])#/g, "$1 sharp")
    .replace(/['’‘`.]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .replace(/^the(?: |$)/, "")
    .trim()
    .split(" ")
    .map((w) => SPELLINGS[w] ?? w)
    .join(" ");
}

/** Answers never change while the server runs, so each is normalized once. Guesses must not go in here: it would grow forever. */
const seen = new Map<string, string>();
function known(spelling: string): string {
  let key = seen.get(spelling);
  if (key === undefined) seen.set(spelling, (key = normalize(spelling)));
  return key;
}

const squash = (s: string) => s.replace(/ /g, "");
/** Every part from a digit onwards: "math 1a03" -> "1a03". These are never corrected, so MATH 1A03 can't become MATH 1B03. */
const codes = (s: string) => (s.match(/\d[a-z0-9]*/g) ?? []).join(" ");
/** Same words in any order: "library mills" -> "library mills", "mills library" -> "library mills". */
const sorted = (s: string) => s.split(" ").filter((w) => w !== "of" && w !== "and").sort().join(" ");
/** Collapses spellings that sound alike: "guyat" and "Guyatt", "filosophy" and "philosophy". */
const sound = (s: string) =>
  squash(s).replace(/ph/g, "f").replace(/ck/g, "k").replace(/ee|ie|ei|ey|y/g, "i").replace(/z/g, "s").replace(/c(?=[aourlt])/g, "k").replace(/(.)\1+/g, "$1");

/** Typos fixed without asking. */
const autoTypos = (len: number) => (len < 5 ? 0 : len < 9 ? 1 : len < 16 ? 2 : 3);
/** Typos we're willing to ask about. */
const askTypos = (len: number) => (len < 4 ? 0 : len < 6 ? 1 : len < 9 ? 2 : len < 14 ? 3 : 4);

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

/** Like trimTail, but forgives a slip in the ending too: "tiffany fals" -> "tiffany". */
function trimLoose(s: string, optional: Set<string>): string {
  const words = s.split(" ");
  const ending = (w: string) => optional.has(w) || (w.length > 2 && [...optional].some((o) => o.length > 3 && editDistance(w, o) === 1));
  while (words.length > 1 && ending(words.at(-1)!)) words.pop();
  return words.join(" ");
}

/** The one answer that satisfies `test`, or null when none or several do. */
function only(answers: Answer[], test: (key: string) => boolean): Answer | null {
  const hits = answers.filter((a) => [a.name, ...a.aliases].some((s) => test(known(s))));
  return hits.length === 1 ? hits[0]! : null;
}

export type Match = { kind: "hit"; answer: Answer } | { kind: "close"; answer: Answer } | { kind: "miss" };
export type MatchRules = { optionalWords?: string[]; decoys?: string[] };
const MISS: Match = { kind: "miss" };

/**
 * Three outcomes. A hit is spelled right, or so nearly right that asking would be annoying. A close call
 * is recognisably one answer but needs the player's yes. Everything else is a miss.
 *
 * A guess must already contain most of the answer, or this would hand answers out: at least 70% of the
 * letters, starting with the same letter or sound. Anything equally close to two answers is a miss.
 */
export function findMatch(input: string, answers: Answer[], { optionalWords = [], decoys = [] }: MatchRules = {}): Match {
  if (input.length > MAX_INPUT) return MISS;
  const text = normalize(input);
  if (!text) return MISS;
  const optional = new Set(optionalWords.map(normalize));
  if (optional.has(text)) return MISS;
  const short = trimTail(text, optional);

  const [tight, bag] = [squash(text), sorted(text)];
  const exact =
    only(answers, (k) => k === text) ??
    only(answers, (k) => squash(k) === tight) ??
    only(answers, (k) => trimTail(k, optional) === short) ??
    only(answers, (k) => sorted(k) === bag);
  if (exact) return { kind: "hit", answer: exact };

  // A real thing that is a wrong answer must not be "corrected" into a right one.
  if (decoys.some((d) => known(d) === text || trimTail(known(d), optional) === short)) return MISS;

  const loose = trimLoose(text, optional);
  let best: { answer: Answer; distance: number; auto: boolean } | null = null;
  let tied = false;
  for (const answer of answers) {
    let distance = Infinity;
    let auto = false;
    for (const spelling of [answer.name, ...answer.aliases]) {
      const full = known(spelling);
      for (const [x, y] of [[text, full], [short, trimTail(full, optional)], [loose, trimTail(full, optional)]] as const) {
        // Cheapest tests first: no limit is above 4, and most answers fail here.
        if (Math.abs(x.length - y.length) > 4 || (x[0] !== y[0] && sound(x)[0] !== sound(y)[0]) || codes(x) !== codes(y)) continue;
        const len = Math.min(squash(x).length, squash(y).length);
        const limit = askTypos(len);
        if (Math.abs(x.length - y.length) > limit) continue;
        const soundsSame = len >= 4 && sound(x) === sound(y);
        const d = soundsSame ? 0.5 : editDistance(x, y);
        // In a short word a swapped letter is often a different word (Wilson and Wilton, BASc and BHSc).
        // A dropped, doubled or transposed letter is nearly always a slip.
        const swapped = !soundsSame && x.length === y.length && [...x].sort().join() !== [...y].sort().join();
        if (swapped && len < 5) continue;
        if (d > limit || 1 - d / Math.max(x.length, y.length) < 0.7 || d > distance) continue;
        auto = (d === distance && auto) || soundsSame || (d <= autoTypos(len) && !(swapped && len < 7));
        distance = d;
      }
    }
    if (distance === Infinity) continue;
    if (!best || distance < best.distance) [best, tied] = [{ answer, distance, auto }, false];
    else if (distance === best.distance) tied = true;
  }
  if (!best || tied) return MISS;
  return { kind: best.auto ? "hit" : "close", answer: best.answer };
}

/** The answer a guess scores as without asking, or null. */
export function matchAnswer(input: string, answers: Answer[], optionalWords: string[] = [], decoys: string[] = []): Answer | null {
  const m = findMatch(input, answers, { optionalWords, decoys });
  return m.kind === "hit" ? m.answer : null;
}
