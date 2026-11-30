/**
 * Daily practice service: today's 5 questions, recording a finished set, and the learner's streak.
 *
 * UI contract (for the design orchestrator):
 *   const qs = await fetchDailyQuestions();          // KppQuestion[] (with key + explanation, like practice quizzes)
 *   await recordDailyPractice(score);                // score 0..5; queued in localStorage when offline
 *   const s = await fetchStreak();                   // { current, best, doneToday }
 *
 * The server stamps the Malaysia date (record_daily_practice), so a changed device clock cannot fake a streak.
 * Offline: a finished set is queued and sent on the next call; the streak shows queued days immediately.
 */
import { supabase } from "@/lib/supabase";
import type { KppQuestion } from "@/types/database";
import { computeStreak, dailyQuestionIds, malaysiaToday, type Streak } from "@/lib/exam/daily";
import { fetchQuizQuestions } from "./questions.service";

const PENDING_KEY = "drivemy-daily-pending";
const HISTORY_KEY = "drivemy-daily-history";

interface Pending {
  day: string;
  score: number;
}

const read = <T>(key: string, fallback: T): T => {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
};
const write = (key: string, value: unknown) => {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* private mode or full storage: the streak still works online */
  }
};

/** Today's 5 practice questions, the same for every learner on a given Malaysian day. */
export async function fetchDailyQuestions(day = malaysiaToday()): Promise<KppQuestion[]> {
  const pool = await fetchQuizQuestions({ limit: 2000 });
  const ids = dailyQuestionIds(pool.map((q) => q.id), day);
  const byId = new Map(pool.map((q) => [q.id, q]));
  return ids.map((id) => byId.get(id)!).filter(Boolean);
}

async function sendPending(): Promise<void> {
  const pending = read<Pending[]>(PENDING_KEY, []);
  if (pending.length === 0) return;
  const today = malaysiaToday();
  // The server records the day it receives the call, so only today's queued set can still be sent; older ones stay
  // in the local history (they still count on this device).
  const sendable = pending.filter((p) => p.day === today);
  for (const p of sendable) {
    const { error } = await supabase.rpc("record_daily_practice" as never, { p_score: p.score } as never);
    if (error) throw error;
  }
  write(PENDING_KEY, []);
}

/** Record a finished daily set (0..5 correct). Returns the day recorded. */
export async function recordDailyPractice(score: number): Promise<string> {
  if (!Number.isInteger(score) || score < 0 || score > 5) throw new Error("recordDailyPractice: score must be 0..5");
  const day = malaysiaToday();
  const history = read<string[]>(HISTORY_KEY, []);
  if (!history.includes(day)) write(HISTORY_KEY, [...history, day]);
  try {
    const { data, error } = await supabase.rpc("record_daily_practice" as never, { p_score: score } as never);
    if (error) throw error;
    return (data as unknown as string) ?? day;
  } catch {
    write(PENDING_KEY, [...read<Pending[]>(PENDING_KEY, []).filter((p) => p.day !== day), { day, score }]);
    return day;
  }
}

/** The learner's streak from the server, merged with this device's history (so it works offline). */
export async function fetchStreak(): Promise<Streak> {
  const today = malaysiaToday();
  const local = read<string[]>(HISTORY_KEY, []);
  try {
    await sendPending();
    const { data, error } = await supabase.from("daily_practice" as never).select("practice_day").order("practice_day" as never);
    if (error) throw error;
    const server = ((data ?? []) as Array<{ practice_day: string }>).map((r) => r.practice_day);
    const merged = [...new Set([...server, ...local])];
    write(HISTORY_KEY, merged);
    return computeStreak(merged, today);
  } catch {
    return computeStreak(local, today);
  }
}
