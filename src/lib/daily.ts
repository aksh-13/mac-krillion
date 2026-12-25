export const TIME_ZONE = "America/Toronto";

const dayFormat = new Intl.DateTimeFormat("en-CA", { timeZone: TIME_ZONE, year: "numeric", month: "2-digit", day: "2-digit" });

/** Calendar date in Hamilton, as YYYY-MM-DD. */
export const hamiltonDate = (now: number): string => dayFormat.format(now);

const dayIndex = (iso: string): number => Date.parse(`${iso}T00:00:00Z`) / 86_400_000;

/** Dive #1 is the epoch date. 0 means the game hasn't launched yet, so it's a test dive. */
export const diveNumber = (date: string, epoch: string | null): number => (epoch ? Math.max(0, dayIndex(date) - dayIndex(epoch) + 1) : 0);

/** Testers only ever see the last few rows, which hold the plainest prompts. The rest stay fresh for launch. */
export const TEST_DIVES = 3;
export const testIds = (date: string, dives: string[][]): string[] => {
  const pool = dives.slice(-TEST_DIVES);
  return pool[dayIndex(date) % pool.length]!;
};
export const diveName = (n: number): string => (n === 0 ? "test dive" : `#${n}`);

/** The schedule repeats once it runs out, so the site never goes dark. */
export const diveIds = (n: number, dives: string[][]): string[] => dives[(n - 1) % dives.length]!;
