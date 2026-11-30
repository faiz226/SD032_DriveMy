import { useEffect, useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { CheckCircle, Info } from "@/components/ui/icons";
import { Checkbox } from "@/components/ui/checkbox";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useLanguage } from "@/hooks/useLanguage";
import { useMockStats } from "@/hooks/useProgressStats";
import { useAuthStore } from "@/stores/authStore";
import { clearProgress, loadProgress, PROGRESS_SCOPES } from "@/lib/testProgress";
import { MOCK_COMBINED_SET_COUNT, MOCK_PASS_MARK, MOCK_TIME_LIMIT, MOCK_TOTAL_QUESTIONS } from "@/lib/constants";
import { randomMockSetId } from "@/lib/exam/scoring";
import type { TranslationKey } from "@/lib/translations";
import type { LicenseTrack, MockTestResult } from "@/types/database";

const TRACK_STORAGE_KEY = "drivemy-license-track";

interface TestLaunchPanelProps {
  mode: "quiz" | "mock";
  t: (key: TranslationKey, params?: Record<string, string | number>) => string;
  onStart: (config: { language: "en" | "ms"; setId?: string }) => void;
}

const launchSchema = z.object({
  setId: z.string().optional(),
  rulesAccepted: z.boolean().optional(),
});
type LaunchForm = z.infer<typeof launchSchema>;

const KPP_SECTIONS = [
  { id: "A", titleKey: "launch.sectionA", descKey: "launch.sectionADesc", count: 15 },
  { id: "B", titleKey: "launch.sectionB", descKey: "launch.sectionBDesc", count: 25 },
  { id: "C", titleKey: "launch.sectionC", descKey: "launch.sectionCDesc", count: 15 },
] as const;

const MOCK_NUMBERS = [
  { num: 1, titleKey: "launch.mock1", descKey: "launch.mockDesc" },
  { num: 2, titleKey: "launch.mock2", descKey: "launch.mockDesc" },
] as const;

function buildQuizSetId(part: string, setNum: number, track: LicenseTrack): string {
  if (part === "A") return `quiz-a-${setNum}`;
  if (part === "B") return `quiz-b-${setNum}`;
  return track === "D" ? `quiz-c-d-${setNum}` : `quiz-c-da-${setNum}`;
}

function buildMockSetId(setNum: number, track: LicenseTrack): string {
  return track === "D" ? `mock-d-combined-${setNum}` : `mock-da-combined-${setNum}`;
}

/** Newest attempt per mock set number for this class. */
export function lastMockAttempts(history: MockTestResult[], track: LicenseTrack) {
  const last = new Map<number, MockTestResult>();
  for (const row of history) {
    const set = MOCK_NUMBERS.find((m) => buildMockSetId(m.num, track) === row.set_id);
    if (!set) continue;
    const prev = last.get(set.num);
    if (!prev || Date.parse(row.completed_at) > Date.parse(prev.completed_at)) last.set(set.num, row);
  }
  return last;
}

/** The set to suggest: one never tried, else the one tried longest ago. */
export function nextMockSet(last: Map<number, MockTestResult>) {
  const at = (num: number) => {
    const row = last.get(num);
    return row ? Date.parse(row.completed_at) || 0 : -Infinity;
  };
  return MOCK_NUMBERS.reduce((a, b) => (at(b.num) < at(a.num) ? b : a)).num;
}

function readInitialTrack(): LicenseTrack {
  try {
    return localStorage.getItem(TRACK_STORAGE_KEY) === "D" ? "D" : "DA";
  } catch {
    return "DA";
  }
}

export function TestLaunchPanel({ mode, t, onStart }: TestLaunchPanelProps) {
  const { language } = useLanguage();
  const [initialTrack] = useState<LicenseTrack>(readInitialTrack);
  const [track, setTrack] = useState<LicenseTrack>(initialTrack);
  // Pre-select Part A + Set 1 in quiz mode so the primary Start button is
  // immediately active without forcing two extra clicks (Hick's Law).
  const [selectedPart, setSelectedPart] = useState<string | null>(mode === "quiz" ? "A" : null);
  const [selectedPracticeNum, setSelectedPracticeNum] = useState<number>(1);
  const [selectedMockNum, setSelectedMockNum] = useState<number | "random" | null>(mode === "mock" ? "random" : null);

  const { register, handleSubmit, watch, setValue } = useForm<LaunchForm>({
    resolver: zodResolver(launchSchema),
    defaultValues: {
      setId: mode === "quiz" ? buildQuizSetId("A", 1, initialTrack) : "random",
      rulesAccepted: false,
    },
  });

  const selectedSet = watch("setId");
  const rulesAccepted = watch("rulesAccepted") || false;

  // Mock only: what the learner has already sat, per set, for this class.
  const { data: mockStats } = useMockStats(mode === "mock");
  const lastAttempts = useMemo(
    () => (mode === "mock" && mockStats ? lastMockAttempts(mockStats.history, track) : null),
    [mode, mockStats, track]
  );

  // Keep "random" (1..MOCK_COMBINED_SET_COUNT) as default unless the learner explicitly picked a fixed set.
  useEffect(() => {
    if (!lastAttempts || selectedMockNum === "random") return;
    const num = nextMockSet(lastAttempts);
    setSelectedMockNum(num);
    setValue("setId", buildMockSetId(num, track));
  }, [lastAttempts, selectedMockNum, setValue, track]);

  const handleTrackChange = (nextTrack: LicenseTrack) => {
    setTrack(nextTrack);
    try {
      localStorage.setItem(TRACK_STORAGE_KEY, nextTrack);
    } catch {
      // Ignore storage failures
    }
    if (mode === "quiz" && selectedPart) {
      setValue("setId", buildQuizSetId(selectedPart, selectedPracticeNum, nextTrack));
    } else if (mode === "mock" && selectedMockNum !== null) {
      setValue("setId", selectedMockNum === "random" ? "random" : buildMockSetId(selectedMockNum, nextTrack));
    }
  };

  const handleSelectPart = (partId: string) => {
    setSelectedPart(partId);
    setValue("setId", buildQuizSetId(partId, selectedPracticeNum, track));
  };

  const handleSelectPracticeNum = (num: number) => {
    setSelectedPracticeNum(num);
    const activePart = selectedPart || "A";
    if (!selectedPart) setSelectedPart("A");
    setValue("setId", buildQuizSetId(activePart, num, track));
  };

  const handleSelectMockNum = (num: number | "random") => {
    setSelectedMockNum(num);
    setValue("setId", num === "random" ? "random" : buildMockSetId(num, track));
  };

  const onSubmit = (data: LaunchForm) => {
    if (mode === "mock" && (selectedMockNum === "random" || data.setId === "random")) {
      onStart({ language, setId: randomMockSetId(track, MOCK_COMBINED_SET_COUNT) });
      return;
    }
    const fallbackSet = mode === "quiz"
      ? buildQuizSetId(selectedPart || "A", selectedPracticeNum, track)
      : buildMockSetId(typeof selectedMockNum === "number" ? selectedMockNum : 1, track);
    onStart({ language, setId: data.setId || fallbackSet });
  };

  const isSubmitDisabled = mode === "quiz" ? !selectedSet : (!selectedSet || !rulesAccepted);

  // An unfinished mock for the picked set: say where it was left, and offer to continue it (the clock is still running) or start over.
  const userId = useAuthStore((s) => s.user?.id);
  const saved = mode === "mock" && selectedSet && userId ? loadProgress<{ answers?: Record<string, number>; currentIndex?: number }>(PROGRESS_SCOPES.mock(selectedSet), userId) : null;
  const minutesLeft = saved ? Math.max(0, Math.ceil((MOCK_TIME_LIMIT - (Date.now() - saved.startedAt) / 1000) / 60)) : 0;
  const resumeAt = (saved?.data.currentIndex ?? Object.keys(saved?.data.answers ?? {}).length) + 1;

  let buttonLabel = t("launch.btnMasterRoad");
  if (mode === "mock") {
    if (!selectedSet) {
      buttonLabel = t("launch.btnSelectMock");
    } else if (!rulesAccepted) {
      buttonLabel = t("launch.btnAcceptRules");
    } else if (saved) {
      buttonLabel = t("launch.btnContinueMock", { n: resumeAt });
    } else {
      buttonLabel = t("launch.btnStartMock");
    }
  }

  const activePartConfig = KPP_SECTIONS.find((s) => s.id === (selectedPart || "A")) ?? KPP_SECTIONS[0];

  return (
    <div className="mx-auto w-full max-w-2xl">
      <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-5 sm:gap-6">
        <header>
          <h1 className="page-title">
            {mode === "quiz" ? t("launch.quizMaster") : t("launch.mockExam")}
          </h1>
          <p className="page-lead mt-1.5 text-pretty">
            {mode === "quiz" ? t("launch.quizMasterDesc") : t("launch.mockInfo")}
          </p>
        </header>

        {/* Transmission Class Selector — compact 2-column row so full setup fits in ~1 phone screen */}
        <fieldset className="min-w-0">
          <legend className="mb-2 font-heading text-sm font-bold tracking-tight text-foreground sm:text-base">
            {t("launch.licenseTrack")}
          </legend>
          <div className="grid grid-cols-2 gap-2.5">
            {([
              { id: "DA" as const, titleKey: "launch.trackDA" },
              { id: "D" as const, titleKey: "launch.trackD" },
            ]).map((item) => {
              const isSelected = track === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleTrackChange(item.id)}
                  aria-pressed={isSelected}
                  className={cn(
                    "tile flex min-h-14 w-full min-w-0 items-center gap-2.5 p-3 text-left sm:p-3.5",
                    isSelected ? "tile-selected" : "tile-open"
                  )}
                >
                  <span
                    aria-hidden
                    className={cn(
                      "type-figure grid h-9 w-9 shrink-0 place-items-center rounded-lg text-xs transition-colors duration-150 sm:h-10 sm:w-10 sm:text-sm",
                      isSelected ? "bg-brand text-brand-foreground" : "bg-muted text-muted-foreground"
                    )}
                  >
                    {item.id}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-semibold leading-tight sm:text-base">
                      {t(item.titleKey as TranslationKey)}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
        </fieldset>

        {mode === "quiz" ? (
          <>
            <fieldset className="min-w-0">
              <legend className="mb-2 font-heading text-sm font-bold tracking-tight text-foreground sm:text-base">
                {t("launch.selectSection")}
              </legend>
              <div className="grid grid-cols-3 gap-2.5">
                {KPP_SECTIONS.map((sec) => {
                  const isSelected = selectedPart === sec.id;
                  return (
                    <button
                      key={sec.id}
                      type="button"
                      onClick={() => handleSelectPart(sec.id)}
                      aria-pressed={isSelected}
                      className={cn(
                        "tile flex min-h-[5.5rem] w-full min-w-0 flex-col items-start gap-1.5 p-3 text-left sm:p-3.5",
                        isSelected ? "tile-selected" : "tile-open"
                      )}
                    >
                      <div className="flex w-full items-center justify-between gap-1">
                        <span
                          aria-hidden
                          className={cn(
                            "type-figure grid h-8 w-8 shrink-0 place-items-center rounded-lg text-sm transition-colors duration-150",
                            isSelected ? "bg-brand text-brand-foreground" : "bg-muted text-muted-foreground"
                          )}
                        >
                          {sec.id}
                        </span>
                        <span className="type-figure text-xs text-muted-foreground">{sec.count}Q</span>
                      </div>
                      <span className="min-w-0">
                        <span className="block text-sm font-semibold leading-tight sm:text-base">
                          {t(sec.titleKey as TranslationKey)}
                        </span>
                        <span className="mt-0.5 block line-clamp-2 text-[0.75rem] leading-snug text-muted-foreground">
                          {t(sec.descKey as TranslationKey)}
                        </span>
                      </span>
                    </button>
                  );
                })}
              </div>
            </fieldset>

            <fieldset className="min-w-0">
              <legend className="mb-2 font-heading text-sm font-bold tracking-tight text-foreground sm:text-base">
                {t("launch.selectPracticeSet")}
              </legend>
              <div className="grid grid-cols-3 gap-2.5">
                {[1, 2, 3].map((num) => {
                  const isSelected = Boolean(selectedPart) && selectedPracticeNum === num;
                  return (
                    <button
                      key={num}
                      type="button"
                      onClick={() => handleSelectPracticeNum(num)}
                      aria-pressed={isSelected}
                      className={cn(
                        "tile flex min-h-14 items-center gap-2 p-2.5 text-left sm:p-3",
                        isSelected ? "tile-selected" : "tile-open"
                      )}
                    >
                      <span
                        aria-hidden
                        className={cn(
                          "type-figure grid h-8 w-8 shrink-0 place-items-center rounded-lg text-sm transition-colors duration-150",
                          isSelected ? "bg-brand text-brand-foreground" : "bg-muted text-muted-foreground"
                        )}
                      >
                        {num}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-sm font-semibold leading-tight">
                          {t("launch.practiceSetNum", { num })}
                        </span>
                        <span className="mt-0.5 block text-xs leading-tight text-muted-foreground">
                          <span className="sm:hidden">{activePartConfig.count}Q</span>
                          <span className="hidden sm:inline">{t("launch.practiceSetQuestions", { count: activePartConfig.count })}</span>
                        </span>
                      </span>
                    </button>
                  );
                })}
              </div>
              <input type="hidden" {...register("setId")} />
            </fieldset>
          </>
        ) : (
          <fieldset className="min-w-0">
            <legend className="mb-2 font-heading text-sm font-bold tracking-tight text-foreground sm:text-base">
              {t("launch.chooseMock")}
            </legend>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
              <button
                type="button"
                onClick={() => handleSelectMockNum("random")}
                aria-pressed={selectedMockNum === "random"}
                className={cn(
                  "tile flex min-h-[5.5rem] w-full min-w-0 flex-col items-start gap-2 p-3.5 text-left",
                  selectedMockNum === "random" ? "tile-selected" : "tile-open"
                )}
              >
                <span
                  aria-hidden
                  className={cn(
                    "type-figure grid h-9 w-9 shrink-0 place-items-center rounded-lg text-sm transition-colors duration-150",
                    selectedMockNum === "random" ? "bg-brand text-brand-foreground" : "bg-muted text-muted-foreground"
                  )}
                >
                  ?
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-semibold leading-snug sm:text-base">
                    {language === "ms" ? "Set rawak (1–8)" : "Random set (1–8)"}
                  </span>
                  <span className="mt-0.5 block text-xs leading-snug text-muted-foreground sm:text-sm">
                    {language === "ms"
                      ? "Pilih 1 daripada 8 set gabungan & susun soalan secara rawak"
                      : "Draws 1 of 8 combined sets in shuffled order like KPP01"}
                  </span>
                </span>
              </button>
              {MOCK_NUMBERS.map((sec) => {
                const isSelected = selectedMockNum === sec.num;
                const last = lastAttempts?.get(sec.num);
                return (
                  <button
                    key={sec.num}
                    type="button"
                    onClick={() => handleSelectMockNum(sec.num)}
                    aria-pressed={isSelected}
                    className={cn(
                      "tile flex min-h-[5.5rem] w-full min-w-0 flex-col items-start gap-2 p-3.5 text-left",
                      isSelected ? "tile-selected" : "tile-open"
                    )}
                  >
                    <span
                      aria-hidden
                      className={cn(
                        "type-figure grid h-9 w-9 shrink-0 place-items-center rounded-lg text-sm transition-colors duration-150",
                        isSelected ? "bg-brand text-brand-foreground" : "bg-muted text-muted-foreground"
                      )}
                    >
                      {sec.num}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-semibold leading-snug sm:text-base">
                        {t(sec.titleKey as TranslationKey)}
                      </span>
                      <span className="mt-0.5 block text-xs leading-snug text-muted-foreground sm:text-sm">
                        {t(sec.descKey as TranslationKey)}
                      </span>
                      {lastAttempts && (
                        <span className={cn("mt-1 block text-xs font-semibold leading-snug tabular-nums sm:text-sm", !last && "font-medium text-muted-foreground")}>
                          {last
                            ? t("launch.mockLast", { score: last.score, total: last.total_questions })
                            : t("launch.mockNotTried")}
                        </span>
                      )}
                    </span>
                  </button>
                );
              })}
            </div>
            <input type="hidden" {...register("setId")} />
          </fieldset>
        )}

        {/* The rules gate the button, so they come before it. */}
        {mode === "mock" && (
          <section className="panel p-4 sm:p-5 space-y-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-heading text-sm font-bold tracking-tight text-foreground sm:text-base">
                {t("launch.examRules")}
              </h2>
              <span className="pill pill-neutral type-figure text-xs">
                {t("launch.mockFormatBadge", {
                  total: MOCK_TOTAL_QUESTIONS,
                  pass: MOCK_PASS_MARK,
                  minutes: Math.round(MOCK_TIME_LIMIT / 60),
                })}
              </span>
            </div>

            {/* Honest differences between DriveMy practice and the real JPJ KPP01 computer exam (F16) */}
            <div className="rounded-xl border border-border/80 bg-muted/35 p-3.5 space-y-2">
              <p className="flex items-center gap-1.5 text-xs font-bold text-foreground">
                <Info size={15} className="shrink-0 text-brand-ink dark:text-brand" aria-hidden />
                {t("launch.mockDiffTitle")}
              </p>
              <ul className="space-y-1.5 text-xs leading-relaxed text-muted-foreground list-disc pl-4">
                <li>{t("launch.mockDiffCount", { total: MOCK_TOTAL_QUESTIONS, pass: MOCK_PASS_MARK })}</li>
                <li>{t("launch.mockDiffColor")}</li>
                <li>{t("launch.mockDiffOrder")}</li>
              </ul>
            </div>

            <ul className="space-y-1.5 text-sm text-muted-foreground">
              <li className="flex gap-2.5">
                <CheckCircle size={18} weight="duotone" className="mt-px shrink-0 text-brand-ink" aria-hidden />
                <span>{t("launch.rule3")}</span>
              </li>
            </ul>
            <div className="flex min-h-11 items-center gap-3 border-t border-border pt-2">
              <Checkbox
                id="rulesAccepted"
                checked={rulesAccepted}
                onCheckedChange={(checked) => setValue("rulesAccepted", !!checked)}
                className="h-5 w-5 shrink-0"
              />
              <label htmlFor="rulesAccepted" className="flex min-h-11 flex-1 cursor-pointer select-none items-center py-1.5 text-sm leading-relaxed">
                {t("launch.acceptRules")}
              </label>
            </div>
          </section>
        )}

        <div>
          {saved && (
            <p role="status" className="mb-3 rounded-xl border border-brand-ink/25 bg-brand/15 p-3 text-sm font-medium">
              {t("launch.resumeNotice", { n: resumeAt, minutes: minutesLeft })}
            </p>
          )}
          {/* Plain clear action label without decorative icons (Finding 9 — Occam's Razor). */}
          <Button
            type="submit"
            variant="brand"
            size="lg"
            disabled={isSubmitDisabled}
            className={cn(
              "min-h-12 w-full text-base",
              isSubmitDisabled && "bg-muted text-muted-foreground shadow-none hover:bg-muted disabled:opacity-100"
            )}
          >
            <span className="truncate">{buttonLabel}</span>
          </Button>
          {saved && !isSubmitDisabled && (
            <Button
              type="button"
              variant="outline"
              size="lg"
              className="mt-3 min-h-11 w-full"
              onClick={() => {
                clearProgress(PROGRESS_SCOPES.mock(selectedSet!), userId!);
                onStart({ language, setId: selectedSet });
              }}
            >
              {t("launch.btnNewMock")}
            </Button>
          )}

        </div>
      </form>
    </div>
  );
}
