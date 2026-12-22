// « Une journée au bureau » : du badge du matin à la dernière lampe, huit missions sur un campus où l’on travaille
// l’énergie, le vivant et l’intelligence artificielle. Le quartier vient de vraies cartes : bâtiments IGN BD TOPO
// (Licence Ouverte), rues et arbres OpenStreetMap (© contributeurs, ODbL), modélisés dans Blender.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { petitMonde, etiquette } from '../js/petit.js';
import { scatter } from '../js/gfx/flora.js';
import { makeNPC } from '../js/npc.js';
import { DEFIS } from './defis.js';

const tetesLampes = new THREE.MeshStandardMaterial({ color: 0xfff3d0, emissive: 0xffc86a, emissiveIntensity: 0 });
const K = 0.19, gltf = new GLTFLoader(), charge = (u) => new Promise((res, rej) => gltf.load(u, res, undefined, rej));
const [G, cityG, CITY] = await Promise.all([petitMonde({ id: 'bureau', nom: 'Une journée au bureau', k: K, dist: 21, vise: 4.2, vitesse: 5, ombre: 26, bras: { dedans: 0.72 } }), charge('data/quartier.glb'), fetch('data/quartier.json').then((r) => r.json())]);
const { scene, camera, R, ducks } = G;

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
function signedArea(pts) { let s = 0; for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; s += a[0] * b[1] - b[0] * a[1]; } return s / 2; }

// ---------------- Quartier (construit dans Blender à partir d'IGN BD TOPO + OpenStreetMap) ----------------
const ENTER_ID = 1280115180; // bâtiment où travaillent les canetons
const GF = 5.0; // hauteur du rez-de-chaussée (comme le vrai campus : rez-de-chaussée haut et tout vitré)
const cityRoot = cityG.scene; scene.add(cityRoot);
cityRoot.traverse((o) => {
  if (!o.isMesh) return;
  const m = o.material;
  if (m.map) { m.map.anisotropy = 8; } m.userData.loin = true;
  const ground = /herbe|asphalte|trottoir|gravier|marquage|bordure|c_vegetal/.test(m.name);
  o.receiveShadow = true; o.castShadow = !ground;
  if (/^r_|corniche/.test(m.name)) m.side = THREE.DoubleSide;
});
const campusPts = CITY.campus;
// hauteur du sol (trottoirs à 14 cm) : carte rastérisée 1 px = 0,5 m
const HM = (() => {
  const [x0, z0, x1, z1] = CITY.area, R = 2, W = Math.ceil((x1 - x0) * R), H = Math.ceil((z1 - z0) * R);
  const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
  g.fillStyle = '#000'; g.fillRect(0, 0, W, H); g.fillStyle = '#fff';
  for (const p of CITY.side) { g.beginPath(); for (const r of [p.o, ...p.h]) r.forEach(([x, z], i) => (i ? g.lineTo((x - x0) * R, (z - z0) * R) : g.moveTo((x - x0) * R, (z - z0) * R))); g.fill('evenodd'); }
  const d = g.getImageData(0, 0, W, H).data;
  return (x, z) => { const i = Math.floor((x - x0) * R), j = Math.floor((z - z0) * R); if (i < 0 || j < 0 || i >= W || j >= H) return 0; return d[(j * W + i) * 4] > 127 ? 0.14 : 0; };
})();
let office = null;
for (const b of CITY.buildings) {
  let pts = b.pts;
  if (signedArea(pts) < 0) pts = pts.slice().reverse();
  b.pts = pts;
  if (b.osm === ENTER_ID) { office = b; continue; }
  for (let i = 0; i < pts.length; i++) { const a = pts[i], c = pts[(i + 1) % pts.length]; segs.push({ ax: a[0], az: a[1], bx: c[0], bz: c[1], on: true, h: b.h || 9 }); }
}
office.pts = office.pts.slice(); office.id = ENTER_ID;
for (let i = 0; i < office.pts.length; i++) { const a = office.pts[i], c = office.pts[(i + 1) % office.pts.length]; segs.push({ ax: a[0], az: a[1], bx: c[0], bz: c[1], on: true, b: ENTER_ID, h: 30 }); }
function addMerged(list, mat, cast = true) { if (!list.length) return null; const m = new THREE.Mesh(mergeGeometries(list), mat); m.castShadow = cast; m.receiveShadow = true; scene.add(m); return m; }

// --- le bâtiment des canetons : rez-de-chaussée vitré + porte ---
const OP = office.pts;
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
const doorSegI = segs.findIndex((s) => s.b === ENTER_ID && s.ax === dA[0] && s.az === dA[1]);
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
// auvent + enseigne
{
  const can = new THREE.Mesh(new THREE.BoxGeometry(DOOR_W + 3, 0.25, 3), new THREE.MeshStandardMaterial({ color: 0xffffff }));
  can.position.copy(door).addScaledVector(inward, -1.4); can.position.y = 3.2; can.rotation.y = Math.atan2(-edgeDir.z, edgeDir.x); can.castShadow = true; officeUpper.add(can);
  const c = document.createElement('canvas'); c.width = 1024; c.height = 256; const g = c.getContext('2d');
  g.fillStyle = '#fff'; g.fillRect(0, 0, 1024, 256); g.fillStyle = '#1aa37a'; g.font = '900 120px Nunito, Segoe UI, Arial'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText('LE CAMPUS', 512, 110); g.fillStyle = '#1f2a44'; g.font = '700 46px Nunito, Segoe UI, Arial'; g.fillText('énergie · vivant · intelligence', 512, 205);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(8, 2), new THREE.MeshBasicMaterial({ map: t }));
  sign.position.copy(door).addScaledVector(inward, -0.12); sign.position.y = GF + 1.4;
  sign.lookAt(sign.position.clone().addScaledVector(inward, -1)); officeUpper.add(sign);
}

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
// --- dehors : trouver des places libres sur le campus ---
function freeSpot(cx, cz, clear) {
  let best = null, bd = 1e9;
  for (let r = 0; r < 140; r += 3) for (let k = 0; k < Math.max(1, r * 1.5); k++) {
    const a = k / Math.max(1, r * 1.5) * Math.PI * 2, x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r;
    if (!pip(x, z, campusPts) || HM(x, z) > 0) continue;
    let ok = true;
    for (const sg of segs) { if (Math.abs(sg.ax - x) > clear + 40 && Math.abs(sg.bx - x) > clear + 40) continue; if (distSeg(x, z, sg.ax, sg.az, sg.bx, sg.bz)[0] < clear) { ok = false; break; } }
    if (!ok) continue;
    if (CITY.car.some((p) => pip(x, z, p.o))) continue;
    const d = Math.hypot(x - cx, z - cz); if (d < bd) { bd = d; best = { x, z }; }
    if (best) return best;
  }
  return best || { x: cx, z: cz };
}
const near = door.clone().addScaledVector(inward, -24).addScaledVector(edgeDir, 18);
const stP1 = freeSpot(near.x, near.z, 8);
const far = door.clone().addScaledVector(inward, -26).addScaledVector(edgeDir, -22);
const stP3 = freeSpot(far.x, far.z, 11);
// zones dégagées autour des postes extérieurs (ombrière + borne, parc éolien) : pas d'arbre, de voiture ni d'obstacle
const clearZones = () => [{ x: stP1.x, z: stP1.z, r: 11 }, { x: stP1.kx ?? stP1.x, z: stP1.kz ?? stP1.z, r: 5 }, { x: stP3.x, z: stP3.z, r: 12 }, { x: stP3.kx ?? stP3.x, z: stP3.kz ?? stP3.z, r: 5 }];
const inClear = (x, z) => clearZones().some((c) => Math.hypot(x - c.x, z - c.z) < c.r);
const clearColliders = () => { for (let i = colliders.length - 1; i >= 0; i--) { const c = colliders[i]; if (!c.keep && inClear(c.x, c.z)) colliders.splice(i, 1); } };
clearColliders();
// ombrière photovoltaïque
{
  const g = new THREE.Group(); g.position.set(stP1.x, 0, stP1.z); g.rotation.y = Math.atan2(edgeDir.x, edgeDir.z); scene.add(g);
  const c = document.createElement('canvas'); c.width = 256; c.height = 128; const x = c.getContext('2d');
  x.fillStyle = '#16264a'; x.fillRect(0, 0, 256, 128); x.strokeStyle = '#8fa6c8'; x.lineWidth = 2;
  for (let i = 0; i <= 256; i += 32) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, 128); x.stroke(); } for (let j = 0; j <= 128; j += 32) { x.beginPath(); x.moveTo(0, j); x.lineTo(256, j); x.stroke(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(4, 2);
  const panelM = new THREE.MeshStandardMaterial({ map: t, roughness: 0.25, metalness: 0.5 });
  const steel = new THREE.MeshStandardMaterial({ color: 0xc9ced4, roughness: 0.4, metalness: 0.7 });
  for (const zo of [-3.2, 3.2]) {
    const roof = new THREE.Mesh(new THREE.BoxGeometry(12, 0.12, 5), panelM); roof.position.set(0, 3, zo); roof.rotation.x = zo > 0 ? -0.18 : 0.18; roof.castShadow = true; roof.receiveShadow = true; g.add(roof);
    for (const xo of [-5, 0, 5]) { const post = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 3), steel); post.position.set(xo, 1.5, zo); post.castShadow = true; g.add(post); }
  }
  // borne de suivi (écran)
  const kiosk = new THREE.Group(); g.add(kiosk);
  { // borne du côté le plus dégagé (loin des murs), sinon le canard ne peut pas l'atteindre
    g.updateMatrixWorld(true);
    let best = null, bd = -1;
    for (const [lx, lz] of [[0, 7.2], [0, -7.2], [7.8, 0], [-7.8, 0], [4, 7.2], [-4, 7.2], [4, -7.2], [-4, -7.2]]) {
      const w = new THREE.Vector3(lx, 0, lz).applyMatrix4(g.matrixWorld);
      let d = 1e9; for (const sg of segs) { if (!sg.on) continue; d = Math.min(d, distSeg(w.x, w.z, sg.ax, sg.az, sg.bx, sg.bz)[0]); }
      if (CITY.buildings.some((bb) => pip(w.x, w.z, bb.pts || bb.o || []))) d = -1;
      if (d > bd) { bd = d; best = [lx, lz]; }
    }
    kiosk.position.set(best[0], 0, best[1]); kiosk.rotation.y = Math.atan2(best[0], best[1]);
  }
  box(0.5, 1.3, 0.35, 0xf4f6f8, 0, 0.65, 0, kiosk); box(0.42, 0.3, 0.04, 0x3fe08a, 0, 1.15, 0.19, kiosk, { emissive: 0x20a060, emissiveIntensity: 0.8 });
  const wp = new THREE.Vector3(); kiosk.getWorldPosition(wp); stP1.kx = wp.x; stP1.kz = wp.z;
  colliders.push({ x: wp.x, z: wp.z, r: 0.35, keep: true });
  g.updateMatrixWorld(true);
  for (const xo of [-5, 0, 5]) for (const zo of [-3.2, 3.2]) { const v = new THREE.Vector3(xo, 0, zo).applyMatrix4(g.matrixWorld); colliders.push({ x: v.x, z: v.z, r: 0.2, keep: true }); }
  const s = etiquette('☀️ Ombrière solaire', { w: 3, bord: '#ffd23f' }); s.position.set(stP1.x, 4.4, stP1.z); scene.add(s);
}
// parc éolien de démonstration : 4 petites éoliennes A B C D
const turbines = []; let vitesseVent = 1;
{
  const white = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.35 });
  const fwd = edgeDir.clone();
  for (let i = 0; i < 4; i++) {
    const x = stP3.x + fwd.x * (i - 1.5) * 4.5, z = stP3.z + fwd.z * (i - 1.5) * 4.5;
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.22, 8, 10), white); mast.position.set(x, 4, z); mast.castShadow = true; scene.add(mast);
    const nac = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.35, 0.9), white); nac.position.set(x, 8.1, z); nac.rotation.y = Math.atan2(-inward.x, -inward.z); scene.add(nac);
    const hub = new THREE.Group(); hub.position.set(x - inward.x * 0.5, 8.1, z - inward.z * 0.5); hub.rotation.y = Math.atan2(-inward.x, -inward.z); scene.add(hub);
    for (let k = 0; k < 3; k++) { const bl = new THREE.Mesh(new THREE.BoxGeometry(0.22, 2.6, 0.05), white); bl.position.y = 1.3; bl.castShadow = true; const piv = new THREE.Group(); piv.rotation.z = k * 2.094; piv.add(bl); hub.add(piv); }
    turbines.push(hub); colliders.push({ x, z, r: 0.3, keep: true });
    const l = etiquette('Éolienne ' + 'ABCD'[i], { w: 1.6, bord: '#9fd3ff' }); l.position.set(x, 1.8, z); scene.add(l);
  }
  const s = etiquette('🌬️ Parc éolien (démo)', { w: 3, bord: '#9fd3ff' }); s.position.set(stP3.x, 10.5, stP3.z); scene.add(s);
  stP3.kx = stP3.x - inward.x * 2.2; stP3.kz = stP3.z - inward.z * 2.2;
  const panneau = new THREE.Group(); panneau.position.set(stP3.kx, 0, stP3.kz); scene.add(panneau);
  box(0.8, 1.1, 0.12, 0xf4f6f8, 0, 0.55, 0, panneau); box(0.7, 0.45, 0.05, 0x9fd3ff, 0, 0.9, 0.07, panneau, { emissive: 0x3070a0, emissiveIntensity: 0.6 });
  colliders.push({ x: stP3.kx, z: stP3.kz, r: 0.45, keep: true });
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
const badge = new THREE.Group(); badge.position.copy(door).addScaledVector(inward, -2.2).addScaledVector(side, 2.6); scene.add(badge);
box(0.35, 1.1, 0.3, 0x2b3240, 0, 0.55, 0, badge); const badgeLight = box(0.25, 0.18, 0.05, 0xff4040, 0, 0.95, 0.16, badge, { emissive: 0xff2020, emissiveIntensity: 1 });
colliders.push({ x: badge.position.x, z: badge.position.z, r: 0.3 });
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

{
  const M4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), sc = new THREE.Vector3();
  // lampadaire : mât + crosse + lanterne
  const lampGeo = (() => { const m = new THREE.CylinderGeometry(0.06, 0.09, 4.6, 8); m.translate(0, 2.3, 0); const arm = new THREE.CylinderGeometry(0.04, 0.04, 1.1, 6); arm.rotateZ(Math.PI / 2); arm.translate(0.5, 4.5, 0); const base = new THREE.CylinderGeometry(0.14, 0.17, 0.5, 8); base.translate(0, 0.25, 0); return mergeGeometries([m, arm, base]); })();
  const headGeo = (() => { const h = new THREE.CylinderGeometry(0.18, 0.3, 0.32, 8); h.translate(1.0, 4.35, 0); return h; })();
  const lamps = CITY.lamps;
  const lp = new THREE.InstancedMesh(lampGeo, new THREE.MeshStandardMaterial({ color: 0x2f3a3a, roughness: 0.5, metalness: 0.6 }), lamps.length);
  const lh = new THREE.InstancedMesh(headGeo, tetesLampes, lamps.length);
  lamps.forEach(([x, z, a], i) => { M4.compose(v.set(x, HM(x, z), z), q.setFromEuler(e.set(0, a - Math.PI / 2, 0)), sc.set(1, 1, 1)); lp.setMatrixAt(i, M4); lh.setMatrixAt(i, M4); colliders.push({ x, z, r: 0.15 }); });
  lp.castShadow = true; scene.add(lp, lh);
  // banc
  const benchGeo = (() => { const p = []; for (const y of [0.45, 0.52]) { const s1 = new THREE.BoxGeometry(1.6, 0.05, 0.14); s1.translate(0, y, y === 0.45 ? 0.1 : -0.06); p.push(s1); } const back = new THREE.BoxGeometry(1.6, 0.3, 0.05); back.translate(0, 0.75, -0.2); p.push(back); for (const x of [-0.7, 0.7]) { const l = new THREE.BoxGeometry(0.06, 0.45, 0.4); l.translate(x, 0.22, 0); p.push(l); } return mergeGeometries(p); })();
  const bn = new THREE.InstancedMesh(benchGeo, new THREE.MeshStandardMaterial({ color: 0x5b7a52, roughness: 0.7 }), CITY.benches.length);
  CITY.benches.forEach(([x, z, a], i) => { M4.compose(v.set(x, HM(x, z), z), q.setFromEuler(e.set(0, a, 0)), sc.set(1, 1, 1)); bn.setMatrixAt(i, M4); colliders.push({ x, z, r: 0.6 }); });
  bn.castShadow = true; scene.add(bn);
}

// ---------------- Voitures garées (modèle Blender, instancié) ----------------
{
  const carG = await new Promise((res, rej) => gltf.load('data/voiture.glb', res, undefined, rej));
  const cars = CITY.cars.filter(([x, z]) => !inClear(x, z) && !segs.some((sg) => Math.abs(sg.ax - x) < 30 && distSeg(x, z, sg.ax, sg.az, sg.bx, sg.bz)[0] < 1.2));
  const COLS = [0xf2f2f0, 0x1c1d20, 0x8d9297, 0xc4c8cc, 0xb3242a, 0x2a4f8f, 0x1d2e4a, 0x5b6b4f].map((c) => new THREE.Color(c));
  const M4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1);
  // de près : une voiture ronde et brillante ; de loin : la version légère ; très loin : rien
  const profil = (P, w, bev) => { const s = new THREE.Shape(); s.moveTo(...P[0]); for (let k = 1; k < P.length; k++) P[k].length === 2 ? s.lineTo(...P[k]) : s.quadraticCurveTo(...P[k]); s.closePath(); const g = new THREE.ExtrudeGeometry(s, { depth: w - bev * 2, bevelEnabled: true, bevelThickness: bev, bevelSize: bev, bevelSegments: 3, curveSegments: 7 }); g.translate(0, 0, -w / 2 + bev); g.rotateY(-Math.PI / 2); g.deleteAttribute('uv'); return g; };
  const caisse = profil([[-1.95, 0.42], [-2.0, 0.78, -1.9, 0.86], [-1.2, 0.93], [1.0, 0.93], [1.85, 0.84, 1.93, 0.62], [1.95, 0.42]], 1.72, 0.12), cabine = profil([[-1.62, 0.95], [-1.2, 1.36, -0.9, 1.39], [0.2, 1.41], [0.5, 1.38, 1.0, 0.95]], 1.46, 0.09), toit = profil([[-1.0, 1.42], [-0.9, 1.47, -0.6, 1.48], [0.0, 1.48], [0.22, 1.47, 0.32, 1.42]], 1.3, 0.05);
  const roue = (r, w, dx) => mergeGeometries([[-0.74, 1.22], [0.74, 1.22], [-0.74, -1.22], [0.74, -1.22]].map(([x, z]) => { const g = new THREE.CylinderGeometry(r, r, w, 18); g.rotateZ(Math.PI / 2); g.translate(x + Math.sign(x) * dx, 0.33, z); return g; })), feu = (z, y, w) => mergeGeometries([-0.6, 0.6].map((x) => { const g = new THREE.BoxGeometry(w, 0.13, 0.08); g.translate(x, y, z); return g; }));
  const laque = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.35, metalness: 0.15, clearcoat: 0.9, clearcoatRoughness: 0.12 }), std = (color, roughness, o = {}) => new THREE.MeshStandardMaterial({ color, roughness, ...o });
  const pres = [[mergeGeometries([caisse, toit]), laque, 1], [cabine, std(0x18222c, 0.08, { metalness: 0.4 })], [roue(0.34, 0.24, 0), std(0x17181a, 0.85)], [roue(0.2, 0.26, 0), std(0xc4c9cf, 0.3, { metalness: 0.8 })], [feu(2.02, 0.68, 0.34), std(0xffffff, 0.2, { emissive: 0xfff3d0, emissiveIntensity: 0.3 })], [feu(-2.06, 0.72, 0.3), std(0xc62828, 0.25)]].map(([g, m, c]) => { const im = new THREE.InstancedMesh(g, m, 44); im.userData.c = c; im.castShadow = im.receiveShadow = true; im.frustumCulled = false; scene.add(im); return im; }), loin = [];
  carG.scene.updateMatrixWorld(true);
  carG.scene.traverse((o) => { if (!o.isMesh) return; const im = new THREE.InstancedMesh(o.geometry.clone().applyMatrix4(o.matrixWorld), o.material, 320); im.userData.c = o.material.name === 'carrosserie'; im.receiveShadow = true; im.frustumCulled = false; scene.add(im); loin.push(im); });
  const px = cars.map(([x, z, a, c]) => { M4.compose(v.set(x, HM(x, z) + 0.02, z), q.setFromEuler(e.set(0, a, 0)), one); return { x, z, m: M4.clone(), c: COLS[c % COLS.length], d: 0 }; }), vu = new THREE.Vector3(1e9, 0, 0);
  G.anim.push(() => { const o = ducks[0].pos; if (vu.distanceToSquared(o) < 9) return; vu.copy(o); for (const p of px) p.d = Math.hypot(p.x - o.x, p.z - o.z); px.sort((a, b) => a.d - b.d); const n = Math.min(44, px.filter((p) => p.d < 46).length), f = px.filter((p) => p.d < 170).length;
    const met = (L, a, b) => L.forEach((im) => { im.count = Math.min(b - a, im.instanceMatrix.count); for (let i = 0; i < im.count; i++) { im.setMatrixAt(i, px[a + i].m); if (im.userData.c) im.setColorAt(i, px[a + i].c); } im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; }); met(pres, 0, n); met(loin, n, Math.max(n, f)); });
  for (const [x, z, a] of cars) { const fx = Math.sin(a), fz = Math.cos(a); for (const k of [-1.2, 0, 1.2]) colliders.push({ x: x + fx * k, z: z + fz * k, r: 0.9 }); }
}

// ---------------- Arbres : les mêmes que dans la forêt des canetons ----------------
{
  const L = { chene1: [], chene2: [], bouleau: [], peuplier: [] }, N = Object.keys(L);
  CITY.trees.forEach(([x, z, s, t], i) => {
    if (pip(x, z, OP) || Math.hypot(x - door.x, z - door.z) < 9 || inClear(x, z)) return;
    const n = t === 2 ? 'peuplier' : N[(i * 7 + t) % 3], c = new THREE.Color().setHSL(0.24 + ((i * 0.37) % 1) * 0.07, 0.5, 0.52 + ((i * 0.61) % 1) * 0.14);
    L[n].push({ x, y: HM(x, z), z, s: s * (n === 'peuplier' ? 0.72 : 0.62), ry: i * 2.4, c }); colliders.push({ x, z, r: 0.35 * s });
  });
  for (const n of N) scatter(scene, n, L[n], { near: 26, far: 330 });
}

{ // plantes en pot, dans les espaces libres du bureau
  const pots = [], F = [];
  trous.forEach((d, i) => { if ([stP2, stLab, ...myDesks].some((s) => Math.hypot(s.x - d.x, s.z - d.z) < 4.4) || i % 3) return; const x = d.x + Math.sin(i * 5) * 0.5, z = d.z + Math.cos(i * 3) * 0.4; pots.push([x, z]); F.push({ x, y: 0.42, z, s: 0.36 + (i % 4) * 0.05, ry: i, c: new THREE.Color().setHSL(0.27 + (i % 5) * 0.012, 0.55, 0.55) }); colliders.push({ x, z, r: 0.38 }); });
  const im = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.34, 0.25, 0.5, 20), new THREE.MeshStandardMaterial({ color: 0xf3efe6, roughness: 0.5 }), pots.length), M4 = new THREE.Matrix4(); pots.forEach(([x, z], i) => im.setMatrixAt(i, M4.makeTranslation(x, 0.31, z))); im.castShadow = im.receiveShadow = true; scene.add(im);
  scatter(scene, 'buisson1', F, { near: 14, far: 90 });
  const tap = trous.filter((_, i) => i % 7 === 2), C = [0xe9a23b, 0x5fa8a0, 0xd8694f, 0x7d8ec9], tg = new THREE.CircleGeometry(1.25, 40); tg.rotateX(-Math.PI / 2); const it = new THREE.InstancedMesh(tg, new THREE.MeshStandardMaterial({ roughness: 1 }), tap.length); tap.forEach((d, i) => { it.setMatrixAt(i, M4.makeTranslation(d.x, 0.072, d.z)); it.setColorAt(i, new THREE.Color(C[i % 4])); }); it.receiveShadow = true; scene.add(it);
}

// ---------------- Le laboratoire d’algues ----------------
const eau = [];
{
  const g = new THREE.Group(); g.position.set(stLab.x, 0, stLab.z - 0.9); scene.add(g);
  box(3.4, 0.5, 0.8, 0xeceff1, 0, 0.25, 0, g); box(3.4, 0.05, 0.86, 0x37474f, 0, 0.52, 0, g);
  const verre = new THREE.MeshPhysicalMaterial({ color: 0xffffff, transparent: true, opacity: 0.22, roughness: 0.05, depthWrite: false });
  for (let i = 0; i < 5; i++) {
    const m = new THREE.MeshStandardMaterial({ color: 0x9ccc65, emissive: 0x3c7a18, emissiveIntensity: 0.35, roughness: 0.3 }); eau.push(m);
    const c = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 1.0, 20), m); c.position.set(-1.3 + i * 0.65, 1.07, 0); g.add(c);
    const v = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 1.3, 20, 1, true), verre); v.position.set(-1.3 + i * 0.65, 1.2, 0); v.renderOrder = 3; g.add(v);
    const b = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.08, 20), deskMats.leg); b.position.set(-1.3 + i * 0.65, 1.88, 0); g.add(b);
  }
  const bulles = new THREE.InstancedMesh(new THREE.SphereGeometry(0.022, 6, 5), new THREE.MeshBasicMaterial({ color: 0xffffff }), 40), M4 = new THREE.Matrix4(); g.add(bulles); bulles.frustumCulled = false;
  G.anim.push((dt, t) => { if (Math.hypot(ducks[0].pos.x - stLab.x, ducks[0].pos.z - stLab.z) > 16) return; for (let i = 0; i < 40; i++) { M4.makeTranslation(-1.3 + (i % 5) * 0.65 + Math.sin(i * 7) * 0.12, 0.6 + ((t * (0.18 + (i % 7) * 0.03) + i * 0.37) % 1) * 0.95, 0.21); bulles.setMatrixAt(i, M4); } bulles.instanceMatrix.needsUpdate = true; });
  for (const x of [-1.2, -0.4, 0.4, 1.2]) colliders.push({ x: stLab.x + x, z: stLab.z - 0.9, r: 0.5 });
  const s = etiquette('🧫 Laboratoire', { w: 3, bord: '#66bb6a' }); s.position.set(stLab.x, 2.6, stLab.z - 0.9); scene.add(s);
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
const kio = { x: stP1.kx, z: stP1.kz }, dir1 = Math.atan2(kio.x - stP1.x, kio.z - stP1.z), watt = personne('giraffe', kio.x + Math.cos(dir1) * 1.1, kio.z - Math.sin(dir1) * 1.1, dir1);
const watt2 = personne('giraffe', stP3.kx + edgeDir.x * 1.4, stP3.kz + edgeDir.z * 1.4, Math.atan2(-inward.x, -inward.z));
// la cantine : un comptoir dans le hall, à côté du café
const castor = personne('beaver', coffee.position.x + inward.x * 0.95 - side.x * 1.3, coffee.position.z + inward.z * 0.95 - side.z * 1.3, Math.atan2(-inward.x, -inward.z));
// trois collègues assoiffés, à des bureaux différents, pas trop loin
const libres = deskSpots.slice(2).filter((d) => Math.hypot(d.x - myDesks[0].x, d.z - myDesks[0].z) > 3.4 && ![volt, spiruline].some((p) => Math.hypot(p.x - d.x, p.z - d.z) < 3)), assis = [3, 9, 17].map((i) => libres[Math.min(i, libres.length - 1)]);
const soif = ['rabbit', 'pig', 'koala'].map((k, i) => personne(k, assis[i].x + 1.05, assis[i].z + 0.55, 0));
['fox', 'panda', 'raccoon', 'deer'].forEach((k, i) => { const d = libres[25 + i * 9]; if (d) personne(k, d.x + 1.05, d.z + 0.5, i); });
G.anim.push((dt, t) => { for (const p of gens) { const d = Math.hypot(p.x - camera.position.x, p.z - camera.position.z); p.n.visible = d < 60 && G.moment !== 'nuit'; if (d > 24) continue; p.content -= dt; const pr = ducks[0].pos, q = { x: p.x + (pr.x - p.x) / K, z: p.z + (pr.z - p.z) / K }; p.n.userData.tick(dt, t + p.x, p.veut, { duck: Math.hypot(pr.x - p.x, pr.z - p.z) < 2.6 ? q : null, cam: d / K, solved: p.content > 0 }); } });

// ---------------- Le monde pour le moteur ----------------
G.solides.push(...colliders);
G.sol = (x, z) => (pip(x, z, OP) ? 0.06 : HM(x, z));
G.mur = (p, r) => {
  for (const s of segs) {
    if (!s.on || p.x < Math.min(s.ax, s.bx) - 1 || p.x > Math.max(s.ax, s.bx) + 1 || p.z < Math.min(s.az, s.bz) - 1 || p.z > Math.max(s.az, s.bz) + 1) continue;
    const [d, cx, cz] = distSeg(p.x, p.z, s.ax, s.az, s.bx, s.bz); if (d < r && d > 1e-5) { p.x = cx + (p.x - cx) / d * r; p.z = cz + (p.z - cz) / d * r; }
  }
  const [a, b, c, d] = CITY.area; p.x = Math.max(a + 3, Math.min(c - 3, p.x)); p.z = Math.max(b + 3, Math.min(d - 3, p.z));
};
G.vueLibre = (a, b) => { // la caméra ne traverse ni les murs ni le plafond
  if (G.dedans) b.y = Math.min(b.y, GF - 0.45); let r = 1; const dx = b.x - a.x, dz = b.z - a.z, x0 = Math.min(a.x, b.x), x1 = Math.max(a.x, b.x), z0 = Math.min(a.z, b.z), z1 = Math.max(a.z, b.z), L = Math.hypot(dx, dz) || 1;
  for (const s of segs) {
    if (Math.max(s.ax, s.bx) < x0 || Math.min(s.ax, s.bx) > x1 || Math.max(s.az, s.bz) < z0 || Math.min(s.az, s.bz) > z1) continue; const ex = s.bx - s.ax, ez = s.bz - s.az, q = dx * ez - dz * ex; if (Math.abs(q) < 1e-7) continue;
    const t = ((s.ax - a.x) * ez - (s.az - a.z) * ex) / q, u = ((s.ax - a.x) * dz - (s.az - a.z) * dx) / q; if (t < 0 || t > r || u < 0 || u > 1) continue; if (!s.on && !G.dedans) continue; if (a.y + (b.y - a.y) * t < (s.h || 9)) r = Math.min(r, Math.max(0.12, t - 0.3 / L));
  }
  return r;
};
// on passe par la porte quand le but est de l’autre côté des vitres
G.passe = (a, b) => (pip(a.x, a.z, OP) !== pip(b.x, b.z, OP) && Math.hypot(a.x - door.x, a.z - door.z) > 0.9 ? door : null);

// ---------------- L’heure qui passe : du petit matin à la nuit ----------------
const HEURES = { matin: [24, 1, 0xffdcae, 3.3, 1], midi: [52, 1, 0xfff0d8, 3.7, 1], aprem: [36, 1, 0xffe4b8, 3.5, 0.96], soir: [9, 0.62, 0xff9d5c, 2.4, 0.62], nuit: [30, 0.07, 0x8fa8ff, 0.35, 0.16] }; let lampes = 0, ferme = 0; const az0 = THREE.MathUtils.radToDeg(Math.atan2(-inward.x, -inward.z));
function moment(m) {
  const [el, gain, col, int, env] = HEURES[m]; R.setSun(el, az0 + (m === 'soir' ? -62 : 38)); R.skyU.uGain.value = gain; G.sun.color.set(col); G.sun.intensity = int; R.updateEnv(); R.envI = env; scene.environmentIntensity = env;
  G.U.uFogCol.value.set({ soir: 0xd99a7a, nuit: 0x131c38 }[m] || 0xb4d2e8); G.U.uFogSun.value.set({ soir: 0xffb070, nuit: 0x1c2850 }[m] || 0xffe6b8); G.U.uFogP.value.set(0.0024, 0.006, 26, 0.94); R.rays = m === 'nuit' ? 0 : m === 'soir' ? 0.7 : 0.35; G.hemi.intensity = m === 'nuit' ? 0.4 : 0.2; G.hemi.color.set(m === 'nuit' ? 0x6f8cff : 0xdff3ff); lampes = m === 'nuit' ? 1 : m === 'soir' ? 0.8 : 0; tetesLampes.emissiveIntensity = lampes * 5; G.moment = m;
}
let insideK = 0; const teinte = new THREE.Color(); const plafond = ceilLights.material, zonesEteintes = new Set();
G.anim.push((dt) => {
  const p = ducks[0].pos; G.dedans = pip(p.x, p.z, OP); insideK += ((G.dedans ? 1 : 0) - insideK) * Math.min(1, dt * 3); const lum = 1 - ferme, nuit = G.moment === 'nuit', soir = G.moment === 'soir';
  indoorLight.intensity = ((nuit ? 0.75 : 1.0) * lum + (nuit ? 0.05 : 0.12)) * insideK; plafond.color.setRGB(1, 0.98, 0.94).multiplyScalar(0.06 + 1.7 * lum); glassMat.opacity = 0.26 + (nuit ? 0.6 : soir ? 0.24 : 0.1) * insideK; glassMat.color.setHex(0xbfe0f5).lerp(teinte.setHex(nuit ? 0x060d22 : soir ? 0xb98a78 : 0xbfe0f5), insideK); scene.environmentIntensity = R.envI * (1 - 0.35 * insideK);
  if (S.ouvre && doorOpen < 1) { doorOpen = Math.min(1, doorOpen + dt * 1.2); placeDoors(); }
  turbines.forEach((h, i) => { h.rotation.z -= dt * (1.5 + i * 0.4) * vitesseVent; });
  if (tasse.visible) { chaud = Math.max(0, chaud - dt); tasse.position.y = 5.0 + Math.sin(G.t * 9) * 0.04; if (chaud <= 0) { tasse.visible = false; G.sfx.bad(); G.toast('Le café est froid ! Reprends-en un à la machine.'); cafe(); } }
});

// ---------------- La journée ----------------
const S = { ouvre: false }, tasse = new THREE.Group(); { const t = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.34, 0.8, 18), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.3 })), c = new THREE.Mesh(new THREE.CircleGeometry(0.36, 18), new THREE.MeshStandardMaterial({ color: 0x4e2c14, roughness: 0.2 })); c.rotation.x = -Math.PI / 2; c.position.y = 0.41; const a = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.07, 8, 16), t.material); a.position.x = 0.46; tasse.add(t, c, a); tasse.visible = false; ducks[0].model.add(tasse); }
let chaud = 0, servis = 0, dejaServis = 0, finCafe = null; const NOMS = ['Lapinou', 'Rosette', 'Koko'], TEMPS = 32;
function cafe() {
  soif.forEach((p, i) => { p.veut = i === servis && tasse.visible; }); G.but(`☕ Apporte un café chaud à trois collègues (<b>${servis} / 3</b>). ${tasse.visible ? `Vite, <b>${NOMS[servis]}</b> attend !` : 'Prends-en un à la machine.'}`);
  if (!tasse.visible) G.cibles = [{ pos: new THREE.Vector3(coffee.position.x - inward.x * 0.9, 0, coffee.position.z - inward.z * 0.9), label: '☕ Prendre un café', act: () => { tasse.visible = true; chaud = TEMPS; G.sfx.good(); G.dit('Bleuet', `Attention, c’est chaud ! Pour ${NOMS[servis]}.`, 2600); cafe(); } }];
  else { const p = soif[servis]; G.cibles = [{ pos: dev(p, 0.75), label: `☕ Donner le café à ${NOMS[servis]}`, act: () => { tasse.visible = false; p.content = 5; servis++; G.garde({ servis }); G.sfx.win(); ducks[0].jump(); G.dit(NOMS[servis - 1], ['Oh merci ! Il est brûlant, parfait.', 'Miam ! Maintenant, je suis réveillée.', 'Tu es le plus rapide du campus !'][servis - 1], 3000); if (servis >= 3) { G.cibles = []; soif.forEach((q) => { q.veut = false; }); finCafe(); } else cafe(); } }]; }
}
const LAMPES = [dev(clavier, 0.9), dev(spiruline, 1.0), dev(volt, 1.0)], NL = ['près de ton bureau', 'au laboratoire', 'dans la salle de pilotage'];
function eteindre(f) {
  const reste = LAMPES.map((_, i) => i).filter((i) => !zonesEteintes.has(i)); G.but(`🌙 Tout le monde est parti. Éteins les lumières (<b>${zonesEteintes.size} / 3</b>), puis rentre à la maison.`);
  const sortie = () => { G.but('🌙 Sors par la porte : la journée est finie.'); G.cibles = [{ pos: new THREE.Vector3(door.x - inward.x * 3, 0, door.z - inward.z * 3), label: '🏠 Rentrer à la maison', r: 7, act: f }]; }; if (!reste.length) { sortie(); return; }
  G.cibles = reste.map((i) => ({ pos: LAMPES[i], label: `💡 Éteindre ${NL[i]}`, act: () => { zonesEteintes.add(i); G.garde({ eteint: [...zonesEteintes] }); ferme = zonesEteintes.size / 3; G.sfx.click(); G.toast(zonesEteintes.size < 3 ? 'Clic ! Une lampe éteinte, c’est de l’énergie gagnée.' : 'Tout est éteint. Quelle journée !'); if (zonesEteintes.size < 3) eteindre(f); else sortie(); } }));
}
const parle = (p, qui, s) => { p.veut = true; if (s) setTimeout(() => G.etat === 'jeu' && G.dit(qui, s), 700); };
G.etapes = [
  { h: '8 h 00', but: '🪪 Badge à la <b>borne rouge</b>, devant l’entrée.', label: '🪪 Badger', pos: badge.position, act: (f) => { S.ouvre = true; doorSeg.on = false; badgeLight.material.color.set(0x40ff70); badgeLight.material.emissive.set(0x20ff50); G.dit('Accueil', 'Bip ! Bonjour Bleuet, bonjour Citron. Bonne journée au campus !', 3600); accueil.content = 4; f(); } },
  { h: '8 h 15', but: '☕ Apporte un café à trois collègues.', reprend: (o) => { dejaServis = o.servis || 0; }, debut: (f) => { servis = Math.min(2, dejaServis); dejaServis = 0; tasse.visible = false; finCafe = f; cafe(); } },
  { h: '9 h 00', but: '📧 Va à ton <b>bureau</b> (tapis bleu) : Mlle Clavier a besoin d’aide.', label: '📧 Trier le courrier', pos: dev(clavier, 0.95), qui: clavier, defi: DEFIS.courrier },
  { h: '10 h 30', but: '☀️ Sors voir l’<b>ombrière solaire</b> avec Mme Watt.', label: '☀️ Prévoir le soleil', pos: dev(watt), qui: watt, m: 'midi', defi: DEFIS.solaire },
  { h: '12 h 00', but: '🍲 À table ! Rejoins le <b>Chef Castor</b> au comptoir du hall.', label: '🍲 Aider à la cantine', pos: new THREE.Vector3(castor.x - inward.x * 2.1, 0, castor.z - inward.z * 2.1), qui: castor, m: 'midi', defi: DEFIS.cantine },
  { h: '14 h 00', but: '🧫 Va au <b>laboratoire</b> : Dr Spiruline cultive des algues.', label: '🧫 Cultiver l’algue', pos: dev(spiruline), qui: spiruline, m: 'aprem', defi: DEFIS.algue, fin: () => verdir() },
  { h: '16 h 00', but: '🌬️ L’orage arrive ! Cours au <b>parc éolien</b>.', label: '🌬️ Préparer l’orage', pos: dev(watt2), qui: watt2, m: 'aprem', vent: 2.6, defi: DEFIS.vent },
  { h: '19 h 00', but: '⚡ Urgent ! Va à la <b>salle de pilotage</b> (grand écran vert).', label: '⚡ Piloter le réseau', pos: dev(volt), qui: volt, m: 'soir', defi: DEFIS.reseau },
  { h: '21 h 00', but: '🌙 Éteins les lumières.', m: 'nuit', reprend: (o) => { (o.eteint || []).forEach((i) => zonesEteintes.add(i)); ferme = zonesEteintes.size / 3; }, debut: (f) => eteindre(f) },
];
const verdir = () => eau.forEach((m) => { m.color.set(0x2e9e3f); m.emissive.set(0x1c6a22); m.emissiveIntensity = 0.7; });
G.onEtape = (n, e) => { // chaque étape peut être rejouée seule : on remet le campus dans le bon état
  if (n > 0) { S.ouvre = true; doorSeg.on = false; } for (const p of gens) p.veut = false; if (e.qui) e.qui.veut = true; if (n > 5) verdir(); vitesseVent = e.vent || 1; const m = e.m || 'matin'; if (G.moment !== m) { if (G.moment && G.etat === 'jeu') G.noir(() => moment(m)); else moment(m); }
};
G.texteFin = () => ({ titre: '🌙 La journée est finie !', voix: 'Bravo ! Quelle belle journée au bureau.', html: 'Bleuet et Citron rentrent à pied sous les étoiles. Aujourd’hui, tu as :<ul><li>☕ servi trois cafés bien chauds</li><li>📧 appris à un robot à reconnaître les pièges</li><li>☀️ prévu le soleil de demain avec une droite</li><li>🍲 trouvé la meilleure file, en explorant d’abord</li><li>🧫 cultivé l’algue idéale avec un jumeau numérique</li><li>🌬️ protégé l’hôpital avant l’orage</li><li>⚡ tenu toute la ville à 50 hertz</li></ul>' });
{ const p = door.clone().addScaledVector(inward, -11); G.vaA(p.x, p.z, Math.atan2(inward.x, inward.z)); }
R.envGround.material.color.set(0x8f9190); moment('matin'); G.solides.push(...colliders.slice(G.solides.length));
G.debut({ titre: '🏢 Une journée au bureau', html: 'Aujourd’hui, Bleuet et Citron travaillent au grand campus : on y étudie l’<b>énergie</b>, le <b>vivant</b> et l’<b>intelligence artificielle</b>.<br>Badge, café, courrier, laboratoire, éoliennes… Neuf missions t’attendent, du matin jusqu’à la nuit !<br><small>Quartier d’après de vraies cartes : © IGN (BD TOPO) et contributeurs OpenStreetMap.</small>', bouton: 'Au travail !' });
Object.assign(G, { segs, door, OP, pip, moment, camOK: 1 });
