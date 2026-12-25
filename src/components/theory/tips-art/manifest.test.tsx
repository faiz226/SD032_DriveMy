import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { DRIVING_TIPS } from "@/content/driving-tips";
import { TIP_VISUAL_MANIFEST } from "./manifest";
import { TipDiagram } from "../TipDiagram";

describe("TIP_VISUAL_MANIFEST", () => {
  it("maps every single DRIVING_TIPS entry 1:1 with zero missing or orphaned IDs", () => {
    const tipIds = new Set(DRIVING_TIPS.map((t) => t.id));
    const artIds = new Set(Object.keys(TIP_VISUAL_MANIFEST));

    const missing = [...tipIds].filter((id) => !artIds.has(id));
    const orphaned = [...artIds].filter((id) => !tipIds.has(id));

    expect(missing).toEqual([]);
    expect(orphaned).toEqual([]);
    expect(artIds.size).toBe(DRIVING_TIPS.length);
  });

  it("uses unique bespoke artIds and non-empty bilingual alt text", () => {
    const seenArtIds = new Set<string>();
    for (const tip of DRIVING_TIPS) {
      const entry = TIP_VISUAL_MANIFEST[tip.id];
      expect(seenArtIds.has(entry.artId), `Duplicate artId ${entry.artId}`).toBe(false);
      seenArtIds.add(entry.artId);
      expect(entry.alt.en.trim().length).toBeGreaterThan(10);
      expect(entry.alt.ms.trim().length).toBeGreaterThan(10);
    }
  });

  for (const lang of ["en", "ms"] as const) {
    it(`renders valid accessible SVGs for all tips in ${lang.toUpperCase()}`, () => {
      for (const tip of DRIVING_TIPS) {
        const html = renderToStaticMarkup(<TipDiagram tipId={tip.id} lang={lang} />);
        expect(html, `Missing SVG for ${tip.id} (${lang})`).toContain("<svg");
        expect(html, `Missing width for ${tip.id} (${lang})`).toContain('width="320"');
        expect(html, `Missing height for ${tip.id} (${lang})`).toContain('height="120"');
        expect(html, `Missing viewBox for ${tip.id} (${lang})`).toContain('viewBox="0 0 320 120"');
        const ariaMatch = html.match(/aria-label="([^"]*)"/);
        expect(ariaMatch?.[1]?.trim().length ?? 0, `Empty aria-label for ${tip.id} (${lang})`).toBeGreaterThan(0);
      }
    });
  }
});
