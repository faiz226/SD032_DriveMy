import { useState } from "react";
import NumberFlow from "@number-flow/react";
import { useUIStore } from "@/stores/uiStore";
import { useOsReducedMotion } from "@/hooks/useTheme";

/**
 * Renders a plain static number on initial paint (zero custom-element upgrade or animation cost on first fold,
 * per REPORT-round2) and only upgrades to `<NumberFlow />` once the value actually changes after mount.
 */
export function StaticFirstNumberFlow({ value }: { value: number }) {
  const [initialValue] = useState(value);
  const [hasChanged, setHasChanged] = useState(false);
  if (!hasChanged && value !== initialValue) {
    setHasChanged(true);
  }
  const reduceMotion = useUIStore((s) => s.reduceMotion);
  const osReduced = useOsReducedMotion();

  if (!hasChanged || reduceMotion || osReduced) {
    return <span>{value}</span>;
  }
  return <NumberFlow value={value} />;
}
