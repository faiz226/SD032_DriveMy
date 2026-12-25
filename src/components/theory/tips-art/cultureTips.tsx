import {
  AmbulanceTop,
  C,
  Callout,
  CarTop,
  CheckBadge,
  CrossMark,
  LPlate,
  MiniArrow,
  MotoTop,
  TipSvg,
  type TipArtEntry,
} from "./primitives";

export const CULTURE_TIP_ART: Record<string, TipArtEntry> = {
  "culture-keep-left": {
    artId: "culture-keep-left",
    alt: {
      en: "Vertical left-hand-traffic highway showing learner car cruising in the left lane and returning left after overtaking.",
      ms: "Lebuh raya trafik kiri menegak menunjukkan kereta kekal di lorong kiri selepas memotong.",
    },
    render: (lang) => (
      <TipSvg label={lang === "ms" ? "Kekal lorong kiri" : "Keep left on highway"}>
        <rect x="86" y="10" width="108" height="100" fill={C.asphalt} />
        <line x1="140" y1="10" x2="140" y2="110" stroke={C.ink} strokeWidth="1.5" strokeDasharray="7 6" opacity="0.65" />
        <CarTop x={113} y={84} rotate={-90} scale={1.1} />
        <path d="M167 74 C167 48 113 48 113 24" fill="none" stroke={C.amber} strokeWidth="2.2" strokeDasharray="5 3" />
        <Callout x={252} y={44} text={lang === "ms" ? "Kiri: jalan" : "Left: cruise"} w={86} />
        <Callout x={252} y={76} text={lang === "ms" ? "Kanan: potong" : "Right: pass"} w={86} tone="neutral" />
      </TipSvg>
    ),
  },
  "culture-lane-hog-not-licence": {
    artId: "culture-lane-hog-not-licence",
    alt: {
      en: "Car at the speed limit still moving back into the left lane after passing.",
      ms: "Kereta walaupun pada had laju tetap kembali ke lorong kiri selepas memotong.",
    },
    render: (lang) => (
      <TipSvg label={lang === "ms" ? "Kembali ke kiri selepas potong" : "Move left after passing"}>
        <rect x="86" y="10" width="108" height="100" fill={C.asphalt} />
        <line x1="140" y1="10" x2="140" y2="110" stroke={C.ink} strokeWidth="1.5" strokeDasharray="7 6" opacity="0.65" />
        <CarTop x={167} y={70} rotate={-90} scale={1.1} />
        <MiniArrow x1="158" y1="54" x2="118" y2="30" />
        <Callout x={252} y={60} text={lang === "ms" ? "Kembali kiri" : "Move left"} w={84} />
      </TipSvg>
    ),
  },
  "culture-no-tailgate-flash": {
    artId: "culture-no-tailgate-flash",
    alt: {
      en: "Prohibition against tailgating or flashing headlights behind a slower vehicle.",
      ms: "Larangan mengekori rapat atau memancar lampu di belakang kereta perlahan.",
    },
    render: (lang) => (
      <TipSvg label={lang === "ms" ? "Jangan ekor atau pancar" : "No tailgating or flashing"}>
        <rect x="18" y="34" width="284" height="52" rx="8" fill={C.asphalt} />
        <CarTop x={112} y={60} scale={1.25} lights />
        <CarTop x={198} y={60} scale={1.25} fill={C.carCtx} />
        <CrossMark x={156} y={60} r={11} />
        <Callout x={160} y={20} text={lang === "ms" ? "Tunggu ruang selamat" : "Wait for safe gap"} tone="red" />
      </TipSvg>
    ),
  },
  "culture-headlight-flash-ambiguous": {
    artId: "culture-headlight-flash-ambiguous",
    alt: {
      en: "Oncoming car flashing headlights with a question mark showing it has no official meaning.",
      ms: "Kereta dari arah hadapan memancar lampu dengan tanda soal kerana tiada maksud rasmi.",
    },
    render: (lang) => (
      <TipSvg label={lang === "ms" ? "Pancaran lampu tiada maksud rasmi" : "Flash has no official rule"}>
        <rect x="18" y="34" width="284" height="52" rx="8" fill={C.asphalt} />
        <CarTop x={92} y={60} scale={1.3} lights fill={C.carCtx} />
        <circle cx="176" cy="60" r="18" fill={C.stage} stroke={C.amber} strokeWidth="2.2" />
        <text x="176" y="67" textAnchor="middle" fontSize="22" fontWeight="900" fill={C.amber}>?</text>
        <Callout x={256} y={60} text={lang === "ms" ? "Bukan izin" : "Not a signal"} />
      </TipSvg>
    ),
  },
  "culture-look-for-bikes": {
    artId: "culture-look-for-bikes",
    alt: {
      en: "Car turning at a junction with a highlighted check toward an approaching motorcycle.",
      ms: "Kereta di simpang memberi tumpuan khusus memeriksa motosikal yang menghampiri.",
    },
    render: (lang) => (
      <TipSvg label={lang === "ms" ? "Periksa motosikal" : "Look for motorcycles"}>
        <rect x="18" y="20" width="284" height="80" rx="8" fill={C.asphalt} />
        <line x1="18" y1="60" x2="302" y2="60" stroke={C.ink} strokeWidth="1.4" strokeDasharray="7 6" opacity="0.55" />
        <CarTop x={94} y={40} scale={1.25} indicator="right" lampOn />
        <MotoTop x={212} y={80} fill={C.amber} />
        <circle cx="212" cy="80" r="18" fill="none" stroke={C.amber} strokeWidth="1.8" strokeDasharray="4 3" />
        <Callout x={244} y={32} text={lang === "ms" ? "Semak moto!" : "Check bikes!"} />
      </TipSvg>
    ),
  },
  "culture-bikes-filter": {
    artId: "culture-bikes-filter",
    alt: {
      en: "Motorcycle filtering between two slow lanes of traffic.",
      ms: "Motosikal mencelah di antara dua lorong trafik yang perlahan.",
    },
    render: (lang) => (
      <TipSvg label={lang === "ms" ? "Motosikal mencelah" : "Motorcycles filtering"}>
        <rect x="76" y="10" width="128" height="100" fill={C.asphalt} />
        <line x1="140" y1="10" x2="140" y2="110" stroke={C.ink} strokeWidth="1.4" strokeDasharray="7 6" opacity="0.65" />
        <CarTop x={108} y={64} rotate={-90} scale={1.15} />
        <CarTop x={172} y={56} rotate={-90} scale={1.15} fill={C.carCtx} />
        <MotoTop x={140} y={82} rotate={-90} fill={C.amber} />
        <MiniArrow x1="140" y1="64" x2="140" y2="26" />
        <Callout x={260} y={60} text={lang === "ms" ? "Semak cermin" : "Check mirror"} w={86} />
      </TipSvg>
    ),
  },
  "culture-bike-space": {
    artId: "culture-bike-space",
    alt: {
      en: "Car overtaking a motorcycle by giving it a full adjacent lane width.",
      ms: "Kereta memotong motosikal dengan memberi ruang selebar satu lorong penuh.",
    },
    render: (lang) => (
      <TipSvg label={lang === "ms" ? "Beri satu lorong penuh" : "Full lane width"}>
        <rect x="76" y="10" width="128" height="100" fill={C.asphalt} />
        <line x1="140" y1="10" x2="140" y2="110" stroke={C.ink} strokeWidth="1.4" strokeDasharray="7 6" opacity="0.65" />
        <MotoTop x={108} y={62} rotate={-90} fill={C.ink} />
        <CarTop x={172} y={62} rotate={-90} scale={1.15} />
        <line x1="120" y1="62" x2="158" y2="62" stroke={C.amber} strokeWidth="2.2" />
        <Callout x={260} y={60} text={lang === "ms" ? "1 lorong ruang" : "Full lane gap"} w={88} />
      </TipSvg>
    ),
  },
  "culture-roundabout-give-way": {
    artId: "culture-roundabout-give-way",
    alt: {
      en: "Clockwise roundabout showing waiting car yielding to circulating traffic coming from the right.",
      ms: "Bulatan ikut arah jam menunjukkan kereta menunggu memberi laluan kepada trafik dari kanan.",
    },
    render: (lang) => (
      <TipSvg label={lang === "ms" ? "Beri laluan trafik kanan" : "Yield to right"}>
        <circle cx="150" cy="56" r="40" fill="none" stroke={C.asphalt} strokeWidth="24" />
        <circle cx="150" cy="56" r="24" fill="#1F3A26" stroke={C.ink} strokeWidth="1.5" />
        <CarTop x={150} y={102} rotate={-90} scale={0.95} brake />
        <CarTop x={188} y={62} rotate={100} scale={0.9} fill={C.carCtx} />
        <MiniArrow x1="184" y1="86" x2="160" y2="96" />
        <Callout x={256} y={48} text={lang === "ms" ? "Beri laluan kanan" : "Give way right"} w={96} />
      </TipSvg>
    ),
  },
  "culture-roundabout-lane": {
    artId: "culture-roundabout-lane",
    alt: {
      en: "Car in the left approach lane signalling left for the first exit of a clockwise roundabout.",
      ms: "Kereta di lorong kiri memberi isyarat kiri untuk susur keluar pertama bulatan.",
    },
    render: (lang) => (
      <TipSvg label={lang === "ms" ? "Lorong kiri untuk susur pertama" : "Left lane, first exit"}>
        <circle cx="156" cy="58" r="38" fill="none" stroke={C.asphalt} strokeWidth="24" />
        <circle cx="156" cy="58" r="22" fill="#1F3A26" stroke={C.ink} strokeWidth="1.5" />
        <path d="M132 108 C132 82 124 62 96 58" fill="none" stroke={C.amber} strokeWidth="2.5" strokeDasharray="5 3" />
        <CarTop x={130} y={96} rotate={-90} scale={0.95} indicator="left" lampOn />
        <Callout x={54} y={32} text={lang === "ms" ? "Susur 1" : "Exit 1"} w={60} />
      </TipSvg>
    ),
  },
  "culture-toll-rfid-in-out": {
    artId: "culture-toll-rfid-in-out",
    alt: {
      en: "Closed toll highway showing matching RFID entry and RFID exit lanes.",
      ms: "Lebuh raya tol tertutup menunjukkan laluan masuk dan keluar RFID yang sepadan.",
    },
    render: (lang) => (
      <TipSvg label={lang === "ms" ? "Masuk & keluar mod sama" : "Same toll lane type"}>
        <rect x="34" y="34" width="68" height="52" rx="8" fill={C.asphalt} stroke={C.amber} strokeWidth="2" />
        <text x="68" y="65" textAnchor="middle" fontSize="14" fontWeight="900" fill={C.amber}>RFID</text>
        <MiniArrow x1="112" y1="60" x2="208" y2="60" />
        <rect x="218" y="34" width="68" height="52" rx="8" fill={C.asphalt} stroke={C.amber} strokeWidth="2" />
        <text x="252" y="65" textAnchor="middle" fontSize="14" fontWeight="900" fill={C.amber}>RFID</text>
        <Callout x={160} y={102} text={lang === "ms" ? "Masuk = Keluar" : "Entry = Exit"} />
      </TipSvg>
    ),
  },
  "culture-toll-pick-lane-early": {
    artId: "culture-toll-pick-lane-early",
    alt: {
      en: "Three toll lanes with car selecting its lane cleanly well before the plaza barrier.",
      ms: "Tiga lorong tol dengan kereta memilih lorong awal sebelum plaza tol.",
    },
    render: (lang) => (
      <TipSvg label={lang === "ms" ? "Pilih lorong tol awal" : "Pick toll lane early"}>
        <rect x="22" y="20" width="276" height="80" rx="8" fill={C.asphalt} />
        <rect x="234" y="22" width="14" height="22" fill={C.kerb} />
        <rect x="234" y="76" width="14" height="22" fill={C.kerb} />
        <CarTop x={74} y={76} scale={1.1} />
        <path d="M104 76 C142 76 156 60 228 60" fill="none" stroke={C.amber} strokeWidth="2.2" strokeDasharray="5 3" />
        <Callout x={160} y={24} text={lang === "ms" ? "Pilih awal" : "Choose early"} />
      </TipSvg>
    ),
  },
  "culture-toll-balance": {
    artId: "culture-toll-balance",
    alt: {
      en: "Car stopped calmly at a toll barrier to reload instead of reversing out of the lane.",
      ms: "Kereta berhenti tenang di plaza tol untuk tambah nilai tanpa mengundur.",
    },
    render: (lang) => (
      <TipSvg label={lang === "ms" ? "Jangan undur di tol" : "Do not reverse at toll"}>
        <rect x="22" y="34" width="276" height="52" rx="8" fill={C.asphalt} />
        <line x1="212" y1="34" x2="212" y2="86" stroke={C.red} strokeWidth="4" />
        <CarTop x={156} y={60} scale={1.3} brake />
        <CrossMark x={84} y={60} r={12} />
        <MiniArrow x1="126" y1="60" x2="98" y2="60" color={C.red} dashed />
        <Callout x={246} y={20} text={lang === "ms" ? "Berhenti & top up" : "Stop & reload"} />
      </TipSvg>
    ),
  },
  "culture-emergency-lane": {
    artId: "culture-emergency-lane",
    alt: {
      en: "Vertical left-hand-traffic highway keeping the left emergency lane clear for an ambulance.",
      ms: "Lebuh raya trafik kiri mengosongkan lorong kecemasan kiri untuk ambulans.",
    },
    render: (lang) => (
      <TipSvg label={lang === "ms" ? "Kosongkan lorong kecemasan" : "Keep emergency lane clear"}>
        <rect x="66" y="10" width="144" height="100" fill={C.asphalt} />
        <line x1="112" y1="10" x2="112" y2="110" stroke={C.amber} strokeWidth="2.5" />
        <line x1="162" y1="10" x2="162" y2="110" stroke={C.ink} strokeWidth="1.4" strokeDasharray="7 6" opacity="0.6" />
        <AmbulanceTop x={89} y={56} rotate={-90} />
        <CarTop x={137} y={76} rotate={-90} scale={1.0} fill={C.carCtx} />
        <CarTop x={187} y={40} rotate={-90} scale={1.0} fill={C.carCtx} />
        <Callout x={262} y={58} text={lang === "ms" ? "Kekal kosong" : "Keep clear"} w={86} tone="red" />
      </TipSvg>
    ),
  },
  "culture-let-aggressive-go": {
    artId: "culture-let-aggressive-go",
    alt: {
      en: "Calm learner car keeping steady speed in the left lane while letting an aggressive driver pass.",
      ms: "Kereta kekal tenang di lorong kiri dan membiarkan pemandu agresif berlalu.",
    },
    render: (lang) => (
      <TipSvg label={lang === "ms" ? "Biar pemandu agresif pergi" : "Let aggressive drivers go"}>
        <rect x="76" y="10" width="128" height="100" fill={C.asphalt} />
        <line x1="140" y1="10" x2="140" y2="110" stroke={C.ink} strokeWidth="1.4" strokeDasharray="7 6" opacity="0.6" />
        <CarTop x={108} y={66} rotate={-90} scale={1.15} />
        <CarTop x={172} y={36} rotate={-90} scale={1.1} fill={C.carCtx} />
        <MiniArrow x1="172" y1="68" x2="172" y2="96" color={C.muted} dashed />
        <CheckBadge x={108} y={28} r={10} />
        <Callout x={260} y={60} text={lang === "ms" ? "Kekal tenang" : "Stay calm"} w={84} />
      </TipSvg>
    ),
  },
  "culture-p-plates": {
    artId: "culture-p-plates",
    alt: {
      en: "Red P probationary plate shown front and back beside a compact learner driver reminder.",
      ms: "Plat P merah dipamerkan di depan dan belakang sepanjang tempoh percubaan.",
    },
    render: (lang) => (
      <TipSvg label={lang === "ms" ? "Pamer plat P & bawa lesen" : "Display P plates"}>
        <LPlate x={82} y={56} letter="P" />
        <LPlate x={238} y={56} letter="P" />
        <CarTop x={160} y={56} scale={1.45} />
        <Callout x={160} y={102} text={lang === "ms" ? "Depan & belakang" : "Front & back"} />
      </TipSvg>
    ),
  },
};
