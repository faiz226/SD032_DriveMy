import { describe, expect, it } from "vitest";
import { DRIVING_TIPS } from "./driving-tips";
import { LAW_DISCLAIMER, ROAD_LAWS } from "./road-laws";
import { TIP_SOURCES } from "./tip-sources";

const filled = (s: string | undefined) => typeof s === "string" && s.trim().length > 0;

describe("driving tips", () => {
  it("has 60–100 tips with unique ids", () => {
    expect(DRIVING_TIPS.length).toBeGreaterThanOrEqual(60);
    expect(DRIVING_TIPS.length).toBeLessThanOrEqual(100);
    expect(new Set(DRIVING_TIPS.map((t) => t.id)).size).toBe(DRIVING_TIPS.length);
  });

  it.each(DRIVING_TIPS.map((t) => [t.id, t] as const))("%s has EN and BM text, a why line, a category and a known source", (_, tip) => {
    expect(filled(tip.text.en) && filled(tip.text.ms)).toBe(true);
    expect(filled(tip.why.en) && filled(tip.why.ms)).toBe(true);
    expect(["circuit", "road", "culture", "test-day"]).toContain(tip.category);
    expect(tip.sources.length).toBeGreaterThan(0);
    for (const s of tip.sources) expect(TIP_SOURCES).toHaveProperty(s);
  });

  it("only circuit tips carry a simulator station", () => {
    for (const tip of DRIVING_TIPS) if (tip.simStation) expect(tip.category).toBe("circuit");
  });

  it("covers every simulator station at least once", () => {
    const stations = new Set(DRIVING_TIPS.map((t) => t.simStation).filter(Boolean));
    for (const s of ["hill-start", "side-parking", "parallel-parking", "s-curve", "z-curve", "ramp-test", "road-merging"]) {
      expect(stations).toContain(s);
    }
  });
});

describe("road laws", () => {
  it("has unique ids and a bilingual disclaimer", () => {
    expect(new Set(ROAD_LAWS.map((l) => l.id)).size).toBe(ROAD_LAWS.length);
    expect(filled(LAW_DISCLAIMER.en) && filled(LAW_DISCLAIMER.ms)).toBe(true);
  });

  it.each(ROAD_LAWS.map((l) => [l.id, l] as const))("%s has EN and BM title, summary and penalty, a legal basis and a known source", (_, law) => {
    for (const t of [law.title, law.summary, law.penalty]) expect(filled(t.en) && filled(t.ms)).toBe(true);
    expect(filled(law.legalBasis)).toBe(true);
    expect(filled(law.category)).toBe(true);
    expect(law.sources.length).toBeGreaterThan(0);
    for (const s of law.sources) expect(TIP_SOURCES).toHaveProperty(s);
  });
});

describe("sources", () => {
  it("every source has an https/http URL and an ISO access date", () => {
    for (const s of Object.values(TIP_SOURCES)) {
      expect(s.url).toMatch(/^https?:\/\//);
      expect(s.accessed).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    }
  });
});
