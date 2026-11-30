import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Check, MagnifyingGlassPlus, X } from "@/components/ui/icons";
import { ROAD_SIGN_CATEGORIES, roadSigns, type RoadSignCategory } from "@/content/theory";
import { categoryProgress, pickOptions, pickRound, poolOf, recordAnswer, roundSize, type LearntMap } from "@/lib/signQuiz";
import { SignImage } from "./SignImage";
import { SignZoomDialog } from "./SignZoomDialog";

type Lang = "en" | "bm";

interface SignMiniQuizzesProps {
  lang: Lang;
  learnt: LearntMap;
  onChange: (next: LearntMap) => void;
}

interface Round {
  category: RoadSignCategory;
  ids: string[];
  index: number;
  options: string[];
  selected: string | null;
  picked: string | null;
  right: number;
}

const byId = new Map(roadSigns.map((sign) => [sign.id, sign]));
const allIds = roadSigns.map((sign) => sign.id);
const idsOf = (category: RoadSignCategory) => roadSigns.filter((sign) => sign.type === category).map((sign) => sign.id);

const SHORT_LABEL: Record<RoadSignCategory, { en: string; bm: string }> = {
  warning: { en: "Warning", bm: "Amaran" },
  prohibitory: { en: "Prohibitory", bm: "Larangan" },
  mandatory: { en: "Mandatory", bm: "Wajib" },
  informational: { en: "Informational", bm: "Maklumat" },
  temporary: { en: "Temporary", bm: "Sementara" },
};

/**
 * Mini quizzes, one set per category. A sign answered right is learnt and leaves the pool; a sign answered wrong
 * comes back in a later round. A category is learnt when nothing is left in its pool.
 */
export function SignMiniQuizzes({ lang, learnt, onChange }: SignMiniQuizzesProps) {
  const [round, setRound] = useState<Round | null>(null);
  const [finished, setFinished] = useState<{ category: RoadSignCategory; right: number; asked: number } | null>(null);
  const [zoomSign, setZoomSign] = useState<(typeof roadSigns)[number] | null>(null);
  const en = lang === "en";

  const totals = useMemo(() => categoryProgress(allIds, learnt), [learnt]);

  const start = (category: RoadSignCategory) => {
    const ids = pickRound(poolOf(idsOf(category), learnt));
    if (!ids.length) return;
    setFinished(null);
    setRound({ category, ids, index: 0, options: pickOptions(ids[0], idsOf(category), allIds), selected: null, picked: null, right: 0 });
  };

  const selectOption = (id: string) => {
    if (!round || round.picked) return;
    setRound({ ...round, selected: id });
  };

  const confirmPick = () => {
    if (!round || round.picked || !round.selected) return;
    const id = round.selected;
    const correct = id === round.ids[round.index];
    onChange(recordAnswer(learnt, round.ids[round.index], correct));
    setRound({ ...round, picked: id, right: round.right + (correct ? 1 : 0) });
  };

  const next = () => {
    if (!round) return;
    const index = round.index + 1;
    if (index >= round.ids.length) {
      setFinished({ category: round.category, right: round.right, asked: round.ids.length });
      setRound(null);
      return;
    }
    setRound({ ...round, index, selected: null, picked: null, options: pickOptions(round.ids[index], idsOf(round.category), allIds) });
  };

  const label = (category: RoadSignCategory) => {
    const c = ROAD_SIGN_CATEGORIES.find((item) => item.id === category);
    return c ? (en ? c.labelEn : c.labelMs) : category;
  };

  if (round) {
    const sign = byId.get(round.ids[round.index])!;
    const answered = round.picked !== null;
    const gotIt = round.picked === sign.id;
    return (
      <section className="panel space-y-4 p-4 sm:p-5" aria-label={en ? "Mini quiz" : "Kuiz mini"}>
        <div className="flex items-center justify-between gap-2 border-b border-border pb-3">
          <span className="pill pill-neutral">{label(round.category)}</span>
          <span className="text-xs tabular-nums text-muted-foreground">
            {en ? "Question" : "Soalan"} {round.index + 1} / {round.ids.length}
          </span>
        </div>
        <p className="text-sm font-semibold leading-snug text-foreground sm:text-base">
          {en ? `Which sign means “${sign.meaning}”?` : `Papan tanda manakah bermaksud “${sign.meaningMs}”?`}
        </p>
        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4 sm:gap-4" role="radiogroup" aria-label={en ? "Sign choices" : "Pilihan papan tanda"}>
          {round.options.map((id, slot) => {
            const option = byId.get(id)!;
            const isRight = id === sign.id;
            const isPicked = id === round.picked;
            const isSelected = !answered && id === round.selected;
            const state = answered
              ? isRight
                ? "tile-done"
                : isPicked
                  ? "tile-fail"
                  : "opacity-55"
              : isSelected
                ? "tile-selected ring-2 ring-brand/40"
                : "";
            return (
              <div key={id} className="relative">
                <button
                  type="button"
                  role="radio"
                  aria-checked={answered ? isPicked : isSelected}
                  disabled={answered}
                  onClick={() => selectOption(id)}
                  className={`tile relative flex min-h-[168px] w-full cursor-pointer flex-col items-center justify-center gap-2.5 px-4 pb-3.5 pt-9 disabled:cursor-default sm:min-h-[184px] ${state}`}
                >
                  <span
                    aria-hidden="true"
                    className={`type-figure absolute top-2 left-2 grid h-6 w-6 place-items-center rounded-md border text-[11px] font-bold ${
                      isSelected
                        ? "border-brand-ink bg-brand text-brand-foreground"
                        : "border-border bg-muted text-muted-foreground"
                    }`}
                  >
                    {String.fromCharCode(65 + slot)}
                  </span>
                  <div className="flex w-full flex-1 items-center justify-center">
                    <SignImage
                      src={option.img}
                      alt={en ? `Sign option ${slot + 1}` : `Pilihan tanda ${slot + 1}`}
                      variant="quiz"
                    />
                  </div>
                  {isSelected && (
                    <span className="text-[0.75rem] font-bold text-brand-ink dark:text-brand">
                      {en ? "Selected" : "Dipilih"}
                    </span>
                  )}
                  {answered && isRight && (
                    <span className="flex items-center gap-1 text-[0.8125rem] font-bold text-success">
                      <Check size={13} aria-hidden="true" />
                      {en ? "Correct" : "Tepat"}
                    </span>
                  )}
                  {answered && isPicked && !isRight && (
                    <span className="flex items-center gap-1 text-[0.8125rem] font-bold text-destructive">
                      <X size={13} aria-hidden="true" />
                      {en ? "Not this one" : "Bukan yang ini"}
                    </span>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => setZoomSign(option)}
                  aria-label={en ? `Zoom sign option ${String.fromCharCode(65 + slot)}` : `Zum pilihan tanda ${String.fromCharCode(65 + slot)}`}
                  title={en ? "Zoom sign" : "Zum papan tanda"}
                  className="absolute top-1 right-1 z-10 grid h-9 w-9 cursor-pointer place-items-center rounded-lg text-muted-foreground transition-colors hover:bg-muted/80 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <MagnifyingGlassPlus size={16} aria-hidden="true" />
                </button>
              </div>
            );
          })}
        </div>
        {!answered ? (
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-3">
            <p className="text-xs text-muted-foreground">
              {round.selected
                ? en
                  ? "Tap Check answer to lock in your choice."
                  : "Tekan Semak jawapan untuk mengesahkan pilihan anda."
                : en
                  ? "Select a sign, then confirm your answer."
                  : "Pilih satu papan tanda, kemudian sahkan jawapan anda."}
            </p>
            <Button
              type="button"
              variant="brand"
              size="sm"
              className="min-h-11 px-5"
              disabled={!round.selected}
              onClick={confirmPick}
            >
              {en ? "Check answer" : "Semak jawapan"}
            </Button>
          </div>
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-3" role="status">
            <p className="text-xs text-muted-foreground">
              {gotIt
                ? en ? "Learnt. It leaves your quiz pool." : "Dipelajari. Ia keluar daripada kumpulan kuiz anda."
                : en ? "Not yet. This sign comes back in a later round." : "Belum lagi. Tanda ini akan muncul semula pada pusingan seterusnya."}
              {" "}
              {en ? sign.action : sign.actionMs}
            </p>
            <Button size="sm" className="min-h-11" onClick={next}>
              {round.index + 1 >= round.ids.length ? (en ? "Finish" : "Selesai") : en ? "Next" : "Seterusnya"}
            </Button>
          </div>
        )}
        <SignZoomDialog sign={zoomSign} lang={lang} onClose={() => setZoomSign(null)} />
      </section>
    );
  }

  return (
    <section className="panel space-y-3 p-3.5 sm:p-4" aria-label={en ? "Mini quizzes" : "Kuiz mini"}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm sm:text-base font-bold font-heading">{en ? "Mini quizzes" : "Kuiz mini"}</h3>
        <span className="text-xs font-semibold tabular-nums text-muted-foreground">
          {totals.learnt} / {totals.total} {en ? "learnt" : "dipelajari"}
        </span>
      </div>
      {finished && (
        <p role="status" className="rounded-lg bg-muted/50 p-2.5 text-xs sm:text-sm text-foreground">
          {en
            ? `${label(finished.category)}: ${finished.right} of ${finished.asked} right. `
            : `${label(finished.category)}: ${finished.right} daripada ${finished.asked} betul. `}
          {categoryProgress(idsOf(finished.category), learnt).done
            ? en ? "Every sign here is learnt." : "Semua tanda di sini telah dipelajari."
            : en ? "The ones you missed come back next round." : "Yang tersilap akan muncul semula pada pusingan seterusnya."}
        </p>
      )}
      <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-5">
        {ROAD_SIGN_CATEGORIES.map((category) => {
          const progress = categoryProgress(idsOf(category.id), learnt);
          const percent = progress.total ? (progress.learnt / progress.total) * 100 : 0;
          const shortTitle = SHORT_LABEL[category.id][lang];
          return (
            <li key={category.id}>
              <button
                type="button"
                disabled={progress.done}
                onClick={() => start(category.id)}
                className="flex h-full min-h-[82px] w-full flex-col justify-between gap-2 rounded-xl border border-border bg-muted/30 p-3 text-left transition-colors hover:border-foreground/35 hover:bg-muted/55 active:scale-[0.98] motion-reduce:active:scale-100 disabled:cursor-default disabled:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring cursor-pointer"
              >
                <div className="flex w-full items-center justify-between gap-1.5">
                  <span className="text-xs sm:text-sm font-bold text-foreground truncate">{shortTitle}</span>
                  <span className="type-figure text-xs tabular-nums text-muted-foreground shrink-0">
                    {progress.learnt}/{progress.total}
                  </span>
                </div>
                <div
                  className="h-1.5 w-full overflow-hidden rounded-full bg-muted"
                  role="img"
                  aria-label={en ? `${progress.learnt} of ${progress.total} learnt` : `${progress.learnt} daripada ${progress.total} dipelajari`}
                >
                  <div
                    className="h-full w-full origin-left bg-success transition-transform duration-300 motion-reduce:transition-none"
                    style={{ transform: `scaleX(${Math.min(1, Math.max(0, percent / 100))})` }}
                  />
                </div>
                {progress.done ? (
                  <span className="flex items-center gap-1 text-[0.75rem] font-bold text-success">
                    <Check size={12} aria-hidden="true" />
                    {en ? "Learnt" : "Dipelajari"}
                  </span>
                ) : (
                  <span className="text-[0.75rem] font-semibold text-foreground/85">
                    {en ? `Quiz · ${roundSize(progress.left)}` : `Kuiz · ${roundSize(progress.left)}`}
                  </span>
                )}
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
