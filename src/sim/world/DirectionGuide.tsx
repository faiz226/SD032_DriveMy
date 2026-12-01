// The floating direction guide in the scene: three amber chevrons hanging over the road ahead, facing the driver and
// leaning the way the road goes (guideSpot in ../guidance places it). A wave runs up the chevrons and the stack bobs
// a little, both under a second a cycle; with reduced motion it stands still and lit. Not a road sign: a game marker.
import { useFrame } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { circuit } from '../data';
import { guideSpot, markerClear } from '../guidance';
import { useRun } from '../ui/run';
import { getWorld } from './build';

const REDUCED = typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
const COLOUR = '#F2B705';
const CHEVRON = { wide: 1.1, deep: 0.42, arm: 0.17, apart: 0.42, count: 3 };
const MOTION = { period: 0.9, lag: 0.12, bob: 0.06, dim: 0.45, ease: 0.15 };   // seconds, metres; dim: the wave's low

/** One chevron, pointing up its own +y: two arms meeting at the tip, in the xy plane. */
function chevronGeometry(): THREE.BufferGeometry {
  const { wide, deep, arm } = CHEVRON;
  const half = wide / 2;
  // outer V then inner V, as a strip of two quads
  const p = [
    [-half, -deep / 2], [0, deep / 2], [half, -deep / 2],
    [half, -deep / 2 - arm], [0, deep / 2 - arm * 1.4], [-half, -deep / 2 - arm],
  ];
  const v = new Float32Array(p.flatMap(([x, y]) => [x, y, 0]));
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(v, 3));
  g.setIndex([0, 5, 4, 0, 4, 1, 1, 4, 3, 1, 3, 2]);
  return g;
}

const shown = new THREE.Vector3();
const want = new THREE.Vector3();

export function DirectionGuide() {
  // gone while a station is under way (its own marks and the steps lead then); shown on the way between stations
  const between = useRun((s) => s.state.stations.find((x) => x.id === s.state.current)?.status !== 'armed' && !s.state.ended);
  const yard = getWorld(circuit);
  const geometry = useMemo(() => chevronGeometry(), []);
  const materials = useMemo(() => Array.from({ length: CHEVRON.count }, () => new THREE.MeshBasicMaterial({
    color: COLOUR, transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false,
  })), []);
  const root = useRef<THREE.Group>(null);
  const lean = useRef<THREE.Group>(null);
  const idx = useRef<number | null>(null);
  const placed = useRef(false);

  useFrame(({ clock }, dt) => {
    const g = root.current;
    const pose = useRun.getState().pose;
    const raw = between && pose ? guideSpot(circuit, pose, idx.current) : null;
    // the yellow marker over the next station's entry says where to go there: the chevrons step aside (the owner, 1 Dec)
    const station = useRun.getState().state.current;
    const spot = raw && station ? { ...raw, opacity: raw.opacity * markerClear(circuit, raw.at, station) } : raw;
    if (!g || !lean.current) return;
    if (!spot || spot.opacity <= 0) { g.visible = false; placed.current = false; if (spot) idx.current = spot.idx; return; }
    idx.current = spot.idx;
    g.visible = true;
    const t = clock.elapsedTime;
    want.set(spot.at[0], yard.surfaceHeight(spot.at[0], spot.at[1]) + spot.up, -spot.at[1]);
    // the snapshot comes ten times a second: ease towards it, so the guide glides rather than steps
    const k = placed.current ? 1 - Math.exp(-dt / MOTION.ease) : 1;
    shown.lerp(want, k);
    if (!placed.current) shown.copy(want);
    placed.current = true;
    g.position.set(shown.x, shown.y + (REDUCED ? 0 : Math.sin((t / MOTION.period) * Math.PI * 2) * MOTION.bob), shown.z);
    g.rotation.y = spot.face + Math.PI / 2;   // its face, +z, turned to the car
    lean.current.rotation.z += (spot.point - lean.current.rotation.z) * k;
    materials.forEach((m, i) => {
      // a wave up the stack, the nearest chevron first, so the eye is drawn the way to go
      const phase = ((t - i * MOTION.lag) / MOTION.period) % 1;
      const wave = REDUCED ? 1 : MOTION.dim + (1 - MOTION.dim) * (0.5 + 0.5 * Math.cos(phase * Math.PI * 2));
      m.opacity = spot.opacity * wave;
    });
  });

  return (
    <group ref={root} visible={false}>
      <group ref={lean}>
        {materials.map((m, i) => (
          <mesh key={i} geometry={geometry} material={m} position={[0, (i - (CHEVRON.count - 1) / 2) * CHEVRON.apart, 0]} renderOrder={2} />
        ))}
      </group>
    </group>
  );
}
