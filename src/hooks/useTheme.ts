import { useEffect, useState } from "react";
import { useThemeStore } from "@/stores/themeStore";
import { useUIStore } from "@/stores/uiStore";

/** True when the OS requests reduced motion (Windows "Animation effects" off, iOS/macOS Reduce Motion on). */
export function useOsReducedMotion(): boolean {
  const [matches, setMatches] = useState(() => {
    if (typeof window === "undefined" || !window.matchMedia) return false;
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  });

  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setMatches(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  return matches;
}

function isLowEndDevice(): boolean {
  if (typeof navigator === "undefined") return false;
  const cores = navigator.hardwareConcurrency;
  const mem = (navigator as Navigator & { deviceMemory?: number }).deviceMemory;
  const coarse = typeof window !== "undefined" && window.matchMedia?.("(pointer: coarse)").matches;
  return Boolean(coarse && ((typeof cores === "number" && cores <= 4) || (typeof mem === "number" && mem <= 4)));
}

export function useTheme() {
  const { theme, setTheme } = useThemeStore();
  const transparency = useUIStore((s) => s.transparency);
  const reduceMotion = useUIStore((s) => s.reduceMotion);
  const [isDark, setIsDark] = useState(() => {
    if (typeof window === "undefined") return true;
    if (theme === "system") return window.matchMedia("(prefers-color-scheme: dark)").matches;
    return theme === "dark";
  });

  useEffect(() => {
    const root = window.document.documentElement;

    function applyTheme() {
      root.classList.remove("light", "dark");

      if (theme === "system") {
        const systemTheme = window.matchMedia("(prefers-color-scheme: dark)").matches;
        root.classList.add(systemTheme ? "dark" : "light");
        setIsDark(systemTheme);
      } else {
        root.classList.add(theme);
        setIsDark(theme === "dark");
      }
    }

    applyTheme();

    if (theme === "system") {
      const mediaQuery = window.matchMedia("(prefers-color-scheme: dark)");
      const listener = () => {
        applyTheme();
      };

      mediaQuery.addEventListener("change", listener);
      return () => mediaQuery.removeEventListener("change", listener);
    }
  }, [theme]);

  useEffect(() => {
    const root = window.document.documentElement;
    root.dataset.transparency = transparency;
    if (transparency === "solid") {
      root.dataset.reduceTransparency = "true";
    } else {
      delete root.dataset.reduceTransparency;
    }
    if (isLowEndDevice()) {
      root.dataset.lowEnd = "true";
    } else {
      delete root.dataset.lowEnd;
    }
  }, [transparency]);

  useEffect(() => {
    const root = window.document.documentElement;
    if (reduceMotion) {
      root.dataset.reduceMotion = "true";
    } else {
      delete root.dataset.reduceMotion;
    }
  }, [reduceMotion]);

  return { theme, setTheme, isDark };
}
