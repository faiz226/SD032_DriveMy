import { PieChart } from "@/components/charts/pie-chart";
import { PieSlice } from "@/components/charts/pie-slice";
import { PieCenter } from "@/components/charts/pie-center";
import { Figure } from "@/components/ui/surface";
import { READINESS_WEIGHTS, readinessContributions } from "@/lib/readiness";
import { useLanguage } from "@/hooks/useLanguage";
import type { TranslationKey } from "@/lib/translations";
import { ChartFigure } from "./ChartFigure";

interface ReadinessDonutProps {
  theoryPct: number;
  quizPct: number;
  mockPct: number;
  simPct: number;
  composite: number;
  status: string;
}

const PARTS: {
  key: keyof typeof READINESS_WEIGHTS;
  labelKey: TranslationKey;
  color: string;
}[] = [
  { key: "mock", labelKey: "progress.chart.mockTest", color: "var(--chart-1)" },
  { key: "quiz", labelKey: "progress.chart.quiz", color: "var(--chart-2)" },
  { key: "theory", labelKey: "progress.chart.theory", color: "var(--chart-3)" },
  { key: "sim", labelKey: "progress.chart.simulations", color: "var(--chart-4)" },
];

/**
 * The learning score split into the parts that earn it, out of each part's
 * share of 100. Uses rounded whole numbers + inline ratio tracks for scannable
 * visual hierarchy without spreadsheet decimals (F13).
 */
export function ReadinessDonut({ theoryPct, quizPct, mockPct, simPct, composite }: ReadinessDonutProps) {
  const { t } = useLanguage();
  const contributions = readinessContributions({ theory: theoryPct, quiz: quizPct, mock: mockPct, sim: simPct });
  const score = Math.round(Math.min(100, Math.max(0, composite)));
  const slices = [
    ...PARTS.map((part) => ({ label: t(part.labelKey), value: contributions[part.key], color: part.color })),
    { label: t("progress.chart.stillToEarn"), value: Math.max(0, 100 - composite), color: "oklch(var(--muted))" },
  ];
  const ofMax = (value: number, weight: number) => `${Math.round(value)} / ${Math.round(weight * 100)}`;

  return (
    <div className="flex flex-col items-center">
      <ChartFigure
        label={t("progress.readinessChartAria")}
        className="w-full"
        note={
          <ul className="mx-auto grid w-full max-w-xs gap-y-3 pt-1">
            {PARTS.map((part) => {
              const earned = contributions[part.key];
              const max = Math.round(READINESS_WEIGHTS[part.key] * 100);
              const ratio = max > 0 ? Math.min(1, Math.max(0, earned / max)) : 0;
              return (
                <li key={part.key} className="space-y-1">
                  <div className="flex items-center gap-2 text-xs sm:text-[0.8125rem]">
                    <span
                      aria-hidden="true"
                      className="h-2.5 w-2.5 shrink-0 rounded-full"
                      style={{ background: part.color }}
                    />
                    <span className="min-w-0 flex-1 font-medium text-foreground">{t(part.labelKey)}</span>
                    <span className={`type-figure whitespace-nowrap tabular-nums ${earned > 0 ? "text-foreground" : "text-muted-foreground"}`}>
                      {ofMax(earned, READINESS_WEIGHTS[part.key])}
                    </span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted/80" aria-hidden="true">
                    <div
                      className="h-full origin-left rounded-full transition-transform duration-300 motion-reduce:transition-none"
                      style={{ background: part.color, transform: `scaleX(${ratio})` }}
                    />
                  </div>
                </li>
              );
            })}
          </ul>
        }
        table={{
          columns: [t("progress.chart.part"), t("progress.chart.contribution")],
          rows: [
            ...PARTS.map((part) => [t(part.labelKey), ofMax(contributions[part.key], READINESS_WEIGHTS[part.key])]),
            [t("readiness.learningProgress"), `${score} / 100`],
          ],
        }}
      >
        <div className="mx-auto w-[13rem]">
          <PieChart data={slices} size={208} innerRadius={72} padAngle={0.018} enterTransition={{ duration: 0 }}>
            {slices.map((slice, index) => (
              <PieSlice key={slice.label} index={index} animate={false} hoverEffect="none" />
            ))}
            <PieCenter>
              {() => (
                <div className="text-center">
                  <div className="flex items-baseline justify-center gap-0.5">
                    <Figure className="text-4xl leading-none">{score}</Figure>
                    <span className="type-figure text-sm text-muted-foreground">/100</span>
                  </div>
                  <p className="mt-1.5 text-[11px] font-medium text-muted-foreground">
                    {t("readiness.learningProgress")}
                  </p>
                </div>
              )}
            </PieCenter>
          </PieChart>
        </div>
      </ChartFigure>
      {composite < 50 && (
        <p className="mt-3 max-w-[16rem] text-center text-xs leading-relaxed text-muted-foreground">
          {t("progress.readinessIncomplete")}
        </p>
      )}
    </div>
  );
}
