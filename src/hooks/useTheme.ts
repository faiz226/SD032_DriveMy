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

function useSystemPrefersDark(): boolean {
  const [prefersDark, setPrefersDark] = useState(() => {
    if (typeof window === "undefined" || !window.matchMedia) return true;
    return window.matchMedia("(prefers-color-scheme: dark)").matches;
  });

  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return;
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const update = () => setPrefersDark(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  return prefersDark;
}

function isLowEndDevice(): boolean {
  if (typeof navigator === "undefined") return false;
  const cores = navigator.hardwareConcurrency;
  const mem = (navigator as Navigator & { deviceMemory?: number }).deviceMemory;
  const coarse = typeof window !== "undefined" && window.matchMedia?.("(pointer: coarse)").matches;
  return Boolean(coarse && ((typeof cores === "number" && cores <= 4) || (typeof mem === "number" && mem <= 4)));
}

let themeFrameA = 0;
let themeFrameB = 0;

/**
 * Single root synchroniser for theme, transparency, and reduced-motion DOM attributes.
 * Mount once in App.tsx so sibling controls calling useTheme() never race to mutate <html>.
 */
export function useThemeSync() {
  const theme = useThemeStore((s) => s.theme);
  const transparency = useUIStore((s) => s.transparency);
  const reduceMotion = useUIStore((s) => s.reduceMotion);
  const systemDark = useSystemPrefersDark();
  const isDark = theme === "system" ? systemDark : theme === "dark";

  useEffect(() => {
    const root = window.document.documentElement;
    const nextClass = isDark ? "dark" : "light";
    const prevClass = isDark ? "light" : "dark";
    const changed = !root.classList.contains(nextClass) || root.classList.contains(prevClass);

    if (changed) {
      // Suppress element-level CSS color transitions during the theme swap so no button,
      // link, or tab ever lingers at the previous theme's ink over the new background.
      root.dataset.magicuiThemeVt = "active";
      root.classList.remove(prevClass);
      root.classList.add(nextClass);

      if (themeFrameA) cancelAnimationFrame(themeFrameA);
      if (themeFrameB) cancelAnimationFrame(themeFrameB);
      themeFrameA = requestAnimationFrame(() => {
        themeFrameB = requestAnimationFrame(() => {
          delete root.dataset.magicuiThemeVt;
        });
      });
    }
  }, [isDark]);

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

  return { theme, isDark };
}

/** Reactive theme reader/setter with zero DOM mutation side effects. */
export function useTheme() {
  const theme = useThemeStore((s) => s.theme);
  const setTheme = useThemeStore((s) => s.setTheme);
  const systemDark = useSystemPrefersDark();
  const isDark = theme === "system" ? systemDark : theme === "dark";

  return { theme, setTheme, isDark };
}
