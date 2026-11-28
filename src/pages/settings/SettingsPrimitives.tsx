import { CheckCircle, Clock, Circle } from "@/components/ui/icons";
import { cn } from "@/lib/utils";

export type MilestoneState = "complete" | "inProgress" | "notStarted";

export interface MilestoneRowProps {
  module: string;
  result: string;
  state: MilestoneState;
  stateLabel: string;
}

export function MilestoneRow({ module, result, state, stateLabel }: MilestoneRowProps) {
  const StateIcon = state === "complete" ? CheckCircle : state === "inProgress" ? Clock : Circle;
  const stateColor =
    state === "complete"
      ? "text-success"
      : state === "inProgress"
        ? "text-foreground"
        : "text-muted-foreground";

  return (
    <div className="flex items-center justify-between gap-4 py-2.5">
      <p className="text-sm font-medium text-foreground">{module}</p>
      <div className="flex items-center gap-3 shrink-0">
        <p className="text-sm font-tabular-nums font-semibold text-foreground">{result}</p>
        <span className={cn("inline-flex items-center gap-1 text-xs font-medium", stateColor)}>
          <StateIcon className="h-3.5 w-3.5" weight="fill" aria-hidden="true" />
          <span className="hidden sm:inline">{stateLabel}</span>
        </span>
      </div>
    </div>
  );
}

/**
 * Inset-grouped section modelled on iOS Settings (Law of Common Region & Proximity):
 * quiet uppercase group heading above a single rounded surface whose rows share hairline dividers.
 */
export function SettingsPanel({
  title,
  children,
  className,
}: {
  title: string;
  children: React.ReactNode;
  className?: string;
}) {
  const headingId = `settings-section-${title.replace(/[^a-z0-9]+/gi, "-").toLowerCase()}`;
  return (
    <section className="space-y-2" aria-labelledby={headingId}>
      <h2
        id={headingId}
        className="px-1 font-heading text-xs font-semibold uppercase tracking-[0.06em] text-muted-foreground"
      >
        {title}
      </h2>
      <div
        className={cn(
          "panel overflow-hidden divide-y divide-border/60",
          className,
        )}
      >
        {children}
      </div>
    </section>
  );
}

export function SettingsRow({
  label,
  description,
  children,
  stacked = false,
}: {
  label: string;
  description?: string;
  children: React.ReactNode;
  /** Keep the control below the label even on desktop (for wide 4-segment controls). */
  stacked?: boolean;
}) {
  return (
    <div
      className={cn(
        "flex gap-3 px-4 py-3.5 sm:px-5",
        stacked
          ? "flex-col items-stretch"
          : "flex-col sm:flex-row sm:items-center sm:justify-between",
      )}
    >
      <div className="min-w-0 space-y-0.5 max-w-readable">
        <p className="text-sm font-medium text-foreground">{label}</p>
        {description && (
          <p className="text-xs leading-relaxed text-muted-foreground">{description}</p>
        )}
      </div>
      <div className={cn("flex items-center min-h-11", stacked ? "w-full" : "shrink-0")}>
        {children}
      </div>
    </div>
  );
}
