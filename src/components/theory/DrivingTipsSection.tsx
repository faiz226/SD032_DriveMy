import { useMemo, useState } from "react";
import { DRIVING_TIPS, type TipCategory } from "@/content/driving-tips";
import { TIP_SOURCES } from "@/content/tip-sources";
import type { Language } from "@/lib/constants";
import { cn } from "@/lib/utils";

const CATEGORIES: { id: "all" | TipCategory; label: Record<Language, string> }[] = [
  { id: "all", label: { en: "All tips", ms: "Semua tip" } },
  { id: "circuit", label: { en: "JPJ circuit", ms: "Litar JPJ" } },
  { id: "road", label: { en: "Real roads", ms: "Jalan sebenar" } },
  { id: "culture", label: { en: "Malaysian roads", ms: "Budaya jalan" } },
  { id: "test-day", label: { en: "Test day", ms: "Hari ujian" } },
];

export function DrivingTipsSection({ lang, search }: { lang: Language; search: string }) {
  const [cat, setCat] = useState<"all" | TipCategory>("all");
  const isMs = lang === "ms";
  const query = search.trim().toLowerCase();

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

  return (
    <section className="space-y-4" aria-labelledby="tips-not-in-book-heading">
      <div className="panel space-y-3 p-4 sm:p-5">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h2 id="tips-not-in-book-heading" className="font-heading text-lg font-extrabold text-foreground sm:text-xl">
              {isMs ? "Tip di luar buku KPP" : "Tips not in the book"}
            </h2>
            <p className="mt-1 text-xs sm:text-sm text-muted-foreground max-w-readable">
              {isMs
                ? "Nasihat praktikal daripada jurulatih dan sumber awam Malaysia. Titik rujukan litar berbeza mengikut kereta — semak bersama jurulatih anda."
                : "Practical advice gathered from Malaysian instructors and public sources. Yard reference points vary by car — test them with your instructor."}
            </p>
          </div>
          <span className="pill pill-neutral type-figure text-xs">
            {filtered.length} / {DRIVING_TIPS.length}
          </span>
        </div>

        <div className="flex flex-nowrap gap-1.5 overflow-x-auto pb-0.5 hide-scrollbar" role="group" aria-label={isMs ? "Kategori tip" : "Tip categories"}>
          {CATEGORIES.map((item) => {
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
          {isMs ? "Tiada tip sepadan dengan carian anda." : "No tips match your search."}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
          {filtered.map((tip) => (
            <article key={tip.id} className="panel cv-auto flex flex-col justify-between gap-3 p-4 sm:p-5">
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="pill pill-neutral text-[11px]">
                    {CATEGORIES.find((c) => c.id === tip.category)?.label[lang] ?? tip.category}
                  </span>
                  {tip.confidence === "low" && (
                    <span className="pill pill-warning text-[11px]">
                      {isMs ? "Titik rujukan biasa" : "Common reference point"}
                    </span>
                  )}
                </div>
                <p className="text-sm font-bold leading-snug text-foreground sm:text-[0.9375rem]">
                  {tip.text[lang]}
                </p>
                <p className="text-xs leading-relaxed text-muted-foreground sm:text-sm">
                  {tip.why[lang]}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-border/60 pt-2.5 text-[11px] text-muted-foreground">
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
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
