import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { DRIVING_TIPS, type TipCategory } from "@/content/driving-tips";
import { TipStudyDeck } from "./TipStudyDeck";

const sampleTips = DRIVING_TIPS.slice(0, 4);
const LABELS: Record<TipCategory, string> = {
  circuit: "JPJ circuit",
  road: "Real roads",
  culture: "Malaysian roads",
  "test-day": "Test day",
};

function renderDeck(overrides: Partial<React.ComponentProps<typeof TipStudyDeck>> = {}) {
  const onOpenAll = vi.fn();
  const utils = render(
    <TipStudyDeck
      tips={sampleTips}
      lang="en"
      categoryLabels={LABELS}
      filterKey="all:"
      onOpenAll={onOpenAll}
      {...overrides}
    />,
  );
  return { ...utils, onOpenAll };
}

describe("TipStudyDeck", () => {
  it("starts at Tip 1 and navigates with Next/Previous buttons to end state without looping", () => {
    renderDeck();
    expect(screen.getByText("Tip 1 of 4")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Previous" })).toBeDisabled();

    fireEvent.click(screen.getByRole("button", { name: "Next tip" }));
    expect(screen.getByText("Tip 2 of 4")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Next tip" }));
    fireEvent.click(screen.getByRole("button", { name: "Next tip" }));
    expect(screen.getByText("Tip 4 of 4")).toBeInTheDocument();

    // Last card advances to completion state instead of wrapping to Tip 1.
    fireEvent.click(screen.getByRole("button", { name: "Finish deck" }));
    expect(screen.getByText("All 4 tips reviewed")).toBeInTheDocument();

    // Explicit Back to start resets cleanly.
    fireEvent.click(screen.getAllByRole("button", { name: "Back to start" })[0]);
    expect(screen.getByText("Tip 1 of 4")).toBeInTheDocument();
  });

  it("supports Left/Right keyboard arrows inside the deck region", () => {
    renderDeck();
    const region = screen.getByRole("region", { name: "Driving tips study deck" });
    fireEvent.keyDown(region, { key: "ArrowRight" });
    expect(screen.getByText("Tip 2 of 4")).toBeInTheDocument();
    fireEvent.keyDown(region, { key: "ArrowLeft" });
    expect(screen.getByText("Tip 1 of 4")).toBeInTheDocument();
  });

  it("handles horizontal swipe left/right while ignoring vertical scroll gestures", () => {
    renderDeck();
    const card = screen.getByTestId("tip-deck-card");

    // Vertical drag should NOT advance.
    fireEvent.pointerDown(card, { pointerId: 1, button: 0, isPrimary: true, clientX: 200, clientY: 200, timeStamp: 0 });
    fireEvent.pointerMove(card, { pointerId: 1, clientX: 204, clientY: 310, timeStamp: 80 });
    fireEvent.pointerUp(card, { pointerId: 1, clientX: 204, clientY: 310, timeStamp: 120 });
    expect(screen.getByText("Tip 1 of 4")).toBeInTheDocument();

    // Horizontal swipe LEFT -> Next tip.
    fireEvent.pointerDown(card, { pointerId: 2, button: 0, isPrimary: true, clientX: 280, clientY: 200, timeStamp: 200 });
    fireEvent.pointerMove(card, { pointerId: 2, clientX: 240, clientY: 202, timeStamp: 240 });
    fireEvent.pointerMove(card, { pointerId: 2, clientX: 160, clientY: 202, timeStamp: 280 });
    fireEvent.pointerUp(card, { pointerId: 2, clientX: 160, clientY: 202, timeStamp: 300 });
    expect(screen.getByText("Tip 2 of 4")).toBeInTheDocument();

    // Horizontal swipe RIGHT -> Previous tip.
    const card2 = screen.getByTestId("tip-deck-card");
    fireEvent.pointerDown(card2, { pointerId: 3, button: 0, isPrimary: true, clientX: 120, clientY: 200, timeStamp: 400 });
    fireEvent.pointerMove(card2, { pointerId: 3, clientX: 160, clientY: 202, timeStamp: 440 });
    fireEvent.pointerMove(card2, { pointerId: 3, clientX: 250, clientY: 202, timeStamp: 480 });
    fireEvent.pointerUp(card2, { pointerId: 3, clientX: 250, clientY: 202, timeStamp: 500 });
    expect(screen.getByText("Tip 1 of 4")).toBeInTheDocument();
  });

  it("does not turn expanded Why & sources text into a swipe surface", () => {
    renderDeck();
    fireEvent.click(screen.getByRole("button", { name: "Why & sources" }));
    const whyText = screen.getByText(sampleTips[0].why.en);
    fireEvent.pointerDown(whyText, { pointerId: 4, button: 0, isPrimary: true, clientX: 280, clientY: 200, timeStamp: 0 });
    fireEvent.pointerMove(whyText, { pointerId: 4, clientX: 100, clientY: 200, timeStamp: 80 });
    fireEvent.pointerUp(whyText, { pointerId: 4, clientX: 100, clientY: 200, timeStamp: 120 });
    expect(screen.getByText("Tip 1 of 4")).toBeInTheDocument();
  });

  it("resets safely to Tip 1 when filterKey changes and handles empty results", () => {
    const { rerender } = renderDeck({ filterKey: "all:" });
    fireEvent.click(screen.getByRole("button", { name: "Next tip" }));
    expect(screen.getByText("Tip 2 of 4")).toBeInTheDocument();

    rerender(
      <TipStudyDeck
        tips={sampleTips.slice(0, 2)}
        lang="en"
        categoryLabels={LABELS}
        filterKey="circuit:"
        onOpenAll={vi.fn()}
      />,
    );
    expect(screen.getByText("Tip 1 of 2")).toBeInTheDocument();

    rerender(
      <TipStudyDeck
        tips={[]}
        lang="ms"
        categoryLabels={LABELS}
        filterKey="circuit:zzz"
        onOpenAll={vi.fn()}
      />,
    );
    expect(screen.getByText("Tiada tip sepadan.")).toBeInTheDocument();
  });

  it("renders Bahasa Melayu labels and invokes onOpenAll from completion state", () => {
    const { onOpenAll } = renderDeck({ lang: "ms" });
    expect(screen.getByText("Tip 1 daripada 4")).toBeInTheDocument();
    // Advance to completion state and click Lihat senarai.
    const region = screen.getByRole("region", { name: "Dek belajar tip memandu" });
    for (let i = 0; i < 4; i++) fireEvent.keyDown(region, { key: "ArrowRight" });
    fireEvent.click(screen.getByRole("button", { name: "Lihat senarai" }));
    expect(onOpenAll).toHaveBeenCalledOnce();
  });
});
