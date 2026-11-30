import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight } from "@/components/ui/icons";
import { useLanguage } from "@/hooks/useLanguage";
import { recordEasterEgg } from "@/lib/easterEggs";
import { cn } from "@/lib/utils";

export interface NextStepContent {
  label: string;
  title: string;
  detail: string;
  action: string;
  to: string;
  /** Upcoming steps queued after the current one, shown on the second VMS page. */
  upcoming?: string[];
  upcomingLabel?: string;
}

/**
 * Malaysian expressway-style Variable Message Sign (VMS):
 * - Left recessed LED matrix panel with route shield & animated lane chevrons (inspired by E12 / LATAR gantries)
 * - Right amber dot-matrix message area that flips calmly between the primary next step and upcoming route steps
 *   with a GPU-composited line-by-line scan reveal (no flashing, pauses on hover/focus, static under reduced motion).
 */
export function VmsBoard({ label, title, detail, action, to, upcoming, upcomingLabel }: NextStepContent) {
  const { language } = useLanguage();
  const isMs = language === "ms";
  const hasSecondPage = Boolean(upcoming && upcoming.length > 0);
  const [page, setPage] = useState<0 | 1>(0);
  const [paused, setPaused] = useState(false);
  const [jokeActive, setJokeActive] = useState(false);
  const shieldTaps = useRef(0);
  const jokeTimer = useRef<number | undefined>(undefined);

  useEffect(() => () => window.clearTimeout(jokeTimer.current), []);

  const handleShieldTap = () => {
    shieldTaps.current += 1;
    if (shieldTaps.current < 3) return;
    shieldTaps.current = 0;
    recordEasterEgg("vms-mamak");
    setJokeActive((prev) => {
      const next = !prev;
      window.clearTimeout(jokeTimer.current);
      if (next) {
        jokeTimer.current = window.setTimeout(() => setJokeActive(false), 4500);
      }
      return next;
    });
  };

  useEffect(() => {
    setPage(0);
  }, [title]);

  useEffect(() => {
    if (!hasSecondPage || paused) return;
    if (typeof window !== "undefined" && typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return;
    }
    const id = window.setInterval(() => {
      setPage((prev) => (prev === 0 ? 1 : 0));
    }, 5600);
    return () => window.clearInterval(id);
  }, [hasSecondPage, paused]);

  return (
    <section
      aria-labelledby="vms-title"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setPaused(false);
      }}
      className="vms mt-6 flex flex-col gap-4 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:gap-5 sm:px-6 sm:py-5"
    >
      {/* Left LED route-shield & animated lane chevron graphic panel (E12 / LATAR gantry layout) */}
      <div className="flex min-w-0 flex-1 items-center gap-4">
        <button
          type="button"
          onClick={handleShieldTap}
          aria-label={isMs ? "Lencana lebuh raya KPP" : "KPP expressway badge"}
          className="vms-badge-panel relative hidden h-20 w-20 shrink-0 cursor-pointer flex-col items-center justify-between overflow-hidden rounded-xl border-2 border-[#4d3b1f] bg-[#0a0907] p-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-vms sm:flex"
        >
          {/* Top dual corner amber beacons */}
          <div className="flex w-full items-center justify-between">
            <span className="vms-beacon h-2 w-2 rounded-full bg-vms shadow-[0_0_8px_oklch(var(--vms))]" />
            <span className="font-sans text-[10px] font-black tracking-wider text-vms/90">KPP</span>
            <span className="vms-beacon vms-beacon-alt h-2 w-2 rounded-full bg-vms shadow-[0_0_8px_oklch(var(--vms))]" />
          </div>
          {/* Expressway route shield + animated dot-matrix chevrons */}
          <svg viewBox="0 0 48 34" className="h-9 w-12" fill="none" aria-hidden="true">
            {/* Road horizon lines */}
            <path d="M12 31 L19 9 M36 31 L29 9" stroke="currentColor" strokeOpacity="0.45" strokeWidth="2" strokeLinecap="round" />
            <line x1="24" y1="11" x2="24" y2="15" stroke="currentColor" strokeOpacity="0.5" strokeWidth="1.8" strokeLinecap="round" />
            <line x1="24" y1="20" x2="24" y2="25" stroke="currentColor" strokeOpacity="0.5" strokeWidth="1.8" strokeLinecap="round" />
            {/* Three stacked directional chevrons with calm sequential LED glow */}
            <path className="vms-chevron vms-chevron-1" d="M18 24 L24 18 L30 24" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
            <path className="vms-chevron vms-chevron-2" d="M18 17 L24 11 L30 17" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
            <path className="vms-chevron vms-chevron-3" d="M19.5 10 L24 5.5 L28.5 10" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          <span className="text-[9px] font-bold tracking-[0.14em] text-vms/75">MY · 01</span>
        </button>

        {/* Dot-matrix text panel: flips cleanly between Page 0 (next step) and Page 1 (route queue) */}
        <div className="relative min-w-0 flex-1">
          {jokeActive ? (
            <div key="vms-egg" className="space-y-1">
              <p className="vms-line vms-line-1 text-[clamp(0.8125rem,1.6vw,1rem)] uppercase tracking-wider opacity-85">
                {isMs ? "R&R DEPAN · 2 KM" : "R&R AHEAD · 2 KM"}
              </p>
              <h2
                id="vms-title"
                className="vms-line vms-line-2 type-vms text-[clamp(1.2rem,2.3vw,1.55rem)] leading-[1.2] tracking-normal text-vms"
              >
                {isMs ? "JALAN SESAK? REDAH JE. TEH TARIK DULU." : "ROTI CANAI & TEH TARIK · 2 KM AHEAD"}
              </h2>
              <button
                type="button"
                onClick={() => setJokeActive(false)}
                className="vms-line vms-line-3 cursor-pointer text-xs underline opacity-80 hover:opacity-100"
              >
                {isMs ? "Kembali ke laluan" : "Back to route"}
              </button>
            </div>
          ) : page === 0 ? (
            <div key="vms-page-0" className="space-y-1">
              <p className="vms-line vms-line-1 flex items-center gap-2 text-[clamp(0.8125rem,1.6vw,1rem)] opacity-90">
                <button
                  type="button"
                  onClick={handleShieldTap}
                  aria-label={isMs ? "Lampu papan VMS" : "VMS beacon"}
                  className="vms-beacon inline-block h-3.5 w-3.5 shrink-0 cursor-pointer rounded-full bg-vms shadow-[0_0_10px_oklch(var(--vms))] sm:hidden"
                />
                <span>{label}</span>
              </p>
              <h2
                id="vms-title"
                className="vms-line vms-line-2 type-vms text-[clamp(1.2rem,2.3vw,1.55rem)] leading-[1.2] tracking-normal text-vms"
              >
                {title}
              </h2>
              <p className="vms-line vms-line-3 text-[clamp(0.8125rem,1.5vw,0.975rem)] tabular-nums opacity-90">
                {detail}
              </p>
            </div>
          ) : (
            <div key="vms-page-1" className="space-y-1">
              <h2 id="vms-title" className="sr-only">{title}</h2>
              <p className="vms-line vms-line-1 text-[clamp(0.8125rem,1.6vw,1rem)] uppercase tracking-wider opacity-85">
                {upcomingLabel ?? "Coming up"}
              </p>
              <ol className="space-y-0.5 text-[clamp(0.95rem,1.8vw,1.15rem)] leading-snug text-vms">
                {(upcoming ?? []).slice(0, 3).map((step, idx) => (
                  <li
                    key={step}
                    className={cn(
                      "vms-line truncate",
                      idx === 0 ? "vms-line-2" : "vms-line-3",
                    )}
                  >
                    <span className="opacity-70">{idx + 1}. </span>
                    {step}
                  </li>
                ))}
              </ol>
            </div>
          )}

          {/* Static reduced-motion fallback & interactive page dots */}
          {hasSecondPage && (
            <div className="mt-2 flex items-center gap-2">
              <div className="flex items-center gap-1.5" role="group" aria-label="VMS board pages">
                {([0, 1] as const).map((idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setPage(idx)}
                    aria-label={idx === 0 ? label : (upcomingLabel ?? "Coming up")}
                    aria-pressed={page === idx}
                    className="grid h-6 w-6 place-items-center rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-vms cursor-pointer"
                  >
                    <span
                      aria-hidden="true"
                      className={cn(
                        "block h-1.5 rounded-full transition-[width,background-color] duration-200 motion-reduce:transition-none",
                        page === idx ? "w-5 bg-vms" : "w-1.5 bg-vms/40 hover:bg-vms/70",
                      )}
                    />
                  </button>
                ))}
              </div>
              {page === 0 && (
                <p className="hidden truncate text-xs tracking-wide opacity-75 lg:block">
                  {upcomingLabel ? `${upcomingLabel}: ` : ""}
                  {upcoming!.join(" -> ")}
                </p>
              )}
            </div>
          )}
        </div>
      </div>

      <Link
        to={to}
        className="relative inline-flex min-h-12 min-w-[44px] shrink-0 items-center justify-center gap-2 self-start rounded-xl border-[3px] border-[#111] bg-white px-6 font-sans text-base font-black text-[#111] no-underline shadow-[0_0_0_3px_oklch(var(--vms))] transition-transform [transition-duration:var(--motion-press)] [text-shadow:none] hover:-translate-y-0.5 active:scale-[0.97] motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-4 focus-visible:ring-offset-[#050504] sm:self-center sm:text-lg"
      >
        {action}
        <ArrowRight size={20} weight="bold" aria-hidden="true" />
      </Link>
    </section>
  );
}
