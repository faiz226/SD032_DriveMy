import type { SVGProps } from "react";

export type StationIconId =
  | "hill-start"
  | "side-parking"
  | "parallel-parking"
  | "s-curve"
  | "z-curve"
  | "ramp-test"
  | "road-merging";

interface StationIconProps extends SVGProps<SVGSVGElement> {
  station: StationIconId;
}

/**
 * Coherent 24x24 stroke-rounded icon family for all seven Malaysian JPJ circuit stations.
 * Unified stroke weight (1.8), rounded joins/caps, and optical padding across light & dark themes.
 */
export function StationIcon({ station, className = "h-6 w-6", ...props }: StationIconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
      {...props}
    >
      {station === "hill-start" && (
        <>
          <path d="M3 19L12.5 8.5L21 15" />
          <path d="M3 19H21" opacity={0.4} />
          <line x1="12.5" y1="6.5" x2="12.5" y2="11" strokeWidth={2} />
          <path d="M6.4 13.4L8.6 10.9L10.8 11.4L11.4 13.1" />
          <circle cx="7.4" cy="14.2" r="1.2" />
          <circle cx="10.2" cy="14.2" r="1.2" />
        </>
      )}
      {station === "side-parking" && (
        <>
          <path d="M5 10V19H19V10" />
          <path d="M9.5 6.5V15.5" />
          <path d="M7.5 13.5L9.5 15.5L11.5 13.5" />
          <rect x="13" y="12.5" width="3.8" height="4.5" rx="1" />
        </>
      )}
      {station === "parallel-parking" && (
        <>
          <path d="M3 18.5H21" />
          <path d="M5 15.5V18.5M19 15.5V18.5" />
          <rect x="8" y="12.5" width="8" height="4" rx="1.2" />
          <path d="M5.5 7.5C8.5 7.5 9.5 10 12 10" strokeDasharray="2 2" />
          <path d="M4.2 6L6 7.5L4.2 9" />
        </>
      )}
      {station === "s-curve" && (
        <>
          <path d="M5 18C5 13.5 11.5 13.5 12 12C12.5 10.5 19 10.5 19 6" strokeWidth={2} />
          <path d="M3.5 13.5C3.5 9.5 8.5 9.5 9.5 7.5" opacity={0.45} />
          <path d="M20.5 10.5C20.5 14.5 15.5 14.5 14.5 16.5" opacity={0.45} />
          <path d="M17.2 7.5L19 5.5L20.8 7.5" />
        </>
      )}
      {station === "z-curve" && (
        <>
          <path d="M4 18.5V12H12V5.5H20" strokeWidth={2} />
          <path d="M7.5 18.5V15.5H15.5V9H20" opacity={0.42} />
          <path d="M18.2 3.8L20.2 5.5L18.2 7.2" />
        </>
      )}
      {station === "ramp-test" && (
        <>
          <path d="M2.5 17.5L7.5 11.5H16.5L21.5 17.5" />
          <path d="M2.5 17.5H21.5" opacity={0.35} />
          <rect x="9.5" y="7.5" width="5" height="2.6" rx="0.8" />
          <line x1="17.5" y1="6.5" x2="17.5" y2="11.5" strokeWidth={2} />
        </>
      )}
      {station === "road-merging" && (
        <>
          <path d="M4 6H20" />
          <path d="M4 11H20" strokeDasharray="2.5 2.5" opacity={0.5} />
          <path d="M4 18.5C9.5 18.5 11.5 14 14 14H19.5" strokeWidth={2} />
          <path d="M17.8 12.2L19.8 14L17.8 15.8" />
          <path d="M17.8 7.8L19.8 6L17.8 4.2" opacity={0.55} />
        </>
      )}
    </svg>
  );
}
