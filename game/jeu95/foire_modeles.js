// Fêtes foraines du 95 : de vrais parkings au bord des rues, avec leurs tours, leurs câbles et leurs manèges.
import * as THREE from 'three';
import { addMats, place, batch } from '../js/gfx/flora.js';

const V3 = THREE.Vector3, TAU = Math.PI * 2, UP = new V3(0, 1, 0);
export const HT = 96, BT = 40, ROUE = { R: 40, h: 46, n: 24 }, MATS = { h: 36, x: 11.4 }, CHUTE = { h: 130 };
// parkings mesurés par OpenStreetMap ; dans chacun, la place de chaque manège : [nom, x, z, angle, rayon au sol]
export const SITES = [
  { id: 'A', nom: 'La Fête du haut', ic: '🎪', x: -1664, z: -924, o: [['tour', -1664, -924, 0, 5], ['trampo', -1668, -906, 0, 6.6]] },
  { id: 'B', nom: 'La Fête de la route', ic: '🗼', x: -713, z: -512, o: [['tour', -721, -530, 0, 5], ['chute', -713, -512, 1.1, 7], ['stand2', -695, -506, -1.57, 5.4]] },
  { id: 'C', nom: 'La Fête de la grande roue', ic: '🎡', x: 372, z: 24, o: [['tour', 321, -7, 0, 5], ['roue', 372, 24, -0.545, 0], ['stand1', 387, 48, 2.6, 5.4], ['stand3', 348, 24, 2.6, 5.4]] },
  { id: 'D', nom: 'La Fête du lac', ic: '⛲', x: 1844, z: -36, o: [['tour', 1844, -35, 0, 5], ['chute', 1864, -26, 1.2, 7], ['trampo', 1834, -51, 0, 6.6], ['stand2', 1828, -29, 1.9, 5.4]] },
  { id: 'E', nom: 'La Grande Fête', ic: '🎠', x: 1269, z: 1217, o: [['tour', 1269, 1217, 0, 5], ['catap', 1262, 1243, -2.35, 0], ['chute', 1311, 1243, -1.2, 7], ['carrou', 1289, 1226, 0, 7], ['stand1', 1299, 1206, -1.1, 5.4], ['stand2', 1259, 1190, 0.3, 5.4], ['stand3', 1236, 1230, 1.6, 5.4]] },
  { id: 'F', nom: 'La Fête du bas', ic: '🚀', x: 462, z: 1140, o: [['tour', 462, 1140, 0, 5], ['catap', 436, 1132, -2.77, 0], ['trampo', 473, 1157, 0, 6.6], ['carrou', 452, 1158, 0, 7], ['stand1', 465, 1119, 0.2, 5.4]] },
];
// câbles : départ tout en haut d’une tour, arrivée sur le palier d’une autre
const LIENS = [['A', 'B'], ['B', 'A'], ['B', 'C'], ['C', 'B'], ['C', 'D'], ['D', 'E'], ['E', 'F'], ['F', 'C']];
// tours dont la place est privée (fichier chiffré) : on les ajoute avant de construire la carte
let ZP = [];
export function ajoutePrive(P) { for (const { tour: t, ...s } of [P.G, P.H]) SITES.push({ ...s, o: [['tour', ...t, 0, s.face === undefined ? 5 : 6.4]] }); LIENS.push(['G', 'H', 0.03], ['H', 'G', 0.03]); ZP = P.zones; }
const tour = (id) => SITES.find((s) => s.id === id).o.find((o) => o[0] === 'tour');
let L = null;
export function lignes(sol) {
  if (L) return L; L = LIENS.map(([a, b, mou = 0.052]) => { const A = tour(a), B = tour(b), l = Math.hypot(B[1] - A[1], B[2] - A[2]), ux = (B[1] - A[1]) / l, uz = (B[2] - A[2]) / l, p0 = new V3(A[1] + ux * 4.6, sol.at(A[1], A[2]) + HT + 3.6, A[2] + uz * 4.6), p1 = new V3(B[1] - ux * 4.4, sol.at(B[1], B[2]) + BT + 3.6, B[2] - uz * 4.4), d = l - 9;
    const y = (f) => p0.y + (p1.y - p0.y) * f - mou * d * f * (1 - f), q = { a, b, l: d, ux, uz, yaw: Math.atan2(ux, uz), p0, p1, y, at: (s, o) => { const f = Math.min(1, Math.max(0, s / d)); return o.set(p0.x + ux * d * f, y(f), p0.z + uz * d * f); } }; return q; }); return L;
}
// un arbre plus haut que le câble (moins la place du caneton) gênerait : on ne le plante pas
export const gene = (x, z, haut) => L.some((q) => { const s = (x - q.p0.x) * q.ux + (z - q.p0.z) * q.uz; return s > -6 && s < q.l + 6 && Math.abs((x - q.p0.x) * q.uz - (z - q.p0.z) * q.ux) < 13 && haut > q.y(Math.min(1, Math.max(0, s / q.l))) - 9; });
export const zones = () => SITES.flatMap((s) => s.o.map(([n, x, z, , r]) => [x, z, (r || { roue: 19, catap: 16 }[n]) + 3.6]).concat(s.id === 'A' ? [[s.x + 2, s.z + 2, 27]] : [])).concat(ZP);

const uni = (c, r, o = {}) => () => new THREE.MeshStandardMaterial({ color: c, roughness: r, vertexColors: true, ...o });
addMats({
  gonfle: () => new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.38, clearcoat: 0.4, clearcoatRoughness: 0.2, vertexColors: true }),
  tissu2: uni(0xffffff, 0.95, { side: THREE.DoubleSide }),
  lueur: () => new THREE.MeshStandardMaterial({ color: 0xffe9a8, emissive: 0xffc861, emissiveIntensity: 1.3, roughness: 0.5 }),
});
const vernis = (c) => { const m = new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.3, clearcoat: 0.8, clearcoatRoughness: 0.12, vertexColors: true }); m.name = 'carros'; return m; };

// au-delà de la carte : une campagne simple qui se perd dans la brume, pour que l’on ne voie pas de bord depuis le ciel
function horizon(W, scene) {
  const { lx, lz } = W.sol, P = [], C = [], I = [], pas = 32, B = []; for (let x = -lx; x < lx; x += pas) B.push([x, -lz]); for (let z = -lz; z < lz; z += pas) B.push([lx, z]); for (let x = lx; x > -lx; x -= pas) B.push([x, lz]); for (let z = lz; z > -lz; z -= pas) B.push([-lx, z]);
  const D = [-3, 90, 260, 620, 1400, 3000], n = B.length, m = D.length, c = new THREE.Color(); B.forEach(([x, z], i) => { const h = W.sol.at(x, z), k = 1 / Math.hypot(x / lx, z / lz); D.forEach((d, j) => { const X = x + x / lx * k * d * 1.2, Z = z + z / lz * k * d * 1.2, f = Math.min(1, Math.max(0, d) / 900); P.push(X, h * (1 - f) + (58 + 16 * Math.sin(X * 0.0031) * Math.cos(Z * 0.0027)) * f - (j ? 0 : 0.6), Z); c.setHSL(0.24 + 0.03 * Math.sin(i * 0.7 + j * 2.1), 0.3, 0.2 + 0.05 * Math.sin(i * 0.37 + j * 4.3)); C.push(c.r, c.g, c.b); }); });
  for (let i = 0; i < n; i++) for (let j = 0; j < m - 1; j++) { const a = i * m + j, b = ((i + 1) % n) * m + j; I.push(a, a + 1, b, b, a + 1, b + 1); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals(); const o = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })); o.material.defines = { NO_FADE: 1 }; o.userData.seul = true; o.frustumCulled = false; scene.add(o); return o;
}

export function construit(W, scene) {
  const loin = horizon(W, scene);
  const sol = W.sol, F = { sites: {}, anim: [], loin }, noir = new THREE.MeshStandardMaterial({ color: 0x23282d, roughness: 0.5, metalness: 0.5 }), T = [0xe5383b, 0xffb703, 0x2a9df4, 0x3fae5a, 0xf07a22, 0x8a5be0].map(vernis), v = new V3(), w = new V3();
  const mur = (x, z, r) => W.mur.ajoute(x, z, x, z, r);
  for (const s of SITES) {
    const S = F.sites[s.id] = { ...s, y: sol.at(s.x, s.z), g: new THREE.Group(), gros: new THREE.Group() }; scene.add(S.g, S.gros); const mats = [];
    for (const [n, x, z, ry, r] of s.o) {
      // le parking penche un peu : le manège est posé au point le plus haut de son pied, son socle s’enfonce
      let y = -1e9; const R = r || 6; for (let i = 0; i < 9; i++) y = Math.max(y, sol.at(x + Math.sin(i) * (i ? R : 0), z + Math.cos(i) * (i ? R : 0))); y -= 0.12; if (r) mur(x, z, r); const si = Math.sin(ry), co = Math.cos(ry), loc = (a, b) => [x + co * a + si * b, z - si * a + co * b], q = { n, x, y, z, ry, r, loc };
      if (n === 'tour') {
        place('socle', S.gros, x, y, z); const k = [[], []]; for (let i = 0; i < HT / 8; i++) k[i % 2].push({ x, y: y + i * 8, z }); batch('trongon', S.gros, k[0]); batch('trongonb', S.gros, k[1]); q.y = sol.at(x, z); place('plateauh', S.gros, x, q.y + HT, z); place('plateaub2', S.gros, x, q.y + BT, z); q.asc = place('ascens', S.gros, x, y + 0.4, z); q.face = s.face;
        if (s.face !== undefined) { const f = s.face, X = x + Math.sin(f) * 5.35, Z = z + Math.cos(f) * 5.35, m = [[], []]; for (let i = 0; i < HT / 8; i++) m[i % 2].push({ x: X, y: q.y + i * 8, z: Z, ry: f }); batch('grimpea', S.gros, m[0]); batch('grimpeb', S.gros, m[1]); place('clochemur', S.gros, x + Math.sin(f) * 3.4 + Math.cos(f) * 3.6, q.y + HT, z + Math.cos(f) * 3.4 - Math.sin(f) * 3.6, { ry: f }); }
      } else if (n === 'roue') {
        place('gpied', S.gros, x, y, z, { ry }); q.roue = place('groue', S.gros, x, y + ROUE.h, z, { ry }); q.roue.rotation.order = 'YXZ'; q.ang = 0; q.vit = 0.05; const par = 6, L2 = Array.from({ length: par }, () => []); q.cab = L2.map((_, c) => batch('gcabine', S.gros, Array.from({ length: ROUE.n / par }, () => ({ x, y, z })), { mats: { carros: T[c] } })); q.cab.forEach((b) => b.traverse((o) => { o.frustumCulled = false; }));
        q.pose = (i, o) => { const a = q.ang + i * TAU / ROUE.n; return o.set(x + co * Math.sin(a) * ROUE.R, y + ROUE.h + Math.cos(a) * ROUE.R, z - si * Math.sin(a) * ROUE.R); };
        q.maj = (dt, t) => { q.ang += dt * q.vit; q.roue.rotation.z = -q.ang; for (let i = 0; i < ROUE.n; i++) { q.pose(i, v); q.cab[i % par].set(Math.floor(i / par), { x: v.x, y: v.y, z: v.z, ry, rz: Math.sin(t * 1.1 + i) * 0.03 }); } }; F.anim.push([S, q.maj, 1600]);
        for (const a of [-1, 1]) for (const b of [-1, 1]) mur(...loc(17 * a, 7.5 * b), 2); W.mur.ajoute(...loc(-4.4, -2), ...loc(4.4, -2), 4.4); W.mur.ajoute(...loc(-4.4, 2), ...loc(4.4, 2), 4.4); mur(...loc(0, 7.4), 1.6);
      } else if (n === 'catap') {
        place('catap', S.gros, x, y, z, { ry }); q.cap = place('capsule', S.gros, x, y + 3.4, z, { ry, mats: { carros: T[0] } }); q.cap.rotation.order = 'YXZ'; q.haut = [-1, 1].map((k) => new V3(loc(k * MATS.x, 0)[0], y + MATS.h, loc(k * MATS.x, 0)[1])); q.el = [0, 1].map(() => { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 1, 7), new THREE.MeshStandardMaterial({ color: 0xf2b51d, roughness: 0.6 })); m.userData.seul = true; S.gros.add(m); return m; });
        q.tend = (y2) => { q.cap.position.y = y2; q.el.forEach((m, i) => { const [ax, az] = loc((i ? 1 : -1) * 2.7, 0); v.set(ax, y2, az); w.subVectors(q.haut[i], v); const l = w.length(); m.position.copy(v).addScaledVector(w, 0.5); m.scale.set(1, l, 1); m.quaternion.setFromUnitVectors(UP, w.divideScalar(l)); }); }; q.tend(y + 3.4); mur(x, z, 4.8); for (const k of [-1, 1]) { mur(...loc(13 * k, 0), 3); for (const b of [-1, 1]) mur(...loc(k * 19, b * 5), 0.5); }
      } else if (n === 'chute') {
        place('basec', S.gros, x, y, z, { ry }); batch('mastc', S.gros, Array.from({ length: CHUTE.h / 10 }, (_, i) => ({ x, y: y + i * 10, z, ry }))); place('hautc', S.gros, x, y + CHUTE.h, z, { ry }); q.nac = place('nacellec', S.gros, x, y + 1.1, z, { ry, mats: { carros: T[s.id === 'B' ? 5 : 2] } }); mur(...loc(0, 7.3), 1.2);
      } else if (n === 'trampo') { place('trampo', S.g, x, y, z, { ry }); q.toile = place('toile', S.g, x, y + 1.5, z); q.toile.traverse((o) => { o.userData.seul = true; }); mur(...loc(0, 7), 1.1); }
      else if (n === 'carrou') { place('carrou', S.g, x, y, z); const h = place('carrouh', S.g, x, y + 0.7, z); F.anim.push([S, (dt, t) => { h.rotation.y = t * 0.45; }, 260]); }
      else { place(n, S.g, x, y, z, { ry }); }
      (S[n] ||= []).push(q); if (!/roue|catap/.test(n)) mats.push([x, z]);
    }
    // mâts et guirlandes entre les manèges
    const am = []; for (let i = 0; i < mats.length; i++) for (let j = i + 1; j < mats.length; j++) { const [x, z] = mats[i], [X, Z] = mats[j], d = Math.hypot(X - x, Z - z); if (d > 14 && d < 42) am.push([x, z, X, Z, d]); }
    const po = new Map(), pied = (x, z) => { const p = W.place(x, z, 0.8), k = Math.round(p.x) + ',' + Math.round(p.z); if (!po.has(k)) { const y = sol.at(p.x, p.z); po.set(k, new V3(p.x, y + 7, p.z)); place('mat', S.g, p.x, y - 0.05, p.z); mur(p.x, p.z, 0.25); } return po.get(k); }, am2 = []; for (const [x, z, X, Z] of am.slice(0, 5)) am2.push([pied(x + (X - x) * 0.28 + 4, z + (Z - z) * 0.28), pied(x + (X - x) * 0.72 + 4, z + (Z - z) * 0.72)]); const PO = [...po.values()]; for (let i = 1; i < PO.length; i++) am2.push([PO[i - 1], PO[i]]);
    const amp = []; for (const [a, b] of am2) { const l = a.distanceTo(b); if (l < 3 || l > 40) continue; const f = (u) => new V3().lerpVectors(a, b, u).setY(a.y + (b.y - a.y) * u - 4 * u * (1 - u) * l * 0.07), c = new THREE.CatmullRomCurve3(Array.from({ length: 9 }, (_, i) => f(i / 8))), m = new THREE.Mesh(new THREE.TubeGeometry(c, 12, 0.035, 4), noir); S.g.add(m); for (let i = 1; i < l / 1.3; i++) amp.push(f(i * 1.3 / l)); }
    if (amp.length) { const C = [0xffd76a, 0xff7a6a, 0x7ad0ff, 0x9be37a].map((c) => new THREE.Color(c)), im = new THREE.InstancedMesh(new THREE.SphereGeometry(0.17, 8, 6), new THREE.MeshBasicMaterial({ toneMapped: false }), amp.length), M = new THREE.Matrix4(); amp.forEach((p, i) => { im.setMatrixAt(i, M.makeTranslation(p.x, p.y - 0.2, p.z)); im.setColorAt(i, C[i % 4]); }); im.computeBoundingSphere(); S.g.add(im); }
  }
  // câbles jumeaux : Bleuet à gauche, Citron à droite
  F.lignes = lignes(sol); for (const q of F.lignes) for (const k of [-1.7, 1.7]) { const P = Array.from({ length: 33 }, (_, i) => q.at(q.l * i / 32, new V3()).add(v.set(-q.uz * k, 0, q.ux * k))), a = P[0].clone().add(v.set(-q.ux * 9.2, 0, -q.uz * 9.2)), b = P[32].clone().add(v.set(q.ux * 8.8, 0, q.uz * 8.8)), m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([a, ...P, b]), 90, 0.075, 5), noir); m.userData.seul = true; scene.add(m); }
  F.chariots = [0, 1].map(() => { const g = place('chariot', scene, 0, -99, 0, { s: 0.8 }); g.rotation.order = 'YXZ'; g.visible = false; return g; });
  F.voiles = [0, 1].map((i) => { const g = place('para', scene, 0, -99, 0, { s: i ? 0.74 : 0.8 }); g.rotation.order = 'YXZ'; g.visible = false; return g; });
  // de très loin on ne garde que les tours, la roue et les câbles
  F.maj = (dt, t, cam) => { for (const id in F.sites) { const S = F.sites[id], d = Math.hypot(cam.x - S.x, cam.z - S.z); S.d = d; S.g.visible = d < 380 + Math.max(0, cam.y - S.y) * 0.6; S.gros.visible = d < 2100; } for (const [S, f, m] of F.anim) if (S.d < m) f(dt, t); };
  return F;
}
