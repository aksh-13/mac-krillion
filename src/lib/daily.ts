export const TIME_ZONE = "America/Toronto";

const dayFormat = new Intl.DateTimeFormat("en-CA", { timeZone: TIME_ZONE, year: "numeric", month: "2-digit", day: "2-digit" });

/** Calendar date in Hamilton, as YYYY-MM-DD. */
export const hamiltonDate = (now: number): string => dayFormat.format(now);

const dayIndex = (iso: string): number => Date.parse(`${iso}T00:00:00Z`) / 86_400_000;

/** Dive #1 is the epoch date. Dates before it clamp to #1. */
export const diveNumber = (date: string, epoch: string): number => Math.max(1, dayIndex(date) - dayIndex(epoch) + 1);

/** The schedule repeats once it runs out, so the site never goes dark. */
export const diveIds = (n: number, dives: string[][]): string[] => dives[(n - 1) % dives.length]!;
