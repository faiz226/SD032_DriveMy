import { useEffect, useRef, useState } from "react";
import myviBody from "@/assets/car/myvi-body.svg";
import myviWheel from "@/assets/car/myvi-wheel.svg";
import { useLanguage } from "@/hooks/useLanguage";
import { recordEasterEgg } from "@/lib/easterEggs";
import { cn } from "@/lib/utils";

const AXIS = [0, 50, 100];
/** Where the L plate stands on the road; P stands at the finish. */
const L_MARK = 60;
const clamp = (value: number) => Math.min(100, Math.max(0, Math.round(Number.isFinite(value) ? value : 0)));

const SPARKS: { x: number; y: number; color: string }[] = [
  { x: -28, y: -24, color: "#F3B81D" },
  { x: -16, y: -34, color: "#FFFFFF" },
  { x: 0, y: -38, color: "#F3B81D" },
  { x: 16, y: -34, color: "#FFFFFF" },
  { x: 28, y: -24, color: "#F3B81D" },
  { x: -24, y: -10, color: "#FFFFFF" },
  { x: 24, y: -10, color: "#F3B81D" },
  { x: 8, y: -26, color: "#C8102E" },
];

/**
 * Readiness as a stretch of road at night. The cat's eyes light up to the
 * score one after another, and the car drives up to it when the page opens or
 * the score moves; with reduced motion both simply appear in place. The L
 * plate stands at 60 and lights on the gantry's rule (a full mock at the pass
 * mark), the P plate at 100 lights at full readiness and acts as a tappable
 * finish easter egg with a brief milestone spark burst.
 */
export function JourneyRoad({ value, label, horn = true, lReached = false }: { value: number; label: string; horn?: boolean; lReached?: boolean }) {
  const { t, language } = useLanguage();
  const score = clamp(value);
  const [shown, setShown] = useState(0);
  const [driving, setDriving] = useState(false);
  const [bubble, setBubble] = useState<string | null>(null);
  const [eggBubble, setEggBubble] = useState<string | null>(null);
  const [sparkKey, setSparkKey] = useState(0);
  const honk = useRef(0);
  const timer = useRef<number | undefined>(undefined);
  const eggTimer = useRef<number | undefined>(undefined);
  const holdTimer = useRef<number | undefined>(undefined);
  const heldRef = useRef(false);

  useEffect(() => {
    let parked: number | undefined;
    const frame = requestAnimationFrame(() => {
      setShown(score);
      setDriving(true);
      parked = window.setTimeout(() => setDriving(false), 1200);
    });
    return () => { cancelAnimationFrame(frame); window.clearTimeout(parked); };
  }, [score]);

  useEffect(() => () => {
    window.clearTimeout(timer.current);
    window.clearTimeout(eggTimer.current);
    window.clearTimeout(holdTimer.current);
  }, []);

  const sound = () => {
    if (heldRef.current) {
      heldRef.current = false;
      return;
    }
    const lines = [t("dashboard.road.honk1"), t("dashboard.road.honk2"), t("dashboard.road.honk3"), t("dashboard.road.honk4")];
    setBubble(lines[honk.current++ % lines.length]);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setBubble(null), 1600);
  };

  const startHoldHonk = () => {
    if (!horn) return;
    heldRef.current = false;
    window.clearTimeout(holdTimer.current);
    holdTimer.current = window.setTimeout(() => {
      heldRef.current = true;
      recordEasterEgg("car-hold-honk");
      setBubble(language === "ms" ? "Pon! Pon! King jalanan!" : "Pon! Pon! King of the road!");
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => setBubble(null), 2200);
    }, 520);
  };

  const cancelHoldHonk = () => {
    window.clearTimeout(holdTimer.current);
  };

  const triggerFinishEgg = () => {
    recordEasterEgg("p-plate-finish");
    setSparkKey((k) => k + 1);
    const left = Math.max(0, 100 - score);
    const msg =
      left === 0
        ? language === "ms"
          ? "Lesen P! Jalan terus, hati-hati!"
          : "P-plate ready! Safe roads ahead!"
        : language === "ms"
          ? `Garisan P — ${left} mata lagi!`
          : `P-plate finish — ${left} pts to go!`;
    setEggBubble(msg);
    window.clearTimeout(eggTimer.current);
    eggTimer.current = window.setTimeout(() => setEggBubble(null), 2200);
  };

  const active = driving || bubble !== null;
  const pReached = score >= 100;

  return (
    <section className="relative pt-12">
      {/* L & P milestone markers aligned to the road's inner horizontal bounds (wider road travel on phones — F19) */}
      <div className="pointer-events-none absolute inset-x-9 top-0 sm:inset-x-16">
        <span aria-hidden="true" className="absolute top-0 flex -translate-x-1/2 flex-col items-center" style={{ left: `${L_MARK}%` }}>
          <span className={cn("plate-sign h-9 w-9 rounded-[6px] text-[1.5rem]", !lReached && "plate-sign-ahead !border-muted-foreground !text-muted-foreground")}>L</span>
          <i className="h-3 w-[3px] bg-muted-foreground" />
        </span>

        {/* Interactive P-plate finish easter egg at 100% (F19 / game-feel-craft milestone moment) */}
        <span className="pointer-events-auto absolute top-0 flex -translate-x-1/2 flex-col items-center" style={{ left: "100%" }}>
          <button
            type="button"
            onClick={triggerFinishEgg}
            aria-label={language === "ms" ? "Destinasi plat P" : "P-plate finish line"}
            className="group relative -mt-1 grid h-11 w-11 cursor-pointer place-items-center rounded-lg transition-transform [transition-duration:var(--motion-press)] active:scale-95 motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-ink"
          >
            <span
              aria-hidden="true"
              className={cn(
                "plate-sign h-9 w-9 rounded-[6px] text-[1.5rem] transition-transform duration-150 group-hover:scale-105 motion-reduce:group-hover:scale-100",
                !pReached && "plate-sign-ahead !border-muted-foreground !text-muted-foreground",
              )}
            >
              P
            </span>
            {sparkKey > 0 && (
              <span key={sparkKey} aria-hidden="true" className="pointer-events-none absolute left-1/2 top-1/2">
                {SPARKS.map((sp, i) => (
                  <span
                    key={i}
                    className="egg-spark absolute h-1.5 w-1.5 rounded-full"
                    style={
                      {
                        backgroundColor: sp.color,
                        "--spark-x": `${sp.x}px`,
                        "--spark-y": `${sp.y}px`,
                      } as React.CSSProperties
                    }
                  />
                ))}
              </span>
            )}
          </button>
          <i aria-hidden="true" className="-mt-1 h-3 w-[3px] bg-muted-foreground" />
        </span>
      </div>

      {/* The horn's line and finish easter-egg toast float over the road, outside its clip */}
      <div className="pointer-events-none absolute inset-x-9 top-0 z-10 h-[4.5rem] sm:inset-x-16">
        <span
          aria-live="polite"
          className={cn(
            "absolute bottom-0 whitespace-nowrap rounded-xl bg-white px-3 py-1.5 text-[0.875rem] font-extrabold text-[#111] shadow-lg transition-[opacity,transform] duration-200 sm:text-[0.9375rem]",
            bubble ? "-translate-x-1/2 -translate-y-1 opacity-100" : "-translate-x-1/2 translate-y-1.5 opacity-0",
          )}
          style={{ left: `${shown}%` }}
        >
          {bubble}
        </span>
        <span
          aria-live="polite"
          className={cn(
            "absolute right-0 bottom-0 whitespace-nowrap rounded-xl border border-brand-ink/40 bg-[#11100E] px-3 py-1.5 text-xs font-extrabold text-brand shadow-lg transition-[opacity,transform] duration-200 sm:text-sm",
            eggBubble ? "-translate-y-1 opacity-100" : "translate-y-1.5 opacity-0",
          )}
        >
          {eggBubble}
        </span>
      </div>

      <div className="relative h-[88px] overflow-hidden rounded-3xl bg-road px-9 ring-1 ring-border sm:h-[104px] sm:px-16">
        {/* Real road markings: crisp solid white edge lines + evenly spaced regular dashed centre line */}
        <span aria-hidden="true" className="absolute inset-x-0 top-3 h-[3px] bg-white/85" />
        <span aria-hidden="true" className="absolute inset-x-0 bottom-3 h-[3px] bg-white/85" />
        {/* Subtle checkered finish line at the far right edge of the tarmac */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute right-5 top-3.5 bottom-3.5 w-2.5 opacity-70 sm:right-9"
          style={{
            backgroundImage: "repeating-conic-gradient(#fff 0% 25%, #111 0% 50%)",
            backgroundSize: "8px 8px",
          }}
        />
        <div
          role="meter"
          aria-label={label}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={score}
          aria-valuetext={t("dashboard.road.valuetext", { value: score, left: 100 - score })}
          className="absolute inset-0"
        />
        <div className="relative h-full">
          {/* Unreached road centre dashes (clean white regular dashes and gaps) */}
          <svg
            aria-hidden="true"
            viewBox="0 0 1000 12"
            preserveAspectRatio="none"
            className="pointer-events-none absolute inset-x-0 top-1/2 h-3 w-full -translate-y-1/2"
          >
            <line
              x1="0"
              y1="6"
              x2="1000"
              y2="6"
              stroke="rgb(255 255 255 / 0.34)"
              strokeWidth="4"
              strokeDasharray="24 20"
              strokeLinecap="butt"
              vectorEffect="non-scaling-stroke"
            />
            {shown > 0 && (
              <line
                x1="0"
                y1="6"
                x2={Math.round(shown * 10)}
                y2="6"
                stroke="#F3B81D"
                strokeWidth="4"
                strokeDasharray="24 20"
                strokeLinecap="butt"
                vectorEffect="non-scaling-stroke"
              />
            )}
          </svg>

          <div
            className="pointer-events-none absolute inset-y-0 left-0 z-[1] w-full transition-transform ease-out motion-reduce:transition-none"
            style={{ transform: `translateX(${shown}%)`, transitionDuration: "1100ms" }}
          >
            <button
              type="button"
              onClick={horn ? sound : undefined}
              onPointerDown={horn ? startHoldHonk : undefined}
              onPointerUp={horn ? cancelHoldHonk : undefined}
              onPointerLeave={horn ? cancelHoldHonk : undefined}
              onPointerCancel={horn ? cancelHoldHonk : undefined}
              tabIndex={horn ? 0 : -1}
              aria-hidden={horn ? undefined : true}
              aria-label={horn ? t("dashboard.road.car") : undefined}
              className="pointer-events-auto absolute left-0 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
            >
              {driving && [0, 1, 2, 3, 4].map(i => (
                <span key={i} aria-hidden="true" className="exhaust-puff left-0 top-[24px] sm:top-[35px]" style={{ animationDelay: `${i * 0.15}s` }} />
              ))}
              <Hatchback driving={driving} active={active} />
            </button>
          </div>
        </div>
      </div>

      <div aria-hidden="true" className="relative mx-9 mt-2 h-7 text-sm font-extrabold tabular-nums text-muted-foreground sm:mx-16 sm:text-base">
        {AXIS.map(mark => <span key={mark} className="absolute -translate-x-1/2" style={{ left: `${mark}%` }}>{mark}</span>)}
      </div>
    </section>
  );
}

/** Where the two wheels sit on the body, as a share of the car's box. */
const WHEELS = [
  { left: "5.44%", top: "63.89%", width: "16.3%" },
  { left: "75.31%", top: "63.6%", width: "16.3%" },
];

/**
 * A yellow Perodua Myvi scaled down on narrow phone widths (68px on phones vs 112px on desktop)
 * so the journey road reads as a real stretch ahead instead of looking already at the finish (F19).
 */
function Hatchback({ driving, active }: { driving: boolean; active: boolean }) {
  return (
    <span aria-hidden="true" className={cn("relative block aspect-[480/217] w-[68px] sm:w-[92px] md:w-[112px]", active && "car-idle")}>
      <span className={cn("absolute inset-0", driving && "car-launch")}>
        <img src={myviBody} alt="" draggable={false} className="absolute inset-0 h-full w-full" />
        {WHEELS.map(place => (
          <img key={place.left} src={myviWheel} alt="" draggable={false} className={cn("car-wheel absolute", driving && "car-wheel-spin")} style={place} />
        ))}
      </span>
    </span>
  );
}
