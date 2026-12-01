import { TopViewCar } from "@/components/theory/TopViewCar";
import { cn } from "@/lib/utils";

export type QuestionDiagramId =
  | "overtake-left"
  | "overtake-lines"
  | "following-gap"
  | "yellow-box"
  | "junction-priority"
  | "pedals-auto"
  | "pedals-manual"
  | "night-glare"
  | "emergency-shoulder"
  | "tyre-tread"
  | "gear-selector";

interface QuestionDiagramProps {
  id: QuestionDiagramId;
  lang: "en" | "ms";
  className?: string;
}

/**
 * Clean Malaysian left-hand-traffic top-view & mechanical diagrams for KPP01 questions and Learn labs (H04).
 * Never draws road signs (official signs always use SignImage + roadSigns SVG assets).
 * Shows the neutral driving situation without leaking the correct multiple-choice answer.
 */
export function QuestionDiagram({ id, lang, className }: QuestionDiagramProps) {
  const isMs = lang === "ms";

  if (id === "overtake-left") {
    return (
      <svg
        viewBox="0 0 260 100"
        role="img"
        aria-label={isMs ? "Pandangan atas jalan dua lorong" : "Top view of a two-lane Malaysian road"}
        className={cn("w-full overflow-hidden rounded-xl border border-border bg-muted/30", className)}
      >
        <rect y="12" width="260" height="76" className="fill-muted" />
        <line x1="0" y1="50" x2="260" y2="50" className="stroke-background" strokeWidth="2" strokeDasharray="12 10" />
        {/* Left lane (top) and Right lane (bottom) for LHT eastbound */}
        <text x="12" y="25" fontSize="8.5" fontWeight="700" className="fill-muted-foreground">
          {isMs ? "Lorong kiri" : "Left lane"}
        </text>
        <text x="12" y="81" fontSize="8.5" fontWeight="700" className="fill-muted-foreground">
          {isMs ? "Lorong kanan" : "Right lane"}
        </text>
        {/* Car ahead in right lane with right indicator */}
        <g transform="translate(154 68) scale(1.25)">
          <TopViewCar bodyFill="#9E9C97" indicatorSide="right" lampOn />
        </g>
        {/* Learner car behind */}
        <g transform="translate(78 32) scale(1.25)">
          <TopViewCar bodyFill="#F3B81D" />
        </g>
      </svg>
    );
  }

  if (id === "overtake-lines") {
    return (
      <svg
        viewBox="0 0 260 100"
        role="img"
        aria-label={isMs ? "Garisan tengah berkembar: bersambung dan putus-putus" : "Combination centre lines: solid and broken"}
        className={cn("w-full overflow-hidden rounded-xl border border-border bg-muted/30", className)}
      >
        <rect y="12" width="260" height="76" fill="#262522" rx="6" />
        <line x1="12" y1="46" x2="248" y2="46" stroke="#FFFFFF" strokeWidth="2.8" />
        <line x1="12" y1="54" x2="248" y2="54" stroke="#FFFFFF" strokeWidth="2.8" strokeDasharray="12 9" />
        <g transform="translate(96 29) scale(1.15)">
          <TopViewCar bodyFill="#F3B81D" />
        </g>
        <g transform="translate(178 71) rotate(180) scale(1.15)">
          <TopViewCar bodyFill="#9E9C97" />
        </g>
      </svg>
    );
  }

  if (id === "yellow-box") {
    return (
      <svg
        viewBox="0 0 260 100"
        role="img"
        aria-label={isMs ? "Persimpangan petak kuning" : "Yellow criss-cross box junction"}
        className={cn("w-full overflow-hidden rounded-xl border border-border bg-muted/30", className)}
      >
        <rect x="0" y="22" width="260" height="56" fill="#262522" />
        <rect x="92" y="4" width="76" height="92" fill="#262522" />
        <rect x="92" y="22" width="76" height="56" fill="none" stroke="#F3B81D" strokeWidth="2.5" />
        <path
          d="M92 22 L168 78 M116 22 L168 60 M92 40 L144 78 M168 22 L92 78 M144 22 L92 60 M168 40 L116 78"
          stroke="#F3B81D"
          strokeWidth="1.5"
          opacity="0.82"
        />
        <g transform="translate(52 63) scale(1.1)">
          <TopViewCar bodyFill="#F3B81D" />
        </g>
        <g transform="translate(204 63) scale(1.1)">
          <TopViewCar bodyFill="#9E9C97" />
        </g>
      </svg>
    );
  }

  if (id === "following-gap") {
    return (
      <svg
        viewBox="0 0 260 96"
        role="img"
        aria-label={isMs ? "Jarak mengekori antara dua kereta" : "Following gap between two vehicles"}
        className={cn("w-full overflow-hidden rounded-xl border border-border bg-muted/30", className)}
      >
        <rect y="18" width="260" height="60" className="fill-muted" />
        <line x1="0" y1="48" x2="260" y2="48" className="stroke-background" strokeWidth="2" strokeDasharray="12 10" />
        <g transform="translate(52 33) scale(1.18)">
          <TopViewCar bodyFill="#F3B81D" />
        </g>
        <g transform="translate(198 33) scale(1.18)">
          <TopViewCar bodyFill="#9E9C97" />
        </g>
        <path d="M84 33 H166" className="stroke-brand-ink" strokeWidth="2" strokeDasharray="4 3" />
        <text x="125" y="26" textAnchor="middle" fontSize="9.5" fontWeight="700" className="fill-foreground">
          {isMs ? "2s / 4s" : "2s / 4s gap"}
        </text>
      </svg>
    );
  }

  if (id === "junction-priority") {
    return (
      <svg
        viewBox="0 0 260 100"
        role="img"
        aria-label={isMs ? "Persimpangan jalan" : "Road junction right-of-way"}
        className={cn("w-full overflow-hidden rounded-xl border border-border bg-muted/30", className)}
      >
        <rect x="0" y="18" width="260" height="44" fill="#262522" />
        <rect x="104" y="62" width="52" height="38" fill="#262522" />
        <line x1="0" y1="40" x2="260" y2="40" stroke="#e8e7e2" strokeWidth="1.5" strokeDasharray="9 7" />
        <line x1="106" y1="62" x2="154" y2="62" stroke="#FFFFFF" strokeWidth="2.5" />
        <g transform="translate(128 82) rotate(-90) scale(1.05)">
          <TopViewCar bodyFill="#F3B81D" />
        </g>
        <g transform="translate(195 29) rotate(180) scale(1.05)">
          <TopViewCar bodyFill="#9E9C97" />
        </g>
      </svg>
    );
  }

  if (id === "pedals-auto" || id === "pedals-manual") {
    const isManual = id === "pedals-manual";
    return (
      <svg
        viewBox="0 0 260 96"
        role="img"
        aria-label={isManual ? (isMs ? "Pedal kereta manual" : "Manual car pedals") : isMs ? "Pedal kereta automatik" : "Automatic car pedals"}
        className={cn("w-full overflow-hidden rounded-xl border border-border bg-muted/30", className)}
      >
        <rect x="18" y="10" width="224" height="76" rx="10" className="fill-card stroke-border" strokeWidth="1.5" />
        {isManual && (
          <g>
            <rect x="52" y="24" width="32" height="40" rx="6" className="fill-muted stroke-foreground/40" strokeWidth="1.5" />
            <text x="68" y="77" textAnchor="middle" fontSize="9.5" fontWeight="700" className="fill-muted-foreground">
              {isMs ? "Cekam" : "Clutch"}
            </text>
          </g>
        )}
        <rect x={isManual ? 108 : 74} y="24" width="44" height="40" rx="6" className="fill-destructive/20 stroke-destructive" strokeWidth="1.75" />
        <text x={isManual ? 130 : 96} y="77" textAnchor="middle" fontSize="9.5" fontWeight="700" className="fill-foreground">
          {isMs ? "Brek" : "Brake"}
        </text>
        <rect x={isManual ? 176 : 148} y="20" width="30" height="44" rx="6" className="fill-brand/25 stroke-brand-ink" strokeWidth="1.75" />
        <text x={isManual ? 191 : 163} y="77" textAnchor="middle" fontSize="9.5" fontWeight="700" className="fill-foreground">
          {isMs ? "Pemecut" : "Gas"}
        </text>
      </svg>
    );
  }

  if (id === "night-glare") {
    return (
      <svg
        viewBox="0 0 260 96"
        role="img"
        aria-label={isMs ? "Pemanduan malam dan lampu hadapan" : "Night driving headlamps"}
        className={cn("w-full overflow-hidden rounded-xl border border-border bg-muted/30", className)}
      >
        <rect y="12" width="260" height="72" fill="#171614" rx="6" />
        <line x1="0" y1="48" x2="260" y2="48" stroke="#e8e7e2" strokeWidth="1.5" strokeDasharray="10 8" />
        <polygon points="74,26 148,18 148,42 74,34" fill="rgba(243,184,29,0.22)" />
        <g transform="translate(56 30) scale(1.15)">
          <TopViewCar bodyFill="#F3B81D" />
        </g>
        <polygon points="186,62 112,54 112,78 186,70" fill="rgba(255,255,255,0.18)" />
        <g transform="translate(204 66) rotate(180) scale(1.15)">
          <TopViewCar bodyFill="#9E9C97" />
        </g>
      </svg>
    );
  }

  if (id === "emergency-shoulder") {
    return (
      <svg
        viewBox="0 0 260 96"
        role="img"
        aria-label={isMs ? "Lorong kecemasan lebuh raya" : "Expressway emergency shoulder"}
        className={cn("w-full overflow-hidden rounded-xl border border-border bg-muted/30", className)}
      >
        <rect y="16" width="260" height="64" className="fill-muted" />
        <rect y="16" width="260" height="18" className="fill-muted-foreground/25" />
        <line x1="0" y1="34" x2="260" y2="34" className="stroke-background" strokeWidth="2" />
        <line x1="0" y1="57" x2="260" y2="57" className="stroke-background" strokeWidth="2" strokeDasharray="12 10" />
        <g transform="translate(152 25) scale(1.1)">
          <TopViewCar bodyFill="#9E9C97" indicatorSide="both" lampOn />
        </g>
        <text x="14" y="28" fontSize="8" fontWeight="700" className="fill-foreground">
          {isMs ? "Bahu jalan" : "Shoulder"}
        </text>
      </svg>
    );
  }

  if (id === "tyre-tread") {
    return (
      <svg
        viewBox="0 0 260 88"
        role="img"
        aria-label={isMs ? "Corak kehausan bunga tayar" : "Tyre tread wear profiles"}
        className={cn("w-full overflow-hidden rounded-xl border border-border bg-muted/30", className)}
      >
        {/* Normal */}
        <g transform="translate(12 12)">
          <rect width="70" height="44" rx="8" className="fill-card stroke-success" strokeWidth="2" />
          <path d="M10 34 H60" className="stroke-success" strokeWidth="5" strokeLinecap="round" />
          <text x="35" y="60" textAnchor="middle" fontSize="9" fontWeight="700" className="fill-foreground">
            {isMs ? "Sekata" : "Normal"}
          </text>
        </g>
        {/* Over-inflated (centre worn) */}
        <g transform="translate(95 12)">
          <rect width="70" height="44" rx="8" className="fill-card stroke-brand-ink" strokeWidth="2" />
          <path d="M10 30 Q35 42 60 30" fill="none" className="stroke-brand-ink" strokeWidth="5" strokeLinecap="round" />
          <text x="35" y="60" textAnchor="middle" fontSize="9" fontWeight="700" className="fill-foreground">
            {isMs ? "Haus tengah" : "Over (centre)"}
          </text>
        </g>
        {/* Under-inflated (edges worn) */}
        <g transform="translate(178 12)">
          <rect width="70" height="44" rx="8" className="fill-card stroke-destructive" strokeWidth="2" />
          <path d="M10 38 Q35 26 60 38" fill="none" className="stroke-destructive" strokeWidth="5" strokeLinecap="round" />
          <text x="35" y="60" textAnchor="middle" fontSize="9" fontWeight="700" className="fill-foreground">
            {isMs ? "Haus tepi" : "Under (edges)"}
          </text>
        </g>
      </svg>
    );
  }

  // gear-selector
  return (
    <svg
      viewBox="0 0 260 88"
      role="img"
      aria-label={isMs ? "Pemilih gear DA dan gear manual D" : "Class DA selector vs Class D manual H-gate"}
      className={cn("w-full overflow-hidden rounded-xl border border-border bg-muted/30", className)}
    >
      {/* DA P-R-N-D */}
      <g transform="translate(16 12)">
        <rect width="104" height="64" rx="10" className="fill-card stroke-border" strokeWidth="1.5" />
        <text x="52" y="16" textAnchor="middle" fontSize="9" fontWeight="800" className="fill-foreground">
          DA (Auto)
        </text>
        {["P", "R", "N", "D"].map((g, i) => (
          <g key={g} transform={`translate(${14 + i * 21}, 24)`}>
            <rect width="16" height="24" rx="4" className={g === "D" ? "fill-brand" : "fill-muted"} />
            <text x="8" y="16" textAnchor="middle" fontSize="10" fontWeight="800" className={g === "D" ? "fill-brand-foreground" : "fill-foreground"}>
              {g}
            </text>
          </g>
        ))}
      </g>
      {/* D Manual H-gate */}
      <g transform="translate(140 12)">
        <rect width="104" height="64" rx="10" className="fill-card stroke-border" strokeWidth="1.5" />
        <text x="52" y="16" textAnchor="middle" fontSize="9" fontWeight="800" className="fill-foreground">
          D (Manual)
        </text>
        <path d="M26 28 V52 M52 28 V52 M78 28 V52 M26 40 H78" className="stroke-foreground" strokeWidth="2.5" strokeLinecap="round" />
        {[
          [26, 26, "1"],
          [52, 26, "3"],
          [78, 26, "5"],
          [26, 58, "2"],
          [52, 58, "4"],
          [78, 58, "R"],
        ].map(([x, y, label]) => (
          <text key={String(label)} x={Number(x)} y={Number(y)} textAnchor="middle" fontSize="8" fontWeight="800" className="fill-muted-foreground">
            {label}
          </text>
        ))}
      </g>
    </svg>
  );
}
