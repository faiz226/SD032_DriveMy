import { useState } from "react";
import { useLanguage } from "@/hooks/useLanguage";
import { cn } from "@/lib/utils";

/** The brown tourist-sign tip card, with a fixed-height text slot so cycling tips never shifts buttons below (F11). */
export function RoadTip({ className }: { className?: string }) {
  const { t } = useLanguage();
  const tips = [t("dashboard.tip.1"), t("dashboard.tip.2"), t("dashboard.tip.3")];
  const [index, setIndex] = useState(0);
  const current = index % tips.length;
  return (
    <div className={cn("grid content-center gap-2 rounded-xl bg-[#6A4220] p-4 sm:p-[1.375rem] text-white shadow-[inset_0_0_0_3px_#6A4220,inset_0_0_0_5px_#fff]", className)}>
      <div className="flex items-baseline justify-between gap-2">
        <p className="text-base font-extrabold sm:text-lg">{t("dashboard.tip.title")}</p>
        <span className="type-figure text-xs text-white/80">
          {current + 1} / {tips.length}
        </span>
      </div>
      <div className="flex h-[5.75rem] items-center overflow-hidden sm:h-[4.25rem]">
        <p aria-live="polite" className="text-sm leading-snug sm:text-[0.9375rem]">
          {tips[current]}
        </p>
      </div>
      <button
        type="button"
        onClick={() => setIndex((i) => i + 1)}
        className="inline-flex min-h-11 items-center justify-self-start rounded-lg border-2 border-white px-3.5 text-sm font-extrabold transition-[background-color,transform] [transition-duration:var(--motion-press)] ease-spring hover:bg-white/15 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-[#6A4220]"
      >
        {t("dashboard.tip.next")}
      </button>
    </div>
  );
}
