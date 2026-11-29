// The level's walls (planWalls in ../guidance says where): plain low graphite walls with a lighter graphite top, on the palette
// of the kerbs, each with a box collider. Which level is on is set when a run starts; free drive sets none.
import type { World } from '@dimforge/rapier3d-compat';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { create } from 'zustand';
import type { Level, WallSpec } from '../guidance';
import type { BoxCollider } from './build';

type Rapier = typeof import('@dimforge/rapier3d-compat').default;

export const WALL_SIZE = { high: 0.7, thick: 0.3, cap: 0.06 } as const;

/** The level being driven: an assessment, one station's practice, or null (free drive, or no run yet): no walls. */
export const useLevel = create<{ level: Level; set(level: Level): void }>((set) => ({ level: null, set: (level) => set({ level }) }));

/** A wall as a box collider: centred on the strip, as high as the wall, turned to run from a to b. */
export function wallBox(w: WallSpec): BoxCollider {
  const len = Math.hypot(w.b[0] - w.a[0], w.b[1] - w.a[1]);
  const mid = [(w.a[0] + w.b[0]) / 2, (w.a[1] + w.b[1]) / 2];
  return {
    name: `wall:${w.note}`,
    halfExtents: [len / 2, WALL_SIZE.high / 2, WALL_SIZE.thick / 2],
    position: [mid[0], WALL_SIZE.high / 2, -mid[1]],
    rotationY: Math.atan2(w.b[1] - w.a[1], w.b[0] - w.a[0]),
  };
}

/** The walls' look: the bodies in one mesh, the tops in another (two draw calls whatever the count). */
export function wallMeshes(walls: WallSpec[]): THREE.Group {
  const group = new THREE.Group();
  group.name = 'walls';
  if (!walls.length) return group;
  const place = (g: THREE.BufferGeometry, box: BoxCollider, lift = 0) => {
    g.rotateY(box.rotationY);
    g.translate(box.position[0], box.position[1] + lift, box.position[2]);
    return g;
  };
  const boxes = walls.map(wallBox);
  const bodies = mergeGeometries(boxes.map((b) => place(new THREE.BoxGeometry(b.halfExtents[0] * 2, WALL_SIZE.high, WALL_SIZE.thick), b)));
  const caps = mergeGeometries(boxes.map((b) => place(new THREE.BoxGeometry(b.halfExtents[0] * 2 + 0.02, WALL_SIZE.cap, WALL_SIZE.thick + 0.02), b, WALL_SIZE.high / 2)));
  group.add(new THREE.Mesh(bodies, new THREE.MeshStandardMaterial({ color: '#2a2b2e', roughness: 0.85 })));
  group.add(new THREE.Mesh(caps, new THREE.MeshStandardMaterial({ color: '#5b5d62', roughness: 0.7 })));
  return group;
}

const yawQuat = (yaw: number) => ({ x: 0, y: Math.sin(yaw / 2), z: 0, w: Math.cos(yaw / 2) });

/** The walls' colliders on a physics world (the scene and the headless tests both use this). Returns how to take them off. */
export function addWallColliders(R: Rapier, world: World, walls: WallSpec[]) {
  const handles = new Set<number>();
  if (!walls.length) return { count: 0, handles, remove() {} };
  const body = world.createRigidBody(R.RigidBodyDesc.fixed());
  for (const b of walls.map(wallBox)) {
    handles.add(world.createCollider(R.ColliderDesc.cuboid(...b.halfExtents).setTranslation(...b.position).setRotation(yawQuat(b.rotationY)), body).handle);
  }
  return {
    count: walls.length,
    handles,
    remove() { if (world.getRigidBody(body.handle)) world.removeRigidBody(body); },
  };
}
