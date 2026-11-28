/**
 * Detailed top-view Perodua hatchback illustration (F16) replacing the plain rectangle car
 * in the roundabout exercise and hazard visuals. Centered at (0, 0), facing +X (right).
 * Nominal dimensions: length 24 (-12..12), width 12 (-6..6) so it drops cleanly into scaled SVGs.
 */
interface TopViewCarProps {
  /** Which side's turn indicators are currently lit. */
  indicatorSide?: "left" | "right" | "both" | null;
  /** Whether the blinking lamp is currently on. */
  lampOn?: boolean;
  /** Body paint fill colour. */
  bodyFill?: string;
}

export function TopViewCar({
  indicatorSide = null,
  lampOn = false,
  bodyFill = "#F3B81D",
}: TopViewCarProps) {
  const leftLit = lampOn && (indicatorSide === "left" || indicatorSide === "both");
  const rightLit = lampOn && (indicatorSide === "right" || indicatorSide === "both");

  return (
    <g>
      {/* Soft contact shadow beneath chassis */}
      <rect x="-12.5" y="-6.2" width="25" height="12.4" rx="5" fill="rgba(0,0,0,0.38)" />

      {/* Subtle wheel arches */}
      <rect x="4.5" y="-6.3" width="4.4" height="1.2" rx="0.5" fill="#181715" />
      <rect x="4.5" y="5.1" width="4.4" height="1.2" rx="0.5" fill="#181715" />
      <rect x="-8.6" y="-6.3" width="4.4" height="1.2" rx="0.5" fill="#181715" />
      <rect x="-8.6" y="5.1" width="4.4" height="1.2" rx="0.5" fill="#181715" />

      {/* Wing mirrors */}
      <path d="M 3.2 -5.4 L 4.6 -7.4 L 5.8 -7.1 L 4.8 -5.4 Z" fill={bodyFill} stroke="#11100E" strokeWidth="0.55" />
      <path d="M 3.2 5.4 L 4.6 7.4 L 5.8 7.1 L 4.8 5.4 Z" fill={bodyFill} stroke="#11100E" strokeWidth="0.55" />

      {/* Contoured hatchback body shell */}
      <path
        d="M -11.4 -4.3 C -11.4 -5.3 -10.1 -5.8 -7.8 -5.8 L 6.8 -5.7 C 9.7 -5.6 11.6 -4.5 11.9 -2.5 L 11.9 2.5 C 11.6 4.5 9.7 5.6 6.8 5.7 L -7.8 5.8 C -10.1 5.8 -11.4 5.3 -11.4 4.3 Z"
        fill={bodyFill}
        stroke="#11100E"
        strokeWidth="0.85"
      />

      {/* Bonnet crease lines */}
      <path d="M 5.4 -3.2 L 10.2 -2.6 M 5.4 3.2 L 10.2 2.6" stroke="rgba(17,16,14,0.22)" strokeWidth="0.45" strokeLinecap="round" />

      {/* Windscreen (front curved glass) */}
      <path
        d="M 2.2 -4.2 C 4.2 -4.1 5.6 -3.5 6.4 -2.8 L 6.4 2.8 C 5.6 3.5 4.2 4.1 2.2 4.2 C 2.9 1.6 2.9 -1.6 2.2 -4.2 Z"
        fill="#1E242B"
        stroke="#0B0A09"
        strokeWidth="0.45"
      />
      {/* Windscreen glint */}
      <path d="M 3.6 -3.1 L 5.4 -2.2 L 5.4 -0.8 L 3.8 -1.6 Z" fill="rgba(255,255,255,0.25)" />

      {/* Roof panel */}
      <rect x="-6.6" y="-3.9" width="8.5" height="7.8" rx="1.6" fill={bodyFill} stroke="rgba(17,16,14,0.25)" strokeWidth="0.45" />

      {/* Rear hatchback window */}
      <path
        d="M -7.1 -3.7 C -8.4 -3.5 -9.4 -2.9 -9.9 -2.3 L -9.9 2.3 C -9.4 2.9 -8.4 3.5 -7.1 3.7 C -7.5 1.4 -7.5 -1.4 -7.1 -3.7 Z"
        fill="#1E242B"
        stroke="#0B0A09"
        strokeWidth="0.45"
      />

      {/* Side glass strips */}
      <path d="M -6.3 -4.6 L 1.6 -4.7 L 1.2 -4.1 L -6.0 -4.0 Z" fill="#1E242B" opacity="0.82" />
      <path d="M -6.3 4.6 L 1.6 4.7 L 1.2 4.1 L -6.0 4.0 Z" fill="#1E242B" opacity="0.82" />

      {/* Headlamps */}
      <ellipse cx="11.1" cy="-3.4" rx="0.9" ry="1.35" fill="#FFFBEB" stroke="#11100E" strokeWidth="0.35" />
      <ellipse cx="11.1" cy="3.4" rx="0.9" ry="1.35" fill="#FFFBEB" stroke="#11100E" strokeWidth="0.35" />

      {/* Rear tail-lamps */}
      <rect x="-11.5" y="-4.4" width="1.0" height="2.0" rx="0.4" fill="#C8102E" />
      <rect x="-11.5" y="2.4" width="1.0" height="2.0" rx="0.4" fill="#C8102E" />

      {/* Turn indicators (front & rear corners, glowing amber when active) */}
      {leftLit && (
        <>
          <circle cx="10.4" cy="-4.8" r="3.4" fill="#F59E0B" opacity="0.35" />
          <circle cx="-10.6" cy="-4.8" r="3.2" fill="#F59E0B" opacity="0.35" />
        </>
      )}
      {rightLit && (
        <>
          <circle cx="10.4" cy="4.8" r="3.4" fill="#F59E0B" opacity="0.35" />
          <circle cx="-10.6" cy="4.8" r="3.2" fill="#F59E0B" opacity="0.35" />
        </>
      )}
      <circle cx="10.4" cy="-4.7" r="1.45" fill={leftLit ? "#FFB703" : "#64748B"} stroke="#11100E" strokeWidth="0.35" />
      <circle cx="10.4" cy="4.7" r="1.45" fill={rightLit ? "#FFB703" : "#64748B"} stroke="#11100E" strokeWidth="0.35" />
      <circle cx="-10.6" cy="-4.7" r="1.35" fill={leftLit ? "#FFB703" : "#64748B"} stroke="#11100E" strokeWidth="0.35" />
      <circle cx="-10.6" cy="4.7" r="1.35" fill={rightLit ? "#FFB703" : "#64748B"} stroke="#11100E" strokeWidth="0.35" />
    </g>
  );
}
