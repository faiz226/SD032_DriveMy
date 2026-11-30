import { describe, expect, it, vi } from "vitest";
import { act, renderHook } from "@testing-library/react";
import { useProgressiveList } from "./useProgressiveList";
import { dateFormat, numberFormat } from "@/lib/intl";

const items = Array.from({ length: 100 }, (_, i) => i);

describe("useProgressiveList", () => {
  it("shows the first batch at once, then the rest in steps until all are shown", () => {
    vi.useFakeTimers();
    const { result } = renderHook(() => useProgressiveList(items, 16, 24));
    expect(result.current).toHaveLength(16);
    for (let i = 0; i < 6; i++) act(() => { vi.advanceTimersByTime(250); });
    expect(result.current).toBe(items);
    vi.useRealTimers();
  });

  it("never drops cards already shown when the list changes", () => {
    vi.useFakeTimers();
    const { result, rerender } = renderHook(({ list }) => useProgressiveList(list, 16, 24), { initialProps: { list: items } });
    act(() => { vi.advanceTimersByTime(250); });
    const shown = result.current.length;
    rerender({ list: [...items] });
    expect(result.current.length).toBeGreaterThanOrEqual(shown);
    vi.useRealTimers();
  });

  it("returns a short list whole", () => {
    const { result } = renderHook(() => useProgressiveList(items.slice(0, 5)));
    expect(result.current).toHaveLength(5);
  });
});

describe("cached Intl formatters", () => {
  it("reuses one formatter per locale and options", () => {
    expect(dateFormat("en-MY", { month: "short" })).toBe(dateFormat("en-MY", { month: "short" }));
    expect(dateFormat("ms-MY", { month: "short" })).not.toBe(dateFormat("en-MY", { month: "short" }));
    expect(numberFormat("en-MY").format(1234)).toBe(new Intl.NumberFormat("en-MY").format(1234));
  });
});
