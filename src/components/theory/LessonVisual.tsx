import { TopViewCar } from "./TopViewCar";

type Lang = "en" | "bm";

/**
 * Visual-first banner for every /theory lesson card (F18):
 * - Uses official Wikimedia Commons files from public/signs/ whenever a road sign is shown (never draws a road sign).
 * - Uses clean technical schematics for non-sign mechanics (pedals, KEJARA points, L/P plates, road paint, following gaps).
 */
export function LessonVisual({ id, lang }: { id: string; lang: Lang }) {
  const en = lang === "en";

  const wrap = (children: React.ReactNode, caption?: string) => (
    <div className="relative flex h-28 w-full items-center justify-center overflow-hidden border-b border-border/70 bg-muted/25 px-4 py-2.5 sm:h-32">
      {children}
      {caption && (
        <span className="pointer-events-none absolute right-2.5 bottom-1.5 rounded bg-background/85 px-1.5 py-0.5 text-[0.65rem] font-bold tracking-tight text-muted-foreground">
          {caption}
        </span>
      )}
    </div>
  );

  switch (id) {
    // ── Traffic Rules (10 items) ──────────────────────────────────────────────
    case "roundabout-right-of-way":
      return wrap(
        <div className="flex items-center gap-5">
          <img src="/signs/d26a8ccc75c5a905.svg" alt="" className="h-20 w-auto object-contain drop-shadow-xs" loading="lazy" />
          <div className="space-y-1 text-xs font-bold text-foreground">
            <p className="rounded-md bg-card px-2 py-0.5 border border-border/70">{en ? "Left lane -> Left / Straight" : "Lorong kiri -> Kiri / Terus"}</p>
            <p className="rounded-md bg-card px-2 py-0.5 border border-border/70">{en ? "Right lane -> Right / U-turn" : "Lorong kanan -> Kanan / Pusing U"}</p>
          </div>
        </div>,
      );

    case "speed-limits-apj":
      return wrap(
        <div className="flex items-center gap-6">
          <img src="/signs/9702f462c37241a4.svg" alt="" className="h-20 w-auto object-contain drop-shadow-xs" loading="lazy" />
          <img src="/signs/63b26ca2bbf8dc2b.png" alt="" className="h-20 w-auto object-contain drop-shadow-xs" loading="lazy" />
        </div>,
      );

    case "overtaking-12-steps":
      return wrap(
        <div className="flex items-center gap-4">
          <img src="/signs/2f019822b1b9e39f.svg" alt="" className="h-20 w-auto object-contain drop-shadow-xs" loading="lazy" />
          <svg viewBox="0 0 150 64" className="h-20 w-auto" aria-hidden="true">
            <rect y="6" width="150" height="52" rx="6" className="fill-muted" />
            <line x1="0" y1="32" x2="150" y2="32" className="stroke-background" strokeWidth="2" strokeDasharray="8 6" />
            <rect x="64" y="12" width="34" height="14" rx="3" className="fill-muted-foreground/60" />
            <g transform="translate(30 19) scale(0.9)">
              <TopViewCar indicatorSide="right" lampOn />
            </g>
            <path d="M44 19 C60 19 62 45 86 45 H126" fill="none" stroke="#F3B81D" strokeWidth="2.5" strokeDasharray="5 4" />
            <path d="M128 45 L120 40 V50 Z" fill="#F3B81D" />
          </svg>
        </div>,
      );

    case "road-markings-discipline":
      return wrap(
        <svg viewBox="0 0 240 76" className="h-22 w-full max-w-[260px]" aria-hidden="true">
          <rect x="4" y="8" width="112" height="60" rx="6" fill="#262522" />
          <line x1="12" y1="34" x2="108" y2="34" stroke="#FFFFFF" strokeWidth="3" />
          <line x1="12" y1="42" x2="108" y2="42" stroke="#FFFFFF" strokeWidth="3" strokeDasharray="10 7" />
          <text x="60" y="24" textAnchor="middle" fontSize="8.5" fontWeight="700" fill="#A9A8A3">{en ? "No pass" : "Dilarang"}</text>
          <text x="60" y="60" textAnchor="middle" fontSize="8.5" fontWeight="700" fill="#F3B81D">{en ? "Pass if clear" : "Boleh jika lapang"}</text>
          {/* Yellow box junction */}
          <rect x="130" y="8" width="104" height="60" rx="6" fill="#262522" />
          <rect x="148" y="18" width="68" height="40" fill="none" stroke="#F3B81D" strokeWidth="2.5" />
          <path d="M148 18 L216 58 M168 18 L216 46 M148 30 L196 58 M216 18 L148 58 M196 18 L148 46 M216 30 L168 58" stroke="#F3B81D" strokeWidth="1.6" opacity="0.85" />
        </svg>,
      );

    case "kejara-demerit-system":
      return wrap(
        <div className="w-full max-w-[250px] space-y-2">
          <div className="flex items-center justify-between text-xs font-extrabold">
            <span className="text-foreground">KEJARA</span>
            <span className="type-figure text-brand-ink">20 {en ? "pts = warning" : "mata = amaran"}</span>
          </div>
          <div className="relative h-4 overflow-hidden rounded-full bg-muted border border-border">
            <div className="h-full w-3/4 rounded-full bg-gradient-to-r from-brand/70 via-brand to-destructive" />
            <span className="absolute top-0 bottom-0 left-[75%] w-0.5 bg-foreground" />
          </div>
          <div className="flex justify-between text-[0.6875rem] font-bold tabular-nums text-muted-foreground">
            <span>0</span>
            <span>10</span>
            <span className="text-foreground">20</span>
            <span>40+</span>
          </div>
        </div>,
      );

    case "apj-offences-compounds":
      return wrap(
        <svg viewBox="0 0 220 76" className="h-22 w-auto" aria-hidden="true">
          {/* Steering wheel with 9 & 3 hands */}
          <circle cx="62" cy="38" r="24" fill="none" className="stroke-foreground" strokeWidth="5" />
          <circle cx="62" cy="38" r="6" className="fill-foreground" />
          <path d="M39 38 H85 M62 44 V60" className="stroke-foreground" strokeWidth="3.5" strokeLinecap="round" />
          <circle cx="38" cy="38" r="4.5" fill="#F3B81D" />
          <circle cx="86" cy="38" r="4.5" fill="#F3B81D" />
          {/* Phone crossed out */}
          <rect x="138" y="14" width="28" height="48" rx="5" className="fill-card stroke-foreground" strokeWidth="2.5" />
          <line x1="147" y1="56" x2="157" y2="56" className="stroke-muted-foreground" strokeWidth="2" strokeLinecap="round" />
          <circle cx="152" cy="38" r="26" fill="none" stroke="#C8102E" strokeWidth="4" />
          <line x1="134" y1="20" x2="170" y2="56" stroke="#C8102E" strokeWidth="4" strokeLinecap="round" />
        </svg>,
        en ? "Eyes on road, phone away" : "Fokus jalan, elak telefon",
      );

    case "lmm-licensing-classes":
      return wrap(
        <div className="flex items-center gap-4">
          <div className="flex flex-col items-center gap-1">
            <span className="plate-sign h-12 w-12 text-3xl">L</span>
            <span className="text-[0.6875rem] font-bold text-muted-foreground">{en ? "Learner" : "Belajar"}</span>
          </div>
          <span aria-hidden="true" className="text-lg font-black text-brand-ink">-&gt;</span>
          <div className="flex flex-col items-center gap-1">
            <span className="plate-sign h-12 w-12 text-3xl">P</span>
            <span className="text-[0.6875rem] font-bold text-muted-foreground">{en ? "Probationary" : "Percubaan"}</span>
          </div>
        </div>,
      );

    case "transmission-da-vs-d":
      return wrap(
        <div className="flex items-center gap-6">
          <div className="flex flex-col items-center gap-1.5">
            <div className="flex items-end gap-1.5">
              <span className="grid h-9 w-8 place-items-center rounded border-2 border-foreground bg-card text-[0.65rem] font-black text-foreground">B</span>
              <span className="grid h-11 w-6 place-items-center rounded border-2 border-brand-ink bg-brand/25 text-[0.65rem] font-black text-foreground">A</span>
            </div>
            <span className="text-[0.7rem] font-extrabold text-foreground">DA (Auto)</span>
          </div>
          <span aria-hidden="true" className="h-12 w-px bg-border" />
          <div className="flex flex-col items-center gap-1.5">
            <div className="flex items-end gap-1.5">
              <span className="grid h-9 w-6 place-items-center rounded border-2 border-muted-foreground bg-muted text-[0.65rem] font-black text-foreground">C</span>
              <span className="grid h-9 w-6 place-items-center rounded border-2 border-foreground bg-card text-[0.65rem] font-black text-foreground">B</span>
              <span className="grid h-11 w-6 place-items-center rounded border-2 border-brand-ink bg-brand/25 text-[0.65rem] font-black text-foreground">A</span>
            </div>
            <span className="text-[0.7rem] font-extrabold text-foreground">D (Manual)</span>
          </div>
        </div>,
      );

    case "traffic-lights-signals":
      return wrap(
        <div className="flex items-center gap-5">
          <div className="flex items-center gap-2 rounded-2xl bg-[#161513] px-3.5 py-2.5 border border-white/15 shadow-xs">
            <span className="h-6 w-6 rounded-full bg-[#DC2626] shadow-[0_0_8px_rgba(220,38,38,0.65)]" />
            <span className="h-6 w-6 rounded-full bg-[#F3B81D] shadow-[0_0_8px_rgba(243,184,29,0.65)]" />
            <span className="h-6 w-6 rounded-full bg-[#16A34A] shadow-[0_0_8px_rgba(22,163,74,0.65)]" />
          </div>
          <div className="space-y-0.5 text-xs font-bold text-foreground">
            <p className="text-destructive">{en ? "Red: Stop" : "Merah: Berhenti"}</p>
            <p className="text-brand-ink">{en ? "Amber: Stop if safe" : "Jingga: Sedia berhenti"}</p>
            <p className="text-success">{en ? "Green: Go if clear" : "Hijau: Jalan jika lapang"}</p>
          </div>
        </div>,
      );

    case "parking-stopping-prohibitions":
      return wrap(
        <div className="flex items-center gap-5">
          <img src="/signs/ecd3d648f3d4a187.svg" alt="" className="h-20 w-auto object-contain drop-shadow-xs" loading="lazy" />
          <img src="/signs/fbd415b24ab21b44.svg" alt="" className="h-20 w-auto object-contain drop-shadow-xs" loading="lazy" />
        </div>,
        en ? "No stopping vs No parking" : "Dilarang berhenti / letak",
      );

    // ── Safety Principles (8 items) ───────────────────────────────────────────
    case "stopping-distance-following-rules":
      return wrap(
        <svg viewBox="0 0 240 72" className="h-20 w-full max-w-[260px]" aria-hidden="true">
          <rect y="14" width="240" height="44" rx="8" fill="#262522" />
          <line x1="0" y1="36" x2="240" y2="36" stroke="#E8E7E2" strokeWidth="1.5" strokeDasharray="8 6" opacity="0.5" />
          <g transform="translate(38 36) scale(1.1)"><TopViewCar bodyFill="#F3B81D" /></g>
          <g transform="translate(198 36) scale(1.1)"><TopViewCar bodyFill="#A9A8A3" /></g>
          <line x1="60" y1="36" x2="176" y2="36" stroke="#F3B81D" strokeWidth="2" strokeDasharray="4 3" />
          <rect x="86" y="23" width="64" height="24" rx="5" fill="#11100E" stroke="#F3B81D" strokeWidth="1" />
          <text x="118" y="38.5" textAnchor="middle" fontSize="10" fontWeight="800" fill="#F3B81D">2s / 4s</text>
        </svg>,
      );

    case "cito-ptp-ipda-defensive":
      return wrap(
        <div className="grid w-full max-w-[280px] grid-cols-4 gap-1.5 text-center">
          {(
            [
              ["C", en ? "Mirror" : "Cermin"],
              ["I", en ? "Signal" : "Isyarat"],
              ["T", en ? "Look" : "Toleh"],
              ["O", en ? "Move" : "Olah"],
            ] as const
          ).map(([k, txt]) => (
            <div key={k} className="rounded-xl border border-border bg-card px-1 py-2">
              <span className="type-figure block text-base font-black text-brand-ink">{k}</span>
              <span className="mt-0.5 block text-[0.68rem] font-semibold text-muted-foreground">{txt}</span>
            </div>
          ))}
        </div>,
      );

    case "cornering-understeer-oversteer":
      return wrap(
        <div className="flex items-center gap-4">
          <img src="/signs/194637442da016e5.svg" alt="" className="h-20 w-auto object-contain drop-shadow-xs" loading="lazy" />
          <svg viewBox="0 0 130 68" className="h-20 w-auto" aria-hidden="true">
            <path d="M12 58 H54 C92 58 104 44 106 10" fill="none" stroke="#262522" strokeWidth="24" strokeLinecap="round" />
            <path d="M12 58 H54 C92 58 104 44 106 10" fill="none" stroke="#F3B81D" strokeWidth="2.5" strokeDasharray="6 4" />
            <g transform="translate(34 58) scale(0.85)"><TopViewCar /></g>
          </svg>
        </div>,
      );

    case "rpk-powder-tyre-diagnostics":
      return wrap(
        <div className="flex flex-wrap items-center justify-center gap-1.5">
          {["P", "O", "W", "D", "E", "R"].map((ch) => (
            <span key={ch} className="type-figure grid h-10 w-10 place-items-center rounded-xl border border-border bg-card text-sm font-black text-brand-ink shadow-xs">
              {ch}
            </span>
          ))}
        </div>,
        en ? "Pre-drive check" : "Pemeriksaan awal",
      );

    case "rsm-cockpit-drill-ignition":
      return wrap(
        <div className="flex items-center gap-2 text-xs font-bold">
          {(en ? ["Brake", "Seat", "Mirrors", "Belt"] : ["Brek", "Kerusi", "Cermin", "Tali"]).map((step, i) => (
            <div key={step} className="flex items-center gap-1.5">
              <div className="rounded-lg border border-border bg-card px-2 py-1.5 text-center">
                <span className="type-figure block text-[0.65rem] text-brand-ink">{i + 1}</span>
                <span className="block text-[0.7rem] text-foreground">{step}</span>
              </div>
              {i < 3 && <span aria-hidden="true" className="text-muted-foreground">-&gt;</span>}
            </div>
          ))}
        </div>,
      );

    case "occupant-crs-headrest-safety":
      return wrap(
        <svg viewBox="0 0 180 76" className="h-22 w-auto" aria-hidden="true">
          {/* Seat silhouette */}
          <rect x="40" y="10" width="22" height="14" rx="4" className="fill-muted-foreground/45 stroke-foreground" strokeWidth="1.5" />
          <path d="M44 26 L56 26 L62 60 L38 60 Z" className="fill-muted-foreground/35 stroke-foreground" strokeWidth="1.5" />
          {/* 3-point seatbelt strap across torso */}
          <line x1="40" y1="28" x2="62" y2="56" stroke="#F3B81D" strokeWidth="4.5" strokeLinecap="round" />
          <rect x="59" y="53" width="9" height="8" rx="1.5" fill="#C8102E" />
          {/* Eye-level headrest callout */}
          <line x1="68" y1="17" x2="112" y2="17" stroke="#F3B81D" strokeWidth="1.5" strokeDasharray="3 2" />
          <text x="116" y="20" fontSize="9.5" fontWeight="700" className="fill-foreground">{en ? "Head level" : "Aras kepala"}</text>
          <text x="116" y="48" fontSize="9.5" fontWeight="700" className="fill-muted-foreground">{en ? "Belt buckled" : "Tali dipakai"}</text>
        </svg>,
      );

    case "night-glare-weather-aquaplaning":
      return wrap(
        <div className="flex items-center gap-4">
          <img src="/signs/9702f462c37241a4.svg" alt="" className="h-20 w-auto object-contain drop-shadow-xs" loading="lazy" />
          <svg viewBox="0 0 120 64" className="h-20 w-auto" aria-hidden="true">
            <rect x="6" y="42" width="108" height="14" rx="4" className="fill-info/35" />
            <circle cx="60" cy="28" r="18" className="fill-foreground" />
            <circle cx="60" cy="28" r="8" className="fill-background" />
            <path d="M22 44 Q40 36 58 44 T98 44" fill="none" className="stroke-info" strokeWidth="2.5" />
          </svg>
        </div>,
        en ? "Ease off accelerator" : "Lepas pemecut perlahan",
      );

    case "emergency-post-crash-protocol":
      return wrap(
        <svg viewBox="0 0 240 72" className="h-20 w-full max-w-[260px]" aria-hidden="true">
          <rect y="14" width="240" height="46" rx="8" fill="#262522" />
          <line x1="0" y1="30" x2="240" y2="30" stroke="#FFFFFF" strokeWidth="2" />
          <g transform="translate(174 22) scale(0.95)"><TopViewCar bodyFill="#A9A8A3" indicatorSide="both" lampOn /></g>
          <path d="M46 28 L56 14 L66 28 Z" fill="none" stroke="#DC2626" strokeWidth="3" strokeLinejoin="round" />
          <line x1="68" y1="21" x2="156" y2="21" stroke="#F3B81D" strokeWidth="1.5" strokeDasharray="4 3" />
          <text x="112" y="18" textAnchor="middle" fontSize="9.5" fontWeight="800" fill="#F3B81D">50 m</text>
        </svg>,
      );

    default:
      return null;
  }
}

/**
 * Visual-first scenario header for SafetyPage emergency drills (F18) so every
 * emergency question opens with a clear picture before the text options.
 */
export function EmergencyVisual({ id, lang }: { id: string; lang: Lang }) {
  const en = lang === "en";
  return (
    <div className="mt-5 flex h-28 w-full items-center justify-center overflow-hidden rounded-xl border border-border bg-muted/30 px-4 py-3 sm:h-32">
      {id === "brakes" && (
        <svg viewBox="0 0 220 76" className="h-full w-auto" aria-hidden="true">
          <rect x="28" y="16" width="38" height="44" rx="7" className="fill-card stroke-destructive" strokeWidth="2.5" />
          <text x="47" y="42" textAnchor="middle" fontSize="11" fontWeight="800" className="fill-destructive">BRK</text>
          <path d="M84 30 H126 M116 22 L126 30 L116 38" fill="none" stroke="#F3B81D" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M84 48 H126 M116 40 L126 48 L116 56" fill="none" stroke="#F3B81D" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
          <rect x="142" y="18" width="52" height="40" rx="8" className="fill-card stroke-foreground" strokeWidth="2" />
          <text x="168" y="42" textAnchor="middle" fontSize="10" fontWeight="800" className="fill-foreground">{en ? "PUMP" : "PAM"}</text>
        </svg>
      )}
      {id === "accelerator" && (
        <svg viewBox="0 0 220 76" className="h-full w-auto" aria-hidden="true">
          <rect x="34" y="14" width="28" height="48" rx="6" className="fill-destructive/20 stroke-destructive" strokeWidth="2.5" />
          <text x="48" y="42" textAnchor="middle" fontSize="10" fontWeight="800" className="fill-destructive">GAS</text>
          <path d="M78 38 H120 M110 30 L120 38 L110 46" fill="none" stroke="#F3B81D" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
          <rect x="134" y="18" width="56" height="40" rx="8" className="fill-card stroke-foreground" strokeWidth="2" />
          <text x="162" y="42" textAnchor="middle" fontSize="10" fontWeight="800" className="fill-foreground">BRK -&gt; N</text>
        </svg>
      )}
      {id === "tyre" && (
        <svg viewBox="0 0 220 76" className="h-full w-auto" aria-hidden="true">
          <circle cx="58" cy="38" r="24" className="fill-foreground" />
          <circle cx="58" cy="38" r="10" className="fill-background" />
          <path d="M78 20 L92 12 M82 32 L98 30 M78 46 L94 52" stroke="#DC2626" strokeWidth="2.5" strokeLinecap="round" />
          <circle cx="158" cy="38" r="22" fill="none" className="stroke-foreground" strokeWidth="4.5" />
          <circle cx="136" cy="38" r="4.5" fill="#F3B81D" />
          <circle cx="180" cy="38" r="4.5" fill="#F3B81D" />
        </svg>
      )}
      {id === "headlights" && (
        <svg viewBox="0 0 240 76" className="h-full w-auto" aria-hidden="true">
          <rect y="8" width="240" height="60" rx="10" fill="#11100E" />
          <line x1="0" y1="20" x2="240" y2="20" stroke="#FFFFFF" strokeWidth="2" opacity="0.85" />
          <line x1="0" y1="56" x2="240" y2="56" stroke="#FFFFFF" strokeWidth="2" opacity="0.85" />
          <line x1="0" y1="38" x2="240" y2="38" stroke="#FFFFFF" strokeWidth="1.5" strokeDasharray="10 8" opacity="0.45" />
          <g transform="translate(88 38) scale(1.1)"><TopViewCar bodyFill="#A9A8A3" indicatorSide="both" lampOn /></g>
          <path d="M116 34 L178 24 M116 42 L178 52" stroke="#F3B81D" strokeWidth="1.5" strokeDasharray="4 4" opacity="0.7" />
        </svg>
      )}
      {id === "fire" && (
        <svg viewBox="0 0 220 76" className="h-full w-auto" aria-hidden="true">
          <g transform="translate(68 40) scale(1.25)"><TopViewCar bodyFill="#9E9C97" /></g>
          <path d="M84 30 C84 18 96 14 96 8 C102 15 106 20 104 30 C102 36 86 36 84 30 Z" fill="#EF4444" />
          <path d="M90 30 C90 23 96 20 96 16 C100 21 100 26 98 30 Z" fill="#F3B81D" />
          <path d="M126 38 H164 M154 30 L164 38 L154 46" fill="none" stroke="#F3B81D" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
          <text x="192" y="42" textAnchor="middle" fontSize="11" fontWeight="900" className="fill-foreground">{en ? "EXIT" : "KELUAR"}</text>
        </svg>
      )}
      {id === "breakdown" && (
        <svg viewBox="0 0 240 72" className="h-full w-auto" aria-hidden="true">
          <rect y="12" width="240" height="48" rx="8" fill="#262522" />
          <line x1="0" y1="30" x2="240" y2="30" stroke="#FFFFFF" strokeWidth="2" />
          <g transform="translate(172 22) scale(0.95)"><TopViewCar bodyFill="#A9A8A3" indicatorSide="both" lampOn /></g>
          <path d="M44 28 L54 14 L64 28 Z" fill="none" stroke="#DC2626" strokeWidth="3" strokeLinejoin="round" />
          <line x1="66" y1="21" x2="152" y2="21" stroke="#F3B81D" strokeWidth="1.5" strokeDasharray="4 3" />
          <text x="109" y="18" textAnchor="middle" fontSize="9.5" fontWeight="800" fill="#F3B81D">50 m</text>
        </svg>
      )}
      {id === "flood" && (
        <div className="flex items-center gap-5">
          <img src="/signs/9702f462c37241a4.svg" alt="" className="h-20 w-auto object-contain drop-shadow-xs" loading="lazy" />
          <svg viewBox="0 0 130 64" className="h-20 w-auto" aria-hidden="true">
            <rect x="4" y="34" width="122" height="24" rx="6" className="fill-info/35" />
            <path d="M12 42 Q26 35 40 42 T68 42 T96 42 T120 42" fill="none" className="stroke-info" strokeWidth="2.5" />
            <path d="M12 52 Q26 45 40 52 T68 52 T96 52 T120 52" fill="none" className="stroke-info" strokeWidth="2" opacity="0.7" />
          </svg>
        </div>
      )}
      {id === "drowsy" && (
        <div className="flex items-center gap-4">
          <span className="grid h-14 w-16 place-items-center rounded-xl border-2 border-white bg-[#0A7A45] font-sign text-lg font-black text-white shadow-xs">
            R&amp;R
          </span>
          <div className="space-y-0.5 text-xs font-bold text-foreground">
            <p>{en ? "Stop every 2 hours" : "Rehat setiap 2 jam"}</p>
            <p className="text-muted-foreground font-semibold">{en ? "Rest before driving on" : "Tidur seketika jika mengantuk"}</p>
          </div>
        </div>
      )}
    </div>
  );
}
