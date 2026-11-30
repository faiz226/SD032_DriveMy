import { useEffect, useRef, useState } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { toast } from "sonner";
import { CheckCircle, Lightning, Trophy, X } from "@/components/ui/icons";
import { Button } from "@/components/ui/button";
import { useLanguage } from "@/hooks/useLanguage";
import { fetchDailyQuestions, fetchStreak, recordDailyPractice } from "@/services/daily.service";
import type { Streak } from "@/lib/exam/daily";
import { recordEasterEgg } from "@/lib/easterEggs";
import { resolveQuestionVisual } from "@/lib/questionVisuals";
import { QuestionDiagram } from "@/components/shared/QuestionDiagram";
import { SignImage } from "@/components/theory/SignImage";
import type { KppQuestion } from "@/types/database";
import { cn } from "@/lib/utils";

export function DailyFiveCard() {
  const { language } = useLanguage();
  const isMs = language === "ms";
  const [streak, setStreak] = useState<Streak | null>(null);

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
  }, []);

  const [open, setOpen] = useState(false);
  const [loadingQs, setLoadingQs] = useState(false);
  const [questions, setQuestions] = useState<KppQuestion[]>([]);
  const [idx, setIdx] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [revealed, setRevealed] = useState(false);
  const [score, setScore] = useState(0);
  const [finished, setFinished] = useState(false);
  const [milestonePop, setMilestonePop] = useState(false);
  const streakTapsRef = useRef(0);

  const current = streak?.current ?? 0;
  const best = streak?.best ?? 0;
  const doneToday = streak?.doneToday ?? false;

  const triggerMamakEgg = () => {
    recordEasterEgg("streak-mamak-stop");
    toast.success(
      isMs
        ? "Rehat mamak! Teh tarik & roti canai untuk usaha konsisten anda."
        : "Mamak stop unlocked! Teh tarik & roti canai earned for keeping the streak warm.",
      { duration: 3000 },
    );
  };

  const handleStreakBadgeClick = () => {
    streakTapsRef.current += 1;
    if (current >= 3 || streakTapsRef.current >= 3) {
      streakTapsRef.current = 0;
      triggerMamakEgg();
    }
  };

  const startDaily = async () => {
    setLoadingQs(true);
    try {
      const qs = await fetchDailyQuestions();
      if (!qs.length) {
        toast.error(isMs ? "Tiada soalan harian tersedia buat masa ini." : "No daily questions available right now.");
        return;
      }
      setQuestions(qs.slice(0, 5));
      setIdx(0);
      setSelected(null);
      setRevealed(false);
      setScore(0);
      setFinished(false);
      setOpen(true);
    } catch {
      toast.error(isMs ? "Gagal memuatkan soalan harian." : "Could not load today's questions.");
    } finally {
      setLoadingQs(false);
    }
  };

  const q = questions[idx];
  const options = q ? (isMs ? q.options_ms : q.options_en) : [];
  const correctIdx = q?.correct_index ?? 0;

  const confirmAnswer = () => {
    if (selected === null || revealed) return;
    setRevealed(true);
    if (selected === correctIdx) {
      setScore((s) => s + 1);
    }
  };

  const nextQuestion = async () => {
    if (idx + 1 < questions.length) {
      setIdx((i) => i + 1);
      setSelected(null);
      setRevealed(false);
      return;
    }
    const finalScore = score;
    setFinished(true);
    try {
      await recordDailyPractice(finalScore);
      const updated = await fetchStreak();
      setStreak(updated);
      setMilestonePop(true);
      window.setTimeout(() => setMilestonePop(false), 900);
      if (updated.current >= 3) {
        triggerMamakEgg();
      }
    } catch {
      // Offline queue handles persistence cleanly inside daily.service
    }
  };

  return (
    <section
      aria-labelledby="daily5-title"
      className="panel flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center sm:p-6"
    >
      <div className="min-w-0 space-y-1.5">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleStreakBadgeClick}
            className={cn(
              "inline-flex min-h-8 items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-extrabold tabular-nums transition-transform duration-200 active:scale-95",
              current > 0
                ? "border-brand-ink/40 bg-brand/20 text-foreground"
                : "border-border bg-muted/60 text-muted-foreground",
              milestonePop && "scale-105",
            )}
          >
            <Lightning size={14} className="text-brand-ink dark:text-brand" aria-hidden="true" />
            <span>{isMs ? `Rentetan ${current} hari` : `${current}-day streak`}</span>
          </button>
          {best > 0 && (
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-muted-foreground tabular-nums">
              <Trophy size={13} aria-hidden="true" />
              {isMs ? `Terbaik ${best}` : `Best ${best}`}
            </span>
          )}
          {doneToday && (
            <span className="pill pill-success text-[11px]">
              <CheckCircle size={13} weight="fill" aria-hidden="true" />
              {isMs ? "Selesai hari ini" : "Done today"}
            </span>
          )}
        </div>

        <h2 id="daily5-title" className="font-heading text-lg font-extrabold tracking-tight text-foreground sm:text-xl">
          {isMs ? "5 Soalan Harian" : "Daily 5"}
        </h2>
        <p className="max-w-readable text-sm text-muted-foreground">
          {doneToday
            ? isMs
              ? "Latihan hari ini sudah direkodkan. Anda masih boleh mengulang set 5 soalan hari ini."
              : "Today's streak is locked in. You can still replay today's 5-question warm-up."
            : isMs
              ? "5 soalan pantas KPP01 yang sama untuk semua pelajar hari ini — kekalkan rentetan anda."
              : "5 quick KPP01 questions refreshed daily (Malaysia time) — keep your habit streak alive."}
        </p>
      </div>

      <Button
        type="button"
        variant={doneToday ? "outline" : "brand"}
        size="lg"
        onClick={startDaily}
        loading={loadingQs}
        loadingLabel={isMs ? "Memuatkan…" : "Loading…"}
        className="min-h-11 shrink-0 self-start sm:self-center"
      >
        {doneToday
          ? isMs
            ? "Ulang 5 harian"
            : "Replay Daily 5"
          : isMs
            ? "Mula 5 harian"
            : "Start Daily 5"}
      </Button>

      {open && (
        <Dialog.Root open={open} onOpenChange={setOpen}>
          <Dialog.Portal>
            <Dialog.Overlay className="fixed inset-0 z-50 bg-black/65" />
            <Dialog.Content
              aria-describedby={undefined}
              className="glass-sheet glass-dialog-grow fixed top-1/2 left-1/2 z-50 flex max-h-[90dvh] w-[min(94vw,36rem)] -translate-x-1/2 -translate-y-1/2 flex-col overflow-hidden rounded-3xl p-5 sm:p-6 outline-none"
            >
              <div className="flex items-center justify-between gap-3 border-b border-border/60 pb-3">
                <Dialog.Title className="font-heading text-lg font-extrabold text-foreground">
                  {finished
                    ? isMs
                      ? "5 Harian Selesai"
                      : "Daily 5 Complete"
                    : isMs
                      ? `5 Harian · Soalan ${idx + 1} / ${questions.length}`
                      : `Daily 5 · Question ${idx + 1} / ${questions.length}`}
                </Dialog.Title>
                <Dialog.Close
                  aria-label={isMs ? "Tutup" : "Close"}
                  className="glass-control glass-pill glass-ink inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full"
                >
                  <X size={18} weight="bold" aria-hidden="true" />
                </Dialog.Close>
              </div>

              <div className="mt-4 overflow-y-auto space-y-4">
                {finished ? (
                  <div className="space-y-4 py-4 text-center">
                    <div className="mx-auto inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-brand/20 text-brand-ink dark:text-brand">
                      <Lightning size={28} weight="fill" aria-hidden="true" />
                    </div>
                    <p className="type-figure font-heading text-4xl font-black text-foreground">
                      {score} / {questions.length}
                    </p>
                    <p className="text-sm text-muted-foreground">
                      {isMs
                        ? "Latihan harian direkodkan. Jumpa lagi esok untuk menyambung rentetan anda."
                        : "Today's practice is recorded. Come back tomorrow to keep your streak climbing."}
                    </p>
                    <Button type="button" variant="brand" onClick={() => setOpen(false)} className="min-h-11 px-6">
                      {isMs ? "Selesai" : "Done"}
                    </Button>
                  </div>
                ) : q ? (
                  <>
                    {(() => {
                      if (q.image_url) {
                        return (
                          <div className="overflow-hidden rounded-xl border border-border bg-muted/30 p-3">
                            <SignImage src={q.image_url} alt="" variant="quiz" className="mx-auto max-h-40" />
                          </div>
                        );
                      }
                      const visual = resolveQuestionVisual(q);
                      if (!visual) return null;
                      if (visual.kind === "diagram" && visual.diagramId) {
                        return <QuestionDiagram id={visual.diagramId} lang={isMs ? "ms" : "en"} />;
                      }
                      if (!visual.src) return null;
                      return (
                        <div className="overflow-hidden rounded-xl border border-border bg-muted/30 p-2.5">
                          <img
                            src={visual.src}
                            alt={isMs ? visual.altMs : visual.altEn}
                            className={cn(
                              "mx-auto w-auto object-contain",
                              visual.kind === "sign" ? "max-h-32" : "max-h-36 w-full rounded-lg object-cover",
                            )}
                          />
                        </div>
                      );
                    })()}
                    <p className="font-heading text-base font-bold leading-snug text-foreground sm:text-lg">
                      {isMs ? q.question_ms || q.question_en : q.question_en || q.question_ms}
                    </p>
                    <div className="space-y-2.5" role="radiogroup">
                      {options.map((opt, i) => {
                        const isPicked = selected === i;
                        const isRight = i === correctIdx;
                        const stateClass = revealed
                          ? isRight
                            ? "tile-done"
                            : isPicked
                              ? "tile-fail"
                              : "tile-open opacity-70"
                          : isPicked
                            ? "tile-selected"
                            : "tile-open";
                        return (
                          <button
                            key={i}
                            type="button"
                            role="radio"
                            aria-checked={isPicked}
                            disabled={revealed}
                            onClick={() => setSelected(i)}
                            className={cn(
                              "tile flex min-h-12 w-full items-center gap-3 p-3 text-left text-sm font-medium",
                              stateClass,
                            )}
                          >
                            <span className="type-figure grid h-7 w-7 shrink-0 place-items-center rounded-md border border-border bg-muted text-xs font-bold">
                              {String.fromCharCode(65 + i)}
                            </span>
                            <span className="min-w-0 flex-1">{opt}</span>
                          </button>
                        );
                      })}
                    </div>

                    {revealed && (q.explanation_en || q.explanation_ms) && (
                      <p className="rounded-xl border border-border/80 bg-muted/40 p-3 text-xs leading-relaxed text-foreground">
                        {isMs ? q.explanation_ms || q.explanation_en : q.explanation_en || q.explanation_ms}
                      </p>
                    )}

                    <div className="flex justify-end gap-2 border-t border-border/60 pt-3">
                      {!revealed ? (
                        <Button
                          type="button"
                          variant="brand"
                          disabled={selected === null}
                          onClick={confirmAnswer}
                          className="min-h-11 px-5"
                        >
                          {isMs ? "Semak jawapan" : "Check answer"}
                        </Button>
                      ) : (
                        <Button type="button" variant="brand" onClick={nextQuestion} className="min-h-11 px-5">
                          {idx + 1 < questions.length
                            ? isMs
                              ? "Seterusnya"
                              : "Next"
                            : isMs
                              ? "Tamat"
                              : "Finish"}
                        </Button>
                      )}
                    </div>
                  </>
                ) : null}
              </div>
            </Dialog.Content>
          </Dialog.Portal>
        </Dialog.Root>
      )}
    </section>
  );
}
