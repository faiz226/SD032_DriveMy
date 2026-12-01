/**
 * The four progress charts' drawing, in plain SVG: horizontal bars, a donut
 * and a score line. Static by design (ChartFigure: motion here is state
 * feedback, not decoration); exact values live in ChartFigure's table, and each
 * mark carries a native <title> for mouse hover.
 */
import { useId, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { arc, curveMonotoneX, line, pie } from "d3-shape";

/** Width of an element, kept current as it resizes. */
function useWidth<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [width, setWidth] = useState(0);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    setWidth(el.clientWidth);
    const observer = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  return [ref, width] as const;
}

/** d3's tick step: 1, 2 or 5 × 10ⁿ, about `count` ticks across [0, max]. */
function tickStep(max: number, count: number) {
  const raw = max / count;
  const power = 10 ** Math.floor(Math.log10(raw));
  const e = raw / power;
  return power * (e >= Math.sqrt(50) ? 10 : e >= Math.sqrt(10) ? 5 : e >= Math.SQRT2 ? 2 : 1);
}

const ticks = (max: number, step: number) => Array.from({ length: Math.floor(max / step + 1e-9) + 1 }, (_, i) => i * step);

const GRID = { stroke: "var(--chart-grid)", strokeWidth: 1, strokeDasharray: "2 6", shapeRendering: "crispEdges" } as const;

/** Horizontal grid lines fade out at both ends. */
function RowFade({ id, width, height }: { id: string; width: number; height: number }) {
  return (
    <defs>
      <linearGradient id={`${id}-g`}>
        <stop offset="0%" stopColor="white" stopOpacity={0} />
        <stop offset="10%" stopColor="white" />
        <stop offset="90%" stopColor="white" />
        <stop offset="100%" stopColor="white" stopOpacity={0} />
      </linearGradient>
      <mask id={id}>
        <rect width={width} height={height} fill={`url(#${id}-g)`} />
      </mask>
    </defs>
  );
}

interface BarRow { name: string; score: number }

/** One bar per row, labelled on the left; values from 0 to 110% of the largest, on a dotted grid. */
export function HBarChart<R extends BarRow>({ rows, labelWidth, aspectRatio, title }: {
  rows: R[];
  labelWidth: number;
  aspectRatio: string;
  title: (row: R) => string;
}) {
  const [ref, width] = useWidth<HTMLDivElement>();
  const maskId = useId();
  const top = 8, right = 16, bottom = 8;
  const w = Math.max(0, width - labelWidth - right);
  const h = width > 0 ? width / ratio(aspectRatio) - top - bottom : 0;
  const raw = (Math.max(0, ...rows.map(row => row.score)) || 100) * 1.1;
  let step = tickStep(raw, 10);
  let max = Math.ceil(raw / step) * step;
  step = tickStep(max, 10);
  max = Math.ceil(max / step) * step;
  const x = (value: number) => (value / max) * w;
  // band scale, 20% padding inside and out
  const band = h / (rows.length + 0.2);
  return (
    <div ref={ref} className="relative w-full" style={{ aspectRatio }}>
      {width > 0 && (
        <>
          <svg width={width} height={h + top + bottom} className="absolute inset-0 overflow-visible">
            <g transform={`translate(${labelWidth},${top})`}>
              <RowFade id={maskId} width={w} height={h} />
              <g mask={`url(#${maskId})`}>
                {ticks(max, tickStep(max, 5)).map(t => x(t)).filter(y => y <= h).map(y => <line key={y} x1={0} x2={w} y1={y} y2={y} {...GRID} />)}
              </g>
              {ticks(max, step).map(t => <line key={t} x1={x(t)} x2={x(t)} y1={0} y2={h} {...GRID} />)}
              {rows.map((row, i) => (
                <rect key={row.name} x={0} y={band * (0.2 + i)} width={x(row.score)} height={band * 0.8} fill="var(--chart-line-primary)">
                  <title>{title(row)}</title>
                </rect>
              ))}
            </g>
          </svg>
          {rows.map((row, i) => (
            <div key={row.name} className="absolute left-0 flex items-center justify-end pr-2" style={{ top: top + band * (0.2 + i), height: band * 0.8, width: labelWidth }}>
              <span className="truncate whitespace-nowrap text-right text-xs" style={{ color: "var(--chart-label)" }}>{row.name}</span>
            </div>
          ))}
        </>
      )}
    </div>
  );
}

/** "5 / 2" → 2.5 */
function ratio(value: string) {
  const [a, b = "1"] = value.split("/");
  return Number(a) / Number(b);
}

/** Ring of slices clockwise from nine o'clock, with free content in the middle. */
export function Donut({ slices, size, innerRadius, padAngle, children }: {
  slices: { label: string; value: number; color: string }[];
  size: number;
  innerRadius: number;
  padAngle: number;
  children: ReactNode;
}) {
  const arcs = pie<{ value: number }>().sort(null).value(d => d.value).startAngle(-Math.PI / 2).endAngle(1.5 * Math.PI).padAngle(padAngle)(slices);
  const path = arc<(typeof arcs)[number]>().innerRadius(innerRadius).outerRadius(size / 2 - 10);
  return (
    <div className="relative grid place-items-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="col-start-1 row-start-1 overflow-visible">
        <g transform={`translate(${size / 2},${size / 2})`}>
          {arcs.map((a, i) => (
            <path key={slices[i].label} d={path(a) ?? undefined} fill={slices[i].color}>
              <title>{`${slices[i].label}: ${Math.round(slices[i].value)}`}</title>
            </path>
          ))}
        </g>
      </svg>
      <div className="pointer-events-none col-start-1 row-start-1">{children}</div>
    </div>
  );
}

/** Score (0–100%) over time: a monotone line with ringed points, an optional dashed pass mark. */
export function TrendLine({ points, passMark, formatDate, title, className }: {
  points: { date: Date; score: number }[];
  passMark?: number;
  formatDate: (date: Date) => string;
  title: (point: { date: Date; score: number }) => string;
  className?: string;
}) {
  const [ref, width] = useWidth<HTMLDivElement>();
  const [height, setHeight] = useState(0);
  const maskId = useId();
  useLayoutEffect(() => setHeight(ref.current?.clientHeight ?? 0), [ref, width]);
  const m = { top: 14, right: 16, bottom: 28, left: 40 };
  const w = Math.max(0, width - m.left - m.right);
  const h = Math.max(0, height - m.top - m.bottom);
  const t0 = points[0]?.date.getTime() ?? 0;
  const span = (points.at(-1)?.date.getTime() ?? 0) - t0;
  const x = (date: Date) => (span > 0 ? ((date.getTime() - t0) / span) * w : w / 2);
  const y = (value: number) => h - (value / 100) * h;
  const d = line<{ date: Date; score: number }>(p => x(p.date), p => y(p.score)).curve(curveMonotoneX)(points) ?? undefined;
  const yTicks = ticks(100, 20);
  // up to five date labels, evenly spread over the points, first and last always
  const last = points.length - 1;
  const xTicks = last <= 0 ? [0] : [...new Set(Array.from({ length: 5 }, (_, i) => Math.round((i / 4) * last)))];
  return (
    <div ref={ref} className={`relative w-full ${className ?? ""}`}>
      {w > 0 && h > 0 && (
        <>
          <svg width={width} height={height} className="absolute inset-0 overflow-visible">
            <g transform={`translate(${m.left},${m.top})`}>
              <RowFade id={maskId} width={w} height={h} />
              <g mask={`url(#${maskId})`}>
                {yTicks.map(t => <line key={t} x1={0} x2={w} y1={y(t)} y2={y(t)} {...GRID} />)}
                {passMark !== undefined && (
                  <line x1={0} x2={w} y1={y(passMark)} y2={y(passMark)} stroke="oklch(var(--foreground))" strokeDasharray="6 5" strokeOpacity={0.75} />
                )}
              </g>
              <path d={d} fill="none" stroke="var(--chart-line-primary)" strokeWidth={2.5} strokeLinecap="round" />
              {points.map(p => (
                <g key={p.date.getTime()} transform={`translate(${x(p.date)},${y(p.score)})`}>
                  <title>{title(p)}</title>
                  <circle r={5} fill="var(--chart-line-primary)" />
                  <circle r={8} fill="none" stroke="var(--chart-line-primary)" strokeWidth={2} />
                </g>
              ))}
            </g>
          </svg>
          {yTicks.map(t => (
            <span key={t} className="absolute -translate-y-1/2 pr-2 text-right text-xs tabular-nums" style={{ top: m.top + y(t), left: 0, width: m.left }}>{t}%</span>
          ))}
          {xTicks.map(i => (
            <span key={i} className="absolute flex w-0 justify-center whitespace-nowrap text-xs tabular-nums" style={{ left: m.left + x(points[i].date), bottom: 12 }}>{formatDate(points[i].date)}</span>
          ))}
        </>
      )}
    </div>
  );
}
