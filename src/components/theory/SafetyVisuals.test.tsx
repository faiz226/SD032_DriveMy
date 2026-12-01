import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { computeStoppingLayout, StoppingScene } from "./SafetyVisuals";

const SPEEDS = [
  { speedKmh: 20, thinkingMeters: 6, brakingMeters: 3 },
  { speedKmh: 30, thinkingMeters: 9, brakingMeters: 6 },
  { speedKmh: 40, thinkingMeters: 11, brakingMeters: 11 },
  { speedKmh: 60, thinkingMeters: 17, brakingMeters: 27 },
  { speedKmh: 70, thinkingMeters: 19, brakingMeters: 39 },
  { speedKmh: 80, thinkingMeters: 22, brakingMeters: 54 },
  { speedKmh: 90, thinkingMeters: 25, brakingMeters: 68 },
  { speedKmh: 100, thinkingMeters: 28, brakingMeters: 84 },
];

describe("Stopping distance proportional layout (H01)", () => {
  it("scales bar widths proportionally to thinking and braking distances across all speeds", () => {
    for (const s of SPEEDS) {
      for (const wet of [false, true]) {
        const brakingMeters = s.brakingMeters * (wet ? 2 : 1);
        const layout = computeStoppingLayout({
          speedKmh: s.speedKmh,
          thinkingMeters: s.thinkingMeters,
          brakingMeters,
          wet,
        });
        expect(layout.thinkingWidthPx / layout.brakingWidthPx).toBeCloseTo(
          s.thinkingMeters / brakingMeters,
          2,
        );
        expect(layout.totalWidthPx).toBeCloseTo(layout.thinkingWidthPx + layout.brakingWidthPx, 1);
      }
    }

    const dry30 = computeStoppingLayout({ speedKmh: 30, thinkingMeters: 9, brakingMeters: 6, wet: false });
    const wet100 = computeStoppingLayout({ speedKmh: 100, thinkingMeters: 28, brakingMeters: 168, wet: true });

    expect(wet100.totalWidthPx).toBeGreaterThan(dry30.totalWidthPx * 10);
    expect(wet100.totalDuration).toBeGreaterThan(dry30.totalDuration * 2.5);
  });

  it("renders SVG reaction & braking bars proportional to the computed metres", () => {
    const { container: c30 } = render(
      <StoppingScene lang="en" speedKmh={30} thinkingMeters={9} brakingMeters={6} wet={false} />,
    );
    const { container: c100 } = render(
      <StoppingScene lang="en" speedKmh={100} thinkingMeters={28} brakingMeters={168} wet={true} />,
    );

    const think30 = Number(c30.querySelector('[data-bar="thinking"]')?.getAttribute("width"));
    const brake30 = Number(c30.querySelector('[data-bar="braking"]')?.getAttribute("width"));
    const think100 = Number(c100.querySelector('[data-bar="thinking"]')?.getAttribute("width"));
    const brake100 = Number(c100.querySelector('[data-bar="braking"]')?.getAttribute("width"));

    expect(think30 / brake30).toBeCloseTo(9 / 6, 2);
    expect(think100 / brake100).toBeCloseTo(28 / 168, 2);
    expect(think100 + brake100).toBeGreaterThan((think30 + brake30) * 10);
  });
});
