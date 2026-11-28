import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { MagnifyingGlassMinus, MagnifyingGlassPlus, ArrowsClockwise } from "@/components/ui/icons";
import { ROUTES } from "@/lib/constants";
import { creditForImg, signFilenameFromImg } from "@/lib/signCredits";
import type { roadSigns } from "@/content/theory";

type RoadSign = (typeof roadSigns)[number];

interface SignZoomDialogProps {
  sign: RoadSign | null;
  lang: "en" | "bm";
  onClose: () => void;
}

const MIN_SCALE = 1;
const MAX_SCALE = 4;

/**
 * Full-screen tap-to-zoom viewer for any road sign (F08), supporting 2-finger pinch-to-zoom,
 * wheel zoom, double-tap toggle, and accessible +/-/reset controls.
 */
export function SignZoomDialog({ sign, lang, onClose }: SignZoomDialogProps) {
  const [scale, setScale] = useState(1);
  const pinchStartDist = useRef<number | null>(null);
  const pinchStartScale = useRef<number>(1);
  const lastTap = useRef<number>(0);

  useEffect(() => {
    setScale(1);
    pinchStartDist.current = null;
  }, [sign?.id]);

  if (!sign) return null;

  const credit = creditForImg(sign.img);
  const creditFile = signFilenameFromImg(sign.img);
  const creditSummary = !credit
    ? null
    : credit.isPublicDomain
      ? lang === "en"
        ? "Public domain"
        : "Domain awam"
      : `${credit.author} · ${credit.licenceName}`;

  const clampScale = (v: number) => Math.max(MIN_SCALE, Math.min(MAX_SCALE, Math.round(v * 100) / 100));

  const onTouchStart = (e: React.TouchEvent) => {
    if (e.touches.length === 2) {
      const dx = e.touches[0].clientX - e.touches[1].clientX;
      const dy = e.touches[0].clientY - e.touches[1].clientY;
      pinchStartDist.current = Math.hypot(dx, dy);
      pinchStartScale.current = scale;
    } else if (e.touches.length === 1) {
      const now = Date.now();
      if (now - lastTap.current < 280) {
        setScale((s) => (s > 1.2 ? 1 : 2.2));
      }
      lastTap.current = now;
    }
  };

  const onTouchMove = (e: React.TouchEvent) => {
    if (e.touches.length === 2 && pinchStartDist.current) {
      const dx = e.touches[0].clientX - e.touches[1].clientX;
      const dy = e.touches[0].clientY - e.touches[1].clientY;
      const dist = Math.hypot(dx, dy);
      setScale(clampScale(pinchStartScale.current * (dist / pinchStartDist.current)));
    }
  };

  const onTouchEnd = () => {
    pinchStartDist.current = null;
  };

  return (
    <Dialog open={!!sign} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-3xl gap-3 p-4 sm:p-6">
        <DialogHeader className="pr-10 text-left">
          <DialogTitle className="font-heading text-lg font-extrabold sm:text-xl">
            {lang === "en" ? sign.name : sign.nameMs}
          </DialogTitle>
          <DialogDescription className="text-xs sm:text-sm">
            {lang === "en" ? sign.meaning : sign.meaningMs}
          </DialogDescription>
        </DialogHeader>

        {/* Pinch / wheel / double-tap zoom viewport */}
        <div
          onTouchStart={onTouchStart}
          onTouchMove={onTouchMove}
          onTouchEnd={onTouchEnd}
          onDoubleClick={() => setScale((s) => (s > 1.2 ? 1 : 2.2))}
          onWheel={(e) => {
            if (e.ctrlKey || Math.abs(e.deltaY) > 0) {
              setScale((s) => clampScale(s + (e.deltaY < 0 ? 0.25 : -0.25)));
            }
          }}
          className="relative flex h-[48dvh] min-h-[240px] max-h-[460px] w-full items-center justify-center overflow-auto rounded-2xl border border-border bg-muted/35 p-4 touch-pinch-zoom select-none"
        >
          <img
            src={sign.img}
            alt={lang === "en" ? sign.name : sign.nameMs}
            style={{ transform: `scale(${scale})`, transformOrigin: "center center" }}
            className="max-h-full max-w-full object-contain transition-transform duration-150 motion-reduce:transition-none"
          />
        </div>

        {/* Accessible zoom toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="inline-flex items-center gap-1 rounded-full border border-border bg-card p-1">
            <button
              type="button"
              onClick={() => setScale((s) => clampScale(s - 0.5))}
              disabled={scale <= MIN_SCALE}
              aria-label={lang === "en" ? "Zoom out" : "Zum keluar"}
              className="grid h-11 w-11 place-items-center rounded-full text-foreground hover:bg-muted disabled:opacity-40 cursor-pointer"
            >
              <MagnifyingGlassMinus size={18} aria-hidden="true" />
            </button>
            <span className="type-figure min-w-[3.25rem] text-center text-xs font-bold">
              {Math.round(scale * 100)}%
            </span>
            <button
              type="button"
              onClick={() => setScale((s) => clampScale(s + 0.5))}
              disabled={scale >= MAX_SCALE}
              aria-label={lang === "en" ? "Zoom in" : "Zum masuk"}
              className="grid h-11 w-11 place-items-center rounded-full text-foreground hover:bg-muted disabled:opacity-40 cursor-pointer"
            >
              <MagnifyingGlassPlus size={18} aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => setScale(1)}
              disabled={scale === 1}
              aria-label={lang === "en" ? "Reset zoom" : "Set semula zum"}
              className="grid h-11 w-11 place-items-center rounded-full text-foreground hover:bg-muted disabled:opacity-40 cursor-pointer"
            >
              <ArrowsClockwise size={16} aria-hidden="true" />
            </button>
          </div>

          <p className="text-xs text-muted-foreground">
            {lang === "en" ? "Pinch or double-tap to zoom" : "Cubit atau ketik dua kali untuk zum"}
          </p>
        </div>

        <div className="space-y-1.5 rounded-xl border border-border/70 bg-muted/25 p-3 text-xs sm:text-sm">
          <p>
            <span className="font-bold text-foreground">{lang === "en" ? "Action: " : "Tindakan: "}</span>
            <span className="text-muted-foreground">{lang === "en" ? sign.action : sign.actionMs}</span>
          </p>
          {creditSummary && (
            <p className="text-xs text-muted-foreground">
              <Link
                to={`${ROUTES.SIGN_CREDITS}?sign=${encodeURIComponent(creditFile)}`}
                onClick={onClose}
                className="inline-link"
              >
                {lang === "en" ? "Credit: " : "Kredit: "}
                {creditSummary}
              </Link>
            </p>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
