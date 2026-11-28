// What the yard tells a learner without words: where the first move goes (a lit board over the road at the spawn), where
// the road turns (yellow and black chevron boards, as on a Malaysian bend) and where it is closed (a glowing barrier
// strip with X markers). Pure data and geometry in the circuit frame, no three.js, so tests can check it headlessly.
import type { CircuitData, Vec2 } from './contracts';
import { dir, onPavement, rad, wrapPi } from './geom';
import guidanceJson from '../../docs/circuit-v2/guidance.json';

export interface BarrierSpec { a: Vec2; b: Vec2; note: string }
export const BARRIERS = (guidanceJson as unknown as { barriers: BarrierSpec[] }).barriers;

export type CueKind = 'left' | 'right' | 'ahead';
export interface Gantry { at: Vec2; heading: number; width: number; kind: CueKind }
export interface Chevron { at: Vec2; /** the way the board's face points: towards the driver, a heading in radians */ face: number; kind: 'left' | 'right' }

const samples = (c: CircuitData) => c.route.samples;

/** The route window a start belongs to: a station's start comes just before its s_from, the spawn at the route's
 *  start. The route passes some roads twice, so a start is read on its own pass, not on whichever pass is nearest. */
function startOf(c: CircuitData, p: Vec2): { window: [number, number]; back: number } {
  const same = (q: Vec2) => Math.hypot(q[0] - p[0], q[1] - p[1]) < 0.01;
  const st = c.stations.find((g) => same(g.start.at));
  if (st) return { window: [st.s_from - 20, st.s_from], back: st.start.back_m ?? 0 };
  if (same(c.spawn.at)) return { window: [0, 20], back: 0 };
  return { window: [-Infinity, Infinity], back: 0 };
}

function nearest(c: CircuitData, p: Vec2): number {
  const [lo, hi] = startOf(c, p).window;
  let best = 0;
  let d = Infinity;
  samples(c).forEach((s, i) => {
    if (s[0] < lo || s[0] > hi) return;
    const e = Math.hypot(s[1] - p[0], s[2] - p[1]);
    if (e < d) { d = e; best = i; }
  });
  return best;
}

/** How far ahead of its old place a start looks for its first turn; a start moved back (back_m) looks that much further. */
const FIRST_MOVE_M = 12;

function at(c: CircuitData, s: number) {
  const list = samples(c);
  const i = list.findIndex((q) => q[0] >= s);
  return list[i < 0 ? list.length - 1 : i];
}

/** Where a car standing at `pose` has to go first: straight on, or round a bend that starts within FIRST_MOVE_M of where it used to stand. */
export function firstMove(c: CircuitData, pose: { at: Vec2; heading: number }): { kind: CueKind; turn: number; s: number } {
  const s0 = samples(c)[nearest(c, pose.at)][0];
  const turn = wrapPi(rad(at(c, s0 + FIRST_MOVE_M + startOf(c, pose.at).back)[3]) - pose.heading);   // positive: to the left
  const kind: CueKind = Math.abs(turn) < rad(25) ? 'ahead' : turn > 0 ? 'left' : 'right';
  return { kind, turn, s: s0 };
}

/** How far a learner's head starts turned towards the first move, radians (left is positive); 0 when it is straight on. */
export function spawnLookYaw(c: CircuitData, pose: { at: Vec2; heading: number }): number {
  const { kind, turn } = firstMove(c, pose);
  if (kind === 'ahead') return 0;
  return Math.sign(turn) * Math.min(0.75, (Math.abs(turn) / rad(90)) * 0.75);
}

/** Every pose a run can start from: the assessment spawn and each station's practice start. */
export const startPoses = (c: CircuitData) => [
  { at: c.spawn.at, heading: rad(c.spawn.heading_deg) },
  ...c.stations.map((g) => ({ at: g.start.at, heading: rad(g.start.heading_deg) })),
];

const GANTRY_AHEAD_M = 11;

/** One lit board over the road, ahead of each start; two starts close together share one. */
export function planGantries(c: CircuitData): Gantry[] {
  const out: Gantry[] = [];
  for (const pose of startPoses(c)) {
    const { kind, s } = firstMove(c, pose);
    const q = at(c, s + GANTRY_AHEAD_M);
    const g: Gantry = { at: [q[1], q[2]], heading: rad(q[3]), width: q[4], kind };
    if (out.some((o) => Math.hypot(o.at[0] - g.at[0], o.at[1] - g.at[1]) < 6)) continue;
    out.push(g);
  }
  return out;
}

const BEND_DEG = 35;       // a bend turns the heading this much within BEND_WINDOW_M
const BEND_WINDOW_M = 10;
const BOARDS_PER_BEND = 2;

/** Yellow and black chevron boards round every bend of the route, on whichever side of it is off the paving. */
export function planChevrons(c: CircuitData): Chevron[] {
  const list = samples(c);
  const out: Chevron[] = [];
  let i = 0;
  while (i < list.length - 1) {
    const j = list.findIndex((q) => q[0] >= list[i][0] + BEND_WINDOW_M);
    if (j < 0) break;
    const turn = wrapPi(rad(list[j][3]) - rad(list[i][3]));
    if (Math.abs(turn) < rad(BEND_DEG)) { i += 1; continue; }
    // the bend runs on until the heading stops changing
    let end = j;
    for (;;) {
      const k = list.findIndex((q) => q[0] >= list[end][0] + 2);
      if (k < 0) break;
      const step = wrapPi(rad(list[k][3]) - rad(list[end][3]));
      if (Math.abs(step) < rad(2) || Math.sign(step) !== Math.sign(turn)) break;
      end = k;
    }
    for (let n = 1; n <= BOARDS_PER_BEND; n++) {
      const k = Math.round(i + ((end - i) * n) / (BOARDS_PER_BEND + 1));
      const q = list[k];
      // which way the road turns right here (about 6 m either side), so an S curve's two bends each get their own way
      const local = wrapPi(rad(list[Math.min(list.length - 1, k + 24)][3]) - rad(list[Math.max(0, k - 24)][3]));
      if (Math.abs(local) < rad(10)) continue;
      const kind = local > 0 ? 'left' : 'right';
      const [tx, ty] = dir(rad(q[3]));
      const left: Vec2 = [-ty, tx];
      // the outside of the bend first (a driver steers away from it), else the inside
      for (const side of [kind === 'left' ? -1 : 1, kind === 'left' ? 1 : -1]) {
        const reach = q[4] / 2 + 0.9;
        const p: Vec2 = [q[1] + left[0] * side * reach, q[2] + left[1] * side * reach];
        if (onPavement(c, p) || onPavement(c, [q[1] + left[0] * side * (reach + 0.8), q[2] + left[1] * side * (reach + 0.8)])) continue;
        out.push({ at: p, face: Math.atan2(q[2] - p[1], q[1] - p[0]), kind });
        break;
      }
    }
    i = end + 1;
  }
  return out;
}

// ------------------------------------------------------------------------------------------------------------------
// The floating direction guide (the owner, 29 Nov: "like a game's direction sign floating with animations"): three
// chevrons hanging over the road a little way ahead on the route, facing the driver and pointing the way the road goes.
// High above the road so it never hides it; it fades as it comes close, and is gone while the car reverses.

export const GUIDE = { ahead: 12, lookOn: 4, height: 2.7, fadeNear: 5, fadeFar: 8, maxPoint: Math.PI / 2 } as const;

export interface GuideSpot {
  /** Where it hangs (circuit frame), and its height above the road under it. */
  at: Vec2; up: number;
  /** The heading the board faces: towards the car. */
  face: number;
  /** How far the chevrons lean from straight up, radians: positive, the way on bends left. */
  point: number;
  /** 0..1: it fades out as the car closes on it. */
  opacity: number;
  /** The route sample the car is at: feed it back next frame, so the guide keeps to this pass of the route. */
  idx: number;
}

/** The route sample nearest the car, looked for a little behind and well ahead of the last one (progress runs on). */
export function routeIndex(c: CircuitData, p: Vec2, last: number | null): number {
  const list = samples(c);
  const [lo, hi] = last === null ? [0, list.length - 1] : [Math.max(0, last - 20), Math.min(list.length - 1, last + 160)];
  let best = lo;
  let d = Infinity;
  for (let i = lo; i <= hi; i++) {
    const e = Math.hypot(list[i][1] - p[0], list[i][2] - p[1]);
    if (e < d) { d = e; best = i; }
  }
  return best;
}

/** Where the guide hangs for a car at `pose`; null while the car is in a manoeuvre the route doubles back through. */
export function guideSpot(c: CircuitData, pose: { at: Vec2; heading: number }, last: number | null): GuideSpot | null {
  const idx = routeIndex(c, pose.at, last);
  const s = samples(c)[idx][0];
  const reversing = c.route.manoeuvres.some((m) => s >= m.s_from - GUIDE.ahead && s <= m.s_to);
  if (reversing) return null;
  const q = at(c, s + GUIDE.ahead);
  const on = at(c, s + GUIDE.ahead + GUIDE.lookOn);
  const way = Math.atan2(on[2] - q[2], on[1] - q[1]);
  const point = Math.max(-GUIDE.maxPoint, Math.min(GUIDE.maxPoint, wrapPi(way - pose.heading)));
  const dist = Math.hypot(q[1] - pose.at[0], q[2] - pose.at[1]);
  const opacity = Math.max(0, Math.min(1, (dist - GUIDE.fadeNear) / (GUIDE.fadeFar - GUIDE.fadeNear)));
  return { at: [q[1], q[2]], up: GUIDE.height, face: Math.atan2(pose.at[1] - q[2], pose.at[0] - q[1]), point, opacity, idx };
}
