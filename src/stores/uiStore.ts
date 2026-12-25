import { create } from "zustand";
import { persist } from "zustand/middleware";

export type TransparencyLevel = "clear" | "default" | "frosted" | "solid";

interface UIState {
  sidebarCollapsed: boolean;
  toggleSidebar: () => void;
  setSidebarCollapsed: (collapsed: boolean) => void;
  /**
   * 4-step Liquid Glass transparency preference: Clear, Default, Frosted, Solid.
   * "solid" replaces the former Reduce Transparency toggle.
   */
  transparency: TransparencyLevel;
  setTransparency: (level: TransparencyLevel) => void;
  /** Legacy boolean kept in sync with `transparency === "solid"`. */
  reduceTransparency: boolean;
  setReduceTransparency: (reduce: boolean) => void;
  toggleReduceTransparency: () => void;
  /** Explicit in-app motion reduction preference (in addition to OS prefers-reduced-motion). */
  reduceMotion: boolean;
  setReduceMotion: (reduce: boolean) => void;
  /**
   * True while a timed exam or quiz is actually in progress.
   */
  examMode: boolean;
  setExamMode: (active: boolean) => void;
  /**
   * True while an active unsaved session (e.g. simulator drive) should prompt before leaving Home.
   */
  activeSession: boolean;
  setActiveSession: (active: boolean) => void;
}

export const useUIStore = create<UIState>()(
  persist(
    (set) => ({
      sidebarCollapsed: false,
      toggleSidebar: () => set((state) => ({ sidebarCollapsed: !state.sidebarCollapsed })),
      setSidebarCollapsed: (collapsed) => set({ sidebarCollapsed: collapsed }),
      transparency: "default",
      setTransparency: (transparency) =>
        set({ transparency, reduceTransparency: transparency === "solid" }),
      reduceTransparency: false,
      setReduceTransparency: (reduceTransparency) =>
        set({
          reduceTransparency,
          transparency: reduceTransparency ? "solid" : "default",
        }),
      toggleReduceTransparency: () =>
        set((state) => {
          const next = state.transparency !== "solid";
          return { reduceTransparency: next, transparency: next ? "solid" : "default" };
        }),
      reduceMotion: false,
      setReduceMotion: (reduceMotion) => set({ reduceMotion }),
      examMode: false,
      setExamMode: (active) => set({ examMode: active }),
      activeSession: false,
      setActiveSession: (active) => set({ activeSession: active }),
    }),
    {
      name: "drivemy-ui",
      merge: (persisted, current) => {
        const saved = (persisted ?? {}) as Partial<UIState>;
        const transparency: TransparencyLevel =
          saved.transparency === "clear" ||
          saved.transparency === "default" ||
          saved.transparency === "frosted" ||
          saved.transparency === "solid"
            ? saved.transparency
            : saved.reduceTransparency
              ? "solid"
              : "default";
        return {
          ...current,
          ...saved,
          transparency,
          reduceTransparency: transparency === "solid",
        };
      },
      partialize: (state) => ({
        sidebarCollapsed: state.sidebarCollapsed,
        transparency: state.transparency,
        reduceTransparency: state.reduceTransparency,
        reduceMotion: state.reduceMotion,
      }),
    }
  )
);
