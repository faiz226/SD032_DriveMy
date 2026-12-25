import type { ReactNode } from "react";
import { AXIA_SIDE } from "../axiaSide";
import { TopViewCar } from "../TopViewCar";

export type TipLang = "en" | "ms";

export interface TipArtEntry {
  artId: string;
  alt: Record<TipLang, string>;
  render: (lang: TipLang) => ReactNode;
}

export const C = {
  stage: "#161513",
  asphalt: "#262522",
  kerb: "#3A3833",
  amber: "#F3B81D",
  amberDim: "#7A5D0F",
  ink: "#F6F6F3",
  muted: "#A9A8A3",
  carCtx: "#78756E",
  red: "#DC2626",
  redPlate: "#C8102E",
  green: "#22C55E",
  glass: "#1E242B",
  water: "#3B82F6",
} as const;

export function TipSvg({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <svg
      viewBox="0 0 320 120"
      width={320}
      height={120}
      role="img"
      aria-label={label}
      className="block h-full w-full"
    >
      <rect width="320" height="120" rx="10" fill={C.stage} />
      {children}
    </svg>
  );
}

/** Compact bilingual callout pill drawn in SVG so EN/BM labels are always crisp and accessible. */
export function Callout({
  x,
  y,
  text,
  w,
  tone = "amber",
}: {
  x: number;
  y: number;
  text: string;
  w?: number;
  tone?: "amber" | "red" | "neutral";
}) {
  const width = w ?? Math.max(54, Math.round(text.length * 5.6 + 18));
  const stroke = tone === "red" ? C.red : tone === "neutral" ? "#57534E" : C.amber;
  const fill = tone === "red" ? "#2A1212" : C.stage;
  return (
    <g>
      <rect x={x - width / 2} y={y - 10} width={width} height="20" rx="10" fill={fill} stroke={stroke} strokeWidth="1.2" />
      <text
        x={x}
        y={y + 3.5}
        textAnchor="middle"
        fontSize="9.5"
        fontWeight="700"
        fill={C.ink}
        fontFamily="system-ui, -apple-system, sans-serif"
      >
        {text}
      </text>
    </g>
  );
}

/** Reuses the repo's traced Perodua Axia side profile (120×53.7, facing right). */
export function AxiaSide({
  x,
  y,
  scale = 0.62,
  rotate = 0,
  fill = C.amber,
  brake = false,
}: {
  x: number;
  y: number;
  scale?: number;
  rotate?: number;
  fill?: string;
  brake?: boolean;
}) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${rotate}) scale(${scale}) translate(-60 -27)`}>
      <path d={AXIA_SIDE.body} fill={fill} stroke="#11100E" strokeWidth="1.2" />
      {AXIA_SIDE.windows.map((d) => (
        <path key={d} d={d} fill={C.glass} />
      ))}
      {brake && (
        <g>
          <circle cx="8" cy="40" r="8" fill={C.red} opacity="0.45" />
          <rect x="4" y="35" width="5" height="9" rx="2" fill={C.red} />
        </g>
      )}
      {AXIA_SIDE.wheels.map(([cx, cy, r]) => (
        <g key={cx}>
          <circle cx={cx} cy={cy} r={r} fill="#11100E" stroke="#3A3833" strokeWidth="1.2" />
          <circle cx={cx} cy={cy} r={r * 0.45} fill={C.muted} />
        </g>
      ))}
    </g>
  );
}

export function CarTop({
  x,
  y,
  rotate = 0,
  scale = 1,
  fill = C.amber,
  indicator = null,
  lampOn = false,
  brake = false,
  hazards = false,
  lights = false,
}: {
  x: number;
  y: number;
  rotate?: number;
  scale?: number;
  fill?: string;
  indicator?: "left" | "right" | "both" | null;
  lampOn?: boolean;
  brake?: boolean;
  hazards?: boolean;
  lights?: boolean;
}) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${rotate}) scale(${scale})`}>
      {lights && (
        <path d="M 11 -3 L 34 -12 L 34 12 L 11 3 Z" fill={C.amber} opacity="0.2" />
      )}
      <TopViewCar
        bodyFill={fill}
        indicatorSide={hazards ? "both" : indicator}
        lampOn={lampOn || hazards}
      />
      {brake && (
        <g>
          <circle cx="-12" cy="-3.4" r="3.4" fill={C.red} opacity="0.55" />
          <circle cx="-12" cy="3.4" r="3.4" fill={C.red} opacity="0.55" />
          <rect x="-12.2" y="-1.5" width="1.2" height="3" rx="0.6" fill={C.red} />
        </g>
      )}
    </g>
  );
}

export function MotoTop({ x, y, rotate = 0, fill = C.ink }: { x: number; y: number; rotate?: number; fill?: string }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${rotate})`}>
      <rect x="-9" y="-2.8" width="18" height="5.6" rx="2.8" fill={fill} stroke="#11100E" strokeWidth="0.7" />
      <line x1="2" y1="-6.5" x2="2" y2="6.5" stroke={fill} strokeWidth="2" strokeLinecap="round" />
      <circle cx="0" cy="0" r="3.2" fill={C.amber} stroke="#11100E" strokeWidth="0.7" />
    </g>
  );
}

export function BusTop({ x, y, rotate = 0 }: { x: number; y: number; rotate?: number }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${rotate})`}>
      <rect x="-24" y="-9" width="48" height="18" rx="3" fill={C.carCtx} stroke="#11100E" strokeWidth="1" />
      <rect x="17" y="-7.5" width="4" height="15" rx="1" fill={C.glass} />
      <rect x="-18" y="-6.5" width="28" height="13" rx="1.5" fill="#5B5852" />
      <circle cx="-23" cy="-6" r="1.8" fill={C.red} />
      <circle cx="-23" cy="6" r="1.8" fill={C.red} />
    </g>
  );
}

export function AmbulanceTop({ x, y, rotate = 0 }: { x: number; y: number; rotate?: number }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${rotate})`}>
      <rect x="-18" y="-8.5" width="36" height="17" rx="3.5" fill={C.ink} stroke="#11100E" strokeWidth="1" />
      <rect x="11" y="-7" width="4" height="14" rx="1" fill={C.glass} />
      <rect x="-7" y="-1.8" width="10" height="3.6" fill={C.red} />
      <rect x="-3.8" y="-5" width="3.6" height="10" fill={C.red} />
      <rect x="7" y="-6" width="2.2" height="5" rx="1" fill={C.red} />
      <rect x="7" y="1" width="2.2" height="5" rx="1" fill={C.water} />
    </g>
  );
}

export function Pole({ x, y, hit = false }: { x: number; y: number; hit?: boolean }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <circle r="5" fill={hit ? C.red : C.ink} stroke="#11100E" strokeWidth="1.2" />
      <circle r="2" fill={hit ? C.ink : C.amber} />
    </g>
  );
}

export function CrossMark({ x, y, r = 10 }: { x: number; y: number; r?: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <circle r={r} fill="#2A1212" stroke={C.red} strokeWidth="2" />
      <path d={`M ${-r * 0.45} ${-r * 0.45} L ${r * 0.45} ${r * 0.45} M ${r * 0.45} ${-r * 0.45} L ${-r * 0.45} ${r * 0.45}`} stroke={C.red} strokeWidth="2.2" strokeLinecap="round" />
    </g>
  );
}

export function CheckBadge({ x, y, r = 10 }: { x: number; y: number; r?: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <circle r={r} fill="#14291A" stroke={C.amber} strokeWidth="2" />
      <path d={`M ${-r * 0.45} 0 L ${-r * 0.12} ${r * 0.35} L ${r * 0.48} ${-r * 0.35}`} fill="none" stroke={C.amber} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    </g>
  );
}

export function SteeringWheel({ x, y, r = 24, hands = true, crossed = false }: { x: number; y: number; r?: number; hands?: boolean; crossed?: boolean }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <circle r={r} fill="none" stroke={C.ink} strokeWidth="4.5" />
      <circle r={r * 0.28} fill={C.asphalt} stroke={C.ink} strokeWidth="2" />
      <line x1={-r} y1="0" x2={-r * 0.28} y2="0" stroke={C.ink} strokeWidth="3.5" />
      <line x1={r * 0.28} y1="0" x2={r} y2="0" stroke={C.ink} strokeWidth="3.5" />
      <line x1="0" y1={r * 0.28} x2="0" y2={r} stroke={C.ink} strokeWidth="3.5" />
      {hands && !crossed && (
        <>
          <circle cx={-r} cy="0" r="5" fill={C.amber} stroke={C.stage} strokeWidth="1.5" />
          <circle cx={r} cy="0" r="5" fill={C.amber} stroke={C.stage} strokeWidth="1.5" />
        </>
      )}
      {hands && crossed && (
        <>
          <path d={`M ${-r * 0.9} ${r * 0.9} L ${r * 0.5} ${-r * 0.7}`} stroke={C.red} strokeWidth="5" strokeLinecap="round" />
          <path d={`M ${r * 0.9} ${r * 0.9} L ${-r * 0.5} ${-r * 0.7}`} stroke={C.red} strokeWidth="5" strokeLinecap="round" opacity="0.85" />
        </>
      )}
    </g>
  );
}

export function Pedestrian({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <circle cy="-7" r="3.5" fill={C.ink} />
      <path d="M0 -3 V5 M-4 0 H4 M0 5 L-3.5 11 M0 5 L3.5 11" stroke={C.ink} strokeWidth="2.2" strokeLinecap="round" />
    </g>
  );
}

export function RainLines() {
  return (
    <g stroke={C.muted} strokeWidth="1.3" strokeLinecap="round" opacity="0.55">
      {[28, 62, 98, 134, 174, 212, 248, 286].map((rx, i) => (
        <line key={rx} x1={rx} y1={14 + (i % 2) * 14} x2={rx - 8} y2={28 + (i % 2) * 14} />
      ))}
    </g>
  );
}

export function TrafficLight({ x, y, lit }: { x: number; y: number; lit: "red" | "amber" | "green" }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect x="-10" y="-26" width="20" height="52" rx="6" fill={C.asphalt} stroke={C.muted} strokeWidth="1.3" />
      <circle cy="-15" r="5.5" fill={lit === "red" ? C.red : "#3A3833"} />
      <circle cy="0" r="5.5" fill={lit === "amber" ? C.amber : "#3A3833"} />
      <circle cy="15" r="5.5" fill={lit === "green" ? C.green : "#3A3833"} />
    </g>
  );
}

export function LPlate({ x, y, letter = "L" }: { x: number; y: number; letter?: "L" | "P" }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect x="-15" y="-15" width="30" height="30" rx="5" fill={C.ink} stroke="#11100E" strokeWidth="2.2" />
      <text x="0" y="9" textAnchor="middle" fontSize="24" fontWeight="900" fill={C.redPlate} fontFamily="system-ui, sans-serif">
        {letter}
      </text>
    </g>
  );
}

/** Right-hand drive simplified pedal/handbrake bar used across cabin/hill tips. */
export function MiniArrow({ x1, y1, x2, y2, color = C.amber, dashed = false }: { x1: number | string; y1: number | string; x2: number | string; y2: number | string; color?: string; dashed?: boolean }) {
  const nX1 = Number(x1);
  const nY1 = Number(y1);
  const nX2 = Number(x2);
  const nY2 = Number(y2);
  const ang = Math.atan2(nY2 - nY1, nX2 - nX1);
  const hx1 = nX2 - 7 * Math.cos(ang - 0.5);
  const hy1 = nY2 - 7 * Math.sin(ang - 0.5);
  const hx2 = nX2 - 7 * Math.cos(ang + 0.5);
  const hy2 = nY2 - 7 * Math.sin(ang + 0.5);
  return (
    <g>
      <line x1={nX1} y1={nY1} x2={nX2} y2={nY2} stroke={color} strokeWidth="2.2" strokeDasharray={dashed ? "4 3" : undefined} strokeLinecap="round" />
      <path d={`M ${hx1} ${hy1} L ${nX2} ${nY2} L ${hx2} ${hy2}`} fill="none" stroke={color} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    </g>
  );
}
