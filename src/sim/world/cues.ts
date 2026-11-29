// The chevron boards on the yard's bends as three.js meshes: the boards in one mesh, their posts in another, drawn with
// unlit materials so they read as lit by night as by day. (The level's walls are in ./walls; the floating direction
// guide in ./DirectionGuide.)
import * as THREE from 'three';
import type { CircuitData, Vec2 } from '../contracts';
import { dir } from '../geom';
import { planChevrons } from '../guidance';

type RGB = [number, number, number];
const BLACK: RGB = [0.04, 0.04, 0.04];
const WHITE: RGB = [0.97, 0.97, 0.94];

/**
 * The signs themselves are the official Malaysia files (docs/sign-sources.md), laid on a plane as a texture: nothing
 * of a sign is drawn here. T17a and T17b are the chevron alignment signs (right and left).
 */
export const SIGN_FILES = {
  right: { url: '/signs/263bc825012bcc83.svg', aspect: 450 / 600 },   // Malaysia_road_sign_T17a
  left: { url: '/signs/ae147611d2116fed.svg', aspect: 450 / 600 },    // Malaysia_road_sign_T17b
} as const;

/** The two sign files side by side in one texture (one draw call): each slot is 512 px, a sign fills its height. */
const SLOT = 512;
type Kind = 'left' | 'right';
const SLOTS: Kind[] = ['left', 'right'];
const slotRect = (kind: Kind): [number, number] => {
  const w = SLOT * SIGN_FILES[kind].aspect;
  const x0 = SLOTS.indexOf(kind) * SLOT + (SLOT - w) / 2;
  return [x0 / (SLOT * SLOTS.length), (x0 + w) / (SLOT * SLOTS.length)];
};

function signAtlas(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;   // tests have no document; the planes stay plain
  const canvas = document.createElement('canvas');
  canvas.width = SLOT * SLOTS.length;
  canvas.height = SLOT;
  const ctx = canvas.getContext('2d');
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  if (!ctx) return texture;
  for (const kind of SLOTS) {
    const image = new Image();
    image.onload = () => {
      const [u0, u1] = slotRect(kind);
      ctx.drawImage(image, u0 * canvas.width, 0, (u1 - u0) * canvas.width, SLOT);
      texture.needsUpdate = true;
    };
    image.src = SIGN_FILES[kind].url;
  }
  return texture;
}

/** Merged triangles with vertex colours and UVs (UVs only matter to the sign planes). */
class Mesher {
  pos: number[] = [];
  col: number[] = [];
  uv: number[] = [];
  quad(a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3, d: THREE.Vector3, colour: RGB, [u0, u1] = [0, 1]) {
    const corners = [[u0, 0], [u1, 0], [u1, 1], [u0, 0], [u1, 1], [u0, 1]];
    [a, b, c, a, c, d].forEach((p, i) => { this.pos.push(p.x, p.y, p.z); this.col.push(...colour); this.uv.push(...corners[i]); });
  }
  geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    return g;
  }
}

/** Circuit point and height to three.js. */
const to3 = (x: number, y: number, z: number) => new THREE.Vector3(x, z, -y);

/** A flat shape in a vertical plane: frame origin (circuit x, y), `right` the unit vector to the viewer's right. */
function plane(origin: Vec2, right: Vec2, lift = 0, push: Vec2 = [0, 0]) {
  return (u: number, v: number) => to3(origin[0] + right[0] * u + push[0], origin[1] + right[1] * u + push[1], v + lift);
}

/** The viewer's right, for a board whose face points along `face` (towards the viewer, who looks along the opposite way). */
export const rightOf = (face: number): Vec2 => {
  const [nx, ny] = dir(face);
  return [-ny, nx];
};

/** A sign plane, `w` wide by `w / aspect` high, its bottom edge `bottom` m up, facing along `face`. */
function board(m: Mesher, origin: Vec2, face: number, w: number, bottom: number, kind: Kind) {
  const [nx, ny] = dir(face);
  const front = plane(origin, rightOf(face), bottom, [nx * 0.02, ny * 0.02]);
  const h = w / SIGN_FILES[kind].aspect;
  m.quad(front(-w / 2, 0), front(w / 2, 0), front(w / 2, h), front(-w / 2, h), WHITE, slotRect(kind));
  return h;
}

function post(m: Mesher, at: Vec2, height: number, colour: RGB, half = 0.04) {
  for (const [dx, dy] of [[1, 0], [0, 1]]) {
    m.quad(to3(at[0] - dx * half, at[1] - dy * half, 0), to3(at[0] + dx * half, at[1] + dy * half, 0), to3(at[0] + dx * half, at[1] + dy * half, height), to3(at[0] - dx * half, at[1] - dy * half, height), colour);
  }
}

export function buildGuidance(c: CircuitData): THREE.Group {
  const signs = new Mesher();
  const posts = new Mesher();   // the sign posts: plain colours, one draw call

  // a chevron board on a post at each bend
  for (const ch of planChevrons(c)) {
    post(posts, ch.at, 1.2, BLACK);
    board(signs, ch.at, ch.face, 0.8, 0.9, ch.kind);
  }

  const group = new THREE.Group();
  group.name = 'guidance';
  const unlit = (o: THREE.MeshBasicMaterialParameters = {}) => new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, toneMapped: false, fog: false, ...o });
  const add = (name: string, m: Mesher, material: THREE.Material) => {
    const mesh = new THREE.Mesh(m.geometry(), material);
    mesh.name = name;
    mesh.matrixAutoUpdate = false;
    group.add(mesh);
  };
  add('signs', signs, unlit({ map: signAtlas(), vertexColors: false, transparent: true, alphaTest: 0.1 }));
  add('posts', posts, unlit());
  return group;
}
