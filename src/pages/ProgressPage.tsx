import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, CaretRight, CheckCircle, Star } from "@/components/ui/icons";
import { useLanguage } from "@/hooks/useLanguage";
import { useAuthStore } from "@/stores/authStore";
import { readLearned } from "@/lib/learnedSigns";
import { fetchStreak } from "@/services/daily.service";
import type { Streak } from "@/lib/exam/daily";
import {
  useBestColorVisionScore,
  useMockStats,
  useOverallReadiness,
  useQuizStats,
  useSimStats,
  useTheoryProgressStats,
} from "@/hooks/useProgressStats";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";
import { Panel } from "@/components/ui/surface";
import { ReadinessDonut } from "@/components/progress/ReadinessDonut";
import { ScoreTrendChart } from "@/components/progress/ScoreTrendChart";
import { CategoryBreakdownBar } from "@/components/progress/CategoryBreakdownBar";
import { ManeuverScoresBar } from "@/components/progress/ManeuverScoresBar";
import { AttemptList, type Attempt } from "@/components/progress/AttemptList";
import { LoadError } from "@/components/shared/LoadError";
import { countRpkCompleted, RPK_TOPICS } from "@/content/rpk-rsm";
import { bestFullMock } from "@/lib/dashboard/model";
import { LEGACY_MOCK_TOTAL, MOCK_PASS_MARK, MOCK_TOTAL_QUESTIONS, ROUTES, TOTAL_SIMULATION_MANEUVERS, mockPassMark } from "@/lib/constants";
import type { TranslationKey } from "@/lib/translations";
import type { MockTestResult, QuizResult, SimulationResult } from "@/types/database";
import { cn } from "@/lib/utils";

const PASS_PERCENT = Math.round((MOCK_PASS_MARK / MOCK_TOTAL_QUESTIONS) * 100);

const CATEGORY_KEYS: Record<string, TranslationKey> = {
  "road-signs": "progress.category.road-signs",
  "traffic-rules": "progress.category.traffic-rules",
  "safety-principles": "progress.category.safety-principles",
};

const STATION_KEYS: Record<string, TranslationKey> = {
  "hill-start": "progress.maneuver.hill-start",
  "side-parking": "progress.maneuver.side-parking",
  "parallel-parking": "progress.maneuver.parallel-parking",
  "three-point-turn": "progress.maneuver.three-point-turn",
  "s-curve": "progress.maneuver.s-curve",
  "z-curve": "progress.maneuver.z-curve",
  "ramp-test": "progress.maneuver.ramp-test",
  "road-merging": "progress.maneuver.road-merging",
};

const minutes = (seconds: number | null | undefined) => (seconds ? Math.max(1, Math.round(seconds / 60)) : 0);

interface StandRow {
  label: string;
  value: string;
  note: string;
  done: boolean;
  started: boolean;
  to: string;
}

export function ProgressPage() {
  const { t, language } = useLanguage();
  const isMs = language === "ms";
  const user = useAuthStore((s) => s.user);
  const [streak, setStreak] = useState<Streak>({ current: 0, best: 0, doneToday: false });
  const readinessQ = useOverallReadiness();
  const mockQ = useMockStats();
  const quizQ = useQuizStats();
  const simQ = useSimStats();
  const theoryQ = useTheoryProgressStats();
  const colorQ = useBestColorVisionScore();
  const queries = [readinessQ, mockQ, quizQ, simQ, theoryQ, colorQ];

  useEffect(() => {
    let active = true;
    fetchStreak()
      .then((res) => {
        if (active) setStreak(res);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [user?.id]);

  const header = (
    <header className="page-header">
      <h1 className="page-title">{t("progress.title")}</h1>
      <p className="page-lead">{t("progress.lead")}</p>
    </header>
  );

  if (queries.some(q => q.isError)) {
    return <div className="page-shell">{header}<LoadError onRetry={() => queries.forEach(q => { void q.refetch(); })} /></div>;
  }
  if (queries.some(q => q.isPending)) {
    return (
      <div className="page-shell" aria-busy="true" aria-label={t("common.loading")}>
        {header}
        <div className="grid gap-[var(--panel-gap)] lg:grid-cols-[20rem_1fr]">
          <Skeleton className="h-80 rounded-[var(--radius-panel)]" />
          <Skeleton className="h-80 rounded-[var(--radius-panel)]" />
        </div>
        <Skeleton className="h-64 rounded-[var(--radius-panel)]" />
      </div>
    );
  }

  const readiness = readinessQ.data!;
  const mock = mockQ.data!;
  const quiz = quizQ.data!;
  const sim = simQ.data!;
  const theory = theoryQ.data!;
  const colorBest = colorQ.data;

  const mockRows = mock.history as MockTestResult[];
  const quizRows = quiz.history as QuizResult[];
  const simRuns = sim.history as SimulationResult[];

  const bestMock = bestFullMock(mockRows);
  const bestPassMark = bestMock ? mockPassMark(bestMock.total_questions) : MOCK_PASS_MARK;
  const quizTopics = ("categoryPerformance" in quiz ? quiz.categoryPerformance : undefined) ?? [];
  const weakest = quizTopics.filter(c => c.attempts > 0).sort((a, b) => a.averageScore - b.averageScore)[0];
  const categoryName = (id: string) => (CATEGORY_KEYS[id] ? t(CATEGORY_KEYS[id]) : id);
  const rpkDone = countRpkCompleted(theory.byModule);
  const learntSignsCount = Object.values(readLearned(user?.id)).filter(Boolean).length;

  const sevenDaysAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
  const recentMocks = mockRows.filter((r) => new Date(r.completed_at).getTime() >= sevenDaysAgo).length;
  const recentQuizzes = quizRows.filter((r) => new Date(r.completed_at).getTime() >= sevenDaysAgo).length;
  const recentSims = simRuns.filter((r) => new Date(r.completed_at).getTime() >= sevenDaysAgo).length;
  const weeklySessions = recentMocks + recentQuizzes + recentSims;

  const achievements = [
    {
      id: "first-mock",
      label: isMs ? "Lulus ujian olok-olok pertama" : "First mock passed",
      meta: bestMock && bestMock.score >= bestPassMark ? `${bestMock.score}/${bestMock.total_questions}` : `0/1`,
      done: Boolean(bestMock && bestMock.score >= bestPassMark),
    },
    {
      id: "streak-7",
      label: isMs ? "Rantaian 7 hari" : "7-day streak",
      meta: `${Math.min(streak.best, 7)}/7`,
      done: streak.best >= 7,
    },
    {
      id: "all-stations",
      label: isMs ? "Semua 7 stesen litar" : "All 7 circuit stations",
      meta: `${sim.cleared}/${TOTAL_SIMULATION_MANEUVERS}`,
      done: sim.cleared >= TOTAL_SIMULATION_MANEUVERS,
    },
    {
      id: "signs-100",
      label: isMs ? "100 papan tanda dipelajari" : "100 signs learnt",
      meta: `${Math.min(learntSignsCount, 100)}/100`,
      done: learntSignsCount >= 100,
    },
  ];

  const stand: StandRow[] = [
    {
      label: t("progress.stand.mock"),
      value: bestMock ? `${bestMock.score} / ${bestMock.total_questions}` : "-",
      note: bestMock ? t("progress.stand.mockNote", { pass: bestPassMark, total: bestMock.total_questions, count: mock.count }) : t("progress.stand.mockNone"),
      done: !!bestMock && bestMock.score >= bestPassMark,
      started: !!bestMock,
      to: ROUTES.MOCK_TEST,
    },
    {
      label: t("progress.stand.quiz"),
      value: quiz.count ? `${Math.round(quiz.average)}%` : "-",
      note: weakest ? t("progress.stand.quizNote", { count: quiz.count, topic: categoryName(weakest.category), score: weakest.averageScore }) : t("progress.stand.quizNone"),
      done: quiz.count > 0 && quiz.average >= PASS_PERCENT,
      started: quiz.count > 0,
      to: ROUTES.QUIZ,
    },
    {
      label: t("progress.stand.learn"),
      value: `${theory.completedModules} / ${theory.totalModules}`,
      note: t("progress.stand.learnNote"),
      done: theory.completedModules === theory.totalModules,
      started: theory.completedModules > 0,
      to: ROUTES.THEORY,
    },
    {
      label: "RPK / RSM",
      value: `${rpkDone} / ${RPK_TOPICS.length}`,
      note: t("progress.stand.rpkNote"),
      done: rpkDone === RPK_TOPICS.length,
      started: rpkDone > 0,
      to: ROUTES.RPK_RSM,
    },
    {
      label: t("progress.stand.sim"),
      value: `${sim.cleared} / ${TOTAL_SIMULATION_MANEUVERS}`,
      note: t("progress.stand.simNote"),
      done: sim.cleared === TOTAL_SIMULATION_MANEUVERS,
      started: sim.cleared > 0,
      to: ROUTES.SIMULATIONS,
    },
    {
      label: t("progress.stand.color"),
      value: colorBest === null || colorBest === undefined ? t("progress.stand.colorNone") : t("progress.stand.colorDone"),
      note: t("progress.stand.colorNote"),
      done: colorBest !== null && colorBest !== undefined,
      started: colorBest !== null && colorBest !== undefined,
      to: ROUTES.COLOR_VISION,
    },
  ];

  const taken = (seconds: number | null | undefined) => (minutes(seconds) ? [t("common.minutes", { count: minutes(seconds) })] : []);

  const mockLabel = (row: MockTestResult) => {
    if (row.total_questions === LEGACY_MOCK_TOTAL) return t("progress.mock.legacy");
    const match = /^mock-(da|d)-combined-(\d+)$/.exec(row.set_id);
    return match ? t("progress.mock.set", { num: match[2], track: match[1].toUpperCase() }) : t("progress.mock.generic");
  };

  const mockAttempts: Attempt[] = mockRows.map(row => ({
    id: row.id,
    date: row.completed_at,
    title: mockLabel(row),
    score: `${row.score} / ${row.total_questions}`,
    details: [t("progress.passMarkOf", { pass: mockPassMark(row.total_questions) }), ...taken(row.duration_seconds)],
    passed: Boolean(row.passed),
  }));

  const quizAttempts: Attempt[] = quizRows.map(row => ({
    id: row.id,
    date: row.completed_at,
    title: t("progress.quiz.title", { topic: categoryName(row.quiz_title) }),
    score: `${row.score} / ${row.total_questions}`,
    details: taken(row.duration_seconds),
  }));

  const simAttempts: Attempt[] = simRuns.map(row => {
    const stations = (row.attempt_data as { stations?: { status: string }[] } | null)?.stations;
    const isRun = Array.isArray(stations);
    return {
      id: row.id,
      date: row.completed_at,
      title: isRun ? t("progress.sim.run") : STATION_KEYS[row.maneuver_id] ? t(STATION_KEYS[row.maneuver_id]) : row.maneuver_id,
      score: isRun ? t("progress.sim.cleared", { done: stations.filter(s => s.status === "cleared").length, total: stations.length }) : `${row.score}%`,
      details: [t("progress.sim.faults", { count: row.errors ?? 0 }), ...taken(row.completion_seconds)],
      passed: Boolean(row.passed),
    };
  });

  return (
    <div className="page-shell">
      {header}

      <div className="grid items-start gap-[var(--panel-gap)] lg:grid-cols-[20rem_1fr]">
        <Panel className="p-5 sm:p-6">
          <h2 className="text-xl">{t("progress.score.title")}</h2>
          <ReadinessDonut {...readiness} />
        </Panel>

        <Panel className="p-5 sm:p-6">
          <div className="flex items-baseline justify-between gap-2">
            <h2 className="text-xl">{t("progress.stand.title")}</h2>
            <span className="type-figure text-xs font-semibold text-muted-foreground tabular-nums">
              {stand.filter((r) => r.done).length} / {stand.length}
            </span>
          </div>
          <ul className="mt-3 divide-y divide-border/70">
            {stand.map((row) => (
              <li key={row.label}>
                <Link
                  to={row.to}
                  className="group -mx-2.5 flex min-h-16 items-center gap-3.5 rounded-xl px-2.5 py-3 text-foreground no-underline transition-colors hover:bg-muted/55"
                >
                  <span
                    className={cn(
                      "grid h-8 w-8 shrink-0 place-items-center rounded-full border",
                      row.done
                        ? "border-success/35 bg-success/15 text-success"
                        : row.started
                          ? "border-brand/40 bg-brand/15 text-brand-ink dark:text-brand"
                          : "border-border bg-muted/60 text-muted-foreground",
                    )}
                  >
                    {row.done ? (
                      <CheckCircle size={17} aria-label={t("progress.completed")} />
                    ) : (
                      <span aria-hidden="true" className={cn("h-2.5 w-2.5 rounded-full", row.started ? "bg-brand" : "border-2 border-current opacity-55")} />
                    )}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[0.9375rem] font-semibold leading-snug">{row.label}</span>
                    <span className="mt-0.5 block text-xs leading-relaxed text-muted-foreground sm:text-[0.8125rem]">{row.note}</span>
                  </span>
                  <span
                    className={cn(
                      "type-figure shrink-0 tabular-nums",
                      row.done
                        ? "text-base font-extrabold text-success sm:text-lg"
                        : row.started
                          ? "text-base font-extrabold text-foreground sm:text-lg"
                          : "text-sm font-semibold text-muted-foreground",
                    )}
                  >
                    {row.value}
                  </span>
                  <CaretRight size={16} className="shrink-0 opacity-35 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:opacity-80" aria-hidden="true" />
                </Link>
              </li>
            ))}
          </ul>
        </Panel>
      </div>

      {/* Playbook polish: Weekly overview, concrete achievements, and What's next */}
      <div className="grid gap-[var(--panel-gap)] lg:grid-cols-2">
        <Panel className="min-w-0 space-y-4 p-5 sm:p-6">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-lg font-bold font-heading">{isMs ? "Ringkasan 7 hari" : "Last 7 days"}</h2>
            <span className="type-figure text-xs font-semibold text-muted-foreground tabular-nums">
              {isMs ? `${streak.current} hari berturut-turut` : `${streak.current}-day streak`}
            </span>
          </div>
          <div className="grid grid-cols-3 gap-2">
            <div className="min-w-0 rounded-xl border border-border bg-muted/40 p-2.5 text-center sm:p-3">
              <p className="type-figure text-xl font-extrabold text-foreground tabular-nums">{weeklySessions}</p>
              <p className="mt-0.5 truncate text-[11px] font-medium text-muted-foreground">{isMs ? "Sesi" : "Sessions"}</p>
            </div>
            <div className="min-w-0 rounded-xl border border-border bg-muted/40 p-2.5 text-center sm:p-3">
              <p className="type-figure text-xl font-extrabold text-foreground tabular-nums">{learntSignsCount}</p>
              <p className="mt-0.5 truncate text-[11px] font-medium text-muted-foreground">{isMs ? "Tanda" : "Signs learnt"}</p>
            </div>
            <div className="min-w-0 rounded-xl border border-border bg-muted/40 p-2.5 text-center sm:p-3">
              <p className="type-figure text-xl font-extrabold text-foreground tabular-nums">{streak.best}</p>
              <p className="mt-0.5 truncate text-[11px] font-medium text-muted-foreground">{isMs ? "Terbaik" : "Best streak"}</p>
            </div>
          </div>
          {(() => {
            const nextStep = stand.find((row) => !row.done) ?? stand[0];
            return (
              <Link
                to={nextStep.to}
                className="flex min-h-12 min-w-0 items-center justify-between gap-3 rounded-xl border border-brand-ink/25 bg-brand/15 px-3.5 py-3 text-foreground no-underline transition-colors hover:bg-brand/25 sm:px-4"
              >
                <div className="min-w-0 flex-1">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-brand-ink dark:text-brand">
                    {isMs ? "Langkah seterusnya" : "What's next"}
                  </p>
                  <p className="truncate text-sm font-semibold">{nextStep.label} — {nextStep.note}</p>
                </div>
                <ArrowRight size={16} className="shrink-0 text-brand-ink dark:text-brand" aria-hidden="true" />
              </Link>
            );
          })()}
        </Panel>

        <Panel className="min-w-0 space-y-3 p-5 sm:p-6">
          <div className="flex items-baseline justify-between gap-2">
            <h2 className="text-lg font-bold font-heading">{isMs ? "Pencapaian nyata" : "Milestones"}</h2>
            <span className="type-figure text-xs font-semibold text-muted-foreground tabular-nums">
              {achievements.filter((a) => a.done).length} / {achievements.length}
            </span>
          </div>
          <ul className="grid gap-2.5 sm:grid-cols-2">
            {achievements.map((item) => (
              <li
                key={item.id}
                className={cn(
                  "flex items-center gap-3 rounded-xl border px-3.5 py-3",
                  item.done ? "border-success/35 bg-success/10" : "border-border bg-muted/30",
                )}
              >
                <span
                  className={cn(
                    "grid h-8 w-8 shrink-0 place-items-center rounded-lg",
                    item.done ? "bg-success text-success-foreground" : "bg-muted text-muted-foreground",
                  )}
                >
                  <Star size={15} weight={item.done ? "fill" : "regular"} aria-hidden="true" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold leading-snug text-foreground">{item.label}</p>
                  <p className="type-figure mt-0.5 text-[11px] tabular-nums text-muted-foreground">{item.meta}</p>
                </div>
              </li>
            ))}
          </ul>
        </Panel>
      </div>

      <section aria-labelledby="progress-history" className="space-y-4">
        <Tabs defaultValue="mocks" className="space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <h2 id="progress-history" className="text-xl sm:text-2xl">{t("progress.history.title")}</h2>
            <TabsList className="w-full sm:w-auto">
              <TabsTrigger value="mocks" className="min-h-10 flex-1 sm:flex-none">{t("progress.tab.mocks")}</TabsTrigger>
              <TabsTrigger value="quizzes" className="min-h-10 flex-1 sm:flex-none">{t("progress.tab.quizzes")}</TabsTrigger>
              <TabsTrigger value="sim" className="min-h-10 flex-1 sm:flex-none">{t("progress.tab.simulations")}</TabsTrigger>
            </TabsList>
          </div>

          <TabsContent value="mocks" className="animate-content-in">
            <Panel className="space-y-6 p-5 sm:p-6">
              {mock.trend.length >= 2 && (
                <ScoreTrendChart data={mock.trend} label={t("progress.chart.mockTrend")} limit={10} passMark={PASS_PERCENT} />
              )}
              <AttemptList
                items={mockAttempts}
                empty={t("progress.noMockAttempts")}
                emptyAction={{ label: t("dashboard.takeMockTest"), to: ROUTES.MOCK_TEST }}
              />
            </Panel>
          </TabsContent>

          <TabsContent value="quizzes" className="animate-content-in">
            <Panel className="space-y-6 p-5 sm:p-6">
              {quiz.count > 0 && (
                <div>
                  <h3 className="mb-3 text-base font-bold font-heading">{t("progress.categoryPerformance")}</h3>
                  <CategoryBreakdownBar data={quizTopics} />
                </div>
              )}
              {quiz.trend.length >= 2 && (
                <ScoreTrendChart data={quiz.trend.map((point) => ({ ...point, title: point.title ? categoryName(point.title) : undefined }))} label={t("progress.chart.quizTrend")} limit={20} />
              )}
              <AttemptList
                items={quizAttempts}
                empty={t("progress.noQuizAttempts")}
                emptyAction={{ label: t("dashboard.practiceQuiz"), to: ROUTES.QUIZ }}
              />
            </Panel>
          </TabsContent>

          <TabsContent value="sim" className="animate-content-in">
            <Panel className="space-y-6 p-5 sm:p-6">
              {sim.byManeuver.length > 0 && (
                <div>
                  <h3 className="mb-3 text-base font-bold font-heading">{t("progress.bestScoresByManeuver")}</h3>
                  <ManeuverScoresBar data={sim.byManeuver} />
                </div>
              )}
              <AttemptList
                items={simAttempts}
                empty={t("progress.noSimAttempts")}
                emptyAction={{ label: t("dashboard.startSimulations"), to: ROUTES.SIMULATIONS }}
              />
            </Panel>
          </TabsContent>
        </Tabs>
      </section>

      <p className="rounded-2xl border border-border bg-card px-5 py-3.5 text-sm leading-relaxed text-muted-foreground">{t("dashboard.note")}</p>
    </div>
  );
}
