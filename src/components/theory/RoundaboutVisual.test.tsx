import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { RoundaboutVisual } from "./RoundaboutVisual";
import { APPROACH_LANE_X, CENTRE, indicatorAt, routePath } from "./roundabout";

describe("roundabout routes", () => {
  it("keeps approach lanes on the left side of the central divider and generates valid paths", () => {
    expect(APPROACH_LANE_X.left).toBeLessThan(APPROACH_LANE_X.right);
    expect(APPROACH_LANE_X.right).toBeLessThan(CENTRE.x);

    expect(routePath("left-9", "left")).toContain(`M ${APPROACH_LANE_X.left} 240`);
    expect(routePath("straight-12", "left")).toContain(`M ${APPROACH_LANE_X.left} 240`);
    expect(routePath("right-3", "right")).toContain(`M ${APPROACH_LANE_X.right} 240`);
    expect(routePath("uturn-6", "right")).toContain(`M ${APPROACH_LANE_X.right} 240`);
  });

  it("times each indicator to the plan chosen", () => {
    expect(indicatorAt("left-entry", 0.1)).toBe("left");
    expect(indicatorAt("none-entry-left-exit", 0.2)).toBeNull();
    expect(indicatorAt("none-entry-left-exit", 0.8)).toBe("left");
    expect(indicatorAt("right-entry-left-exit", 0.3)).toBe("right");
    expect(indicatorAt("right-entry-left-exit", 0.8)).toBe("left");
    expect(indicatorAt(null, 0.5)).toBeNull();
  });
});

describe("RoundaboutVisual", () => {
  const setup = () => {
    const onSolved = vi.fn();
    const utils = render(<RoundaboutVisual lang="en" solved={{}} onSolved={onSolved} />);
    return { onSolved, ...utils };
  };

  it("starts the car centred in a valid lane, never on the divider", () => {
    const { container } = setup();
    const car = container.querySelector("[data-car-x]");
    expect(car).not.toBeNull();
    const x = Number(car!.getAttribute("data-car-x"));
    expect(x).toBe(APPROACH_LANE_X.left);
    expect(x).not.toBe(CENTRE.x);
  });

  it("shows a neutral preview immediately on lane pick and hides every verdict/answer cue until submit", () => {
    const { container, onSolved } = setup();
    fireEvent.click(screen.getByRole("button", { name: /Exit 1:/ }));
    expect(container.querySelector('[data-route="correct"]')).toBeNull();
    expect(container.querySelector('[data-route="driven"]')).toBeNull();
    expect(screen.queryByRole("status")).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Right lane/ }));
    expect(container.querySelector('[data-car-x]')?.getAttribute("data-car-x")).toBe(String(APPROACH_LANE_X.right));
    expect(container.querySelector('[data-route="preview"]')).not.toBeNull();
    expect(container.querySelector('[data-route="correct"]')).toBeNull();
    expect(container.querySelector('[data-route="driven"]')).toBeNull();
    expect(screen.queryByRole("status")).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Left on entry/ }));
    expect(container.querySelector('[data-route="correct"]')).toBeNull();
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
    expect(onSolved).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole("button", { name: "Test my route" }));
    expect(container.querySelector('[data-route="correct"]')).not.toBeNull();
    expect(container.querySelector('[data-route="driven"]')).not.toBeNull();
    expect(screen.getByRole("status")).toHaveTextContent("Wrong lane: use the left lane for this exit.");
  });

  it("clears feedback when retrying or changing lane/signal", () => {
    const { container } = setup();
    fireEvent.click(screen.getByRole("button", { name: /Exit 3:/ }));
    fireEvent.click(screen.getByRole("button", { name: /Right lane/ }));
    fireEvent.click(screen.getByRole("button", { name: /Left on entry/ }));
    fireEvent.click(screen.getByRole("button", { name: "Test my route" }));
    expect(screen.getByRole("status")).toHaveTextContent("Wrong signal: Signal right on entry, then left before your exit.");

    fireEvent.click(screen.getByRole("button", { name: /Right, then left/ }));
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
    expect(container.querySelector('[data-route="correct"]')).toBeNull();
    expect(container.querySelector('[data-route="preview"]')).not.toBeNull();
  });

  it("counts an exit once lane and signal are both right", () => {
    const { onSolved } = setup();
    fireEvent.click(screen.getByRole("button", { name: /Exit 1:/ }));
    fireEvent.click(screen.getByRole("button", { name: /Left lane/ }));
    fireEvent.click(screen.getByRole("button", { name: /Left on entry/ }));
    fireEvent.click(screen.getByRole("button", { name: "Test my route" }));
    expect(screen.getByRole("status")).toHaveTextContent("Correct.");
    expect(onSolved).toHaveBeenCalledWith("left-9");
  });

  it("works from the keyboard", () => {
    setup();
    fireEvent.keyDown(screen.getByRole("button", { name: /Exit 2:/ }), { key: "Enter" });
    expect(screen.getByRole("button", { name: /Exit 2:/ })).toHaveAttribute("aria-pressed", "true");
  });
});
