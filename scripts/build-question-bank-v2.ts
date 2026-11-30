/**
 * Builds question bank v2: new sign questions from the official sign files, the hand-written batches, new practice
 * sets and twelve new 70-question combined mocks with random, uneven topic mixes in random order.
 *
 *   npx tsx scripts/build-question-bank-v2.ts
 *
 * Writes scripts/questions-bank-v2.generated.json and supabase/migrations/20261130000100_question_bank_v2.sql.
 * Deterministic: the same inputs always give the same UUIDs, option orders and mock draws.
 */
import { createHash } from "node:crypto";
import fs from "node:fs";
import { KPP_TEXTBOOK_QUESTIONS } from "./questions-kpp-textbook.js";
import { BATCH_A } from "./questions-bank-v2-a.js";
import { BATCH_B } from "./questions-bank-v2-b.js";
import { BATCH_C } from "./questions-bank-v2-c.js";
import { wikipediaSigns } from "../src/content/wikipedia-signs";
import { roadSigns } from "../src/content/theory";

type Cat = "road-signs" | "traffic-rules" | "safety-principles";
export interface BankQuestion {
  id: string;
  category: Cat;
  topic: string;
  set_id: string;
  order_index: number;
  question_en: string;
  question_ms: string;
  options_en: string[];
  options_ms: string[];
  correct_index: number;
  explanation_en: string;
  explanation_ms: string;
  image_url: string | null;
  source_url: string;
  classes: ("D" | "DA")[];
  uncertain?: boolean;
}

const uuid = (key: string) => {
  const h = createHash("sha1").update(`drivemy-bank-v2:${key}`).digest("hex");
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-5${h.slice(13, 16)}-${((parseInt(h[16], 16) & 3) | 8).toString(16)}${h.slice(17, 20)}-${h.slice(20, 32)}`;
};
// mulberry32, seeded from a string so every draw is reproducible
const rng = (seed: string) => {
  let a = parseInt(createHash("sha1").update(seed).digest("hex").slice(0, 8), 16);
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};
const shuffle = <T>(xs: T[], r: () => number) => {
  const a = [...xs];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};
const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
const keyOf = (q: { question_en: string; options_en: string[]; correct_index: number; image_url?: string | null }) =>
  `${norm(q.question_en)}|${norm(q.options_en[q.correct_index])}|${q.image_url ?? ""}`;

// ── Existing bank: unique questions and which licence class each belongs to ──────────────────────────────────────
const existing = KPP_TEXTBOOK_QUESTIONS as unknown as (BankQuestion & { set_id: string })[];
const existingByKey = new Map<string, BankQuestion>();
const seenIn = new Map<string, Set<string>>();
for (const q of existing) {
  const k = keyOf(q);
  if (!existingByKey.has(k)) existingByKey.set(k, { ...q, topic: q.category, classes: [] });
  const cls = q.set_id.includes("-da-") ? "DA" : q.set_id.includes("-d-") ? "D" : "both";
  (seenIn.get(k) ?? seenIn.set(k, new Set()).get(k)!).add(cls);
}
for (const [k, q] of existingByKey) {
  const s = seenIn.get(k)!;
  q.classes = s.has("both") || (s.has("D") && s.has("DA")) ? ["D", "DA"] : s.has("D") ? ["D"] : ["DA"];
}
const usedImages = new Set(existing.map((q) => q.image_url).filter(Boolean));
const existingQuestionText = new Set(existing.map((q) => norm(q.question_en)));

// ── New sign questions from the official sign files ──────────────────────────────────────────────────────────────
const stripOption = (m: string) => m.replace(/\s*\((option|pilihan)\s*\d+\)/i, "").trim();
const signPool = new Map<string, (typeof roadSigns)[number]>();
const seenImg = new Set<string>();
for (const s of [...roadSigns, ...wikipediaSigns]) {
  if (!s.img || s.type === "informational" || seenImg.has(s.img)) continue;
  seenImg.add(s.img);
  const k = norm(stripOption(s.meaning));
  if (!signPool.has(k)) signPool.set(k, s);
}
const allSigns = [...signPool.values()];
const clash = (a: string, b: string) => {
  const x = norm(stripOption(a));
  const y = norm(stripOption(b));
  return x === y || x.includes(y) || y.includes(x);
};
const fresh: BankQuestion[] = [];
for (const s of allSigns) {
  if (usedImages.has(s.img)) continue;
  const r = rng(`sign:${s.img}`);
  const pool = shuffle(allSigns.filter((o) => o.type === s.type && o !== s), r);
  const distractors: typeof allSigns = [];
  for (const o of pool) {
    if (distractors.length === 3) break;
    if (clash(o.meaning, s.meaning) || distractors.some((d) => clash(d.meaning, o.meaning))) continue;
    distractors.push(o);
  }
  if (distractors.length < 3) continue;
  const opts = shuffle([s, ...distractors], r);
  fresh.push({
    id: uuid(`sign:${s.img}`),
    category: "road-signs",
    topic: `signs-${s.type}`,
    set_id: "",
    order_index: 0,
    question_en: "What does this sign mean?",
    question_ms: "Apakah maksud papan tanda ini?",
    options_en: opts.map((o) => stripOption(o.meaning)),
    options_ms: opts.map((o) => stripOption(o.meaningMs)),
    correct_index: opts.indexOf(s),
    explanation_en: `${stripOption(s.meaning)}. ${s.action}`,
    explanation_ms: `${stripOption(s.meaningMs)}. ${s.actionMs}`,
    image_url: s.img,
    source_url: "Wikimedia Commons, Road signs in Malaysia (credits: docs/sign-sources.md)",
    classes: ["D", "DA"],
  });
}

// ── Hand-written batches ─────────────────────────────────────────────────────────────────────────────────────────
type Tuple = [string, Cat, string, string, string[], string[], string, string, string?];
for (const t of [...BATCH_A, ...BATCH_B, ...BATCH_C] as Tuple[]) {
  const [topic, category, qEn, qMs, oEn, oMs, eEn, eMs, flag] = t;
  if (existingQuestionText.has(norm(qEn))) continue; // never duplicate an existing question
  const r = rng(`written:${qEn}`);
  const order = shuffle([0, 1, 2, 3], r);
  const manual = /manual car|clutch/i.test(qEn);
  const auto = /automatic car/i.test(qEn) && !/class|licence/i.test(qEn);
  fresh.push({
    id: uuid(`written:${qEn}`),
    category,
    topic,
    set_id: "",
    order_index: 0,
    question_en: qEn,
    question_ms: qMs,
    options_en: order.map((i) => oEn[i]),
    options_ms: order.map((i) => oMs[i]),
    correct_index: order.indexOf(0),
    explanation_en: eEn,
    explanation_ms: eMs,
    image_url: null,
    source_url: "DriveMy, written from the KPP syllabus topics",
    classes: manual ? ["D"] : auto ? ["DA"] : ["D", "DA"],
    ...(flag === "uncertain" ? { uncertain: true } : {}),
  });
}

// ── New practice sets: 15 questions each, grouped by category ────────────────────────────────────────────────────
const practice: BankQuestion[] = [];
for (const cat of ["road-signs", "traffic-rules", "safety-principles"] as Cat[]) {
  const qs = fresh.filter((q) => q.category === cat);
  const prefix = cat === "road-signs" ? "signs" : cat === "traffic-rules" ? "rules" : "safety";
  qs.forEach((q, i) => practice.push({ ...q, set_id: `quiz-v2-${prefix}-${Math.floor(i / 15) + 1}`, order_index: (i % 15) + 1 }));
}

// ── New combined mocks: 70 questions, random uneven topic mix, random order ──────────────────────────────────────
const everyone = [...existingByKey.values(), ...fresh];
const mocks: BankQuestion[] = [];
const mockMix: Record<string, Record<Cat, number>> = {};
for (const cls of ["DA", "D"] as const) {
  for (let n = 3; n <= 8; n++) {
    const setId = `mock-${cls.toLowerCase()}-combined-${n}`;
    const r = rng(setId);
    // Uneven, different every set: signs 20–40 %, rules 35–55 %, the rest safety; never fewer than 8 of a kind.
    const ws = { "road-signs": 0.2 + r() * 0.2, "traffic-rules": 0.35 + r() * 0.2, "safety-principles": 0 } as Record<Cat, number>;
    ws["safety-principles"] = Math.max(0.12, 1 - ws["road-signs"] - ws["traffic-rules"]);
    const total = Object.values(ws).reduce((a, b) => a + b, 0);
    const counts = Object.fromEntries(Object.entries(ws).map(([c, w]) => [c, Math.max(8, Math.round((70 * w) / total))])) as Record<Cat, number>;
    counts["traffic-rules"] += 70 - (counts["road-signs"] + counts["traffic-rules"] + counts["safety-principles"]);
    mockMix[setId] = counts;
    const picked: BankQuestion[] = [];
    for (const cat of Object.keys(counts) as Cat[]) {
      const pool = shuffle(everyone.filter((q) => q.category === cat && q.classes.includes(cls)), r);
      picked.push(...pool.slice(0, counts[cat]));
    }
    shuffle(picked, r).forEach((q, i) =>
      mocks.push({ ...q, id: uuid(`${setId}:${keyOf(q)}`), set_id: setId, order_index: i + 1 }),
    );
  }
}

// ── Output ───────────────────────────────────────────────────────────────────────────────────────────────────────
const rows = [...practice, ...mocks];
fs.writeFileSync(
  "scripts/questions-bank-v2.generated.json",
  JSON.stringify({ newQuestions: practice.length, mockMix, practice }, null, 1) + "\n",
);

const lit = (s: string | null) => (s === null ? "NULL" : `'${s.replace(/'/g, "''")}'`);
const json = (xs: string[]) => `${lit(JSON.stringify(xs))}::jsonb`;
const values = rows
  .map((q) =>
    `  (${lit(q.id)}::uuid, ${lit(q.category)}, ${lit(q.topic)}, ${lit(q.set_id)}, ${q.order_index}, ${lit(q.question_en)}, ${lit(q.question_ms)}, ` +
    `${json(q.options_en)}, ${json(q.options_ms)}, ${q.correct_index}, ${lit(q.explanation_en)}, ${lit(q.explanation_ms)}, ${lit(q.image_url)}, ${lit(q.source_url)})`,
  )
  .join(",\n");

const grading = fs
  .readFileSync("supabase/migrations/20261108000100_kpp_textbook_question_bank.sql", "utf8")
  .split("-- ─── Update Authoritative Score Recompute Trigger for New Set IDs")[1]
  .replace(/^[^\n]*\n/, "")
  .replace(
    /IF NEW\.set_id IS NULL OR NEW\.set_id NOT IN \([\s\S]*?\) THEN/,
    // a function replacer: a "$'" in a replacement string would be read as a JS substitution pattern
    () => "IF NEW.set_id IS NULL OR NOT (\n      NEW.set_id IN ('mock-1', 'mock-2', 'mock-3')\n      OR NEW.set_id ~ '^mock-(da|d)-([1-6]|combined-[1-9])$'\n    ) THEN",
  );

const sql = `-- Question bank v2: ${practice.length} new practice questions (official sign files + hand-written KPP topics, EN/BM)
-- and twelve new 70-question combined mocks (mock-{da,d}-combined-3..8) with random, uneven topic mixes in random order.
-- Generated by scripts/build-question-bank-v2.ts; do not edit by hand.
--
-- Additive only. To roll back:
--   DELETE FROM public.kpp_questions WHERE set_id LIKE 'quiz-v2-%' OR set_id ~ '^mock-(da|d)-combined-[3-8]$';
--   ALTER TABLE public.kpp_questions DROP COLUMN topic;  -- after restoring the view and grant below
-- and re-run the recompute_exam_score definition from 20261108000100_kpp_textbook_question_bank.sql.

-- A finer KPP topic tag (e.g. 'junctions', 'signs-warning'); NULL on older rows, where category is the tag.
ALTER TABLE public.kpp_questions ADD COLUMN IF NOT EXISTS topic text;
GRANT SELECT (topic) ON public.kpp_questions TO anon, authenticated;

INSERT INTO public.kpp_questions (
  id, category, topic, set_id, order_index, question_en, question_ms, options_en, options_ms,
  correct_index, explanation_en, explanation_ms, image_url, source_url
) VALUES
${values}
ON CONFLICT (id) DO NOTHING;

-- The practice view also carries the topic tag (new column appended last).
CREATE OR REPLACE VIEW public.kpp_practice_questions
WITH (security_invoker = false, security_barrier = true)
AS
  SELECT
    id, category, set_id, order_index, question_en, question_ms, options_en, options_ms,
    correct_index, explanation_en, explanation_ms, image_url, source_url, created_at, topic
  FROM public.kpp_questions
  WHERE set_id = 'quiz-pool' OR set_id LIKE 'quiz-%';

GRANT SELECT ON public.kpp_practice_questions TO authenticated, anon;

-- ─── Grading accepts the new combined mock sets (same rules otherwise) ───────
${grading.trim()}
`;
fs.writeFileSync("supabase/migrations/20261130000100_question_bank_v2.sql", sql);

const unique = existingByKey.size + practice.length;
console.log({ existingUnique: existingByKey.size, newQuestions: practice.length, uniqueTotal: unique, mockRows: mocks.length });
console.log("by category", Object.fromEntries(["road-signs", "traffic-rules", "safety-principles"].map((c) => [c, everyone.filter((q) => q.category === c).length])));
console.log("uncertain", fresh.filter((q) => q.uncertain).map((q) => q.question_en));
console.log("mock mix", mockMix);
