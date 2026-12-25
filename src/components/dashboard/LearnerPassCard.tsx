import { UserAvatar } from "@/components/shared/UserAvatar";
import { Calendar, Lightning } from "@/components/ui/icons";
import { useLanguage } from "@/hooks/useLanguage";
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

const DEMO_BARS = [2, 1, 3, 1, 2, 2, 1, 3, 1, 1, 2, 3, 1, 2, 1, 1, 3, 2, 1, 2, 1, 3, 1, 2];

/**
 * DriveMy demo representation of the Malaysian Learner's Driving Licence (LDL) format
 * (ISO/IEC 7810 ID-1, 85.6 × 53.98 mm). Uses strictly fictional sample data, a non-official
 * placeholder emblem, a non-scannable barcode strip, non-overlapping demo stamp, and permanent
 * bilingual demo notice. Never usable as a real licence.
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

  const theoryClamped = Math.min(85, Math.max(0, Math.round(theoryPoints)));
  const practicalClamped = Math.min(15, Math.max(0, Math.round(practicalPoints)));

  return (
    <section
      aria-label={isMs ? "Kad Demo Lesen Belajar Memandu (LDL)" : "Demo Learner's Driving Licence (LDL) Card"}
      className={cn(
        "panel space-y-4 print:hidden",
        compact ? "p-4 sm:p-5" : "p-5 sm:p-6",
      )}
    >
      {/* Header row with demo badge and readiness streak */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="font-heading text-sm font-extrabold text-foreground sm:text-base">
            {isMs ? "Lesen Belajar Memandu (Demo)" : "Learner's Driving Licence (Demo)"}
          </span>
          <span className="pill pill-brand text-[10px] font-extrabold uppercase tracking-wider">
            DEMO
          </span>
        </div>
        <span className="inline-flex items-center gap-1 text-xs font-semibold text-muted-foreground tabular-nums">
          <Lightning size={13} className="text-brand-ink dark:text-brand" aria-hidden="true" />
          {isMs ? `${streakDays} hari` : `${streakDays}-day streak`}
        </span>
      </div>

      {/* Real-ratio ISO/IEC 7810 ID-1 card (85.6 x 53.98 mm) */}
      <div
        data-testid="ldl-card-surface"
        className="relative mx-auto w-full max-w-[440px] aspect-[85.6/53.98] overflow-hidden rounded-[14px] border border-[#0f2b46]/25 select-none shadow-[0_14px_34px_-12px_rgb(15_43_70/0.35)] text-[#0d1f33]"
        style={{
          background:
            "linear-gradient(135deg, #f8fbff 0%, #e4f0fb 42%, #fdf8ea 76%, #d9e8f7 100%)",
        }}
      >
        {/* Subtle guilloché wave security pattern (decorative only, behind all fields) */}
        <svg
          aria-hidden="true"
          viewBox="0 0 340 215"
          preserveAspectRatio="none"
          className="pointer-events-none absolute inset-0 h-full w-full opacity-[0.22]"
        >
          <path d="M-10 155 C60 110, 120 190, 200 135 C265 92, 310 165, 360 120" fill="none" stroke="#1d6fa5" strokeWidth="1" />
          <path d="M-10 167 C60 122, 120 202, 200 147 C265 104, 310 177, 360 132" fill="none" stroke="#1d6fa5" strokeWidth="0.9" />
          <path d="M-10 179 C60 134, 120 214, 200 159 C265 116, 310 189, 360 144" fill="none" stroke="#c89d28" strokeWidth="0.8" />
          <path d="M-10 55 C75 25, 165 85, 250 38 C295 14, 325 45, 360 28" fill="none" stroke="#1d6fa5" strokeWidth="0.7" />
        </svg>

        {/* Card content */}
        <div className="relative z-10 flex h-full flex-col justify-between p-[4%]">
          {/* Top header bar */}
          <div className="flex items-start justify-between gap-2 border-b border-[#0f2b46]/20 pb-[2%]">
            <div className="flex min-w-0 items-center gap-2">
              {/* Stylized non-official emblem placeholder */}
              <span
                aria-hidden="true"
                className="grid h-6 w-6 shrink-0 place-items-center rounded-md border border-[#0f2b46]/30 bg-white/90 text-[6.5px] font-black tracking-tight text-[#0f2b46] min-[375px]:h-7 min-[375px]:w-7 sm:h-8 sm:w-8 sm:text-[7px]"
              >
                DEMO
              </span>
              <div className="min-w-0 leading-tight">
                <p className="text-[9px] font-black tracking-[0.14em] text-[#0b3b66] min-[375px]:text-[10px] sm:text-xs">
                  MALAYSIA
                </p>
                <p className="truncate text-[7.5px] font-extrabold tracking-wide text-[#0d1f33] min-[375px]:text-[8px] sm:text-[9.5px]">
                  LESEN BELAJAR MEMANDU
                </p>
                <p className="truncate text-[6px] font-semibold tracking-wide text-[#334e68] min-[375px]:text-[6.5px] sm:text-[7.5px]">
                  LEARNER&apos;S DRIVING LICENCE (SAMPLE)
                </p>
              </div>
            </div>

            {/* Iconic red L badge */}
            <span
              aria-hidden="true"
              className="grid h-6 w-6 shrink-0 place-items-center rounded-[5px] border-2 border-[#111] bg-white text-base font-black leading-none text-[#C8102E] min-[375px]:h-7 min-[375px]:w-7 min-[375px]:text-lg sm:h-8 sm:w-8 sm:text-xl"
            >
              L
            </span>
          </div>

          {/* Body: Left 25x32mm portrait zone (aspect-correct avatar) + Right fictional fields */}
          <div className="grid flex-1 grid-cols-[23%_1fr] items-center gap-[3.5%] py-[2%]">
            <div className="flex flex-col items-center">
              <div
                data-testid="ldl-portrait-frame"
                className="flex w-full aspect-[25/32] items-center justify-center overflow-hidden rounded-[6px] border border-[#0f2b46]/30 bg-white p-1.5 shadow-inner"
              >
                <UserAvatar className="aspect-square w-[76%] h-auto text-[11px] sm:text-xs" />
              </div>
            </div>

            <dl className="grid min-w-0 grid-cols-[auto_1fr] gap-x-1.5 gap-y-[2px] text-[7px] leading-tight min-[375px]:gap-x-2 min-[375px]:text-[8px] sm:text-[9.5px]">
              <dt className="font-bold uppercase tracking-wide text-[#334e68]">
                {isMs ? "Nama" : "Name"}
              </dt>
              <dd className="min-w-0 truncate font-black text-[#0d1f33]">
                AISYAH BINTI SAMPLE
              </dd>

              <dt className="font-bold uppercase tracking-wide text-[#334e68]">
                No. K.P.
              </dt>
              <dd className="min-w-0 truncate font-mono font-bold tabular-nums text-[#0d1f33]">
                000000-00-0000 <span className="font-sans text-[6px] font-extrabold text-[#b91c1c] min-[375px]:text-[6.5px]">(DEMO)</span>
              </dd>

              <dt className="font-bold uppercase tracking-wide text-[#334e68]">
                {isMs ? "Kelas" : "Class"}
              </dt>
              <dd className="flex min-w-0 items-center gap-1.5 font-black text-[#0b3b66]">
                <span>D / DA</span>
                <span className="rounded bg-[#0b3b66]/12 px-1 py-[1px] text-[6px] font-bold text-[#0b3b66] min-[375px]:text-[6.5px]">
                  LDL
                </span>
              </dd>

              <dt className="font-bold uppercase tracking-wide text-[#334e68]">
                {isMs ? "Tempoh" : "Valid"}
              </dt>
              <dd className="inline-flex min-w-0 items-center gap-1 truncate font-mono font-bold tabular-nums text-[#0d1f33]">
                <Calendar size={8} className="shrink-0 text-[#334e68]" aria-hidden="true" />
                <span className="truncate">01/01/2026 – 31/03/2026</span>
              </dd>

              <dt className="font-bold uppercase tracking-wide text-[#334e68]">
                Status
              </dt>
              <dd className="min-w-0 truncate font-bold text-[#0f5132]">
                {pReady
                  ? isMs ? "Sedia P (Latihan)" : "P Practice Ready"
                  : lReady
                    ? isMs ? "Sedia L (Latihan)" : "L Practice Ready"
                    : isMs ? "Dalam Latihan" : "In Practice"}
              </dd>
            </dl>
          </div>

          {/* Bottom non-scannable barcode zone + clear non-overlapping demo stamp */}
          <div className="flex items-center justify-between gap-2 border-t border-[#0f2b46]/18 pt-[1.8%]">
            <div className="flex h-3 shrink-0 items-end gap-[1.5px] opacity-60 sm:h-3.5 sm:gap-[2px]" aria-hidden="true">
              {DEMO_BARS.map((w, idx) => (
                <span
                  key={idx}
                  className="block h-full bg-[#0d1f33]"
                  style={{ width: `${Math.max(1, w - 0.5)}px` }}
                />
              ))}
            </div>
            <div className="flex min-w-0 items-center gap-1.5">
              <span
                data-testid="ldl-demo-stamp"
                className="shrink-0 rounded border border-[#b91c1c]/60 bg-[#b91c1c]/10 px-1.5 py-[1px] text-[6px] font-black tracking-[0.08em] text-[#991b1b] min-[375px]:text-[6.5px] sm:text-[7px]"
              >
                DEMO · BUKAN LESEN SAH
              </span>
              <span className="hidden font-mono text-[6.5px] font-bold tracking-wider text-[#334e68] min-[390px]:inline sm:text-[7px]">
                NON-SCANNABLE
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Compact readiness progress beside/below card */}
      <div className="grid grid-cols-2 gap-2.5">
        <div className="rounded-xl border border-border/70 bg-muted/35 px-3 py-2">
          <div className="flex items-baseline justify-between gap-1 text-xs">
            <span className="font-semibold text-muted-foreground">{isMs ? "Teori" : "Theory"}</span>
            <span className="type-figure font-extrabold text-foreground">{theoryClamped}/85</span>
          </div>
          <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-muted">
            <div className="h-full rounded-full bg-brand" style={{ width: `${Math.round((theoryClamped / 85) * 100)}%` }} />
          </div>
        </div>
        <div className="rounded-xl border border-border/70 bg-muted/35 px-3 py-2">
          <div className="flex items-baseline justify-between gap-1 text-xs">
            <span className="font-semibold text-muted-foreground">{isMs ? "Praktikal" : "Practical"}</span>
            <span className="type-figure font-extrabold text-foreground">{practicalClamped}/15</span>
          </div>
          <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-muted">
            <div className="h-full rounded-full bg-success" style={{ width: `${Math.round((practicalClamped / 15) * 100)}%` }} />
          </div>
        </div>
      </div>

      <p className="text-xs font-semibold leading-relaxed text-muted-foreground">
        {isMs
          ? "Kad contoh sahaja dengan data rekaan — bukan lesen memandu sah dan tidak dikeluarkan oleh JPJ."
          : "Sample demo card with fictional data — not a valid driving licence and not issued by JPJ."}
      </p>
    </section>
  );
}
