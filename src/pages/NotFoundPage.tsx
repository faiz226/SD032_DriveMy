import { useEffect } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, Car } from "@/components/ui/icons";
import { useLanguage } from "@/hooks/useLanguage";
import { Button } from "@/components/ui/button";
import { Panel } from "@/components/ui/surface";
import { ROUTES } from "@/lib/constants";
import { recordEasterEgg } from "@/lib/easterEggs";

export function NotFoundPage() {
  const { t, language } = useLanguage();
  const isMs = language === "ms";

  useEffect(() => {
    recordEasterEgg("notfound-kancil");
  }, []);

  return (
    <main className="page-shell flex min-h-[80dvh] max-w-2xl items-center justify-center pt-[max(1.5rem,env(safe-area-inset-top))] pb-[max(1.5rem,env(safe-area-inset-bottom))]">
      <Panel className="w-full p-8 sm:p-10 flex flex-col items-center justify-center gap-4 text-center">
        <div
          className="font-sign inline-flex items-center gap-2 rounded-xl border-[3px] border-white bg-sign px-4 py-1.5 text-white shadow-sm"
          aria-hidden="true"
        >
          <span className="text-xs font-bold uppercase tracking-widest text-white">
            {isMs ? "Susur" : "Exit"}
          </span>
          <span className="type-figure text-2xl sm:text-3xl font-black">404</span>
        </div>
        <h1 className="page-title">
          {isMs ? "Susur keluar salah" : "Wrong exit"}
        </h1>
        <p className="text-sm sm:text-base text-muted-foreground max-w-readable">
          {t("common.notFoundDescription")}
        </p>
        <p className="inline-flex items-center gap-2 rounded-full border border-border bg-muted/50 px-3.5 py-1.5 text-xs font-medium text-muted-foreground">
          <Car size={15} className="text-brand-ink dark:text-brand" aria-hidden="true" />
          {isMs
            ? "Kancil tepi jalan pun tersesat — jom pusing U balik ke papan pemuka."
            : "Even the roadside Kancil missed this exit — U-turn back to the dashboard."}
        </p>
        <Button asChild variant="brand" size="lg" className="mt-2 min-h-11">
          <Link to={ROUTES.DASHBOARD}>
            <ArrowLeft aria-hidden="true" />
            {t("results.backToDashboard")}
          </Link>
        </Button>
      </Panel>
    </main>
  );
}
