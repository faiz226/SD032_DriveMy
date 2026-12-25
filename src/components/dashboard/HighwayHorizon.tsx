import { lazy, Suspense, useEffect, useState } from "react";

const LazyHighwayHorizon3D = lazy(() =>
  import("./HighwayHorizon3D").then((m) => ({ default: m.HighwayHorizon3D })),
);

/**
 * Gate ambient WebGL backdrop off on reduced motion, save-data, low-core devices,
 * SSR, or browsers without WebGL support.
 */
export function canRenderAmbient3D(): boolean {
  if (typeof window === "undefined" || typeof document === "undefined") return false;
  if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return false;
  const nav = navigator as Navigator & {
    connection?: { saveData?: boolean };
  };
  if (nav.connection?.saveData) return false;
  if (typeof nav.hardwareConcurrency === "number" && nav.hardwareConcurrency > 0 && nav.hardwareConcurrency <= 4) {
    return false;
  }
  try {
    const canvas = document.createElement("canvas");
    return Boolean(canvas.getContext("webgl2") || canvas.getContext("webgl"));
  } catch {
    return false;
  }
}

/**
 * Subtle theme-aware highway horizon backdrop behind the Dashboard gantry hero.
 * Always renders the crisp static SVG/CSS horizon immediately; progressively mounts
 * the lazy Three.js amber lane-light scene only on capable devices without reduced motion.
 */
export function HighwayHorizon() {
  const [enable3D, setEnable3D] = useState(false);

  useEffect(() => {
    setEnable3D(canRenderAmbient3D());
  }, []);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute -inset-x-4 -top-6 bottom-0 z-0 overflow-hidden rounded-[2rem] opacity-90 sm:-inset-x-6"
    >
      {/* Always-available static theme-aware SVG/CSS fallback */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_75%_55%_at_50%_68%,rgba(243,184,29,0.14),transparent_70%)] dark:bg-[radial-gradient(ellipse_78%_58%_at_50%_68%,rgba(243,184,29,0.19),transparent_68%)]" />
      <svg
        viewBox="0 0 800 320"
        preserveAspectRatio="xMidYMax slice"
        className="absolute inset-0 h-full w-full text-foreground/[0.11] dark:text-white/[0.12]"
      >
        <defs>
          <linearGradient id="dm-horizon-amber" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#F3B81D" stopOpacity="0" />
            <stop offset="55%" stopColor="#F3B81D" stopOpacity="0.65" />
            <stop offset="100%" stopColor="#F3B81D" stopOpacity="0.12" />
          </linearGradient>
        </defs>
        <line x1="400" y1="90" x2="-40" y2="320" stroke="currentColor" strokeWidth="2" />
        <line x1="400" y1="90" x2="840" y2="320" stroke="currentColor" strokeWidth="2" />
        <line x1="400" y1="90" x2="400" y2="320" stroke="url(#dm-horizon-amber)" strokeWidth="3" strokeDasharray="12 16" />
        <circle cx="290" cy="180" r="2.5" fill="#F3B81D" opacity="0.55" />
        <circle cx="510" cy="180" r="2.5" fill="#F3B81D" opacity="0.55" />
        <circle cx="215" cy="238" r="3" fill="#F3B81D" opacity="0.6" />
        <circle cx="585" cy="238" r="3" fill="#F3B81D" opacity="0.6" />
        <circle cx="130" cy="296" r="3.5" fill="#F3B81D" opacity="0.45" />
        <circle cx="670" cy="296" r="3.5" fill="#F3B81D" opacity="0.45" />
      </svg>

      {enable3D && (
        <Suspense fallback={null}>
          <LazyHighwayHorizon3D />
        </Suspense>
      )}
    </div>
  );
}
