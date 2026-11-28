import { Link } from "react-router-dom";
import type { Icon } from "@/components/ui/icons";
import { Check, Clock } from "@/components/ui/icons";
import { Pill, type PillTone } from "@/components/ui/surface";
import { useLanguage } from "@/hooks/useLanguage";
import { useMediaQuery } from "@/hooks/useMediaQuery";
import type { LearningState } from "@/lib/dashboard/model";
import { cn } from "@/lib/utils";

export interface Lane {
  /** Short word on the overhead lane board, e.g. "KPP 01". */
  sign: string;
  title: string;
  description: string;
  to: string;
  state: LearningState;
  /** A reference module rather than something to complete. */
  info?: boolean;
}

/** Lane boards take the look of a Malaysian plaza's payment lanes, without their brands. */
type Board = "blue" | "yellow" | "white";
const BOARDS: Board[] = ["blue", "yellow", "white"];

/**
 * A Malaysian toll plaza: green tiled roof with a white gable, a dark fascia
 * carrying the plaza's name, and one lane per module. Each lane has its pipe
 * frame with the class sign, lane light and lane board; the red and white
 * height-limit bar across the entrance; the booth's notice board; and the toll
 * barrier, which lifts as you drive in (hover, focus or tap). The approach road
 * runs toward the viewer in perspective. On a phone the whole plaza fits the
 * screen: a compact canopy, narrow lanes, and the booth cards stacked beneath.
 */
export function TollPlaza({ name, lanes, firstLane }: { name: string; lanes: Lane[]; firstLane: number }) {
  // Full 3-booth interactive plaza at lg+ (1024px+); compact aligned canopy + full-width booth cards below 1024px
  // so no booth label ever wraps or cramps between 360px and 1023px (Finding 10).
  const wide = useMediaQuery("(min-width: 1024px)", true);
  return (
    <div className="relative">
      <PlazaRoof name={name} />
      <div className="overflow-hidden rounded-b-3xl border-x border-b border-border">
        {wide ? (
          <div className="relative grid grid-cols-3 bg-[#1F1E1B]">
            {lanes.map((lane, index) => (
              <TollLane key={lane.to + lane.title} lane={lane} number={firstLane + index} board={BOARDS[index % BOARDS.length]} first={index === 0} />
            ))}
          </div>
        ) : (
          <PhoneLanes lanes={lanes} firstLane={firstLane} />
        )}
        <ApproachRoad lanes={lanes.length} />
      </div>
    </div>
  );
}

/** How a lane reads: its state, or "info" for a reference module that is still open. */
function laneKind(lane: Lane): LearningState | "info" {
  return lane.info && lane.state === "open" ? "info" : lane.state;
}

/** The state chip: a check for a finished lane and a clock for one in progress, plain words otherwise. */
function laneChip(kind: LearningState | "info", t: ReturnType<typeof useLanguage>["t"]): { tone: PillTone; label: string; icon?: Icon } {
  return kind === "done" ? { tone: "success", label: t("dashboard.exits.state.done"), icon: Check }
    : kind === "progress" ? { tone: "brand", label: t("dashboard.exits.state.progress"), icon: Clock }
      : kind === "info" ? { tone: "neutral", label: t("dashboard.exits.state.info") }
        : { tone: "neutral", label: t("dashboard.exits.state.open") };
}

/** Below 1024px: equal-height unwrapped booth canopy above, full-width tappable lane cards beneath. */
function PhoneLanes({ lanes, firstLane }: { lanes: Lane[]; firstLane: number }) {
  const { t } = useLanguage();
  return (
    <div className="bg-[#1F1E1B] pb-3">
      <div aria-hidden="true" className="grid grid-cols-3 items-stretch gap-2 px-2.5 pt-4 sm:gap-3 sm:px-4">
        {lanes.map((lane, index) => (
          <span key={lane.to + lane.title} className="relative flex flex-col">
            <span className="relative flex flex-1 flex-col justify-end rounded-t-xl border-[3px] border-b-0 border-[#eef2f4] px-1.5 pb-1.5 pt-4 sm:px-2.5 sm:pb-2 sm:pt-5">
              <LaneLight kind={laneKind(lane)} number={firstLane + index} />
              <LaneBoard board={BOARDS[index % BOARDS.length]} compact>{lane.sign}</LaneBoard>
            </span>
            <span className="mt-1.5 block h-2 shrink-0 bg-[repeating-linear-gradient(90deg,#fff_0_12px,oklch(var(--plate-red))_12px_24px)] shadow-[0_2px_4px_rgb(0_0_0/0.5)]" />
          </span>
        ))}
      </div>
      <ul className="mt-3 space-y-2 px-2.5 sm:px-4">
        {lanes.map((lane, index) => {
          const chip = laneChip(laneKind(lane), t);
          const ChipIcon = chip.icon;
          return (
            <li key={lane.to + lane.title}>
              <Link
                to={lane.to}
                className="flex min-h-[3.5rem] items-center gap-3 rounded-xl border border-border bg-card px-3 py-2.5 text-foreground no-underline outline-none transition-transform duration-150 active:scale-[0.99] motion-reduce:active:scale-100 focus-visible:ring-2 focus-visible:ring-brand"
              >
                <span aria-hidden="true" className="type-vms grid h-9 w-9 shrink-0 place-items-center rounded-md bg-[#11100E] text-sm text-vms">{String(firstLane + index).padStart(2, "0")}</span>
                <span className="min-w-0 flex-1">
                  <span className="line-clamp-2 block text-[0.9375rem] font-extrabold leading-tight">{lane.title}</span>
                  <span className="line-clamp-2 block text-xs leading-snug tabular-nums text-muted-foreground">{lane.description}</span>
                </span>
                <Pill tone={chip.tone} className="shrink-0">
                  {ChipIcon && <ChipIcon size={14} weight="bold" aria-hidden="true" />}{chip.label}
                </Pill>
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/** Roof, gable and fascia. Decorative; the plaza name is real text. */
function PlazaRoof({ name }: { name: string }) {
  const { t } = useLanguage();
  return (
    <div className="relative">
      <div aria-hidden="true" className="relative h-[3.75rem] md:h-[5.5rem]">
        {/* Tiled wings, narrowing toward the ridge. */}
        <div className="absolute inset-x-0 bottom-0 h-9 md:h-14 bg-[repeating-linear-gradient(180deg,#2f9461_0_9px,#1f6e46_9px_11px),repeating-linear-gradient(90deg,transparent_0_26px,rgb(0_0_0/0.12)_26px_28px)] [background-blend-mode:multiply] [clip-path:polygon(0_100%,4%_0,96%_0,100%_100%)]" />
        {/* The gable: white pediment, upturned eaves, a fan window. */}
        <svg viewBox="0 0 320 120" className="absolute bottom-0 left-1/2 h-[3.75rem] w-auto -translate-x-1/2 md:h-[5.5rem]" aria-hidden="true">
          <path d="M0 120 Q58 116 86 84 L160 6 L234 84 Q262 116 320 120 Z" fill="#f2f1ee" />
          <path d="M62 112 Q92 104 108 80 L160 26 L212 80 Q228 104 258 112 Z" fill="#262522" />
          <path d="M112 104 A48 48 0 0 1 208 104 Z" fill="#f2f1ee" opacity="0.92" />
          {[-70, -50, -30, -10, 10, 30, 50, 70].map(angle => (
            <line key={angle} x1="160" y1="104" x2={160 + 46 * Math.sin((angle * Math.PI) / 180)} y2={104 - 46 * Math.cos((angle * Math.PI) / 180)} stroke="#262522" strokeWidth="2" />
          ))}
        </svg>
      </div>
      {/* Fascia: a white trim, then the dark band with the plaza's name, which
          sits centred. */}
      <div aria-hidden="true" className="h-1.5 bg-[#e8e7e2] md:h-2" />
      <div className="flex h-9 items-center justify-center bg-[#181715] px-4 text-white md:h-11">
        <span className="flex items-baseline gap-2">
          <span className="text-sm font-semibold text-white/70">{t("dashboard.lanes.plaza")}</span>
          <span className="text-lg font-black tracking-[-0.01em]">{name}</span>
        </span>
      </div>
    </div>
  );
}

function TollLane({ lane, number, board, first }: { lane: Lane; number: number; board: Board; first: boolean }) {
  const { t } = useLanguage();
  const kind = laneKind(lane);
  const chip = laneChip(kind, t);
  const ChipIcon = chip.icon;

  return (
    <Link to={lane.to} className="group relative flex flex-col items-stretch px-5 pb-5 pt-5 text-white no-underline outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-white">
      {/* Island posts at the lane edges hold the height-limit bar. */}
      {first && <Island side="left" />}
      <Island side="right" />

      {/* White pipe frame over the lane, with the class sign and lane light. */}
      <span aria-hidden="true" className="relative mx-1 rounded-t-[1.25rem] border-[5px] border-b-0 border-[#eef2f4] px-3 pb-3 pt-7 shadow-[0_6px_14px_-8px_rgb(0_0_0/0.7)]">
        <ClassSign />
        <LaneLight kind={kind} number={number} />
        <LaneBoard board={board}>{lane.sign}</LaneBoard>
      </span>

      {/* Height limit at the entrance: a fixed red and white bar between the
          posts, with its round 2.1 m sign. It never moves. */}
      <span aria-hidden="true" className="relative -mx-5 my-2 block h-6">
        <span className="absolute inset-x-0 top-2 h-2.5 bg-[repeating-linear-gradient(90deg,#fff_0_16px,oklch(var(--plate-red))_16px_32px)] shadow-[0_2px_4px_rgb(0_0_0/0.5)]" />
        <span className="absolute right-7 top-0 grid h-7 w-7 place-items-center rounded-full border-[3px] border-plate-red bg-white text-[0.5625rem] font-black leading-none text-[#111] shadow-[0_2px_4px_rgb(0_0_0/0.5)]">2.1m</span>
      </span>

      {/* The booth's notice board: what this lane is and where it stands. It
          fills the lane so every barrier sits at the same height. */}
      <span className="relative z-10 mx-1 mt-1 flex flex-1 flex-col items-start rounded-xl border border-border bg-card p-3.5 text-foreground shadow-[0_10px_20px_-10px_rgb(0_0_0/0.45)] transition-transform duration-200 ease-out group-hover:-translate-y-0.5 group-active:scale-[0.99] group-focus-visible:ring-2 group-focus-visible:ring-brand motion-reduce:transition-none">
        <span className="block text-[1.0625rem] font-extrabold leading-tight tracking-[-0.01em]">{lane.title}</span>
        <span className="mb-3 mt-1 block text-sm leading-snug tabular-nums text-muted-foreground">{lane.description}</span>
        <Pill tone={chip.tone} className="mt-auto">
          {ChipIcon && <ChipIcon size={14} weight="bold" aria-hidden="true" />}{chip.label}
        </Pill>
      </span>

      {/* The toll barrier at the booth: a cabin on the right and an arm across
          the lane in front of everything, which swings upright as you drive in.
          Raised, it runs up the right edge, clear of the board's text. */}
      <span aria-hidden="true" className="relative z-20 mt-3 block h-10">
        <span className="absolute -right-3 bottom-0 h-10 w-7 rounded-t-md bg-[#b9c0c6] shadow-[0_2px_6px_rgb(0_0_0/0.5)]">
          <span className="absolute inset-x-1 top-1.5 h-3 rounded-sm bg-[#2b2a27]" />
        </span>
        <span className="absolute bottom-3 right-4 h-2.5 w-[min(calc(100%-1.5rem),15rem)] origin-[calc(100%-0.25rem)_50%] rounded-full bg-[repeating-linear-gradient(90deg,oklch(var(--plate-red))_0_14px,#fff_14px_28px)] shadow-[0_3px_6px_rgb(0_0_0/0.55)] transition-transform duration-500 [transition-timing-function:var(--ease-out)] group-hover:rotate-[84deg] group-focus-visible:rotate-[84deg] group-active:rotate-[84deg] motion-reduce:transition-none" />
      </span>
    </Link>
  );
}

/** The road in front of the plaza, drawn toward the viewer: stop line, lane lines that spread as they near, lane arrows. */
function ApproachRoad({ lanes }: { lanes: number }) {
  const W = 1200;
  const H = 150;
  const spread = 1.35;
  const xs = Array.from({ length: lanes + 1 }, (_, i) => (W / lanes) * i);
  const far = (x: number) => x;
  const near = (x: number) => W / 2 + (x - W / 2) * spread;
  return (
    <svg aria-hidden="true" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className="block h-14 w-full md:h-32">
      <rect width={W} height={H} fill="#181715" />
      <rect width={W} height="7" fill="#e8e7e2" opacity="0.85" />
      {xs.map((x, i) => {
        const edge = i === 0 || i === lanes;
        return (
          <line
            key={x}
            x1={far(x)} y1="7" x2={near(x)} y2={H}
            stroke={edge ? "#F2B705" : "#e8edf0"}
            strokeWidth="4"
            strokeDasharray={edge ? undefined : "18 16"}
            vectorEffect="non-scaling-stroke"
            opacity="0.85"
          />
        );
      })}
      {xs.slice(0, -1).map((x, i) => (
        <path key={x} d={laneArrow(far(x), far(xs[i + 1]), near(x), near(xs[i + 1]), H)} fill="#e8edf0" opacity="0.6" className="max-md:hidden" />
      ))}
    </svg>
  );
}

/**
 * A forward arrow painted flat on a lane, drawn in the road's perspective. Its tail is nearer the viewer than its tip,
 * and the lane narrows with distance, so the arrow narrows too and is squashed along the road. Corners go through
 * the lane's own edges (far and near x of each edge), which is why it stays inside the lane at any spread.
 */
function laneArrow(farL: number, farR: number, nearL: number, nearR: number, H: number) {
  const tTail = 0.86;
  const tTip = 0.3;
  // (across the lane from -1 to 1, along the arrow from tail 0 to tip 1)
  const shape: [number, number][] = [[-0.16, 0], [-0.16, 0.5], [-0.46, 0.5], [0, 1], [0.46, 0.5], [0.16, 0.5], [0.16, 0]];
  return shape.map(([u, w], k) => {
    const t = tTail + (tTip - tTail) * w;
    const left = farL + (nearL - farL) * t;
    const right = farR + (nearR - farR) * t;
    const x = (left + right) / 2 + (u * 0.6 * (right - left)) / 2;
    return `${k ? "L" : "M"}${x.toFixed(1)} ${(7 + t * (H - 7)).toFixed(1)}`;
  }).join("") + "Z";
}

/** The red "cars only" class sign at the top of each lane frame. */
function ClassSign() {
  return (
    <span className="absolute -top-[1.1rem] left-1/2 flex -translate-x-1/2 flex-col items-center rounded-[4px] border-2 border-white bg-plate-red px-2 pb-0.5 pt-1 shadow-[0_2px_6px_rgb(0_0_0/0.5)]">
      <svg width="30" height="12" viewBox="0 0 30 12" aria-hidden="true">
        <path d="M2 9V6.5L5 6l3-4h11l4 4 4 .6V9z" fill="#fff" />
        <circle cx="8" cy="9.5" r="2" className="fill-plate-red" stroke="#fff" strokeWidth="1.4" />
        <circle cx="22" cy="9.5" r="2" className="fill-plate-red" stroke="#fff" strokeWidth="1.4" />
      </svg>
      <span className="text-[0.5625rem] font-black leading-none tracking-[0.08em] text-white">SAHAJA</span>
    </span>
  );
}

/** The lane light: green when open or done, amber while in progress, with the lane number. */
function LaneLight({ kind, number }: { kind: LearningState | "info"; number: number }) {
  const amber = kind === "progress";
  return (
    <span className="absolute -right-1.5 -top-3 flex items-center gap-1.5 rounded-md bg-[#11100E] px-1.5 py-1 ring-1 ring-white/15">
      <span className="type-vms text-xs leading-none text-vms">{String(number).padStart(2, "0")}</span>
      <span className={cn(
        "grid h-4 w-4 place-items-center rounded-full",
        amber ? "bg-vms ring-1 ring-vms/40" : "bg-[#2bdc7a] ring-1 ring-[#2bdc7a]/40",
      )}>
        {kind === "done" && <Check size={10} strokeWidth={4} className="text-[#06351c]" />}
      </span>
    </span>
  );
}

/** The coloured board over the lane, styled after plaza payment boards (keeps highway sign font). */
function LaneBoard({ board, compact, children }: { board: Board; compact?: boolean; children: React.ReactNode }) {
  return (
    <span className={cn(
      "font-sign flex items-center justify-center rounded-md text-center shadow-[0_6px_12px_-6px_rgb(0_0_0/0.7)]",
      compact ? "h-11 px-1 sm:h-12 sm:px-2" : "min-h-[4.25rem] px-3",
      board === "blue" && "border-[3px] border-white bg-[#1f5fbf]",
      board === "yellow" && "border-[3px] border-[#1a1a1a] bg-[#f6c21a]",
      board === "white" && "border-[3px] border-[#d5dbe0] bg-white",
    )}>
      <span className={cn(
        "whitespace-nowrap font-black italic leading-none tracking-[-0.02em]",
        compact ? "text-[clamp(0.75rem,3.3vw,1rem)]" : "text-[1.625rem]",
        board === "blue" && "text-[#f6c21a] [text-shadow:0_2px_0_rgb(0_0_0/0.35)]",
        board === "yellow" && "text-[#123f9a]",
        board === "white" && "text-[#1b3d8f]",
      )}>
        {children}
      </span>
    </span>
  );
}

/** A lane-end island: red and white post up to the height bar, yellow and black chevron cushion at its foot. */
function Island({ side }: { side: "left" | "right" }) {
  return (
    <span aria-hidden="true" className={cn("pointer-events-none absolute bottom-0 top-[9.25rem] z-0 flex w-10 flex-col items-center", side === "left" ? "-left-5" : "-right-5")}>
      <span className="w-2.5 flex-1 rounded-sm bg-[repeating-linear-gradient(180deg,#fff_0_9px,oklch(var(--plate-red))_9px_18px)]" />
      <span className="h-9 w-10 rounded-t-md bg-[repeating-linear-gradient(-45deg,#f6c21a_0_8px,#111_8px_16px)] shadow-[0_-2px_6px_rgb(0_0_0/0.4)]" />
    </span>
  );
}
