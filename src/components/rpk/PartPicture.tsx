import { useMemo, useState } from "react";
import { HOTSPOTS, PartArt } from "./PartArt";
import { PART_PHOTOS, type PartPhoto } from "./photos";
import { cn } from "@/lib/utils";

interface PartPictureProps {
  topicId: string;
  /** What the picture shows, for a screen reader. */
  label: string;
  stepCount: number;
  /** The step lit now (hovered, focused or tapped), counting from 0. */
  active: number | null;
  stepName: (index: number) => string;
  onSelect: (index: number) => void;
  onHover: (index: number | null) => void;
  /** A photo in place of the drawing (defaults to the one registered for this part, if any). */
  photo?: PartPhoto;
}

interface PinEntry {
  index: number;
  x: number;
  y: number;
  rail: "top" | "bottom";
  /** Horizontal anchor percentage (0..100) along the top or bottom photo border. */
  pinX: number;
}

/**
 * Split spots cleanly onto top and bottom perimeter rails (at most ~4 pins per rail)
 * and sort each rail by ascending X so SVG leader lines never cross over the photo.
 */
function layoutPerimeterPins(spots: ([number, number] | null)[]): {
  topPins: PinEntry[];
  bottomPins: PinEntry[];
  allPins: PinEntry[];
} {
  const valid = spots
    .map((spot, index) => (spot ? { index, x: spot[0], y: spot[1] } : null))
    .filter((v): v is { index: number; x: number; y: number } => v !== null);

  if (valid.length === 0) return { topPins: [], bottomPins: [], allPins: [] };

  let topRaw = valid.filter((p) => p.y < 48);
  let bottomRaw = valid.filter((p) => p.y >= 48);

  // If either rail is overloaded (>4 pins) while the other has room, balance by Y rank
  // so no rail crowds on a 360px phone screen and leader lines remain clean.
  if (valid.length >= 4 && (topRaw.length > 4 || bottomRaw.length > 4 || topRaw.length === 0 || bottomRaw.length === 0)) {
    const byY = [...valid].sort((a, b) => a.y - b.y || a.x - b.x);
    const splitAt = Math.ceil(byY.length / 2);
    topRaw = byY.slice(0, splitAt);
    bottomRaw = byY.slice(splitAt);
  }

  const assignRail = (items: typeof valid, rail: "top" | "bottom"): PinEntry[] => {
    const sorted = [...items].sort((a, b) => a.x - b.x || a.index - b.index);
    const n = sorted.length;
    return sorted.map((item, rank) => ({
      ...item,
      rail,
      pinX: ((rank + 0.5) / n) * 100,
    }));
  };

  const topPins = assignRail(topRaw, "top");
  const bottomPins = assignRail(bottomRaw, "bottom");
  return { topPins, bottomPins, allPins: [...topPins, ...bottomPins] };
}

/**
 * A part's picture with numbered pins parked on perimeter rails outside the photo and thin
 * leader lines pointing to small target dots — keeping the actual car parts unobstructed.
 */
export function PartPicture({
  topicId,
  label,
  stepCount,
  active,
  stepName,
  onSelect,
  onHover,
  photo = PART_PHOTOS[topicId],
}: PartPictureProps) {
  const [photoFailed, setPhotoFailed] = useState(false);
  const usePhoto = !!photo && !photoFailed;
  // Percentages of the picture: the photo's own, or the drawing's 400 x 300 positions.
  const spots: ([number, number] | null)[] = useMemo(
    () =>
      usePhoto
        ? photo.spots.slice(0, stepCount)
        : (HOTSPOTS[topicId]?.slice(0, stepCount) ?? []).map(([x, y]) => [
            (x / 400) * 100,
            (y / 300) * 100,
          ]),
    [usePhoto, photo, stepCount, topicId],
  );

  const { topPins, bottomPins, allPins } = useMemo(() => layoutPerimeterPins(spots), [spots]);

  const renderRail = (pins: PinEntry[], rail: "top" | "bottom") => {
    if (pins.length === 0) return null;
    return (
      <div
        data-rpk-rail={rail}
        className="grid items-center px-1"
        style={{ gridTemplateColumns: `repeat(${pins.length}, minmax(0, 1fr))` }}
      >
        {pins.map((pin) => {
          const on = active === pin.index;
          return (
            <div key={pin.index} className="relative flex flex-col items-center">
              {rail === "bottom" && (
                <span
                  aria-hidden="true"
                  className={cn(
                    "h-2 w-[2px] transition-colors duration-150",
                    on ? "bg-brand" : "bg-border",
                  )}
                />
              )}
              <button
                type="button"
                aria-label={stepName(pin.index)}
                aria-pressed={on}
                aria-controls={`rpk-step-${pin.index}`}
                onClick={() => onSelect(pin.index)}
                onPointerEnter={() => onHover(pin.index)}
                onPointerLeave={() => onHover(null)}
                onFocus={() => onHover(pin.index)}
                onBlur={() => onHover(null)}
                className="group grid h-11 w-11 place-items-center rounded-full outline-none focus-visible:ring-2 focus-visible:ring-brand-ink focus-visible:ring-offset-2 focus-visible:ring-offset-background cursor-pointer"
              >
                <span
                  aria-hidden="true"
                  className={cn(
                    "type-figure grid h-8 w-8 place-items-center rounded-full border-2 text-xs font-bold shadow-xs transition-[background-color,color,border-color,transform] duration-150 motion-reduce:transition-none",
                    on
                      ? "scale-110 border-foreground bg-brand text-brand-foreground ring-2 ring-brand/40 motion-reduce:scale-100"
                      : "border-border bg-card text-foreground group-hover:border-foreground group-hover:bg-brand group-hover:text-brand-foreground",
                  )}
                >
                  {pin.index + 1}
                </span>
              </button>
              {rail === "top" && (
                <span
                  aria-hidden="true"
                  className={cn(
                    "h-2 w-[2px] transition-colors duration-150",
                    on ? "bg-brand" : "bg-border",
                  )}
                />
              )}
            </div>
          );
        })}
      </div>
    );
  };

  return (
    <figure className="mx-auto my-5 w-full max-w-xl rounded-2xl border border-border bg-muted/25 p-2 sm:p-3">
      {renderRail(topPins, "top")}

      <div className="relative w-full overflow-hidden rounded-xl border border-border/80 bg-background">
        {usePhoto ? (
          <img
            src={photo.src}
            srcSet={photo.srcSet}
            sizes="(min-width: 640px) 576px, 100vw"
            alt={label}
            className="block h-auto w-full"
            onError={() => setPhotoFailed(true)}
          />
        ) : (
          <PartArt topicId={topicId} label={label} />
        )}

        {/* Thin non-crossing SVG leader lines connecting perimeter pins to pinpoint dots */}
        <svg
          aria-hidden="true"
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          className="pointer-events-none absolute inset-0 h-full w-full"
        >
          {allPins.map((pin) => {
            const on = active === pin.index;
            const dimmed = active !== null && !on;
            const startY = pin.rail === "top" ? 0 : 100;
            const elbowY = pin.rail === "top" ? Math.min(pin.y, 10) : Math.max(pin.y, 90);
            const points = `${pin.pinX},${startY} ${pin.pinX},${elbowY} ${pin.x},${pin.y}`;
            return (
              <g key={pin.index} opacity={dimmed ? 0.35 : 1}>
                <polyline
                  points={points}
                  fill="none"
                  stroke="rgba(11, 10, 9, 0.72)"
                  strokeWidth={on ? 4 : 2.75}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  vectorEffect="non-scaling-stroke"
                />
                <polyline
                  points={points}
                  fill="none"
                  stroke={on ? "#F3B81D" : "rgba(255, 255, 255, 0.92)"}
                  strokeWidth={on ? 2.25 : 1.35}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  vectorEffect="non-scaling-stroke"
                />
              </g>
            );
          })}
        </svg>

        {/* Small unobstructed pinpoint dots on the photo (hollow highlight ring on the active part) */}
        {allPins.map((pin) => {
          const on = active === pin.index;
          const dimmed = active !== null && !on;
          return (
            <span
              key={pin.index}
              data-rpk-target={pin.index}
              aria-hidden="true"
              onClick={() => onSelect(pin.index)}
              onPointerEnter={() => onHover(pin.index)}
              onPointerLeave={() => onHover(null)}
              style={{ left: `${pin.x}%`, top: `${pin.y}%` }}
              className="absolute grid h-9 w-9 -translate-x-1/2 -translate-y-1/2 place-items-center cursor-pointer"
            >
              {on && (
                <span className="absolute h-8 w-8 rounded-full border-2 border-brand bg-brand/10 shadow-[0_0_0_2px_rgba(11,10,9,0.65)]" />
              )}
              <span
                className={cn(
                  "block rounded-full border transition-all duration-150 motion-reduce:transition-none",
                  on
                    ? "h-3 w-3 border-[#0B0A09] bg-brand shadow-sm"
                    : "h-2.5 w-2.5 border-[#0B0A09] bg-white shadow-xs",
                  dimmed && "opacity-55",
                )}
              />
            </span>
          );
        })}
      </div>

      {renderRail(bottomPins, "bottom")}
    </figure>
  );
}
