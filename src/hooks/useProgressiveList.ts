import { useEffect, useState } from "react";

/**
 * Renders a long list in steps: the first `initial` items at once, then `step` more on each idle moment
 * until all are shown. The first paint mounts a screenful, not hundreds of cards, so the page responds
 * straight away; the rest arrive within a few frames. The count only grows, so a list that changes
 * (a filter, a starred card) never makes cards already shown disappear.
 */
export function useProgressiveList<T>(items: readonly T[], initial = 16, step = 24): readonly T[] {
  const [count, setCount] = useState(initial);

  useEffect(() => {
    if (count >= items.length) return;
    const idle = window.requestIdleCallback ?? ((cb: () => void) => window.setTimeout(cb, 16));
    const cancel = window.cancelIdleCallback ?? window.clearTimeout;
    const id = idle(() => setCount((c) => c + step), { timeout: 200 });
    return () => cancel(id);
  }, [items.length, count, step]);

  return count >= items.length ? items : items.slice(0, count);
}
