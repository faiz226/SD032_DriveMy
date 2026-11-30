import { useMemo, useState } from "react";
import { LAW_DISCLAIMER, ROAD_LAWS, type LawCategory } from "@/content/road-laws";
import { TIP_SOURCES } from "@/content/tip-sources";
import { Info } from "@/components/ui/icons";
import type { Language } from "@/lib/constants";
import { cn } from "@/lib/utils";

const LAW_CATS: { id: "all" | LawCategory; label: Record<Language, string> }[] = [
  { id: "all", label: { en: "All laws", ms: "Semua" } },
  { id: "speed", label: { en: "Speed", ms: "Had laju" } },
  { id: "occupant-safety", label: { en: "Seatbelts & seats", ms: "Tali pinggang" } },
  { id: "phone", label: { en: "Phone", ms: "Telefon" } },
  { id: "alcohol", label: { en: "Alcohol", ms: "Alkohol" } },
  { id: "dangerous-driving", label: { en: "Dangerous driving", ms: "Pemanduan bahaya" } },
  { id: "lanes-and-lights", label: { en: "Lanes & lights", ms: "Lorong & lampu" } },
  { id: "licence", label: { en: "Licence & KEJARA", ms: "Lesen & KEJARA" } },
  { id: "enforcement", label: { en: "Enforcement", ms: "Penguatkuasaan" } },
];

export function RoadLawsSection({ lang, search }: { lang: Language; search: string }) {
  const [cat, setCat] = useState<"all" | LawCategory>("all");
  const isMs = lang === "ms";
  const query = search.trim().toLowerCase();

  const filtered = useMemo(() => {
    return ROAD_LAWS.filter((law) => {
      if (cat !== "all" && law.category !== cat) return false;
      if (!query) return true;
      return (
        law.title.en.toLowerCase().includes(query) ||
        law.title.ms.toLowerCase().includes(query) ||
        law.summary.en.toLowerCase().includes(query) ||
        law.summary.ms.toLowerCase().includes(query) ||
        law.legalBasis.toLowerCase().includes(query)
      );
    });
  }, [cat, query]);

  return (
    <section className="space-y-4" aria-labelledby="road-laws-heading">
      {/* Mandatory LAW_DISCLAIMER banner */}
      <div className="panel space-y-3 p-4 sm:p-5">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 id="road-laws-heading" className="font-heading text-lg font-extrabold text-foreground sm:text-xl">
            {isMs ? "Undang-undang jalan raya Malaysia" : "Malaysian road laws"}
          </h2>
          <span className="pill pill-neutral type-figure text-xs">
            {filtered.length} / {ROAD_LAWS.length}
          </span>
        </div>

        <div className="flex items-start gap-2.5 rounded-xl border border-brand-ink/35 bg-brand/10 p-3 text-xs leading-relaxed text-foreground sm:text-sm">
          <Info size={16} className="mt-0.5 shrink-0 text-brand-ink dark:text-brand" aria-hidden="true" />
          <p>{LAW_DISCLAIMER[lang]}</p>
        </div>

        <div className="flex flex-nowrap gap-1.5 overflow-x-auto pb-0.5 hide-scrollbar" role="group" aria-label={isMs ? "Kategori undang-undang" : "Road law categories"}>
          {LAW_CATS.map((item) => {
            const active = cat === item.id;
            return (
              <button
                key={item.id}
                type="button"
                aria-pressed={active}
                onClick={() => setCat(item.id)}
                className={cn(
                  "min-h-10 shrink-0 rounded-full border px-3.5 text-xs font-bold whitespace-nowrap transition-colors",
                  active
                    ? "border-foreground bg-foreground text-background"
                    : "border-border bg-muted/40 text-foreground hover:bg-muted",
                )}
              >
                {item.label[lang]}
              </button>
            );
          })}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="panel p-6 text-center text-sm text-muted-foreground">
          {isMs ? "Tiada undang-undang sepadan dengan carian anda." : "No road laws match your search."}
        </div>
      ) : (
        <div className="space-y-3.5">
          {filtered.map((law) => (
            <article key={law.id} className="panel cv-auto space-y-2.5 p-4 sm:p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-heading text-base font-extrabold text-foreground sm:text-lg">
                  {law.title[lang]}
                </h3>
                {law.confidence === "low" && (
                  <span className="pill pill-warning text-[11px]">
                    {isMs ? "Semak sumber rasmi" : "Check official source"}
                  </span>
                )}
              </div>

              <p className="text-sm leading-relaxed text-foreground max-w-readable">
                {law.summary[lang]}
              </p>

              <div className="grid grid-cols-1 gap-2 rounded-xl border border-border/70 bg-muted/30 p-3 text-xs sm:grid-cols-2">
                <div>
                  <span className="block font-bold text-muted-foreground">
                    {isMs ? "Asas undang-undang" : "Legal basis"}
                  </span>
                  <span className="mt-0.5 block font-medium text-foreground">{law.legalBasis}</span>
                </div>
                <div>
                  <span className="block font-bold text-muted-foreground">
                    {isMs ? "Penalti dilaporkan" : "Reported penalty"}
                  </span>
                  <span className="mt-0.5 block font-medium text-foreground">{law.penalty[lang]}</span>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 pt-1 text-[11px] text-muted-foreground">
                {law.sources.map((srcId) => {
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
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
