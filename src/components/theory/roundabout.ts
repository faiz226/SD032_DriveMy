export type RoundaboutExit = "left-9" | "straight-12" | "right-3" | "uturn-6";
export type ApproachLane = "left" | "right";
export type SignalAction = "left-entry" | "none-entry-left-exit" | "right-entry-left-exit";

export interface ExitSpec {
  id: RoundaboutExit;
  /** The 1st, 2nd, 3rd or 4th exit counted from the entry. */
  order: number;
  clockEn: string;
  clockMs: string;
  titleEn: string;
  titleMs: string;
  correctLane: ApproachLane;
  correctSignal: SignalAction;
  ruleEn: string;
  ruleMs: string;
}

// KPP Automatic, viewer pages 257–259.
export const EXIT_SPECS: ExitSpec[] = [
  {
    id: "left-9",
    order: 1,
    clockEn: "9 o'clock (First exit left)",
    clockMs: "Pukul 9 (Susur keluar pertama kiri)",
    titleEn: "Turn left at first exit",
    titleMs: "Belok kiri di susur pertama",
    correctLane: "left",
    correctSignal: "left-entry",
    ruleEn:
      "Approach in the left lane, signal left before entering, stay in the outer (left) circulatory lane, and keep the left signal on until exiting.",
    ruleMs:
      "Masuk melalui lorong kiri, beri isyarat kiri sebelum memasuki bulatan, kekal di lorong luar (kiri), dan kekalkan isyarat kiri sehingga keluar.",
  },
  {
    id: "straight-12",
    order: 2,
    clockEn: "12 o'clock (Second exit straight)",
    clockMs: "Pukul 12 (Susur kedua terus)",
    titleEn: "Go straight with the left lane clear",
    titleMs: "Terus ke hadapan apabila lorong kiri lapang",
    correctLane: "left",
    correctSignal: "none-entry-left-exit",
    ruleEn:
      "When the left lane is clear, approach in that lane, stay in it and signal left after passing the first exit.",
    ruleMs:
      "Jika lorong kiri lapang, masuk dan kekal di lorong itu. Beri isyarat kiri selepas melepasi susur keluar pertama.",
  },
  {
    id: "right-3",
    order: 3,
    clockEn: "3 o'clock (Third exit right)",
    clockMs: "Pukul 3 (Susur ketiga kanan)",
    titleEn: "Turn right at third exit",
    titleMs: "Belok kanan di susur ketiga",
    correctLane: "right",
    correctSignal: "right-entry-left-exit",
    ruleEn:
      "Approach in the right lane, signal right before entering and keep it on in the inner lane, then signal left after passing the 12 o'clock exit.",
    ruleMs:
      "Dekati di lorong kanan, beri isyarat kanan sebelum masuk dan kekalkan isyarat di lorong dalam, kemudian beri isyarat kiri selepas melepasi simpang pukul 12.",
  },
  {
    id: "uturn-6",
    order: 4,
    clockEn: "6 o'clock (Fourth exit U-turn)",
    clockMs: "Pukul 6 (Susur keempat pusingan U)",
    titleEn: "Full circle U-turn",
    titleMs: "Pusingan lengkap (Pusingan U)",
    correctLane: "right",
    correctSignal: "right-entry-left-exit",
    ruleEn:
      "Approach in the right lane, signal right before entering and keep it on in the inner lane around the island, then signal left after passing the 3 o'clock exit.",
    ruleMs:
      "Dekati di lorong kanan, beri isyarat kanan sebelum masuk dan kekalkan isyarat di lorong dalam mengelilingi pulau bulatan, kemudian beri isyarat kiri selepas melepasi simpang pukul 3.",
  },
];

// 280 x 280 coordinate space. Left-hand traffic (Malaysia), clockwise circulation.
// Every arm is 84 units wide (98..182): 2 approach lanes (98..137) | median divider (138..142) | 2 opposing lanes (143..182).
export const VIEWBOX = 280;
export const CENTRE = { x: 140, y: 140 };
export const ARM_HALF_WIDTH = 42;
export const LANE_WIDTH = 19;
export const APPROACH_LANE_X: Record<ApproachLane, number> = {
  left: 108,   // outer approach lane center
  right: 128,  // inner approach lane center
};
export const START_Y = 240;
export const RING_RADIUS: Record<ApproachLane, number> = {
  left: 61,    // outer circulatory lane center
  right: 39,   // inner circulatory lane center
};
export const ISLAND_RADIUS = 26;
export const RING_DIVIDER_RADIUS = 50;
export const RING_OUTER_RADIUS = 74;

const EXITS: Record<
  RoundaboutExit,
  { axis: "x" | "y"; at: Record<ApproachLane, number>; dir: -1 | 1; end: (lane: ApproachLane) => [number, number] }
> = {
  // Exit lanes carry outbound traffic on the left side of the departing direction (2 lanes per exit arm).
  "left-9": {
    axis: "y",
    at: { left: 172, right: 152 },
    dir: -1,
    end: (lane) => [28, lane === "left" ? 172 : 152],
  },
  "straight-12": {
    axis: "x",
    at: { left: 108, right: 128 },
    dir: -1,
    end: (lane) => [lane === "left" ? 108 : 128, 28],
  },
  "right-3": {
    axis: "y",
    at: { left: 108, right: 128 },
    dir: 1,
    end: (lane) => [252, lane === "left" ? 108 : 128],
  },
  "uturn-6": {
    axis: "x",
    at: { left: 172, right: 152 },
    dir: 1,
    end: (lane) => [lane === "left" ? 172 : 152, 240],
  },
};

const num = (value: number) => Number(value.toFixed(2));
const angle = (x: number, y: number) => Math.atan2(y - CENTRE.y, x - CENTRE.x);

/** The path a car drives from the chosen approach lane to an exit, in the outer (left) or inner (right) ring. */
export function routePath(exit: RoundaboutExit, lane: ApproachLane): string {
  const r = RING_RADIUS[lane];
  const entryX = APPROACH_LANE_X[lane];
  const entryY = CENTRE.y + Math.sqrt(r * r - (entryX - CENTRE.x) ** 2);
  const target = EXITS[exit];
  const exitCoord = target.at[lane];
  let px: number;
  let py: number;
  if (target.axis === "y") {
    py = exitCoord;
    px = CENTRE.x + target.dir * Math.sqrt(r * r - (py - CENTRE.y) ** 2);
  } else {
    px = exitCoord;
    py = CENTRE.y + target.dir * Math.sqrt(r * r - (px - CENTRE.x) ** 2);
  }
  const turn = (angle(px, py) - angle(entryX, entryY) + 2 * Math.PI) % (2 * Math.PI);
  const large = turn > Math.PI ? 1 : 0;
  const [ex, ey] = target.end(lane);
  return `M ${entryX} ${START_Y} L ${entryX} ${num(entryY)} A ${r} ${r} 0 ${large} 1 ${num(px)} ${num(py)} L ${ex} ${ey}`;
}

export const EXIT_BADGE: Record<RoundaboutExit, { x: number; y: number }> = {
  "left-9": { x: 24, y: 140 },
  "straight-12": { x: 140, y: 24 },
  "right-3": { x: 256, y: 140 },
  "uturn-6": { x: 162, y: 260 },
};

export interface SignalStretch {
  side: "left" | "right";
  from: number;
  to: number;
}

/** When each indicator is on, as a share of the trip (0 = entry, 1 = out of the exit). */
export const SIGNAL_PLAN: Record<SignalAction, SignalStretch[]> = {
  "left-entry": [{ side: "left", from: 0, to: 1 }],
  "none-entry-left-exit": [{ side: "left", from: 0.55, to: 1 }],
  "right-entry-left-exit": [
    { side: "right", from: 0, to: 0.6 },
    { side: "left", from: 0.6, to: 1 },
  ],
};

export function indicatorAt(action: SignalAction | null, progress: number): "left" | "right" | null {
  if (!action) return null;
  return SIGNAL_PLAN[action].find((stretch) => progress >= stretch.from && progress < stretch.to)?.side ?? null;
}
