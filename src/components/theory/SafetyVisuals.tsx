import { useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { AXIA_SIDE } from "./axiaSide";
import { TopViewCar } from "./TopViewCar";

type Lang = "en" | "bm";

/** The Axia's flat side view, traced from the owner's photo (see axiaSide.ts). Faces right. */
function CarSide({ braking = false }: { braking?: boolean }) {
  return (
    <g>
      <path d={AXIA_SIDE.body} fill="currentColor" />
      {AXIA_SIDE.windows.map((d) => <path key={d} d={d} className="fill-background" opacity="0.85" />)}
      {/* Tail brake lamp flares red during braking */}
      {braking && (
        <g>
          <circle cx="9" cy="41" r="7" fill="#E11D48" opacity="0.38" />
          <rect x="6" y="37" width="4.5" height="8" rx="2" fill="#EF4444" />
        </g>
      )}
      {AXIA_SIDE.wheels.map(([cx, cy, r]) => (
        <g key={cx}>
          <circle cx={cx} cy={cy} r={r} className="fill-foreground" />
          <circle cx={cx} cy={cy} r={r * 0.45} className="fill-background" />
        </g>
      ))}
    </g>
  );
}

// Fixed 0–200 m stopping scale after the hazard marker (fits 100 km/h wet = 196 m with zero clamping distortion).
export const STOPPING_ROAD_W = 640;
export const STOPPING_MAX_M = 200;
export const STOPPING_CAR_W = 54;
export const STOPPING_CRUISE_X0 = 10;
export const STOPPING_HAZARD_X = 96;
export const STOPPING_PX_PER_M = 520 / STOPPING_MAX_M; // 2.6 px/m

export interface StoppingLayout {
  xCruiseEnd: number;
  xThink: number;
  xStop: number;
  stopNoseX: number;
  thinkingWidthPx: number;
  brakingWidthPx: number;
  totalWidthPx: number;
  tCruise: number;
  tThink: number;
  tBrake: number;
  totalDuration: number;
  t1: number;
  t2: number;
}

/**
 * Pure proportional layout & physics timing for the stopping-distance scene (H01).
 * Both bar widths and animation duration scale directly with speed (20–100 km/h) and dry/wet road.
 */
export function computeStoppingLayout({
  speedKmh,
  thinkingMeters,
  brakingMeters,
}: {
  speedKmh: number;
  thinkingMeters: number;
  brakingMeters: number;
  wet?: boolean;
}): StoppingLayout {
  const xCruiseEnd = STOPPING_HAZARD_X - STOPPING_CAR_W;
  const thinkingWidthPx = +(thinkingMeters * STOPPING_PX_PER_M).toFixed(2);
  const brakingWidthPx = +(brakingMeters * STOPPING_PX_PER_M).toFixed(2);
  const totalWidthPx = +(thinkingWidthPx + brakingWidthPx).toFixed(2);
  const stopNoseX = +(STOPPING_HAZARD_X + totalWidthPx).toFixed(2);
  const xThink = +(xCruiseEnd + thinkingWidthPx).toFixed(2);
  const xStop = +(stopNoseX - STOPPING_CAR_W).toFixed(2);

  const mps = Math.max(1, speedKmh / 3.6);
  // Faster speed covers the short approach faster, while stopping time grows cleanly with speed & wet braking.
  const tCruise = +Math.max(0.22, Math.min(0.6, 26 / Math.max(20, speedKmh))).toFixed(3);
  const tThink = +((thinkingMeters / mps) * 0.42).toFixed(3);
  const tBrake = +(((2 * brakingMeters) / mps) * 0.34).toFixed(3);
  const totalDuration = +(tCruise + tThink + tBrake).toFixed(3);
  const t1 = +(tCruise / totalDuration).toFixed(4);
  const t2 = +((tCruise + tThink) / totalDuration).toFixed(4);

  return {
    xCruiseEnd,
    xThink,
    xStop,
    stopNoseX,
    thinkingWidthPx,
    brakingWidthPx,
    totalWidthPx,
    tCruise,
    tThink,
    tBrake,
    totalDuration,
    t1,
    t2,
  };
}

interface StoppingSceneProps {
  lang: Lang;
  speedKmh: number;
  thinkingMeters: number;
  brakingMeters: number;
  wet: boolean;
}

const SCALE_TICKS = [0, 50, 100, 150, 200];

/**
 * Proportional stopping-distance illustration on a fixed 0–200 m scale.
 * Bars, car stop position, finish flag, and animation duration all scale directly with speed and wet/dry state.
 */
export function StoppingScene({ lang, speedKmh, thinkingMeters, brakingMeters, wet }: StoppingSceneProps) {
  const reduce = useReducedMotion();
  const [run, setRun] = useState(0);

  const layout = computeStoppingLayout({ speedKmh, thinkingMeters, brakingMeters, wet });
  const totalMeters = thinkingMeters + brakingMeters;
  const playing = run > 0 && !reduce;

  const label =
    lang === "en"
      ? `A car at ${speedKmh} km/h on a ${wet ? "wet" : "dry"} road spots a hazard: ${thinkingMeters} metres thinking distance, ${brakingMeters} metres braking distance, ${totalMeters} metres to stop.`
      : `Kereta pada ${speedKmh} km/j di jalan ${wet ? "basah" : "kering"} mengesan bahaya: jarak berfikir ${thinkingMeters} meter, jarak membrek ${brakingMeters} meter, ${totalMeters} meter untuk berhenti.`;

  const carScale = STOPPING_CAR_W / 120;
  const carY = 88 - AXIA_SIDE.wheels[0][1] * carScale - AXIA_SIDE.wheels[0][2] * carScale;

  return (
    <div className="space-y-2.5">
      <svg
        viewBox={`0 0 ${STOPPING_ROAD_W} 134`}
        role="img"
        aria-label={label}
        data-duration={layout.totalDuration}
        className="w-full overflow-hidden rounded-xl border border-border bg-muted/30"
      >
        <rect x="0" y="64" width={STOPPING_ROAD_W} height="48" className={wet ? "fill-info/30" : "fill-muted"} />
        <path d={`M0 88 H${STOPPING_ROAD_W}`} className="stroke-background" strokeWidth="2" strokeDasharray="14 12" />
        {wet &&
          [48, 138, 240, 355, 470, 575].map((x) => (
            <path key={x} d={`M${x} 72 q4 7 0 10 q-4 -3 0 -10`} className="fill-info/60" />
          ))}

        {/* Fixed 0–200 m distance scale ticks */}
        {SCALE_TICKS.map((m) => {
          const x = +(STOPPING_HAZARD_X + m * STOPPING_PX_PER_M).toFixed(1);
          return (
            <g key={m} aria-hidden="true">
              <line x1={x} y1="112" x2={x} y2="117" className="stroke-muted-foreground/60" strokeWidth="1" />
              <text x={x} y="128" textAnchor="middle" fontSize="9" fontWeight="600" className="fill-muted-foreground">
                {m} m
              </text>
            </g>
          );
        })}

        {/* Approach cruise zone */}
        <rect x={STOPPING_CRUISE_X0} y="95" width={STOPPING_HAZARD_X - STOPPING_CRUISE_X0} height="8" rx="3" className="fill-muted-foreground/30" />
        <text x={(STOPPING_CRUISE_X0 + STOPPING_HAZARD_X) / 2} y="54" textAnchor="middle" fontSize="9.5" fontWeight="700" className="fill-muted-foreground">
          {lang === "en" ? "Cruise" : "Laju"}
        </text>

        {/* Hazard spotted marker */}
        <line x1={STOPPING_HAZARD_X} y1="40" x2={STOPPING_HAZARD_X} y2="110" className="stroke-brand-ink" strokeWidth="1.75" strokeDasharray="4 3" />
        <g transform={`translate(${STOPPING_HAZARD_X} 27)`}>
          <path d="M0 -11 L10 7 H-10 Z" className="fill-brand stroke-foreground" strokeWidth="1.4" strokeLinejoin="round" />
          <text x="0" y="4.5" textAnchor="middle" fontSize="10" fontWeight="900" className="fill-brand-foreground">!</text>
        </g>

        {/* Exact proportional thinking & braking bars */}
        <rect
          data-bar="thinking"
          x={STOPPING_HAZARD_X}
          y="94"
          width={layout.thinkingWidthPx}
          height="10"
          rx="3"
          className="fill-brand"
        />
        <rect
          data-bar="braking"
          x={+(STOPPING_HAZARD_X + layout.thinkingWidthPx).toFixed(2)}
          y="94"
          width={layout.brakingWidthPx}
          height="10"
          rx="3"
          className="fill-destructive"
        />

        {/* Finish flag & live metre badge at exact stop point */}
        <g data-stop-flag="true" transform={`translate(${layout.stopNoseX} 0)`}>
          <path d="M0 110 V46" className="stroke-foreground" strokeWidth="2" />
          <path d="M0 46 H16 L11.5 52 L16 58 H0" className="fill-foreground" />
          <text
            x={layout.stopNoseX > 575 ? -6 : 6}
            y="41"
            textAnchor={layout.stopNoseX > 575 ? "end" : "start"}
            fontSize="10"
            fontWeight="800"
            className="fill-foreground"
          >
            {totalMeters} m
          </text>
        </g>

        <motion.g
          key={`${speedKmh}-${wet}-${run}`}
          className="text-brand"
          initial={{ x: playing ? STOPPING_CRUISE_X0 : layout.xStop }}
          animate={{
            x: playing ? [STOPPING_CRUISE_X0, layout.xCruiseEnd, layout.xThink, layout.xStop] : layout.xStop,
          }}
          transition={
            playing
              ? { duration: layout.totalDuration, times: [0, layout.t1, layout.t2, 1], ease: ["linear", "linear", "easeOut"] }
              : { duration: 0 }
          }
        >
          <g transform={`translate(0 ${carY}) scale(${carScale})`}>
            <CarSide braking={!playing || run > 0} />
          </g>
        </motion.g>
      </svg>
      {!reduce && (
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setRun((n) => n + 1)}
            className="tap-sm inline-flex items-center justify-center rounded-xl border border-border bg-background px-4 py-2 text-xs font-bold text-foreground transition-colors hover:bg-muted active:scale-[0.98] motion-reduce:active:scale-100 cursor-pointer"
          >
            {run === 0 ? (lang === "en" ? "Play" : "Main") : lang === "en" ? "Play again" : "Main semula"}
          </button>
          <span className="type-figure text-xs text-muted-foreground tabular-nums">
            {speedKmh} km/h · {wet ? (lang === "en" ? "Wet" : "Basah") : lang === "en" ? "Dry" : "Kering"} · {layout.totalDuration.toFixed(1)}s
          </span>
        </div>
      )}
    </div>
  );
}

const CAPTIONS: Record<string, { en: string[]; ms: string[]; altEn: string; altMs: string; neutralAltEn: string; neutralAltMs: string }> = {
  "drill-cito": {
    en: ["1 Mirror", "2 Signal", "3 Blind spot", "4 Move"],
    ms: ["1 Cermin", "2 Isyarat", "3 Titik buta", "4 Gerak"],
    altEn: "Top view: a car in the left lane checks its mirror, signals, checks the blind spot, then moves right to pass a lorry.",
    altMs: "Pandangan atas: sebuah kereta di lorong kiri memeriksa cermin, memberi isyarat, memeriksa titik buta, kemudian bergerak ke kanan untuk memotong sebuah lori.",
    neutralAltEn: "Top view: a car driving behind a slower lorry in the left lane.",
    neutralAltMs: "Pandangan atas: sebuah kereta memandu di belakang lori yang perlahan di lorong kiri.",
  },
  "drill-under-oversteer": {
    en: ["Slow down here", "Then take the bend"],
    ms: ["Perlahan di sini", "Kemudian ikut selekoh"],
    altEn: "Top view: a car on a straight road before a bend. The slowing zone is before the bend.",
    altMs: "Pandangan atas: sebuah kereta di jalan lurus sebelum selekoh. Zon memperlahankan kenderaan ialah sebelum selekoh.",
    neutralAltEn: "Top view: a car approaching a bend on a wet road.",
    neutralAltMs: "Pandangan atas: sebuah kereta menghampiri selekoh di jalan basah.",
  },
  "drill-breakdown": {
    en: ["Hazard lights on", "Warning sign within 50 m behind"],
    ms: ["Lampu kecemasan dinyalakan", "Tanda amaran dalam 50 m di belakang"],
    altEn: "Top view: a car stopped on the shoulder with hazard lights on and a warning triangle within 50 metres behind it.",
    altMs: "Pandangan atas: sebuah kereta berhenti di bahu jalan dengan lampu kecemasan menyala dan segi tiga amaran dalam jarak 50 meter di belakangnya.",
    neutralAltEn: "Top view: a car stopped on the expressway emergency shoulder.",
    neutralAltMs: "Pandangan atas: sebuah kereta berhenti di lorong kecemasan lebuh raya.",
  },
};

function TopCar({
  x,
  y,
  bodyFill = "#F3B81D",
  indicatorSide = null,
  lampOn = false,
}: {
  x: number;
  y: number;
  bodyFill?: string;
  indicatorSide?: "left" | "right" | "both" | null;
  lampOn?: boolean;
}) {
  return (
    <g transform={`translate(${x + 17} ${y + 8}) scale(1.38)`}>
      <TopViewCar bodyFill={bodyFill} indicatorSide={indicatorSide} lampOn={lampOn} />
    </g>
  );
}

const CITO_BADGES: [number, number][] = [
  [14, 15],
  [16, 48],
  [70, 57],
  [174, 83],
];

/**
 * Small top-down pictures for the three hazard drills.
 * Answer overlays (numbered CITO sequence, slowing zone box, 50 m triangle measurement) stay hidden until `revealed` is true (H02).
 */
export function HazardVisual({ id, lang, revealed = false }: { id: string; lang: Lang; revealed?: boolean }) {
  const copy = CAPTIONS[id];
  if (!copy) return null;
  const labels = lang === "en" ? copy.en : copy.ms;
  const ariaLabel = revealed ? (lang === "en" ? copy.altEn : copy.altMs) : lang === "en" ? copy.neutralAltEn : copy.neutralAltMs;

  return (
    <figure className="space-y-1.5">
      <svg viewBox="0 0 260 100" role="img" aria-label={ariaLabel} className="w-full overflow-hidden rounded-xl border border-border bg-muted/30">
        {id === "drill-cito" && (
          <g>
            <rect y="12" width="260" height="76" className="fill-muted" />
            <path d="M0 50 H260" className="stroke-background" strokeWidth="2" strokeDasharray="12 10" />
            <rect x="120" y="20" width="56" height="22" rx="3" className="fill-muted-foreground/60" />
            <TopCar x={30} y={23} indicatorSide={revealed ? "right" : null} lampOn={revealed} />
            {revealed && (
              <g>
                <path d="M66 31 C100 31 104 69 150 69 H200" fill="none" className="stroke-brand" strokeWidth="2.5" strokeDasharray="6 5" />
                <path d="M200 69 l-7 -5 v10z" className="fill-brand" />
                <path d="M44 40 L30 65 L62 61 Z" className="fill-info/25 stroke-info" strokeDasharray="3 3" />
                {CITO_BADGES.map(([cx, cy], i) => (
                  <g key={i}>
                    <circle cx={cx} cy={cy} r="8" className="fill-foreground" />
                    <text x={cx} y={cy + 4} textAnchor="middle" fontSize="11" fontWeight="700" className="fill-background">
                      {i + 1}
                    </text>
                  </g>
                ))}
              </g>
            )}
          </g>
        )}
        {id === "drill-under-oversteer" && (
          <g>
            <path d="M0 64 H130 C190 64 200 64 214 32 C222 14 240 12 260 12" fill="none" className="stroke-muted" strokeWidth="38" />
            <path d="M0 64 H130 C190 64 200 64 214 32 C222 14 240 12 260 12" fill="none" className="stroke-background" strokeWidth="2" strokeDasharray="10 8" />
            {revealed && (
              <rect x="46" y="42" width="94" height="24" rx="6" className="fill-warning/30 stroke-warning" strokeDasharray="4 3" />
            )}
            <TopCar x={54} y={46} />
            <path d="M96 54 h26 l-6 -5 m6 5 l-6 5" fill="none" className="stroke-foreground" strokeWidth="2" />
          </g>
        )}
        {id === "drill-breakdown" && (
          <g>
            <rect y="24" width="260" height="62" className="fill-muted" />
            <rect y="24" width="260" height="16" className="fill-muted-foreground/25" />
            <path d="M0 40 H260" className="stroke-background" strokeWidth="2" />
            <path d="M0 63 H260" className="stroke-background" strokeWidth="2" strokeDasharray="12 10" />
            <TopCar x={166} y={24} bodyFill="#9E9C97" indicatorSide="both" lampOn />
            {revealed && (
              <g>
                <path d="M40 38 L52 38 L46 27 Z" className="fill-destructive" />
                <path d="M46 15 H166" className="stroke-foreground" strokeWidth="1.5" />
                <path d="M46 11 v8 M166 11 v8" className="stroke-foreground" strokeWidth="1.5" />
                <text x="106" y="12" textAnchor="middle" fontSize="10" fontWeight="700" className="fill-foreground">
                  50 m
                </text>
              </g>
            )}
          </g>
        )}
      </svg>
      {revealed && (
        <figcaption className="flex flex-wrap gap-1.5 text-[0.8125rem] text-muted-foreground">
          {labels.map((t) => (
            <span key={t} className="rounded-md bg-muted px-2 py-0.5">
              {t}
            </span>
          ))}
        </figcaption>
      )}
    </figure>
  );
}
