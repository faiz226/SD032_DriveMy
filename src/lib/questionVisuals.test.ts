import { describe, expect, it } from "vitest";
import { resolveQuestionVisual } from "./questionVisuals";

describe("resolveQuestionVisual", () => {
  it("returns null when question already has an explicit image_url", () => {
    expect(
      resolveQuestionVisual({
        image_url: "/signs/e846f69e41c180a7.svg",
        question_en: "When entering a roundabout, who has priority?",
      }),
    ).toBeNull();
  });

  it("matches official JPJ roundabout sign for roundabout questions", () => {
    const res = resolveQuestionVisual({
      image_url: null,
      question_en: "You want to take the first exit at a two-lane roundabout. How do you enter?",
    });
    expect(res).not.toBeNull();
    expect(res?.kind).toBe("sign");
    expect(res?.src).toMatch(/^\/signs\//);
  });

  it("matches real RPK/RSM mirror photo for side mirror & blind spot questions", () => {
    const res = resolveQuestionVisual({
      image_url: null,
      question_en: "What should you see in the side mirror before returning to your lane?",
    });
    expect(res).not.toBeNull();
    expect(res?.kind).toBe("photo");
    expect(res?.src).toBe("/rpk/mirrors-1200.webp");
  });

  it("matches top-view diagram for overtaking on the left and automatic accelerator questions (H04)", () => {
    const overtake = resolveQuestionVisual({
      image_url: null,
      question_en: "When may you overtake on the left?",
    });
    expect(overtake?.kind).toBe("diagram");
    expect(overtake?.diagramId).toBe("overtake-left");

    const autoAccel = resolveQuestionVisual({
      image_url: null,
      question_en: "During the pre-drive routine, how should you use the accelerator when starting an automatic car?",
    });
    expect(autoAccel?.kind).toBe("diagram");
    expect(autoAccel?.diagramId).toBe("pedals-auto");
  });

  it("returns null for abstract rule questions with no direct sign or car part", () => {
    expect(
      resolveQuestionVisual({
        image_url: null,
        question_en: "What is the minimum age to hold a probationary Class D driving licence?",
      }),
    ).toBeNull();
  });
});
