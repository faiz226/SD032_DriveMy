/**
 * Daily practice: the same 5 questions for everyone on a given Malaysian day, plus streak maths.
 * Pure functions; the service in src/services/daily.service.ts does the storage.
 */
export const DAILY_QUESTION_COUNT = 5;

/** Today's date in Malaysia (UTC+8, no daylight saving) as YYYY-MM-DD. Matches the server's record_daily_practice. */
export function malaysiaToday(now: Date = new Date()): string {
  return new Date(now.getTime() + 8 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

/** FNV-1a: a small stable hash so the daily pick needs no randomness at runtime. */
function hash(s: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h;
}

/**
 * The day's question ids: the `count` ids with the smallest hash of (day, id). Stable for a day, different every day,
 * and independent of the pool's order. Returns fewer when the pool is smaller.
 */
export function dailyQuestionIds(poolIds: string[], day: string, count = DAILY_QUESTION_COUNT): string[] {
  return [...new Set(poolIds)]
    .map((id) => ({ id, h: hash(`${day}:${id}`) }))
    .sort((a, b) => a.h - b.h || (a.id < b.id ? -1 : 1))
    .slice(0, count)
    .map((x) => x.id);
}

const dayNumber = (d: string) => Math.round(Date.parse(`${d}T00:00:00Z`) / 86_400_000);

export interface Streak {
  /** Consecutive days up to today, or up to yesterday if today is not done yet (the streak is still alive). */
  current: number;
  best: number;
  doneToday: boolean;
}

/** Streak from the days a learner completed the daily set (YYYY-MM-DD, any order, duplicates ignored). */
export function computeStreak(days: string[], today: string): Streak {
  const set = new Set(days.map(dayNumber));
  const t = dayNumber(today);
  const doneToday = set.has(t);
  let current = 0;
  for (let d = doneToday ? t : t - 1; set.has(d); d--) current++;
  let best = 0;
  let run = 0;
  let prev: number | null = null;
  for (const d of [...set].sort((a, b) => a - b)) {
    run = prev !== null && d === prev + 1 ? run + 1 : 1;
    best = Math.max(best, run);
    prev = d;
  }
  return { current, best, doneToday };
}
