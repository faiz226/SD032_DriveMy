import type { ReactNode } from "react";

/**
 * Swaps one icon for another (sun and moon, play and pause, eye and eye-off) with a crisp
 * CSS entrance animation. Avoids AnimatePresence popLayout leaving icons stuck at opacity: 0
 * when toggled rapidly (e.g. repeated theme toggles). Instant under reduced motion.
 */
export function SwapIcon({ id, children }: { id: string; children: ReactNode }) {
  return (
    <span key={id} className="swap-icon-enter inline-grid place-items-center">
      {children}
    </span>
  );
}
