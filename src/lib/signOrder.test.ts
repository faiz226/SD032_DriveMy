import { describe, expect, it } from "vitest";
import { roadSigns, type RoadSignItem } from "@/content/theory";
import { orderSignsWithPairs } from "./signOrder";

function stubSign(id: string, type: RoadSignItem["type"], name: string): RoadSignItem {
  return {
    id,
    type,
    name,
    nameMs: name,
    desc: name,
    descMs: name,
    meaning: name,
    meaningMs: name,
    action: name,
    actionMs: name,
    source: "test",
    img: `/signs/${id}.svg`,
  };
}

describe("orderSignsWithPairs", () => {
  it("places left/right mirror pairs back-to-back with left first and aligned to an even index", () => {
    const input = [
      stubSign("a", "warning", "Crossroads ahead"),
      stubSign("b", "warning", "Double curve to the right"),
      stubSign("c", "warning", "Slippery road"),
      stubSign("d", "warning", "Double curve to the left"),
    ];
    const ordered = orderSignsWithPairs(input);
    expect(ordered.map((s) => s.id)).toEqual(["a", "c", "d", "b"]);
    const leftIdx = ordered.findIndex((s) => s.id === "d");
    const rightIdx = ordered.findIndex((s) => s.id === "b");
    expect(leftIdx % 2).toBe(0);
    expect(rightIdx).toBe(leftIdx + 1);
  });

  it("pairs start/end expressway and temporary left/middle/right signs in the live catalogue", () => {
    const ordered = orderSignsWithPairs(roadSigns);
    expect(ordered).toHaveLength(roadSigns.length);

    const startIdx = ordered.findIndex((s) => s.id === "wiki-info-malaysia-expressway-e32-expressway-begins");
    const endIdx = ordered.findIndex((s) => s.id === "wiki-info-malaysia-expressway-e32-expressway-ends");
    expect(startIdx).toBeGreaterThanOrEqual(0);
    expect(endIdx).toBe(startIdx + 1);

    const passLeft = ordered.findIndex((s) => s.id === "wiki-temp-ikut-kiri-2");
    const passRight = ordered.findIndex((s) => s.id === "wiki-temp-ikut-kanan-2");
    expect(passLeft).toBeGreaterThanOrEqual(0);
    expect(passRight).toBe(passLeft + 1);
  });
});
