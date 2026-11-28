import { afterEach, describe, expect, it, vi } from "vitest";
import { watchForUpdates } from "./swUpdates";

function fakeDoc(state: "visible" | "hidden") {
  const target = new EventTarget();
  return Object.assign(target, { visibilityState: state }) as unknown as Document & { visibilityState: string };
}

afterEach(() => vi.useRealTimers());

describe("watchForUpdates", () => {
  it("checks for a new build when the app comes back to the foreground", () => {
    const update = vi.fn().mockResolvedValue(undefined);
    const doc = fakeDoc("hidden");
    watchForUpdates({ update }, doc, 1000);

    doc.dispatchEvent(new Event("visibilitychange"));
    expect(update).not.toHaveBeenCalled();

    (doc as { visibilityState: string }).visibilityState = "visible";
    doc.dispatchEvent(new Event("visibilitychange"));
    expect(update).toHaveBeenCalledTimes(1);
  });

  it("checks on an interval while open, and stops after cleanup", () => {
    vi.useFakeTimers();
    const update = vi.fn().mockResolvedValue(undefined);
    const stop = watchForUpdates({ update }, fakeDoc("visible"), 1000);

    vi.advanceTimersByTime(3000);
    expect(update).toHaveBeenCalledTimes(3);

    stop();
    vi.advanceTimersByTime(3000);
    expect(update).toHaveBeenCalledTimes(3);
  });

  it("survives an update check that fails offline", async () => {
    const update = vi.fn().mockRejectedValue(new Error("offline"));
    const doc = fakeDoc("visible");
    watchForUpdates({ update }, doc, 1000);
    doc.dispatchEvent(new Event("visibilitychange"));
    await Promise.resolve();
    expect(update).toHaveBeenCalledTimes(1);
  });
});
