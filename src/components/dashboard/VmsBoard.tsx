import { Link } from "react-router-dom";
import { ArrowRight } from "@/components/ui/icons";

export interface NextStepContent {
  label: string;
  title: string;
  detail: string;
  action: string;
  to: string;
  /** Upcoming steps queued after the current one, shown as a compact route ticker. */
  upcoming?: string[];
  upcomingLabel?: string;
}

/**
 * The next step, on a variable message sign: amber dot matrix that a learner
 * reads the way they would read the motorway, with a gentle live corner beacon
 * (respecting reduced motion) and the upcoming steps on their route.
 */
export function VmsBoard({ label, title, detail, action, to, upcoming, upcomingLabel }: NextStepContent) {
  return (
    <section aria-labelledby="vms-title" className="vms mt-6 flex flex-wrap items-center justify-between gap-4 px-5 py-4 sm:px-8 sm:py-5">
      <div className="relative min-w-0 flex-1 space-y-1">
        <p className="flex items-center gap-2 text-[clamp(0.8125rem,1.6vw,1.0625rem)] opacity-90">
          <span
            aria-hidden="true"
            className="vms-beacon inline-block h-2.5 w-2.5 shrink-0 rounded-full bg-vms shadow-[0_0_10px_oklch(var(--vms))]"
          />
          <span>{label}</span>
        </p>
        <h2 id="vms-title" className="type-vms text-[clamp(1.25rem,2.4vw,1.625rem)] leading-[1.2] tracking-normal text-vms">{title}</h2>
        <p className="text-[clamp(0.8125rem,1.6vw,1.0625rem)] tabular-nums opacity-90">{detail}</p>
        {upcoming && upcoming.length > 0 && (
          <p className="pt-1 text-xs tracking-wide opacity-80 sm:text-[0.8125rem]">
            {upcomingLabel ? `${upcomingLabel}: ` : ""}
            {upcoming.join(" -> ")}
          </p>
        )}
      </div>
      <Link
        to={to}
        className="relative inline-flex min-h-12 min-w-[44px] items-center gap-2 rounded-xl border-[3px] border-[#111] bg-white px-6 font-sans text-base font-black text-[#111] no-underline shadow-[0_0_0_3px_oklch(var(--vms))] transition-transform [transition-duration:var(--motion-press)] [text-shadow:none] hover:-translate-y-0.5 active:scale-[0.97] motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-4 focus-visible:ring-offset-[#050504] sm:text-lg"
      >
        {action}
        <ArrowRight size={20} weight="bold" aria-hidden="true" />
      </Link>
    </section>
  );
}
