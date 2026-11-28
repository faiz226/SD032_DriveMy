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

// Car cruises across the first ~1/3 of the 640px road before spotting the hazard and braking (F17).
const ROAD_W = 640;
const CAR_W = 74;
const CRUISE_X0 = 10;
const HAZARD_NOSE_X = 212; // ~1/3 of ROAD_W (640 / 3 ≈ 213)
const PX_PER_M = 1.92; // fits up to ~205 m stopping distance cleanly in the remaining 2/3

interface StoppingSceneProps {
  lang: Lang;
  speedKmh: number;
  thinkingMeters: number;
  brakingMeters: number;
  wet: boolean;
}

/**
 * The car cruises smoothly across the first third of the road at the chosen speed, spots the hazard at
 * the 1/3 marker, continues at speed through the thinking distance, then brakes to a smooth stop.
 * Reduced motion shows the finished picture with no movement.
 */
export function StoppingScene({ lang, speedKmh, thinkingMeters, brakingMeters, wet }: StoppingSceneProps) {
  const reduce = useReducedMotion();
  const [run, setRun] = useState(0);
  const mps = speedKmh / 3.6;

  // Phase 1: approach cruise (~1/3 road) at chosen speed (clamped to a crisp readable visual pace)
  const xCruiseEnd = HAZARD_NOSE_X - CAR_W;
  const tCruise = Math.max(0.55, Math.min(1.05, 58 / Math.max(30, speedKmh)));
  const tThink = thinkingMeters / mps;
  const tBrake = (2 * brakingMeters) / mps; // constant slowing: distance = speed x time / 2
  const total = tCruise + tThink + tBrake;

  const xThink = xCruiseEnd + thinkingMeters * PX_PER_M;
  const xStop = Math.min(ROAD_W - CAR_W - 8, xCruiseEnd + (thinkingMeters + brakingMeters) * PX_PER_M);
  const stopNoseX = xStop + CAR_W;

  const t1 = tCruise / total;
  const t2 = (tCruise + tThink) / total;

  const label =
    lang === "en"
      ? `A car cruising at ${speedKmh} km/h on a ${wet ? "wet" : "dry"} road spots a hazard a third of the way down: ${thinkingMeters} metres thinking distance, ${brakingMeters} metres braking distance, ${thinkingMeters + brakingMeters} metres to stop.`
      : `Kereta pada ${speedKmh} km/j di jalan ${wet ? "basah" : "kering"} mengesan bahaya selepas satu pertiga jalan: jarak berfikir ${thinkingMeters} meter, jarak membrek ${brakingMeters} meter, ${thinkingMeters + brakingMeters} meter untuk berhenti.`;
  const playing = run > 0 && !reduce;

  return (
    <div className="space-y-2.5">
      <svg viewBox={`0 0 ${ROAD_W} 126`} role="img" aria-label={label} className="w-full overflow-hidden rounded-xl border border-border bg-muted/30">
        <rect x="0" y="66" width={ROAD_W} height="48" className={wet ? "fill-info/30" : "fill-muted"} />
        <path d={`M0 90 H${ROAD_W}`} className="stroke-background" strokeWidth="2" strokeDasharray="14 12" />
        {wet &&
          [55, 150, 265, 385, 505, 590].map((x) => <path key={x} d={`M${x} 74 q4 7 0 10 q-4 -3 0 -10`} className="fill-info/60" />)}

        {/* Approach cruise zone (first 1/3) */}
        <rect x={CRUISE_X0} y="97" width={HAZARD_NOSE_X - CRUISE_X0} height="8" rx="3" className="fill-muted-foreground/30" />
        <text x={(CRUISE_X0 + HAZARD_NOSE_X) / 2} y="56" textAnchor="middle" fontSize="10" fontWeight="700" className="fill-muted-foreground">
          {lang === "en" ? "Cruising" : "Memandu"}
        </text>

        {/* Hazard spotted marker at ~1/3 of road */}
        <line x1={HAZARD_NOSE_X} y1="42" x2={HAZARD_NOSE_X} y2="112" className="stroke-brand-ink" strokeWidth="1.75" strokeDasharray="4 3" />
        <g transform={`translate(${HAZARD_NOSE_X} 29)`}>
          <path d="M0 -11 L10 7 H-10 Z" className="fill-brand stroke-foreground" strokeWidth="1.4" strokeLinejoin="round" />
          <text x="0" y="4.5" textAnchor="middle" fontSize="10" fontWeight="900" className="fill-brand-foreground">!</text>
        </g>

        {/* Thinking & braking bars starting from the 1/3 hazard marker */}
        <rect x={HAZARD_NOSE_X} y="96" width={thinkingMeters * PX_PER_M} height="10" rx="3" className="fill-brand" />
        <rect x={HAZARD_NOSE_X + thinkingMeters * PX_PER_M} y="96" width={Math.max(4, stopNoseX - (HAZARD_NOSE_X + thinkingMeters * PX_PER_M))} height="10" rx="3" className="fill-destructive" />

        {/* Finish flag at complete stop */}
        <g transform={`translate(${stopNoseX} 0)`}>
          <path d="M0 112 V48" className="stroke-foreground" strokeWidth="2" />
          <path d="M0 48 H18 L13 55 L18 62 H0" className="fill-foreground" />
        </g>

        <motion.g
          key={run}
          className="text-brand"
          initial={{ x: reduce ? xStop : CRUISE_X0 }}
          animate={{ x: playing ? [CRUISE_X0, xCruiseEnd, xThink, xStop] : reduce ? xStop : CRUISE_X0 }}
          transition={
            playing
              ? { duration: total, times: [0, t1, t2, 1], ease: ["linear", "linear", "easeOut"] }
              : { duration: 0 }
          }
        >
          <g transform={`translate(0 ${90 - AXIA_SIDE.wheels[0][1] * (CAR_W / 120) - AXIA_SIDE.wheels[0][2] * (CAR_W / 120)}) scale(${CAR_W / 120})`}>
            <CarSide braking={playing || reduce === true} />
          </g>
        </motion.g>
      </svg>
      {!reduce && (
        <button
          type="button"
          onClick={() => setRun((n) => n + 1)}
          className="tap-sm inline-flex items-center justify-center rounded-xl border border-border bg-background px-4 py-2 text-xs font-bold text-foreground transition-colors hover:bg-muted active:scale-[0.98] motion-reduce:active:scale-100 cursor-pointer"
        >
          {run === 0 ? (lang === "en" ? "Play" : "Main") : lang === "en" ? "Play again" : "Main semula"}
        </button>
      )}
    </div>
  );
}

const CAPTIONS: Record<string, { en: string[]; ms: string[]; altEn: string; altMs: string }> = {
  "drill-cito": {
    en: ["1 Mirror", "2 Signal", "3 Blind spot", "4 Move"],
    ms: ["1 Cermin", "2 Isyarat", "3 Titik buta", "4 Gerak"],
    altEn: "Top view: a car in the left lane checks its mirror, signals, checks the blind spot, then moves right to pass a lorry.",
    altMs: "Pandangan atas: sebuah kereta di lorong kiri memeriksa cermin, memberi isyarat, memeriksa titik buta, kemudian bergerak ke kanan untuk memotong sebuah lori.",
  },
  "drill-under-oversteer": {
    en: ["Slow down here", "Then take the bend"],
    ms: ["Perlahan di sini", "Kemudian ikut selekoh"],
    altEn: "Top view: a car on a straight road before a bend. The slowing zone is before the bend.",
    altMs: "Pandangan atas: sebuah kereta di jalan lurus sebelum selekoh. Zon memperlahankan kenderaan ialah sebelum selekoh.",
  },
  "drill-breakdown": {
    en: ["Hazard lights on", "Warning sign within 50 m behind"],
    ms: ["Lampu kecemasan dinyalakan", "Tanda amaran dalam 50 m di belakang"],
    altEn: "Top view: a car stopped on the shoulder with hazard lights on and a warning triangle within 50 metres behind it.",
    altMs: "Pandangan atas: sebuah kereta berhenti di bahu jalan dengan lampu kecemasan menyala dan segi tiga amaran dalam jarak 50 meter di belakangnya.",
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

/** Small top-down pictures for the three hazard drills. Malaysian left-hand traffic moving left to right: travel lane & shoulder are on the top edge, overtaking lane is on the bottom. */
export function HazardVisual({ id, lang }: { id: string; lang: Lang }) {
  const copy = CAPTIONS[id];
  if (!copy) return null;
  const labels = lang === "en" ? copy.en : copy.ms;
  return (
    <figure className="space-y-1.5">
      <svg viewBox="0 0 260 100" role="img" aria-label={lang === "en" ? copy.altEn : copy.altMs} className="w-full overflow-hidden rounded-xl border border-border bg-muted/30">
        {id === "drill-cito" && (
          <g>
            <rect y="12" width="260" height="76" className="fill-muted" />
            <path d="M0 50 H260" className="stroke-background" strokeWidth="2" strokeDasharray="12 10" />
            {/* Slower lorry in the left (top) lane going east */}
            <rect x="120" y="20" width="56" height="22" rx="3" className="fill-muted-foreground/60" />
            {/* Learner car starts in the left (top) lane, signals right (bottom edge), checks right blind spot, overtakes in the right (bottom) lane */}
            <TopCar x={30} y={23} indicatorSide="right" lampOn />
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
        {id === "drill-under-oversteer" && (
          <g>
            <path d="M0 64 H130 C190 64 200 64 214 32 C222 14 240 12 260 12" fill="none" className="stroke-muted" strokeWidth="38" />
            <path d="M0 64 H130 C190 64 200 64 214 32 C222 14 240 12 260 12" fill="none" className="stroke-background" strokeWidth="2" strokeDasharray="10 8" />
            {/* Slowing zone & car in the left (top) lane before entering the bend */}
            <rect x="46" y="42" width="94" height="24" rx="6" className="fill-warning/30 stroke-warning" strokeDasharray="4 3" />
            <TopCar x={54} y={46} />
            <path d="M96 54 h26 l-6 -5 m6 5 l-6 5" fill="none" className="stroke-foreground" strokeWidth="2" />
          </g>
        )}
        {id === "drill-breakdown" && (
          <g>
            {/* Emergency shoulder on the left (top) edge of an eastbound Malaysian expressway */}
            <rect y="24" width="260" height="62" className="fill-muted" />
            <rect y="24" width="260" height="16" className="fill-muted-foreground/25" />
            <path d="M0 40 H260" className="stroke-background" strokeWidth="2" />
            <path d="M0 63 H260" className="stroke-background" strokeWidth="2" strokeDasharray="12 10" />
            <TopCar x={166} y={24} bodyFill="#9E9C97" indicatorSide="both" lampOn />
            <path d="M40 38 L52 38 L46 27 Z" className="fill-destructive" />
            <path d="M46 15 H166" className="stroke-foreground" strokeWidth="1.5" />
            <path d="M46 11 v8 M166 11 v8" className="stroke-foreground" strokeWidth="1.5" />
            <text x="106" y="12" textAnchor="middle" fontSize="10" fontWeight="700" className="fill-foreground">
              50 m
            </text>
          </g>
        )}
      </svg>
      <figcaption className="flex flex-wrap gap-1.5 text-[0.8125rem] text-muted-foreground">
        {labels.map((t) => (
          <span key={t} className="rounded-md bg-muted px-2 py-0.5">
            {t}
          </span>
        ))}
      </figcaption>
    </figure>
  );
}
