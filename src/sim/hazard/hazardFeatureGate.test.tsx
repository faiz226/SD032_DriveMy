import { cleanup, render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import { HAZARD_PERCEPTION_ENABLED } from "@/lib/features";
import { SimulationsPage } from "@/pages/SimulationsPage";
import { TheoryPage } from "@/pages/TheoryPage";
import { ModePanel } from "@/sim/ui/ModePanel";
import { SimulatorPage } from "@/sim/ui/SimulatorPage";
import type { SettingsProps } from "@/sim/ui/Settings";

const { hazardImportSpy } = vi.hoisted(() => ({
  hazardImportSpy: vi.fn(() => ({ HazardTest: () => <div data-testid="hazard-test" /> })),
}));
vi.mock("./HazardTest", () => hazardImportSpy());
vi.mock("../hazard/HazardTest", () => hazardImportSpy());

const langState = { language: "en" as "en" | "ms" };
vi.mock("@/hooks/useLanguage", () => ({
  useLanguage: () => ({
    language: langState.language,
    t: (key: string) => key,
  }),
}));
vi.mock("@/hooks/useProgressStats", () => ({
  useSimStats: () => ({ data: { completed: 0 }, isPending: false }),
}));
vi.mock("@/stores/authStore", () => ({
  useAuthStore: () => ({ user: { id: "learner" } }),
}));
vi.mock("@/hooks/useProgress", () => ({
  useTheoryProgressRows: () => ({ data: [], isPending: false, isError: false }),
  useUpdateTheoryProgress: () => ({ mutate: vi.fn(), reset: vi.fn(), isPending: false }),
}));

afterEach(() => {
  cleanup();
  langState.language = "en";
  vi.clearAllMocks();
});

const dummySettings: SettingsProps = {
  quality: "auto",
  detected: "medium",
  touch: "auto",
  voice: "on",
  gears: "off",
  funVoices: true,
  innerVoice: "male",
  onQuality: () => {},
  onTouch: () => {},
  onVoice: () => {},
  onGears: () => {},
  onFunVoices: () => {},
  onInnerVoice: () => {},
};

describe("Hazard Perception feature gate (disabled)", () => {
  it("keeps HAZARD_PERCEPTION_ENABLED set to false", () => {
    expect(HAZARD_PERCEPTION_ENABLED).toBe(false);
  });

  it.each(["en", "ms"] as const)("hides the hazard card and link on SimulationsPage (%s)", (lang) => {
    langState.language = lang;
    render(
      <MemoryRouter>
        <SimulationsPage />
      </MemoryRouter>,
    );

    expect(screen.queryByText(/hazard perception test|ujian persepsi bahaya/i)).toBeNull();
    const links = screen.queryAllByRole("link");
    expect(links.some((l) => l.getAttribute("href")?.includes("/hazard"))).toBe(false);
  });

  it("hides the hazard link on TheoryPage Hazards & safety tab while keeping safety content", () => {
    render(
      <MemoryRouter initialEntries={["/theory?tab=safety"]}>
        <TheoryPage />
      </MemoryRouter>,
    );

    expect(screen.getByText(/Part C defensive driving/i)).toBeTruthy();
    expect(screen.queryByText(/hazard perception test|ujian persepsi bahaya/i)).toBeNull();
    const links = screen.queryAllByRole("link");
    expect(links.some((l) => l.getAttribute("href")?.includes("/hazard"))).toBe(false);
  });

  it("hides the hazard option in ModePanel even if onHazard is passed", () => {
    render(
      <MemoryRouter>
        <ModePanel
          mode="practice"
          drill="hill-start"
          ready={true}
          onMode={() => {}}
          onDrill={() => {}}
          onStart={() => {}}
          onExplore={() => {}}
          onExit={() => {}}
          onHazard={() => {}}
          settings={dummySettings}
        />
      </MemoryRouter>,
    );

    expect(screen.queryByText(/hazard perception test|ujian persepsi bahaya/i)).toBeNull();
  });

  it("redirects /simulations/hazard to /simulations and never imports HazardTest", () => {
    render(
      <MemoryRouter initialEntries={["/simulations/hazard"]}>
        <Routes>
          <Route path="/simulations" element={<div data-testid="simulations-home">Simulations</div>} />
          <Route path="/simulations/:id" element={<SimulatorPage />} />
        </Routes>
      </MemoryRouter>,
    );

    expect(screen.getByTestId("simulations-home")).toBeTruthy();
    expect(screen.queryByTestId("hazard-test")).toBeNull();
    expect(hazardImportSpy).not.toHaveBeenCalled();
  });
});
