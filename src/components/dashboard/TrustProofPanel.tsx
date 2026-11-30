import { Link } from "react-router-dom";
import { BookOpen, CheckCircle, Info, ShieldCheck } from "@/components/ui/icons";
import { ROAD_SIGN_COUNT } from "@/content/signCount";
import { RPK_TOPICS } from "@/content/rpk-rsm";
import { MOCK_TOTAL_QUESTIONS, ROUTES } from "@/lib/constants";
import { useLanguage } from "@/hooks/useLanguage";

/**
 * Bank size synced with the KPP01 Kelas D & DA textbook migration
 * (210 practice + 4 × 70 combined mocks = 490 seeded questions).
 */
const KPP_BANK_QUESTIONS = 490;
const LAST_UPDATED_EN = "Updated Nov 2026";
const LAST_UPDATED_MS = "Dikemas kini Nov 2026";

/**
 * Compact credibility & transparency block ("Why trust DriveMy") grounded in the
 * competitor study: live content counts, source links, last-updated date, explicit
 * non-JPJ affiliation notice, and a reserved slot for opt-in learner pass stories.
 */
export function TrustProofPanel() {
  const { language, t } = useLanguage();
  const ms = language === "ms";
  const signCount = ROAD_SIGN_COUNT;
  const rpkCount = RPK_TOPICS.length;

  const stats = [
    {
      value: `${KPP_BANK_QUESTIONS}`,
      label: ms ? "Soalan KPP01" : "KPP01 questions",
    },
    {
      value: `${signCount}`,
      label: ms ? "Papan tanda rasmi" : "Official road signs",
    },
    {
      value: `${MOCK_TOTAL_QUESTIONS}Q`,
      label: ms ? "Format ujian olok-olok" : "Mock test format",
    },
    {
      value: `${rpkCount}`,
      label: ms ? "Panduan RPK & RSM" : "RPK & RSM guides",
    },
  ];

  return (
    <section
      aria-labelledby="trust-proof-title"
      className="panel space-y-5 p-5 sm:p-6"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 id="trust-proof-title" className="font-heading text-lg font-extrabold tracking-tight text-foreground sm:text-xl">
              {ms ? "Mengapa percayai DriveMy" : "Why trust DriveMy"}
            </h2>
            <span className="pill pill-neutral text-xs font-semibold">
              {ms ? LAST_UPDATED_MS : LAST_UPDATED_EN}
            </span>
          </div>
          <p className="max-w-readable text-sm text-muted-foreground">
            {ms
              ? "Dibina berpandukan sukatan Kurikulum Pendidikan Pemandu (KPP01 Kelas D & DA) dengan rujukan papan tanda yang dikreditkan."
              : "Built from the Malaysian Driver Education Curriculum (KPP01 Class D & DA) with credited official road-sign references."}
          </p>
        </div>

        <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-muted/50 px-3 py-1.5 text-xs font-semibold text-foreground">
          <Info size={14} className="shrink-0 text-brand-ink dark:text-brand" aria-hidden="true" />
          {ms ? "Tidak berafiliasi dengan JPJ" : "Not affiliated with JPJ"}
        </span>
      </div>

      {/* Real live counts from shipped data */}
      <dl className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        {stats.map((stat) => (
          <div
            key={stat.label}
            className="rounded-xl border border-border/80 bg-background/70 px-3.5 py-3"
          >
            <dt className="text-xs text-muted-foreground">{stat.label}</dt>
            <dd className="type-figure mt-0.5 text-xl text-foreground sm:text-2xl">
              {stat.value}
            </dd>
          </div>
        ))}
      </dl>

      {/* Sources + explicit opt-in "I passed" stories slot */}
      <div className="grid gap-3 border-t border-border pt-4 md:grid-cols-2">
        <div className="space-y-1.5 text-sm">
          <p className="flex items-center gap-1.5 font-semibold text-foreground">
            <BookOpen size={15} className="shrink-0 text-muted-foreground" aria-hidden="true" />
            {ms ? "Sumber & kredit rujukan" : "Sources & attributions"}
          </p>
          <p className="text-xs leading-relaxed text-muted-foreground">
            {ms
              ? "Soalan disemak daripada buku teks KPP (Kelas D & DA). Setiap papan tanda menyertakan pengarang dan lesen di halaman "
              : "Questions follow the KPP Class D & DA curriculum handbook. Every road sign lists its author and licence on "}
            <Link
              to={ROUTES.SIGN_CREDITS}
              className="font-semibold text-foreground underline decoration-border underline-offset-4 hover:decoration-foreground"
            >
              {ms ? "Kredit papan tanda" : "Road sign credits"}
            </Link>
            .
          </p>
        </div>

        <div className="rounded-xl border border-dashed border-border bg-muted/25 px-3.5 py-3 text-xs">
          <p className="flex items-center gap-1.5 font-semibold text-foreground">
            <CheckCircle size={14} className="shrink-0 text-success" aria-hidden="true" />
            {ms ? "Cerita calon “Saya sudah lulus”" : "“I passed” learner notes"}
          </p>
          <p className="mt-1 leading-relaxed text-muted-foreground">
            {ms
              ? "Ruang sukarela untuk calon berkongsi keputusan lulus KPP01 mereka — tiada testimoni rekaan dipaparkan di sini."
              : "Reserved for opt-in pass notes from learners who clear KPP01 — no placeholder reviews are shown here."}
          </p>
        </div>
      </div>

      {/* Explicit non-affiliation legal note */}
      <p className="flex items-start gap-2 border-t border-border pt-3 text-xs leading-relaxed text-muted-foreground">
        <ShieldCheck size={15} className="mt-0.5 shrink-0 text-muted-foreground" aria-hidden="true" />
        <span>{t("dashboard.note")}</span>
      </p>
    </section>
  );
}
