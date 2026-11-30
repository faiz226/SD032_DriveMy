import { roadSigns } from "@/content/theory";
import { PART_PHOTOS } from "@/components/rpk/photos";
import type { QuestionDiagramId } from "@/components/shared/QuestionDiagram";

export interface QuestionVisual {
  src?: string;
  diagramId?: QuestionDiagramId;
  altEn: string;
  altMs: string;
  captionEn: string;
  captionMs: string;
  kind: "sign" | "photo" | "diagram";
}

interface SignRule {
  pattern: RegExp;
  signNameMatch: RegExp;
  captionEn: string;
  captionMs: string;
}

const SIGN_RULES: SignRule[] = [
  {
    pattern: /\b(roundabout|bulatan)\b/i,
    signNameMatch: /roundabout ahead/i,
    captionEn: "Reference: Roundabout ahead sign",
    captionMs: "Rujukan: Papan tanda bulatan di hadapan",
  },
  {
    pattern: /\b(aquaplan|slippery|skid|licin|gelincir)\b/i,
    signNameMatch: /slippery road/i,
    captionEn: "Reference: Slippery road warning sign",
    captionMs: "Rujukan: Papan tanda amaran jalan licin",
  },
  {
    pattern: /\b(t-junction|persimpangan t)\b/i,
    signNameMatch: /t-junction/i,
    captionEn: "Reference: T-junction ahead sign",
    captionMs: "Rujukan: Papan tanda persimpangan T",
  },
  {
    pattern: /\b(four-way|crossroads|persimpangan empat)\b/i,
    signNameMatch: /four-way|crossroad/i,
    captionEn: "Reference: Four-way intersection sign",
    captionMs: "Rujukan: Papan tanda persimpangan empat hala",
  },
  {
    pattern: /\b(traffic light|lampu isyarat)\b/i,
    signNameMatch: /traffic light/i,
    captionEn: "Reference: Traffic lights ahead sign",
    captionMs: "Rujukan: Papan tanda lampu isyarat",
  },
  {
    pattern: /\b(stop sign|berhenti di persimpangan|tanda berhenti)\b/i,
    signNameMatch: /^stop/i,
    captionEn: "Reference: Stop sign",
    captionMs: "Rujukan: Papan tanda berhenti",
  },
  {
    pattern: /\b(pedestrian crossing|zebra crossing|lintasan pejalan kaki)\b/i,
    signNameMatch: /pedestrian crossing/i,
    captionEn: "Reference: Pedestrian crossing sign",
    captionMs: "Rujukan: Papan tanda lintasan pejalan kaki",
  },
  {
    pattern: /\b(school|schoolchildren|sekolah|kanak-kanak melintas)\b/i,
    signNameMatch: /children|school/i,
    captionEn: "Reference: School / children crossing sign",
    captionMs: "Rujukan: Papan tanda kawasan sekolah",
  },
  {
    pattern: /\b(rail(way)? crossing|level crossing|kereta api)\b/i,
    signNameMatch: /rail/i,
    captionEn: "Reference: Railway crossing sign",
    captionMs: "Rujukan: Papan tanda lintasan kereta api",
  },
  {
    pattern: /\b(narrow bridge|jambatan sempit)\b/i,
    signNameMatch: /narrow bridge/i,
    captionEn: "Reference: Narrow bridge sign",
    captionMs: "Rujukan: Papan tanda jambatan sempit",
  },
  {
    pattern: /\b(steep (uphill|downhill|hill|slope)|bukit curam|mendaki|menurun curam)\b/i,
    signNameMatch: /steep/i,
    captionEn: "Reference: Steep hill warning sign",
    captionMs: "Rujukan: Papan tanda cerun curam",
  },
  {
    pattern: /\b(u-turn|pusingan u)\b/i,
    signNameMatch: /u-turn/i,
    captionEn: "Reference: U-turn sign",
    captionMs: "Rujukan: Papan tanda pusingan U",
  },
];

interface PhotoRule {
  pattern: RegExp;
  topicId: keyof typeof PART_PHOTOS;
  captionEn: string;
  captionMs: string;
}

const PHOTO_RULES: PhotoRule[] = [
  {
    pattern: /\b(side mirror|rear-?view mirror|blind spot|cermin sisi|cermin pandang belakang|titik buta)\b/i,
    topicId: "rsm-mirrors",
    captionEn: "Reference: Cabin & mirror view (RSM)",
    captionMs: "Rujukan: Pandangan cermin kabin (RSM)",
  },
  {
    pattern: /\b(warning triangle|breakdown|spare tyre|first-?aid|fire extinguisher|segi tiga amaran|rosak di lorong kecemasan|pemadam api)\b/i,
    topicId: "rpk-boot",
    captionEn: "Reference: Boot emergency equipment (RPK)",
    captionMs: "Rujukan: Peralatan kecemasan but (RPK)",
  },
  {
    pattern: /\b(engine oil|dipstick|brake fluid|coolant|radiator|battery terminal|bonnet|minyak enjin|bendalir brek|bateri|radiator)\b/i,
    topicId: "rpk-engine",
    captionEn: "Reference: Engine bay inspection (RPK)",
    captionMs: "Rujukan: Pemeriksaan ruang enjin (RPK)",
  },
  {
    pattern: /\b(tyre|tire|tread|headlight|wiper|windscreen|tayar|bunga tayar|lampu hadapan|pengelap cermin)\b/i,
    topicId: "rpk-exterior",
    captionEn: "Reference: Exterior vehicle check (RPK)",
    captionMs: "Rujukan: Pemeriksaan luaran kenderaan (RPK)",
  },
  {
    pattern: /\b(instrument panel|dashboard|hazard light|ignition|gear lever|accelerator|pedal brek|panel instrumen|lampu kecemasan|suis pencucuhan)\b/i,
    topicId: "rsm-controls",
    captionEn: "Reference: Dashboard & cabin controls (RSM)",
    captionMs: "Rujukan: Papan pemuka & kawalan kabin (RSM)",
  },
  {
    pattern: /\b(head restraint|headrest|seat\s*belt|handbrake|steering posture|penyandar kepala|tali pinggang keledar|brek tangan)\b/i,
    topicId: "rsm-position",
    captionEn: "Reference: Driving position & seat setup (RSM)",
    captionMs: "Rujukan: Kedudukan memandu & tempat duduk (RSM)",
  },
];

interface DiagramRule {
  pattern: RegExp;
  diagramId: QuestionDiagramId;
  captionEn: string;
  captionMs: string;
  /** True when the specific mechanical diagram should win over generic cabin photo matches. */
  priority?: "beforePhoto";
}

const DIAGRAM_RULES: DiagramRule[] = [
  {
    pattern: /\b(accelerator|brake pedal|clutch pedal|starting an automatic|kereta automatik|pedal pemecut|pedal brek|pedal cekam)\b/i,
    diagramId: "pedals-auto",
    captionEn: "Automatic footwell: brake & accelerator",
    captionMs: "Ruang kaki automatik: brek & pemecut",
    priority: "beforePhoto",
  },
  {
    pattern: /\b(manual car|gear lever|bitting point|biting point|kereta manual|titik pergerakan)\b/i,
    diagramId: "pedals-manual",
    captionEn: "Manual footwell: clutch, brake & accelerator",
    captionMs: "Ruang kaki manual: cekam, brek & pemecut",
    priority: "beforePhoto",
  },
  {
    pattern: /\b(overtake on the left|memotong di sebelah kiri|pass on the left)\b/i,
    diagramId: "overtake-left",
    captionEn: "Two-lane Malaysian road (left-hand traffic)",
    captionMs: "Jalan dua lorong Malaysia",
  },
  {
    pattern: /\b(double line|continuous white line|broken line|overtak|memotong|garisan putih|garisan berkembar)\b/i,
    diagramId: "overtake-lines",
    captionEn: "Road centre-line markings",
    captionMs: "Garisan tengah jalan",
  },
  {
    pattern: /\b(yellow box|petak kuning)\b/i,
    diagramId: "yellow-box",
    captionEn: "Yellow box junction",
    captionMs: "Petak kuning bersilang",
  },
  {
    pattern: /\b(following distance|2-?second|4-?second|two-second|four-second|jarak mengekori|2 saat|4 saat)\b/i,
    diagramId: "following-gap",
    captionEn: "Safe following gap",
    captionMs: "Jarak mengekori selamat",
  },
  {
    pattern: /\b(give way|right of way|priority|junction|persimpangan|keutamaan)\b/i,
    diagramId: "junction-priority",
    captionEn: "Junction priority layout",
    captionMs: "Susun atur keutamaan persimpangan",
  },
  {
    pattern: /\b(headlight|high beam|glare|dazzle|night driving|lampu tinggi|silau|waktu malam)\b/i,
    diagramId: "night-glare",
    captionEn: "Night headlamps & oncoming traffic",
    captionMs: "Lampu hadapan & trafik bertentangan",
  },
  {
    pattern: /\b(emergency lane|emergency shoulder|lorong kecemasan|bahu jalan)\b/i,
    diagramId: "emergency-shoulder",
    captionEn: "Expressway emergency shoulder",
    captionMs: "Lorong kecemasan lebuh raya",
  },
];

/**
 * Pure UI visual resolver for KPP01 quiz/mock questions that do not yet carry
 * their own `image_url` in the database (F17 / H04). Uses ONLY existing official road
 * sign assets (`roadSigns`), real RPK/RSM car photos (`PART_PHOTOS`), or clean neutral
 * situational diagrams (`QuestionDiagram`) — never draws a road sign.
 */
export function resolveQuestionVisual(question: {
  image_url?: string | null;
  question_en?: string | null;
  question_ms?: string | null;
}): QuestionVisual | null {
  if (question.image_url) return null;
  const text = `${question.question_en ?? ""} ${question.question_ms ?? ""}`.trim();
  if (!text) return null;

  for (const rule of SIGN_RULES) {
    if (rule.pattern.test(text)) {
      const sign = roadSigns.find((s) => rule.signNameMatch.test(s.name));
      if (sign?.img) {
        return {
          src: sign.img,
          altEn: sign.name,
          altMs: sign.nameMs,
          captionEn: rule.captionEn,
          captionMs: rule.captionMs,
          kind: "sign",
        };
      }
    }
  }

  for (const rule of DIAGRAM_RULES) {
    if (rule.priority === "beforePhoto" && rule.pattern.test(text)) {
      return {
        diagramId: rule.diagramId,
        altEn: rule.captionEn,
        altMs: rule.captionMs,
        captionEn: rule.captionEn,
        captionMs: rule.captionMs,
        kind: "diagram",
      };
    }
  }

  for (const rule of PHOTO_RULES) {
    if (rule.pattern.test(text)) {
      const photo = PART_PHOTOS[rule.topicId];
      if (photo?.src) {
        return {
          src: photo.src,
          altEn: rule.captionEn,
          altMs: rule.captionMs,
          captionEn: rule.captionEn,
          captionMs: rule.captionMs,
          kind: "photo",
        };
      }
    }
  }

  for (const rule of DIAGRAM_RULES) {
    if (!rule.priority && rule.pattern.test(text)) {
      return {
        diagramId: rule.diagramId,
        altEn: rule.captionEn,
        altMs: rule.captionMs,
        captionEn: rule.captionEn,
        captionMs: rule.captionMs,
        kind: "diagram",
      };
    }
  }

  return null;
}
