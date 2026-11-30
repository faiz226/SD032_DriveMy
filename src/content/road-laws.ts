import type { Language } from "@/lib/constants";
import type { TipSourceId } from "./tip-sources";

type Text = Record<Language, string>;

export type LawCategory = "speed" | "occupant-safety" | "phone" | "alcohol" | "dangerous-driving" | "lanes-and-lights" | "licence" | "enforcement";

/**
 * `high`: the rule itself is confirmed by an official source or several consistent reports. `medium`: the rule is
 * clear but penalty figures come from news reports. `low`: the details are unsettled or sources disagree; show the
 * "check the official source" line prominently.
 */
export type LawConfidence = "high" | "medium" | "low";

export interface RoadLaw {
  id: string;
  category: LawCategory;
  title: Text;
  /** What the rule says, in plain words. */
  summary: Text;
  /** The act, rules or section it comes from, as cited by the sources. */
  legalBasis: string;
  /** Penalty range as reported. Never more precise than the sources. */
  penalty: Text;
  sources: TipSourceId[];
  confidence: LawConfidence;
}

/** Show this with every law: DriveMy summarises, it does not give legal advice. */
export const LAW_DISCLAIMER: Text = {
  en: "A plain-language summary for learners, not legal advice. Laws and penalties change: check the official JPJ, PDRM or Attorney General's Chambers source before relying on a figure.",
  ms: "Ringkasan mudah untuk pelajar memandu, bukan nasihat undang-undang. Undang-undang dan hukuman boleh berubah: semak sumber rasmi JPJ, PDRM atau Jabatan Peguam Negara sebelum bergantung pada sesuatu angka.",
};

/**
 * Key Malaysian road laws a new driver should know. Penalties were cross-checked across news reports of the 2020
 * Road Transport Act amendments (in force 23 Oct 2020) and later JPJ and PDRM statements; where reports disagree the
 * text says so instead of picking a number.
 */
export const ROAD_LAWS: RoadLaw[] = [
  {
    id: "speed-limits",
    category: "speed",
    title: { en: "National speed limits", ms: "Had laju kebangsaan" },
    summary: {
      en: "Unless a sign says otherwise: 110 km/h on expressways (lower on some stretches), 90 km/h on federal roads (often cut to 80 km/h in festive seasons) and 60 km/h in towns. A posted sign always overrides the default.",
      ms: "Kecuali papan tanda menyatakan lain: 110 km/j di lebuh raya (lebih rendah di sesetengah bahagian), 90 km/j di jalan persekutuan (sering diturunkan ke 80 km/j semasa musim perayaan) dan 60 km/j di kawasan bandar. Papan tanda had laju sentiasa mengatasi had asal.",
    },
    legalBasis: "National Speed Limit Order 1989 (Perintah Had Laju Kebangsaan 1989), under the Road Transport Act 1987 (Act 333)",
    penalty: {
      en: "A summons or compound, plus KEJARA demerit points that rise with how far over the limit you were. Exact amounts vary by offence and agency.",
      ms: "Saman atau kompaun, serta mata demerit KEJARA yang meningkat mengikut berapa banyak anda melebihi had laju. Jumlah sebenar berbeza mengikut kesalahan dan agensi.",
    },
    sources: ["wikiSpeed", "mygovKejara"],
    confidence: "high",
  },
  {
    id: "seatbelts",
    category: "occupant-safety",
    title: { en: "Seatbelts for everyone", ms: "Tali pinggang keledar untuk semua" },
    summary: {
      en: "The driver and every passenger, front and rear, must wear a seatbelt where one is fitted. Rear belts have been required since 2009, and JPJ has said it will enforce them for all private-car passengers.",
      ms: "Pemandu dan setiap penumpang, depan dan belakang, mesti memakai tali pinggang keledar jika disediakan. Tali pinggang belakang diwajibkan sejak 2009, dan JPJ menyatakan penguatkuasaan akan dibuat ke atas semua penumpang kereta persendirian.",
    },
    legalBasis: "Motor Vehicles (Seatbelt and Child Restraint System) Rules 1978, as amended in 2019",
    penalty: {
      en: "JPJ has cited a fine of up to RM300. Reports of the court penalty differ, so check the rules.",
      ms: "JPJ menyebut denda sehingga RM300. Laporan tentang hukuman mahkamah berbeza-beza, jadi semak kaedah tersebut.",
    },
    sources: ["paultanSeatbelt", "malaymailRearBelt"],
    confidence: "medium",
  },
  {
    id: "child-seats",
    category: "occupant-safety",
    title: { en: "Child car seats", ms: "Kerusi keselamatan kanak-kanak" },
    summary: {
      en: "Since 1 January 2020, young children in private cars must ride in an approved child restraint (UN R44 or R129). Guidance uses a height of about 135 cm, but sources differ on the exact age, height and weight limits.",
      ms: "Sejak 1 Januari 2020, kanak-kanak kecil dalam kereta persendirian mesti menggunakan sistem kekangan kanak-kanak yang diluluskan (UN R44 atau R129). Panduan menggunakan ketinggian sekitar 135 cm, tetapi sumber berbeza tentang had umur, tinggi dan berat yang tepat.",
    },
    legalBasis: "Motor Vehicles (Seatbelt and Child Restraint System) Rules 1978, 2019 amendment, in force 1 January 2020",
    penalty: {
      en: "Fines were deferred during a grace period, and later reports say enforcement has been limited. No fine figure was confirmed, so check JPJ.",
      ms: "Denda ditangguhkan semasa tempoh tangguh, dan laporan kemudian menyatakan penguatkuasaan terhad. Tiada angka denda yang disahkan, jadi semak JPJ.",
    },
    sources: ["soyaCrs", "mkjrChild", "bernamaCrs2025"],
    confidence: "low",
  },
  {
    id: "phone-use",
    category: "phone",
    title: { en: "Phones while driving", ms: "Telefon semasa memandu" },
    summary: {
      en: "You may only use a phone hands-free in a holder. Holding or operating it counts as use, and so does a phone resting on your lap. The rule also applies when stopped at lights or in a jam.",
      ms: "Telefon hanya boleh digunakan secara bebas tangan pada pemegang. Memegang atau mengendalikannya dikira sebagai menggunakan telefon, begitu juga telefon di atas riba. Peraturan ini juga terpakai ketika berhenti di lampu isyarat atau dalam kesesakan.",
    },
    legalBasis: "Rule 17A, Road Traffic Rules 1959 (LN 166/59)",
    penalty: {
      en: "In court: up to RM1,000 or 3 months' jail for a first offence; up to RM2,000 or 6 months for a repeat. The offence can also be compounded, with RM300 reported.",
      ms: "Di mahkamah: sehingga RM1,000 atau penjara 3 bulan bagi kesalahan pertama; sehingga RM2,000 atau 6 bulan bagi kesalahan berulang. Kesalahan ini juga boleh dikompaun, dengan RM300 dilaporkan.",
    },
    sources: ["starPhoneLap", "starPhoneLight", "paultanPhoneCompound"],
    confidence: "high",
  },
  {
    id: "alcohol-limit",
    category: "alcohol",
    title: { en: "Alcohol limits", ms: "Had alkohol" },
    summary: {
      en: "Since 23 October 2020 the limit is 22 µg of alcohol per 100 ml of breath (50 mg per 100 ml of blood, 67 mg per 100 ml of urine). Probationary (P) drivers are expected to have no alcohol at all.",
      ms: "Sejak 23 Oktober 2020 had alkohol ialah 22 µg bagi setiap 100 ml nafas (50 mg bagi 100 ml darah, 67 mg bagi 100 ml air kencing). Pemandu lesen percubaan (P) dijangka tidak mempunyai alkohol langsung.",
    },
    legalBasis: "Road Transport Act 1987, section 45G (prescribed limits), as amended in 2020",
    penalty: {
      en: "Driving over the limit brings heavy fines, possible jail and licence disqualification. Refusing a test is also an offence.",
      ms: "Memandu melebihi had dikenakan denda berat, kemungkinan penjara dan hilang kelayakan lesen. Enggan menjalani ujian juga satu kesalahan.",
    },
    sources: ["paultanRta2020", "vibesRtaEffective", "nstBac2026", "dsPDrivers"],
    confidence: "high",
  },
  {
    id: "drink-driving-death",
    category: "alcohol",
    title: { en: "Drink- or drug-driving that kills or injures", ms: "Memandu di bawah pengaruh yang menyebabkan kematian atau kecederaan" },
    summary: {
      en: "Causing death or injury while under the influence of drink or drugs is one of the most serious road crimes in Malaysia.",
      ms: "Menyebabkan kematian atau kecederaan ketika di bawah pengaruh alkohol atau dadah ialah antara jenayah jalan raya paling serius di Malaysia.",
    },
    legalBasis: "Road Transport Act 1987, section 44, as amended in 2020",
    penalty: {
      en: "Causing death: up to 15 years' jail and fines up to RM100,000 for a first offence, plus at least 10 years' disqualification.",
      ms: "Menyebabkan kematian: penjara sehingga 15 tahun dan denda sehingga RM100,000 bagi kesalahan pertama, serta hilang kelayakan sekurang-kurangnya 10 tahun.",
    },
    sources: ["paultanRta2020", "vibesRtaEffective"],
    confidence: "medium",
  },
  {
    id: "reckless-causing-death",
    category: "dangerous-driving",
    title: { en: "Reckless or dangerous driving causing death", ms: "Memandu melulu atau berbahaya menyebabkan kematian" },
    summary: {
      en: "Killing someone through reckless or dangerous driving is a court offence with mandatory jail.",
      ms: "Menyebabkan kematian akibat memandu secara melulu atau berbahaya ialah kesalahan mahkamah dengan hukuman penjara mandatori.",
    },
    legalBasis: "Road Transport Act 1987, section 41, as amended in 2020",
    penalty: {
      en: "First offence: 5 to 10 years' jail and a fine of RM20,000 to RM50,000.",
      ms: "Kesalahan pertama: penjara 5 hingga 10 tahun dan denda RM20,000 hingga RM50,000.",
    },
    sources: ["paultanRta2020", "vibesRtaEffective"],
    confidence: "medium",
  },
  {
    id: "dangerous-careless",
    category: "dangerous-driving",
    title: { en: "Dangerous and careless driving", ms: "Pemanduan berbahaya dan cuai" },
    summary: {
      en: "Driving dangerously (section 42) or without due care (section 43) is an offence even if nobody is hurt.",
      ms: "Memandu secara berbahaya (seksyen 42) atau tanpa berhati-hati (seksyen 43) ialah kesalahan walaupun tiada sesiapa cedera.",
    },
    legalBasis: "Road Transport Act 1987, sections 42 and 43, as amended in 2020",
    penalty: {
      en: "Fines of several thousand ringgit, possible jail for dangerous driving, and licence disqualification. Reports give different exact figures.",
      ms: "Denda beberapa ribu ringgit, kemungkinan penjara bagi pemanduan berbahaya, dan hilang kelayakan lesen. Laporan memberi angka tepat yang berbeza.",
    },
    sources: ["paultanRta2020"],
    confidence: "low",
  },
  {
    id: "keep-left",
    category: "lanes-and-lights",
    title: { en: "Keep left; the right lane is for overtaking", ms: "Kekal di kiri; lorong kanan untuk memotong" },
    summary: {
      en: "Drive in the left lane and use the right lane only to overtake. Lorries and buses are specifically barred from staying in the extreme right lane except to overtake.",
      ms: "Pandu di lorong kiri dan gunakan lorong kanan hanya untuk memotong. Lori dan bas secara khusus dilarang kekal di lorong paling kanan kecuali untuk memotong.",
    },
    legalBasis: "Road Traffic Rules 1959 (LN 166/59): rule 4 (keep left), rule 4A (goods and public service vehicles)",
    penalty: {
      en: "Lane hogging can be summoned. Reported figures range from RM300 to RM2,000, so check the current amount.",
      ms: "Menyekat lorong boleh disaman. Angka yang dilaporkan antara RM300 hingga RM2,000, jadi semak jumlah semasa.",
    },
    sources: ["mirosKeepLeft", "motoristLaneHog", "carzLaneHog"],
    confidence: "medium",
  },
  {
    id: "hazard-lights",
    category: "lanes-and-lights",
    title: { en: "Hazard lights are for stopped cars", ms: "Lampu kecemasan untuk kenderaan yang berhenti" },
    summary: {
      en: "Use hazard lights only when the vehicle is stopped because of a breakdown, crash or emergency, never while moving, including in heavy rain.",
      ms: "Gunakan lampu kecemasan hanya apabila kenderaan berhenti kerana rosak, kemalangan atau kecemasan, bukan ketika bergerak, termasuk semasa hujan lebat.",
    },
    legalBasis: "Road Transport Act 1987 (Act 333), as stated by JPJ and PDRM",
    penalty: {
      en: "It is an offence, but no compound figure was confirmed. Check with JPJ.",
      ms: "Ia satu kesalahan, tetapi tiada angka kompaun yang disahkan. Semak dengan JPJ.",
    },
    sources: ["starHazardRain", "paultanHazardJpj"],
    confidence: "medium",
  },
  {
    id: "helmets",
    category: "occupant-safety",
    title: { en: "Motorcycle helmets", ms: "Topi keledar motosikal" },
    summary: {
      en: "Every motorcycle rider and pillion must wear an approved helmet, fastened properly.",
      ms: "Setiap penunggang dan pembonceng motosikal mesti memakai topi keledar yang diluluskan dan diikat dengan betul.",
    },
    legalBasis: "Motorcycles (Safety Helmets) Rules 1973, rule 4",
    penalty: {
      en: "A compound of RM300 is reported. In court the fine can be higher.",
      ms: "Kompaun RM300 dilaporkan. Di mahkamah, denda boleh lebih tinggi.",
    },
    sources: ["borneoHelmet", "mkjrMoto"],
    confidence: "medium",
  },
  {
    id: "licence-carry",
    category: "licence",
    title: { en: "Drive only with a valid licence", ms: "Memandu hanya dengan lesen yang sah" },
    summary: {
      en: "You must hold a valid licence for the class of vehicle you drive. Learners (L) drive only with a qualified supervisor and L plates; P and full licence holders should carry their licence.",
      ms: "Anda mesti memiliki lesen sah bagi kelas kenderaan yang dipandu. Pelajar (L) hanya memandu bersama penyelia yang layak dan plat L; pemegang lesen P dan lesen penuh patut membawa lesen.",
    },
    legalBasis: "Road Transport Act 1987, section 26(1)",
    penalty: {
      en: "Driving without a valid licence is a court offence with a fine and/or jail. Check the Act for current amounts.",
      ms: "Memandu tanpa lesen sah ialah kesalahan mahkamah dengan denda dan/atau penjara. Semak Akta untuk jumlah semasa.",
    },
    sources: ["wikiLicence"],
    confidence: "medium",
  },
  {
    id: "p-licence",
    category: "licence",
    title: { en: "The probationary (P) licence", ms: "Lesen memandu percubaan (P)" },
    summary: {
      en: "After you pass, you hold a P licence for 2 years: red P plates front and back, the licence with you, and no alcohol. It is suspended after far fewer demerit points than a full licence, then converted to a competent licence (CDL).",
      ms: "Selepas lulus, anda memegang lesen P selama 2 tahun: plat P merah di depan dan belakang, lesen sentiasa dibawa, dan tiada alkohol. Lesen ini digantung selepas mata demerit yang jauh lebih sedikit berbanding lesen penuh, kemudian ditukar kepada lesen kompeten (CDL).",
    },
    legalBasis: "Road Transport Act 1987 and the KEJARA demerit scheme",
    penalty: {
      en: "Reaching the P-licence point limit means suspension, and you must resit the practical test. Sources disagree on the threshold (10 or 20 points), so check JPJ.",
      ms: "Mencapai had mata lesen P bermaksud penggantungan, dan anda perlu menduduki semula ujian praktikal. Sumber berbeza tentang hadnya (10 atau 20 mata), jadi semak JPJ.",
    },
    sources: ["wikiLicence", "dsDemerit", "dsPDrivers"],
    confidence: "low",
  },
  {
    id: "kejara",
    category: "enforcement",
    title: { en: "KEJARA demerit points", ms: "Mata demerit KEJARA" },
    summary: {
      en: "Many traffic offences add demerit points to your licence. Too many points within a period means suspension or revocation. Points are reduced if you stay offence-free, and the government has announced a revamp of the system.",
      ms: "Banyak kesalahan trafik menambah mata demerit pada lesen anda. Terlalu banyak mata dalam satu tempoh bermaksud penggantungan atau pembatalan lesen. Mata dikurangkan jika anda tidak melakukan kesalahan, dan kerajaan telah mengumumkan rombakan sistem ini.",
    },
    legalBasis: "Road Transport Act 1987, sections 35–38 (Sistem Pemberian Mata Demerit, KEJARA)",
    penalty: {
      en: "Suspension, then revocation for repeat suspensions. Points per offence differ between sources and eras, so check JPJ or MySIKAP.",
      ms: "Penggantungan, kemudian pembatalan bagi penggantungan berulang. Mata bagi setiap kesalahan berbeza mengikut sumber dan zaman, jadi semak JPJ atau MySIKAP.",
    },
    sources: ["mygovKejara", "paultanKejaraRevamp", "dsDemerit"],
    confidence: "low",
  },
  {
    id: "awas-cameras",
    category: "enforcement",
    title: { en: "AWAS speed and red-light cameras", ms: "Kamera laju dan lampu merah AWAS" },
    summary: {
      en: "JPJ's automated cameras (formerly AES, now AWAS) catch speeding and red-light running. A point-to-point system that measures average speed between cameras has been piloted, so slowing down only at the camera does not help.",
      ms: "Kamera automatik JPJ (dahulu AES, kini AWAS) merakam kesalahan memandu laju dan melanggar lampu merah. Sistem titik-ke-titik yang mengukur purata kelajuan antara kamera telah diuji, jadi memperlahankan kenderaan hanya di hadapan kamera tidak membantu.",
    },
    legalBasis: "Road Transport Act 1987 enforcement by JPJ, with KEJARA demerit points",
    penalty: {
      en: "A summons by post with a compound, plus demerit points. Amounts depend on the offence.",
      ms: "Saman melalui pos dengan kompaun, serta mata demerit. Jumlahnya bergantung pada kesalahan.",
    },
    sources: ["paultanAwas", "malaymailP2P"],
    confidence: "medium",
  },
];
