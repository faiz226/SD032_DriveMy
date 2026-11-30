import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { Envelope, Calendar, CaretDown } from "@/components/ui/icons";
import { useAuthStore } from "@/stores/authStore";
import { useLanguage } from "@/hooks/useLanguage";
import {
  useQuizStats,
  useMockStats,
  useSimStats,
  useTheoryProgressStats,
  useOverallReadiness,
  useBestColorVisionScore,
} from "@/hooks/useProgressStats";
import { fetchStreak } from "@/services/daily.service";
import { readinessContributions } from "@/lib/readiness";
import { dateFormat } from "@/lib/intl";
import { LearnerPassCard } from "@/components/dashboard/LearnerPassCard";
import { Skeleton } from "@/components/ui/skeleton";
import { MOCK_PASS_MARK, MOCK_TOTAL_QUESTIONS, TOTAL_SIMULATION_MANEUVERS } from "@/lib/constants";
import type { TranslationKey } from "@/lib/translations/en";
import { AvatarEditor } from "./AvatarEditor";
import { MilestoneRow, SettingsPanel, type MilestoneState } from "./SettingsPrimitives";

const PASS_PERCENT = Math.round((MOCK_PASS_MARK / MOCK_TOTAL_QUESTIONS) * 100);

export function ProfileMilestonesSection() {
  const { t, language } = useLanguage();
  const { user } = useAuthStore();

  const displayName =
    (user?.user_metadata?.["full_name"] as string | undefined) ??
    user?.email?.split("@")[0] ??
    "";
  const memberSince = user?.created_at
    ? dateFormat(language === "ms" ? "ms-MY" : "en-MY", {
        day: "numeric",
        month: "short",
        year: "numeric",
      }).format(new Date(user.created_at))
    : "-";

  const { data: theory, isPending: theoryPending } = useTheoryProgressStats();
  const { data: readiness, isPending: readinessPending } = useOverallReadiness();
  const { data: quizStats, isPending: quizPending } = useQuizStats();
  const { data: mockStats, isPending: mockPending } = useMockStats();
  const { data: simStats, isPending: simsPending } = useSimStats();
  const { data: colorBest, isPending: colorPending } = useBestColorVisionScore();
  const { data: streak } = useQuery({ queryKey: ["daily-practice", "streak"], queryFn: fetchStreak });
  const contrib = readinessContributions({
    mock: readiness?.mockPct ?? 0,
    quiz: readiness?.quizPct ?? 0,
    theory: readiness?.theoryPct ?? 0,
    sim: readiness?.simPct ?? 0,
  });

  const quizBest = quizStats?.best ?? 0;
  const mockBest = mockStats?.best ?? 0;
  const simsDone = simStats?.cleared ?? 0;

  const statusLabel = (state: MilestoneState): string => {
    const key: Record<MilestoneState, TranslationKey> = {
      complete: "profile.status.complete",
      inProgress: "profile.status.inProgress",
      notStarted: "profile.status.notStarted",
    };
    return t(key[state]);
  };

  const theoryPct = theory?.percentage ?? 0;
  const theoryState: MilestoneState =
    theoryPct >= 100 ? "complete" : theoryPct > 0 ? "inProgress" : "notStarted";
  const quizState: MilestoneState =
    quizBest >= PASS_PERCENT ? "complete" : quizBest > 0 ? "inProgress" : "notStarted";
  const mockState: MilestoneState =
    mockBest >= PASS_PERCENT ? "complete" : mockBest > 0 ? "inProgress" : "notStarted";
  const simState: MilestoneState =
    simsDone >= TOTAL_SIMULATION_MANEUVERS ? "complete" : simsDone > 0 ? "inProgress" : "notStarted";
  const colorState: MilestoneState =
    colorBest !== null && colorBest !== undefined
      ? colorBest >= 100
        ? "complete"
        : "inProgress"
      : "notStarted";

  const readinessLabel = useMemo(() => {
    const composite = readiness?.composite ?? 0;
    if (composite >= 75) return t("profile.status.ready");
    if (composite >= 50) return t("profile.status.gettingThere");
    return t("profile.status.notReady");
  }, [readiness?.composite, t]);

  const readinessState: MilestoneState =
    (readiness?.composite ?? 0) >= 75
      ? "complete"
      : (readiness?.composite ?? 0) > 0
        ? "inProgress"
        : "notStarted";

  const isLoading =
    theoryPending ||
    quizPending ||
    mockPending ||
    simsPending ||
    colorPending ||
    readinessPending;

  return (
    <div className="space-y-6">
      <LearnerPassCard
        compact
        theoryPoints={contrib.mock + contrib.quiz + contrib.theory}
        practicalPoints={contrib.sim}
        lReady={mockBest >= PASS_PERCENT}
        pReady={(readiness?.composite ?? 0) >= 100}
        streakDays={streak?.current ?? 0}
      />
      <SettingsPanel title={t("nav.profile")}>
      {/* Identity header row */}
      <div className="px-4 py-4 sm:px-5">
        <AvatarEditor displayName={displayName} />
      </div>

      {/* Email row */}
      <div className="flex items-center justify-between gap-4 px-4 py-3.5 sm:px-5 min-h-12">
        <span className="inline-flex items-center gap-2.5 text-sm text-muted-foreground">
          <Envelope className="h-4 w-4 shrink-0" weight="regular" aria-hidden="true" />
          {t("profile.email")}
        </span>
        <span className="text-sm font-medium text-foreground truncate text-right">
          {user?.email ?? "-"}
        </span>
      </div>

      {/* Member since row */}
      <div className="flex items-center justify-between gap-4 px-4 py-3.5 sm:px-5 min-h-12">
        <span className="inline-flex items-center gap-2.5 text-sm text-muted-foreground">
          <Calendar className="h-4 w-4 shrink-0" weight="regular" aria-hidden="true" />
          {t("profile.memberSince")}
        </span>
        <span className="text-sm font-tabular-nums font-medium text-foreground">
          {memberSince}
        </span>
      </div>

      {/* Progressive disclosure for Licensing milestones (keeps Settings scannable without losing access) */}
      <details className="group">
        <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 px-4 py-3.5 sm:px-5 text-sm font-medium text-foreground transition-colors hover:bg-muted/45 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring">
          <span>{t("profile.licensingMilestones")}</span>
          <span className="inline-flex items-center gap-2 text-xs font-tabular-nums text-muted-foreground">
            <span>
              {readiness
                ? t("profile.readinessScore", { score: Math.round(readiness.composite) })
                : "-"}
            </span>
            <CaretDown
              size={14}
              className="transition-transform duration-200 group-open:rotate-180"
              aria-hidden="true"
            />
          </span>
        </summary>
        <div className="border-t border-border/50 bg-muted/20 px-4 py-2 sm:px-5 divide-y divide-border/50">
          {isLoading ? (
            Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="flex items-center justify-between py-2.5">
                <Skeleton className="h-4 w-32" />
                <Skeleton className="h-4 w-16" />
              </div>
            ))
          ) : (
            <>
              <MilestoneRow
                module={t("profile.milestone.theory")}
                result={`${Math.round(theoryPct)}% (${theory?.completedModules ?? 0}/${theory?.totalModules ?? 12})`}
                state={theoryState}
                stateLabel={statusLabel(theoryState)}
              />
              <MilestoneRow
                module={t("profile.milestone.quiz")}
                result={quizBest > 0 ? `${Math.round(quizBest)}%` : "-"}
                state={quizState}
                stateLabel={statusLabel(quizState)}
              />
              <MilestoneRow
                module={t("profile.milestone.mock")}
                result={mockBest > 0 ? `${Math.round(mockBest)}%` : "-"}
                state={mockState}
                stateLabel={statusLabel(mockState)}
              />
              <MilestoneRow
                module={t("profile.milestone.simulator")}
                result={`${simsDone}/${TOTAL_SIMULATION_MANEUVERS}`}
                state={simState}
                stateLabel={statusLabel(simState)}
              />
              <MilestoneRow
                module={t("profile.milestone.color")}
                result={
                  colorBest !== null && colorBest !== undefined
                    ? `${Math.round(colorBest)}%`
                    : "-"
                }
                state={colorState}
                stateLabel={statusLabel(colorState)}
              />
              <MilestoneRow
                module={t("profile.milestone.examReadiness")}
                result={
                  readiness
                    ? t("profile.readinessScore", { score: Math.round(readiness.composite) })
                    : "-"
                }
                state={readinessState}
                stateLabel={readinessLabel}
              />
            </>
          )}
        </div>
      </details>
      </SettingsPanel>
    </div>
  );
}
