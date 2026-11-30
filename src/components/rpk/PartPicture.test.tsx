import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { RPK_TOPICS } from "@/content/rpk-rsm";
import { HOTSPOTS } from "./PartArt";
import { PartPicture } from "./PartPicture";
import { PART_PHOTOS } from "./photos";

describe("part pictures", () => {
  it("has exactly one hotspot position for every step, in both languages", () => {
    for (const topic of RPK_TOPICS) {
      expect(HOTSPOTS[topic.id], topic.id).toHaveLength(topic.steps.en.length);
      expect(topic.steps.ms).toHaveLength(topic.steps.en.length);
      for (const [x, y] of HOTSPOTS[topic.id]) {
        expect(x).toBeGreaterThan(0);
        expect(x).toBeLessThan(400);
        expect(y).toBeGreaterThan(0);
        expect(y).toBeLessThan(300);
      }
    }
  });

  it("offers a perimeter button per step that selects, lights and reports hover", () => {
    const topic = RPK_TOPICS[0];
    const onSelect = vi.fn();
    const onHover = vi.fn();
    const { container } = render(
      <PartPicture
        topicId={topic.id}
        label="Car"
        stepCount={topic.steps.en.length}
        active={1}
        stepName={(i) => `Step ${i + 1}`}
        onSelect={onSelect}
        onHover={onHover}
      />,
    );
    // Every step has a perimeter or off-camera button, plus zoom controls for inspecting the photo (F01/F6).
    expect(screen.getAllByRole("button", { name: /^Step / })).toHaveLength(topic.steps.en.length);
    expect(screen.getByRole("button", { name: "Zoom photo" })).toBeInTheDocument();
    const step2Btn = screen.getByRole("button", { name: "Step 2" });
    expect(step2Btn).toHaveAttribute("aria-pressed", "true");
    // Numbered pins sit on perimeter rails outside the photo, never covering the part.
    expect(step2Btn.closest("[data-rpk-rail]")).not.toBeNull();
    expect(container.querySelectorAll("[data-rpk-target]")).toHaveLength(
      PART_PHOTOS[topic.id]?.spots.filter(Boolean).length ?? 7,
    );
    fireEvent.click(screen.getByRole("button", { name: "Step 3" }));
    expect(onSelect).toHaveBeenCalledWith(2);
    fireEvent.pointerEnter(screen.getByRole("button", { name: "Step 4" }));
    expect(onHover).toHaveBeenCalledWith(3);
  });

  it("shows Pin 1 (handbrake) and a persisted seated posture guide toggle on rsm-position (F01/F02)", () => {
    localStorage.clear();
    const topic = RPK_TOPICS.find((item) => item.id === "rsm-position")!;
    const { container } = render(
      <PartPicture
        topicId={topic.id}
        label="Seated position"
        stepCount={topic.steps.en.length}
        active={null}
        stepName={(i) => `Step ${i + 1}`}
        onSelect={vi.fn()}
        onHover={vi.fn()}
      />,
    );
    expect(container.querySelector('[data-rpk-target="0"]')).not.toBeNull();
    expect(container.querySelector('[data-rpk-posture-overlay="true"]')).not.toBeNull();
    const toggleBtn = screen.getByRole("button", { name: /Hide posture guide/i });
    fireEvent.click(toggleBtn);
    expect(container.querySelector('[data-rpk-posture-overlay="true"]')).toBeNull();
    expect(localStorage.getItem("drivemy-rpk-posture")).toBe("false");
  });

  it("places pinpoint targets by percentage on the photo and falls back to the drawing if it will not load", () => {
    const topic = RPK_TOPICS[1];
    const photo = {
      src: "/rpk/test.jpg",
      spots: topic.steps.en.map((_, i): [number, number] => [10 + i * 10, 25 + i * 5]),
    };
    const { container } = render(
      <PartPicture
        topicId={topic.id}
        label="Engine bay photo"
        stepCount={topic.steps.en.length}
        active={null}
        stepName={(i) => `Step ${i + 1}`}
        onSelect={vi.fn()}
        onHover={vi.fn()}
        photo={photo}
      />,
    );
    const image = screen.getByRole("img", { name: "Engine bay photo" });
    expect(image.tagName).toBe("IMG");
    expect(container.querySelector('[data-rpk-target="0"]')).toHaveStyle({
      left: "10%",
      top: "25%",
    });
    expect(container.querySelector('[data-rpk-target="2"]')).toHaveStyle({
      left: "30%",
      top: "35%",
    });
    fireEvent.error(image);
    expect(screen.queryByRole("img", { name: "Engine bay photo" })?.tagName).not.toBe("IMG");
    // back on the drawing, whose positions are the 400 x 300 ones, as percentages
    const [x, y] = HOTSPOTS[topic.id][0];
    expect(container.querySelector('[data-rpk-target="0"]')).toHaveStyle({
      left: `${(x / 400) * 100}%`,
      top: `${(y / 300) * 100}%`,
    });
  });
});
