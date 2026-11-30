import { curveMonotoneX } from "@visx/curve";
import { LineChart } from "@/components/charts/line-chart";
import { Line } from "@/components/charts/line";
import { Grid } from "@/components/charts/grid";
import { XAxis } from "@/components/charts/x-axis";
import { YAxis } from "@/components/charts/y-axis";
import { ChartTooltip } from "@/components/charts/tooltip";
import { useLanguage } from "@/hooks/useLanguage";
import { dateFormat } from "@/lib/intl";
import { ChartFigure } from "./ChartFigure";

interface ScoreTrendChartProps {
  data: { date: string; score: number; title?: string }[];
  /** Accessible name, e.g. "Mock test scores over time". */
  label: string;
  /** Only the most recent attempts are drawn. */
  limit: number;
  /** Percentage drawn as a dashed line, e.g. 80 for the KPP pass mark (56/70). */
  passMark?: number;
}

/** Scores over time for quizzes or mock tests, with explicit pass-mark key and latest delta (F13). */
export function ScoreTrendChart({ data, label, limit, passMark }: ScoreTrendChartProps) {
  const { t, language } = useLanguage();
  const points = data.slice(-limit).map((d) => ({
    date: new Date(d.date),
    score: d.score,
    title: d.title,
    ...(passMark === undefined ? {} : { passMark }),
  }));
  const latest = points[points.length - 1];
  const dateLabel = (date: Date) =>
    dateFormat(language === "ms" ? "ms-MY" : "en-MY", {
      day: "numeric",
      month: "short",
      year: "numeric",
    }).format(date);

  return (
    <ChartFigure
      label={label}
      note={passMark === undefined ? undefined : t("progress.chart.passMarkNote", { value: passMark })}
      table={{
        columns: [t("progress.chart.date"), t("progress.chart.score")],
        rows: points.map((point) => [
          point.title ? `${dateLabel(point.date)} · ${point.title}` : dateLabel(point.date),
          `${point.score}%`,
        ]),
      }}
    >
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="font-semibold text-foreground">{label}</span>
        <div className="flex flex-wrap items-center gap-3 text-muted-foreground">
          {latest && (
            <span className="inline-flex items-center gap-1.5 font-semibold text-foreground tabular-nums">
              <span aria-hidden="true" className="h-2 w-2 rounded-full bg-brand" />
              {language === "ms" ? `Terkini ${latest.score}%` : `Latest ${latest.score}%`}
            </span>
          )}
          {passMark !== undefined && (
            <span className="inline-flex items-center gap-1.5 tabular-nums">
              <span aria-hidden="true" className="inline-block w-4 border-t-2 border-dashed border-foreground/70" />
              {language === "ms" ? `Lulus ${passMark}%` : `Pass ${passMark}%`}
            </span>
          )}
        </div>
      </div>

      {/* Compact height prevents empty vertical dead space while keeping 0–100% ticks readable on phones. */}
      <LineChart data={points} aspectRatio="" className="h-48 sm:h-52" margin={{ top: 14, right: 16, bottom: 28, left: 40 }}>
        <Grid
          horizontal
          strokeDasharray="2 6"
          highlightRowValues={passMark === undefined ? undefined : [passMark]}
          highlightRowStroke="oklch(var(--foreground))"
          highlightRowStrokeDasharray="6 5"
          highlightRowStrokeOpacity={0.75}
        />
        {passMark !== undefined && <Line dataKey="passMark" stroke="transparent" animate={false} fadeEdges={false} showHighlight={false} />}
        <Line dataKey="score" stroke="var(--chart-line-primary)" curve={curveMonotoneX} animate={false} fadeEdges={false} showMarkers />
        <YAxis formatValue={(value) => `${Math.round(value)}%`} />
        <XAxis />
        <ChartTooltip
          showDatePill={false}
          rows={(point) => [{ color: "var(--chart-line-primary)", label: t("progress.chart.score"), value: `${point.score as number}%` }]}
        />
      </LineChart>
    </ChartFigure>
  );
}
