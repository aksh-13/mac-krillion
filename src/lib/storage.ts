/** Everything the browser remembers. There are no accounts, so clearing site data clears this. */
export type Save = { token: string; date: string; done: boolean; test?: boolean };
export type History = Record<string, number>; // date -> points

const SAVE = "macrillion:run";
const HISTORY = "macrillion:history";
/** Test dives are kept apart, so they never count towards a real streak or best, or use up launch day. */
const TEST_HISTORY = "macrillion:test-history";
const historyKey = (test: boolean) => (test ? TEST_HISTORY : HISTORY);

function read<T>(key: string): T | null {
  try {
    return JSON.parse(localStorage.getItem(key) ?? "null") as T | null;
  } catch {
    return null;
  }
}
function write(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Private mode or full storage: the dive still works, it just won't be remembered.
  }
}

export const loadSave = () => read<Save>(SAVE);
export const storeSave = (save: Save) => write(SAVE, save);
export const clearSave = () => localStorage.removeItem(SAVE);
export const loadHistory = (test: boolean) => read<History>(historyKey(test)) ?? {};

/** Keeps the first score of the day, so replays can't improve it. */
export function recordResult(date: string, points: number, test: boolean): History {
  const history = loadHistory(test);
  if (!(date in history)) history[date] = points;
  write(historyKey(test), history);
  return history;
}

/**
 * What opening the game should do. `played` means today's score is recorded but its saved dive is gone,
 * for example because a deploy made it unreadable: one dive a day still holds.
 * `test` says whether the game is still in test mode. A test dive left over from before launch is ignored.
 */
export type Entry = { kind: "resume"; save: Save } | { kind: "start" } | { kind: "played"; points: number };
export function entryFor(save: Save | null, history: History, today: string, test = false): Entry {
  // A finished dive only counts for its own day; an unfinished one can be resumed after midnight.
  if (save && Boolean(save.test) === test && (save.done ? save.date === today : !(save.date in history))) return { kind: "resume", save };
  const points = history[today];
  return points === undefined ? { kind: "start" } : { kind: "played", points };
}

const DAY = 86_400_000;
export function streak(history: History, today: string): number {
  const at = Date.parse(`${today}T00:00:00Z`);
  const played = (offset: number) => new Date(at - offset * DAY).toISOString().slice(0, 10) in history;
  let offset = played(0) ? 0 : 1;
  let count = 0;
  while (played(offset)) (count++, offset++);
  return count;
}
