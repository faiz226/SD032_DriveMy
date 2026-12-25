import type { TipArtEntry } from "./primitives";
import { CIRCUIT_TIP_ART } from "./circuitTips";
import { TEST_DAY_TIP_ART } from "./testDayTips";
import { ROAD_TIP_ART } from "./roadTips";
import { CULTURE_TIP_ART } from "./cultureTips";

/**
 * Exhaustive 1:1 visual manifest mapping every driving tip ID in `DRIVING_TIPS`
 * to its own bespoke, theme-consistent motoring-manual SVG illustration.
 */
export const TIP_VISUAL_MANIFEST: Record<string, TipArtEntry> = {
  ...CIRCUIT_TIP_ART,
  ...TEST_DAY_TIP_ART,
  ...ROAD_TIP_ART,
  ...CULTURE_TIP_ART,
};
