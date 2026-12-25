// The other cars and the signals in the scene. The traffic model (model.ts) is stepped with the physics by the page;
// this draws it: every moving car's body in one instanced mesh, its wheels in another (turning with the road and
// steering with the line), its lamps in a third (brake lamps and indicators), each car with a solid box our car
// cannot drive through; and the signal lamps lit from the model's clock.
import { useGLTF } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { CuboidCollider, type RapierRigidBody, RigidBody, useBeforePhysicsStep, useRapier } from '@react-three/rapier';
import type { World } from '@dimforge/rapier3d-compat';
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { circuit } from '../data';
import { disposeMesh, LAMPS, lampClock, lampMesh, paintLamps } from '../physics/Lamps';
import { BODY, TINTS, WHEELS, swiftGeometry, wheelGeometry } from '../physics/OtherCars';
import { SWIFT_2022 as CAR } from '../physics/cars/swift-2022';
import type { Tier } from '../quality';
import { getWorld } from '../world/build';
import type { Traffic } from './model';

const LIT = { red: new THREE.Color(1, 0.08, 0.04), amber: new THREE.Color(1, 0.55, 0.02), green: new THREE.Color(0.1, 1, 0.35) };
const DARK = 0.12;   // an unlit lamp shows this much of its colour
const LAMP_R = 0.1;
const UP = new THREE.Vector3(0, 1, 0);
const m4 = new THREE.Matrix4();
const q = new THREE.Quaternion();
const v = new THREE.Vector3();
const tmpScale = new THREE.Vector3();
const one = new THREE.Vector3(1, 1, 1);
const carM = new THREE.Matrix4();
const local = new THREE.Matrix4();
const steerM = new THREE.Matrix4();
const spinM = new THREE.Matrix4();

/** Where a car drawn about its wheelbase's middle sits for a rear-axle pose on flat ground (the loops never climb). */
function place(x: number, y: number, heading: number) {
  const half = (CAR.axle.front - CAR.axle.rear) / 2;
  v.set(x + Math.cos(heading) * half, CAR.wheelRadius, -(y + Math.sin(heading) * half));
  q.setFromAxisAngle(UP, heading);
  return m4.compose(v, q, one);
}

const JUMP_M = 1;   // further than any car goes in one physics step: the yard's cars were set out afresh (a restart)

/**
 * Bring a car's solid box to its next pose. Moved there, the box carries the speed the move takes into whatever it
 * touches: a fresh yard puts every car somewhere new in one step, and one touching ours would throw it off the yard
 * at hundreds of km/h. So a jump is a placing, at no speed.
 * Guarded against freed/stale Rapier handles (e.g. during traffic loop swaps or restarts).
 */
export function moveBox(rb: RapierRigidBody, at: { x: number; y: number; z: number }, rotation: THREE.Quaternion, world?: World) {
  if (typeof rb.isValid === 'function' && !rb.isValid()) return;
  if (world && !world.getRigidBody(rb.handle)) return;
  const now = rb.translation();
  if (Math.hypot(at.x - now.x, at.z - now.z) > JUMP_M) {
    rb.setTranslation(at, true);
    rb.setRotation(rotation, true);
    return;
  }
  rb.setNextKinematicTranslation(at);
  rb.setNextKinematicRotation(rotation);
}

/** Send an instanced mesh's new matrices and colours to the GPU (outside the component: hooks keep memos immutable). */
function upload(m: THREE.InstancedMesh) {
  m.instanceMatrix.needsUpdate = true;
  if (m.instanceColor) m.instanceColor.needsUpdate = true;
}

/**
 * Every car, its wheels and its lamps where the model has them this frame. `spin` keeps each car's wheel angle,
 * turned on by the distance it rolled since the last frame.
 */
function draw(model: Traffic, dt: number, spin: Float64Array, cars: THREE.InstancedMesh, wheels: THREE.InstancedMesh, lamps: THREE.InstancedMesh) {
  const t = lampClock();
  const list = model.poses();
  cars.count = Math.min(list.length, cars.instanceMatrix.count);
  wheels.count = Math.min(list.length * WHEELS.length, wheels.instanceMatrix.count);
  lamps.count = Math.min(list.length * LAMPS.length, lamps.instanceMatrix.count);
  list.forEach((p, i) => {
    if (i >= cars.count) return;
    carM.copy(place(p.x, p.y, p.heading));
    cars.setMatrixAt(i, carM);
    spin[i] = (spin[i] + ((p.kmh / 3.6) * dt) / CAR.wheelRadius) % (2 * Math.PI);
    spinM.makeRotationZ(-spin[i]);
    WHEELS.forEach((w, k) => {
      const wi = i * WHEELS.length + k;
      if (wi >= wheels.count) return;
      steerM.makeRotationY(w.front ? p.steer : 0);
      local.copy(carM).multiply(steerM.setPosition(w.hub)).multiply(spinM).multiply(w.turn);
      wheels.setMatrixAt(wi, local);
    });
    LAMPS.forEach((lamp, j) => {
      const li = i * LAMPS.length + j;
      if (li >= lamps.count) return;
      lamps.setMatrixAt(li, local.copy(carM).multiply(lamp.matrix));
    });
    if ((i + 1) * LAMPS.length <= lamps.count) {
      paintLamps(lamps, i * LAMPS.length, { brake: p.braking, head: false, reverse: false, indicator: p.indicator, hazard: p.hazard }, t);
    }
  });
  for (const m of [cars, wheels, lamps]) upload(m);
}

export function TrafficView({ tier, traffic, version = 0 }: { tier: Tier; traffic: () => Traffic; version?: number }) {
  const { world } = useRapier();
  const files = CAR.files(tier);
  const body = useGLTF(files.body);
  const wheel = useGLTF(files.wheel);
  // Read poses whenever `version` bumps (on start / restart / station switch) so rigid bodies match the active Traffic instance.
  const poses = useMemo(() => traffic().poses(), [traffic, version]);
  const carCount = poses.length;
  const capacity = Math.max(1, carCount);
  const cars = useMemo(() => {
    const m = new THREE.InstancedMesh(swiftGeometry(body.scene, wheel.scene, false), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, metalness: 0.15 }), capacity);
    for (let i = 0; i < capacity; i++) m.setColorAt(i, TINTS[(i + 2) % TINTS.length]);
    m.count = carCount;
    m.frustumCulled = false;   // spread over the yard: one bounding sphere would cull them wrongly
    return m;
  }, [body.scene, wheel.scene, capacity, carCount]);
  const wheels = useMemo(() => {
    const m = new THREE.InstancedMesh(wheelGeometry(wheel.scene), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, metalness: 0.1 }), capacity * WHEELS.length);
    m.count = carCount * WHEELS.length;
    m.frustumCulled = false;
    return m;
  }, [wheel.scene, capacity, carCount]);
  const carLamps = useMemo(() => {
    const m = lampMesh(capacity * LAMPS.length);
    m.count = carCount * LAMPS.length;
    return m;
  }, [capacity, carCount]);
  const spin = useMemo(() => new Float64Array(capacity), [capacity]);
  const bodies = useRef(new Map<string, RapierRigidBody>());

  // Prune any stale rigid-body handles when the active traffic car set changes.
  useEffect(() => {
    const alive = new Set(poses.map((p) => p.id));
    for (const id of bodies.current.keys()) {
      if (!alive.has(id)) bodies.current.delete(id);
    }
  }, [poses]);

  // the lamps: three discs on each head's face, lit by its group's light
  const lamps = getWorld(circuit).lamps;
  const discs = useMemo(() => {
    const m = new THREE.InstancedMesh(new THREE.CircleGeometry(LAMP_R, 16), new THREE.MeshBasicMaterial({ toneMapped: false }), lamps.length);
    lamps.forEach((lamp, i) => {
      q.setFromAxisAngle(UP, lamp.facing + Math.PI / 2);   // a disc faces +Z; turn it to face along the lamp's heading
      m.setMatrixAt(i, m4.compose(lamp.position, q, one));
      m.setColorAt(i, LIT[lamp.colour].clone().multiplyScalar(DARK));
    });
    m.frustumCulled = false;
    return m;
  }, [lamps]);
  useEffect(() => () => { for (const m of [cars, wheels, carLamps, discs]) disposeMesh(m); }, [cars, wheels, carLamps, discs]);

  // the solid boxes follow the cars a physics step at a time
  useBeforePhysicsStep(() => {
    const active = traffic().poses();
    for (let i = 0; i < active.length; i++) {
      const p = active[i];
      const rb = bodies.current.get(p.id);
      if (!rb) continue;
      place(p.x, p.y, p.heading).decompose(v, q, tmpScale);
      moveBox(rb, { x: v.x, y: v.y + BODY.rise, z: v.z }, q, world);
    }
  });

  useFrame((_, dt) => {
    const model = traffic();
    draw(model, Math.min(dt, 0.1), spin, cars, wheels, carLamps);
    lamps.forEach((lamp, i) => {
      const lit = model.lights(lamp.signal)[lamp.group] === lamp.colour;
      discs.setColorAt(i, lit ? LIT[lamp.colour] : LIT[lamp.colour].clone().multiplyScalar(DARK));
    });
    upload(discs);
  });

  return (
    <>
      <primitive object={cars} />
      <primitive object={wheels} />
      <primitive object={carLamps} />
      <primitive object={discs} />
      {poses.map((p) => {
        place(p.x, p.y, p.heading).decompose(v, q, tmpScale);
        return (
          <RigidBody
            key={p.id}
            ref={(rb) => {
              if (rb) bodies.current.set(p.id, rb);
              else bodies.current.delete(p.id);
            }}
            type="kinematicPosition"
            colliders={false}
            position={[v.x, v.y + BODY.rise, v.z]}
            quaternion={[q.x, q.y, q.z, q.w]}
          >
            <CuboidCollider args={[BODY.halfLength, BODY.halfHeight, BODY.halfWidth]} />
          </RigidBody>
        );
      })}
    </>
  );
}
