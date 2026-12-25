import {
  AxiaSide,
  BusTop,
  C,
  Callout,
  CarTop,
  CheckBadge,
  CrossMark,
  MiniArrow,
  Pedestrian,
  Pole,
  SteeringWheel,
  TipSvg,
  type TipArtEntry,
} from "./primitives";

export const TEST_DAY_TIP_ART: Record<string, TipArtEntry> = {
  "day-practise-test-car": {
    artId: "day-practise-test-car",
    alt: {
      en: "Two matching compact hatchback silhouettes representing practising in the same model as the test car.",
      ms: "Dua kereta sepadan melambangkan latihan menggunakan model sama seperti kereta ujian.",
    },
    render: (lang) => (
      <TipSvg label={lang === "ms" ? "Model kereta sama" : "Same car model"}>
        <AxiaSide x={88} y={60} scale={0.68} fill={C.amber} />
        <AxiaSide x={232} y={60} scale={0.68} fill={C.amber} />
        <text x="160" y="65" textAnchor="middle" fontSize="20" fontWeight="900" fill={C.ink}>=</text>
        <Callout x={88} y={100} text={lang === "ms" ? "Latihan" : "Practice"} w={74} tone="neutral" />
        <Callout x={232} y={100} text={lang === "ms" ? "Ujian" : "Test car"} w={74} />
      </TipSvg>
    ),
  },
  "day-eat-and-arrive-early": {
    artId: "day-eat-and-arrive-early",
    alt: {
      en: "Simple clock showing arriving early before the driving test begins.",
      ms: "Jam menunjukkan ketibaan awal sebelum ujian memandu bermula.",
    },
    render: (lang) => (
      <TipSvg label={lang === "ms" ? "Datang awal & tenang" : "Arrive early"}>
        <circle cx="104" cy="60" r="32" fill={C.asphalt} stroke={C.amber} strokeWidth="2.5" />
        <line x1="104" y1="60" x2="104" y2="38" stroke={C.ink} strokeWidth="3" strokeLinecap="round" />
        <line x1="104" y1="60" x2="122" y2="60" stroke={C.amber} strokeWidth="3" strokeLinecap="round" />
        <circle cx="104" cy="60" r="3.5" fill={C.amber} />
        <Callout x={220} y={48} text={lang === "ms" ? "Makan dahulu" : "Eat beforehand"} tone="neutral" />
        <Callout x={220} y={76} text={lang === "ms" ? "Tiba awal" : "Arrive early"} />
      </TipSvg>
    ),
  },
  "day-answer-when-called": {
    artId: "day-answer-when-called",
    alt: {
      en: "Numbered candidate ticket ready to respond immediately when called.",
      ms: "Nombor giliran calon sedia menyahut segera apabila dipanggil.",
    },
    render: (lang) => (
      <TipSvg label={lang === "ms" ? "Sahut apabila dipanggil" : "Respond when called"}>
        <rect x="78" y="28" width="84" height="64" rx="10" fill={C.asphalt} stroke={C.amber} strokeWidth="2.2" />
        <text x="120" y="70" textAnchor="middle" fontSize="28" fontWeight="900" fill={C.amber} fontFamily="monospace">#14</text>
        <CheckBadge x={170} y={32} r={10} />
        <Callout x={236} y={60} text={lang === "ms" ? "Sedia menyahut" : "Stay nearby"} />
      </TipSvg>
    ),
  },
  "day-dress-neat-hair-back": {
    artId: "day-dress-neat-hair-back",
    alt: {
      en: "Both hands staying firmly on the steering wheel without lifting a hand away.",
      ms: "Kedua-dua tangan kekal pada stereng tanpa dialihkan ketika memandu.",
    },
    render: (lang) => (
      <TipSvg label={lang === "ms" ? "Kedua tangan pada stereng" : "Hands stay on wheel"}>
        <SteeringWheel x={106} y={56} r={30} hands />
        <CheckBadge x={144} y={28} r={10} />
        <Callout x={232} y={44} text={lang === "ms" ? "Kasut bertutup" : "Proper shoes"} tone="neutral" />
        <Callout x={232} y={74} text={lang === "ms" ? "Ikat rambut" : "Tie hair back"} />
      </TipSvg>
    ),
  },
  "day-cockpit-drill": {
    artId: "day-cockpit-drill",
    alt: {
      en: "Five-step numbered cockpit drill sequence: seatbelt, seat, mirrors, handbrake, gear.",
      ms: "Urutan lima langkah kokpit: tali pinggang, kerusi, cermin, brek tangan, gear.",
    },
    render: (lang) => (
      <TipSvg label={lang === "ms" ? "Urutan kokpit tetap" : "Fixed cockpit drill"}>
        <line x1="48" y1="54" x2="272" y2="54" stroke={C.amber} strokeWidth="2.5" />
        {(lang === "ms"
          ? ["Tali", "Kerusi", "Cermin", "Brek", "Gear"]
          : ["Belt", "Seat", "Mirror", "Brake", "Gear"]
        ).map((lbl, idx) => {
          const cx = 48 + idx * 56;
          return (
            <g key={lbl}>
              <circle cx={cx} cy={54} r={15} fill={C.asphalt} stroke={C.amber} strokeWidth="2" />
              <text x={cx} y={58} textAnchor="middle" fontSize="11" fontWeight="900" fill={C.ink}>{idx + 1}</text>
              <text x={cx} y={88} textAnchor="middle" fontSize="9.5" fontWeight="700" fill={C.ink}>{lbl}</text>
            </g>
          );
        })}
      </TipSvg>
    ),
  },
  "day-stall-stay-calm": {
    artId: "day-stall-stay-calm",
    alt: {
      en: "Calm stall recovery steps: handbrake on, shift to neutral, restart engine.",
      ms: "Langkah tenang jika enjin mati: brek tangan, gear neutral, hidupkan semula.",
    },
    render: (lang) => (
      <TipSvg label={lang === "ms" ? "Jika enjin mati: bertenang" : "Stall recovery"}>
        <line x1="68" y1="56" x2="252" y2="56" stroke={C.amber} strokeWidth="2.5" />
        {(lang === "ms"
          ? ["(P)", "N", "Start"]
          : ["(P)", "N", "Start"]
        ).map((lbl, idx) => {
          const cx = 68 + idx * 92;
          return (
            <g key={lbl}>
              <rect x={cx - 28} y={36} width="56" height="40" rx="10" fill={C.asphalt} stroke={C.amber} strokeWidth="2" />
              <text x={cx} y={61} textAnchor="middle" fontSize="14" fontWeight="900" fill={C.ink} fontFamily="monospace">{lbl}</text>
            </g>
          );
        })}
        <Callout x={160} y={100} text={lang === "ms" ? "Bertenang & sambung" : "Calm, restart, go"} />
      </TipSvg>
    ),
  },
  "day-junction-both-ways": {
    artId: "day-junction-both-ways",
    alt: {
      en: "Car waiting at a T-junction checking both left and right directions before pulling out.",
      ms: "Kereta menunggu di simpang T dan menyemak kiri serta kanan sebelum keluar.",
    },
    render: (lang) => (
      <TipSvg label={lang === "ms" ? "Semak kedua-dua arah" : "Check both ways"}>
        <rect x="16" y="20" width="288" height="36" fill={C.asphalt} />
        <rect x="132" y="56" width="56" height="50" fill={C.asphalt} />
        <line x1="132" y1="58" x2="188" y2="58" stroke={C.ink} strokeWidth="3.5" />
        <CarTop x={160} y={84} rotate={-90} scale={1.15} />
        <MiniArrow x1="148" y1="38" x2="54" y2="38" />
        <MiniArrow x1="172" y1="38" x2="266" y2="38" />
        <Callout x={248} y={86} text={lang === "ms" ? "Kosong kiri & kanan" : "Clear both ways"} />
      </TipSvg>
    ),
  },
  "day-stop-behind-line": {
    artId: "day-stop-behind-line",
    alt: {
      en: "Car stopped cleanly behind the white stop line with handbrake engaged.",
      ms: "Kereta berhenti tepat di belakang garisan putih berhenti.",
    },
    render: (lang) => (
      <TipSvg label={lang === "ms" ? "Berhenti belakang garisan" : "Stop behind line"}>
        <rect x="18" y="34" width="284" height="52" rx="8" fill={C.asphalt} />
        <line x1="210" y1="34" x2="210" y2="86" stroke={C.ink} strokeWidth="5" />
        <CarTop x={168} y={60} scale={1.45} brake />
        <CheckBadge x={256} y={60} r={12} />
        <Callout x={112} y={20} text={lang === "ms" ? "Jangan di atas garisan" : "Behind stop line"} />
      </TipSvg>
    ),
  },
  "day-never-overtake-bus": {
    artId: "day-never-overtake-bus",
    alt: {
      en: "Prohibition against overtaking a stopped bus across double centre lines.",
      ms: "Larangan memotong bas berhenti merentas garisan berkembar.",
    },
    render: (lang) => (
      <TipSvg label={lang === "ms" ? "Jangan potong bas" : "Do not overtake bus"}>
        <rect x="20" y="18" width="280" height="84" rx="8" fill={C.asphalt} />
        <line x1="20" y1="58" x2="300" y2="58" stroke={C.ink} strokeWidth="2" />
        <line x1="20" y1="63" x2="300" y2="63" stroke={C.ink} strokeWidth="2" />
        <BusTop x={198} y={38} />
        <CarTop x={102} y={38} scale={1.1} brake />
        <path d="M126 42 Q160 76 238 72" fill="none" stroke={C.red} strokeWidth="2.2" strokeDasharray="5 3" />
        <CrossMark x={176} y={72} r={11} />
        <Callout x={246} y={88} text={lang === "ms" ? "Jangan potong" : "Never overtake"} tone="red" />
      </TipSvg>
    ),
  },
  "day-pedestrians-first": {
    artId: "day-pedestrians-first",
    alt: {
      en: "Car stopping behind a zebra crossing while pedestrians cross safely.",
      ms: "Kereta berhenti di belakang lintasan zebra memberi laluan kepada pejalan kaki.",
    },
    render: (lang) => (
      <TipSvg label={lang === "ms" ? "Utamakan pejalan kaki" : "Pedestrians first"}>
        <rect x="20" y="18" width="280" height="84" rx="8" fill={C.asphalt} />
        {[24, 40, 56, 72, 88].map((zy) => (
          <rect key={zy} x="190" y={zy} width="32" height="9" rx="1.5" fill={C.ink} />
        ))}
        <Pedestrian x={206} y={42} />
        <Pedestrian x={206} y={74} />
        <line x1="176" y1="18" x2="176" y2="102" stroke={C.ink} strokeWidth="3.5" />
        <CarTop x={128} y={60} scale={1.4} brake />
        <Callout x={268} y={24} text={lang === "ms" ? "Beri laluan" : "Give way"} />
      </TipSvg>
    ),
  },
  "day-etesting-exact": {
    artId: "day-etesting-exact",
    alt: {
      en: "Overhead e-testing sensor zone verifying the car sits clearly inside painted bay lines.",
      ms: "Sensor e-ujian memantau kereta berada jelas di dalam garisan petak.",
    },
    render: (lang) => (
      <TipSvg label={lang === "ms" ? "Sensor e-ujian tepat" : "E-testing sensors"}>
        <rect x="74" y="20" width="172" height="80" rx="6" fill={C.asphalt} stroke={C.amber} strokeWidth="2.5" strokeDasharray="6 4" />
        <CarTop x={160} y={60} scale={1.55} />
        <Pole x={82} y={28} /><Pole x={238} y={28} />
        <Pole x={82} y={92} /><Pole x={238} y={92} />
        <Callout x={160} y={108} text={lang === "ms" ? "Jelas dalam garisan" : "Clearly inside lines"} />
      </TipSvg>
    ),
  },
};
