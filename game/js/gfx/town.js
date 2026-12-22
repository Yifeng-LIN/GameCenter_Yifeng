// Matières de la ville et placement des maisons du kit (tools/monde/ville.py).
import * as THREE from 'three';
import { matTex } from './shared.js';
import { addMats, scatter } from './flora.js';

const S = (color, roughness, o = {}) => () => new THREE.MeshStandardMaterial({ color, roughness, vertexColors: true, ...(typeof o === 'function' ? o() : o) });
addMats({
  enduit: S(0xffffff, 0.92, () => matTex('enduit', 0.2, 0.7)), pierre: S(0xefe3cd, 0.88, () => matTex('pierre', 0.3, 0.8)),
  tuile: S(0xffffff, 0.8, () => matTex('tuile', 0.3, 1.3)), ardoise: S(0x74869c, 0.55, () => matTex('ardoise', 0.34, 1.1)),
  bois: S(0x9a6a40, 0.8, () => matTex('bois', 0.45, 0.9)), planche: S(0xc23a2c, 0.75, () => matTex('bois', 0.32, 1)), brique: S(0xc06a4c, 0.9, () => matTex('muret', 0.5, 1)),
  pave: S(0xfff2dd, 0.86, () => matTex('pave', 0.19, 1.1)), paille: S(0xe8bd5a, 1, () => matTex('ecorce', 0.8, 1)),
  boisp: S(0xffffff, 0.5), blanc: S(0xf7f3ea, 0.55), fer: S(0x23282e, 0.45, { metalness: 0.5 }), zinc: S(0xa9b4bf, 0.38, { metalness: 0.75 }), laiton: S(0xf0b840, 0.28, { metalness: 0.9 }),
  terre: S(0xc4683f, 0.8), plante: S(0xffffff, 0.8), toile: S(0xffffff, 0.8, { side: THREE.DoubleSide }), enseigne: S(0xfff0cf, 0.6),
  verre: () => new THREE.MeshStandardMaterial({ color: 0x31485c, roughness: 0.07, metalness: 0.55, envMapIntensity: 1.5, emissive: 0xffb45e, emissiveIntensity: 0.05 }),
  lampe: () => new THREE.MeshStandardMaterial({ color: 0xfff0c8, roughness: 0.4, emissive: 0xffc46a, emissiveIntensity: 1.1 }),
  // lieux.py : bâtiments publics, véhicules, robots
  peint: S(0xffffff, 0.42), metal: S(0xc3ccd4, 0.32, { metalness: 0.75 }), gomme: S(0x23272d, 0.65), carton: S(0xc79a62, 0.9), corde: S(0xc9a877, 0.95),
  planche2: S(0x8a6a4c, 0.85, () => matTex('bois', 0.4, 1.1)), rondin: S(0xa87c52, 0.9, () => matTex('ecorce', 0.35, 0.8)),
  petale: S(0xffffff, 0.7), fruit: S(0xd6322a, 0.35), algue: S(0x7f9a34, 0.6, { side: THREE.DoubleSide }), algue2: S(0xffffff, 0.7, { side: THREE.DoubleSide }),
  neon: () => new THREE.MeshBasicMaterial({ color: 0xffffff, vertexColors: true }), gyro: () => new THREE.MeshBasicMaterial({ color: 0x3f8cff }),
  vitre: () => new THREE.MeshStandardMaterial({ color: 0xcdeeff, roughness: 0.04, metalness: 0.1, transparent: true, opacity: 0.24, depthWrite: false, side: THREE.DoubleSide, envMapIntensity: 1.6 }),
  eauf: () => new THREE.MeshStandardMaterial({ color: 0x2f9fc4, roughness: 0.06, metalness: 0.1, envMapIntensity: 1.4 }),
});
const C = (h) => new THREE.Color(h);
const WALL = [0xf6e3c0, 0xf3cfa4, 0xf2b8a0, 0xe9d8b8, 0xc9dbe2, 0xf0dc96, 0xdfe5cd, 0xf7eee0, 0xe6b9b0].map(C);
const ROOF = [0xc8553a, 0xb4482f, 0xd06a42, 0xa8502f].map(C);
const TRIM = [0x3f7fae, 0x2f7d5b, 0x5b8f86, 0x8a3b3b, 0x3d5a80, 0x7a5a94, 0x4f7f4a].map(C);

export class Town {
  constructor(parent, colliders) { this.parent = parent; this.col = colliders; this.list = []; }
  // réserve un emplacement ; l’objet rendu accepte lookAt(x, y, z) comme avant
  add(kind, x, z, y = 0, r = Math.random) {
    const b = { kind, x, y, z, s: 1, ry: 0, cols: { enduit: WALL[Math.floor(r() * WALL.length)], tuile: ROOF[Math.floor(r() * ROOF.length)], boisp: TRIM[Math.floor(r() * TRIM.length)] } };
    b.lookAt = (lx, _, lz) => { b.ry = Math.atan2(lx - x, lz - z); };
    this.list.push(b); for (const [a, c] of [[-2.7, -2.2], [2.7, -2.2], [-2.7, 2.2], [2.7, 2.2]]) this.col.push({ x: x + a, z: z + c, r: 3.1 }); return b;
  }
  build() { const T = {}; for (const b of this.list) (T[b.kind] ||= []).push(b); for (const k in T) scatter(this.parent, k, T[k], { near: 48, far: 600 }); }
}
