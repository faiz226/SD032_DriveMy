import { ArrowLeft, ArrowRight } from "@/components/ui/icons";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export interface StepNextBarProps {
  onPrev(): void;
  onNext(): void;
  prevLabel: string;
  nextLabel: string;
  prevDisabled?: boolean;
  nextDisabled?: boolean;
  nextVariant?: "brand" | "default";
  statusText?: string;
  className?: string;
}

/**
 * Reusable thumb-reachable Previous / Next action bar for step-by-step learning flows.
 * Safe-area aware, 48px minimum hit targets, clear pressed feedback, zero swipe-skip magic.
 */
export function StepNextBar({
  onPrev,
  onNext,
  prevLabel,
  nextLabel,
  prevDisabled = false,
  nextDisabled = false,
  nextVariant = "brand",
  statusText,
  className,
}: StepNextBarProps) {
  return (
    <div
      className={cn(
        "flex flex-col gap-2 pb-[env(safe-area-inset-bottom)]",
        className,
      )}
    >
      {statusText && (
        <p className="text-center text-xs font-semibold text-muted-foreground" aria-live="polite">
          {statusText}
        </p>
      )}
      <div className="grid grid-cols-2 gap-2.5">
        <Button
          type="button"
          variant="outline"
          disabled={prevDisabled}
          onClick={onPrev}
          className="min-h-12 w-full justify-center gap-1.5 rounded-2xl px-2.5 text-[0.8125rem] font-bold transition-transform duration-150 active:scale-[0.98] motion-reduce:active:scale-100 sm:gap-2 sm:px-4 sm:text-sm"
        >
          <ArrowLeft size={18} aria-hidden="true" />
          <span className="truncate">{prevLabel}</span>
        </Button>
        <Button
          type="button"
          variant={nextVariant}
          disabled={nextDisabled}
          onClick={onNext}
          className="min-h-12 w-full justify-center gap-1.5 rounded-2xl px-2.5 text-[0.8125rem] font-bold transition-transform duration-150 active:scale-[0.98] motion-reduce:active:scale-100 sm:gap-2 sm:px-4 sm:text-sm"
        >
          <span className="truncate">{nextLabel}</span>
          <ArrowRight size={18} aria-hidden="true" />
        </Button>
      </div>
    </div>
  );
}
