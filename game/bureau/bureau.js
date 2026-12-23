// L’intérieur du Campus de l’énergie : on y entre par la porte du site réel (../campus/), après avoir dit qui l’on est.
// Huit problèmes de maths de la compagnie d’énergie, du matin à la nuit, à la difficulté de chaque enfant.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { petitMonde, etiquette } from '../js/petit.js';
import { scatter } from '../js/gfx/flora.js';
import { makeNPC } from '../js/npc.js';
import { fichier } from '../campus/coffre.js';
import { missions } from './missions.js';

const QUI = JSON.parse(sessionStorage.getItem('campus.entre')), K = 0.19; // { i, nom, niv }
const [G, vueMer] = await Promise.all([petitMonde({ id: 'bureau-' + QUI.i, nom: 'Le Campus de l’énergie', k: K, dist: 21, vise: 4.2, vitesse: 5, ombre: 26, bras: { dedans: 0.72 } }), fichier('vue.enc').catch(() => null)]);
const { scene, camera, R, ducks } = G, DEFIS = missions(QUI.niv);

// ---------------- Outils géométrie ----------------
const segs = []; // murs : {ax,az,bx,bz, on}
function pip(x, z, pts) { // point dans polygone
  let c = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [xi, zi] = pts[i], [xj, zj] = pts[j];
    if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) c = !c;
  }
  return c;
}
function distSeg(px, pz, ax, az, bx, bz) {
  const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz || 1;
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / l2));
  const cx = ax + dx * t, cz = az + dz * t;
  return [Math.hypot(px - cx, pz - cz), cx, cz];
}
function shapeOf(pts) { return new THREE.Shape(pts.map(([x, z]) => new THREE.Vector2(x, -z))); }
function flatGeo(pts, y) { const g = new THREE.ShapeGeometry(shapeOf(pts)); g.rotateX(-Math.PI / 2); g.translate(0, y, 0); return g; }
// murs d'un polygone, UV en mètres (u = longueur / module, v = étages)
function wallGeo(pts, y0, y1, mod = 3, floor = 3.4, skip = null) {
  const pos = [], uv = [], idx = [];
  let acc = 0;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i], b = pts[(i + 1) % pts.length];
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const pieces = skip && skip.edge === i ? [[0, skip.t0], [skip.t1, 1]] : [[0, 1]];
    for (const [t0, t1] of pieces) {
      const p0 = [a[0] + (b[0] - a[0]) * t0, a[1] + (b[1] - a[1]) * t0], p1 = [a[0] + (b[0] - a[0]) * t1, a[1] + (b[1] - a[1]) * t1];
      const n = pos.length / 3, u0 = (acc + L * t0) / mod, u1 = (acc + L * t1) / mod;
      pos.push(p0[0], y0, p0[1], p1[0], y0, p1[1], p1[0], y1, p1[1], p0[0], y1, p0[1]);
      uv.push(u0, y0 / floor, u1, y0 / floor, u1, y1 / floor, u0, y1 / floor);
      idx.push(n, n + 2, n + 1, n, n + 3, n + 2);
    }
    acc += L;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals();
  return g;
}

const GF = 5.0; // hauteur du rez-de-chaussée, haut et tout vitré
const HM = () => 0;

function addMerged(list, mat, cast = true) { if (!list.length) return null; const m = new THREE.Mesh(mergeGeometries(list), mat); m.castShadow = cast; m.receiveShadow = true; scene.add(m); return m; }
// --- la salle : un grand plateau vitré, une porte au sud ---
const OP = [[-27.5, 94.45], [-8.89, 88.28], [-14.7, 46.96], [-1.55, 41.24], [18.95, 80.43], [63.97, 65.56], [53.68, 20.2], [66.84, 15.83], [91.56, 59.15], [112, 53.4], [76.7, -6.99], [32.51, 6.21], [39.62, 47.37], [26.53, 51.09], [9.29, 16.32], [-34.41, 32.45]].reverse();
for (let i = 0; i < OP.length; i++) { const a = OP[i], c = OP[(i + 1) % OP.length]; segs.push({ ax: a[0], az: a[1], bx: c[0], bz: c[1], on: true, b: 1, h: 30 }); }
// porte : arête la plus au sud (z max), assez longue
let doorEdge = 0, bestZ = -1e9;
OP.forEach((a, i) => { const b = OP[(i + 1) % OP.length]; const L = Math.hypot(b[0] - a[0], b[1] - a[1]); const mz = (a[1] + b[1]) / 2; if (L > 8 && mz > bestZ) { bestZ = mz; doorEdge = i; } });
const dA = OP[doorEdge], dB = OP[(doorEdge + 1) % OP.length];
const dL = Math.hypot(dB[0] - dA[0], dB[1] - dA[1]);
const DOOR_W = 3.4, dt0 = 0.5 - DOOR_W / 2 / dL, dt1 = 0.5 + DOOR_W / 2 / dL;
const door = new THREE.Vector3((dA[0] + dB[0]) / 2, 0, (dA[1] + dB[1]) / 2);
const edgeDir = new THREE.Vector3(dB[0] - dA[0], 0, dB[1] - dA[1]).normalize();
let inward = new THREE.Vector3(-edgeDir.z, 0, edgeDir.x);
if (!pip(door.x + inward.x, door.z + inward.z, OP)) inward.negate();
// mur de la porte : on remplace le segment par deux morceaux + une porte vitrée (fermée avant le badge)
const doorSegI = segs.findIndex((s) => s.b === 1 && s.ax === dA[0] && s.az === dA[1]);
segs.splice(doorSegI, 1,
  { ax: dA[0], az: dA[1], bx: dA[0] + (dB[0] - dA[0]) * dt0, bz: dA[1] + (dB[1] - dA[1]) * dt0, on: true, h: 30 },
  { ax: dA[0] + (dB[0] - dA[0]) * dt1, az: dA[1] + (dB[1] - dA[1]) * dt1, bx: dB[0], bz: dB[1], on: true, h: 30 });
const doorSeg = { ax: dA[0] + (dB[0] - dA[0]) * dt0, az: dA[1] + (dB[1] - dA[1]) * dt0, bx: dA[0] + (dB[0] - dA[0]) * dt1, bz: dA[1] + (dB[1] - dA[1]) * dt1, on: true };
segs.push(doorSeg);
const officeUpper = new THREE.Group(); scene.add(officeUpper);
{
  // étages : modélisés dans Blender (bandeaux blancs, nez de dalle, gradins, toits verts) → dans quartier.glb
  const ceil = new THREE.Mesh(flatGeo(OP, GF), new THREE.MeshStandardMaterial({ color: 0xf4f4f2, side: THREE.BackSide }));
  officeUpper.add(ceil);
}
// vitrage du rez-de-chaussée
const glassMat = new THREE.MeshPhysicalMaterial({ color: 0xbfe0f5, transparent: true, opacity: 0.28, roughness: 0.05, metalness: 0, side: THREE.DoubleSide, depthWrite: false });
const glass = new THREE.Mesh(wallGeo(OP, 0, GF, 3, 3.4, { edge: doorEdge, t0: dt0, t1: dt1 }), glassMat);
scene.add(glass);
// montants des vitres
{
  const posts = [];
  for (let i = 0; i < OP.length; i++) {
    const a = OP[i], b = OP[(i + 1) % OP.length]; const L = Math.hypot(b[0] - a[0], b[1] - a[1]); const n = Math.max(1, Math.round(L / 3));
    for (let k = 0; k <= n; k++) { const t = k / n; if (i === doorEdge && t > dt0 - 0.01 && t < dt1 + 0.01) continue; const g = new THREE.BoxGeometry(0.14, GF, 0.14); g.translate(a[0] + (b[0] - a[0]) * t, GF / 2, a[1] + (b[1] - a[1]) * t); posts.push(g); }
  }
  addMerged(posts, new THREE.MeshStandardMaterial({ color: 0xdfe3e8, roughness: 0.4, metalness: 0.6 }));
}
// sol intérieur
{
  const g = flatGeo(OP, 0.06);
  const p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / 3.2, p.getZ(i) / 3.2);
  // parquet en point de Hongrie, plus clair au centre
  const c = document.createElement('canvas'); c.width = c.height = 512; const x = c.getContext('2d'); x.fillStyle = '#c9a77c'; x.fillRect(0, 0, 512, 512); const T = ['#d2b188', '#c6a275', '#bd9767', '#dabb94', '#cba97e'];
  for (let i = -1; i < 9; i++) for (let k = -9; k < 17; k++) for (const s of [0, 1]) { x.save(); x.translate(i * 128 + s * 64, k * 32); x.transform(1, s ? -0.5 : 0.5, 0, 1, 0, s ? 32 : 0); x.fillStyle = T[((i & 3) * 7 + ((k + 16) % 16) * 3 + s * 2) % 5]; x.fillRect(0.6, 0.6, 62.8, 30.8); x.restore(); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: t, roughness: 0.42 })); m.receiveShadow = true; scene.add(m);
}
// portes coulissantes
const doorPanels = [];
for (const s of [-1, 1]) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(DOOR_W / 2, 2.6, 0.08), new THREE.MeshPhysicalMaterial({ color: 0x9fd3f0, transparent: true, opacity: 0.45, roughness: 0.05 }));
  m.rotation.y = Math.atan2(-edgeDir.z, edgeDir.x);
  scene.add(m); doorPanels.push({ m, s });
}
let doorOpen = 0;
function placeDoors() { for (const { m, s } of doorPanels) { const off = s * (DOOR_W / 4 + doorOpen * DOOR_W / 2); m.position.set(door.x + edgeDir.x * off, 1.3, door.z + edgeDir.z * off); } }
placeDoors();
// ---------------- Mobilier (taille « caneton ») ----------------
const colliders = []; // cercles {x,z,r}
const deskMats = {
  top: new THREE.MeshStandardMaterial({ color: 0xf2efe8, roughness: 0.5 }),
  leg: new THREE.MeshStandardMaterial({ color: 0x8a9099, roughness: 0.4, metalness: 0.5 }),
  screen: new THREE.MeshStandardMaterial({ color: 0x1b2230, emissive: 0x3a78c8, emissiveIntensity: 0.6, roughness: 0.3 }),
  chair: new THREE.MeshStandardMaterial({ color: 0x2f8cff, roughness: 0.7 }),
};
const deskParts = [
  [new THREE.BoxGeometry(1.4, 0.06, 0.7), deskMats.top, [0, 0.52, 0]],
  [new THREE.BoxGeometry(0.05, 0.5, 0.62), deskMats.leg, [-0.66, 0.25, 0]],
  [new THREE.BoxGeometry(0.05, 0.5, 0.62), deskMats.leg, [0.66, 0.25, 0]],
  [new THREE.BoxGeometry(0.62, 0.36, 0.04), deskMats.screen, [0, 0.8, -0.18]],
  [new THREE.BoxGeometry(0.06, 0.2, 0.06), deskMats.leg, [0, 0.62, -0.2]],
  [new THREE.BoxGeometry(0.46, 0.06, 0.42), deskMats.chair, [0, 0.3, 0.6]],
  [new THREE.BoxGeometry(0.46, 0.4, 0.06), deskMats.chair, [0, 0.52, 0.82]],
  [new THREE.CylinderGeometry(0.03, 0.03, 0.28), deskMats.leg, [0, 0.14, 0.6]],
];
const deskSpots = [];
{
  const xs = OP.map((p) => p[0]), zs = OP.map((p) => p[1]);
  const minX = Math.min(...xs), maxX = Math.max(...xs), minZ = Math.min(...zs), maxZ = Math.max(...zs);
  const edgeD = (x, z) => { let m = 1e9; for (let i = 0; i < OP.length; i++) { const a = OP[i], b = OP[(i + 1) % OP.length]; m = Math.min(m, distSeg(x, z, a[0], a[1], b[0], b[1])[0]); } return m; };
  for (let x = minX + 2; x < maxX; x += 3.2) for (let z = minZ + 2; z < maxZ; z += 2.8) {
    if (!pip(x, z, OP) || edgeD(x, z) < 1.8) continue;
    if (Math.hypot(x - door.x, z - door.z) < 11) continue; // hall d'accueil libre
    deskSpots.push({ x, z });
  }
}
// zone de l'accueil et bureaux des canetons
const hall = door.clone().addScaledVector(inward, 5);
deskSpots.sort((a, b) => Math.hypot(a.x - hall.x, a.z - hall.z) - Math.hypot(b.x - hall.x, b.z - hall.z));
const myDesks = [deskSpots[0], deskSpots[1]];
// deux « salles » : pilotage du réseau (problème 2) et atelier éoliennes (problème 3) → on enlève les bureaux autour
const stP2 = deskSpots[Math.min(9, deskSpots.length - 1)];
const stLab = deskSpots.slice(2, 60).filter((d) => Math.hypot(d.x - stP2.x, d.z - stP2.z) > 8 && Math.hypot(d.x - myDesks[0].x, d.z - myDesks[0].z) > 6).sort((a, b) => Math.hypot(a.x - hall.x, a.z - hall.z) - Math.hypot(b.x - hall.x, b.z - hall.z))[0];
for (let i = deskSpots.length - 1; i >= 2; i--) { const d = deskSpots[i]; if (Math.hypot(d.x - stP2.x, d.z - stP2.z) < 3.3 || Math.hypot(d.x - stLab.x, d.z - stLab.z) < 3.9) deskSpots.splice(i, 1); }
// cinq autres postes de mission, bien espacés, les plus proches de l’entrée d’abord
const STA = []; for (const d of deskSpots.slice(2)) if (STA.length < 5 && [stP2, stLab, ...myDesks, ...STA].every((q) => Math.hypot(q.x - d.x, q.z - d.z) > 7.6)) STA.push({ ...d });
for (let i = deskSpots.length - 1; i >= 2; i--) if (STA.some((q) => Math.hypot(deskSpots[i].x - q.x, deskSpots[i].z - q.z) < 3.7)) deskSpots.splice(i, 1);
// des îlots plutôt que des rangées sans fin : des allées, des plantes et des tapis entre les bureaux
const trous = []; for (let i = deskSpots.length - 1; i >= 2; i--) { const d = deskSpots[i], a = Math.sin(d.x * 0.42 + 1) + Math.cos(d.z * 0.55), h = Math.abs(Math.sin(d.x * 12.9 + d.z * 78.2) * 43758.5) % 1; if (a > 0.35 || h < 0.22) { trous.push(d); deskSpots.splice(i, 1); } }
{
  const M = new THREE.Matrix4(), O = new THREE.Matrix4(), R = new THREE.Matrix4();
  for (const [geo, mat, off] of deskParts) {
    const im = new THREE.InstancedMesh(geo, mat, deskSpots.length);
    O.makeTranslation(off[0], off[1], off[2]);
    deskSpots.forEach((d, i) => { M.makeTranslation(d.x, 0, d.z); R.copy(M).multiply(O); im.setMatrixAt(i, R); });
    im.castShadow = true; im.receiveShadow = true; scene.add(im);
  }
  for (const d of deskSpots) colliders.push({ x: d.x - 0.4, z: d.z, r: 0.38 }, { x: d.x + 0.4, z: d.z, r: 0.38 });
}
myDesks.forEach((d, i) => {
  const s = etiquette(i ? 'Bureau de Citron' : 'Bureau de Bleuet', { w: 2.2, bord: i ? '#ffc61a' : '#2f8cff' });
  s.position.set(d.x, 1.6, d.z); scene.add(s);
  const rug = new THREE.Mesh(new THREE.CircleGeometry(1.1, 32), new THREE.MeshStandardMaterial({ color: i ? 0xffd23f : 0x7fb8ff, roughness: 1 }));
  rug.rotation.x = -Math.PI / 2; rug.position.set(d.x, 0.075, d.z + 0.4); scene.add(rug);
});
// --- salle de pilotage : grand écran + pupitre ---
function screenTex(draw) { const c = document.createElement('canvas'); c.width = 512; c.height = 256; draw(c.getContext('2d')); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
{
  const g = new THREE.Group(); g.position.set(stP2.x, 0, stP2.z - 0.6); scene.add(g);
  const t = screenTex((x) => { x.fillStyle = '#0d1b2e'; x.fillRect(0, 0, 512, 256); x.strokeStyle = '#3fe08a'; x.lineWidth = 6; x.beginPath(); for (let i = 0; i <= 512; i += 8) x.lineTo(i, 150 - Math.sin(i / 40) * 50 - i / 12); x.stroke(); x.fillStyle = '#ffd23f'; x.font = '900 54px Arial'; x.fillText('50 Hz', 20, 60); x.fillStyle = '#9fd3ff'; x.font = '700 30px Arial'; x.fillText('RÉSEAU ÉLECTRIQUE', 170, 235); });
  const scr = new THREE.Mesh(new THREE.BoxGeometry(2.8, 1.5, 0.1), [0, 0, 0, 0, new THREE.MeshStandardMaterial({ map: t, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0.9 }), new THREE.MeshStandardMaterial({ color: 0x22262c })].map((m) => m || new THREE.MeshStandardMaterial({ color: 0x22262c })));
  scr.position.y = 1.55; scr.castShadow = true; g.add(scr);
  box(0.12, 0.9, 0.12, 0x8a9099, 0, 0.45, -0.05, g);
  box(1.8, 0.55, 0.6, 0x2b3240, 0, 0.28, 0.9, g); box(1.6, 0.04, 0.4, 0x3fe08a, 0, 0.57, 0.9, g, { emissive: 0x109050, emissiveIntensity: 0.6 });
  colliders.push({ x: stP2.x - 0.6, z: stP2.z + 0.3, r: 0.5 }, { x: stP2.x + 0.6, z: stP2.z + 0.3, r: 0.5 }, { x: stP2.x, z: stP2.z - 0.6, r: 0.3 });
  const s = etiquette('⚡ Salle de pilotage', { w: 3, bord: '#3fe08a' }); s.position.set(stP2.x, 2.7, stP2.z - 0.6); scene.add(s);
}
// ---------------- Les autres postes de mission ----------------
const tournants = []; let vitesseVent = 1; const mt = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.5, ...o });
const poste = (s, nom, bord, h = 2.6) => { const g = new THREE.Group(); g.position.set(s.x, 0, s.z - 0.6); scene.add(g); const e = etiquette(nom, { w: 3, bord }); e.position.set(s.x, h, s.z - 0.6); scene.add(e); return g; }, bloque = (s, L, r = 0.5) => L.forEach((x) => colliders.push({ x: s.x + x, z: s.z - 0.6, r }));
{ // les compteurs : un mur de cadrans
  const g = poste(STA[0], '🔌 Compteurs', '#ff8f00'); box(3, 1.7, 0.25, 0x37474f, 0, 0.91, 0, g); const C = [];
  for (let i = 0; i < 10; i++) { const x = -1.16 + (i % 5) * 0.58, y = i < 5 ? 1.32 : 0.62; box(0.48, 0.56, 0.06, 0xf4f6f8, x, y, 0.14, g); const d = new THREE.Mesh(new THREE.CircleGeometry(0.15, 24), mt([0x7dffb0, 0xffe082, 0x9fd3ff][i % 3], { emissive: [0x2a9d5c, 0xb8860b, 0x2f6fa8][i % 3], emissiveIntensity: 0.5 })); d.position.set(x, y + 0.06, 0.18); g.add(d); const a = box(0.02, 0.14, 0.01, 0xd32f2f, 0, 0.06, 0.01, d); a.castShadow = false; C.push(d); }
  G.anim.push((dt) => C.forEach((d, i) => { d.rotation.z -= dt * (0.6 + (i % 4) * 0.5); })); bloque(STA[0], [-1.1, -0.4, 0.4, 1.1], 0.42);
}
{ // la maquette du toit solaire
  const g = poste(STA[1], '☀️ Toit solaire', '#ffd23f'); box(2.8, 0.5, 1.3, 0xeceff1, 0, 0.25, 0, g); box(1.7, 0.6, 0.9, 0xfff3e0, 0, 0.8, 0, g); const t = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 1.9, 3, 1), mt(0xb5654a)); t.rotation.set(0, 0, Math.PI / 2); t.scale.set(0.62, 1, 1); t.rotation.x = Math.PI / 2; t.position.y = 1.28; t.castShadow = true; g.add(t);
  for (let i = 0; i < 8; i++) { const p = box(0.36, 0.03, 0.26, 0x1e3f86, -0.63 + (i % 4) * 0.42, i < 4 ? 1.24 : 1.44, i < 4 ? 0.43 : 0.2, g, { metalness: 0.4, roughness: 0.2 }); p.rotation.x = 0.72; } for (const x of [-1.15, 1.15]) { const b = new THREE.Mesh(new THREE.IcosahedronGeometry(0.2, 1), mt(0x5a9e46)); b.position.set(x, 0.68, 0.2); g.add(b); } bloque(STA[1], [-1, -0.3, 0.3, 1], 0.72);
}
{ // les bobines de câble
  const g = poste(STA[2], '🪚 Atelier des câbles', '#ff7043'); [[-0.9, 0xff7043, 0.62], [0.35, 0x26a69a, 0.5], [1.3, 0xffca28, 0.38]].forEach(([x, c, r]) => { const b = new THREE.Group(); b.position.set(x, r + 0.05, 0); g.add(b); for (const z of [-0.3, 0.3]) { const d = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.07, 32), mt(0xc89b6a)); d.rotation.x = Math.PI / 2; d.position.z = z; d.castShadow = true; b.add(d); } for (let i = 0; i < 5; i++) { const k = new THREE.Mesh(new THREE.TorusGeometry(r * 0.72, 0.065, 8, 28), mt(c, { roughness: 0.35 })); k.position.z = -0.22 + i * 0.11; b.add(k); } }); bloque(STA[2], [-1.1, -0.4, 0.4, 1.2], 0.5);
}
{ // la maquette du parc éolien
  const g = poste(STA[3], '🌬️ Parc éolien', '#9fd3ff', 3.4), b = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.7, 0.3, 40), mt(0x7cb35a)); b.position.y = 0.15; b.receiveShadow = true; g.add(b); const w = mt(0xffffff, { roughness: 0.35 });
  [[-0.9, 0.1, 1.9], [0.05, -0.5, 2.4], [0.95, 0.15, 1.7]].forEach(([x, z, h]) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.07, h, 12), w); m.position.set(x, 0.3 + h / 2, z); m.castShadow = true; const r = new THREE.Group(); r.position.set(x, 0.3 + h, z + 0.1); for (let k = 0; k < 3; k++) { const p = new THREE.Group(); p.rotation.z = k * 2.094; const a = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.72, 0.02), w); a.position.y = 0.38; a.castShadow = true; p.add(a); r.add(p); } g.add(m, r); tournants.push(r); });
  for (let i = 0; i < 6; i++) box(0.22, 0.2, 0.2, [0xffcc80, 0xef9a9a, 0x90caf9][i % 3], -1.1 + i * 0.44, 0.4, 0.95 - Math.abs(i - 2.5) * 0.16, g); colliders.push({ x: STA[3].x, z: STA[3].z - 0.6, r: 1.65 });
}
{ // la table des tournées : un plan et un petit camion qui roule
  const g = poste(STA[4], '🚚 Tournées', '#8bc34a'); box(2.8, 0.62, 1.5, 0xb98a5c, 0, 0.31, 0, g); const t = screenTex((x) => { x.fillStyle = '#cfe5b4'; x.fillRect(0, 0, 512, 256); x.lineWidth = 20; x.strokeStyle = '#78909c'; x.lineJoin = 'round'; x.beginPath(); [[60, 130], [170, 50], [420, 60], [450, 200], [220, 210]].forEach((p) => x.lineTo(...p)); x.closePath(); x.stroke(); x.strokeStyle = '#fff'; x.lineWidth = 2; x.setLineDash([12, 10]); x.stroke(); x.font = '44px "Segoe UI Emoji","Noto Color Emoji"'; [['🏠', 40, 145], ['🔧', 150, 65], ['🔧', 400, 75], ['🔧', 430, 215], ['🔧', 200, 225]].forEach(([e, a, b]) => x.fillText(e, a, b)); });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(2.7, 1.35), mt(0xffffff, { map: t })); m.rotation.x = -Math.PI / 2 ; m.position.y = 0.63; m.receiveShadow = true; g.add(m); const c = new THREE.Group(); box(0.26, 0.17, 0.15, 0xffffff, -0.03, 0.12, 0, c); box(0.1, 0.13, 0.14, 0x1e88e5, 0.15, 0.1, 0, c); g.add(c); const P = [[60, 130], [170, 50], [420, 60], [450, 200], [220, 210]].map(([a, b]) => [(a / 512 - 0.5) * 2.7, (b / 256 - 0.5) * 1.35]);
  G.anim.push((dt, T) => { const u = (T * 0.35) % 5, i = Math.floor(u), f = u - i, a = P[i], b = P[(i + 1) % 5]; c.position.set(a[0] + (b[0] - a[0]) * f, 0.64, a[1] + (b[1] - a[1]) * f); c.rotation.y = Math.atan2(-(b[1] - a[1]), b[0] - a[0]); }); bloque(STA[4], [-1, -0.3, 0.3, 1], 0.8);
}
// ---------------- Dehors, derrière les vitres : une vue du vrai site ----------------
const dehors = new THREE.Color(1, 1, 1), matVue = new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.BackSide, fog: false, toneMapped: false });
{
  const sol = new THREE.Mesh(new THREE.CircleGeometry(112, 48), mt(0x8f8d86, { roughness: 1 })); sol.rotation.x = -Math.PI / 2; sol.position.set(38, -0.02, 44); sol.receiveShadow = true; scene.add(sol);
  if (vueMer) { const t = await new THREE.TextureLoader().loadAsync(URL.createObjectURL(new Blob([vueMer], { type: 'image/webp' }))); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; matVue.map = t; const r = 110, y0 = 2 - Math.tan(4 * Math.PI / 180) * r, y1 = 2 + Math.tan(34 * Math.PI / 180) * r, m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, y1 - y0, 64, 1, true), matVue); m.position.set(38, (y0 + y1) / 2, 44); m.userData.loin = true; scene.add(m); }
}

// éclairage intérieur : panneaux lumineux au plafond
const ceilLights = (() => {
  const spots = []; const xs = OP.map((p) => p[0]), zs = OP.map((p) => p[1]);
  for (let x = Math.min(...xs) + 2; x < Math.max(...xs); x += 4) for (let z = Math.min(...zs) + 2; z < Math.max(...zs); z += 4) if (pip(x, z, OP)) spots.push([x, z]);
  const g = new THREE.PlaneGeometry(1.2, 0.6); g.rotateX(Math.PI / 2);
  const im = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ color: 0xfffbf0 }), spots.length);
  const M4 = new THREE.Matrix4(); spots.forEach(([x, z], i) => { M4.makeTranslation(x, GF - 0.03, z); im.setMatrixAt(i, M4); });
  officeUpper.add(im); return im;
})();
const indoorLight = new THREE.HemisphereLight(0xfff8ec, 0xb8ad9c, 0); scene.add(indoorLight);
// accueil : comptoir + borne à badge + machine à café
function box(w, h, d, color, x, y, z, parent = scene, opts = {}) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshStandardMaterial({ color, roughness: 0.5, ...opts }));
  m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; parent.add(m); return m;
}
const side = edgeDir.clone();
const yawDoor = Math.atan2(-edgeDir.z, edgeDir.x);
const recep = new THREE.Group(); recep.position.copy(hall).addScaledVector(side, -4.5); recep.rotation.y = yawDoor; scene.add(recep);
box(3, 0.9, 0.8, 0xffffff, 0, 0.45, 0, recep); box(3.1, 0.08, 0.9, 0x1aa37a, 0, 0.93, 0, recep, { emissive: 0x0c5a42, emissiveIntensity: 0.3 });
colliders.push({ x: recep.position.x, z: recep.position.z, r: 1.4 });
const coffee = new THREE.Group(); coffee.position.copy(hall).addScaledVector(side, 4.5); coffee.rotation.y = yawDoor; scene.add(coffee);
box(1.6, 0.9, 0.7, 0xb98a5c, 0, 0.45, 0, coffee); box(0.6, 0.75, 0.5, 0xc0392b, -0.3, 1.27, 0, coffee, { metalness: 0.6, roughness: 0.3 });
box(0.2, 0.12, 0.04, 0x40ff90, -0.3, 1.45, 0.26, coffee, { emissive: 0x20ff70, emissiveIntensity: 1 });
const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.06, 0.14, 16), new THREE.MeshStandardMaterial({ color: 0xffffff })); cup.position.set(0.35, 0.97, 0); coffee.add(cup);
colliders.push({ x: coffee.position.x, z: coffee.position.z, r: 0.9 });
// plantes vertes dans le hall
for (const k of [-1, 1]) {
  const p = new THREE.Group(); p.position.copy(door).addScaledVector(inward, 1.5).addScaledVector(side, k * 3); scene.add(p);
  box(0.5, 0.5, 0.5, 0xeeeeee, 0, 0.25, 0, p);
  const leaf = new THREE.Mesh(new THREE.IcosahedronGeometry(0.55, 1), new THREE.MeshStandardMaterial({ color: 0x3f8f3a, roughness: 0.9, flatShading: true })); leaf.position.y = 1; leaf.castShadow = true; p.add(leaf);
  colliders.push({ x: p.position.x, z: p.position.z, r: 0.4 });
}

{ // plantes en pot, dans les espaces libres du bureau
  const pots = [], F = [];
  trous.forEach((d, i) => { if ([stP2, stLab, ...myDesks, ...STA].some((s) => Math.hypot(s.x - d.x, s.z - d.z) < 4.4) || i % 3) return; const x = d.x + Math.sin(i * 5) * 0.5, z = d.z + Math.cos(i * 3) * 0.4; pots.push([x, z]); F.push({ x, y: 0.42, z, s: 0.36 + (i % 4) * 0.05, ry: i, c: new THREE.Color().setHSL(0.27 + (i % 5) * 0.012, 0.55, 0.55) }); colliders.push({ x, z, r: 0.38 }); });
  const im = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.34, 0.25, 0.5, 20), new THREE.MeshStandardMaterial({ color: 0xf3efe6, roughness: 0.5 }), pots.length), M4 = new THREE.Matrix4(); pots.forEach(([x, z], i) => im.setMatrixAt(i, M4.makeTranslation(x, 0.31, z))); im.castShadow = im.receiveShadow = true; scene.add(im);
  scatter(scene, 'buisson1', F, { near: 14, far: 90 });
  const tap = trous.filter((_, i) => i % 7 === 2), C = [0xe9a23b, 0x5fa8a0, 0xd8694f, 0x7d8ec9], tg = new THREE.CircleGeometry(1.25, 40); tg.rotateX(-Math.PI / 2); const it = new THREE.InstancedMesh(tg, new THREE.MeshStandardMaterial({ roughness: 1 }), tap.length); tap.forEach((d, i) => { it.setMatrixAt(i, M4.makeTranslation(d.x, 0.072, d.z)); it.setColorAt(i, new THREE.Color(C[i % 4])); }); it.receiveShadow = true; scene.add(it);
}

// ---------------- Les cuves d’eau chaude ----------------
const eau = [];
{
  const g = new THREE.Group(); g.position.set(stLab.x, 0, stLab.z - 0.9); scene.add(g);
  box(3.4, 0.5, 0.8, 0xeceff1, 0, 0.25, 0, g); box(3.4, 0.05, 0.86, 0x37474f, 0, 0.52, 0, g);
  const verre = new THREE.MeshPhysicalMaterial({ color: 0xffffff, transparent: true, opacity: 0.22, roughness: 0.05, depthWrite: false });
  for (let i = 0; i < 5; i++) {
    const m = new THREE.MeshStandardMaterial({ color: 0xb3e5fc, emissive: 0x1d6a92, emissiveIntensity: 0.35, roughness: 0.3 }); eau.push(m);
    const c = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 1.0, 20), m); c.position.set(-1.3 + i * 0.65, 1.07, 0); g.add(c);
    const v = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 1.3, 20, 1, true), verre); v.position.set(-1.3 + i * 0.65, 1.2, 0); v.renderOrder = 3; g.add(v);
    const b = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.08, 20), deskMats.leg); b.position.set(-1.3 + i * 0.65, 1.88, 0); g.add(b);
  }
  const bulles = new THREE.InstancedMesh(new THREE.SphereGeometry(0.022, 6, 5), new THREE.MeshBasicMaterial({ color: 0xffffff }), 40), M4 = new THREE.Matrix4(); g.add(bulles); bulles.frustumCulled = false;
  G.anim.push((dt, t) => { if (Math.hypot(ducks[0].pos.x - stLab.x, ducks[0].pos.z - stLab.z) > 16) return; for (let i = 0; i < 40; i++) { M4.makeTranslation(-1.3 + (i % 5) * 0.65 + Math.sin(i * 7) * 0.12, 0.6 + ((t * (0.18 + (i % 7) * 0.03) + i * 0.37) % 1) * 0.95, 0.21); bulles.setMatrixAt(i, M4); } bulles.instanceMatrix.needsUpdate = true; });
  for (const x of [-1.2, -0.4, 0.4, 1.2]) colliders.push({ x: stLab.x + x, z: stLab.z - 0.9, r: 0.5 });
  const s = etiquette('💧 Cuves d’eau chaude', { w: 3, bord: '#29b6f6' }); s.position.set(stLab.x, 2.6, stLab.z - 0.9); scene.add(s);
}

// ---------------- Les collègues ----------------
const gens = [];
function personne(kind, x, z, face, s = 1) { const n = makeNPC(kind); n.scale.multiplyScalar(K * 1.12 * s); n.position.set(x, HM(x, z) || (pip(x, z, OP) ? 0.06 : 0), z); n.rotation.y = face; scene.add(n); colliders.push({ x, z, r: 0.34, keep: true }); const p = { n, kind, x, z, pos: new THREE.Vector3(x, 0, z), veut: false, content: 0 }; gens.push(p); return p; }
const vers = (a, b) => Math.atan2(b.x - a.x, b.z - a.z), dev = (p, d = 1.0) => { // la place devant quelqu’un ; si elle est encombrée, il se tourne du côté libre
  const a0 = p.n.rotation.y, place = (a) => new THREE.Vector3(p.x + Math.sin(a) * d, 0, p.z + Math.cos(a) * d), libre = (q) => !colliders.some((c) => Math.hypot(c.x - q.x, c.z - q.z) < c.r + 0.3) && !segs.some((s) => distSeg(q.x, q.z, s.ax, s.az, s.bx, s.bz)[0] < 0.6);
  for (const e of [0, 0.5, -0.5, 1, -1, 1.6, -1.6, 2.3, -2.3, 3.1]) if (libre(place(a0 + e))) { p.n.rotation.y = a0 + e; return place(a0 + e); } return place(a0);
};
const clavier = personne('cat', myDesks[0].x + 1.35, myDesks[0].z + 0.5, -Math.PI / 2 + 0.5), volt = personne('bear', stP2.x + 1.75, stP2.z + 0.9, -0.5), spiruline = personne('owl', stLab.x + 1.9, stLab.z + 0.2, -0.5);
const accueil = personne('penguin', recep.position.x + inward.x * 0.95, recep.position.z + inward.z * 0.95, Math.atan2(-inward.x, -inward.z));
const koko = personne('koala', STA[0].x + 2.1, STA[0].z + 0.2, -0.5), watt = personne('giraffe', STA[1].x + 2, STA[1].z + 0.4, -0.5), castor = personne('beaver', STA[2].x + 2.3, STA[2].z + 0.2, -0.5), renard = personne('fox', STA[3].x + 2.1, STA[3].z + 0.6, -0.6), panda = personne('panda', STA[4].x + 2.1, STA[4].z + 0.4, -0.5);
// des collègues qui travaillent
const libres = deskSpots.slice(2).filter((d) => gens.every((p) => Math.hypot(p.x - d.x, p.z - d.z) > 3)); ['rabbit', 'pig', 'raccoon', 'deer'].forEach((k, i) => { const d = libres[4 + i * 9]; if (d) personne(k, d.x + 1.05, d.z + 0.5, i); });
G.anim.push((dt, t) => { for (const p of gens) { const d = Math.hypot(p.x - camera.position.x, p.z - camera.position.z); p.n.visible = d < 60 && G.moment !== 'nuit'; if (d > 24) continue; p.content -= dt; const pr = ducks[0].pos, q = { x: p.x + (pr.x - p.x) / K, z: p.z + (pr.z - p.z) / K }; p.n.userData.tick(dt, t + p.x, p.veut, { duck: Math.hypot(pr.x - p.x, pr.z - p.z) < 2.6 ? q : null, cam: d / K, solved: p.content > 0 }); } });

// ---------------- Le monde pour le moteur ----------------
G.solides.push(...colliders);
G.sol = (x, z) => (pip(x, z, OP) ? 0.06 : HM(x, z));
G.mur = (p, r) => {
  for (const s of segs) {
    if (!s.on || p.x < Math.min(s.ax, s.bx) - 1 || p.x > Math.max(s.ax, s.bx) + 1 || p.z < Math.min(s.az, s.bz) - 1 || p.z > Math.max(s.az, s.bz) + 1) continue;
    const [d, cx, cz] = distSeg(p.x, p.z, s.ax, s.az, s.bx, s.bz); if (d < r && d > 1e-5) { p.x = cx + (p.x - cx) / d * r; p.z = cz + (p.z - cz) / d * r; }
  }
};
G.toujours = [];
G.vueLibre = (a, b) => { // la caméra ne traverse ni les murs ni le plafond
  if (G.dedans) b.y = Math.min(b.y, GF - 0.45); let r = 1; const dx = b.x - a.x, dz = b.z - a.z, x0 = Math.min(a.x, b.x), x1 = Math.max(a.x, b.x), z0 = Math.min(a.z, b.z), z1 = Math.max(a.z, b.z), L = Math.hypot(dx, dz) || 1;
  for (const s of segs) {
    if (Math.max(s.ax, s.bx) < x0 || Math.min(s.ax, s.bx) > x1 || Math.max(s.az, s.bz) < z0 || Math.min(s.az, s.bz) > z1) continue; const ex = s.bx - s.ax, ez = s.bz - s.az, q = dx * ez - dz * ex; if (Math.abs(q) < 1e-7) continue;
    const t = ((s.ax - a.x) * ez - (s.az - a.z) * ex) / q, u = ((s.ax - a.x) * dz - (s.az - a.z) * dx) / q; if (t < 0 || t > r || u < 0 || u > 1) continue; if (!s.on && !G.dedans) continue; if (a.y + (b.y - a.y) * t < (s.h || 9)) r = Math.min(r, Math.max(0.12, t - 0.3 / L));
  }
  return r;
};

// ---------------- L’heure qui passe : du petit matin à la nuit ----------------
const HEURES = { matin: [24, 1, 0xffdcae, 3.3, 1], midi: [52, 1, 0xfff0d8, 3.7, 1], aprem: [36, 1, 0xffe4b8, 3.5, 0.96], soir: [9, 0.62, 0xff9d5c, 2.4, 0.62], nuit: [30, 0.07, 0x8fa8ff, 0.35, 0.16] }; let ferme = 0; const az0 = THREE.MathUtils.radToDeg(Math.atan2(-inward.x, -inward.z));
function moment(m) {
  const [el, gain, col, int, env] = HEURES[m]; R.setSun(el, az0 + (m === 'soir' ? -62 : 38)); R.skyU.uGain.value = gain; G.sun.color.set(col); G.sun.intensity = int; R.updateEnv(); R.envI = env; scene.environmentIntensity = env;
  G.U.uFogCol.value.set({ soir: 0xd99a7a, nuit: 0x131c38 }[m] || 0xb4d2e8); G.U.uFogSun.value.set({ soir: 0xffb070, nuit: 0x1c2850 }[m] || 0xffe6b8); G.U.uFogP.value.set(0.0024, 0.006, 26, 0.94); R.rays = m === 'nuit' ? 0 : m === 'soir' ? 0.7 : 0.35; G.hemi.intensity = m === 'nuit' ? 0.4 : 0.2; G.hemi.color.set(m === 'nuit' ? 0x6f8cff : 0xdff3ff); matVue.color.set({ soir: 0xb0745c, nuit: 0x1a2342, aprem: 0xfff0dc }[m] || 0xffffff); G.moment = m;
}
let insideK = 0; const teinte = new THREE.Color(); const plafond = ceilLights.material, zonesEteintes = new Set();
G.anim.push((dt) => {
  const p = ducks[0].pos; G.dedans = pip(p.x, p.z, OP); insideK += ((G.dedans ? 1 : 0) - insideK) * Math.min(1, dt * 3); const lum = 1 - ferme, nuit = G.moment === 'nuit', soir = G.moment === 'soir';
  indoorLight.intensity = ((nuit ? 0.75 : 1.0) * lum + (nuit ? 0.05 : 0.12)) * insideK; plafond.color.setRGB(1, 0.98, 0.94).multiplyScalar(0.06 + 1.7 * lum); glassMat.opacity = 0.26 + (nuit ? 0.6 : soir ? 0.24 : 0.1) * insideK; glassMat.color.setHex(0xbfe0f5).lerp(teinte.setHex(nuit ? 0x060d22 : soir ? 0xb98a78 : 0xbfe0f5), insideK); scene.environmentIntensity = R.envI * (1 - 0.35 * insideK);
  { const o = Math.hypot(p.x - door.x, p.z - door.z) < 3 ? 1 : 0; if (o !== doorOpen) { doorOpen += Math.max(-dt * 1.6, Math.min(dt * 1.6, o - doorOpen)); placeDoors(); } }
  tournants.forEach((h, i) => { h.rotation.z -= dt * (1.5 + i * 0.4) * vitesseVent; });
});

// ---------------- La journée ----------------
const LAMPES = [dev(clavier, 0.9), dev(spiruline, 1.0), dev(volt, 1.0)], NL = ['près de ton bureau', 'à côté des cuves', 'dans la salle de pilotage'], sortie = door.clone().addScaledVector(inward, 1.5);
const sors = () => { G.sauve(); try { sessionStorage.setItem('campus.sort', '1'); sessionStorage.removeItem('campus.entre'); } catch (e) { /* rien */ } $noir(); setTimeout(() => { location.href = '../campus/'; }, 450); }, $noir = () => { G.etat = 'attend'; document.getElementById('noir').classList.add('show'); };
function eteindre(f) {
  const reste = LAMPES.map((_, i) => i).filter((i) => !zonesEteintes.has(i)); G.but(`🌙 Tout le monde est parti. Éteins les lumières (<b>${zonesEteintes.size} / 3</b>).`);
  if (!reste.length) { G.cibles = []; setTimeout(f, 1400); return; }
  G.cibles = reste.map((i) => ({ pos: LAMPES[i], label: `💡 Éteindre ${NL[i]}`, act: () => { zonesEteintes.add(i); G.garde({ eteint: [...zonesEteintes] }); ferme = zonesEteintes.size / 3; G.sfx.click(); G.toast(zonesEteintes.size < 3 ? 'Clic ! Une lampe éteinte, c’est de l’énergie gagnée.' : 'Tout est éteint. Quelle journée !'); eteindre(f); } }));
}
const MISSIONS = [
  ['8 h 30', koko, 'compteurs', '🔌 Aide <b>M. Koko</b> à brancher les compteurs.', 'Brancher les compteurs', 'matin'],
  ['9 h 30', watt, 'toit', '☀️ <b>Mme Watt</b> prépare un toit solaire.', 'Poser les panneaux', 'matin'],
  ['10 h 30', clavier, 'batteries', '🔋 <b>Mlle Clavier</b> doit charger un camion.', 'Charger le camion', 'midi'],
  ['11 h 30', castor, 'cable', '🪚 <b>M. Castor</b> a des câbles à couper.', 'Couper les câbles', 'midi'],
  ['14 h 00', spiruline, 'vanne', '💧 <b>Dr Spiruline</b> remplit les cuves d’eau chaude.', 'Remplir les cuves', 'aprem'],
  ['15 h 30', renard, 'quartier', '🌬️ Le vent se lève ! Va voir <b>Mme Renard</b>.', 'Partager le vent', 'aprem', 2.6],
  ['17 h 00', panda, 'tournee', '🚚 <b>M. Panda</b> prépare sa tournée.', 'Préparer la tournée', 'aprem'],
  ['19 h 00', volt, 'pilotage', '⚡ Vite, <b>M. Volt</b> t’attend à la salle de pilotage !', 'Piloter la soirée', 'soir'],
].map(([h, qui, d, but, label, m, vent]) => ({ h, qui, but, label: label, pos: dev(qui, 1.0), m, vent, defi: DEFIS[d], d }));
const verdir = () => eau.forEach((m) => { m.color.set(0x29b6f6); m.emissive.set(0x0b5f8a); m.emissiveIntensity = 0.7; });
MISSIONS[4].fin = verdir;
G.etapes = [...MISSIONS, { h: '21 h 00', but: '🌙 Éteins les lumières.', m: 'nuit', reprend: (o) => { (o.eteint || []).forEach((i) => zonesEteintes.add(i)); ferme = zonesEteintes.size / 3; }, debut: (f) => eteindre(f) }];
G.onEtape = (n, e) => { // chaque étape peut être rejouée seule : on remet la salle dans le bon état
  for (const p of gens) p.veut = false; if (e.qui) e.qui.veut = true; if (n > 4) verdir(); vitesseVent = e.vent || 1; const m = e.m || 'matin'; if (G.moment !== m) { if (G.moment && G.etat === 'jeu') G.noir(() => moment(m)); else moment(m); }
  G.toujours = [{ pos: sortie, label: '🚪 Sortir dans le jardin', act: sors, cache: true }, ...(m === 'nuit' ? [] : MISSIONS.slice(0, n).map((q) => ({ pos: q.pos, label: `🔁 Encore : ${q.label.toLowerCase()}`, cache: true, act: () => G.defi(q.defi, () => G.toast('Encore bravo ! Les nombres changent à chaque fois.')) })))];
};
G.texteFin = () => ({ titre: '🌙 La journée est finie !', voix: 'Bravo ! Toute la ville a eu de l’énergie grâce à toi.', html: `Bravo ${QUI.nom} ! Toute la ville a eu de l’énergie grâce à tes calculs :<ul><li>🔌 des compteurs comparés</li><li>☀️ un toit solaire juste à la bonne taille</li><li>🔋 trois camions chargés au compte exact</li><li>🪚 des câbles coupés sans gaspiller</li><li>💧 des cuves pleines sans déborder</li><li>🌬️ le vent partagé entre les maisons</li><li>🚚 le plus court chemin du camion</li><li>⚡ une soirée sans coupure</li></ul>` });
{ const p = door.clone().addScaledVector(inward, 2.6); G.vaA(p.x, p.z, Math.atan2(inward.x, inward.z)); }
R.envGround.material.color.set(0x8f9190); moment('matin'); G.solides.push(...colliders.slice(G.solides.length));
G.debut({ titre: `👋 Bonjour ${QUI.nom} !`, html: 'La compagnie d’énergie a besoin de toi : huit problèmes à résoudre, du matin jusqu’à la nuit.<br><b>Suis la flèche jaune</b> pour trouver le premier collègue. Prends ton temps, on peut toujours recommencer.', bouton: 'Au travail !' });
Object.assign(G, { segs, door, OP, pip, moment, camOK: 1, MISSIONS, DEFIS });
