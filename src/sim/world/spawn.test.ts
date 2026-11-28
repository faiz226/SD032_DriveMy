// Every start stands clear on the paving; a start before a turn stands back far enough that the way on is in view
// once the head turns back to the front (the owner, 29 Nov).
import { describe, expect, it } from 'vitest';
import { circuit, swift } from '../data';
import { onPavement, rad } from '../geom';
import { spawnLookYaw, startPoses } from '../guidance';
import { buildWorld } from './build';

const world = buildWorld(circuit);
const half = { long: swift.length_m / 2 + 0.2, wide: swift.width_mirrors_m / 2 + 0.2 };

/** What a car at (x, y, heading) would touch: a kerb (off the paving) or a box collider, else nothing. */
function touches(x: number, y: number, h: number): string {
  const [ux, uy] = [Math.cos(h), Math.sin(h)];
  for (const a of [-half.long, -half.long / 2, 0, half.long / 2, half.long]) for (const b of [-half.wide, 0, half.wide]) {
    const p: [number, number] = [x + ux * a - uy * b, y + uy * a + ux * b];
    if (!onPavement(circuit, p)) return `kerb at ${p.map((v) => v.toFixed(2))}`;
    for (const bx of world.colliders.boxes) {
      const dx = p[0] - bx.position[0];
      const dz = -p[1] - bx.position[2];
      const [c, s] = [Math.cos(bx.rotationY), Math.sin(bx.rotationY)];
      if (Math.abs(c * dx - s * dz) < bx.halfExtents[0] && Math.abs(s * dx + c * dz) < bx.halfExtents[2]) return 'a box';
    }
  }
  return '';
}

describe('where each level starts', () => {
  it('starts every station clear of kerbs, booths and the fence', () => {
    for (const g of circuit.stations) expect(touches(g.start.at[0], g.start.at[1], rad(g.start.heading_deg)), g.id).toBe('');
  });

  it('stands the starts before a turn 4 m back, and still turns the head to the way on', () => {
    const moved = circuit.stations.filter((g) => g.start.back_m);
    expect(moved.map((g) => g.id).sort()).toEqual(['s-curve', 'side-parking', 'z-curve']);
    for (const g of moved) {
      expect(g.start.back_m).toBe(4);
      const pose = { at: g.start.at, heading: rad(g.start.heading_deg) };
      expect(Math.abs(spawnLookYaw(circuit, pose)), g.id).toBeGreaterThan(0.3);
    }
  });

  it('keeps the straight-on starts straight on', () => {
    for (const pose of startPoses(circuit)) {
      const g = circuit.stations.find((s) => s.start.at === pose.at);
      if (!g || g.start.back_m) continue;
      if (['hill-start', 'parallel-parking', 'ramp-test', 'road-merging'].includes(g.id)) expect(spawnLookYaw(circuit, pose), g.id).toBe(0);
    }
  });
});
