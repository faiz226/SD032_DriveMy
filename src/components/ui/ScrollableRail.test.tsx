import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { RailChevronButton, useScrollableRail } from "./ScrollableRail";

function TestRail({ activeKey = "a" }: { activeKey?: string }) {
  const { railRef, canScrollLeft, canScrollRight, scrollByStep, onRailFocus, railDataProps } =
    useScrollableRail<HTMLDivElement>(activeKey);
  return (
    <div className="flex items-center gap-1">
      {canScrollLeft && (
        <RailChevronButton direction="left" label="Scroll left" onClick={() => scrollByStep(-1)} />
      )}
      <div
        ref={railRef}
        data-testid="rail"
        onFocus={onRailFocus}
        {...railDataProps}
      >
        <button type="button" aria-pressed={activeKey === "a"}>All</button>
        <button type="button" aria-pressed={activeKey === "b"}>Circuit</button>
        <button type="button" aria-pressed={activeKey === "c"}>Real roads</button>
      </div>
      {canScrollRight && (
        <RailChevronButton direction="right" label="Scroll right" onClick={() => scrollByStep(1)} />
      )}
    </div>
  );
}

function setMetrics(el: HTMLElement, { scrollWidth, clientWidth, scrollLeft }: { scrollWidth: number; clientWidth: number; scrollLeft: number }) {
  Object.defineProperty(el, "scrollWidth", { configurable: true, value: scrollWidth });
  Object.defineProperty(el, "clientWidth", { configurable: true, value: clientWidth });
  Object.defineProperty(el, "scrollLeft", { configurable: true, writable: true, value: scrollLeft });
}

describe("useScrollableRail", () => {
  it("shows no edge fades or chevrons when content fits without overflow", () => {
    render(<TestRail />);
    const rail = screen.getByTestId("rail");
    setMetrics(rail, { scrollWidth: 300, clientWidth: 320, scrollLeft: 0 });
    fireEvent.scroll(rail);

    expect(rail.getAttribute("data-fade-left")).toBeNull();
    expect(rail.getAttribute("data-fade-right")).toBeNull();
    expect(screen.queryByRole("button", { name: "Scroll left" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Scroll right" })).toBeNull();
  });

  it("shows only right fade and right chevron at scrollLeft=0, both mid-scroll, and only left at the end", () => {
    render(<TestRail />);
    const rail = screen.getByTestId("rail");
    setMetrics(rail, { scrollWidth: 600, clientWidth: 300, scrollLeft: 0 });
    fireEvent.scroll(rail);

    expect(rail.getAttribute("data-fade-left")).toBeNull();
    expect(rail.getAttribute("data-fade-right")).toBe("true");
    expect(screen.queryByRole("button", { name: "Scroll left" })).toBeNull();
    expect(screen.getByRole("button", { name: "Scroll right" })).toBeInTheDocument();

    // Mid-scroll
    rail.scrollLeft = 120;
    fireEvent.scroll(rail);
    expect(rail.getAttribute("data-fade-left")).toBe("true");
    expect(rail.getAttribute("data-fade-right")).toBe("true");
    expect(screen.getByRole("button", { name: "Scroll left" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Scroll right" })).toBeInTheDocument();

    // Far right end
    rail.scrollLeft = 300;
    fireEvent.scroll(rail);
    expect(rail.getAttribute("data-fade-left")).toBe("true");
    expect(rail.getAttribute("data-fade-right")).toBeNull();
    expect(screen.getByRole("button", { name: "Scroll left" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Scroll right" })).toBeNull();
  });

  it("scrolls horizontally when chevron button is clicked", () => {
    render(<TestRail />);
    const rail = screen.getByTestId("rail");
    setMetrics(rail, { scrollWidth: 600, clientWidth: 300, scrollLeft: 0 });
    const scrollBySpy = vi.fn();
    rail.scrollBy = scrollBySpy;
    fireEvent.scroll(rail);

    fireEvent.click(screen.getByRole("button", { name: "Scroll right" }));
    expect(scrollBySpy).toHaveBeenCalledTimes(1);
    expect(scrollBySpy.mock.calls[0][0].left).toBeGreaterThan(0);
  });

  it("scrolls an off-screen focused button horizontally inside the rail without moving window", () => {
    const windowScrollSpy = vi.spyOn(window, "scrollTo").mockImplementation(() => {});
    render(<TestRail />);
    const rail = screen.getByTestId("rail");
    setMetrics(rail, { scrollWidth: 600, clientWidth: 200, scrollLeft: 0 });
    const scrollToSpy = vi.fn();
    rail.scrollTo = scrollToSpy;
    rail.getBoundingClientRect = () => ({ left: 0, right: 200, top: 0, bottom: 44, width: 200, height: 44, x: 0, y: 0, toJSON: () => ({}) });

    const lastBtn = screen.getByRole("button", { name: "Real roads" });
    lastBtn.getBoundingClientRect = () => ({ left: 260, right: 360, top: 0, bottom: 44, width: 100, height: 44, x: 260, y: 0, toJSON: () => ({}) });

    fireEvent.focus(lastBtn);
    expect(scrollToSpy).toHaveBeenCalledTimes(1);
    expect(scrollToSpy.mock.calls[0][0].left).toBeGreaterThan(0);
    expect(windowScrollSpy).not.toHaveBeenCalled();
    windowScrollSpy.mockRestore();
  });

  it("renders chevrons in a non-overlaying gutter hidden below 380px", () => {
    render(<TestRail />);
    const rail = screen.getByTestId("rail");
    setMetrics(rail, { scrollWidth: 600, clientWidth: 300, scrollLeft: 100 });
    fireEvent.scroll(rail);

    const leftBtn = screen.getByRole("button", { name: "Scroll left" });
    const rightBtn = screen.getByRole("button", { name: "Scroll right" });
    for (const btn of [leftBtn, rightBtn]) {
      expect(btn.className).not.toContain("absolute");
      expect(btn.className).toContain("min-[380px]:inline-flex");
    }
  });
});
