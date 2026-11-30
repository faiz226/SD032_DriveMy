import { describe, expect, it } from "vitest";
import { computeStreak, dailyQuestionIds, malaysiaToday } from "./daily";

describe("dailyQuestionIds", () => {
  const pool = Array.from({ length: 60 }, (_, i) => `q${i}`);
  it("picks 5 stable ids for a day, whatever the pool order", () => {
    const a = dailyQuestionIds(pool, "2026-12-01");
    expect(a).toHaveLength(5);
    expect(dailyQuestionIds([...pool].reverse(), "2026-12-01")).toEqual(a);
  });
  it("changes from day to day", () => {
    expect(dailyQuestionIds(pool, "2026-12-02")).not.toEqual(dailyQuestionIds(pool, "2026-12-01"));
  });
  it("returns what there is for a small pool", () => {
    expect(dailyQuestionIds(["a", "b"], "2026-12-01").sort()).toEqual(["a", "b"]);
  });
});

describe("computeStreak", () => {
  it("counts consecutive days up to today", () => {
    expect(computeStreak(["2026-12-01", "2026-12-02", "2026-12-03"], "2026-12-03")).toEqual({ current: 3, best: 3, doneToday: true });
  });
  it("keeps the streak alive until today is over", () => {
    expect(computeStreak(["2026-12-01", "2026-12-02"], "2026-12-03")).toEqual({ current: 2, best: 2, doneToday: false });
  });
  it("resets after a missed day but remembers the best", () => {
    expect(computeStreak(["2026-11-20", "2026-11-21", "2026-11-22", "2026-12-02"], "2026-12-04")).toEqual({ current: 0, best: 3, doneToday: false });
  });
  it("handles month ends and duplicates", () => {
    expect(computeStreak(["2026-11-30", "2026-12-01", "2026-12-01"], "2026-12-01").current).toBe(2);
  });
});

describe("malaysiaToday", () => {
  it("rolls over at midnight Malaysia time, not UTC", () => {
    expect(malaysiaToday(new Date("2026-12-01T15:59:00Z"))).toBe("2026-12-01");
    expect(malaysiaToday(new Date("2026-12-01T16:00:00Z"))).toBe("2026-12-02");
  });
});
