import {
  AmbulanceTop,
  C,
  Callout,
  CarTop,
  CrossMark,
  MiniArrow,
  MotoTop,
  Pole,
  RainLines,
  SteeringWheel,
  TipSvg,
  TrafficLight,
  type TipArtEntry,
} from "./primitives";

export const ROAD_TIP_ART: Record<string, TipArtEntry> = {
  "road-three-second-gap": {
    artId: "road-three-second-gap",
    alt: {
      en: "Two cars maintaining at least a three-second following gap measured against a roadside pole.",
      ms: "Dua kereta mengekalkan jarak sekurang-kurangnya tiga saat berpandukan tiang tepi jalan.",
    },
    render: (lang) => (
      <TipSvg label={lang === "ms" ? "Jarak 3 saat" : "3-second gap"}>
        <rect x="18" y="34" width="284" height="54" rx="8" fill={C.asphalt} />
        <CarTop x={82} y={62} scale={1.3} />
        <CarTop x={238} y={62} scale={1.3} fill={C.carCtx} />
        <Pole x={198} y={24} />
        <line x1="112" y1="62" x2="206" y2="62" stroke={C.amber} strokeWidth="2.2" strokeDasharray="5 4" />
        <Callout x={160} y={102} text={lang === "ms" ? "3 saat (6 saat hujan)" : "3 s gap (6 s rain)"} />
      </TipSvg>
    ),
  },
  "road-look-far-ahead": {
    artId: "road-look-far-ahead",
    alt: {
      en: "Driver sightline scanning past the immediate car ahead to spot distant brake lights.",
      ms: "Pandangan pemandu menjangkau melepasi kereta depan untuk mengesan lampu brek jauh.",
    },
    render: (lang) => (
      <TipSvg label={lang === "ms" ? "Pandang beberapa kereta depan" : "Look several cars ahead"}>
        <rect x="18" y="34" width="284" height="52" rx="8" fill={C.asphalt} />
        <CarTop x={64} y={60} scale={1.1} />
        <CarTop x={156} y={60} scale={1.0} fill={C.carCtx} />
        <CarTop x={246} y={60} scale={1.0} fill={C.carCtx} brake />
        <path d="M84 54 Q158 18 228 54" fill="none" stroke={C.amber} strokeWidth="2" strokeDasharray="5 4" />
        <Callout x={156} y={102} text={lang === "ms" ? "Amaran awal lampu brek" : "Spot brake lights early"} />
      </TipSvg>
    ),
  },
  "road-head-check-blind-spot": {
    artId: "road-head-check-blind-spot",
    alt: {
      en: "Car preparing to change lane right while a motorcycle hides in the rear-right blind spot fan.",
      ms: "Kereta bersedia tukar lorong kanan dengan motosikal di zon titik buta.",
    },
    render: (lang) => (
      <TipSvg label={lang === "ms" ? "Toleh semak titik buta" : "Head check blind spot"}>
        <rect x="18" y="18" width="284" height="84" rx="8" fill={C.asphalt} />
        <line x1="18" y1="60" x2="302" y2="60" stroke={C.ink} strokeWidth="1.4" strokeDasharray="8 6" opacity="0.6" />
        <path d="M124 44 L172 90 L98 92 Z" fill={C.amber} opacity="0.25" />
        <CarTop x={144} y={40} scale={1.35} indicator="right" lampOn />
        <MotoTop x={136} y={80} fill={C.red} />
        <Callout x={242} y={84} text={lang === "ms" ? "Titik buta!" : "Blind spot!"} tone="red" />
      </TipSvg>
    ),
  },
  "road-signal-early": {
    artId: "road-signal-early",
    alt: {
      en: "Car switching on its turn indicator several seconds before crossing into the next lane.",
      ms: "Kereta memberi isyarat beberapa saat sebelum mula beralih lorong.",
    },
    render: (lang) => (
      <TipSvg label={lang === "ms" ? "Beri isyarat awal" : "Signal early"}>
        <rect x="18" y="18" width="284" height="84" rx="8" fill={C.asphalt} />
        <line x1="18" y1="60" x2="302" y2="60" stroke={C.ink} strokeWidth="1.4" strokeDasharray="8 6" opacity="0.6" />
        <CarTop x={82} y={40} scale={1.3} indicator="right" lampOn />
        <path d="M114 40 C172 40 198 78 258 78" fill="none" stroke={C.amber} strokeWidth="2.2" strokeDasharray="6 4" />
        <Callout x={218} y={32} text={lang === "ms" ? "Isyarat 3 s awal" : "Signal 3 s early"} />
      </TipSvg>
    ),
  },
  "road-amber-is-stop": {
    artId: "road-amber-is-stop",
    alt: {
      en: "Traffic light showing amber with car braking behind the stop line.",
      ms: "Lampu isyarat kuning dengan kereta berhenti di belakang garisan.",
    },
    render: (lang) => (
      <TipSvg label={lang === "ms" ? "Kuning bermaksud berhenti" : "Amber means stop"}>
        <rect x="18" y="34" width="212" height="52" rx="8" fill={C.asphalt} />
        <line x1="200" y1="34" x2="200" y2="86" stroke={C.ink} strokeWidth="4.5" />
        <CarTop x={148} y={60} scale={1.35} brake />
        <TrafficLight x={268} y={60} lit="amber" />
        <Callout x={102} y={20} text={lang === "ms" ? "Berhenti jika selamat" : "Stop if safely can"} />
      </TipSvg>
    ),
  },
  "road-not-past-line": {
    artId: "road-not-past-line",
    alt: {
      en: "Car stopped behind the white stop line leaving the motorcycle box and zebra crossing clear.",
      ms: "Kereta berhenti belakang garisan putih mengosongkan petak motosikal dan lintasan zebra.",
    },
    render: (lang) => (
      <TipSvg label={lang === "ms" ? "Kosongkan petak moto & zebra" : "Keep box & zebra clear"}>
        <rect x="18" y="18" width="284" height="84" rx="8" fill={C.asphalt} />
        <CarTop x={82} y={60} scale={1.2} brake />
        <line x1="126" y1="18" x2="126" y2="102" stroke={C.ink} strokeWidth="3.5" />
        <rect x="132" y="24" width="66" height="72" rx="4" fill="none" stroke={C.amber} strokeWidth="1.8" strokeDasharray="5 3" />
        <MotoTop x={166} y={48} /><MotoTop x={166} y={76} />
        {[24, 42, 60, 78, 96].map((zy) => (
          <rect key={zy} x="218" y={zy - 3} width="32" height="8" rx="1.5" fill={C.ink} />
        ))}
        <Callout x={274} y={24} text={lang === "ms" ? "Kosong" : "Clear"} w={54} />
      </TipSvg>
    ),
  },
  "road-no-chevron": {
    artId: "road-no-chevron",
    alt: {
      en: "Road gore striped chevron area marked with a red cross showing not to drive across it.",
      ms: "Kawasan garisan chevron berbelang ditanda pangkah merah agar tidak dilalui.",
    },
    render: (lang) => (
      <TipSvg label={lang === "ms" ? "Jangan rentas chevron" : "Never cross chevrons"}>
        <rect x="18" y="18" width="284" height="84" rx="8" fill={C.asphalt} />
        <path d="M126 60 L276 22 V98 Z" fill="none" stroke={C.ink} strokeWidth="2.2" />
        {[162, 190, 218, 246].map((cx) => (
          <line key={cx} x1={cx - 10} y1={60 - (cx - 126) * 0.22} x2={cx + 8} y2={60 + (cx - 126) * 0.22} stroke={C.ink} strokeWidth="3" />
        ))}
        <CarTop x={82} y={76} scale={1.15} />
        <CrossMark x={208} y={60} r={14} />
        <Callout x={98} y={28} text={lang === "ms" ? "Jangan potong chevron" : "Stay off chevrons"} tone="red" />
      </TipSvg>
    ),
  },
  "road-let-merge": {
    artId: "road-let-merge",
    alt: {
      en: "Learner car easing off to open a polite gap for a merging vehicle.",
      ms: "Kereta memperlahankan kelajuan memberi ruang untuk kenderaan lain mencantum.",
    },
    render: (lang) => (
      <TipSvg label={lang === "ms" ? "Beri ruang kenderaan masuk" : "Let others merge"}>
        <rect x="18" y="18" width="284" height="44" rx="6" fill={C.asphalt} />
        <path d="M24 94 C90 94 128 48 202 44" fill="none" stroke={C.asphalt} strokeWidth="26" strokeLinecap="round" />
        <CarTop x={72} y={40} scale={1.15} brake />
        <CarTop x={118} y={72} rotate={-26} scale={1.1} fill={C.carCtx} indicator="right" lampOn />
        <MiniArrow x1="146" y1="62" x2="210" y2="40" />
        <Callout x={242} y={88} text={lang === "ms" ? "Beri laluan" : "Ease off & yield"} />
      </TipSvg>
    ),
  },
  "road-headlights-rain": {
    artId: "road-headlights-rain",
    alt: {
      en: "Car driving in rain with low-beam headlights switched on for visibility.",
      ms: "Kereta memandu dalam hujan dengan lampu besar dihidupkan supaya mudah dilihat.",
    },
    render: (lang) => (
      <TipSvg label={lang === "ms" ? "Lampu besar waktu hujan" : "Headlights in rain"}>
        <rect x="18" y="34" width="284" height="52" rx="8" fill={C.asphalt} />
        <RainLines />
        <CarTop x={118} y={60} scale={1.45} lights />
        <Callout x={238} y={24} text={lang === "ms" ? "Hidupkan lampu" : "Headlights ON"} />
      </TipSvg>
    ),
  },
  "road-no-hazards-moving": {
    artId: "road-no-hazards-moving",
    alt: {
      en: "Warning against using hazard lights while driving in heavy rain.",
      ms: "Amaran supaya tidak memasang lampu kecemasan ketika bergerak dalam hujan.",
    },
    render: (lang) => (
      <TipSvg label={lang === "ms" ? "Jangan lampu kecemasan bergerak" : "No hazards while moving"}>
        <rect x="18" y="34" width="284" height="52" rx="8" fill={C.asphalt} />
        <RainLines />
        <CarTop x={122} y={60} scale={1.35} hazards />
        <CrossMark x={198} y={60} r={14} />
        <Callout x={256} y={24} text={lang === "ms" ? "Hanya berhenti" : "Stationary only"} tone="red" />
      </TipSvg>
    ),
  },
  "road-aquaplaning": {
    artId: "road-aquaplaning",
    alt: {
      en: "Car riding over standing water with steering held straight and easing off accelerator.",
      ms: "Kereta melalui air bertakung dengan stereng lurus dan pedal minyak dilepaskan.",
    },
    render: (lang) => (
      <TipSvg label={lang === "ms" ? "Akuaplan: pegang stereng lurus" : "Aquaplaning: hold straight"}>
        <ellipse cx="186" cy="68" rx="76" ry="24" fill={C.water} opacity="0.28" stroke={C.water} strokeWidth="1.5" />
        <CarTop x={176} y={66} scale={1.3} />
        <SteeringWheel x={62} y={60} r={24} />
        <MiniArrow x1="214" y1="66" x2="274" y2="66" dashed />
        <Callout x={208} y={22} text={lang === "ms" ? "Pegang lurus, lepas minyak" : "Straight, ease off gas"} />
      </TipSvg>
    ),
  },
  "road-flood-depth": {
    artId: "road-flood-depth",
    alt: {
      en: "Warning marker showing deep flowing floodwater (~30 cm) where drivers should turn back.",
      ms: "Amaran air banjir mengalir dalam (~30 cm) supaya pemandu berpatah balik.",
    },
    render: (lang) => (
      <TipSvg label={lang === "ms" ? "Elak air banjir" : "Avoid floodwater"}>
        <rect x="24" y="64" width="272" height="40" rx="6" fill={C.water} opacity="0.32" />
        <path d="M24 64 Q58 56 92 64 T160 64 T228 64 T296 64" fill="none" stroke={C.water} strokeWidth="2.5" />
        <CarTop x={102} y={56} scale={1.2} />
        <CrossMark x={198} y={62} r={14} />
        <Callout x={242} y={28} text={lang === "ms" ? "≥30 cm: patah balik" : "≥30 cm: turn back"} tone="red" />
      </TipSvg>
    ),
  },
  "road-after-water-brakes": {
    artId: "road-after-water-brakes",
    alt: {
      en: "Car tapping brakes gently at low speed after passing through standing water to dry the pads.",
      ms: "Kereta menekan brek perlahan selepas melalui air bertakung untuk mengeringkan pad.",
    },
    render: (lang) => (
      <TipSvg label={lang === "ms" ? "Uji brek selepas air" : "Test brakes after water"}>
        <rect x="18" y="34" width="284" height="52" rx="8" fill={C.asphalt} />
        <ellipse cx="76" cy="60" rx="34" ry="18" fill={C.water} opacity="0.28" />
        <CarTop x={178} y={60} scale={1.35} brake />
        <MiniArrow x1="114" y1="60" x2="148" y2="60" />
        <Callout x={244} y={22} text={lang === "ms" ? "Uji brek perlahan" : "Tap brakes gently"} />
      </TipSvg>
    ),
  },
  "road-slow-past-water": {
    artId: "road-slow-past-water",
    alt: {
      en: "Car crawling slowly past a puddle while allowing an oncoming car to pass first.",
      ms: "Kereta melalui lopak perlahan sambil memberi laluan kepada kenderaan dari arah hadapan.",
    },
    render: (lang) => (
      <TipSvg label={lang === "ms" ? "Perlahan melalui lopak" : "Slow past puddles"}>
        <rect x="18" y="20" width="284" height="80" rx="8" fill={C.asphalt} />
        <line x1="18" y1="60" x2="302" y2="60" stroke={C.ink} strokeWidth="1.4" strokeDasharray="7 6" opacity="0.55" />
        <ellipse cx="160" cy="40" rx="44" ry="12" fill={C.water} opacity="0.32" />
        <CarTop x={82} y={40} scale={1.1} />
        <CarTop x={236} y={80} rotate={180} scale={1.1} fill={C.carCtx} />
        <Callout x={242} y={22} text={lang === "ms" ? "Lalui perlahan" : "Go slowly"} />
      </TipSvg>
    ),
  },
  "road-emergency-vehicles": {
    artId: "road-emergency-vehicles",
    alt: {
      en: "Learner car pulling left to clear a path for an ambulance passing on the right.",
      ms: "Kereta beralih ke kiri memberi laluan kepada ambulans di lorong kanan.",
    },
    render: (lang) => (
      <TipSvg label={lang === "ms" ? "Beri laluan kepada ambulans" : "Give way to ambulance"}>
        <rect x="18" y="18" width="284" height="84" rx="8" fill={C.asphalt} />
        <line x1="18" y1="60" x2="302" y2="60" stroke={C.ink} strokeWidth="1.4" strokeDasharray="8 6" opacity="0.55" />
        <CarTop x={156} y={38} scale={1.2} />
        <AmbulanceTop x={218} y={80} />
        <MiniArrow x1="112" y1="60" x2="144" y2="38" />
        <Callout x={80} y={88} text={lang === "ms" ? "Jangan ekori" : "Do not tailgate"} tone="red" />
      </TipSvg>
    ),
  },
  "road-no-rubbernecking": {
    artId: "road-no-rubbernecking",
    alt: {
      en: "Driver eyes kept forward in own lane instead of slowing to stare at an incident across the divider.",
      ms: "Pandangan pemandu kekal di lorong sendiri tanpa memperlahankan kereta melihat kemalangan.",
    },
    render: (lang) => (
      <TipSvg label={lang === "ms" ? "Fokus lorong sendiri" : "Eyes on own lane"}>
        <rect x="18" y="18" width="284" height="84" rx="8" fill={C.asphalt} />
        <line x1="18" y1="60" x2="302" y2="60" stroke={C.ink} strokeWidth="3" />
        <CarTop x={92} y={38} scale={1.2} />
        <MiniArrow x1="126" y1="38" x2="254" y2="38" />
        <CarTop x={198} y={82} rotate={18} scale={1.0} fill={C.carCtx} />
        <CrossMark x={238} y={82} r={9} />
        <Callout x={98} y={86} text={lang === "ms" ? "Kekal fokus depan" : "Look ahead"} />
      </TipSvg>
    ),
  },
  "road-phone-holder": {
    artId: "road-phone-holder",
    alt: {
      en: "Smartphone mounted securely in a hands-free dashboard holder instead of held in a hand.",
      ms: "Telefon dipasang pada pemegang papan pemuka bebas tangan, bukan dipegang.",
    },
    render: (lang) => (
      <TipSvg label={lang === "ms" ? "Guna pemegang telefon" : "Use phone holder"}>
        <rect x="116" y="24" width="44" height="72" rx="8" fill={C.asphalt} stroke={C.amber} strokeWidth="2.5" />
        <rect x="122" y="34" width="32" height="48" rx="3" fill={C.glass} />
        <path d="M138 66 V48 L146 42" fill="none" stroke={C.amber} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
        <line x1="110" y1="60" x2="116" y2="60" stroke={C.muted} strokeWidth="4" />
        <line x1="160" y1="60" x2="166" y2="60" stroke={C.muted} strokeWidth="4" />
        <Callout x={242} y={48} text={lang === "ms" ? "Bebas tangan" : "Hands-free only"} />
        <Callout x={242} y={76} text={lang === "ms" ? "Kaedah 17A" : "Rule 17A"} tone="neutral" />
      </TipSvg>
    ),
  },
  "road-check-brake-lights": {
    artId: "road-check-brake-lights",
    alt: {
      en: "Rear view of a hatchback highlighting left, right, and centre third brake light.",
      ms: "Pandangan belakang kereta menonjolkan lampu brek kiri, kanan, dan ketiga di tengah.",
    },
    render: (lang) => (
      <TipSvg label={lang === "ms" ? "Semak tiga lampu brek" : "Check all 3 brake lights"}>
        <rect x="96" y="28" width="128" height="62" rx="18" fill={C.asphalt} stroke={C.ink} strokeWidth="2" />
        <rect x="116" y="34" width="88" height="22" rx="5" fill={C.glass} />
        <rect x="142" y="36" width="36" height="5" rx="2" fill={C.red} />
        <circle cx="160" cy="38.5" r="8" fill={C.red} opacity="0.35" />
        <rect x="108" y="64" width="22" height="10" rx="3" fill={C.red} />
        <rect x="190" y="64" width="22" height="10" rx="3" fill={C.red} />
        <Callout x={160} y={106} text={lang === "ms" ? "Semak 3 lampu brek" : "Check 3 brake lights"} />
      </TipSvg>
    ),
  },
};
