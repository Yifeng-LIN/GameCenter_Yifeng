// Le parc de la Fête : plan, rails des montagnes russes et décor (grande roue, manège, piste d’autos tamponneuses).
import * as THREE from 'three';
import { place, material } from '../js/gfx/flora.js';

const V3 = THREE.Vector3, TAU = Math.PI * 2, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const FETE = { x: 78, z: 60, r: 30, y: 4.2, roue: { x: 97, z: 74, ry: Math.atan2(-97, -54), R: 13, h: 15.6 }, piste: { x: 64, z: 64, r: 14 }, manege: { x: 90, z: 45 }, gare: { x: 79, z: 86 } };
const VOIES = [
  [[68, 4.9, 86], [80, 4.9, 86], [92, 5.2, 86.5], [106, 9, 90], [118, 15, 97], [124, 19, 108], [120, 19.5, 119], [108, 14, 126], [96, 8, 131], [84, 9, 137], [72, 13, 134], [67, 12.5, 124], [70, 9, 113], [80, 7.5, 107], [92, 9.5, 109], [101, 9, 107], [100, 7, 100], [90, 6.4, 97.5], [74, 6.2, 98], [60, 5.8, 97], [55.5, 5, 91], [60, 4.9, 86.6]],
  [[68, 4.9, 86], [80, 4.9, 86], [94, 5.2, 86], [112, 8, 84], [130, 17, 88], [144, 27, 98], [150, 31, 112], [147, 27, 126], [136, 12, 138], [122, 4.5, 148], [106, 10, 156], [92, 19, 152], [84, 20, 140], [90, 13, 128], [104, 8.5, 124], [117, 12, 118], [121, 13.5, 108], [112, 10, 101], [98, 7.5, 104], [84, 8, 110], [71, 7, 109], [59, 6, 101], [55, 5, 92.5], [60, 4.9, 87]],
  [[68, 4.9, 86], [80, 4.9, 86], [94, 5.2, 86], [114, 10, 82], [134, 22, 84], [152, 36, 92], [164, 43, 106], [164, 40, 122], [154, 18, 136], [142, 4.5, 148], [126, 8, 160], [112, 22, 164], [98, 27, 156], [93, 20, 144], [103, 11, 136], [118, 9.5, 132], [128, 15, 122], [126, 20, 110], [114, 17, 102], [100, 10, 104], [91, 7, 112], [82, 9, 122], [71, 14, 124], [60, 12, 116], [54, 8, 105], [53, 5.6, 95], [58.5, 4.9, 87.6]]];
// voie fermée, échantillonnée tous les mètres : position, direction, virage
export const TRAINS = VOIES.map((q) => {
  const C = new THREE.CatmullRomCurve3(q.map((p) => new V3(...p)), true, 'centripetal'), L = C.getLength(); C.arcLengthDivisions = 1600; C.updateArcLengths(); const n = Math.round(L), P = Array.from({ length: n }, (_, i) => C.getPointAt(i / n)), T = P.map((_, i) => new V3().subVectors(P[(i + 1) % n], P[(i + n - 1) % n]).normalize());
  const K = P.map((_, i) => { const a = T[(i + n - 5) % n], b = T[(i + 5) % n], d = Math.atan2(b.x, b.z) - Math.atan2(a.x, a.z); return Math.atan2(Math.sin(d), Math.cos(d)) / 10; }), Kl = K.map((_, i) => { let s = 0; for (let j = -6; j <= 6; j++) s += K[(i + j + n) % n]; return s / 13; });
  const at = (s, o, tg) => { s = ((s % n) + n) % n; const i = Math.floor(s), f = s - i, j = (i + 1) % n; o.lerpVectors(P[i], P[j], f); if (tg) tg.lerpVectors(T[i], T[j], f).normalize(); return clamp((Kl[i] + (Kl[j] - Kl[i]) * f) * 11, -0.85, 0.85); };
  let haut = 0; P.forEach((p, i) => { if (p.y > P[haut].y) haut = i; }); return { n, P, T, at, haut };
});
export const presTrain = (x, z, m = 5) => TRAINS.some(({ P }) => P.some((p) => p.y < 16 && (p.x - x) ** 2 + (p.z - z) ** 2 < m * m));
export const pres = (x, z, m = 0) => Math.hypot(x - FETE.x, z - FETE.z) < FETE.r + m || Math.hypot(x - FETE.roue.x, z - FETE.roue.z) < 13 + m;

const acier = (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.4, metalness: 0.25 });
// rails, poutre centrale, traverses et poteaux
export function voie(k, sol, couleurs) {
  const { n, P, at } = TRAINS[k], g = new THREE.Group(), p = new V3(), t = new V3(), d = new V3(), h = new V3(), up = new V3(0, 1, 0), pose = (s) => { const r = at(s, p, t); d.crossVectors(t, up).normalize(); h.crossVectors(d, t).normalize(); const c = Math.cos(r), q = Math.sin(r), X = d.clone(); d.multiplyScalar(c).addScaledVector(h, q); h.multiplyScalar(c).addScaledVector(X, -q); };
  // tubes tressés à la main : trois barres, cinq faces, un pas de deux mètres
  const pos = [], nor = [], ix = [], N = Math.ceil(n / 2), F = 5; [[-0.95, 0, 0.13], [0.95, 0, 0.13], [0, -0.75, 0.3]].forEach(([a, b, r]) => { const b0 = pos.length / 3; for (let i = 0; i < N; i++) { pose(i / N * n); for (let j = 0; j < F; j++) { const w = j / F * TAU, x = Math.cos(w), y = Math.sin(w); pos.push(p.x + d.x * (a + x * r) + h.x * (b + y * r), p.y + d.y * (a + x * r) + h.y * (b + y * r), p.z + d.z * (a + x * r) + h.z * (b + y * r)); nor.push(d.x * x + h.x * y, d.y * x + h.y * y, d.z * x + h.z * y); } } for (let i = 0; i < N; i++) for (let j = 0; j < F; j++) { const a0 = b0 + i * F + j, a1 = b0 + i * F + (j + 1) % F, c0 = b0 + ((i + 1) % N) * F + j, c1 = b0 + ((i + 1) % N) * F + (j + 1) % F; ix.push(a0, a1, c0, a1, c1, c0); } });
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); geo.setIndex(ix); const m = new THREE.Mesh(geo, acier(couleurs[0])); m.castShadow = true; m.material.side = THREE.DoubleSide; g.add(m);
  const M = new THREE.Matrix4(), un = new V3(1, 1, 1), q = new THREE.Quaternion(), nt = Math.round(n / 2.6), tr = new THREE.InstancedMesh(new THREE.BoxGeometry(2.3, 0.14, 0.3), acier(couleurs[1]), nt); for (let i = 0; i < nt; i++) { pose(i / nt * n); M.makeBasis(d, h, t.clone().negate()); q.setFromRotationMatrix(M); tr.setMatrixAt(i, M.compose(p.addScaledVector(h, -0.2), q, un)); } g.add(tr);
  const po = []; for (let s = 8; s < n - 4; s += 11) { pose(s); const y = sol(p.x, p.z), b = Math.max(-6, y - 1), L = p.y - 0.9 - b; if (p.y - y < 1.6) continue; if (P.some((r, i) => Math.abs(i - s) > 8 && Math.abs(i - s) < n - 8 && r.y < p.y - 1 && Math.hypot(r.x - p.x, r.z - p.z) < 2.6)) continue; if (Math.hypot(p.x - 60, p.z - 107) < 5 || Math.hypot(p.x - 66, p.z - 121) < 4 || Math.hypot(p.x - 56, p.z - 98) < 3) continue; po.push([p.x, b + L / 2, p.z, L]); }
  const pi = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.32, 0.42, 1, 9), acier(couleurs[2]), po.length); po.forEach(([x, y, z, L], i) => pi.setMatrixAt(i, M.compose(p.set(x, y, z), q.identity(), new V3(1, L, 1)))); pi.castShadow = true; g.add(pi); for (const i of [tr, pi]) i.computeBoundingSphere(); g.poteaux = po; return g;
}
export const COULEURS = [[0xe5383b, 0xfff4e0, 0xf4f3ee], [0x2a9df4, 0xfff4e0, 0xf6bd22], [0x9b5de5, 0xf6bd22, 0xdfe6ee]];

// décor permanent ; W.fete garde ce qui bouge
export function parc(root, { P, collide, sol, anim, peinture }) {
  const f = FETE, F = { ang: 0, vit: 0.1, cab: [], voies: [] }, y = f.y, R = f.roue, T = [0xe5383b, 0xffb703, 0x2a9df4, 0x3fae5a, 0xf07a22, 0x8a5be0].map(peinture);
  P('portique', 70, 35, { ry: 0.25, y: y - 0.3 }); for (const s of [-1, 1]) collide(70 + Math.cos(0.25) * 6 * s, 35 - Math.sin(0.25) * 6 * s, 1.1);
  // grande roue : l’axe z du modèle regarde le village
  F.pied = P('pied_roue', R.x, R.z, { ry: R.ry, y: y - 0.1 }); F.roue = place('roue', root, R.x, y + R.h, R.z, { ry: R.ry }); F.roue.rotation.order = 'YXZ'; for (let i = 0; i < 12; i++) F.cab.push(place('cabine', root, R.x, y, R.z, { ry: R.ry, mats: { carros: T[i % 6] } }));
  for (const k of [-6.5, -2.2, 2.2, 6.5]) collide(R.x + Math.cos(R.ry) * k, R.z - Math.sin(R.ry) * k, 4.4);
  F.pose = (i, a, o) => o.set(R.x + Math.cos(R.ry) * Math.sin(a + i * TAU / 12) * R.R, y + R.h + Math.cos(a + i * TAU / 12) * R.R, R.z - Math.sin(R.ry) * Math.sin(a + i * TAU / 12) * R.R);
  P('manege', f.manege.x, f.manege.z, { y, r: 7 }); F.manege = place('manegeh', root, f.manege.x, y + 0.7, f.manege.z);
  P('stand', 80, 36, { ry: -1.3, y, r: 3.4 }); P('stand', 103, 57, { ry: -1.35, y, r: 3.4 }); P('stand', 96, 36, { ry: -0.5, y, r: 3.4 });
  // piste des autos tamponneuses
  { const p = f.piste, a = new THREE.Mesh(new THREE.CylinderGeometry(p.r + 0.9, p.r + 1.1, 0.5, 48), material('peint') && new THREE.MeshStandardMaterial({ color: 0x35506e, roughness: 0.45, metalness: 0.2 })); a.position.set(p.x, y + 0.05, p.z); a.receiveShadow = true; root.add(a);
    const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { g.fillStyle = (i + j) % 2 ? '#4c6f96' : '#5f86b0'; g.fillRect(i * 32, j * 32, 32, 32); } g.strokeStyle = '#ffd23f'; g.lineWidth = 7; g.beginPath(); g.arc(128, 128, 112, 0, 7); g.stroke(); g.fillStyle = '#ffd23f'; g.beginPath(); for (let k = 0; k < 10; k++) { const r = k % 2 ? 15 : 34, w = k * Math.PI / 5; g.lineTo(128 + Math.sin(w) * r, 128 - Math.cos(w) * r); } g.fill(); const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 4;
    const s = new THREE.Mesh(new THREE.CircleGeometry(p.r + 0.4, 48).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: tx, roughness: 0.35, metalness: 0.15 })); s.position.set(p.x, y + 0.32, p.z); s.receiveShadow = true; root.add(s);
    const b = new THREE.Mesh(new THREE.TorusGeometry(p.r + 0.7, 0.55, 10, 56).rotateX(Math.PI / 2), acier(0xe5383b)); b.position.set(p.x, y + 0.85, p.z); b.castShadow = true; root.add(b); const lu = new THREE.Mesh(new THREE.TorusGeometry(p.r + 0.7, 0.13, 6, 56).rotateX(Math.PI / 2), material('lueur')); lu.position.set(p.x, y + 1.42, p.z); root.add(lu);
    // de vraies autos attendent sur la piste quand on ne joue pas
    F.autos = [[-6, 3, 0.6, 0], [5, 6, 2.4, 1], [3, -5, 4, 2], [-4, -7, 5.4, 3], [8, -1, 1.2, 4]].map(([x, z, ry, k]) => place('tampon', root, p.x + x, y + 0.32, p.z + z, { ry, mats: { carros: T[k] } })); collide(p.x, p.z, p.r + 1.3); }
  // gare des montagnes russes et premier circuit
  { const q = f.gare, b = new THREE.Mesh(new THREE.BoxGeometry(24, 0.8, 3.4), material('planche')); b.position.set(q.x, y + 0.4, q.z - 3.1); b.castShadow = b.receiveShadow = true; root.add(b); for (const k of [-8, 0, 8]) collide(q.x + k, q.z - 1.5, 3.6); for (const k of [-10.5, 0, 10.5]) for (const s of [-4.4, 2.6]) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 7, 8), acier(0xf4f3ee)); c.position.set(q.x + k, y + 3.5, q.z + s); c.castShadow = true; root.add(c); }
    const t = new THREE.Mesh(new THREE.CylinderGeometry(9, 9, 24, 14, 1, true, -0.45, 0.9).rotateZ(Math.PI / 2).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xe5383b, roughness: 0.7, side: THREE.DoubleSide })); t.position.set(q.x, y - 1.2, q.z - 0.9); t.castShadow = true; root.add(t);
    F.voies[0] = voie(0, sol, COULEURS[0]); root.add(F.voies[0]); for (const [x, , z] of F.voies[0].poteaux) if (z < 112) collide(x, z, 0.5); F.trains = [0, 1, 2].map((i) => { const g = place('train', root, 0, 0, 0, { mats: { carros: T[[2, 1, 0][i]] } }); g.rotation.order = 'YXZ'; return g; }); }
  const v = new V3(), w = new V3(); F.train = (k, s) => F.trains.forEach((g, i) => { const r = TRAINS[k].at(s - i * 5, v, w); g.position.copy(v); g.rotation.set(-Math.asin(clamp(w.y, -1, 1)), Math.atan2(w.x, w.z), -r); }); F.s = 14; F.train(0, F.s);
  F.structure = (o) => { F.roue.visible = F.pied.visible = o; F.cab.forEach((c) => { c.visible = o; }); }; // cachée quand on regarde depuis la nacelle
  F.voie = (k) => { if (!F.voies[k]) root.add(F.voies[k] = voie(k, sol, COULEURS[k])); F.voies.forEach((g, i) => { g.visible = i === k; }); };
  anim.push((dt, t) => { F.ang += dt * F.vit; F.roue.rotation.z = -F.ang; F.cab.forEach((c, i) => { F.pose(i, F.ang, c.position); c.rotation.set(0, R.ry, Math.sin(t * 1.1 + i) * 0.04, 'YXZ'); }); F.manege.rotation.y = t * 0.5; });
  return F;
}
