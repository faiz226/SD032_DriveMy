import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { StepNextBar } from "./StepNextBar";

describe("StepNextBar", () => {
  it("invokes onPrev and onNext when enabled", () => {
    const onPrev = vi.fn();
    const onNext = vi.fn();
    render(
      <StepNextBar
        onPrev={onPrev}
        onNext={onNext}
        prevLabel="Previous"
        nextLabel="Next tip"
        statusText="Tip 2 of 5"
      />,
    );
    expect(screen.getByText("Tip 2 of 5")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Previous" }));
    fireEvent.click(screen.getByRole("button", { name: "Next tip" }));
    expect(onPrev).toHaveBeenCalledOnce();
    expect(onNext).toHaveBeenCalledOnce();
  });

  it("respects disabled bounds", () => {
    const onPrev = vi.fn();
    const onNext = vi.fn();
    render(
      <StepNextBar
        onPrev={onPrev}
        onNext={onNext}
        prevLabel="Previous"
        nextLabel="Next tip"
        prevDisabled
        nextDisabled
      />,
    );
    const prev = screen.getByRole("button", { name: "Previous" });
    const next = screen.getByRole("button", { name: "Next tip" });
    expect(prev).toBeDisabled();
    expect(next).toBeDisabled();
    fireEvent.click(prev);
    fireEvent.click(next);
    expect(onPrev).not.toHaveBeenCalled();
    expect(onNext).not.toHaveBeenCalled();
  });
});
