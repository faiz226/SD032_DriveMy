import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { useLanguageStore } from "@/stores/languageStore";
import { LearnerPassCard } from "./LearnerPassCard";

describe("LearnerPassCard", () => {
  beforeEach(() => {
    useLanguageStore.setState({ language: "en" });
  });

  it("renders at the ISO/IEC 7810 ID-1 ratio with fictional demo data, non-overlapping stamp, and aspect-correct avatar", () => {
    render(
      <LearnerPassCard
        theoryPoints={60}
        practicalPoints={10}
        lReady={true}
        pReady={false}
        streakDays={4}
      />,
    );

    const card = screen.getByTestId("ldl-card-surface");
    expect(card.className).toContain("aspect-[85.6/53.98]");

    // Avatar stays square inside the 25x32 portrait box and never stretches vertically
    const portrait = screen.getByTestId("ldl-portrait-frame");
    expect(portrait.className).toContain("aspect-[25/32]");
    const avatar = portrait.querySelector("span");
    expect(avatar?.className).toContain("aspect-square");
    expect(avatar?.className).not.toContain("h-[82%]");

    // Non-overlapping demo stamp in footer (no rotated overlay across NAME / NO. K.P.)
    const stamp = screen.getByTestId("ldl-demo-stamp");
    expect(stamp).toHaveTextContent("DEMO · BUKAN LESEN SAH");
    expect(card.innerHTML).not.toContain("-rotate-18");

    expect(screen.getByText(/AISYAH BINTI SAMPLE/i)).toBeInTheDocument();
    expect(screen.getByText(/000000-00-0000/)).toBeInTheDocument();
    expect(screen.getByText(/NON-SCANNABLE/i)).toBeInTheDocument();
    expect(screen.getByText(/not a valid driving licence and not issued by JPJ/i)).toBeInTheDocument();
    expect(screen.getByText("60/85")).toBeInTheDocument();
    expect(screen.getByText("10/15")).toBeInTheDocument();
  });

  it("renders bilingual Bahasa Melayu labels cleanly", () => {
    useLanguageStore.setState({ language: "ms" });
    render(
      <LearnerPassCard
        theoryPoints={85}
        practicalPoints={15}
        lReady={true}
        pReady={true}
        streakDays={7}
      />,
    );

    expect(screen.getByText("Nama")).toBeInTheDocument();
    expect(screen.getByText("Kelas")).toBeInTheDocument();
    expect(screen.getByText("Tempoh")).toBeInTheDocument();
    expect(screen.getByText("Sedia P (Latihan)")).toBeInTheDocument();
    expect(screen.getByText(/bukan lesen memandu sah dan tidak dikeluarkan oleh JPJ/i)).toBeInTheDocument();
  });
});
