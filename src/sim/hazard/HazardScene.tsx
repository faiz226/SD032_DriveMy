// One hazard clip in 3D: a plain Malaysian street (traffic keeps left), the actors moving on their keyframes, and the
// camera on the learner's rail at eye height. Low-poly on purpose: what matters is where things move, not how they look.
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { type ReactElement, type RefObject, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { type Actor, type ActorKind, EYE, FOV_DEG, type Key, sample, type Scene } from './scenes';

/** Circuit frame (x along, y left, z up) to three.js. */
const v3 = (x: number, y: number, z = 0) => new THREE.Vector3(x, z, -y);

const COLOURS = { asphalt: '#3a3c3f', line: '#efeee8', pavement: '#b9b5ac', kerb: '#8f8b83', grass: '#6f8f4e', sky: '#bcd4e6', glass: '#20262c', tyre: '#151515', skin: '#c68b59' };
const ROAD = { half: 3.5, from: -80, to: 280 };

function Box({ at, size, colour, rot = 0 }: { at: THREE.Vector3; size: [number, number, number]; colour: string; rot?: number }) {
  return (
    <mesh position={at} rotation={[0, rot, 0]}>
      <boxGeometry args={size} />
      <meshStandardMaterial color={colour} roughness={0.9} />
    </mesh>
  );
}

/** The street for a scene's layout: road, lines, pavements, the side road, the crossing, and buildings for depth. */
function Street({ layout }: { layout: Scene['layout'] }) {
  const parts = useMemo(() => {
    const out: ReactElement[] = [];
    const len = ROAD.to - ROAD.from;
    const mid = (ROAD.from + ROAD.to) / 2;
    const leftEdge = layout.parking ? 5.6 : ROAD.half;
    const gaps = [layout.junction && [layout.junction - 4.5, layout.junction + 4.5], layout.driveway && [layout.driveway - 2, layout.driveway + 2]].filter(Boolean) as [number, number][];
    let k = 0;
    const key = () => `p${k++}`;
    // road, and the parking strip on the left if there is one
    out.push(<Box key={key()} at={v3(mid, (leftEdge - ROAD.half) / 2, -0.01)} size={[len, 0.02, leftEdge + ROAD.half]} colour={COLOURS.asphalt} />);
    // centre line: short urban strokes (2 m on, 4 m off); edge lines unbroken
    for (let x = ROAD.from; x < ROAD.to; x += 6) out.push(<Box key={key()} at={v3(x + 1, 0, 0.005)} size={[2, 0.01, 0.12]} colour={COLOURS.line} />);
    for (const y of [-(ROAD.half - 0.2), ROAD.half - 0.2]) out.push(<Box key={key()} at={v3(mid, y, 0.005)} size={[len, 0.01, 0.12]} colour={COLOURS.line} />);
    // pavements: the right one whole, the left one cut where a side road or a driveway meets it
    out.push(<Box key={key()} at={v3(mid, -ROAD.half - 1.5, 0.075)} size={[len, 0.15, 3]} colour={COLOURS.pavement} />);
    const cuts = [ROAD.from, ...gaps.flat(), ROAD.to];
    for (let i = 0; i < cuts.length; i += 2) {
      const [a, b] = [cuts[i], cuts[i + 1]];
      if (b > a) out.push(<Box key={key()} at={v3((a + b) / 2, leftEdge + 1.5, 0.075)} size={[b - a, 0.15, 3]} colour={COLOURS.pavement} />);
    }
    if (layout.junction !== undefined) {
      const j = layout.junction;
      out.push(<Box key={key()} at={v3(j, 30, -0.01)} size={[9, 0.02, 53]} colour={COLOURS.asphalt} />);
      for (let y = 4.2; y < 5; y += 0.6) for (let x = j - 4; x < j; x += 0.6) out.push(<Box key={key()} at={v3(x + 0.15, y, 0.005)} size={[0.3, 0.01, 0.15]} colour={COLOURS.line} />);   // give way, broken
    }
    if (layout.driveway !== undefined) out.push(<Box key={key()} at={v3(layout.driveway, leftEdge + 6, 0)} size={[4, 0.05, 12]} colour={COLOURS.pavement} />);
    if (layout.zebra !== undefined) {
      for (let y = -ROAD.half + 0.5; y < ROAD.half; y += 1.2) out.push(<Box key={key()} at={v3(layout.zebra, y, 0.006)} size={[3, 0.01, 0.6]} colour={COLOURS.line} />);
      for (const y of [-ROAD.half - 0.5, ROAD.half + 0.5]) {   // Belisha beacons: black and white posts, amber globes
        out.push(<Box key={key()} at={v3(layout.zebra - 1.8, y, 1.2)} size={[0.12, 2.4, 0.12]} colour="#e8e8e8" />);
        out.push(<mesh key={key()} position={v3(layout.zebra - 1.8, y, 2.5)}><sphereGeometry args={[0.2, 12, 8]} /><meshStandardMaterial color="#f4a51c" emissive="#f4a51c" emissiveIntensity={0.6} /></mesh>);
      }
    }
    if (layout.busBay !== undefined) out.push(<Box key={key()} at={v3(layout.busBay - 2, leftEdge + 2.4, 1.25)} size={[4, 2.5, 1.2]} colour="#7b8d93" />);   // the shelter
    // buildings and trees, the same every time (a fixed pattern, not random)
    for (let x = ROAD.from + 10, i = 0; x < ROAD.to; x += 14, i++) {
      for (const side of [1, -1]) {
        if (side > 0 && gaps.some(([a, b]) => x > a - 8 && x < b + 8)) continue;
        const h = 4 + ((i * 7 + (side > 0 ? 3 : 0)) % 9);
        const y = side * (leftEdge * (side > 0 ? 1 : 0) + (side > 0 ? 0 : ROAD.half) + 9 + (i % 3));
        out.push(<Box key={key()} at={v3(x, y, h / 2)} size={[10, h, 6]} colour={['#d9cbb4', '#c7b9a6', '#e4ddd0', '#b8a998'][(i + (side > 0 ? 1 : 0)) % 4]} />);
        const ty = side * (Math.abs(y) - 4.5);
        out.push(<mesh key={key()} position={v3(x + 7, ty, 1.2)}><cylinderGeometry args={[0.15, 0.2, 2.4, 6]} /><meshStandardMaterial color="#6b4f3a" /></mesh>);
        out.push(<mesh key={key()} position={v3(x + 7, ty, 3)}><sphereGeometry args={[1.4, 8, 6]} /><meshStandardMaterial color="#3f6b35" roughness={1} /></mesh>);
      }
    }
    return out;
  }, [layout]);
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[100, -0.03, 0]}>
        <planeGeometry args={[600, 300]} />
        <meshStandardMaterial color={COLOURS.grass} roughness={1} />
      </mesh>
      {parts}
    </group>
  );
}

/** The shapes of each kind, nose along +x (three.js), sitting on the ground. */
function Body({ kind, colour, lamp }: { kind: ActorKind; colour: string; lamp: RefObject<THREE.MeshStandardMaterial | null> }) {
  const paint = <meshStandardMaterial color={colour} roughness={0.5} metalness={0.2} />;
  const glass = <meshStandardMaterial color={COLOURS.glass} roughness={0.2} />;
  const lamps = (rear: number, wide: number, up: number) => (
    <mesh position={[rear, up, 0]}>
      <boxGeometry args={[0.05, 0.14, wide]} />
      <meshStandardMaterial ref={lamp} color="#5a1010" emissive="#000000" />
    </mesh>
  );
  switch (kind) {
    case 'car':
      return (
        <group>
          <mesh position={[0, 0.55, 0]}><boxGeometry args={[4, 0.7, 1.75]} />{paint}</mesh>
          <mesh position={[-0.25, 1.12, 0]}><boxGeometry args={[2.1, 0.5, 1.55]} />{glass}</mesh>
          {lamps(-2.01, 1.5, 0.72)}
        </group>
      );
    case 'motorcycle':
      return (
        <group>
          <mesh position={[0, 0.55, 0]}><boxGeometry args={[1.9, 0.45, 0.35]} />{paint}</mesh>
          <mesh position={[-0.1, 1.25, 0]}><cylinderGeometry args={[0.2, 0.25, 0.9, 8]} /><meshStandardMaterial color="#2b2d42" /></mesh>
          <mesh position={[0, 1.82, 0]}><sphereGeometry args={[0.18, 10, 8]} /><meshStandardMaterial color="#e9ecef" /></mesh>
        </group>
      );
    case 'bus':
      return (
        <group>
          <mesh position={[0, 1.65, 0]}><boxGeometry args={[11, 2.9, 2.5]} />{paint}</mesh>
          <mesh position={[0.3, 2.1, 0]}><boxGeometry args={[10.6, 0.9, 2.52]} />{glass}</mesh>
        </group>
      );
    case 'lorry':
      return (
        <group>
          <mesh position={[2.9, 1.5, 0]}><boxGeometry args={[2.2, 2.6, 2.4]} /><meshStandardMaterial color="#e9e5dc" /></mesh>
          <mesh position={[-1.2, 1.8, 0]}><boxGeometry args={[6, 3, 2.45]} />{paint}</mesh>
          {lamps(-4.21, 2.2, 0.8)}
        </group>
      );
    case 'pedestrian':
    case 'child': {
      const s = kind === 'child' ? 0.65 : 1;
      return (
        <group scale={s}>
          <mesh position={[0, 0.45, 0]}><cylinderGeometry args={[0.13, 0.13, 0.9, 8]} /><meshStandardMaterial color="#2b2d42" /></mesh>
          <mesh position={[0, 1.2, 0]}><cylinderGeometry args={[0.22, 0.2, 0.65, 10]} />{paint}</mesh>
          <mesh position={[0, 1.65, 0]}><sphereGeometry args={[0.14, 12, 10]} /><meshStandardMaterial color={COLOURS.skin} /></mesh>
        </group>
      );
    }
    case 'dog':
      return (
        <group>
          <mesh position={[0, 0.45, 0]}><boxGeometry args={[0.8, 0.3, 0.26]} />{paint}</mesh>
          <mesh position={[0.45, 0.62, 0]}><boxGeometry args={[0.25, 0.22, 0.2]} />{paint}</mesh>
          {[-0.3, 0.3].map((x) => <mesh key={x} position={[x, 0.15, 0]}><boxGeometry args={[0.08, 0.3, 0.22]} />{paint}</mesh>)}
        </group>
      );
    case 'ball':
      return <mesh position={[0, 0.12, 0]}><sphereGeometry args={[0.12, 12, 10]} />{paint}</mesh>;
  }
}

function Mover({ actor, time }: { actor: Actor; time: () => number }) {
  const group = useRef<THREE.Group>(null);
  const lamp = useRef<THREE.MeshStandardMaterial>(null);
  useFrame(() => {
    const t = time();
    const p = sample(actor.track, t);
    group.current?.position.set(p.x, 0, -p.y);
    group.current?.rotation.set(0, p.h, 0);
    if (lamp.current) {
      const braking = actor.brakeFrom !== undefined && t >= actor.brakeFrom && t < actor.brakeFrom + 4;
      const reversing = actor.reverseFrom !== undefined && t >= actor.reverseFrom && t < actor.reverseFrom + 5;
      lamp.current.emissive.set(braking ? '#ff2020' : reversing ? '#ffffff' : '#000000');
      lamp.current.emissiveIntensity = braking || reversing ? 1.6 : 0;
    }
  });
  return <group ref={group}><Body kind={actor.kind} colour={actor.colour ?? '#888'} lamp={lamp} /></group>;
}

function Rail({ rail, time }: { rail: Key[]; time: () => number }) {
  const camera = useThree((s) => s.camera);
  useFrame(() => {
    const p = sample(rail, time());
    camera.position.set(p.x, EYE, -p.y);
    camera.rotation.set(-0.035, p.h - Math.PI / 2, 0, 'YXZ');   // three's camera looks down -z: turn it to the heading
  });
  return null;
}

/** A clip: give it the scene and a clock (seconds into the clip). */
export function HazardScene({ scene, time }: { scene: Scene; time: () => number }) {
  return (
    // three's fov is vertical: FOV_DEG across a 16:9 view is about 0.62 of it up and down
    <Canvas camera={{ fov: FOV_DEG * 0.62, near: 0.1, far: 400 }} dpr={[1, 1.75]} gl={{ antialias: true }}>
      <color attach="background" args={[COLOURS.sky]} />
      <fog attach="fog" args={[COLOURS.sky, 90, 260]} />
      <hemisphereLight args={['#eaf2ff', '#6f8f4e', 0.9]} />
      <directionalLight position={[60, 80, 30]} intensity={1.4} />
      <Street layout={scene.layout} />
      {scene.actors.map((a, i) => <Mover key={`${scene.id}:${i}`} actor={a} time={time} />)}
      <Rail rail={scene.rail} time={time} />
    </Canvas>
  );
}
