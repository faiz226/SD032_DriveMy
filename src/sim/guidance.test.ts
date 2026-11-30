import { describe, expect, it } from 'vitest';
import { circuit } from './data';
import { onPavement, rad } from './geom';
import { entryOf, firstMove, guideSpot, markerClear, planChevrons, routeIndex, spawnLookYaw, startPoses } from './guidance';
import { getWorld } from './world/build';
import { rightOf } from './world/cues';

const route = circuit.route.samples;
const routeDistance = (p: [number, number]) => Math.min(...route.map((s) => Math.hypot(s[1] - p[0], s[2] - p[1])));
const named = (id: string) => circuit.stations.find((g) => g.id === id)!;
const poseOf = (id: string) => ({ at: named(id).start.at, heading: rad(named(id).start.heading_deg) });

describe('the first move is shown from every start', () => {
  it('knows which way each level begins', () => {
    const kind = (id: string) => firstMove(circuit, poseOf(id)).kind;
    expect(kind('side-parking')).toBe('right');   // 3-point parking starts by turning right
    expect(kind('s-curve')).toBe('right');
    expect(kind('z-curve')).toBe('right');
    expect(kind('hill-start')).toBe('ahead');
    expect(kind('ramp-test')).toBe('ahead');
    expect(kind('parallel-parking')).toBe('ahead');
    expect(firstMove(circuit, { at: circuit.spawn.at, heading: rad(circuit.spawn.heading_deg) }).kind).toBe('ahead');
  });

  it('turns the head towards a turn at the start, and not for straight on', () => {
    expect(spawnLookYaw(circuit, poseOf('side-parking'))).toBeLessThan(-0.3);   // right is negative
    expect(spawnLookYaw(circuit, poseOf('hill-start'))).toBe(0);
    for (const pose of startPoses(circuit)) expect(Math.abs(spawnLookYaw(circuit, pose))).toBeLessThanOrEqual(0.75);
  });
});

describe('chevron boards on the bends', () => {
  const chevrons = planChevrons(circuit);
  it('has boards, none on the paving, none in the way of the route', () => {
    expect(chevrons.length).toBeGreaterThan(8);
    for (const c of chevrons) {
      expect(onPavement(circuit, c.at)).toBe(false);
      expect(routeDistance(c.at)).toBeGreaterThan(2);
    }
  });
  it('points each board the way the road turns (the S curve changes sides, so the rest must agree)', () => {
    let agree = 0;
    for (const c of chevrons) {
      const i = route.reduce((best, s, k) => (Math.hypot(s[1] - c.at[0], s[2] - c.at[1]) < Math.hypot(route[best][1] - c.at[0], route[best][2] - c.at[1]) ? k : best), 0);
      const turn = ((route[Math.min(route.length - 1, i + 24)][3] - route[Math.max(0, i - 24)][3] + 540) % 360) - 180;
      if (Math.sign(turn) === (c.kind === 'left' ? 1 : -1)) agree += 1;
    }
    expect(agree / chevrons.length).toBeGreaterThan(0.85);
  });
});

describe('the yard keeps no barricades', () => {
  it('has no barriers, no X markers and no floating sign boards: only the chevron boards on the bends', () => {
    const world = getWorld(circuit);
    expect(world.colliders.boxes.filter((b) => /barrier|wall/.test(b.name))).toHaveLength(0);
    const meshes = world.group.getObjectByName('guidance')!.children;
    expect(meshes.map((m) => m.name).sort()).toEqual(['posts', 'signs']);
  });
});

describe('the hill stop box', () => {
  it('is wide enough for a normal stop: 1.6 m along the road, centred where it was', () => {
    const band = named('hill-start').stop_band!;
    expect(+(band.s_to - band.s_from).toFixed(2)).toBe(1.6);
    expect((band.s_from + band.s_to) / 2).toBeCloseTo(24.1, 5);
  });
});

describe('boards read the right way round', () => {
  it("puts a board's right where the driver's right is, for a driver heading any way", () => {
    for (const h of [0, 90, 180, 270, 37]) {
      const heading = rad(h);
      const [rx, ry] = rightOf(heading + Math.PI);          // the board faces back at the driver
      expect(rx).toBeCloseTo(Math.sin(heading), 6);          // the driver's own right
      expect(ry).toBeCloseTo(-Math.cos(heading), 6);
    }
  });
});

describe('the floating direction guide', () => {
  const S = circuit.route.samples;
  const poseAt = (i: number) => ({ at: [S[i][1], S[i][2]] as [number, number], heading: rad(S[i][3]) });

  it('hangs over the route ahead, high above the road, facing the car', () => {
    let last: number | null = null;
    for (let i = 0; i < S.length; i += 25) {
      const spot = guideSpot(circuit, poseAt(i), last);
      if (!spot) continue;
      last = spot.idx;
      expect(spot.up).toBeGreaterThanOrEqual(2.5);   // the driver's eye is about 1.2 m up: it hangs above the horizon, the road below stays in view
      expect(onPavement(circuit, spot.at), `s=${S[i][0]}`).toBe(true);
      // faces the car: its facing heading points from it back to the car
      const back = Math.atan2(S[i][2] - spot.at[1], S[i][1] - spot.at[0]);
      expect(Math.abs(Math.atan2(Math.sin(spot.face - back), Math.cos(spot.face - back)))).toBeLessThan(1e-9);
      expect(Math.abs(spot.point)).toBeLessThanOrEqual(Math.PI / 2);
    }
  });

  it('points straight on along a straight, and leans the way the road bends', () => {
    // a start before a right turn (side parking) and one on a straight (the hill)
    const turn = guideSpot(circuit, poseOf('side-parking'), null)!;
    expect(turn.point).toBeLessThan(-0.5);   // right is negative
    const straight = guideSpot(circuit, poseOf('hill-start'), null)!;
    expect(Math.abs(straight.point)).toBeLessThan(0.2);
  });

  it('is gone while the car reverses through a manoeuvre, and keeps to the pass of the route the car is on', () => {
    const m = circuit.route.manoeuvres[0];
    const i = S.findIndex((q) => q[0] >= (m.s_from + m.s_to) / 2);
    expect(guideSpot(circuit, poseAt(i), i)).toBeNull();
    // given where it was, progress runs on along this pass rather than jumping to a nearer one
    const j = 400;
    expect(routeIndex(circuit, [S[j][1], S[j][2]], j - 5)).toBeGreaterThanOrEqual(j - 2);
  });
});

describe('the guide and the station marker never overlap (the owner, 1 Dec)', () => {
  it('fades the chevrons out near the next station\'s marker, and leaves them alone far from it', () => {
    for (const st of circuit.stations) {
      const e = entryOf(circuit, st.id)!;
      expect(markerClear(circuit, e, st.id)).toBe(0);
      expect(markerClear(circuit, [e[0] + 5, e[1]], st.id)).toBe(0);
      expect(markerClear(circuit, [e[0] + 20, e[1]], st.id)).toBe(1);
    }
  });
});
