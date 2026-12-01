import { useEffect, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { useLanguage } from "@/hooks/useLanguage";
import { useAuthStore } from "@/stores/authStore";
import { useActivityStore } from "@/stores/activityStore";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { StartOverDialog } from "@/components/exam/StartOverDialog";
import { Panel, Pill, type PillTone } from "@/components/ui/surface";
import { ArrowClockwise, ArrowCounterClockwise, ArrowLeft, ArrowRight, CheckCircle, Clock, Eye, Info, Sun, Warning } from "@/components/ui/icons";
import { DEFICIENT_MAX, NORMAL_MIN, SCREENING_PLATES, PLATES, plateImage, scoreTest, type Plate, type Reading } from "@/content/color-vision";
import { saveProgress, loadProgress, clearProgress, PROGRESS_SCOPES } from "@/lib/testProgress";
import { saveColourResult } from "@/lib/colourResult";
import { learnerKeys } from "@/lib/queryKeys";
import type { TranslationKey } from "@/lib/translations";
import { cn } from "@/lib/utils";

/** An unfinished test, kept on the device so a stray tap on the menu does not lose it. */
interface SavedTest {
  answers: Record<number, string>;
  index: number;
}

const READING: Record<Reading, { key: TranslationKey; tone: PillTone }> = {
  normal: { key: "color.reading.normal", tone: "success" },
  redGreen: { key: "color.reading.redGreen", tone: "warning" },
  protan: { key: "color.reading.protan", tone: "warning" },
  deutan: { key: "color.reading.deutan", tone: "warning" },
  other: { key: "color.reading.other", tone: "neutral" },
};

/** A plate as the learner sees it: round, like the printed card, so its white margin never shows on a dark card. */
function PlateImage({ plate, className }: { plate: Plate; className?: string }) {
  const { t } = useLanguage();
  return (
    <span className={cn("block aspect-square shrink-0 overflow-hidden rounded-full bg-card shadow-sm ring-1 ring-border dark:bg-white dark:ring-white/25", className)}>
      <img src={plateImage(plate.n)} alt={t("color.plateAlt", { num: plate.n })} className="h-full w-full scale-[1.04] object-cover mix-blend-multiply dark:mix-blend-normal" width={233} height={233} />
    </span>
  );
}

export function ColorVisionPage() {
  const { t, language } = useLanguage();
  const user = useAuthStore(s => s.user);
  const queryClient = useQueryClient();

  // Read once, before the first paint, so a resumed test opens on the plate the learner left.
  const [restored] = useState(() => {
    const saved = user?.id ? loadProgress<SavedTest>(PROGRESS_SCOPES.colorVision, user.id) : null;
    // A snapshot from the old shuffled test has no plain index: start fresh rather than land on a wrong plate.
    return saved && typeof saved.data.index === "number" && saved.data.answers ? saved : null;
  });
  const [phase, setPhase] = useState<"intro" | "test" | "result">(restored ? "test" : "intro");
  const [answers, setAnswers] = useState<Record<number, string>>(restored?.data.answers ?? {});
  const [index, setIndex] = useState(restored?.data.index ?? 0);
  const [draft, setDraft] = useState(() => (restored ? restored.data.answers[PLATES[restored.data.index].n] ?? "" : ""));
  const [showAll, setShowAll] = useState(false);
  const [showStartOver, setShowStartOver] = useState(false);
  const startedAt = useRef(restored?.startedAt ?? Date.now());
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (restored) toast.success(t("color.resumed"));
    // Once, for a resumed test only.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Snapshot after every answer; the inactivity sign-out waits while a test is running.
  useEffect(() => {
    if (phase !== "test" || !user?.id) return;
    saveProgress<SavedTest>(PROGRESS_SCOPES.colorVision, user.id, startedAt.current, { answers, index });
  }, [phase, answers, index, user?.id]);

  useEffect(() => {
    if (phase !== "test") return;
    const { beginTest, endTest } = useActivityStore.getState();
    beginTest();
    return endTest;
  }, [phase]);

  useEffect(() => {
    if (phase !== "test" || Object.keys(answers).length === 0) return;
    const warn = (e: BeforeUnloadEvent) => { e.preventDefault(); e.returnValue = ""; };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [phase, answers]);

  const plate = PLATES[index];

  const start = () => {
    startedAt.current = Date.now();
    setShowAll(false);
    setAnswers({});
    setIndex(0);
    setDraft("");
    setPhase("test");
  };

  // Start over: clear the answers and the saved snapshot and go back to plate 1.
  const startOver = () => {
    setShowStartOver(false);
    if (user?.id) clearProgress(PROGRESS_SCOPES.colorVision, user.id);
    start();
  };

  const goTo = (next: number, all: Record<number, string>, focusInput = true) => {
    setIndex(next);
    setDraft(all[PLATES[next].n] ?? "");
    if (focusInput) input.current?.focus();
  };

  const answer = (value: string) => {
    const next = { ...answers, [plate.n]: value };
    setAnswers(next);
    const isCoarsePointer = typeof window !== "undefined" && window.matchMedia("(pointer: coarse)").matches;
    const focusInput = !(value === "" && isCoarsePointer);
    if (index < PLATES.length - 1) return goTo(index + 1, next, focusInput);

    if (user?.id) {
      clearProgress(PROGRESS_SCOPES.colorVision, user.id);
      // The result is health-related and stays on this device: nothing is sent to the server. A test whose
      // plate 1 was missed says nothing about the learner's eyes, so it is not remembered.
      const score = scoreTest(next);
      if (score.outcome !== "invalid") {
        const best = saveColourResult(user.id, Math.round((score.normal / PLATES.length) * 100));
        queryClient.setQueryData(learnerKeys.profileBest("color", user.id), best);
      }
    }
    setPhase("result");
  };

  if (phase === "intro") {
    return (
      <div className="page-shell">
        <header className="page-header">
          <h1 className="page-title">{t("color.title")}</h1>
          <p className="page-lead">{t("color.lead")}</p>
        </header>

        <Panel className="grid items-center gap-5 p-5 sm:p-7 md:grid-cols-[minmax(0,1fr)_auto]">
          <PlateImage plate={PLATES[0]} className="order-first mx-auto w-36 sm:w-48 md:order-last" />
          <div className="min-w-0 max-w-readable space-y-4">
            <ul className="space-y-2.5 text-sm text-foreground">
              <li className="flex items-center gap-2.5">
                <Clock size={18} className="shrink-0 text-brand-ink dark:text-brand" aria-hidden="true" />
                <span>{t("color.how.plates")} {t("color.how.first")}</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Sun size={18} className="shrink-0 text-brand-ink dark:text-brand" aria-hidden="true" />
                <span>{t("color.setup.brightness")} {t("color.setup.filters")}</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Eye size={18} className="shrink-0 text-brand-ink dark:text-brand" aria-hidden="true" />
                <span>{t("color.note")}</span>
              </li>
            </ul>
            <Button variant="brand" size="lg" onClick={start} className="w-full sm:w-auto">
              {t("color.start")}
              <ArrowRight aria-hidden="true" />
            </Button>
          </div>
        </Panel>

        <p className="flex max-w-readable items-start gap-2 text-xs text-muted-foreground">
          <Info size={16} className="mt-0.5 shrink-0 text-muted-foreground" aria-hidden="true" />
          <span>{t("color.jpjSeparateNote")}</span>
        </p>
      </div>
    );
  }

  if (phase === "test") {
    const last = index === PLATES.length - 1;
    return (
      <div className="page-shell">
        <header className="page-header">
          <h1 className="page-title">{t("color.title")}</h1>
        </header>
        <Panel className="mx-auto w-full max-w-xl p-5 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 text-sm">
            <p className="type-figure" aria-live="polite">{t("color.plate", { current: index + 1, total: PLATES.length })}</p>
            <div className="-mr-3 flex flex-wrap items-center gap-1">
              <Button
                variant="ghost"
                tabIndex={index > 0 ? 0 : -1}
                aria-hidden={index === 0 ? true : undefined}
                disabled={index === 0}
                className={cn("min-h-11 px-3", index === 0 && "invisible pointer-events-none")}
                onClick={() => goTo(index - 1, answers)}
              >
                <ArrowLeft aria-hidden="true" />
                {t("color.previous")}
              </Button>
              <Button variant="ghost" className="min-h-11 px-3" onClick={() => setShowStartOver(true)}>
                <ArrowCounterClockwise aria-hidden="true" />
                {t("exam.startOver")}
              </Button>
            </div>
          </div>
          <Progress value={((index + 1) / PLATES.length) * 100} className="mt-3" aria-label={t("color.plate", { current: index + 1, total: PLATES.length })} />

          <PlateImage key={plate.n} plate={plate} className="mx-auto my-8 w-[min(15rem,70vw)] sm:w-72" />

          <form
            className="mx-auto max-w-sm space-y-3"
            onSubmit={e => { e.preventDefault(); if (draft) answer(draft); }}
          >
            <label htmlFor="plate-answer" className="block text-center font-bold">{t("color.question")}</label>
            <input
              ref={input}
              id="plate-answer"
              type="text"
              inputMode="numeric"
              autoComplete="off"
              pattern="[0-9]*"
              maxLength={2}
              autoFocus
              value={draft}
              onChange={e => setDraft(e.target.value.replace(/\D/g, ""))}
              className="type-figure h-16 w-full rounded-xl border border-input bg-card text-center text-3xl transition-base focus-visible:border-brand-ink focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand-ink/20"
            />
            <div className="grid grid-cols-2 gap-3">
              <Button type="button" variant="outline" size="lg" onClick={() => answer("")}>
                {t("color.nothing")}
              </Button>
              <Button type="submit" variant="brand" size="lg" disabled={!draft}>
                {last ? t("color.finish") : t("color.next")}
              </Button>
            </div>
          </form>
        </Panel>
        <StartOverDialog open={showStartOver} onOpenChange={setShowStartOver} onConfirm={startOver} />
      </div>
    );
  }

  const result = scoreTest(answers);
  const verdict = {
    clear: { accent: "border-success/55", iconClass: "text-success", icon: CheckCircle, title: t("color.result.clear.title"), body: t("color.result.clear.body", { count: result.screening }) },
    inconclusive: { accent: "border-brand-ink/50", iconClass: "text-brand-ink", icon: Warning, title: t("color.result.inconclusive.title"), body: t("color.result.inconclusive.body", { count: result.screening }) },
    check: { accent: "border-brand-ink/50", iconClass: "text-brand-ink", icon: Warning, title: t("color.result.check.title"), body: t("color.result.check.body", { count: result.screening }) },
    invalid: { accent: "border-destructive/55", iconClass: "text-destructive", icon: Warning, title: t("color.result.invalid.title"), body: t("color.result.invalid.body") },
  }[result.outcome];
  const VerdictIcon = verdict.icon;

  const filterDifferLabel = language === "ms" ? "Berbeza sahaja" : "Differing only";
  const filterAllLabel = language === "ms" ? `Semua ${PLATES.length} plat` : `All ${PLATES.length} plates`;

  return (
    <div className="page-shell">
      <header className="page-header">
        <h1 className="page-title">{t("color.result.title")}</h1>
      </header>

      <Panel role="region" className={cn("p-5 sm:p-8", verdict.accent)} aria-labelledby="color-verdict">
        <div className="max-w-readable space-y-3">
          <h2 id="color-verdict" className="flex items-start gap-3 text-xl sm:text-2xl">
            <VerdictIcon size={28} className={cn("mt-0.5 shrink-0", verdict.iconClass)} aria-hidden="true" />
            {verdict.title}
          </h2>
          <p>{verdict.body}</p>
          {result.outcome !== "invalid" && <ScreeningMeter score={result.screening} />}
          {(result.outcome === "check" || result.outcome === "inconclusive") && <p className="text-muted-foreground">{t("color.result.check.advice")}</p>}
        </div>
        <Button variant="brand" size="lg" className="mt-6 min-h-11" onClick={start}>
          <ArrowClockwise aria-hidden="true" />
          {t("color.retake")}
        </Button>
      </Panel>

      <section aria-labelledby="color-review" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="color-review" className="text-xl sm:text-2xl">{t(showAll ? "color.review.title" : "color.review.differ")}</h2>
          <div
            role="radiogroup"
            aria-label={t("color.review.title")}
            className="inline-flex w-full sm:w-auto rounded-full bg-muted dark:bg-background p-1 border border-border/70 select-none"
          >
            <button
              type="button"
              role="radio"
              aria-checked={!showAll}
              onClick={() => setShowAll(false)}
              className={cn(
                "flex-1 sm:flex-none min-h-11 rounded-full px-4 text-xs font-semibold transition-[color,background-color,border-color,box-shadow,transform] duration-200 ease-spring active:scale-[0.97] motion-reduce:active:scale-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                !showAll
                  ? "bg-card text-foreground shadow-sm border border-border/70 dark:bg-secondary dark:text-foreground dark:border-white/20"
                  : "text-muted-foreground hover:text-foreground border border-transparent"
              )}
            >
              {filterDifferLabel}
            </button>
            <button
              type="button"
              role="radio"
              aria-checked={showAll}
              onClick={() => setShowAll(true)}
              className={cn(
                "flex-1 sm:flex-none min-h-11 rounded-full px-4 text-xs font-semibold transition-[color,background-color,border-color,box-shadow,transform] duration-200 ease-spring active:scale-[0.97] motion-reduce:active:scale-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                showAll
                  ? "bg-card text-foreground shadow-sm border border-border/70 dark:bg-secondary dark:text-foreground dark:border-white/20"
                  : "text-muted-foreground hover:text-foreground border border-transparent"
              )}
            >
              {filterAllLabel}
            </button>
          </div>
        </div>
        {!showAll && result.differ === 0 && result.outcome !== "invalid" && <p className="text-muted-foreground">{t("color.review.noneDiffer")}</p>}
        <ul className="grid gap-3 lg:grid-cols-2">
          {result.readings.filter(r => showAll || r.reading !== "normal").map(({ plate: p, answer: given, reading }) => {
            // Each reading as "label: value", so long Malay labels and values wrap like a sentence.
            const rows: [string, string][] = [
              [t("color.review.you"), given || t("color.nothing")],
              [t("color.review.normal"), p.normal ?? t("color.nothing")],
              ...(p.protan !== undefined
                ? [[t("color.reading.protan"), p.protan], [t("color.reading.deutan"), p.deutan ?? ""]] as [string, string][]
                : p.redGreen !== undefined ? [[t("color.review.redGreen"), p.redGreen ?? t("color.review.missOrWrong")]] as [string, string][] : []),
            ];
            return (
              <li key={p.n} className="panel flex items-start gap-4 p-4">
                <PlateImage plate={p} className="w-16 sm:w-20" />
                <div className="min-w-0 flex-1 space-y-2 text-sm">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-bold">{t("color.plateLabel", { num: p.n })}</span>
                    <Pill tone={READING[reading].tone}>{t(READING[reading].key)}</Pill>
                  </div>
                  <dl className="space-y-0.5">
                    {rows.map(([label, value]) => (
                      <div key={label}>
                        <dt className="inline text-muted-foreground">{label}: </dt>
                        <dd className="type-figure inline">{value}</dd>
                      </div>
                    ))}
                  </dl>
                </div>
              </li>
            );
          })}
        </ul>
      </section>

      <div className="space-y-2.5 max-w-readable">
        <p className="flex items-start gap-2 text-sm text-muted-foreground">
          <Info size={18} className="mt-0.5 shrink-0 text-muted-foreground" aria-hidden="true" />
          {t("color.jpjSeparateNote")}
        </p>
        <p className="flex items-start gap-2 text-sm text-muted-foreground">
          <Info size={18} className="mt-0.5 shrink-0 text-muted-foreground" aria-hidden="true" />
          {t("color.note")}
        </p>
      </div>
    </div>
  );
}

/** Where the score sits on the manual's scale: 0–13 suggests red-green deficiency, 14–16 retest, 17–21 normal. */
function ScreeningMeter({ score }: { score: number }) {
  const { t } = useLanguage();
  const pct = (n: number) => `${(n / SCREENING_PLATES) * 100}%`;
  return (
    <figure className="pt-1" aria-label={t("color.result.meter", { count: score })}>
      <div className="relative h-3 overflow-hidden rounded-full">
        <div className="absolute inset-y-0 left-0 bg-destructive/45" style={{ width: pct(DEFICIENT_MAX + 0.5) }} />
        <div className="absolute inset-y-0 bg-brand/55" style={{ left: pct(DEFICIENT_MAX + 0.5), width: pct(NORMAL_MIN - DEFICIENT_MAX - 1) }} />
        <div className="absolute inset-y-0 right-0 bg-success/55" style={{ left: pct(NORMAL_MIN - 0.5) }} />
      </div>
      <div className="relative h-5">
        <span className="absolute -translate-x-1/2 text-sm font-semibold tabular-nums" style={{ left: pct(Math.min(Math.max(score, 0.5), SCREENING_PLATES - 0.5)) }} aria-hidden="true">
          ▲ {score}
        </span>
      </div>
      <figcaption className="mt-1 flex justify-between text-xs text-muted-foreground" aria-hidden="true">
        <span>0–{DEFICIENT_MAX}</span><span>{DEFICIENT_MAX + 1}–{NORMAL_MIN - 1}</span><span>{NORMAL_MIN}–{SCREENING_PLATES}</span>
      </figcaption>
    </figure>
  );
}
