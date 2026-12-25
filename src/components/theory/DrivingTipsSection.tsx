import { useMemo, useState } from "react";
import { DRIVING_TIPS, type TipCategory } from "@/content/driving-tips";
import { TIP_SOURCES } from "@/content/tip-sources";
import type { Language } from "@/lib/constants";
import { CaretDown } from "@/components/ui/icons";
import { RailChevronButton, useScrollableRail } from "@/components/ui/ScrollableRail";
import { TipDiagram } from "./TipDiagram";
import { TipStudyDeck } from "./TipStudyDeck";
import { cn } from "@/lib/utils";

const CATEGORIES: { id: "all" | TipCategory; label: Record<Language, string> }[] = [
  { id: "all", label: { en: "All topics", ms: "Semua" } },
  { id: "circuit", label: { en: "JPJ circuit", ms: "Litar JPJ" } },
  { id: "road", label: { en: "Real roads", ms: "Jalan sebenar" } },
  { id: "culture", label: { en: "Malaysian roads", ms: "Budaya jalan" } },
  { id: "test-day", label: { en: "Test day", ms: "Hari ujian" } },
];

export function DrivingTipsSection({ lang, search }: { lang: Language; search: string }) {
  const [cat, setCat] = useState<"all" | TipCategory>("all");
  const [view, setView] = useState<"deck" | "all">("deck");
  const [deckStart, setDeckStart] = useState(0);
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const {
    railRef: chipRailRef,
    canScrollLeft: chipsCanScrollLeft,
    canScrollRight: chipsCanScrollRight,
    scrollByStep: scrollChipsBy,
    onRailFocus: onChipRailFocus,
    railDataProps: chipRailDataProps,
  } = useScrollableRail<HTMLDivElement>(cat);
  const isMs = lang === "ms";
  const query = search.trim().toLowerCase();

  const categoryLabels = useMemo(
    () =>
      Object.fromEntries(CATEGORIES.map((c) => [c.id, c.label[lang]])) as Record<TipCategory, string>,
    [lang],
  );

  const filtered = useMemo(() => {
    return DRIVING_TIPS.filter((tip) => {
      if (cat !== "all" && tip.category !== cat) return false;
      if (!query) return true;
      return (
        tip.text.en.toLowerCase().includes(query) ||
        tip.text.ms.toLowerCase().includes(query) ||
        tip.why.en.toLowerCase().includes(query) ||
        tip.why.ms.toLowerCase().includes(query)
      );
    });
  }, [cat, query]);

  const toggleDetail = (id: string) =>
    setExpanded((prev) => ({ ...prev, [id]: !prev[id] }));

  return (
    <section className="space-y-2" aria-labelledby="tips-not-in-book-heading">
      <div className="panel space-y-1.5 p-2.5 sm:space-y-2 sm:p-4">
        <div className="flex items-center justify-between gap-2">
          <h2 id="tips-not-in-book-heading" className="min-w-0 font-heading text-[0.9375rem] font-extrabold leading-tight text-balance text-foreground sm:text-lg">
            {isMs ? "Tip di luar buku KPP" : "Tips not in the book"}
          </h2>
          <div
            className="inline-flex shrink-0 rounded-full border border-border bg-muted/45 p-0.5"
            role="group"
            aria-label={isMs ? "Paparan tip" : "Tips layout"}
          >
            <button
              type="button"
              aria-pressed={view === "deck"}
              onClick={() => setView("deck")}
              className={cn(
                "min-h-10 rounded-full px-3 text-xs font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                view === "deck" ? "bg-foreground text-background" : "text-muted-foreground hover:text-foreground",
              )}
            >
              {isMs ? "Kad" : "Cards"}
            </button>
            <button
              type="button"
              aria-pressed={view === "all"}
              onClick={() => setView("all")}
              className={cn(
                "min-h-10 rounded-full px-3 text-xs font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                view === "all" ? "bg-foreground text-background" : "text-muted-foreground hover:text-foreground",
              )}
            >
              {isMs ? "Senarai" : "List"}
            </button>
          </div>
        </div>

        <div className="flex min-w-0 items-center gap-1">
          {chipsCanScrollLeft && (
            <RailChevronButton
              direction="left"
              label={isMs ? "Tatal kategori ke kiri" : "Scroll categories left"}
              onClick={() => scrollChipsBy(-1)}
            />
          )}
          <div
            ref={chipRailRef}
            onFocus={onChipRailFocus}
            {...chipRailDataProps}
            className="hide-scrollbar flex flex-1 min-w-0 flex-nowrap gap-1.5 overflow-x-auto scroll-smooth"
            role="group"
            aria-label={isMs ? "Kategori tip" : "Tip categories"}
          >
            {CATEGORIES.map((item) => {
              const active = cat === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => {
                    setCat(item.id);
                    setDeckStart(0);
                  }}
                  className={cn(
                    "min-h-11 shrink-0 rounded-full border px-3 text-xs font-bold whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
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
          {chipsCanScrollRight && (
            <RailChevronButton
              direction="right"
              label={isMs ? "Tatal kategori ke kanan" : "Scroll categories right"}
              onClick={() => scrollChipsBy(1)}
            />
          )}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="panel p-6 text-center text-sm text-muted-foreground">
          {isMs ? "Tiada tip sepadan." : "No matching tips."}
        </div>
      ) : view === "deck" ? (
        <TipStudyDeck
          key={`deck-${deckStart}`}
          tips={filtered}
          lang={lang}
          categoryLabels={categoryLabels}
          filterKey={`${cat}:${query}`}
          initialIndex={deckStart}
          onOpenAll={() => setView("all")}
        />
      ) : (
        <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
          {filtered.map((tip, tipIdx) => {
            const isOpen = !!expanded[tip.id];
            return (
              <article key={tip.id} className="panel cv-auto flex flex-col gap-3 p-4 sm:p-5">
                <TipDiagram tipId={tip.id} lang={lang} />

                <div className="space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-1.5">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="pill pill-neutral text-[11px]">
                        {CATEGORIES.find((c) => c.id === tip.category)?.label[lang] ?? tip.category}
                      </span>
                      {tip.confidence === "low" && (
                        <span className="pill pill-warning text-[11px]">
                          {isMs ? "Rujukan biasa" : "Reference point"}
                        </span>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setDeckStart(tipIdx);
                        setView("deck");
                      }}
                      className="min-h-11 rounded-full px-2.5 text-[11px] font-bold text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      {isMs ? "Buka dalam dek →" : "Study in deck →"}
                    </button>
                  </div>
                  <p className="text-sm font-bold leading-snug text-foreground sm:text-[0.9375rem]">
                    {tip.text[lang]}
                  </p>
                </div>

                <div className="mt-auto border-t border-border/60 pt-2">
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => toggleDetail(tip.id)}
                    className="inline-flex min-h-11 w-full items-center justify-between gap-2 rounded-lg px-1 text-xs font-semibold text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <span>{isMs ? "Sebab & sumber" : "Why & sources"}</span>
                    <CaretDown
                      size={14}
                      aria-hidden="true"
                      className={cn("transition-transform duration-150 motion-reduce:transition-none", isOpen && "rotate-180")}
                    />
                  </button>

                  {isOpen && (
                    <div className="mt-1 space-y-2 px-1 pb-1 text-xs leading-relaxed text-muted-foreground">
                      <p>{tip.why[lang]}</p>
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px]">
                        {tip.sources.map((srcId) => {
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
                </div>
              </article>
            );
          })}
        </div>
      )}

      <p className="px-1 pt-1 text-center text-xs text-muted-foreground">
        {isMs
          ? "Titik rujukan berbeza mengikut kereta. Semak dengan jurulatih anda."
          : "Reference points vary by car. Check them with your instructor."}
      </p>
    </section>
  );
}
