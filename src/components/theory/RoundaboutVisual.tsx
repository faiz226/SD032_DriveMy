import { useEffect, useRef, useState } from "react";
import { useReducedMotion } from "motion/react";
import { Button } from "@/components/ui/button";
import { CheckCircle, XCircle } from "@/components/ui/icons";
import { TopViewCar } from "./TopViewCar";
import {
  APPROACH_LANE_X,
  ARM_HALF_WIDTH,
  CENTRE,
  EXIT_BADGE,
  EXIT_SPECS,
  ISLAND_RADIUS,
  RING_DIVIDER_RADIUS,
  RING_OUTER_RADIUS,
  START_Y,
  VIEWBOX,
  indicatorAt,
  routePath,
  type ApproachLane,
  type RoundaboutExit,
  type SignalAction,
} from "./roundabout";

type Lang = "en" | "bm";

interface RoundaboutVisualProps {
  lang: Lang;
  solved: Record<string, boolean>;
  onSolved: (exit: RoundaboutExit) => void;
}

const LANES: { id: ApproachLane; en: string; ms: string }[] = [
  { id: "left", en: "Left lane (outer)", ms: "Lorong kiri (luar)" },
  { id: "right", en: "Right lane (inner)", ms: "Lorong kanan (dalam)" },
];
const SIGNALS: { id: SignalAction; en: string; ms: string; shortEn: string; shortMs: string }[] = [
  { id: "left-entry", en: "Left on entry, keep it on", ms: "Kiri semasa masuk, kekalkan", shortEn: "Signal left on entry and keep it on", shortMs: "Isyarat kiri semasa masuk dan kekalkan" },
  { id: "none-entry-left-exit", en: "None, then left", ms: "Tiada, kemudian kiri", shortEn: "No signal on entry, then left past the exit before yours", shortMs: "Tiada isyarat semasa masuk, kemudian kiri selepas susur sebelum susur anda" },
  { id: "right-entry-left-exit", en: "Right, then left", ms: "Kanan, kemudian kiri", shortEn: "Signal right on entry, then left before your exit", shortMs: "Isyarat kanan semasa masuk, kemudian kiri sebelum keluar" },
];
const TRIP_MS = 3800;

/**
 * Interactive 4-lane Malaysian roundabout (left-hand traffic, clockwise circulation):
 * - Every arm has 2 same-direction approach lanes, a double-solid central divider, and 2 opposing lanes.
 * - The car starts centred in the left valid lane (never on the divider).
 * - Choosing a lane or route immediately animates a NEUTRAL preview (no green/red, ticks, score, or explanation).
 * - Feedback, verdict, and textbook route comparison appear ONLY after "Test my route" is clicked.
 */
export function RoundaboutVisual({ lang, solved, onSolved }: RoundaboutVisualProps) {
  const en = lang === "en";
  const reduce = useReducedMotion();
  const [exit, setExit] = useState<RoundaboutExit | null>(null);
  const [lane, setLane] = useState<ApproachLane | null>(null);
  const [signal, setSignal] = useState<SignalAction | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [run, setRun] = useState(0);
  const pathRef = useRef<SVGPathElement>(null);
  const carGroupRef = useRef<SVGGElement>(null);
  const [blink, setBlink] = useState(false);
  const [activeSide, setActiveSide] = useState<"left" | "right" | null>(null);

  const spec = EXIT_SPECS.find((item) => item.id === exit) ?? null;
  const driven = spec && lane ? routePath(spec.id, lane) : null;
  const textbook = spec ? routePath(spec.id, spec.correctLane) : null;
  const laneOk = !!spec && lane === spec.correctLane;
  const signalOk = !!spec && signal === spec.correctSignal;
  const right = laneOk && signalOk;

  // Position car in its valid lane center whenever idle (default: left approach lane).
  const parkedX = APPROACH_LANE_X[lane ?? "left"];

  // Animate car along the chosen route immediately on selection (neutral preview) and on submit (with indicators).
  useEffect(() => {
    const g = carGroupRef.current;
    if (!driven || !run) {
      if (g) {
        g.setAttribute("transform", `translate(${parkedX} ${START_Y}) rotate(-90) scale(0.95)`);
      }
      setBlink(false);
      setActiveSide(null);
      return;
    }

    const place = (share: number) => {
      const el = pathRef.current;
      const car = carGroupRef.current;
      if (!el || !car || typeof el.getTotalLength !== "function") return;
      const length = el.getTotalLength();
      const at = el.getPointAtLength(share * length);
      const ahead = el.getPointAtLength(Math.min(length, share * length + 1));
      const rot = (Math.atan2(ahead.y - at.y, ahead.x - at.x) * 180) / Math.PI;
      car.setAttribute("transform", `translate(${at.x.toFixed(2)} ${at.y.toFixed(2)}) rotate(${rot.toFixed(1)}) scale(0.95)`);
    };

    if (reduce) {
      setBlink(false);
      setActiveSide(null);
      const raf = requestAnimationFrame(() => place(1));
      return () => cancelAnimationFrame(raf);
    }

    let frame = 0;
    let lastBlink = false;
    let lastSide: "left" | "right" | null = null;
    const began = performance.now();
    const tick = (now: number) => {
      const share = Math.min(1, (now - began) / TRIP_MS);
      place(share);
      const nextSide = share < 1 ? indicatorAt(signal, share) : null;
      const nextBlink = share < 1 && Math.floor((now - began) / 330) % 2 === 0;
      if (nextSide !== lastSide) {
        lastSide = nextSide;
        setActiveSide(nextSide);
      }
      if (nextBlink !== lastBlink) {
        lastBlink = nextBlink;
        setBlink(nextBlink);
      }
      if (share < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [driven, run, reduce, signal, parkedX]);

  const chooseExit = (next: RoundaboutExit) => {
    setExit(next);
    setLane(null);
    setSignal(null);
    setSubmitted(false);
    setRun(0);
  };

  const chooseLane = (next: ApproachLane) => {
    setLane(next);
    setSubmitted(false);
    setRun((n) => n + 1);
  };

  const chooseSignal = (next: SignalAction) => {
    setSignal(next);
    setSubmitted(false);
    if (lane) setRun((n) => n + 1);
  };

  const submitRoute = () => {
    if (!spec || !lane || !signal) return;
    setSubmitted(true);
    setRun((n) => n + 1);
    if (lane === spec.correctLane && signal === spec.correctSignal) onSolved(spec.id);
  };

  const verdict = (() => {
    if (!submitted || !spec) return null;
    if (right) return { ok: true, line: en ? `Correct. ${spec.titleEn}.` : `Betul. ${spec.titleMs}.` };
    if (!laneOk) {
      return {
        ok: false,
        line: en
          ? `Wrong lane: use the ${spec.correctLane} lane for this exit.`
          : `Lorong salah: gunakan lorong ${spec.correctLane === "left" ? "kiri" : "kanan"} untuk susur ini.`,
      };
    }
    const wanted = SIGNALS.find((item) => item.id === spec.correctSignal)!;
    return { ok: false, line: en ? `Wrong signal: ${wanted.shortEn}.` : `Isyarat salah: ${wanted.shortMs}.` };
  })();

  const side = activeSide;
  const lampOn = !!side && blink;
  const xLeft = CENTRE.x - ARM_HALF_WIDTH;
  const wArm = ARM_HALF_WIDTH * 2;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm font-semibold text-foreground">
          {!spec
            ? en ? "Tap the exit you want." : "Ketik susur keluar yang anda mahu."
            : !lane
              ? en ? "Pick a lane." : "Pilih lorong."
              : !signal
                ? en ? "Pick your signals." : "Pilih isyarat anda."
                : !submitted
                  ? en ? "Submit to check your route." : "Hantar untuk semak laluan anda."
                  : en ? "Try another exit or adjust your choices." : "Cuba susur lain atau ubah pilihan anda."}
        </p>
        <span className="pill pill-neutral">
          {Object.keys(solved).length}/4 {en ? "exits mastered" : "susur dikuasai"}
        </span>
      </div>

      <div className="relative mx-auto w-full max-w-[320px] sm:max-w-[440px]">
        <svg
          viewBox={`0 0 ${VIEWBOX} ${VIEWBOX}`}
          className="h-auto w-full rounded-2xl border border-border bg-muted/40"
          role="group"
          aria-label={en ? "Roundabout with two approach lanes and two opposing lanes. Tap an exit." : "Bulatan dengan dua lorong masuk dan dua lorong bertentangan. Ketik satu susur keluar."}
        >
          {/* 4-lane carriageway arms (84 wide: 2 approach + median + 2 opposing) */}
          <rect x={xLeft} y={8} width={wArm} height={VIEWBOX - 16} fill="#2B2A27" />
          <rect x={8} y={xLeft} width={VIEWBOX - 16} height={wArm} fill="#2B2A27" />
          <circle cx={CENTRE.x} cy={CENTRE.y} r={RING_OUTER_RADIUS} fill="#2B2A27" />

          {/* Central double-solid dividers separating approach from opposing traffic */}
          <g stroke="#f6f6f3" strokeWidth="1.2" opacity="0.9">
            {/* South arm */}
            <line x1={138.2} y1={212} x2={138.2} y2={VIEWBOX - 8} />
            <line x1={141.8} y1={212} x2={141.8} y2={VIEWBOX - 8} />
            {/* North arm */}
            <line x1={138.2} y1={8} x2={138.2} y2={68} />
            <line x1={141.8} y1={8} x2={141.8} y2={68} />
            {/* West arm */}
            <line x1={8} y1={138.2} x2={68} y2={138.2} />
            <line x1={8} y1={141.8} x2={68} y2={141.8} />
            {/* East arm */}
            <line x1={212} y1={138.2} x2={VIEWBOX - 8} y2={138.2} />
            <line x1={212} y1={141.8} x2={VIEWBOX - 8} y2={141.8} />
          </g>

          {/* Dashed white lane dividers splitting each carriageway into 2 same-direction lanes */}
          <g stroke="#e8e7e2" strokeWidth="1.2" strokeDasharray="5 5" opacity="0.82">
            {/* South arm */}
            <line x1={118} y1={214} x2={118} y2={VIEWBOX - 8} />
            <line x1={162} y1={214} x2={162} y2={VIEWBOX - 8} />
            {/* North arm */}
            <line x1={118} y1={8} x2={118} y2={66} />
            <line x1={162} y1={8} x2={162} y2={66} />
            {/* West arm */}
            <line x1={8} y1={118} x2={66} y2={118} />
            <line x1={8} y1={162} x2={66} y2={162} />
            {/* East arm */}
            <line x1={214} y1={118} x2={VIEWBOX - 8} y2={118} />
            <line x1={214} y1={162} x2={VIEWBOX - 8} y2={162} />
          </g>

          {/* Give-way line across the South approach lanes */}
          <line x1={99} y1={213} x2={137} y2={213} stroke="#f6f6f3" strokeWidth="1.8" strokeDasharray="4 3" />

          {/* Two-lane circulatory ring divider */}
          <circle cx={CENTRE.x} cy={CENTRE.y} r={RING_DIVIDER_RADIUS} fill="none" stroke="#e8e7e2" strokeWidth="1.4" strokeDasharray="6 5" opacity="0.9" />

          {/* Centre island */}
          <circle cx={CENTRE.x} cy={CENTRE.y} r={ISLAND_RADIUS} fill="#15803d" stroke="#f6f6f3" strokeWidth="2.5" />

          {/* Subtle lane direction arrows on South approach */}
          <g stroke="#e8e7e2" strokeWidth="1.1" fill="none" strokeLinecap="round" strokeLinejoin="round" opacity="0.55">
            <path d="M 108 228 V 219 M 105 222 L 108 219 L 111 222" />
            <path d="M 128 228 V 219 M 125 222 L 128 219 L 131 222" />
          </g>

          {/* Neutral lane/route preview path BEFORE submission (never green/red/verdict!) */}
          {driven && !submitted && (
            <path
              ref={pathRef}
              data-route="preview"
              d={driven}
              fill="none"
              stroke="#cbd5e1"
              strokeWidth="3"
              strokeLinecap="round"
              strokeDasharray="6 5"
              opacity="0.88"
            />
          )}

          {/* Answer comparison routes ONLY AFTER explicit submission */}
          {submitted && textbook && (
            <path
              data-route="correct"
              d={textbook}
              fill="none"
              stroke={right ? "#22c55e" : "#eab308"}
              strokeWidth="4"
              strokeLinecap="round"
              strokeDasharray="7 5"
              opacity={laneOk ? 1 : 0.78}
            />
          )}
          {submitted && driven && (
            <path
              ref={pathRef}
              data-route="driven"
              d={driven}
              fill="none"
              stroke={laneOk ? "#f8fafc" : "#ef4444"}
              strokeWidth={laneOk ? "1.6" : "2.8"}
              strokeDasharray={laneOk ? undefined : "4 3"}
              opacity="0.92"
            />
          )}

          {/* Car always starts centred in a valid approach lane (never on the divider) */}
          <g
            ref={carGroupRef}
            data-car-x={parkedX}
            data-car-y={START_Y}
            transform={`translate(${parkedX} ${START_Y}) rotate(-90) scale(0.95)`}
          >
            <TopViewCar indicatorSide={side} lampOn={lampOn} bodyFill="#F3B81D" />
          </g>

          {/* "YOU" / "ANDA" label safely below the valid approach lanes */}
          <text x={118} y={263} textAnchor="middle" fill="#f6f6f3" fontSize="9.5" fontWeight="800">
            {en ? "YOU" : "ANDA"}
          </text>

          {/* Tap targets: one numbered badge on each exit (neutral styling before submission) */}
          {EXIT_SPECS.map((item) => {
            const at = EXIT_BADGE[item.id];
            const active = exit === item.id;
            const done = !!solved[item.id];
            const fill = active ? "#F3B81D" : done && submitted ? "#16a34a" : "#f8fafc";
            const textFill = done && submitted && !active ? "#fff" : "#0f172a";
            return (
              <g
                key={item.id}
                role="button"
                tabIndex={0}
                aria-pressed={active}
                aria-label={en ? `Exit ${item.order}: ${item.titleEn}` : `Susur ${item.order}: ${item.titleMs}`}
                className="cursor-pointer outline-none [&:focus-visible>circle]:stroke-[#F3B81D] [&:focus-visible>circle]:stroke-[3]"
                onClick={() => chooseExit(item.id)}
                onKeyDown={(event) => {
                  if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault();
                    chooseExit(item.id);
                  }
                }}
              >
                <circle cx={at.x} cy={at.y} r="14" fill={fill} stroke="#0f172a" strokeWidth="2" />
                <text x={at.x} y={at.y + 4.5} textAnchor="middle" fontSize="13" fontWeight="800" fill={textFill}>
                  {item.order}
                </text>
              </g>
            );
          })}
        </svg>

        {/* Verdict banner appears ONLY after explicit submission */}
        {verdict && (
          <div
            role="status"
            className={`mt-2 flex items-center gap-2 rounded-xl border p-3 text-xs font-bold ${
              verdict.ok
                ? "border-success/60 bg-success/15 text-foreground"
                : "border-destructive/60 bg-destructive/15 text-foreground"
            }`}
          >
            {verdict.ok ? (
              <CheckCircle size={18} className="shrink-0 text-success" aria-hidden="true" />
            ) : (
              <XCircle size={18} className="shrink-0 text-destructive" aria-hidden="true" />
            )}
            <span>{verdict.line}</span>
          </div>
        )}
      </div>

      {spec && (
        <div className="space-y-3">
          <div role="group" aria-label={en ? "Lane" : "Lorong"} className="grid grid-cols-2 gap-2">
            {LANES.map((item) => (
              <button
                key={item.id}
                type="button"
                aria-pressed={lane === item.id}
                onClick={() => chooseLane(item.id)}
                className={`tile min-h-11 cursor-pointer px-3.5 py-2.5 text-left text-sm font-bold ${lane === item.id ? "tile-selected" : ""}`}
              >
                {en ? item.en : item.ms}
              </button>
            ))}
          </div>
          <div role="group" aria-label={en ? "Signals" : "Isyarat"} className="grid gap-2 sm:grid-cols-3">
            {SIGNALS.map((item) => (
              <button
                key={item.id}
                type="button"
                aria-pressed={signal === item.id}
                onClick={() => chooseSignal(item.id)}
                className={`tile min-h-11 cursor-pointer px-3.5 py-2.5 text-left text-sm font-bold ${signal === item.id ? "tile-selected" : ""}`}
              >
                {en ? item.en : item.ms}
              </button>
            ))}
          </div>
          <Button type="button" onClick={submitRoute} disabled={!lane || !signal} className="w-full sm:w-auto">
            {en ? "Test my route" : "Uji laluan saya"}
          </Button>
          {submitted && spec && (
            <p className="text-xs leading-relaxed text-muted-foreground">{en ? spec.ruleEn : spec.ruleMs}</p>
          )}
        </div>
      )}
    </div>
  );
}
