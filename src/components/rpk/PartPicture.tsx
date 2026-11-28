import { useMemo, useState } from "react";
import { HOTSPOTS, PartArt } from "./PartArt";
import { PART_PHOTOS, type PartPhoto } from "./photos";
import { useLanguage } from "@/hooks/useLanguage";
import { cn } from "@/lib/utils";

const POSTURE_STORAGE_KEY = "drivemy-rpk-posture";

function readPosturePref(): boolean {
  try {
    const raw = localStorage.getItem(POSTURE_STORAGE_KEY);
    return raw === null ? true : raw === "true";
  } catch {
    return true;
  }
}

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
  /** Compact strip styling when docked sticky at the top of a phone screen. */
  compact?: boolean;
  /** Optional expand/collapse callback shown on narrow sticky strips. */
  onToggleCompact?: () => void;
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
  unmarkedIndices: number[];
} {
  const unmarkedIndices: number[] = [];
  const valid = spots
    .map((spot, index) => {
      if (!spot) {
        unmarkedIndices.push(index);
        return null;
      }
      return { index, x: spot[0], y: spot[1] };
    })
    .filter((v): v is { index: number; x: number; y: number } => v !== null);

  if (valid.length === 0) return { topPins: [], bottomPins: [], allPins: [], unmarkedIndices };

  let topRaw = valid.filter((p) => p.y < 48);
  let bottomRaw = valid.filter((p) => p.y >= 48);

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
  return { topPins, bottomPins, allPins: [...topPins, ...bottomPins], unmarkedIndices };
}

/**
 * Traced seated driving-posture overlay aligned directly to public/rpk/rpk-position-1200.webp (4:3):
 * head ~1 fist below roof lining and level with head restraint, back against seat backrest,
 * knees slightly bent with foot reaching pedals, elbows slightly bent and hands at 9 & 3 on the wheel.
 */
function SeatedPostureOverlay({ lang }: { lang: "en" | "ms" }) {
  const fistLabel = lang === "ms" ? "1 penumbuk" : "1 fist";
  const gripLabel = lang === "ms" ? "9 & 3" : "9 & 3";
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 100 75"
      preserveAspectRatio="none"
      data-rpk-posture-overlay="true"
      className="pointer-events-none absolute inset-0 h-full w-full"
    >
      {/* Roof clearance (~1 fist below roof lining at y≈4) */}
      <line x1="23" y1="4.2" x2="35" y2="4.2" stroke="rgba(11,10,9,0.75)" strokeWidth="2.2" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
      <line x1="23" y1="4.2" x2="35" y2="4.2" stroke="#F3B81D" strokeWidth="1.2" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
      <line x1="29" y1="4.5" x2="29" y2="10.2" stroke="#F3B81D" strokeWidth="1.4" strokeDasharray="1.8 1.4" vectorEffect="non-scaling-stroke" />
      <g transform="translate(36.5, 4.5)">
        <rect x="0" y="0" width="21" height="6.2" rx="2.2" fill="rgba(11,10,9,0.82)" stroke="#F3B81D" strokeWidth="0.6" />
        <text x="10.5" y="4.3" textAnchor="middle" fontSize="3.1" fontWeight="700" fill="#F6F6F3">
          {fistLabel}
        </text>
      </g>

      {/* Dark outer stroke pass so the posture skeleton stays legible over bright & dark cabin surfaces */}
      <g fill="none" stroke="rgba(11,10,9,0.82)" strokeWidth="5.2" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke">
        {/* Spine & backrest contact */}
        <path d="M 28.5 22 L 29.5 27 L 36.5 49.5" />
        {/* Thigh, slightly bent knee, shin to pedal */}
        <path d="M 36.5 49.5 L 61.5 51.5 L 79.5 67.5" />
        {/* Slightly bent arm to 9 & 3 steering grip */}
        <path d="M 29.5 27.5 L 45.5 36.5 L 60.5 31.5" />
        {/* Second subtle forearm toward 3 o'clock */}
        <path d="M 45.5 36.5 L 63.5 34.5" opacity="0.6" />
        {/* Head */}
        <circle cx="29" cy="16" r="5.1" />
      </g>

      {/* Bright Signal Amber inner line */}
      <g fill="none" stroke="#F3B81D" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke">
        <path d="M 28.5 22 L 29.5 27 L 36.5 49.5" />
        <path d="M 36.5 49.5 L 61.5 51.5 L 79.5 67.5" />
        <path d="M 29.5 27.5 L 45.5 36.5 L 60.5 31.5" />
        <path d="M 45.5 36.5 L 63.5 34.5" opacity="0.72" />
        <circle cx="29" cy="16" r="5.1" fill="rgba(243,184,29,0.16)" />
      </g>

      {/* Joint anchors: shoulder, hip, knee, elbow, foot */}
      {[
        [29.5, 27],
        [36.5, 49.5],
        [61.5, 51.5],
        [45.5, 36.5],
        [79.5, 67.5],
      ].map(([x, y], idx) => (
        <circle key={idx} cx={x} cy={y} r="1.45" fill="#FFFFFF" stroke="#0B0A09" strokeWidth="0.7" />
      ))}

      {/* 9 & 3 wheel grip callout */}
      <circle cx="60.5" cy="31.5" r="1.9" fill="#F3B81D" stroke="#0B0A09" strokeWidth="0.75" />
      <circle cx="63.5" cy="34.5" r="1.9" fill="#F3B81D" stroke="#0B0A09" strokeWidth="0.75" />
      <g transform="translate(66.5, 25.5)">
        <rect x="0" y="0" width="13.5" height="6" rx="2.2" fill="rgba(11,10,9,0.82)" stroke="#F3B81D" strokeWidth="0.6" />
        <text x="6.75" y="4.2" textAnchor="middle" fontSize="3.1" fontWeight="700" fill="#F3B81D">
          {gripLabel}
        </text>
      </g>
    </svg>
  );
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
  compact = false,
  onToggleCompact,
}: PartPictureProps) {
  const { language } = useLanguage();
  const [photoFailed, setPhotoFailed] = useState(false);
  const [showPosture, setShowPosture] = useState<boolean>(readPosturePref);
  const usePhoto = !!photo && !photoFailed;
  const hasPostureGuide = topicId === "rsm-position" && usePhoto;

  const togglePosture = () => {
    setShowPosture((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(POSTURE_STORAGE_KEY, String(next));
      } catch {
        // Ignore private browsing storage failures
      }
      return next;
    });
  };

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

  const { topPins, bottomPins, allPins, unmarkedIndices } = useMemo(() => layoutPerimeterPins(spots), [spots]);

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
                    "w-[2px] transition-colors duration-150",
                    compact ? "h-1.5" : "h-2",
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
                className={cn(
                  "group grid place-items-center rounded-full outline-none focus-visible:ring-2 focus-visible:ring-brand-ink focus-visible:ring-offset-2 focus-visible:ring-offset-background cursor-pointer",
                  compact ? "h-11 w-11" : "h-11 w-11",
                )}
              >
                <span
                  aria-hidden="true"
                  className={cn(
                    "type-figure grid place-items-center rounded-full border-2 text-xs font-bold shadow-xs transition-[background-color,color,border-color,transform] duration-150 motion-reduce:transition-none",
                    compact ? "h-7 w-7" : "h-8 w-8",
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
                    "w-[2px] transition-colors duration-150",
                    compact ? "h-1.5" : "h-2",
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
    <figure className={cn("mx-auto w-full max-w-xl rounded-2xl border border-border bg-muted/25", compact ? "my-0 p-1.5" : "my-4 p-2 sm:p-3")}>
      {(hasPostureGuide || onToggleCompact) && (
        <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2 px-1">
          {hasPostureGuide ? (
            <button
              type="button"
              onClick={togglePosture}
              aria-pressed={showPosture}
              className={cn(
                "inline-flex min-h-9 items-center gap-1.5 rounded-full border px-3 text-xs font-semibold transition-colors cursor-pointer",
                showPosture
                  ? "border-brand-ink/60 bg-brand/15 text-foreground"
                  : "border-border bg-card text-muted-foreground hover:text-foreground",
              )}
            >
              <span aria-hidden="true" className={cn("h-2 w-2 rounded-full", showPosture ? "bg-brand" : "bg-muted-foreground/50")} />
              {showPosture
                ? language === "ms"
                  ? "Sembunyi postur"
                  : "Hide posture guide"
                : language === "ms"
                  ? "Tunjuk postur"
                  : "Show posture guide"}
            </button>
          ) : (
            <span />
          )}
          {onToggleCompact && (
            <button
              type="button"
              onClick={onToggleCompact}
              aria-expanded={!compact}
              className="inline-flex min-h-9 items-center rounded-full border border-border bg-card px-3 text-xs font-semibold text-foreground hover:bg-muted/60 transition-colors cursor-pointer lg:hidden"
            >
              {compact
                ? language === "ms"
                  ? "Besarkan foto"
                  : "Expand photo"
                : language === "ms"
                  ? "Kecilkan foto"
                  : "Compact photo"}
            </button>
          )}
        </div>
      )}

      {renderRail(topPins, "top")}

      <div
        className={cn(
          "relative mx-auto w-full overflow-hidden rounded-xl border border-border/80 bg-background",
          compact && "max-w-[260px]",
        )}
      >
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

        {hasPostureGuide && showPosture && <SeatedPostureOverlay lang={language} />}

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

      {/* Quiet perimeter chips for any step genuinely outside the camera frame so no pin number ever disappears (F01) */}
      {unmarkedIndices.length > 0 && (
        <div className="mt-1.5 flex flex-wrap items-center justify-center gap-1.5 px-1">
          {unmarkedIndices.map((idx) => {
            const on = active === idx;
            return (
              <button
                key={idx}
                type="button"
                aria-label={stepName(idx)}
                aria-pressed={on}
                aria-controls={`rpk-step-${idx}`}
                onClick={() => onSelect(idx)}
                onPointerEnter={() => onHover(idx)}
                onPointerLeave={() => onHover(null)}
                className={cn(
                  "inline-flex min-h-9 items-center gap-1.5 rounded-full border px-2.5 text-xs font-semibold transition-colors cursor-pointer",
                  on
                    ? "border-foreground bg-brand text-brand-foreground"
                    : "border-border bg-card text-muted-foreground hover:border-foreground/50 hover:text-foreground",
                )}
              >
                <span className="type-figure font-bold">#{idx + 1}</span>
                <span>{language === "ms" ? "Tiada dalam foto" : "Not in photo"}</span>
              </button>
            );
          })}
        </div>
      )}
    </figure>
  );
}
