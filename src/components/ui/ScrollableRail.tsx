import { useCallback, useEffect, useRef, useState, type FocusEvent } from "react";
import { CaretLeft, CaretRight } from "@/components/ui/icons";
import { cn } from "@/lib/utils";

const SCROLL_EPSILON = 2;

function prefersReducedMotion(): boolean {
  return (
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

/**
 * Scroll an item horizontally inside its rail without scrolling the page vertically.
 * Centers the item when it is clipped or close to either edge so it clears overlaid chevrons.
 */
function ensureVisibleInRail(scroller: HTMLElement, target: HTMLElement, instant = false) {
  const sRect = scroller.getBoundingClientRect();
  const tRect = target.getBoundingClientRect();
  if (sRect.width <= 0 || tRect.width <= 0) return;

  const clearance = 16;
  const nearLeft = tRect.left < sRect.left + clearance;
  const nearRight = tRect.right > sRect.right - clearance;
  if (!nearLeft && !nearRight) return;

  const maxScroll = Math.max(0, scroller.scrollWidth - scroller.clientWidth);
  const centered = scroller.scrollLeft + (tRect.left - sRect.left) - (sRect.width - tRect.width) / 2;
  const clamped = Math.max(0, Math.min(maxScroll, centered));
  if (Math.abs(clamped - scroller.scrollLeft) < 1) return;

  if (typeof scroller.scrollTo === "function") {
    scroller.scrollTo({
      left: clamped,
      behavior: instant || prefersReducedMotion() ? "auto" : "smooth",
    });
  } else {
    scroller.scrollLeft = clamped;
  }
}

export interface ScrollableRailState<T extends HTMLElement> {
  railRef: React.RefObject<T | null>;
  canScrollLeft: boolean;
  canScrollRight: boolean;
  scrollByStep: (dir: -1 | 1) => void;
  onRailFocus: (e: FocusEvent<T>) => void;
  railDataProps: {
    "data-fade-left": "true" | undefined;
    "data-fade-right": "true" | undefined;
  };
}

/**
 * Tracks real horizontal overflow so edge fades and chevron buttons appear ONLY
 * when content actually overflows in that direction. Also keeps active/focused
 * items scrolled fully into view horizontally without moving the window.
 */
export function useScrollableRail<T extends HTMLElement>(activeKey: string): ScrollableRailState<T> {
  const railRef = useRef<T | null>(null);
  const [edges, setEdges] = useState({ left: false, right: false });

  const updateEdges = useCallback(() => {
    const el = railRef.current;
    if (!el) return;
    const maxScroll = el.scrollWidth - el.clientWidth;
    if (maxScroll <= SCROLL_EPSILON) {
      setEdges((prev) => (prev.left || prev.right ? { left: false, right: false } : prev));
      return;
    }
    const left = el.scrollLeft > SCROLL_EPSILON;
    const right = el.scrollLeft < maxScroll - SCROLL_EPSILON;
    setEdges((prev) => (prev.left === left && prev.right === right ? prev : { left, right }));
  }, []);

  useEffect(() => {
    const el = railRef.current;
    if (!el) return;
    updateEdges();

    el.addEventListener("scroll", updateEdges, { passive: true });
    window.addEventListener("resize", updateEdges, { passive: true });

    let ro: ResizeObserver | undefined;
    if (typeof ResizeObserver === "function") {
      ro = new ResizeObserver(updateEdges);
      ro.observe(el);
    }

    return () => {
      el.removeEventListener("scroll", updateEdges);
      window.removeEventListener("resize", updateEdges);
      ro?.disconnect();
    };
  }, [updateEdges]);

  // Re-evaluate edges and reveal active item when activeKey changes (tab/filter switch or language change).
  useEffect(() => {
    const el = railRef.current;
    if (!el) return;
    const reveal = () => {
      const active = el.querySelector<HTMLElement>(
        '[aria-selected="true"], [aria-pressed="true"], [data-state="active"]',
      );
      if (active) ensureVisibleInRail(el, active);
      updateEdges();
    };
    reveal();
    const raf = window.requestAnimationFrame(reveal);
    return () => window.cancelAnimationFrame(raf);
  }, [activeKey, updateEdges]);

  const scrollByStep = useCallback(
    (dir: -1 | 1) => {
      const el = railRef.current;
      if (!el) return;
      const step = Math.max(140, Math.round(el.clientWidth * 0.65));
      const behavior = prefersReducedMotion() ? "auto" : "smooth";
      if (typeof el.scrollBy === "function") {
        el.scrollBy({ left: dir * step, behavior });
      } else {
        el.scrollLeft = Math.max(0, el.scrollLeft + dir * step);
      }
      updateEdges();
    },
    [updateEdges],
  );

  const onRailFocus = useCallback((e: FocusEvent<T>) => {
    const el = railRef.current;
    const target = e.target;
    if (!el || !(target instanceof HTMLElement) || target === el) return;
    ensureVisibleInRail(el, target);
  }, []);

  return {
    railRef,
    canScrollLeft: edges.left,
    canScrollRight: edges.right,
    scrollByStep,
    onRailFocus,
    railDataProps: {
      "data-fade-left": edges.left ? "true" : undefined,
      "data-fade-right": edges.right ? "true" : undefined,
    },
  };
}

interface RailChevronButtonProps {
  direction: "left" | "right";
  label: string;
  onClick: () => void;
  className?: string;
}

export function RailChevronButton({ direction, label, onClick, className }: RailChevronButtonProps) {
  const Icon = direction === "left" ? CaretLeft : CaretRight;
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      className={cn(
        "hidden min-[380px]:inline-flex h-11 w-9 shrink-0 items-center justify-center rounded-full border border-border/80 bg-card/95 text-foreground shadow-sm transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
        className,
      )}
    >
      <Icon size={15} weight="bold" aria-hidden="true" />
    </button>
  );
}
