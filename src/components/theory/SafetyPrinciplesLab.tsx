import { useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import {
  Gauge,
  Headlights,
  ArrowsClockwise as Repeat,
  ShieldWarning,
  Users,
  Wrench,
} from "@/components/ui/icons";
import { FlipCard } from "./FlipCard";
import { HazardVisual, StoppingScene } from "./SafetyVisuals";
import { QuestionDiagram } from "@/components/shared/QuestionDiagram";

interface SafetyPrinciplesLabProps {
  lang: "en" | "bm";
  onScenarioSolved?: (id: string) => void;
}

// KPP Automatic, viewer pages 100–102, 105, 146 and 264.
const STOPPING_SPEEDS = [
  { speedKmh: 20, thinkingMeters: 6, brakingMeters: 3 },
  { speedKmh: 30, thinkingMeters: 9, brakingMeters: 6 },
  { speedKmh: 40, thinkingMeters: 11, brakingMeters: 11 },
  { speedKmh: 60, thinkingMeters: 17, brakingMeters: 27 },
  { speedKmh: 70, thinkingMeters: 19, brakingMeters: 39 },
  { speedKmh: 80, thinkingMeters: 22, brakingMeters: 54 },
  { speedKmh: 90, thinkingMeters: 25, brakingMeters: 68 },
  { speedKmh: 100, thinkingMeters: 28, brakingMeters: 84 },
];

interface TyreDiagnostic {
  id: "normal" | "over" | "under";
  titleEn: string;
  titleMs: string;
  wearPatternEn: string;
  wearPatternMs: string;
  causeEn: string;
  causeMs: string;
  fixEn: string;
  fixMs: string;
}

// KPP Automatic, viewer page 266.
const TYRE_DIAGNOSTICS: TyreDiagnostic[] = [
  {
    id: "normal",
    titleEn: "Even tread wear across full width",
    titleMs: "Kehausan bunga tayar sekata",
    wearPatternEn: "The tread wear indicators sit below the tread surface",
    wearPatternMs: "Penunjuk kehausan berada di bawah permukaan bunga tayar",
    causeEn: "Check the tyre pressure against the vehicle’s specification.",
    causeMs: "Semak tekanan angin tayar mengikut spesifikasi kenderaan.",
    fixEn: "Replace a tyre when the tread reaches its wear indicators.",
    fixMs: "Gantikan tayar apabila bunga mencapai aras penunjuk kehausan.",
  },
  {
    id: "over",
    titleEn: "Centre tread worn down rapidly",
    titleMs: "Bunga tayar haus di bahagian tengah sahaja",
    wearPatternEn: "Centre strip is smooth while both outer edges still have deep tread",
    wearPatternMs: "Jalur tengah haus licin manakala kedua-dua bahu luar masih tebal",
    causeEn: "Excess pressure can wear down the centre of the tread.",
    causeMs: "Tekanan angin berlebihan boleh menghauskan bahagian tengah bunga tayar.",
    fixEn: "Adjust pressure to the value on the vehicle’s tyre placard.",
    fixMs: "Laraskan tekanan mengikut nilai pada pelekat spesifikasi tayar kenderaan.",
  },
  {
    id: "under",
    titleEn: "Both outer shoulders worn down",
    titleMs: "Kedua-dua bahagian tepi (bahu) tayar haus",
    wearPatternEn: "Left and right edges are worn smooth while the centre remains deeper",
    wearPatternMs: "Bahu kiri dan kanan haus manakala bahagian tengah masih mempunyai bunga",
    causeEn: "Low pressure can wear down both outer shoulders.",
    causeMs: "Tekanan angin yang rendah boleh menghauskan kedua-dua bahu tayar.",
    fixEn: "Inflate the tyres to the manufacturer’s recommended pressure.",
    fixMs: "Pam tayar mengikut tekanan yang disyorkan oleh pengeluar.",
  },

];

interface CrsProfile {
  id: string;
  profileEn: string;
  profileMs: string;
  specsEn: string;
  specsMs: string;
  correctOptionIndex: number;
  displayOrder: [number, number, number];
  optionsEn: string[];
  optionsMs: string[];
  ruleEn: string;
  ruleMs: string;
}

// KPP General, PDF viewer pages 194–195.
const CRS_PROFILES: CrsProfile[] = [
  {
    id: "crs-infant",
    profileEn: "Installing a child restraint",
    profileMs: "Memasang kerusi keselamatan kanak-kanak",
    specsEn: "Use an approved seat that suits the child's age and size.",
    specsMs: "Gunakan kerusi yang diluluskan dan sesuai dengan umur serta saiz kanak-kanak.",
    correctOptionIndex: 0,
    displayOrder: [1, 0, 2],
    optionsEn: ["Fit it in the rear as the manufacturer directs", "Fit it in front for a shorter trip", "Fit it using the previous seat's instructions"],
    optionsMs: ["Pasang di belakang mengikut arahan pengeluar", "Pasang di hadapan untuk perjalanan singkat", "Pasang mengikut arahan kerusi lama"],
    ruleEn: "Follow the manufacturer's fitting and adjustment instructions. The handbook directs drivers to fit child seats in the rear.",
    ruleMs: "Ikut arahan pemasangan dan pelarasan pengeluar. Buku panduan mengarahkan pemasangan kerusi kanak-kanak di belakang.",
  },
  {
    id: "crs-toddler",
    profileEn: "Child seat example",
    profileMs: "Contoh kerusi keselamatan",
    specsEn: "About 9 months to 4 years and 9–18 kg in the handbook example.",
    specsMs: "Kira-kira 9 bulan hingga 4 tahun dan 9–18 kg dalam contoh buku panduan.",
    correctOptionIndex: 0,
    displayOrder: [2, 1, 0],
    optionsEn: ["A suitable child seat in the rear", "A booster without the shoulder belt", "The adult belt on its own"],
    optionsMs: ["Kerusi kanak-kanak yang sesuai di belakang", "Tempat duduk pengalas tanpa tali pinggang bahu", "Tali pinggang dewasa sahaja"],
    ruleEn: "The example uses a forward-facing child seat fitted in the rear. Check the restraint manufacturer's limits and instructions.",
    ruleMs: "Contoh menggunakan kerusi menghadap ke hadapan yang dipasang di belakang. Semak had dan arahan pengeluar kerusi.",
  },
  {
    id: "crs-booster",
    profileEn: "Booster seat example",
    profileMs: "Contoh tempat duduk pengalas",
    specsEn: "About 4–11 years and 15–36 kg in the handbook example.",
    specsMs: "Kira-kira 4–11 tahun dan 15–36 kg dalam contoh buku panduan.",
    correctOptionIndex: 0,
    displayOrder: [1, 2, 0],
    optionsEn: ["Belt across the chest and hips", "Belt across the neck and belly", "Shoulder belt behind the back"],
    optionsMs: ["Tali pinggang merentasi dada dan pinggul", "Tali pinggang merentasi leher dan perut", "Tali pinggang bahu di belakang badan"],
    ruleEn: "A suitable booster helps the adult belt fit across the child's chest and hips.",
    ruleMs: "Tempat duduk pengalas yang sesuai membantu tali pinggang dewasa merentasi dada dan pinggul kanak-kanak.",
  },
  {
    id: "crs-headrest",
    profileEn: "Adjusting the head restraint",
    profileMs: "Melaras penyandar kepala",
    specsEn: "A correctly adjusted restraint helps protect the neck.",
    specsMs: "Penyandar yang dilaras dengan betul membantu melindungi leher.",
    correctOptionIndex: 0,
    displayOrder: [2, 0, 1],
    optionsEn: ["Centre near ear level and close behind the head", "Centre level with the shoulders", "Centre near ear level with a wide gap"],
    optionsMs: ["Bahagian tengah separas telinga dan rapat di belakang kepala", "Bahagian tengah separas bahu", "Bahagian tengah separas telinga dengan jarak yang luas"],
    ruleEn: "Set the middle of the restraint around ear level. The handbook uses a fist-width as a maximum gap.",
    ruleMs: "Laraskan bahagian tengah penyandar sekitar paras telinga. Buku panduan menggunakan lebar satu genggaman sebagai jarak maksimum.",
  },
];

interface HazardDrill {
  id: string;
  titleEn: string;
  titleMs: string;
  refEn: string;
  refMs: string;
  scenarioEn: string;
  scenarioMs: string;
  optionsEn: string[];
  optionsMs: string[];
  correctIdx: number;
  displayOrder: [number, number, number];
  feedbackEn: string;
  feedbackMs: string;
}

// KPP Automatic, viewer pages 105, 128 and 146.
const HAZARD_DRILLS: HazardDrill[] = [
  {
    id: "drill-cito",
    titleEn: "C.I.T.O. lane-change & overtaking sequence",
    titleMs: "Urutan menukar lorong & memotong C.I.T.O.",
    refEn: "C.I.T.O.",
    refMs: "C.I.T.O.",
    scenarioEn: "You want to move into the right lane to overtake a slower lorry. What is the exact C.I.T.O. order?",
    scenarioMs: "Anda ingin bergerak ke lorong kanan untuk memotong lori yang perlahan. Apakah urutan C.I.T.O. yang betul?",
    optionsEn: [
      "1. Mirrors -> 2. Signal -> 3. Blind spot (head-check over the shoulder) -> 4. Manoeuvre (move the wheel)",
      "1. Manoeuvre (turn the wheel) -> 2. Signal -> 3. Mirrors -> 4. Blind spot",
      "1. Signal -> 2. Manoeuvre straight away, without checking the mirrors or blind spot",
    ],
    optionsMs: [
      "1. Cermin -> 2. Isyarat -> 3. Titik Buta (Toleh ke arah bahu) -> 4. Olah Gerak (Gerakkan stereng)",
      "1. Olah Gerak -> 2. Isyarat -> 3. Cermin -> 4. Titik Buta",
      "1. Isyarat -> 2. Olah Gerak serta-merta tanpa memeriksa cermin atau titik buta",
    ],
    correctIdx: 0,
    displayOrder: [1, 0, 2],
    feedbackEn:
      "C.I.T.O. ensures you assess rear traffic in your mirrors first, warn others with your indicator, verify the side blind spot by glancing over your shoulder, and only then steer smoothly.",
    feedbackMs:
      "C.I.T.O. memastikan anda menilai trafik di cermin dahulu, memberi isyarat yang sesuai, menoleh sedikit untuk memeriksa titik buta, dan barulah menggerakkan stereng dengan lancar.",
  },
  {
    id: "drill-under-oversteer",
    titleEn: "Speed on wet bends",
    titleMs: "Kelajuan di selekoh basah",
    refEn: "Bend control",
    refMs: "Kawalan Selekoh",
    scenarioEn: "You are approaching a bend on a wet road. When should you slow down?",
    scenarioMs: "Anda menghampiri selekoh di jalan basah. Bilakah anda patut memperlahankan kenderaan?",
    optionsEn: ["Before entering the bend", "At the centre of the bend", "After leaving the bend"],
    optionsMs: ["Sebelum memasuki selekoh", "Di tengah selekoh", "Selepas keluar dari selekoh"],
    correctIdx: 0,
    displayOrder: [1, 0, 2],
    feedbackEn: "Wet surfaces reduce tyre grip. Use a lower speed as you approach the bend.",
    feedbackMs: "Permukaan basah mengurangkan cengkaman tayar. Kurangkan kelajuan apabila menghampiri selekoh.",
  },
  {
    id: "drill-breakdown",
    titleEn: "Expressway breakdown",
    titleMs: "Kerosakan di lebuh raya",
    refEn: "Highway emergency",
    refMs: "Kecemasan Lebuh Raya",
    scenarioEn: "Your vehicle breaks down on the expressway shoulder at night. Where should you place the warning triangle?",
    scenarioMs: "Kenderaan anda rosak di lorong kecemasan lebuh raya pada waktu malam. Di manakah tanda amaran patut diletakkan?",
    optionsEn: [
      "Within 50 metres behind the vehicle",
      "Directly against the rear bumper (less than 1 metre away) while passengers sit inside the car",
      "In front of the front bonnet facing forward",
    ],
    optionsMs: [
      "Dalam jarak 50 meter di belakang kenderaan",
      "Betul-betul rapat pada bampar belakang (kurang 1 meter) sambil penumpang duduk di dalam kereta",
      "Di hadapan bonet hadapan kenderaan",
    ],
    correctIdx: 0,
    displayOrder: [1, 0, 2],
    feedbackEn:
      "Place the warning sign within 50 metres behind the vehicle, switch on your hazard lights and keep passengers away from traffic.",
    feedbackMs:
      "Letakkan tanda amaran dalam jarak 50 meter di belakang kenderaan, nyalakan lampu kecemasan dan jauhkan penumpang daripada trafik.",
  },
];

export function SafetyPrinciplesLab({ lang, onScenarioSolved }: SafetyPrinciplesLabProps) {
  const reduceMotion = useReducedMotion();
  const [activeLab, setActiveLab] = useState<"stopping" | "hazards" | "rpk" | "crs">("stopping");

  // Lab 1: Stopping Distance & Following Rule
  const [selectedSpeedIdx, setSelectedSpeedIdx] = useState(6); // 90 km/h default
  const [wetRoad, setWetRoad] = useState<boolean>(false);

  // Lab 2: Hazards (select-then-confirm prevents accidental single-tap lock, F8)
  const [drillPending, setDrillPending] = useState<Record<string, number>>({});
  const [drillAnswers, setDrillAnswers] = useState<Record<string, number>>({});

  // Lab 3: RPK & RSM Diagnostic Bay
  const [selectedTyre, setSelectedTyre] = useState<"normal" | "over" | "under">("normal");
  const [ignitionStep, setIgnitionStep] = useState<"LOCK" | "ACC" | "ON" | "START">("LOCK");

  // Lab 4: CRS & Headrest (select-then-confirm prevents accidental single-tap flip, F8)
  const [crsPending, setCrsPending] = useState<Record<string, number>>({});
  const [crsAnswers, setCrsAnswers] = useState<Record<string, number>>({});
  const [crsFlipped, setCrsFlipped] = useState<Record<string, boolean>>({});

  const speedSpec = STOPPING_SPEEDS[selectedSpeedIdx];
  const brakingMeters = speedSpec.brakingMeters * (wetRoad ? 2 : 1); // wet: about twice as long, like the 2 s to 4 s following rule
  const totalStoppingMeters = speedSpec.thinkingMeters + brakingMeters;
  const followingRuleSeconds = wetRoad ? 4 : 2;
  const metersPerSecond = speedSpec.speedKmh / 3.6;
  const safeFollowingMeters = Math.round(metersPerSecond * followingRuleSeconds);
  const twelveSecScanMeters = Math.round(metersPerSecond * 12);

  const activeTyreSpec = TYRE_DIAGNOSTICS.find((t) => t.id === selectedTyre) ?? TYRE_DIAGNOSTICS[0];

  // KPP Automatic, viewer page 200.
  const IGNITION_SPECS: Record<
    "LOCK" | "ACC" | "ON" | "START",
    { titleEn: string; titleMs: string; descEn: string; descMs: string }
  > = {
    LOCK: {
      titleEn: "1. LOCK: Steering locked & key insertion/removal",
      titleMs: "1. LOCK: Stereng dikunci & kunci dimasukkan/dicabut",
      descEn:
        "The engine is off and the steering is locked. Insert or remove the key in this position.",
      descMs:
        "Enjin dimatikan dan stereng dikunci. Masukkan atau keluarkan kunci pada kedudukan ini.",
    },
    ACC: {
      titleEn: "2. ACC: Accessories powered (Engine off)",
      titleMs: "2. ACC: Aksesori berfungsi (Enjin mati)",
      descEn:
        "Use accessories other than air conditioning with the engine off.",
      descMs:
        "Gunakan aksesori selain penyaman udara semasa enjin dimatikan.",
    },
    ON: {
      titleEn: "3. ON: Check the instrument panel",
      titleMs: "3. ON: Semak panel instrumen",
      descEn:
        "Pause at ON to check that the indicators work. The key returns to ON when released from START.",
      descMs:
        "Berhenti seketika pada ON untuk menyemak penunjuk. Kunci kembali ke ON apabila dilepaskan dari START.",
    },
    START: {
      titleEn: "4. START: Crank starter motor for 1 to 4 seconds max",
      titleMs: "4. START: Hidupkan motor penghidup selama 1 hingga 4 saat sahaja",
      descEn:
        "Hold at START for 1-4 seconds and release immediately once the engine fires. If it does not start, release the key and wait briefly before trying again.",
      descMs:
        "Pulas ke START selama 1-4 saat dan lepaskan kunci serta-merta sebaik sahaja enjin hidup. Jika enjin tidak hidup, lepaskan kunci dan tunggu seketika sebelum mencuba semula.",
    },
  };

  return (
    <div className="space-y-6">
      {/* Lab Switcher Bar */}
      <div className="panel p-4 sm:p-5">
        <div className="flex flex-col gap-3 pb-4 border-b border-border">
          <div>
            <h2 className="text-lg font-bold font-heading">
              {lang === "en"
                ? "Part C defensive driving & vehicle inspection lab"
                : "Makmal pemanduan berhemah & pemeriksaan kenderaan Bahagian C"}
            </h2>
          </div>

          <div
            className="flex flex-nowrap items-center gap-1 overflow-x-auto hide-scrollbar rounded-xl border border-border/80 bg-muted/40 p-1"
            role="group"
            aria-label={lang === "en" ? "Safety labs" : "Makmal keselamatan"}
          >
            {[
              {
                id: "stopping" as const,
                icon: Gauge,
                labelEn: "Stopping & glare",
                labelMs: "Jarak & silau",
              },
              {
                id: "hazards" as const,
                icon: ShieldWarning,
                labelEn: "CITO & hazards",
                labelMs: "CITO & bahaya",
              },
              {
                id: "rpk" as const,
                icon: Wrench,
                labelEn: "Tyres & ignition",
                labelMs: "Tayar & suis",
              },
              {
                id: "crs" as const,
                icon: Users,
                labelEn: "Child seats & headrest",
                labelMs: "Kerusi & penyandar",
              },
            ].map((item) => {
              const IconComp = item.icon;
              const isActive = activeLab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveLab(item.id)}
                  aria-pressed={isActive}
                  className={`inline-flex min-h-10 shrink-0 whitespace-nowrap flex-1 items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold border transition-[color,background-color,border-color,transform] duration-200 active:scale-[0.98] motion-reduce:active:scale-100 cursor-pointer ${
                    isActive
                      ? "bg-primary text-primary-foreground border-primary shadow-xs"
                      : "bg-transparent text-foreground border-transparent hover:bg-card/80 hover:border-border/70"
                  }`}
                >
                  <IconComp size={15} className="shrink-0" aria-hidden="true" />
                  <span>{lang === "en" ? item.labelEn : item.labelMs}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* LAB 1: STOPPING DISTANCE, FOLLOWING RULE & NIGHT GLARE */}
        {activeLab === "stopping" && (
          <motion.div
            initial={reduceMotion ? false : { opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.18 }}
            className="pt-4 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start"
          >
            <div className="lg:col-span-7 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold text-foreground">
                  {lang === "en"
                    ? "Select a speed:"
                    : "Pilih kelajuan:"}
                </span>
                <div className="inline-flex rounded-xl border border-border p-1 bg-muted/40">
                  <button
                    type="button"
                    onClick={() => setWetRoad(false)}
                    aria-pressed={!wetRoad}
                    className={`min-h-11 px-3.5 py-2 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                      !wetRoad
                        ? "bg-brand text-brand-foreground"
                        : "text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    {lang === "en" ? "Dry road (2s rule)" : "Jalan kering (Peraturan 2s)"}
                  </button>
                  <button
                    type="button"
                    onClick={() => setWetRoad(true)}
                    aria-pressed={wetRoad}
                    className={`min-h-11 px-3.5 py-2 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                      wetRoad
                        ? "bg-info text-info-foreground"
                        : "text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    {lang === "en" ? "Wet / Rain (4s rule)" : "Jalan basah / Hujan (Peraturan 4s)"}
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-4 sm:grid-cols-8 gap-2">
                {STOPPING_SPEEDS.map((spec, idx) => (
                  <button
                    key={spec.speedKmh}
                    type="button"
                    onClick={() => setSelectedSpeedIdx(idx)}
                    aria-pressed={selectedSpeedIdx === idx}
                    className={`tile min-h-[56px] px-1.5 py-2.5 text-center cursor-pointer ${
                      selectedSpeedIdx === idx ? "tile-selected" : ""
                    }`}
                  >
                    <div className="type-figure text-base">{spec.speedKmh}</div>
                    <div className="text-[0.8125rem] text-muted-foreground">km/h</div>
                  </button>
                ))}
              </div>

              {/* Proportional Visual Stopping Bar */}
              <div className="rounded-2xl border border-border bg-muted/35 p-4 space-y-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-foreground">
                    {lang === "en" ? "Handbook example: reaction distance + braking distance" : "Contoh buku panduan: jarak reaksi + jarak membrek"}
                  </span>
                </div>

                <p className="text-xs text-muted-foreground">
                  {lang === "en"
                    ? "Wet roads need more stopping distance: braking takes about twice as far, and the following gap doubles."
                    : "Jalan basah memerlukan jarak berhenti lebih jauh: jarak membrek kira-kira dua kali ganda dan jarak mengekori digandakan."}
                </p>

                <StoppingScene
                  key={`${speedSpec.speedKmh}-${wetRoad}`}
                  lang={lang}
                  speedKmh={speedSpec.speedKmh}
                  thinkingMeters={speedSpec.thinkingMeters}
                  brakingMeters={brakingMeters}
                  wet={wetRoad}
                />

                <div className="grid grid-cols-3 gap-2 text-xs pt-1">
                  <div className="p-2.5 rounded-lg bg-brand/15 border border-brand/40">
                    <span className="text-muted-foreground block">
                      {lang === "en" ? "Thinking" : "Jarak berfikir"}
                    </span>
                    <span className="type-figure text-base">{speedSpec.thinkingMeters} m</span>
                  </div>
                  <div className="p-2.5 rounded-lg bg-destructive/10 border border-destructive/30">
                    <span className="text-muted-foreground block">
                      {lang === "en" ? "Braking" : "Jarak membrek"}
                    </span>
                    <span className="type-figure text-base">{brakingMeters} m</span>
                  </div>
                  <div className="p-2.5 rounded-lg bg-muted border border-border">
                    <span className="text-muted-foreground block">
                      {lang === "en" ? "Total stopping" : "Jumlah jarak berhenti"}
                    </span>
                    <span className="type-figure text-base">
                      {totalStoppingMeters} m
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Right column: Time Rules & Night High-Beam Glare */}
            <div className="lg:col-span-5 rounded-2xl border border-border bg-muted/35 p-4 sm:p-5 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div className="p-3 rounded-xl bg-muted/50 border border-border">
                  <span className="text-xs text-muted-foreground block">
                    {lang === "en"
                      ? `${followingRuleSeconds}-second following gap`
                      : `Jarak mengekori ${followingRuleSeconds} saat`}
                  </span>
                  <div className="type-figure text-2xl mt-0.5">{safeFollowingMeters} m</div>
                  <span className="text-[0.8125rem] text-muted-foreground">
                    {lang === "en"
                      ? `At ${speedSpec.speedKmh} km/h (${wetRoad ? "Wet" : "Dry"})`
                      : `Pada ${speedSpec.speedKmh} km/j (${wetRoad ? "Basah" : "Kering"})`}
                  </span>
                </div>
                <div className="p-3 rounded-xl bg-muted/50 border border-border">
                  <span className="text-xs text-muted-foreground block">
                    {lang === "en" ? "12-second scan before overtaking" : "Imbasan 12 saat sebelum memotong"}
                  </span>
                  <div className="type-figure text-2xl mt-0.5">{twelveSecScanMeters} m</div>
                  <span className="text-[0.8125rem] text-muted-foreground">
                    {lang === "en"
                      ? "Early hazard detection zone"
                      : "Zon pengesanan bahaya awal"}
                  </span>
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-muted/40 border border-border space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-foreground flex items-center gap-1.5">
                    <Headlights size={15} aria-hidden="true" />
                    {lang === "en"
                      ? "Glare and visibility"
                      : "Silau dan jarak penglihatan"}
                  </span>
                </div>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  {lang === "en"
                    ? "In the handbook example, recovery from glare takes about seven seconds. At 70 km/h, the vehicle travels roughly 140 metres during that time. Adjust your speed when glare limits your view."
                    : "Dalam contoh buku panduan, mata mengambil kira-kira tujuh saat untuk pulih daripada silau. Pada 70 km/j, kenderaan bergerak kira-kira 140 meter dalam tempoh itu. Sesuaikan kelajuan apabila silau mengehadkan penglihatan."}
                </p>
              </div>
            </div>
          </motion.div>
        )}

        {/* LAB 2: C.I.T.O., WET BENDS & BREAKDOWN DRILLS */}
        {activeLab === "hazards" && (
          <motion.div
            initial={reduceMotion ? false : { opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.18 }}
            className="pt-4 grid grid-cols-1 md:grid-cols-3 gap-4"
          >
            {HAZARD_DRILLS.map((drill) => {
              const picked = drillAnswers[drill.id];
              const answered = picked !== undefined;
              const isRight = picked === drill.correctIdx;
              const opts = lang === "en" ? drill.optionsEn : drill.optionsMs;

              return (
                <div key={drill.id} className="rounded-2xl border border-border bg-muted/35 p-4 flex flex-col justify-between gap-3">
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="pill pill-brand whitespace-normal leading-snug">
                        {lang === "en" ? drill.titleEn : drill.titleMs}
                      </span>
                    </div>
                    <div className="text-[0.8125rem] text-muted-foreground">{lang === "en" ? drill.refEn : drill.refMs}</div>
                    <p className="text-sm font-semibold text-foreground leading-snug pt-1">
                      {lang === "en" ? drill.scenarioEn : drill.scenarioMs}
                    </p>
                  </div>

                  <HazardVisual id={drill.id} lang={lang} revealed={answered} />

                  <div className="space-y-2" role="radiogroup" aria-label={lang === "en" ? drill.titleEn : drill.titleMs}>
                    {drill.displayOrder.map((origIdx, slot) => {
                      const opt = opts[origIdx];
                      const pending = drillPending[drill.id] === origIdx;
                      const selected = picked === origIdx;
                      let stateClass = "";
                      if (answered) {
                        if (origIdx === drill.correctIdx) stateClass = "tile-done";
                        else if (selected) stateClass = "tile-fail";
                        else stateClass = "opacity-60";
                      } else if (pending) {
                        stateClass = "tile-selected ring-2 ring-brand/40";
                      }
                      return (
                        <button
                          key={origIdx}
                          type="button"
                          role="radio"
                          aria-checked={answered ? selected : pending}
                          disabled={answered}
                          onClick={() => setDrillPending((prev) => ({ ...prev, [drill.id]: origIdx }))}
                          className={`tile flex w-full min-h-11 items-start gap-2.5 px-3.5 py-2.5 text-left text-xs leading-relaxed cursor-pointer disabled:cursor-default ${stateClass}`}
                        >
                          <span
                            aria-hidden="true"
                            className={`type-figure mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded border text-[10px] font-bold ${
                              !answered && pending
                                ? "border-brand-ink bg-brand text-brand-foreground"
                                : "border-border bg-muted text-muted-foreground"
                            }`}
                          >
                            {String.fromCharCode(65 + slot)}
                          </span>
                          <span className="min-w-0 flex-1">{opt}</span>
                        </button>
                      );
                    })}
                  </div>

                  {!answered ? (
                    <button
                      type="button"
                      disabled={drillPending[drill.id] === undefined}
                      onClick={() => {
                        const chosen = drillPending[drill.id];
                        if (chosen === undefined) return;
                        setDrillAnswers((prev) => ({ ...prev, [drill.id]: chosen }));
                        if (chosen === drill.correctIdx) {
                          onScenarioSolved?.(drill.id);
                        }
                      }}
                      className="min-h-10 w-full rounded-xl bg-brand px-3.5 py-2 text-xs font-bold text-brand-foreground transition-opacity hover:opacity-95 disabled:cursor-not-allowed disabled:bg-muted disabled:text-muted-foreground cursor-pointer"
                    >
                      {lang === "en" ? "Check answer" : "Semak jawapan"}
                    </button>
                  ) : (
                    <div
                      role="status"
                      className={`p-3 rounded-lg text-xs leading-relaxed border ${
                        isRight
                          ? "bg-success/10 border-success/30 text-foreground"
                          : "bg-warning/10 border-warning/30 text-foreground"
                      }`}
                    >
                      {lang === "en" ? drill.feedbackEn : drill.feedbackMs}
                    </div>
                  )}
                </div>
              );
            })}
          </motion.div>
        )}

        {/* LAB 3: RPK TYRE WEAR INSPECTOR & RSM IGNITION SEQUENCER */}
        {activeLab === "rpk" && (
          <motion.div
            initial={reduceMotion ? false : { opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.18 }}
            className="pt-4 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start"
          >
            {/* Left: Tyre Wear Inspector */}
            <div className="lg:col-span-7 rounded-2xl border border-border bg-muted/35 p-4 space-y-3">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div>
                  <h3 className="text-sm font-bold font-heading">
                    {lang === "en"
                      ? "RPK: Tyre wear and pressure checks"
                      : "RPK: Pemeriksaan kehausan dan tekanan tayar"}
                  </h3>
                  <p className="text-xs text-muted-foreground">
                    {lang === "en"
                      ? "Click a tread wear pattern to inspect root cause"
                      : "Pilih corak kehausan bunga tayar untuk melihat punca"}
                  </p>
                </div>
                <span className="pill pill-info">{lang === "en" ? "Check pressure and tread" : "Periksa tekanan dan bunga tayar"}</span>
              </div>

              <QuestionDiagram id="tyre-tread" lang={lang === "en" ? "en" : "ms"} />

              <div className="grid grid-cols-3 gap-2">
                {TYRE_DIAGNOSTICS.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setSelectedTyre(item.id)}
                    aria-pressed={selectedTyre === item.id}
                    className={`tile min-h-11 px-3 py-2.5 flex items-center text-left cursor-pointer ${
                      selectedTyre === item.id ? "tile-selected" : ""
                    }`}
                  >
                    <div className="text-xs font-bold text-foreground">
                      {item.id === "normal"
                        ? lang === "en"
                          ? "Normal wear"
                          : "Haus sekata"
                        : item.id === "over"
                          ? lang === "en"
                            ? "Centre worn"
                            : "Haus tengah"
                          : lang === "en"
                            ? "Both edges worn"
                            : "Haus dua tepi"}
                    </div>
                  </button>
                ))}
              </div>

              <div className="p-3.5 rounded-xl bg-card border border-border space-y-2 text-xs">
                <div className="font-bold text-sm text-foreground">
                  {lang === "en" ? activeTyreSpec.titleEn : activeTyreSpec.titleMs}
                </div>
                <div>
                  <span className="font-semibold text-foreground">
                    {lang === "en" ? "Visual pattern: " : "Corak kelihatan: "}
                  </span>
                  <span className="text-muted-foreground">
                    {lang === "en" ? activeTyreSpec.wearPatternEn : activeTyreSpec.wearPatternMs}
                  </span>
                </div>
                <div>
                  <span className="font-semibold text-foreground">
                    {lang === "en" ? "Root cause: " : "Punca utama: "}
                  </span>
                  <span className="text-muted-foreground">
                    {lang === "en" ? activeTyreSpec.causeEn : activeTyreSpec.causeMs}
                  </span>
                </div>
                <div>
                  <span className="font-semibold text-foreground">
                    {lang === "en" ? "Corrective action: " : "Tindakan pembetulan: "}
                  </span>
                  <span className="text-muted-foreground">
                    {lang === "en" ? activeTyreSpec.fixEn : activeTyreSpec.fixMs}
                  </span>
                </div>
              </div>

              <p className="text-xs text-muted-foreground">
                {lang === "en"
                  ? "Follow the vehicle manufacturer’s schedule for engine and gearbox oil."
                  : "Ikut jadual pengeluar kenderaan untuk penukaran minyak enjin dan kotak gear."}
              </p>
            </div>

            {/* Right: RSM Ignition Switch Sequencer */}
            <div className="lg:col-span-5 rounded-2xl border border-border bg-muted/35 p-4 space-y-3">
              <div>
                <h3 className="text-sm font-bold font-heading">
                  {lang === "en"
                    ? "RSM: Ignition switch"
                    : "RSM: Suis pencucuhan"}
                </h3>
                <p className="text-xs text-muted-foreground">
                  {lang === "en"
                    ? "Step through the ignition key positions:"
                    : "Pilih kedudukan suis penghidup enjin:"}
                </p>
              </div>

              <div className="grid grid-cols-4 gap-1.5">
                {(["LOCK", "ACC", "ON", "START"] as const).map((pos) => (
                  <button
                    key={pos}
                    type="button"
                    onClick={() => setIgnitionStep(pos)}
                    aria-pressed={ignitionStep === pos}
                    className={`min-h-11 px-2 py-2.5 rounded-xl font-heading font-bold text-xs border cursor-pointer transition-colors active:scale-[0.98] motion-reduce:active:scale-100 ${
                      ignitionStep === pos
                        ? "bg-brand text-brand-foreground border-foreground"
                        : "bg-background text-foreground border-border"
                    }`}
                  >
                    {pos}
                  </button>
                ))}
              </div>

              <div className="p-3.5 rounded-xl bg-card border border-border space-y-1.5 text-xs leading-relaxed">
                <div className="font-bold text-foreground">
                  {lang === "en"
                    ? IGNITION_SPECS[ignitionStep].titleEn
                    : IGNITION_SPECS[ignitionStep].titleMs}
                </div>
                <p className="text-muted-foreground">
                  {lang === "en"
                    ? IGNITION_SPECS[ignitionStep].descEn
                    : IGNITION_SPECS[ignitionStep].descMs}
                </p>
              </div>

              <div className="p-3 rounded-xl bg-card/70 border border-border text-xs text-muted-foreground">
                <span className="font-semibold text-foreground block mb-1">
                  {lang === "en" ? "Automatic-car pre-drive routine" : "Rutin sebelum memandu kereta automatik"}
                </span>
                {lang === "en"
                  ? "1. Apply the parking brake. 2. Adjust the seat and head restraint. 3. Adjust the mirrors. 4. Fasten the seat belt. 5. Check the instrument panel. 6. Select P. 7. Start without pressing the accelerator. 8. Check that the accessory switches work."
                  : "1. Tarik brek tangan. 2. Laraskan tempat duduk dan penyandar kepala. 3. Laraskan cermin. 4. Pakai tali pinggang keledar. 5. Semak panel instrumen. 6. Pilih P. 7. Hidupkan enjin tanpa menekan pemecut. 8. Semak fungsi suis peralatan."}
              </div>
            </div>
          </motion.div>
        )}

        {/* LAB 4: CRS CHILD SEAT & HEADREST WHIPLASH CONFIGURATOR */}
        {activeLab === "crs" && (
          <motion.div
            initial={reduceMotion ? false : { opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.18 }}
            className="pt-4 grid grid-cols-1 md:grid-cols-2 gap-4"
          >
            {CRS_PROFILES.map((item) => {
              const picked = crsAnswers[item.id];
              const answered = picked !== undefined;
              const isRight = picked === item.correctOptionIndex;
              const opts = lang === "en" ? item.optionsEn : item.optionsMs;
              const flipped = !!crsFlipped[item.id];
              const setFlip = (value: boolean) => setCrsFlipped((prev) => ({ ...prev, [item.id]: value }));

              return (
                <FlipCard
                  key={item.id}
                  flipped={flipped}
                  front={
                    <>
                      <div>
                        <span className="pill pill-info">{lang === "en" ? item.profileEn : item.profileMs}</span>
                        <p className="mt-1 text-xs text-muted-foreground">{lang === "en" ? item.specsEn : item.specsMs}</p>
                      </div>
                      <div className="space-y-2" role="radiogroup" aria-label={lang === "en" ? item.profileEn : item.profileMs}>
                        {item.displayOrder.map((origIdx, slot) => {
                          const opt = opts[origIdx];
                          const isPending = crsPending[item.id] === origIdx;
                          return (
                            <button
                              key={origIdx}
                              type="button"
                              role="radio"
                              aria-checked={isPending}
                              onClick={() => setCrsPending((prev) => ({ ...prev, [item.id]: origIdx }))}
                              className={`tile flex w-full min-h-11 items-start gap-2.5 cursor-pointer px-3.5 py-2.5 text-left text-xs leading-relaxed ${
                                isPending ? "tile-selected ring-2 ring-brand/40" : ""
                              }`}
                            >
                              <span
                                aria-hidden="true"
                                className={`type-figure mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded border text-[10px] font-bold ${
                                  isPending
                                    ? "border-brand-ink bg-brand text-brand-foreground"
                                    : "border-border bg-muted text-muted-foreground"
                                }`}
                              >
                                {String.fromCharCode(65 + slot)}
                              </span>
                              <span className="min-w-0 flex-1">{opt}</span>
                            </button>
                          );
                        })}
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          const chosen = crsPending[item.id];
                          if (chosen !== undefined) {
                            setCrsAnswers((prev) => ({ ...prev, [item.id]: chosen }));
                            if (chosen === item.correctOptionIndex) onScenarioSolved?.(item.id);
                          }
                          setFlip(true);
                        }}
                        className={`mt-auto -mx-4 -mb-4 min-h-11 px-4 flex items-center justify-center gap-1.5 border-t border-border text-xs font-bold transition-colors cursor-pointer ${
                          crsPending[item.id] !== undefined
                            ? "bg-brand text-brand-foreground hover:opacity-95"
                            : "text-primary hover:bg-muted/40"
                        }`}
                      >
                        <span>
                          {crsPending[item.id] !== undefined
                            ? lang === "en"
                              ? "Check answer"
                              : "Semak jawapan"
                            : lang === "en"
                              ? "Show the answer"
                              : "Tunjuk jawapan"}
                        </span>
                        <Repeat size={13} aria-hidden="true" />
                      </button>
                    </>
                  }
                  back={
                    <>
                      <div className="space-y-1.5">
                        <span className="pill pill-info">{lang === "en" ? item.profileEn : item.profileMs}</span>
                        {answered && (
                          <p className={`text-xs font-bold ${isRight ? "text-success" : "text-warning"}`} role="status">
                            {isRight ? (lang === "en" ? "Correct" : "Betul") : lang === "en" ? "Not quite" : "Belum tepat"}
                          </p>
                        )}
                        <p className="text-sm font-semibold text-foreground">{opts[item.correctOptionIndex]}</p>
                        <p className="text-xs leading-relaxed text-muted-foreground">{lang === "en" ? item.ruleEn : item.ruleMs}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setFlip(false)}
                        className="mt-auto -mx-4 -mb-4 min-h-11 px-4 flex items-center justify-center gap-1.5 border-t border-border text-xs font-semibold text-primary hover:bg-muted/40 transition-colors cursor-pointer"
                      >
                        <Repeat size={13} aria-hidden="true" />
                        <span>{lang === "en" ? "Back to the question" : "Kembali ke soalan"}</span>
                      </button>
                    </>
                  }
                />
              );
            })}
          </motion.div>
        )}
      </div>
    </div>
  );
}

