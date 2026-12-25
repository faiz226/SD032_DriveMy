/**
 * Compile-time feature switches.
 *
 * Flip `HAZARD_PERCEPTION_ENABLED` to `true` to restore the Hazard Perception Test
 * entry points (Simulations, Theory -> Hazards & safety, simulator mode chooser)
 * and the `/simulations/hazard` route.
 *
 * Forwarded through Vite/Vitest `define` as `__HAZARD_PERCEPTION_ENABLED__` so
 * disabled lazy imports (e.g. `HazardTest`) are completely eliminated from `dist/`.
 */
export const HAZARD_PERCEPTION_ENABLED = false;

declare global {
  const __HAZARD_PERCEPTION_ENABLED__: boolean;
}
