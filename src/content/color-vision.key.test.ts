// Audit of the colour test (report 4, Task D). The key below was typed out separately from color-vision.ts, from the
// published Ishihara key, and each normal reading was also read from the plate image itself by separating the figure
// colour from the ground (scripts/colour-plate-masks.py, evidence-report4/colour/). A change to the stored key that is
// not a change to this table fails here.
import { existsSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { PLATES, plateImage, readPlate, scoreTest } from "./color-vision";
import { translate } from "@/lib/translations";

// plate: [normal vision, red-green deficiency] ("-" = nothing) and, for 22-25, [normal, protan, deutan]
const KEY: Record<number, [string, string] | [string, string, string]> = {
  1: ["12", "12"], 2: ["8", "3"], 3: ["6", "5"], 4: ["29", "70"], 5: ["57", "35"], 6: ["5", "2"], 7: ["3", "5"], 8: ["15", "17"], 9: ["74", "21"],
  10: ["2", "-"], 11: ["6", "-"], 12: ["97", "-"], 13: ["45", "-"], 14: ["5", "-"], 15: ["7", "-"], 16: ["16", "-"], 17: ["73", "-"],
  18: ["-", "5"], 19: ["-", "2"], 20: ["-", "45"], 21: ["-", "73"],
  22: ["26", "6", "2"], 23: ["42", "2", "4"], 24: ["35", "5", "3"], 25: ["96", "6", "9"],
};

describe("every stored answer equals the published key", () => {
  it.each(PLATES.map(p => [p.n, p] as const))("plate %i", (n, plate) => {
    const [normal, a, b] = KEY[n];
    expect(plate.normal ?? "-").toBe(normal);
    if (b !== undefined) {
      expect(plate.protan).toBe(a);
      expect(plate.deutan).toBe(b);
    } else if (n > 1) {
      expect(plate.redGreen ?? "-").toBe(a);
    }
  });

  it("has an image for every plate", () => {
    for (const p of PLATES) expect(existsSync(path.join(process.cwd(), "public", plateImage(p.n))), `plate ${p.n}`).toBe(true);
  });
});

const normalAnswers = () => Object.fromEntries(PLATES.map(p => [p.n, p.normal ?? ""])) as Record<number, string>;

describe("every boundary of the score", () => {
  it("is clear only when all 24 plates after plate 1 read normal", () => {
    expect(scoreTest(normalAnswers())).toMatchObject({ outcome: "clear", normal: 25, differ: 0 });
  });

  it.each(Array.from({ length: 24 }, (_, i) => i + 1))("with %i plates read differently it asks for a check and counts them exactly", differing => {
    const answers = normalAnswers();
    // make the first `differing` plates after plate 1 read differently (a wrong number on every plate)
    for (const p of PLATES.slice(1, 1 + differing)) answers[p.n] = "99";
    const result = scoreTest(answers);
    expect(result.outcome).toBe("check");
    expect(result.differ).toBe(differing);
    expect(result.normal).toBe(25 - differing);
  });

  it("is invalid whenever plate 1 is not 12, whatever the other plates say", () => {
    for (const first of ["", "1", "21", "13", "99"]) expect(scoreTest({ ...normalAnswers(), 1: first }).outcome).toBe("invalid");
  });

  it("is invalid with no answers at all, and never claims 'clear' for a blank test", () => {
    const blank = scoreTest({});
    expect(blank.outcome).toBe("invalid");
  });

  it("reads typing the same number with spaces, zeros or punctuation as that number", () => {
    const plate = PLATES[3]; // 29
    for (const typed of ["29", "029", " 29 ", "2 9", "29."]) expect(readPlate(plate, typed)).toBe("normal");
    expect(readPlate(plate, "92")).toBe("other");
    expect(readPlate(plate, "70")).toBe("redGreen");
  });
});

describe("the result messages state the score they show", () => {
  it.each(["en", "ms"] as const)("%s: the check title carries the differing count and the body the red-green count", lang => {
    const answers = normalAnswers();
    answers[2] = "3";   // red-green reading
    answers[3] = "99";  // a different wrong answer
    answers[10] = "";   // no number on a plate everyone with normal vision reads
    const result = scoreTest(answers);
    expect(result).toMatchObject({ outcome: "check", differ: 3, redGreen: 2 });
    expect(translate("color.result.check.title", lang, { count: result.differ })).toContain("3");
    expect(translate("color.result.check.title", lang, { count: result.differ })).toContain("24");
    expect(translate("color.result.check.body", lang, { redGreen: result.redGreen })).toContain("2");
  });

  it("the clear message says all 25 plates, and the plate count is 25", () => {
    expect(PLATES).toHaveLength(25);
    expect(translate("color.result.clear.body", "en")).toContain("25");
  });
});
