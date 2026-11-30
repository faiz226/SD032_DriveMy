import { BrandMark } from "@/components/shared/BrandMark";
import { UserAvatar } from "@/components/shared/UserAvatar";
import { Calendar, Lightning, ShieldCheck } from "@/components/ui/icons";
import { useLanguage } from "@/hooks/useLanguage";
import { useAuthStore } from "@/stores/authStore";
import { dateFormat } from "@/lib/intl";
import { cn } from "@/lib/utils";

interface LearnerPassCardProps {
  /** Theory points earned out of 85. */
  theoryPoints: number;
  /** Practical points earned out of 15. */
  practicalPoints: number;
  /** Whether the learner has reached L practice readiness (passed a full mock). */
  lReady: boolean;
  /** Whether the learner has reached P practice readiness (composite >= 100). */
  pReady: boolean;
  /** Current daily practice streak in days. */
  streakDays: number;
  /** Compact variant for Settings -> Profile. */
  compact?: boolean;
}

/**
 * DriveMy-branded on-screen practice progress card ("Learner Pass").
 * Strictly NOT a driving licence or JPJ document: no crests, no flag, no IC/address/serials,
 * no download/print/share-as-image, and carries a permanent bilingual non-JPJ notice + subtle watermark.
 */
export function LearnerPassCard({
  theoryPoints,
  practicalPoints,
  lReady,
  pReady,
  streakDays,
  compact = false,
}: LearnerPassCardProps) {
  const { language } = useLanguage();
  const isMs = language === "ms";
  const user = useAuthStore((s) => s.user);

  const displayName =
    (typeof user?.user_metadata?.full_name === "string" && user.user_metadata.full_name.trim()) ||
    user?.email?.split("@")[0] ||
    (isMs ? "Pelajar DriveMy" : "DriveMy Learner");

  const memberSince = user?.created_at
    ? dateFormat(isMs ? "ms-MY" : "en-MY", { month: "short", year: "numeric" }).format(
        new Date(user.created_at),
      )
    : "—";

  const theoryClamped = Math.min(85, Math.max(0, Math.round(theoryPoints)));
  const practicalClamped = Math.min(15, Math.max(0, Math.round(practicalPoints)));
  const stageText = pReady
    ? isMs
      ? "Sedia P (Latihan)"
      : "P Practice Ready"
    : lReady
      ? isMs
        ? "Sedia L (Latihan)"
        : "L Practice Ready"
      : isMs
        ? "Dalam Latihan"
        : "In Practice";

  return (
    <section
      aria-label={isMs ? "Pas Pelajar DriveMy" : "DriveMy Learner Pass"}
      className={cn(
        "panel relative overflow-hidden border border-border/85 print:hidden",
        compact ? "p-4 sm:p-5" : "p-5 sm:p-6",
      )}
    >
      {/* Subtle non-interactive DRIVEMY PRACTICE diagonal watermark */}
      <div
        aria-hidden="true"
        className="pointer-events-none select-none absolute inset-0 flex items-center justify-center overflow-hidden opacity-[0.045] dark:opacity-[0.06]"
      >
        <span className="-rotate-12 whitespace-nowrap font-heading text-3xl font-black tracking-[0.28em] text-foreground sm:text-5xl">
          DRIVEMY PRACTICE
        </span>
      </div>

      {/* Top amber accent rail (DriveMy house motif) */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-brand"
      />

      <div className="relative z-10 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <BrandMark className="[&_i]:h-5 [&_i]:w-2 [&_span]:text-base" />
            <span className="pill pill-brand text-[11px] font-extrabold tracking-wide uppercase">
              {isMs ? "Pas Pelajar" : "Learner Pass"}
            </span>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-muted/60 px-2.5 py-1 text-xs font-bold text-foreground">
            <ShieldCheck size={14} className="text-brand-ink dark:text-brand" aria-hidden="true" />
            {stageText}
          </span>
        </div>

        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex min-w-0 items-center gap-3.5">
            <UserAvatar className="h-14 w-14 shrink-0 text-base ring-2 ring-brand/60 ring-offset-2 ring-offset-card" />
            <div className="min-w-0">
              <h3 className="truncate font-heading text-lg font-extrabold tracking-tight text-foreground sm:text-xl">
                {displayName}
              </h3>
              <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-medium text-muted-foreground">
                <span className="inline-flex items-center gap-1 tabular-nums">
                  <Calendar size={13} aria-hidden="true" />
                  {isMs ? `Ahli sejak ${memberSince}` : `Member since ${memberSince}`}
                </span>
                <span className="inline-flex items-center gap-1 font-semibold text-foreground tabular-nums">
                  <Lightning size={13} className="text-brand-ink dark:text-brand" aria-hidden="true" />
                  {isMs ? `Rentetan ${streakDays} hari` : `${streakDays}-day streak`}
                </span>
              </div>
            </div>
          </div>

          {/* L / P DriveMy practice status chips */}
          <div className="flex shrink-0 items-center gap-2">
            <span
              className={cn(
                "inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-extrabold tabular-nums",
                lReady
                  ? "border-success/50 bg-success/15 text-foreground"
                  : "border-border bg-muted/45 text-muted-foreground",
              )}
            >
              <span className="font-mono text-sm font-black">L</span>
              <span>{lReady ? (isMs ? "Sedia" : "Ready") : isMs ? "Belum" : "Ahead"}</span>
            </span>
            <span
              className={cn(
                "inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-extrabold tabular-nums",
                pReady
                  ? "border-success/50 bg-success/15 text-foreground"
                  : "border-border bg-muted/45 text-muted-foreground",
              )}
            >
              <span className="font-mono text-sm font-black">P</span>
              <span>{pReady ? (isMs ? "Sedia" : "Ready") : isMs ? "Belum" : "Ahead"}</span>
            </span>
          </div>
        </div>

        {/* Theory (85) & Practical (15) progress bars */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="rounded-xl border border-border/70 bg-muted/30 px-3.5 py-2.5">
            <div className="flex items-baseline justify-between gap-2 text-xs">
              <span className="font-semibold text-muted-foreground">
                {isMs ? "Kemajuan teori" : "Theory progress"}
              </span>
              <span className="type-figure text-sm font-extrabold text-foreground">
                {theoryClamped} / 85
              </span>
            </div>
            <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-muted">
              <div
                className="h-full rounded-full bg-brand"
                style={{ width: `${Math.round((theoryClamped / 85) * 100)}%` }}
              />
            </div>
          </div>

          <div className="rounded-xl border border-border/70 bg-muted/30 px-3.5 py-2.5">
            <div className="flex items-baseline justify-between gap-2 text-xs">
              <span className="font-semibold text-muted-foreground">
                {isMs ? "Kemajuan praktikal" : "Practical progress"}
              </span>
              <span className="type-figure text-sm font-extrabold text-foreground">
                {practicalClamped} / 15
              </span>
            </div>
            <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-muted">
              <div
                className="h-full rounded-full bg-success"
                style={{ width: `${Math.round((practicalClamped / 15) * 100)}%` }}
              />
            </div>
          </div>
        </div>

        {/* Permanent visible non-JPJ notice (EN & BM) */}
        <p className="border-t border-border/70 pt-3 text-xs font-semibold leading-relaxed text-muted-foreground">
          {isMs
            ? "Kad latihan, bukan lesen memandu. Tidak dikeluarkan oleh JPJ."
            : "Practice card, not a driving licence. Not issued by JPJ."}
        </p>
      </div>
    </section>
  );
}
