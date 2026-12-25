import {
  AxiaSide,
  C,
  Callout,
  CarTop,
  CheckBadge,
  CrossMark,
  MiniArrow,
  Pole,
  SteeringWheel,
  TipSvg,
  type TipArtEntry,
} from "./primitives";

export const CIRCUIT_TIP_ART: Record<string, TipArtEntry> = {
  "hill-hold-before-release": {
    artId: "hill-hold-before-release",
    alt: {
      en: "Side view of a car on a slope held by the handbrake while finding the clutch biting point.",
      ms: "Pandangan sisi kereta di cerun ditahan brek tangan sambil mencari titik geseran klac.",
    },
    render: (lang) => (
      <TipSvg label={lang === "ms" ? "Tahan brek tangan, cari titik klac" : "Hold handbrake, find biting point"}>
        <path d="M18 98 L168 38 L302 92" fill="none" stroke={C.asphalt} strokeWidth="22" strokeLinejoin="round" strokeLinecap="round" />
        <line x1="154" y1="30" x2="154" y2="54" stroke={C.amber} strokeWidth="4" strokeLinecap="round" />
        <AxiaSide x={112} y={50} rotate={-22} scale={0.62} brake />
        <Callout x={228} y={28} text={lang === "ms" ? "1. Titik klac" : "1. Biting point"} />
        <Callout x={228} y={56} text={lang === "ms" ? "2. Lepas brek" : "2. Release brake"} tone="neutral" />
      </TipSvg>
    ),
  },
  "hill-auto-gas-then-release": {
    artId: "hill-auto-gas-then-release",
    alt: {
      en: "Automatic car on a slope with handbrake on, gently applying accelerator before releasing.",
      ms: "Kereta automatik di cerun dengan brek tangan, tekan minyak perlahan sebelum melepaskan brek tangan.",
    },
    render: (lang) => (
      <TipSvg label={lang === "ms" ? "Automatik: minyak perlahan kemudian lepas brek" : "Auto: gentle gas then release"}>
        <path d="M18 98 L168 38 L302 92" fill="none" stroke={C.asphalt} strokeWidth="22" strokeLinejoin="round" strokeLinecap="round" />
        <AxiaSide x={112} y={50} rotate={-22} scale={0.62} />
        <rect x="200" y="18" width="24" height="36" rx="5" fill={C.asphalt} stroke={C.amber} strokeWidth="1.5" />
        <text x="212" y="41" textAnchor="middle" fontSize="16" fontWeight="900" fill={C.amber} fontFamily="system-ui, sans-serif">D</text>
        <MiniArrow x1="234" y1="48" x2="234" y2="22" />
        <Callout x={256} y={76} text={lang === "ms" ? "Minyak → lepas (P)" : "Gas → release (P)"} />
      </TipSvg>
    ),
  },
  "hill-stop-at-yellow": {
    artId: "hill-stop-at-yellow",
    alt: {
      en: "Front tyre aligned precisely on the yellow line on the hill ramp.",
      ms: "Tayar depan selari tepat di atas garisan kuning di cerun.",
    },
    render: (lang) => (
      <TipSvg label={lang === "ms" ? "Tayar depan pada garisan kuning" : "Front tyre on yellow line"}>
        <path d="M22 96 L210 38 L298 76" fill="none" stroke={C.asphalt} strokeWidth="22" strokeLinejoin="round" strokeLinecap="round" />
        <line x1="168" y1="24" x2="168" y2="70" stroke={C.amber} strokeWidth="5" strokeLinecap="round" />
        <AxiaSide x={136} y={52} rotate={-17} scale={0.66} />
        <circle cx="164" cy="54" r="11" fill="none" stroke={C.amber} strokeWidth="2" strokeDasharray="3 2" />
        <Callout x={238} y={24} text={lang === "ms" ? "Tayar tepat garisan" : "Tyre on yellow line"} />
      </TipSvg>
    ),
  },
  "hill-creep-slowly": {
    artId: "hill-creep-slowly",
    alt: {
      en: "Car climbing the hill slope steadily at walking pace.",
      ms: "Kereta mendaki cerun perlahan secepat orang berjalan.",
    },
    render: (lang) => (
      <TipSvg label={lang === "ms" ? "Daki perlahan" : "Climb slowly"}>
        <path d="M18 98 L212 34 L302 72" fill="none" stroke={C.asphalt} strokeWidth="20" strokeLinejoin="round" strokeLinecap="round" />
        <line x1="196" y1="24" x2="196" y2="54" stroke={C.amber} strokeWidth="4" />
        <AxiaSide x={92} y={64} rotate={-18} scale={0.58} />
        <MiniArrow x1="126" y1="53" x2="178" y2="36" dashed />
        <Callout x={242} y={22} text={lang === "ms" ? "Kelajuan berjalan" : "Walking pace"} />
      </TipSvg>
    ),
  },
  "side-clutch-crawl-drill": {
    artId: "side-clutch-crawl-drill",
    alt: {
      en: "Car practising slow forward and reverse crawling without accelerator.",
      ms: "Kereta berlatih merangkak ke depan dan belakang tanpa pedal minyak.",
    },
    render: (lang) => (
      <TipSvg label={lang === "ms" ? "Latih merangkak 1 & R" : "Crawl drill 1 & R"}>
        <rect x="28" y="42" width="264" height="44" rx="8" fill={C.asphalt} />
        <line x1="28" y1="64" x2="292" y2="64" stroke={C.ink} strokeWidth="1.2" strokeDasharray="7 6" opacity="0.5" />
        <CarTop x={160} y={64} scale={1.5} />
        <MiniArrow x1="124" y1="64" x2="72" y2="64" color={C.muted} dashed />
        <MiniArrow x1="196" y1="64" x2="248" y2="64" color={C.amber} dashed />
        <Callout x={88} y={24} text="R" w={36} tone="neutral" />
        <Callout x={232} y={24} text="1" w={36} />
      </TipSvg>
    ),
  },
  "side-first-pole-in-mirror": {
    artId: "side-first-pole-in-mirror",
    alt: {
      en: "Top-down side parking bay showing car one metre from poles with first pole aligned to left mirror.",
      ms: "Pandangan atas parkir sisi dengan kereta 1 m dari tiang dan tiang pertama selari cermin kiri.",
    },
    render: (lang) => (
      <TipSvg label={lang === "ms" ? "Tiang pertama di cermin kiri" : "First pole in left mirror"}>
        <rect x="24" y="14" width="272" height="92" rx="8" fill={C.asphalt} />
        <path d="M180 106 V62 H246 V106" fill="none" stroke={C.ink} strokeWidth="2.4" />
        <Pole x={180} y={62} />
        <Pole x={246} y={62} />
        <CarTop x={168} y={40} scale={1.3} />
        <line x1="180" y1="62" x2="174" y2="48" stroke={C.amber} strokeWidth="1.8" strokeDasharray="3 2" />
        <Callout x={88} y={28} text={lang === "ms" ? "~1 m dari tiang" : "~1 m from poles"} />
      </TipSvg>
    ),
  },
  "side-full-lock-slow": {
    artId: "side-full-lock-slow",
    alt: {
      en: "Steering wheel turned to full lock while car reverses slowly into side bay.",
      ms: "Stereng dipusing penuh semasa berhenti sebelum mengundur perlahan ke petak sisi.",
    },
    render: (lang) => (
      <TipSvg label={lang === "ms" ? "Stereng penuh, undur perlahan" : "Full lock, reverse slow"}>
        <rect x="130" y="14" width="166" height="92" rx="8" fill={C.asphalt} />
        <path d="M196 106 V58 H258 V106" fill="none" stroke={C.ink} strokeWidth="2.4" />
        <path d="M156 38 C196 38 220 56 227 80" fill="none" stroke={C.amber} strokeWidth="2.2" strokeDasharray="5 4" />
        <CarTop x={227} y={76} rotate={90} scale={1.15} />
        <SteeringWheel x={66} y={56} r={28} />
        <MiniArrow x1="40" y1="30" x2="92" y2="30" />
        <Callout x={66} y={102} text={lang === "ms" ? "Pusing penuh" : "Full lock"} />
      </TipSvg>
    ),
  },
  "side-check-tyre-not-body": {
    artId: "side-check-tyre-not-body",
    alt: {
      en: "Rear/front tyre compared directly against painted box line rather than overhanging body.",
      ms: "Tayar dibandingkan terus dengan garisan petak, bukan badan kereta yang terkeluar.",
    },
    render: (lang) => (
      <TipSvg label={lang === "ms" ? "Semak tayar bukan badan" : "Check tyre not body"}>
        <rect x="34" y="14" width="252" height="92" rx="8" fill={C.asphalt} />
        <line x1="210" y1="14" x2="210" y2="106" stroke={C.ink} strokeWidth="3.5" />
        <CarTop x={168} y={60} scale={1.85} />
        <circle cx="182" cy="70" r="10" fill="none" stroke={C.amber} strokeWidth="2" />
        <line x1="192" y1="70" x2="210" y2="70" stroke={C.amber} strokeWidth="1.8" strokeDasharray="3 2" />
        <Callout x={246} y={32} text={lang === "ms" ? "Tayar di dalam" : "Tyre inside"} />
      </TipSvg>
    ),
  },
  "side-mirrors-inside-box": {
    artId: "side-mirrors-inside-box",
    alt: {
      en: "Car fully inside parking box including side mirrors.",
      ms: "Seluruh kereta termasuk cermin sisi berada di dalam garisan petak.",
    },
    render: (lang) => (
      <TipSvg label={lang === "ms" ? "Cermin sisi di dalam petak" : "Mirrors inside box"}>
        <rect x="78" y="18" width="164" height="84" rx="6" fill={C.asphalt} stroke={C.ink} strokeWidth="3" />
        <CarTop x={160} y={60} scale={1.9} />
        <circle cx="171" cy="44" r="8" fill="none" stroke={C.amber} strokeWidth="1.8" />
        <circle cx="171" cy="76" r="8" fill="none" stroke={C.amber} strokeWidth="1.8" />
        <CheckBadge x={264} y={60} r={13} />
        <Callout x={160} y={108} text={lang === "ms" ? "Termasuk cermin sisi" : "Mirrors included"} />
      </TipSvg>
    ),
  },
  "side-never-touch-pole": {
    artId: "side-never-touch-pole",
    alt: {
      en: "Warning showing a car leaving clearance from parking poles, because touching one counts as a fault.",
      ms: "Amaran supaya kereta menjauhi tiang kerana menyentuhnya dikira kesalahan.",
    },
    render: (lang) => (
      <TipSvg label={lang === "ms" ? "Jangan sentuh tiang" : "Never touch a pole"}>
        <rect x="28" y="16" width="264" height="88" rx="8" fill={C.asphalt} />
        <CarTop x={128} y={62} scale={1.5} />
        <Pole x={198} y={62} hit />
        <CrossMark x={238} y={62} r={12} />
        <line x1="158" y1="62" x2="188" y2="62" stroke={C.red} strokeWidth="2" strokeDasharray="3 3" />
        <Callout x={160} y={24} text={lang === "ms" ? "Goyang = salah" : "Wobble = fault"} tone="red" />
      </TipSvg>
    ),
  },
  "side-redo-if-crooked": {
    artId: "side-redo-if-crooked",
    alt: {
      en: "Crooked car pulling forward briefly and straightening cleanly into the parking box.",
      ms: "Kereta senget bergerak ke depan sedikit dan meluruskan semula ke dalam petak.",
    },
    render: (lang) => (
      <TipSvg label={lang === "ms" ? "Luruskan semula jika senget" : "Straighten if crooked"}>
        <rect x="28" y="14" width="264" height="92" rx="8" fill={C.asphalt} />
        <rect x="150" y="34" width="110" height="52" rx="4" fill="none" stroke={C.ink} strokeWidth="2.5" />
        <CarTop x={182} y={56} rotate={-16} scale={1.2} fill={C.carCtx} />
        <MiniArrow x1="142" y1="48" x2="90" y2="48" color={C.muted} dashed />
        <MiniArrow x1="90" y1="62" x2="152" y2="62" color={C.amber} />
        <CarTop x={206} y={60} scale={1.2} />
        <Callout x={86} y={26} text={lang === "ms" ? "Betulkan tenang" : "Adjust calmly"} />
      </TipSvg>
    ),
  },
  "parallel-same-start": {
    artId: "parallel-same-start",
    alt: {
      en: "Car stopping parallel beside the kerbside bay at a consistent distance.",
      ms: "Kereta berhenti selari dengan petak pada jarak tetap setiap kali.",
    },
    render: (lang) => (
      <TipSvg label={lang === "ms" ? "Jarak mula yang konsisten" : "Consistent start gap"}>
        <rect x="24" y="14" width="272" height="92" rx="8" fill={C.asphalt} />
        <rect x="92" y="68" width="136" height="32" rx="4" fill="none" stroke={C.ink} strokeWidth="2.5" strokeDasharray="7 5" />
        <CarTop x={160} y={40} scale={1.4} />
        <line x1="160" y1="50" x2="160" y2="68" stroke={C.amber} strokeWidth="2.2" />
        <Callout x={244} y={58} text={lang === "ms" ? "Jarak sama" : "Same gap"} />
      </TipSvg>
    ),
  },
  "parallel-yard-not-street": {
    artId: "parallel-yard-not-street",
    alt: {
      en: "Comparison between marked yard poles and a real street parking spot between two cars.",
      ms: "Perbandingan antara tiang litar dengan petak jalan sebenar di antara dua kereta.",
    },
    render: (lang) => (
      <TipSvg label={lang === "ms" ? "Litar vs jalan sebenar" : "Yard vs real street"}>
        <rect x="16" y="20" width="130" height="80" rx="8" fill={C.asphalt} />
        <Pole x={42} y={78} /><Pole x={120} y={78} />
        <CarTop x={81} y={54} scale={1.1} />
        <Callout x={81} y={96} text={lang === "ms" ? "Litar" : "Yard"} w={56} tone="neutral" />
        <rect x="174" y="20" width="130" height="80" rx="8" fill={C.asphalt} />
        <CarTop x={200} y={72} scale={0.95} fill={C.carCtx} />
        <CarTop x={278} y={72} scale={0.95} fill={C.carCtx} />
        <CarTop x={239} y={50} scale={0.95} />
        <Callout x={239} y={96} text={lang === "ms" ? "Sebenar" : "Real street"} w={74} />
      </TipSvg>
    ),
  },
  "parallel-both-mirrors": {
    artId: "parallel-both-mirrors",
    alt: {
      en: "Car reversing with sightlines to both left kerbside mirror and right far-corner mirror.",
      ms: "Kereta mengundur sambil melihat kedua-dua cermin sisi ke bahu jalan dan bucu petak.",
    },
    render: (lang) => (
      <TipSvg label={lang === "ms" ? "Semak kedua-dua cermin" : "Check both mirrors"}>
        <rect x="24" y="14" width="272" height="92" rx="8" fill={C.asphalt} />
        <rect x="108" y="68" width="128" height="32" rx="4" fill="none" stroke={C.ink} strokeWidth="2" />
        <CarTop x={170} y={50} rotate={-14} scale={1.35} />
        <line x1="176" y1="38" x2="232" y2="24" stroke={C.amber} strokeWidth="1.8" strokeDasharray="4 3" />
        <line x1="176" y1="62" x2="112" y2="92" stroke={C.amber} strokeWidth="1.8" strokeDasharray="4 3" />
        <Callout x={242} y={24} text={lang === "ms" ? "Cermin kanan" : "Right mirror"} />
        <Callout x={78} y={92} text={lang === "ms" ? "Cermin kiri" : "Left mirror"} />
      </TipSvg>
    ),
  },
  "curve-rear-wheels-cut-in": {
    artId: "curve-rear-wheels-cut-in",
    alt: {
      en: "Top-down tight bend showing the rear wheels cutting a tighter inner arc than the front wheels.",
      ms: "Pandangan atas selekoh tajam menunjukkan tayar belakang memotong lengkungan lebih dalam.",
    },
    render: (lang) => (
      <TipSvg label={lang === "ms" ? "Tayar belakang memotong dalam" : "Rear wheels cut in"}>
        <path d="M20 96 H120 Q230 96 230 16" fill="none" stroke={C.asphalt} strokeWidth="52" strokeLinecap="round" />
        <path d="M20 88 H120 Q242 88 242 16" fill="none" stroke={C.ink} strokeWidth="2" strokeDasharray="5 4" />
        <path d="M20 100 H112 Q210 100 210 16" fill="none" stroke={C.amber} strokeWidth="2.5" strokeDasharray="5 3" />
        <CarTop x={162} y={76} rotate={-36} scale={1.15} />
        <Callout x={90} y={26} text={lang === "ms" ? "Tayar belakang dalam" : "Rear tracks tighter"} />
      </TipSvg>
    ),
  },
  "zcurve-turn-at-corner": {
    artId: "zcurve-turn-at-corner",
    alt: {
      en: "Z-curve right-angle corner showing steering begins when the driver's shoulder aligns with the corner.",
      ms: "Selekoh Z menunjukkan stereng mula dipusing apabila bahu pemandu selari bucu.",
    },
    render: (lang) => (
      <TipSvg label={lang === "ms" ? "Pusing bila bahu di bucu" : "Turn at shoulder"}>
        <path d="M26 92 H126 V28 H294" fill="none" stroke={C.asphalt} strokeWidth="36" strokeLinejoin="round" />
        <line x1="126" y1="46" x2="126" y2="112" stroke={C.amber} strokeWidth="2" strokeDasharray="4 3" />
        <CarTop x={126} y={76} rotate={-18} scale={1.15} />
        <circle cx="126" cy="70" r="5" fill={C.amber} />
        <Callout x={228} y={74} text={lang === "ms" ? "Bahu selari bucu" : "Shoulder at corner"} />
      </TipSvg>
    ),
  },
  "curve-steady-crawl": {
    artId: "curve-steady-crawl",
    alt: {
      en: "Car moving along an S-curve at a smooth, even low speed.",
      ms: "Kereta bergerak melalui selekoh S pada kelajuan perlahan yang sekata.",
    },
    render: (lang) => (
      <TipSvg label={lang === "ms" ? "Kelajuan merangkak sekata" : "Steady crawl"}>
        <path d="M22 86 C86 86 106 32 160 32 C214 32 234 86 298 86" fill="none" stroke={C.asphalt} strokeWidth="34" strokeLinecap="round" />
        <path d="M22 86 C86 86 106 32 160 32 C214 32 234 86 298 86" fill="none" stroke={C.amber} strokeWidth="2.2" strokeDasharray="7 5" />
        <CarTop x={160} y={32} scale={1.15} />
        <Callout x={160} y={98} text={lang === "ms" ? "Kelajuan sekata" : "Steady slow speed"} />
      </TipSvg>
    ),
  },
  "curve-look-ahead": {
    artId: "curve-look-ahead",
    alt: {
      en: "Car in a bend with sightline aimed far through the curve exit instead of the kerb beside the wheel.",
      ms: "Pandangan pemandu diarahkan ke hujung selekoh, bukan bahu jalan di sebelah tayar.",
    },
    render: (lang) => (
      <TipSvg label={lang === "ms" ? "Pandang hujung selekoh" : "Look through the bend"}>
        <path d="M24 94 H110 Q232 94 252 16" fill="none" stroke={C.asphalt} strokeWidth="38" strokeLinecap="round" />
        <CarTop x={98} y={88} rotate={-10} scale={1.15} />
        <MiniArrow x1="122" y1="82" x2="232" y2="28" />
        <Callout x={100} y={28} text={lang === "ms" ? "Pandang jauh" : "Look to exit"} />
      </TipSvg>
    ),
  },
  "curve-no-crossed-hands": {
    artId: "curve-no-crossed-hands",
    alt: {
      en: "Side-by-side steering wheel comparison showing push-pull hands at 9 and 3 versus crossed arms.",
      ms: "Perbandingan teknik tolak-tarik tangan 9 dan 3 berbanding tangan bersilang.",
    },
    render: (lang) => (
      <TipSvg label={lang === "ms" ? "Tolak-tarik, jangan silang" : "Push-pull, no cross"}>
        <SteeringWheel x={86} y={56} r={28} hands />
        <CheckBadge x={122} y={28} r={9} />
        <Callout x={86} y={102} text={lang === "ms" ? "Tolak-tarik" : "Push-pull"} w={74} />
        <SteeringWheel x={234} y={56} r={28} crossed />
        <CrossMark x={270} y={28} r={9} />
        <Callout x={234} y={102} text={lang === "ms" ? "Silang" : "Crossed"} w={74} tone="red" />
      </TipSvg>
    ),
  },
  "ramp-straight-before": {
    artId: "ramp-straight-before",
    alt: {
      en: "Car lining up straight well before entering the narrow ramp.",
      ms: "Kereta diluruskan jauh sebelum memasuki titi yang sempit.",
    },
    render: (lang) => (
      <TipSvg label={lang === "ms" ? "Luruskan sebelum titi" : "Line up straight"}>
        <rect x="20" y="34" width="280" height="52" rx="8" fill={C.asphalt} />
        <rect x="176" y="42" width="112" height="36" rx="4" fill={C.kerb} stroke={C.amber} strokeWidth="2.2" />
        <line x1="28" y1="60" x2="176" y2="60" stroke={C.amber} strokeWidth="2" strokeDasharray="6 4" />
        <CarTop x={92} y={60} scale={1.35} />
        <Callout x={232} y={20} text={lang === "ms" ? "Lurus awal" : "Straight early"} />
      </TipSvg>
    ),
  },
  "ramp-look-far": {
    artId: "ramp-look-far",
    alt: {
      en: "Side view of a car crossing a narrow raised ramp while looking toward the far end.",
      ms: "Pandangan sisi kereta menyeberangi titi sambil memandang ke hujung.",
    },
    render: (lang) => (
      <TipSvg label={lang === "ms" ? "Pandang hujung titi" : "Look at far end"}>
        <path d="M18 96 L82 54 H238 L302 96" fill="none" stroke={C.asphalt} strokeWidth="18" strokeLinejoin="round" />
        <AxiaSide x={136} y={42} scale={0.56} />
        <MiniArrow x1="168" y1="38" x2="254" y2="38" dashed />
        <Pole x={262} y={38} />
        <Callout x={160} y={102} text={lang === "ms" ? "Stereng tenang" : "Keep wheel steady"} />
      </TipSvg>
    ),
  },
  "merge-head-check": {
    artId: "merge-head-check",
    alt: {
      en: "Merging car with indicator on and blind-spot head-check fan toward the right lane.",
      ms: "Kereta mencantum lorong dengan isyarat kanan dan semakan titik buta.",
    },
    render: (lang) => (
      <TipSvg label={lang === "ms" ? "Cermin, isyarat, toleh bahu" : "Mirror, signal, head check"}>
        <rect x="20" y="18" width="280" height="44" rx="6" fill={C.asphalt} />
        <line x1="20" y1="40" x2="300" y2="40" stroke={C.ink} strokeWidth="1.2" strokeDasharray="7 6" opacity="0.6" />
        <path d="M36 96 C96 96 140 54 218 48" fill="none" stroke={C.asphalt} strokeWidth="26" strokeLinecap="round" />
        <path d="M110 72 L152 30 L176 54 Z" fill={C.amber} opacity="0.28" />
        <CarTop x={106} y={76} rotate={-26} scale={1.15} indicator="right" lampOn />
        <Callout x={238} y={88} text={lang === "ms" ? "Toleh bahu" : "Head check"} />
      </TipSvg>
    ),
  },
  "merge-keep-rolling": {
    artId: "merge-keep-rolling",
    alt: {
      en: "Car accelerating smoothly onto the main road instead of stopping at the merge end.",
      ms: "Kereta meningkatkan kelajuan ketika mencantum tanpa berhenti di hujung lorong.",
    },
    render: (lang) => (
      <TipSvg label={lang === "ms" ? "Terus laju semasa mencantum" : "Build speed to merge"}>
        <rect x="20" y="20" width="280" height="40" rx="6" fill={C.asphalt} />
        <path d="M24 94 C98 94 134 42 204 42" fill="none" stroke={C.asphalt} strokeWidth="26" strokeLinecap="round" />
        <path d="M76 80 C120 74 148 42 260 42" fill="none" stroke={C.amber} strokeWidth="2.5" strokeDasharray="6 4" />
        <CarTop x={104} y={72} rotate={-28} scale={1.1} />
        <MiniArrow x1="210" y1="42" x2="274" y2="42" />
        <Callout x={228} y={92} text={lang === "ms" ? "Jangan berhenti" : "Keep rolling"} />
      </TipSvg>
    ),
  },
  "threepoint-three-stops": {
    artId: "threepoint-three-stops",
    alt: {
      en: "Overhead 3-point turn diagram showing three numbered full stops inside road edges.",
      ms: "Rajah pusingan tiga penjuru menunjukkan tiga hentian penuh dalam lebar jalan.",
    },
    render: (lang) => (
      <TipSvg label={lang === "ms" ? "Tiga hentian penuh" : "Three full stops"}>
        <rect x="20" y="18" width="280" height="84" rx="8" fill={C.asphalt} />
        <path d="M58 82 Q132 76 164 36" fill="none" stroke={C.amber} strokeWidth="2.2" strokeDasharray="5 3" />
        <path d="M164 36 Q132 54 114 84" fill="none" stroke={C.muted} strokeWidth="2" strokeDasharray="4 4" />
        <path d="M114 84 Q176 74 264 36" fill="none" stroke={C.amber} strokeWidth="2.2" />
        <CarTop x={164} y={36} rotate={-42} scale={0.9} />
        <circle cx="58" cy="82" r="8" fill={C.amber} /><text x="58" y="85.5" textAnchor="middle" fontSize="9" fontWeight="900" fill={C.stage}>1</text>
        <circle cx="164" cy="36" r="8" fill={C.ink} /><text x="164" y="39.5" textAnchor="middle" fontSize="9" fontWeight="900" fill={C.stage}>2</text>
        <circle cx="114" cy="84" r="8" fill={C.amber} /><text x="114" y="87.5" textAnchor="middle" fontSize="9" fontWeight="900" fill={C.stage}>3</text>
        <Callout x={246} y={88} text={lang === "ms" ? "3 hentian" : "3 full stops"} />
      </TipSvg>
    ),
  },
  "threepoint-start-right": {
    artId: "threepoint-start-right",
    alt: {
      en: "3-point turn start position shifted slightly right of the marker to leave reverse clearance.",
      ms: "Posisi mula pusingan tiga penjuru sedikit ke kanan penanda untuk ruang mengundur.",
    },
    render: (lang) => (
      <TipSvg label={lang === "ms" ? "Mula sedikit ke kanan" : "Start slightly right"}>
        <rect x="24" y="16" width="272" height="88" rx="8" fill={C.asphalt} />
        <line x1="160" y1="16" x2="160" y2="104" stroke={C.ink} strokeWidth="1.4" strokeDasharray="5 5" opacity="0.5" />
        <Pole x={110} y={84} />
        <CarTop x={168} y={66} scale={1.3} />
        <MiniArrow x1="120" y1="66" x2="148" y2="66" />
        <Callout x={238} y={32} text={lang === "ms" ? "Ruang depan" : "Front room"} />
      </TipSvg>
    ),
  },
};
