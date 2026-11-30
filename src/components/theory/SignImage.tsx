import { useState } from "react";
import { cn } from "@/lib/utils";

interface SignImageProps {
  src: string;
  alt: string;
  /** "card" for the Learn grid flip cards; "quiz" for mini-quiz & exam options. */
  variant?: "card" | "quiz";
  className?: string;
  loading?: "lazy" | "eager";
}

/**
 * Shape-aware road sign renderer (Finding 7):
 * - Wide boards (aspect ratio >= 1.45, e.g. "Had tinggi terowong" or expressway gantries) fill available width.
 * - Compact/square/diamond signs enforce a readable minimum height so small boards never shrink away.
 * - Avoids CSS filter drop-shadow on transformed images (REPORT-round2 perf fix).
 */
export function SignImage({ src, alt, variant = "card", className, loading = "lazy" }: SignImageProps) {
  const [shape, setShape] = useState<"unknown" | "wide" | "compact">("unknown");

  const sizeClass =
    variant === "quiz"
      ? shape === "wide"
        ? "w-full max-w-[260px] h-auto max-h-[124px] min-h-[56px]"
        : "h-[92px] sm:h-[104px] min-h-[84px] max-w-full w-auto"
      : shape === "wide"
        ? "w-full h-auto max-h-[148px] sm:max-h-[172px] min-h-[64px]"
        : "min-h-[92px] sm:min-h-[108px] max-h-[144px] sm:max-h-[172px] w-auto max-w-full";

  return (
    <img
      src={src}
      alt={alt}
      loading={loading}
      onLoad={(e) => {
        const img = e.currentTarget;
        if (!img.naturalWidth || !img.naturalHeight) return;
        const ratio = img.naturalWidth / img.naturalHeight;
        setShape(ratio >= 1.45 ? "wide" : "compact");
      }}
      className={cn("object-contain select-none", sizeClass, className)}
    />
  );
}
