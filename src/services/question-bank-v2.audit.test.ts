/// <reference types="node" />
import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
// @ts-expect-error JS seed file lacks TypeScript declarations
import { KPP_TEXTBOOK_QUESTIONS } from "../../scripts/questions-kpp-textbook.js";
import bank from "../../scripts/questions-bank-v2.generated.json";

interface Row {
  id: string;
  category: string;
  topic: string;
  set_id: string;
  question_en: string;
  question_ms: string;
  options_en: string[];
  options_ms: string[];
  correct_index: number;
  explanation_en: string;
  explanation_ms: string;
  image_url: string | null;
}

const root = path.resolve(__dirname, "../..");
const practice = bank.practice as Row[];
const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
const key = (q: Pick<Row, "question_en" | "options_en" | "correct_index" | "image_url">) =>
  `${norm(q.question_en)}|${norm(q.options_en[q.correct_index])}|${q.image_url ?? ""}`;
const sql = fs.readFileSync(path.join(root, "supabase/migrations/20261130000100_question_bank_v2.sql"), "utf8");
const mockRows = [...sql.matchAll(/^ {2}\('[0-9a-f-]+'::uuid, '([a-z-]+)', '[a-z-]+', '(mock-(?:da|d)-combined-\d)', (\d+),/gm)].map(
  (m) => ({ category: m[1], set: m[2], order: Number(m[3]) }),
);

describe("question bank v2", () => {
  it("brings the bank past 600 unique questions with no duplicates", () => {
    const existing = new Set((KPP_TEXTBOOK_QUESTIONS as Row[]).map(key));
    const fresh = practice.map(key);
    expect(new Set(fresh).size).toBe(fresh.length);
    expect(fresh.filter((k) => existing.has(k))).toEqual([]);
    expect(new Set(practice.map((q) => q.id)).size).toBe(practice.length);
    expect(existing.size + fresh.length).toBeGreaterThanOrEqual(600);
  });

  it("gives every question EN and BM text, four distinct options, a key, an explanation and a topic tag", () => {
    for (const q of practice) {
      expect(q.question_en && q.question_ms && q.explanation_en && q.explanation_ms && q.topic, q.question_en).toBeTruthy();
      expect(new Set(q.options_en.map(norm)).size, q.question_en).toBe(4);
      expect(new Set(q.options_ms.map(norm)).size, q.question_en).toBe(4);
      expect(q.correct_index).toBeGreaterThanOrEqual(0);
      expect(q.correct_index).toBeLessThan(4);
      expect(q.set_id).toMatch(/^quiz-v2-(signs|rules|safety)-\d+$/);
    }
  });

  it("uses only official, credited sign files for images", () => {
    const credits = fs.readFileSync(path.join(root, "docs/sign-sources.md"), "utf8");
    for (const q of practice.filter((r) => r.image_url)) {
      const file = q.image_url!.replace("/signs/", "");
      expect(fs.existsSync(path.join(root, "public/signs", file)), file).toBe(true);
      expect(credits.includes(file), file).toBe(true);
    }
  });

  it("covers each category with a healthy count per topic", () => {
    const byTopic: Record<string, number> = {};
    for (const q of practice) byTopic[q.topic] = (byTopic[q.topic] ?? 0) + 1;
    expect(Object.keys(byTopic).length).toBeGreaterThanOrEqual(15);
    for (const cat of ["road-signs", "traffic-rules", "safety-principles"]) {
      expect(practice.filter((q) => q.category === cat).length, cat).toBeGreaterThanOrEqual(50);
    }
  });

  it("builds 70-question mocks in random order with uneven, different topic mixes", () => {
    const sets = [...new Set(mockRows.map((r) => r.set))];
    expect(sets).toHaveLength(12);
    const mixes = new Set<string>();
    for (const set of sets) {
      const rows = mockRows.filter((r) => r.set === set).sort((a, b) => a.order - b.order);
      expect(rows.map((r) => r.order)).toEqual(Array.from({ length: 70 }, (_, i) => i + 1));
      // never sorted by topic: the category changes many times along the paper
      const switches = rows.filter((r, i) => i > 0 && r.category !== rows[i - 1].category).length;
      expect(switches, set).toBeGreaterThan(20);
      const counts = ["road-signs", "traffic-rules", "safety-principles"].map((c) => rows.filter((r) => r.category === c).length);
      expect(Math.min(...counts), set).toBeGreaterThanOrEqual(8);
      mixes.add(counts.join("/"));
    }
    expect(mixes.size).toBeGreaterThan(6);
  });

  it("lets the grader accept the new combined sets", () => {
    expect(sql).toContain("NEW.set_id ~ '^mock-(da|d)-([1-6]|combined-[1-9])$'");
  });
});
