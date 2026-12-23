/** Everything the browser remembers. There are no accounts, so clearing site data clears this. */
export type Save = { token: string; date: string; done: boolean };
export type History = Record<string, number>; // date -> points

const SAVE = "macrillion:run";
const HISTORY = "macrillion:history";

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
export const loadHistory = () => read<History>(HISTORY) ?? {};

/** Keeps the first score of the day, so replays can't improve it. */
export function recordResult(date: string, points: number): History {
  const history = loadHistory();
  if (!(date in history)) history[date] = points;
  write(HISTORY, history);
  return history;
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
