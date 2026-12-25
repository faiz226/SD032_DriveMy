import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { axe } from "vitest-axe";
import { canRenderAmbient3D, HighwayHorizon } from "./HighwayHorizon";

describe("HighwayHorizon", () => {
  it("stays aria-hidden and pointer-events-none with a static fallback when WebGL is unavailable", async () => {
    expect(canRenderAmbient3D()).toBe(false);
    const { container } = render(<HighwayHorizon />);
    const root = container.firstElementChild as HTMLElement;
    expect(root).toHaveAttribute("aria-hidden", "true");
    expect(root.className).toContain("pointer-events-none");
    expect((await axe(container)).violations).toEqual([]);
  });
});
