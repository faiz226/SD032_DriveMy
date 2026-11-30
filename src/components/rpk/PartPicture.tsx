import { useMemo, useRef, useState } from "react";
import { HOTSPOTS, PartArt } from "./PartArt";
import { PART_PHOTOS, type PartPhoto } from "./photos";
import { useLanguage } from "@/hooks/useLanguage";
import { cn } from "@/lib/utils";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  MagnifyingGlassMinus,
  MagnifyingGlassPlus,
  MaximizeScreen,
} from "@/components/ui/icons";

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
 * Ergonomic seated driving-posture overlay aligned to public/rpk/position-1200.webp (4:3, viewBox 0 0 100 75):
 * - Head ~1 fist below roof lining and level with head restraint
 * - Backrest recline 100–110° (AA / RAC / RoSPA / AAA ergonomics)
 * - Hands at 9 & 3 on steering wheel rim with elbows gently bent (~120°)
 * - Right foot reaching brake/accelerator pedal with knee gently bent (~120°)
 * - Left foot resting on the footrest / dead pedal
 */
function SeatedPostureOverlay({ lang }: { lang: "en" | "ms" }) {
  const fistLabel = lang === "ms" ? "1 penumbuk" : "1 fist";
  const kneeLabel = lang === "ms" ? "Lutut ~120°" : "Knee ~120°";
  const hipLabel = lang === "ms" ? "Sandar 100–110°" : "Back 100–110°";
  const restLabel = lang === "ms" ? "Kaki kiri rehat" : "Left footrest";

  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 100 75"
      preserveAspectRatio="none"
      data-rpk-posture-overlay="true"
      className="pointer-events-none absolute inset-0 h-full w-full"
    >
      {/* Roof clearance (~1 fist below roof lining) */}
      <line x1="21" y1="3.4" x2="33" y2="3.4" stroke="rgba(11,10,9,0.78)" strokeWidth="2.2" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
      <line x1="21" y1="3.4" x2="33" y2="3.4" stroke="#F3B81D" strokeWidth="1.2" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
      <line x1="27" y1="3.8" x2="27" y2="9.2" stroke="#F3B81D" strokeWidth="1.35" strokeDasharray="1.8 1.4" vectorEffect="non-scaling-stroke" />
      <g transform="translate(34.5, 2.2)">
        <rect x="0" y="0" width="21" height="5.8" rx="2" fill="rgba(11,10,9,0.86)" stroke="#F3B81D" strokeWidth="0.55" />
        <text x="10.5" y="4.0" textAnchor="middle" fontSize="2.9" fontWeight="700" fill="#F6F6F3">
          {fistLabel}
        </text>
      </g>

      {/* Angle reference arcs: backrest/hip recline (100–110°) & right knee (~120°) */}
      <path
        d="M 33.4 42.6 A 7 7 0 0 1 42.6 47.4"
        fill="rgba(243,184,29,0.18)"
        stroke="#F3B81D"
        strokeWidth="0.9"
        strokeDasharray="1.5 1.1"
      />
      <path
        d="M 52.8 44.0 A 6.2 6.2 0 0 0 63.7 45.2"
        fill="rgba(243,184,29,0.18)"
        stroke="#F3B81D"
        strokeWidth="0.9"
        strokeDasharray="1.5 1.1"
      />

      {/* Far limbs (left arm to 9 o'clock + left leg resting on dead-pedal footrest) */}
      <g fill="none" stroke="rgba(11,10,9,0.72)" strokeWidth="4.2" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" opacity="0.8">
        <path d="M 27.5 25.5 L 42.5 32.8 L 58.2 26.8" />
        <path d="M 35.8 49.2 L 55.2 40.4 L 74.8 46.8 L 76.2 44.6" />
      </g>
      <g fill="none" stroke="#F3B81D" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" strokeDasharray="2.4 1.4" vectorEffect="non-scaling-stroke" opacity="0.82">
        <path d="M 27.5 25.5 L 42.5 32.8 L 58.2 26.8" />
        <path d="M 35.8 49.2 L 55.2 40.4 L 74.8 46.8 L 76.2 44.6" />
      </g>

      {/* Primary skeleton outer dark casing for contrast across cabin light/dark surfaces */}
      <g fill="none" stroke="rgba(11,10,9,0.86)" strokeWidth="5.0" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke">
        {/* Spine along seat backrest (~108° recline) */}
        <path d="M 26.8 20.4 L 27.5 25.5 L 35.8 49.2" />
        {/* Right thigh, bent knee (~124°), shin to brake pedal + foot */}
        <path d="M 35.8 49.2 L 58.5 42.2 L 82.8 54.0 L 85.2 51.4" />
        {/* Right arm with bent elbow (~122°) to 3 o'clock wheel grip */}
        <path d="M 27.5 25.5 L 45.5 36.2 L 65.6 27.6" />
        {/* Head */}
        <circle cx="26.5" cy="14.6" r="4.9" />
      </g>

      {/* Primary skeleton inner Signal Amber stroke */}
      <g fill="none" stroke="#F3B81D" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke">
        <path d="M 26.8 20.4 L 27.5 25.5 L 35.8 49.2" />
        <path d="M 35.8 49.2 L 58.5 42.2 L 82.8 54.0 L 85.2 51.4" />
        <path d="M 27.5 25.5 L 45.5 36.2 L 65.6 27.6" />
        <circle cx="26.5" cy="14.6" r="4.9" fill="rgba(243,184,29,0.16)" />
      </g>

      {/* Joint anchors: shoulder, hip, right knee, right elbow, right heel, left foot */}
      {[
        [27.5, 25.5],
        [35.8, 49.2],
        [58.5, 42.2],
        [45.5, 36.2],
        [82.8, 54.0],
        [74.8, 46.8],
      ].map(([x, y], idx) => (
        <circle key={idx} cx={x} cy={y} r="1.35" fill="#FFFFFF" stroke="#0B0A09" strokeWidth="0.7" />
      ))}

      {/* 9 & 3 wheel grip dots + callout */}
      <circle cx="58.2" cy="26.8" r="1.75" fill="#F3B81D" stroke="#0B0A09" strokeWidth="0.7" />
      <circle cx="65.6" cy="27.6" r="1.75" fill="#F3B81D" stroke="#0B0A09" strokeWidth="0.7" />
      <g transform="translate(68.2, 23.0)">
        <rect x="0" y="0" width="14.5" height="5.8" rx="2" fill="rgba(11,10,9,0.88)" stroke="#F3B81D" strokeWidth="0.55" />
        <text x="7.25" y="4.0" textAnchor="middle" fontSize="2.9" fontWeight="700" fill="#F3B81D">
          9 &amp; 3
        </text>
      </g>

      {/* Hip / back recline angle badge (100–110°) */}
      <g transform="translate(10.5, 49.8)">
        <rect x="0" y="0" width="24.5" height="5.8" rx="2" fill="rgba(11,10,9,0.88)" stroke="#F3B81D" strokeWidth="0.55" />
        <text x="12.25" y="4.0" textAnchor="middle" fontSize="2.75" fontWeight="700" fill="#F6F6F3">
          {hipLabel}
        </text>
      </g>

      {/* Knee bend angle badge (~120°) */}
      <g transform="translate(48.0, 50.8)">
        <rect x="0" y="0" width="20.5" height="5.8" rx="2" fill="rgba(11,10,9,0.88)" stroke="#F3B81D" strokeWidth="0.55" />
        <text x="10.25" y="4.0" textAnchor="middle" fontSize="2.75" fontWeight="700" fill="#F6F6F3">
          {kneeLabel}
        </text>
      </g>

      {/* Left footrest note */}
      <g transform="translate(64.8, 36.2)">
        <rect x="0" y="0" width="22.5" height="5.4" rx="2" fill="rgba(11,10,9,0.84)" stroke="rgba(243,184,29,0.75)" strokeWidth="0.5" />
        <text x="11.25" y="3.7" textAnchor="middle" fontSize="2.55" fontWeight="600" fill="#F6F6F3">
          {restLabel}
        </text>
      </g>
    </svg>
  );
}

/**
 * Interactive pinch-and-pan zoom dialog for inspecting any RPK/RSM photo up close (F6).
 */
function RpkPhotoZoomDialog({
  open,
  onOpenChange,
  photo,
  label,
  hasPostureGuide,
  showPosture,
  lang,
  allPins,
  active,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  photo: PartPhoto;
  label: string;
  hasPostureGuide: boolean;
  showPosture: boolean;
  lang: "en" | "ms";
  allPins: PinEntry[];
  active: number | null;
}) {
  const [scale, setScale] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [interacting, setInteracting] = useState(false);
  const pointers = useRef<Map<number, { x: number; y: number }>>(new Map());
  const pinchStart = useRef<{ dist: number; scale: number } | null>(null);
  const dragStart = useRef<{ x: number; y: number; panX: number; panY: number } | null>(null);

  const clampScale = (v: number) => Math.max(1, Math.min(3.5, Math.round(v * 100) / 100));
  const resetZoom = () => {
    setScale(1);
    setPan({ x: 0, y: 0 });
  };

  const handleOpenChange = (next: boolean) => {
    if (!next) resetZoom();
    onOpenChange(next);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    setInteracting(true);
    if (pointers.current.size === 2) {
      const pts = [...pointers.current.values()];
      const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      pinchStart.current = { dist: Math.max(dist, 1), scale };
      dragStart.current = null;
    } else if (pointers.current.size === 1 && scale > 1) {
      dragStart.current = { x: e.clientX, y: e.clientY, panX: pan.x, panY: pan.y };
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!pointers.current.has(e.pointerId)) return;
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (pointers.current.size === 2 && pinchStart.current) {
      const pts = [...pointers.current.values()];
      const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      const nextScale = clampScale(pinchStart.current.scale * (dist / pinchStart.current.dist));
      setScale(nextScale);
      if (nextScale <= 1.01) setPan({ x: 0, y: 0 });
    } else if (pointers.current.size === 1 && dragStart.current && scale > 1) {
      const dx = e.clientX - dragStart.current.x;
      const dy = e.clientY - dragStart.current.y;
      const maxOffset = (scale - 1) * 260;
      setPan({
        x: Math.max(-maxOffset, Math.min(maxOffset, dragStart.current.panX + dx)),
        y: Math.max(-maxOffset, Math.min(maxOffset, dragStart.current.panY + dy)),
      });
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    pointers.current.delete(e.pointerId);
    if (pointers.current.size < 2) pinchStart.current = null;
    if (pointers.current.size === 0) {
      dragStart.current = null;
      setInteracting(false);
    }
  };

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    e.preventDefault();
    const delta = e.deltaY < 0 ? 0.35 : -0.35;
    const next = clampScale(scale + delta);
    setScale(next);
    if (next <= 1.01) setPan({ x: 0, y: 0 });
  };

  const zoomBy = (delta: number) => {
    const next = clampScale(scale + delta);
    setScale(next);
    if (next <= 1.01) setPan({ x: 0, y: 0 });
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-w-4xl p-3 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 pr-10">
          <div>
            <DialogTitle className="text-base sm:text-lg">{label}</DialogTitle>
            <DialogDescription className="text-xs">
              {lang === "ms"
                ? "Cubit, tatal atau seret untuk zum dan sorot foto."
                : "Pinch, scroll, or drag to zoom and pan around the photo."}
            </DialogDescription>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => zoomBy(-0.5)}
              disabled={scale <= 1}
              aria-label={lang === "ms" ? "Zum keluar" : "Zoom out"}
              className="grid h-10 w-10 place-items-center rounded-xl border border-border bg-card text-foreground hover:bg-muted disabled:opacity-40 cursor-pointer"
            >
              <MagnifyingGlassMinus size={18} aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={resetZoom}
              className="type-figure min-h-10 rounded-xl border border-border bg-card px-2.5 text-xs font-bold text-foreground hover:bg-muted cursor-pointer"
            >
              {Math.round(scale * 100)}%
            </button>
            <button
              type="button"
              onClick={() => zoomBy(0.5)}
              disabled={scale >= 3.5}
              aria-label={lang === "ms" ? "Zum masuk" : "Zoom in"}
              className="grid h-10 w-10 place-items-center rounded-xl border border-border bg-card text-foreground hover:bg-muted disabled:opacity-40 cursor-pointer"
            >
              <MagnifyingGlassPlus size={18} aria-hidden="true" />
            </button>
          </div>
        </div>

        <div
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          onWheel={handleWheel}
          onDoubleClick={() => {
            if (scale > 1.05) resetZoom();
            else setScale(2);
          }}
          className={cn(
            "relative mt-2 flex max-h-[72dvh] items-center justify-center overflow-hidden rounded-xl border border-border bg-black/90 touch-none select-none",
            scale > 1 ? "cursor-grab active:cursor-grabbing" : "cursor-zoom-in",
          )}
        >
          <div
            className="relative w-full will-change-transform"
            style={{
              transform: `translate3d(${pan.x}px, ${pan.y}px, 0) scale(${scale})`,
              transformOrigin: "center center",
              transition: interacting ? "none" : "transform 160ms var(--ease-out)",
            }}
          >
            <img
              src={photo.src}
              srcSet={photo.srcSet}
              sizes="90vw"
              alt={label}
              draggable={false}
              className="block h-auto w-full"
            />
            {hasPostureGuide && showPosture && <SeatedPostureOverlay lang={lang} />}
            {allPins.map((pin) => {
              const on = active === pin.index;
              return (
                <span
                  key={pin.index}
                  aria-hidden="true"
                  style={{ left: `${pin.x}%`, top: `${pin.y}%` }}
                  className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2"
                >
                  <span
                    className={cn(
                      "type-figure grid h-5 w-5 place-items-center rounded-full border text-[10px] font-bold shadow-sm",
                      on
                        ? "border-[#0B0A09] bg-brand text-brand-foreground"
                        : "border-[#0B0A09] bg-white/95 text-[#0B0A09]",
                    )}
                  >
                    {pin.index + 1}
                  </span>
                </span>
              );
            })}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

/**
 * A part's picture with numbered pins parked on perimeter rails outside the photo, thin
 * leader lines pointing to compact edge dots (keeping mirrors & parts unobstructed), and
 * tap-to-zoom with pinch and pan (F6).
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
  const [zoomOpen, setZoomOpen] = useState(false);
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
                className="group grid h-11 w-11 place-items-center rounded-full outline-none focus-visible:ring-2 focus-visible:ring-brand-ink focus-visible:ring-offset-2 focus-visible:ring-offset-background cursor-pointer"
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

        <div className="flex items-center gap-1.5">
          {usePhoto && (
            <button
              type="button"
              onClick={() => setZoomOpen(true)}
              aria-label={language === "ms" ? "Zum foto" : "Zoom photo"}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-border bg-card px-3 text-xs font-semibold text-foreground hover:bg-muted/60 transition-colors cursor-pointer"
            >
              <MaximizeScreen size={14} aria-hidden="true" />
              <span>{language === "ms" ? "Zum" : "Zoom"}</span>
            </button>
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
      </div>

      {renderRail(topPins, "top")}

      <div
        className={cn(
          "relative mx-auto w-full overflow-hidden rounded-xl border border-border/80 bg-background",
          compact && "max-w-[260px]",
        )}
      >
        {usePhoto ? (
          <button
            type="button"
            onClick={() => setZoomOpen(true)}
            aria-label={language === "ms" ? `Besarkan foto: ${label}` : `Zoom photo: ${label}`}
            className="block w-full cursor-zoom-in border-0 bg-transparent p-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-ink"
          >
            <img
              src={photo.src}
              srcSet={photo.srcSet}
              sizes="(min-width: 640px) 576px, 100vw"
              alt={label}
              className="block h-auto w-full"
              onError={() => setPhotoFailed(true)}
            />
          </button>
        ) : (
          <PartArt topicId={topicId} label={label} />
        )}

        {hasPostureGuide && showPosture && <SeatedPostureOverlay lang={language} />}

        {/* Thin non-crossing SVG leader lines connecting perimeter pins to compact edge dots */}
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
            const elbowY = pin.rail === "top" ? Math.min(pin.y, 8) : Math.max(pin.y, 92);
            const points = `${pin.pinX},${startY} ${pin.pinX},${elbowY} ${pin.x},${pin.y}`;
            return (
              <g key={pin.index} opacity={dimmed ? 0.32 : 1}>
                <polyline
                  points={points}
                  fill="none"
                  stroke="rgba(11, 10, 9, 0.72)"
                  strokeWidth={on ? 3.5 : 2.4}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  vectorEffect="non-scaling-stroke"
                />
                <polyline
                  points={points}
                  fill="none"
                  stroke={on ? "#F3B81D" : "rgba(255, 255, 255, 0.92)"}
                  strokeWidth={on ? 2 : 1.25}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  vectorEffect="non-scaling-stroke"
                />
              </g>
            );
          })}
        </svg>

        {/* Compact edge pinpoint dots (never cover mirrors or component faces, F6) */}
        {allPins.map((pin) => {
          const on = active === pin.index;
          const dimmed = active !== null && !on;
          return (
            <span
              key={pin.index}
              data-rpk-target={pin.index}
              aria-hidden="true"
              onClick={(e) => {
                e.stopPropagation();
                onSelect(pin.index);
              }}
              onPointerEnter={() => onHover(pin.index)}
              onPointerLeave={() => onHover(null)}
              style={{ left: `${pin.x}%`, top: `${pin.y}%` }}
              className="absolute grid h-7 w-7 -translate-x-1/2 -translate-y-1/2 place-items-center cursor-pointer"
            >
              {on && (
                <span className="absolute h-6 w-6 rounded-full border-2 border-brand bg-brand/10 shadow-[0_0_0_1.5px_rgba(11,10,9,0.65)]" />
              )}
              <span
                className={cn(
                  "block rounded-full border transition-all duration-150 motion-reduce:transition-none",
                  on
                    ? "h-2.5 w-2.5 border-[#0B0A09] bg-brand shadow-sm"
                    : "h-2 w-2 border-[#0B0A09] bg-white shadow-xs",
                  dimmed && "opacity-55",
                )}
              />
            </span>
          );
        })}
      </div>

      {renderRail(bottomPins, "bottom")}

      {/* Quiet perimeter chips for any step genuinely outside the camera frame so no pin number ever disappears */}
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

      {usePhoto && (
        <RpkPhotoZoomDialog
          open={zoomOpen}
          onOpenChange={setZoomOpen}
          photo={photo}
          label={label}
          hasPostureGuide={hasPostureGuide}
          showPosture={showPosture}
          lang={language}
          allPins={allPins}
          active={active}
        />
      )}
    </figure>
  );
}
