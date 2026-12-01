// What the yard tells a learner without words: where the first move goes (a lit board over the road at the spawn), where
// the road turns (yellow and black chevron boards, as on a Malaysian bend) and where it is closed (a glowing barrier
// strip with X markers). Pure data and geometry in the circuit frame, no three.js, so tests can check it headlessly.
import type { CircuitData, Vec2 } from './contracts';
import { dir, onPavement, rad, wrapPi } from './geom';


export type CueKind = 'left' | 'right' | 'ahead';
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

// ------------------------------------------------------------------------------------------------------------------
// Walls per level (the owner, 29 Nov: "I just want walls and floating direction animations. The walls should only
// block what should be blocked in each level. No blockade at all in free drive.") A wall closes the mouth of each side
// lane that leads off the level's stretch of route, 2.2 m past that lane's stop line; the assessment drives the whole
// route, a station's practice only its own stretch, and free drive has none.

export type Level = { mode: 'assessment' } | { mode: 'practice'; station: string } | null;

/** The level a run is: free drive has none. */
export const levelFor = (mode: 'assessment' | 'practice' | 'free', station: string): Level =>
  mode === 'free' ? null : mode === 'practice' ? { mode: 'practice', station } : { mode: 'assessment' };
export interface WallSpec { a: Vec2; b: Vec2; note: string }

export const WALL = { past: 2.2, clear: 1.8, minLong: 2, onRoute: 3, near: 15, behind: 3.5, exitRun: 10, endPast: 1.5 } as const;

/** The stretch of route a level drives, in metres along it. */
export function levelStretch(c: CircuitData, level: Exclude<Level, null>): [number, number] {
  const list = samples(c);
  if (level.mode === 'assessment') return [list[0][0], list[list.length - 1][0]];
  const st = c.stations.find((g) => g.id === level.station);
  if (!st) throw new Error(`unknown station: ${level.station}`);
  return [list[nearest(c, st.start.at)][0], st.s_to + WALL.exitRun];
}

const centreOf = (poly: Vec2[]): Vec2 => [poly.reduce((a, p) => a + p[0], 0) / poly.length, poly.reduce((a, p) => a + p[1], 0) / poly.length];

/** The walls a level drives between; none in free drive. */
export function planWalls(c: CircuitData, level: Level): WallSpec[] {
  if (!level) return [];
  const [lo, hi] = levelStretch(c, level);
  const route = samples(c).filter((q) => q[0] >= lo && q[0] <= hi);
  const dRoute = (p: Vec2) => Math.min(...route.map((q) => Math.hypot(q[1] - p[0], q[2] - p[1])));
  const junctions = [...c.junctions, ...(c.traffic?.junctions ?? [])].filter((j) => j.polygon).map((j) => centreOf(j.polygon));
  const walls: WallSpec[] = [];
  for (const [a, b] of c.markings?.stop_lines ?? []) {
    const mid: Vec2 = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    const d = dRoute(mid);
    if (d <= WALL.onRoute) continue;                                   // the level drives through this mouth
    if (level.mode === 'practice' && d > WALL.near) continue;          // a lane nowhere near this station
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const [ux, uy] = [(b[0] - a[0]) / len, (b[1] - a[1]) / len];
    const n: Vec2 = [-uy, ux];
    const junction = junctions.reduce((best, j) => (Math.hypot(j[0] - mid[0], j[1] - mid[1]) < Math.hypot(best[0] - mid[0], best[1] - mid[1]) ? j : best), junctions[0]);
    const away = Math.sign((mid[0] - junction[0]) * n[0] + (mid[1] - junction[1]) * n[1]) || 1;
    const shift = (t: number): Vec2 => [a[0] + ux * t + n[0] * away * WALL.past, a[1] + uy * t + n[1] * away * WALL.past];
    // keep the wall clear of the route, trimming its ends in where a corner of the route comes close
    let t0 = 0;
    let t1 = len;
    while (t0 < t1 && dRoute(shift(t0)) < WALL.clear) t0 += 0.1;
    while (t1 > t0 && dRoute(shift(t1)) < WALL.clear) t1 -= 0.1;
    if (t1 - t0 < WALL.minLong) continue;
    const r = (p: Vec2): Vec2 => [+p[0].toFixed(2), +p[1].toFixed(2)];
    walls.push({ a: r(shift(t0)), b: r(shift(t1)), note: `side lane at ${mid.map((v) => v.toFixed(1)).join(', ')}` });
  }
  if (level.mode === 'assessment') {
    walls.push({ a: [28.5, 56], b: [28.5, 66], note: 'behind the spawn: no driving back out of the course' });
    walls.push({ a: [9.6, 54.5], b: [16.6, 54.5], note: 'past the exit road: the course ends here' });
    // the yard's traffic drives these lanes: they stay open (the owner, 1 Dec: walls blocked the road, the cars ran
    // into them). The assessment needs its traffic, the roundabout cars above all.
    return walls.filter((w) => !(c.traffic?.loops ?? []).some((loop) => crosses(w, loop.points)));
  } else {
    // the end of the station's stretch, across the road: a practice stays inside its own station
    const list = samples(c);
    const endAt = list.find((q) => q[0] >= hi + WALL.endPast);
    if (!endAt) walls.push({ a: [9.6, 54.5], b: [16.6, 54.5], note: 'past the exit road: the course ends here' });   // the last station runs to the course's end
    else {
    const eh = rad(endAt[3]);
    const el: Vec2 = [-Math.sin(eh), Math.cos(eh)];
    const eHalf = endAt[4] / 2 + 0.4;
    walls.push({ a: [+(endAt[1] + el[0] * eHalf).toFixed(2), +(endAt[2] + el[1] * eHalf).toFixed(2)], b: [+(endAt[1] - el[0] * eHalf).toFixed(2), +(endAt[2] - el[1] * eHalf).toFixed(2)], note: `past the ${level.station} exit` });
    }
    // behind the station's start, across the road: no reversing back out the way the car came
    const st = c.stations.find((g) => g.id === level.station)!;
    const h = rad(st.start.heading_deg);
    const back: Vec2 = [st.start.at[0] - Math.cos(h) * WALL.behind, st.start.at[1] - Math.sin(h) * WALL.behind];
    const width = samples(c)[nearest(c, st.start.at)][4];
    const half = width / 2 + 0.4;
    const left: Vec2 = [-Math.sin(h), Math.cos(h)];
    const ends = [1, -1].map((s): Vec2 => [+(back[0] + left[0] * half * s).toFixed(2), +(back[1] + left[1] * half * s).toFixed(2)]);
    walls.push({ a: ends[0], b: ends[1], note: `behind the ${level.station} start` });
  }
  return walls;
}

/** Whether a wall cuts a polyline (a traffic loop). */
export function crosses(w: WallSpec, line: Vec2[]): boolean {
  const o = (p: Vec2, q: Vec2, r: Vec2) => Math.sign((q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]));
  for (let i = 1; i < line.length; i++) {
    const [c0, d0] = [line[i - 1], line[i]];
    if (o(w.a, w.b, c0) !== o(w.a, w.b, d0) && o(c0, d0, w.a) !== o(c0, d0, w.b)) return true;
  }
  return false;
}

/** The traffic loops that run in a level: none may drive through its walls, so a practice leaves out any that would. */
export function levelLoops(c: CircuitData, level: Level) {
  const loops = c.traffic?.loops ?? [];
  const walls = planWalls(c, level);
  return loops.filter((loop) => !walls.some((w) => crosses(w, loop.points)));
}

/** Where the "where next" marker floats: over the route at the station's start (ui/scene.tsx draws it there). */
export function entryOf(c: CircuitData, station: string): Vec2 | null {
  const st = c.stations.find((g) => g.id === station);
  if (!st) return null;
  const q = samples(c).find((s) => s[0] >= st.s_from) ?? samples(c)[0];
  return [q[1], q[2]];
}

/** 1 when the chevrons are well clear of the next station's marker, falling to 0 as they come within MARKER_CLEAR of it. */
export const MARKER_CLEAR = { gone: 8, full: 14 } as const;
export function markerClear(c: CircuitData, at: Vec2, station: string): number {
  const e = entryOf(c, station);
  if (!e) return 1;
  const d = Math.hypot(at[0] - e[0], at[1] - e[1]);
  return Math.max(0, Math.min(1, (d - MARKER_CLEAR.gone) / (MARKER_CLEAR.full - MARKER_CLEAR.gone)));
}
