import { type KeyboardEvent, type PointerEvent, useEffect, useRef, useState } from "react";
import { animate, motion, useMotionValue, useReducedMotion, useTransform } from "motion/react";
import type { DrivingTip, TipCategory } from "@/content/driving-tips";
import { TIP_SOURCES } from "@/content/tip-sources";
import type { Language } from "@/lib/constants";
import { CaretDown, CheckCircle } from "@/components/ui/icons";
import { Button } from "@/components/ui/button";
import { StepNextBar } from "@/components/ui/StepNextBar";
import { REDUCED_TRANSITION, rubberband, SPRING_SNAPPY } from "@/lib/motion";
import { TipDiagram } from "./TipDiagram";
import { cn } from "@/lib/utils";

interface TipStudyDeckProps {
  tips: DrivingTip[];
  lang: Language;
  categoryLabels: Record<TipCategory, string>;
  filterKey: string;
  initialIndex?: number;
  onOpenAll: () => void;
}

const SWIPE_COMMIT_PX = 68;
const SWIPE_COMMIT_VELOCITY = 360; // px/s

/**
 * Tactile horizontal swipe study deck for Driving Tips.
 * Swipe LEFT = next tip, RIGHT = previous tip.
 * Navigation only (never like/dislike/mastery). Always offers keyboard arrows,
 * large Previous/Next buttons, counter, progress ticks, and an All tips toggle.
 */
export function TipStudyDeck({
  tips,
  lang,
  categoryLabels,
  filterKey,
  initialIndex = 0,
  onOpenAll,
}: TipStudyDeckProps) {
  const isMs = lang === "ms";
  const reduced = useReducedMotion() ?? false;
  const [index, setIndex] = useState(() => Math.min(Math.max(0, initialIndex), tips.length));
  const [expanded, setExpanded] = useState(false);

  const prevFilterRef = useRef(filterKey);
  useEffect(() => {
    if (prevFilterRef.current !== filterKey) {
      prevFilterRef.current = filterKey;
      setIndex(0);
      setExpanded(false);
    }
  }, [filterKey]);

  // Safely clamp if filtered list shrinks without an explicit filterKey change.
  useEffect(() => {
    setIndex((cur) => (cur > tips.length ? tips.length : cur));
  }, [tips.length]);

  const x = useMotionValue(0);
  const rotate = useTransform(x, [-220, 0, 220], reduced ? [0, 0, 0] : [-5.5, 0, 5.5]);
  const nextOpacity = useTransform(x, [-120, -24, 0], [1, 0.35, 0]);
  const prevOpacity = useTransform(x, [0, 24, 120], [0, 0.35, 1]);
  const peekScale = useTransform(x, [-180, 0], [0.995, 0.96]);
  const peekY = useTransform(x, [-180, 0], [2, 10]);

  const gestureRef = useRef<{
    id: number;
    startX: number;
    startY: number;
    lastX: number;
    lastT: number;
    velocityX: number;
    locked: "none" | "horizontal" | "vertical";
  } | null>(null);

  const goTo = (nextIdx: number) => {
    const clamped = Math.min(Math.max(0, nextIdx), tips.length);
    setIndex(clamped);
    setExpanded(false);
    x.set(0);
  };

  const goNext = () => {
    if (index < tips.length) goTo(index + 1);
  };

  const goPrev = () => {
    if (index > 0) goTo(index - 1);
  };

  const snapBack = () => {
    if (reduced) {
      x.set(0);
      return;
    }
    animate(x, 0, SPRING_SNAPPY);
  };

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 || !e.isPrimary) return;
    const target = e.target as HTMLElement | null;
    if (target?.closest('[data-no-swipe="true"], a, button, input, select, textarea, summary')) {
      return;
    }
    gestureRef.current = {
      id: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      lastX: e.clientX,
      lastT: e.timeStamp || performance.now(),
      velocityX: 0,
      locked: "none",
    };
  };

  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const g = gestureRef.current;
    if (!g || g.id !== e.pointerId) return;
    const dx = e.clientX - g.startX;
    const dy = e.clientY - g.startY;
    const now = e.timeStamp || performance.now();
    const dt = Math.max(1, now - g.lastT);
    g.velocityX = ((e.clientX - g.lastX) / dt) * 1000;
    g.lastX = e.clientX;
    g.lastT = now;

    if (g.locked === "none") {
      if (Math.abs(dx) < 10 && Math.abs(dy) < 10) return;
      if (Math.abs(dy) >= Math.abs(dx)) {
        g.locked = "vertical";
        return;
      }
      if (Math.abs(dx) > 12 && Math.abs(dx) > Math.abs(dy) * 1.4) {
        g.locked = "horizontal";
        e.currentTarget.setPointerCapture?.(e.pointerId);
      } else {
        return;
      }
    }

    if (g.locked !== "horizontal") return;

    // Rubber-band when dragging right on the first card (no previous card).
    if (dx > 0 && index === 0) {
      x.set(rubberband(dx, 260, 0.35));
    } else {
      x.set(dx);
    }
  };

  const finishGesture = (e: PointerEvent<HTMLDivElement>, cancelled = false) => {
    const g = gestureRef.current;
    if (!g || g.id !== e.pointerId) return;
    gestureRef.current = null;
    if (e.currentTarget.hasPointerCapture?.(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    if (cancelled || g.locked !== "horizontal") {
      snapBack();
      return;
    }

    const dx = e.clientX - g.startX;
    const vx = g.velocityX;
    if (dx < -SWIPE_COMMIT_PX || (dx < -24 && vx < -SWIPE_COMMIT_VELOCITY)) {
      goNext();
    } else if (index > 0 && (dx > SWIPE_COMMIT_PX || (dx > 24 && vx > SWIPE_COMMIT_VELOCITY))) {
      goPrev();
    } else {
      snapBack();
    }
  };

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const target = e.target as HTMLElement | null;
    if (target?.closest("input, select, textarea, [contenteditable='true']")) return;
    if (e.key === "ArrowRight") {
      e.preventDefault();
      goNext();
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      goPrev();
    }
  };

  if (tips.length === 0) {
    return (
      <div className="panel p-6 text-center text-sm text-muted-foreground">
        {isMs ? "Tiada tip sepadan." : "No matching tips."}
      </div>
    );
  }

  const atEnd = index >= tips.length;
  const activeTip = !atEnd ? tips[index] : null;
  const hasNextPeek = !atEnd && index + 1 < tips.length;
  const displayNumber = atEnd ? tips.length : index + 1;
  const counterLabel = isMs
    ? `Tip ${displayNumber} daripada ${tips.length}`
    : `Tip ${displayNumber} of ${tips.length}`;
  const pct = Math.round((displayNumber / tips.length) * 100);

  return (
    <div
      className="space-y-1.5 rounded-2xl p-0 sm:space-y-2 sm:p-1 sm:-mx-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60"
      tabIndex={0}
      role="region"
      aria-label={isMs ? "Dek belajar tip memandu" : "Driving tips study deck"}
      onKeyDown={onKeyDown}
    >
      {/* Single compact row: counter + progress bar (or clickable ticks) + jump select */}
      <div className="mx-auto flex w-full max-w-xl items-center gap-2.5 px-0.5">
        <p className="shrink-0 text-xs font-extrabold tabular-nums text-foreground sm:text-sm" aria-live="polite">
          {counterLabel}
        </p>

        {tips.length <= 12 ? (
          <div className="flex flex-1 items-center gap-1" role="group" aria-label={isMs ? "Lompat ke tip" : "Jump to tip"}>
            {tips.map((tip, i) => {
              const current = !atEnd && i === index;
              const visited = atEnd || i < index;
              return (
                <button
                  key={tip.id}
                  type="button"
                  aria-label={`Tip ${i + 1}`}
                  aria-current={current ? "step" : undefined}
                  onClick={() => goTo(i)}
                  className="group flex h-6 flex-1 items-center focus-visible:outline-none"
                >
                  <span
                    className={cn(
                      "block h-1.5 w-full rounded-full transition-colors duration-150 group-focus-visible:ring-2 group-focus-visible:ring-ring",
                      current
                        ? "bg-foreground"
                        : visited
                          ? "bg-brand"
                          : "bg-muted-foreground/25 group-hover:bg-muted-foreground/45",
                    )}
                  />
                </button>
              );
            })}
          </div>
        ) : (
          <>
            <div
              className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted"
              role="progressbar"
              aria-valuemin={1}
              aria-valuemax={tips.length}
              aria-valuenow={displayNumber}
              aria-label={counterLabel}
            >
              <div
                className="h-full rounded-full bg-brand transition-[width] duration-200 motion-reduce:transition-none"
                style={{ width: `${pct}%` }}
              />
            </div>
            <label className="flex shrink-0 items-center text-xs font-semibold text-muted-foreground">
              <span className="sr-only">{isMs ? "Lompat ke tip" : "Jump to tip"}</span>
              <select
                value={atEnd ? tips.length - 1 : index}
                onChange={(e) => goTo(Number(e.target.value))}
                aria-label={isMs ? "Lompat ke tip" : "Jump to tip"}
                className="min-h-10 rounded-xl border border-border bg-card px-2 text-xs font-bold tabular-nums text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                {tips.map((tip, i) => (
                  <option key={tip.id} value={i}>
                    #{i + 1}
                  </option>
                ))}
              </select>
            </label>
          </>
        )}
      </div>

      {/* Card stage */}
      <div className="relative mx-auto w-full max-w-xl pb-1.5">
        {hasNextPeek && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-3 bottom-0 top-3 rounded-3xl border border-border/70 bg-muted/55 shadow-sm"
          >
            <motion.div
              className="h-full w-full rounded-3xl bg-card/65"
              style={reduced ? undefined : { scale: peekScale, y: peekY }}
            />
          </div>
        )}

          {atEnd ? (
            <motion.article
              key="deck-end"
              initial={{ opacity: 0, scale: reduced ? 1 : 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={reduced ? REDUCED_TRANSITION : SPRING_SNAPPY}
              className="panel relative z-10 flex min-h-[260px] flex-col items-center justify-center gap-4 p-6 text-center sm:p-8"
            >
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-brand/20 text-brand-ink dark:text-brand">
                <CheckCircle size={28} weight="bold" aria-hidden="true" />
              </div>
              <div className="space-y-1">
                <h3 className="font-heading text-xl font-extrabold text-foreground">
                  {isMs
                    ? `Semua ${tips.length} tip selesai disemak`
                    : `All ${tips.length} tips reviewed`}
                </h3>
                <p className="text-sm text-muted-foreground">
                  {isMs
                    ? "Ulang dari mula atau tukar kategori untuk fokus bahagian lain."
                    : "Start again from the first tip or switch categories to focus elsewhere."}
                </p>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
                <Button type="button" variant="brand" onClick={() => goTo(0)} className="min-h-12 rounded-2xl px-6 font-bold">
                  {isMs ? "Kembali ke mula" : "Back to start"}
                </Button>
                <Button type="button" variant="outline" onClick={onOpenAll} className="min-h-12 rounded-2xl px-5 font-bold">
                  {isMs ? "Lihat senarai" : "View list"}
                </Button>
              </div>
            </motion.article>
          ) : activeTip ? (
            <motion.div
              key={activeTip.id}
              data-testid="tip-deck-card"
              onPointerDown={onPointerDown}
              onPointerMove={onPointerMove}
              onPointerUp={(e) => finishGesture(e, false)}
              onPointerCancel={(e) => finishGesture(e, true)}
              style={{ x, rotate, touchAction: "pan-y" }}
              initial={{ opacity: 0, scale: reduced ? 1 : 0.985 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={reduced ? REDUCED_TRANSITION : SPRING_SNAPPY}
              className="relative z-10 cursor-grab select-none active:cursor-grabbing"
            >
              {/* Subtle directional Amber swipe cues (visible only while dragging horizontally) */}
              {!reduced && (
                <>
                  <motion.span
                    aria-hidden="true"
                    style={{ opacity: nextOpacity }}
                    className="pointer-events-none absolute right-4 top-4 z-20 rounded-full border border-brand/60 bg-brand/20 px-2.5 py-1 text-[11px] font-extrabold text-brand-ink dark:text-brand"
                  >
                    {isMs ? "Seterusnya →" : "Next →"}
                  </motion.span>
                  {index > 0 && (
                    <motion.span
                      aria-hidden="true"
                      style={{ opacity: prevOpacity }}
                      className="pointer-events-none absolute left-4 top-4 z-20 rounded-full border border-brand/60 bg-brand/20 px-2.5 py-1 text-[11px] font-extrabold text-brand-ink dark:text-brand"
                    >
                      {isMs ? "← Sebelumnya" : "← Previous"}
                    </motion.span>
                  )}
                </>
              )}

              <article className="panel flex flex-col gap-2 p-3 shadow-md sm:gap-3.5 sm:p-5">
                <TipDiagram tipId={activeTip.id} lang={lang} />

                <div className="space-y-1.5 sm:space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="pill pill-neutral text-[11px]">
                        {categoryLabels[activeTip.category] ?? activeTip.category}
                      </span>
                      {activeTip.confidence === "low" && (
                        <span className="pill pill-warning text-[11px]">
                          {isMs ? "Rujukan biasa" : "Reference point"}
                        </span>
                      )}
                    </div>
                    <button
                      type="button"
                      aria-expanded={expanded}
                      onClick={() => setExpanded((prev) => !prev)}
                      className="inline-flex min-h-11 items-center gap-1 rounded-full px-2.5 text-xs font-semibold text-muted-foreground transition-colors hover:bg-muted/70 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      <span>{isMs ? "Sebab & sumber" : "Why & sources"}</span>
                      <CaretDown
                        size={14}
                        aria-hidden="true"
                        className={cn(
                          "transition-transform duration-150 motion-reduce:transition-none",
                          expanded && "rotate-180",
                        )}
                      />
                    </button>
                  </div>
                  <p className="text-[0.9375rem] font-bold leading-snug text-foreground sm:text-base">
                    {activeTip.text[lang]}
                  </p>
                </div>

                {expanded && (
                  <div
                    data-no-swipe="true"
                    className="space-y-2 border-t border-border/60 pt-2 text-xs leading-relaxed text-muted-foreground select-text cursor-text"
                  >
                    <p>{activeTip.why[lang]}</p>
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px]">
                      {activeTip.sources.map((srcId) => {
                        const src = TIP_SOURCES[srcId];
                        return (
                          <a
                            key={srcId}
                            href={src.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-link max-w-full truncate"
                          >
                            {src.title}
                          </a>
                        );
                      })}
                    </div>
                  </div>
                )}
              </article>
            </motion.div>
          ) : null}
      </div>

      {/* Reusable large thumb-reachable Previous / Next action bar */}
      <div data-testid="tip-deck-action-bar" className="mx-auto w-full max-w-xl">
        <StepNextBar
          className="pb-0 md:pb-[env(safe-area-inset-bottom)]"
          onPrev={goPrev}
          onNext={atEnd ? () => goTo(0) : goNext}
          prevDisabled={index === 0}
          prevLabel={isMs ? "Sebelumnya" : "Previous"}
          nextLabel={
            atEnd
              ? isMs
                ? "Mula semula"
                : "Back to start"
              : index === tips.length - 1
                ? isMs
                  ? "Selesai"
                  : "Finish deck"
                : isMs
                  ? "Tip seterusnya"
                  : "Next tip"
          }
        />
      </div>
    </div>
  );
}
