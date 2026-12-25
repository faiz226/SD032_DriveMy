import { act, fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { useTheme, useThemeSync } from "./useTheme";
import { useThemeStore } from "@/stores/themeStore";
import { SwapIcon } from "@/components/ui/swap-icon";

function TestHarness() {
  useThemeSync();
  const { isDark, setTheme } = useTheme();
  return (
    <div>
      <button
        type="button"
        onClick={() => setTheme(isDark ? "light" : "dark")}
        aria-label={isDark ? "Switch to light" : "Switch to dark"}
      >
        <SwapIcon id={isDark ? "sun" : "moon"}>
          <span data-testid="theme-icon">{isDark ? "sun" : "moon"}</span>
        </SwapIcon>
      </button>
      <span data-testid="mode">{isDark ? "dark" : "light"}</span>
    </div>
  );
}

describe("useThemeSync and SwapIcon", () => {
  beforeEach(() => {
    document.documentElement.className = "";
    delete document.documentElement.dataset.magicuiThemeVt;
    useThemeStore.setState({ theme: "dark" });
  });

  it("switches html class cleanly across repeated toggles without losing the icon or button", () => {
    render(<TestHarness />);
    const btn = screen.getByRole("button");

    expect(document.documentElement.classList.contains("dark")).toBe(true);
    expect(document.documentElement.classList.contains("light")).toBe(false);
    expect(screen.getByTestId("theme-icon")).toHaveTextContent("sun");

    // Repeated rapid toggles: dark -> light -> dark -> light -> dark
    for (const expected of ["light", "dark", "light", "dark"] as const) {
      act(() => {
        fireEvent.click(btn);
      });
      expect(document.documentElement.classList.contains(expected)).toBe(true);
      expect(document.documentElement.classList.contains(expected === "dark" ? "light" : "dark")).toBe(false);
      expect(screen.getByTestId("mode")).toHaveTextContent(expected);
      expect(screen.getByTestId("theme-icon")).toHaveTextContent(expected === "dark" ? "sun" : "moon");
      expect(btn).toBeVisible();
    }
  });
});
