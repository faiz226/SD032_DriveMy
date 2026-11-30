// The walls of each level, on a real Rapier world, headless: the level's route stays open and every side lane off it
// is closed; free drive has no walls at all (the owner, 29 Nov).
import RAPIER from '@dimforge/rapier3d-compat';
import { beforeAll, describe, expect, it } from 'vitest';
import type { Vec2 } from '../contracts';
import { circuit } from '../data';
import { crosses, type Level, levelFor, levelLoops, levelStretch, planWalls, WALL } from '../guidance';
import { getWorld } from './build';
import { addWorldColliders } from './colliders';
import { addWallColliders, useLevel, WALL_SIZE, wallMeshes } from './walls';

beforeAll(async () => { await RAPIER.init(); });

const S = circuit.route.samples;
const levels: Exclude<Level, null>[] = [{ mode: 'assessment' }, ...circuit.stations.map((s) => ({ mode: 'practice' as const, station: s.id }))];
const name = (l: Exclude<Level, null>) => (l.mode === 'assessment' ? 'assessment' : l.station);

/** A physics world with the yard and one level's walls; `hits` says whether a ray between two points meets a wall. */
function yardWith(level: Level) {
  const world = new RAPIER.World({ x: 0, y: -9.81, z: 0 });
  addWorldColliders(RAPIER, world, getWorld(circuit));
  const walls = addWallColliders(RAPIER, world, planWalls(circuit, level));
  world.step();
  const at = WALL_SIZE.high / 2;   // a ray at bumper height
  const hits = (p: Vec2, q: Vec2) => {
    const len = Math.hypot(q[0] - p[0], q[1] - p[1]);
    if (len < 1e-6) return false;
    const ray = new RAPIER.Ray({ x: p[0], y: at, z: -p[1] }, { x: (q[0] - p[0]) / len, y: 0, z: -(q[1] - p[1]) / len });
    return !!world.castRay(ray, len, true, undefined, undefined, undefined, undefined, (c) => walls.handles.has(c.handle));
  };
  return { world, walls, hits };
}

describe('walls per level', () => {
  it('has no walls, and no blocker colliders at all, in free drive', () => {
    expect(planWalls(circuit, null)).toEqual([]);
    const { walls } = yardWith(null);
    expect(walls.count).toBe(0);
    expect(getWorld(circuit).colliders.boxes.filter((b) => /barrier|wall/.test(b.name))).toHaveLength(0);
    expect(wallMeshes([]).children).toHaveLength(0);
  });

  it.each(levels.map((l) => [name(l), l] as const))('%s: keeps its route open, a car width either side', (_, level) => {
    const [lo, hi] = levelStretch(circuit, level);
    const route = S.filter((q) => q[0] >= lo && q[0] <= hi);
    const { hits } = yardWith(level);
    for (let i = 1; i < route.length; i++) {
      const [a, b] = [route[i - 1], route[i]];
      if (Math.hypot(b[1] - a[1], b[2] - a[2]) > 1) continue;   // a jump in the line (a manoeuvre), not a road
      const h = Math.atan2(b[2] - a[2], b[1] - a[1]);
      for (const off of [-0.9, 0, 0.9]) {
        const n: Vec2 = [-Math.sin(h) * off, Math.cos(h) * off];
        expect(hits([a[1] + n[0], a[2] + n[1]], [b[1] + n[0], b[2] + n[1]]), `s=${a[0]} offset ${off}`).toBe(false);
      }
    }
  });

  it.each(levels.map((l) => [name(l), l] as const))('%s: closes every side lane that leads off its route', (_, level) => {
    const [lo, hi] = levelStretch(circuit, level);
    const route = S.filter((q) => q[0] >= lo && q[0] <= hi);
    const dRoute = (p: Vec2) => Math.min(...route.map((q) => Math.hypot(q[1] - p[0], q[2] - p[1])));
    const { hits } = yardWith(level);
    let checked = 0;
    for (const [a, b] of circuit.markings!.stop_lines!) {
      const mid: Vec2 = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
      const d = dRoute(mid);
      if (d <= WALL.onRoute || (level.mode === 'practice' && d > WALL.near)) continue;
      // a car leaving the junction into that lane: across its stop line, a few metres on, either way along the lane
      const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const n: Vec2 = [-(b[1] - a[1]) / len, (b[0] - a[0]) / len];
      const out = (s: number): Vec2 => [mid[0] + n[0] * s, mid[1] + n[1] * s];
      // the yard's traffic drives some lanes: in the assessment those stay open (its cars must never meet a wall)
      const traffic = (circuit.traffic?.loops ?? []).some((l) => l.points.some((p) => Math.hypot(p[0] - out(WALL.past)[0], p[1] - out(WALL.past)[1]) < 1.5 || Math.hypot(p[0] - out(-WALL.past)[0], p[1] - out(-WALL.past)[1]) < 1.5));
      if (level.mode === 'assessment' && traffic) continue;
      expect(hits(out(-4), out(4)), `lane at ${mid.map((v) => v.toFixed(1))}`).toBe(true);
      checked++;
    }
    expect(checked).toBeGreaterThan(0);
  });

  it('gives each station its own walls, near its own stretch of route', () => {
    const sets = circuit.stations.map((s) => planWalls(circuit, { mode: 'practice', station: s.id }).map((w) => w.note).sort().join('|'));
    expect(new Set(sets).size).toBe(circuit.stations.length);
  });
});

describe('walls as levels change (the owner, 1 Dec: walls sometimes blocked the road)', () => {
  const run = (sequence: Level[]) => sequence.map((l) => { useLevel.getState().set(l); return planWalls(circuit, useLevel.getState().level).map((w) => w.note).sort().join('|'); });

  it('puts up exactly the new level\'s walls on every switch and restart, and none in free drive or at the menu', () => {
    const side = levelFor('practice', 'side-parking');
    const ramp = levelFor('practice', 'ramp-test');
    const exam = levelFor('assessment', 'hill-start');
    const seen = run([side, levelFor('free', 'side-parking'), side, side, ramp, exam, null, ramp]);
    const only = (l: Level) => planWalls(circuit, l).map((w) => w.note).sort().join('|');
    expect(seen).toEqual([only(side), '', only(side), only(side), only(ramp), only(exam), '', only(ramp)]);
    expect(levelFor('free', 'z-curve')).toBeNull();
  });

  it.each(levels.map((l) => [name(l), l] as const))('%s: no traffic car ever drives through a wall', (_, level) => {
    const walls = planWalls(circuit, level);
    for (const loop of levelLoops(circuit, level)) for (const w of walls) expect(crosses(w, loop.points), `${loop.id} / ${w.note}`).toBe(false);
  });

  it('keeps every loop in the assessment (the roundabout cars too) and the roundabout loop for road merging', () => {
    expect(levelLoops(circuit, levelFor('assessment', 'hill-start')).length).toBe(circuit.traffic!.loops.length);
    expect(levelLoops(circuit, levelFor('practice', 'road-merging')).map((l) => l.id)).toContain('roundabout');
  });

  it.each(circuit.stations.map((s) => [s.id] as const))('%s: practice is closed in: a wall behind the start and one past the exit', (id) => {
    const walls = planWalls(circuit, levelFor('practice', id));
    expect(walls.some((w) => w.note === `behind the ${id} start`)).toBe(true);
    expect(walls.some((w) => w.note === `past the ${id} exit` || w.note.startsWith('past the exit road'))).toBe(true);
  });
});
