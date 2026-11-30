/**
 * Local tracker for DriveMy's 10 Malaysian road-culture Easter eggs.
 * Silent by default, skippable, reduced-motion safe, and never triggers during an active quiz or mock exam.
 */
import { useSyncExternalStore } from "react";

export const EASTER_EGGS = [
  "header-myvi",
  "car-hold-honk",
  "p-plate-finish",
  "vms-mamak",
  "quiz-cone-confetti",
  "learn-lane-hog",
  "konami-night-rally",
  "notfound-kancil",
  "settings-durian",
  "streak-mamak-stop",
] as const;

export type EasterEggId = (typeof EASTER_EGGS)[number];

const STORAGE_KEY = "drivemy-easter-eggs-v1";
const listeners = new Set<() => void>();

function readFound(): EasterEggId[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((id): id is EasterEggId => (EASTER_EGGS as readonly string[]).includes(id));
  } catch {
    return [];
  }
}

let cache: EasterEggId[] | null = null;
function snapshot(): EasterEggId[] {
  if (!cache) cache = readFound();
  return cache;
}

/** Record an Easter egg as discovered. Returns true if this was the first time it was found. */
export function recordEasterEgg(id: EasterEggId): boolean {
  const current = snapshot();
  if (current.includes(id)) return false;
  const next = [...current, id];
  cache = next;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore private-mode storage failures
  }
  listeners.forEach((fn) => fn());
  return true;
}

export function useEasterEggs() {
  const found = useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => {
        listeners.delete(cb);
      };
    },
    snapshot,
    () => [] as EasterEggId[],
  );
  return {
    found,
    count: found.length,
    total: EASTER_EGGS.length,
  };
}
