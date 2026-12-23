// Toute la ville d’un seul tenant : relief, rues, maisons, arbres, voie ferrée, circuits et obstacles.
import { degage, pose } from './ecole.js';
import * as THREE from 'three';
import { share, rng } from '../js/gfx/shared.js';
import { makeWater } from '../js/gfx/land.js';
import { addMats, material, place, tinted } from '../js/gfx/flora.js';
import { Sol, image } from './sol.js';
import { facades, matiere, batis, Tas } from './ville.js';
import { Relief } from './maisons.js';
import { Semis } from './semis.js';
import { lignes, gene, zones } from './foire_modeles.js';

export const peinture = (c) => { const m = new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.32, clearcoat: 0.8, clearcoatRoughness: 0.12, vertexColors: true }); m.name = 'carros'; m.defines.NO_FADE = 1; return m; };
addMats({
  carros: () => new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.3, clearcoat: 0.8, clearcoatRoughness: 0.12, vertexColors: true }),
  vitre2: () => new THREE.MeshStandardMaterial({ color: 0x11181f, roughness: 0.06, metalness: 0.4, envMapIntensity: 1.4 }),
  etoile: () => new THREE.MeshStandardMaterial({ color: 0xffc21a, roughness: 0.25, metalness: 0.35, emissive: 0xff9a00, emissiveIntensity: 0.55 }),
});
const GRIS = [0xe9ecef, 0x20242a, 0x7e868e, 0xb4bac0, 0x2a4a80, 0xa3202a, 0x4d5a52, 0xd8d2c4].map((c) => new THREE.Color(c));
const decale = () => new THREE.MeshLambertMaterial({ vertexColors: true, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8, side: THREE.DoubleSide });

// obstacles : segments épais rangés dans une grille ; un arbre est un segment de longueur nulle
class Murs {
  constructor() { this.c = 12; this.G = new Map(); this.S = []; }
  ajoute(x1, z1, x2, z2, r = 0) { const c = this.c, n = this.S.push([x1, z1, x2, z2, r]) - 1, l = Math.hypot(x2 - x1, z2 - z1), m = Math.ceil(l / (c * 0.5)), vu = new Set(); for (let i = 0; i <= m; i++) { const x = x1 + (x2 - x1) * (m ? i / m : 0), z = z1 + (z2 - z1) * (m ? i / m : 0); for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const k = (Math.floor(x / c) + a) * 8192 + Math.floor(z / c) + b; if (!vu.has(k)) { vu.add(k); let L = this.G.get(k); if (!L) this.G.set(k, L = []); L.push(n); } } } return n; }
  // repousse p hors des murs ; rend la direction de la poussée, ou null
  pousse(p, r) { let hx = 0, hz = 0, n = 0; for (let t = 0; t < 3; t++) { const L = this.G.get(Math.floor(p.x / this.c) * 8192 + Math.floor(p.z / this.c)); if (!L) break; let bouge = false; for (const i of L) { const s = this.S[i], dx = s[2] - s[0], dz = s[3] - s[1], l2 = dx * dx + dz * dz, u = l2 ? Math.min(1, Math.max(0, ((p.x - s[0]) * dx + (p.z - s[1]) * dz) / l2)) : 0, ex = p.x - s[0] - dx * u, ez = p.z - s[1] - dz * u, R = r + s[4], d2 = ex * ex + ez * ez; if (d2 >= R * R || d2 < 1e-9) continue; const d = Math.sqrt(d2), m = R - d + 1e-3; p.x += ex / d * m; p.z += ez / d * m; hx += ex / d; hz += ez / d; n++; bouge = true; } if (!bouge) break; } if (!n) return null; const l = Math.hypot(hx, hz) || 1; return { x: hx / l, z: hz / l }; }
  // comme « libre », mais seulement pour ce qui barre la route : murs, haies, maisons (ni arbres, ni poteaux)
  passe(x, z, r) { const L = this.G.get(Math.floor(x / this.c) * 8192 + Math.floor(z / this.c)); if (L) for (const i of L) { const s = this.S[i], dx = s[2] - s[0], dz = s[3] - s[1], l2 = dx * dx + dz * dz; if (l2 < 4 && s[4] < 1.6) continue; const u = l2 ? Math.min(1, Math.max(0, ((x - s[0]) * dx + (z - s[1]) * dz) / l2)) : 0; if (Math.hypot(x - s[0] - dx * u, z - s[1] - dz * u) < r + s[4]) return false; } return true; }
  libre(x, z, r) { const L = this.G.get(Math.floor(x / this.c) * 8192 + Math.floor(z / this.c)); if (L) for (const i of L) { const s = this.S[i], dx = s[2] - s[0], dz = s[3] - s[1], l2 = dx * dx + dz * dz, u = l2 ? Math.min(1, Math.max(0, ((x - s[0]) * dx + (z - s[1]) * dz) / l2)) : 0; if (Math.hypot(x - s[0] - dx * u, z - s[1] - dz * u) < r + s[4]) return false; } return true; }
}

// petits rubans posés sur le sol (lignes, bandes, vibreurs)
class Rubans {
  constructor(sol, scene) { this.sol = sol; this.scene = scene; this.G = new Map(); }
  quad(P, c, dy = 0.05) { const k = Math.floor(P[0][0] / 340) + ',' + Math.floor(P[0][1] / 340); let g = this.G.get(k); if (!g) this.G.set(k, g = { p: [], c: [], i: [] }); const n = g.p.length / 3; for (const [x, z] of P) { g.p.push(x, this.sol.at(x, z) + dy, z); g.c.push(c.r, c.g, c.b); } g.i.push(n, n + 2, n + 1, n, n + 3, n + 2); }
  // rectangle orienté : centre, demi-largeur (à droite), demi-longueur (devant), découpé pour épouser la pente
  bande(x, z, a, w, l, c, dy) { const s = Math.sin(a), k = Math.cos(a), n = Math.max(1, Math.ceil(l / 1.6)); for (let i = 0; i < n; i++) { const u0 = -l + 2 * l * i / n, u1 = -l + 2 * l * (i + 1) / n; this.quad([[x + k * w + s * u0, z - s * w + k * u0], [x + k * w + s * u1, z - s * w + k * u1], [x - k * w + s * u1, z + s * w + k * u1], [x - k * w + s * u0, z + s * w + k * u0]], c, dy); } }
  ligne(P, w, c, dy) { for (let i = 0; i < P.length - 1; i++) { const [x0, z0] = P[i], [x1, z1] = P[i + 1], l = Math.hypot(x1 - x0, z1 - z0); if (l > 0.05) this.bande((x0 + x1) / 2, (z0 + z1) / 2, Math.atan2(x1 - x0, z1 - z0), w, l / 2, c, dy); } }
  fini() { const m = decale(); m.defines = { NO_FADE: 1 }; for (const g of this.G.values()) { const b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.Float32BufferAttribute(g.p, 3)); b.setAttribute('normal', new THREE.Float32BufferAttribute(g.p.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3)); b.setAttribute('color', new THREE.Float32BufferAttribute(g.c, 3)); b.setIndex(g.i); const o = new THREE.Mesh(b, m); o.receiveShadow = true; o.renderOrder = 1.5; o.matrixAutoUpdate = false; this.scene.add(o); } }
}

export async function charge(avance) {
  const D = fetch(new URL('./data/carte.json', import.meta.url)).then((r) => r.json()); const L = [D, image('relief.png'), image('sol.png'), image('teinte.webp'), facades()]; L.forEach((p) => p.then(avance)); return Promise.all(L);
}

export async function construit(scene, R, [D, relief, solI, teinte, tf], pause, E) {
  if (E) degage(D, E);
  const W = { D, anim: [], murs: [] }, H = rng(951), pi = Math.PI; await pause();
  const sol = W.sol = new Sol(scene, D, relief, solI, teinte, R); await pause();
  // ---------- parcours ----------
  const fil = (a, ferme) => { const P = []; for (let i = 0; i < a.length; i += 2) P.push({ x: a[i] / 10, z: a[i + 1] / 10 }); const n = P.length; P.forEach((p, i) => { const q = P[ferme ? (i + 1) % n : Math.min(n - 1, i + 1)], o = P[ferme ? (i + n - 1) % n : Math.max(0, i - 1)]; p.a = Math.atan2(q.x - o.x, q.z - o.z); }); P.forEach((p, i) => { const q = P[ferme ? (i + 3) % n : Math.min(n - 1, i + 3)], o = P[ferme ? (i + n - 3) % n : Math.max(0, i - 3)]; p.v = Math.atan2(Math.sin(q.a - o.a), Math.cos(q.a - o.a)); }); P.ferme = ferme; return P; };
  W.circ = {}; for (const k in D.circ) { W.circ[k] = fil(D.circ[k][1], true); W.circ[k].w = D.circ[k][0] / 10; } W.trav = fil(D.trav, false); W.trav.w = 6;
  // couloir libre le long des parcours : ni clôture, ni arbre, ni voiture garée
  { const g = new Map(); for (const P of [...Object.values(W.circ), W.trav]) for (const p of P) { const k = Math.floor(p.x / 10) + ',' + Math.floor(p.z / 10); if (!g.has(k)) g.set(k, []); g.get(k).push(p, P.w / 2); } W.couloir = (x, z, m = 1) => { const i = Math.floor(x / 10), j = Math.floor(z / 10); for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const L = g.get(i + a + ',' + (j + b)); if (L) for (let q = 0; q < L.length; q += 2) if (Math.hypot(L[q].x - x, L[q].z - z) < L[q + 1] + m) return true; } return false; }; W.couloirS = (x1, z1, x2, z2, m) => { const n = Math.ceil(Math.hypot(x2 - x1, z2 - z1) / 1.5); for (let i = 0; i <= n; i++) if (W.couloir(x1 + (x2 - x1) * i / n, z1 + (z2 - z1) * i / n, m)) return true; return false; }; }
  W.zones = []; for (const [k, e, n, r] of [['cour', 644881, 6879629.5, 40], ['anneau', 647423, 6878222, 0]]) if (r) W.zones.push([(e - 646340) * 1.6, (6878960 - n) * 1.6, r]); lignes(sol); W.zones.push(...zones()); W.reserve = (x, z) => W.zones.some(([a, b, r]) => Math.hypot(x - a, z - b) < r);
  // ---------- bosses et tremplins : ils ne font qu’élever le sol en douceur, on peut toujours passer dessus ----------
  W.bosses = []; const bosse = (x, z) => { let h = 0; for (const b of W.bosses) { const dx = x - b.x, dz = z - b.z; if (dx * dx + dz * dz > 90) continue; const u = dx * b.s + dz * b.c, v = Math.abs(dx * b.c - dz * b.s); if (v > b.w + 0.5 || u < -b.l || u > b.l + 0.8) continue; const f = Math.min(1, Math.max(0, (u + b.l) / (2 * b.l))); h = Math.max(h, b.h * f * f * (1.6 - 0.6 * f) * (u > b.l ? 1 - (u - b.l) / 0.8 : 1) * Math.min(1, (b.w + 0.5 - v) * 2)); } return h; };
  W.y = (x, z) => sol.at(x, z) + (W.bosses.length ? bosse(x, z) : 0);
  W.mur = new Murs();
  // ---------- maisons ----------
  const mf = matiere(tf); batis(D, sol, scene, mf, W); W.relief = new Relief(scene, W.fiches, mf, Tas); W.bat = new Murs(); W.murs.forEach((m, i) => { W.mur.ajoute(m[0], m[1], m[2], m[3], m[4] || 0); if (i < W.nBat) W.bat.ajoute(...m, 0); }); await pause();
  if (E) { await pose(W, scene, E); await pause(); }
  // ---------- étangs ----------
  for (const [lv, a] of D.eau) { const P = []; for (let i = 0; i < a.length; i += 2) P.push(new THREE.Vector2(a[i] / 10, -a[i + 1] / 10)); const g = new THREE.ShapeGeometry(new THREE.Shape(P)); g.rotateX(-pi / 2); const w = makeWater(scene, sol, R, { geo: g, level: lv / 100, shallow: 0x5b7d55, deep: 0x16332c }); w.renderOrder = 3; g.computeBoundingSphere(); for (let i = 0; i < P.length; i++) { const p = P[i], q = P[(i + 1) % P.length]; W.mur.ajoute(p.x, -p.y, q.x, -q.y, 0.6); } }
  // ---------- arbres ----------
  const S = W.semis = new Semis(scene), HK = { chene1: 12.3, chene2: 10.6, chene3: 14.7, bouleau: 14.1, pommier: 6.9, sapin1: 14.4, sapin2: 10.7, peuplier: 16.9, buisson1: 2.6, buisson2: 2 }, coul = (v, a) => { const r = (v >> 10 & 31) / 31, g = (v >> 5 & 31) / 31, b = (v & 31) / 31, c = new THREE.Color().setRGB(r, g, b, THREE.SRGBColorSpace), l = c.r * 0.3 + c.g * 0.6 + c.b * 0.1 + 0.004, k = Math.min(1.35, Math.max(0.72, 0.62 + l * 5)); c.setRGB(Math.min(1.7, Math.max(0.55, (c.r / l) * 1.02)), 1, Math.min(1.1, Math.max(0.5, c.b / l * 1.05))); return c.lerp(new THREE.Color(0.92, 1, 0.95), 0.45).multiplyScalar(k * a * 0.84); };
  const T = {}, pan = [], A = D.arb; const met = (T, n, i) => { (T[n] ||= []).push(i); i.nom = n; };
  for (let i = 0; i < A.length; i += 5) { const x = A[i] / 10, z = A[i + 1] / 10, h = A[i + 2] / 10, e = A[i + 3], r = H(); if (W.couloir(x, z, 1.2) || W.reserve(x, z) || gene(x, z, sol.at(x, z) + h)) continue; const n = e === 1 ? (r < 0.6 ? 'sapin1' : 'sapin2') : e === 2 ? 'pommier' : e === 3 ? (r < 0.6 ? 'bouleau' : 'peuplier') : h > 26 ? (r < 0.6 ? 'chene3' : 'chene1') : r < 0.4 ? 'chene1' : r < 0.75 ? 'chene2' : 'chene3', s0 = h / HK[n], s = Math.min(s0, h > 24 ? 1.75 : 1.55), it = { x, z, y: sol.at(x, z) - 0.15, s, sy: Math.min(1.5, s0 / s), ry: H() * 6.28, c: coul(A[i + 4], 0.92 + H() * 0.2) }; met(T, n, it); pan.push(it); W.mur.ajoute(x, z, x, z, Math.min(0.75, 0.22 + h * 0.018)); }
  for (const n in T) S.ajoute(n, T[n], { h: HK[n] * 1.4 }); const B = {}, pb = [], b = D.bui; for (let i = 0; i < b.length; i += 3) { const x = b[i] / 10, z = b[i + 1] / 10, h = Math.max(1.2, b[i + 2] / 10 * 1.0), r = H(); if (W.couloir(x, z, 0.8) || W.reserve(x, z)) continue; const n = r < 0.6 ? 'buisson1' : 'buisson2', it = { x, z, y: sol.at(x, z) - 0.12, s: h / HK[n], sy: 1, ry: H() * 6.28, c: new THREE.Color(0.8 + H() * 0.5, 0.85 + H() * 0.3, 0.6 + H() * 0.4) }; met(B, n, it); pb.push(it); }
  for (const n in B) S.ajoute(n, B[n], { hi: 26, lo: 82, h: 5 }); await pause();
  await S.photos(R, Object.keys(HK)); S.panneaux(pan, { loin: 1900 }); S.panneaux(pb, { cote: 340, loin: 330, pres: 0.72 }); await pause();
  // ---------- voitures garées et lampadaires ----------
  const V = {}; for (const [x, z, a, c] of D.voi) { const X = x / 10, Z = z / 10, r = H(); if (W.couloir(X, Z, 2.8) || W.reserve(X, Z)) continue; const n = r < 0.34 ? 'citadine' : r < 0.46 ? 'berline' : r < 0.6 ? 'break' : r < 0.78 ? 'suv' : r < 0.87 ? 'monospace' : r < 0.95 ? 'ludospace' : 'fourgon', an = a / 1000 + (H() < 0.5 ? pi : 0), s = Math.sin(an), k = Math.cos(an), l = { citadine: 1.95, fourgon: 3.0 }[n] || 2.4; (V[n] ||= []).push({ x: X, z: Z, y: sol.at(X, Z), s: 1, ry: an, c: n === 'fourgon' ? GRIS[0] : GRIS[c] }); W.mur.ajoute(X - s * l, Z - k * l, X + s * l, Z + k * l, 1.35); }
  for (const n in V) S.ajoute(n, V[n], { hi: 30, lo: 230, h: 4, teinte: 'carros' });
  { const g1 = new THREE.CylinderGeometry(0.08, 0.14, 9.4, 7).translate(0, 4.7, 0), g2 = new THREE.CylinderGeometry(0.055, 0.07, 2.2, 6).rotateX(pi / 2).translate(0, 9.35, 1), g3 = new THREE.BoxGeometry(0.42, 0.16, 1).translate(0, 9.3, 2.3), g4 = new THREE.BoxGeometry(0.32, 0.03, 0.8).translate(0, 9.2, 2.3), met2 = new THREE.MeshStandardMaterial({ color: 0x59646c, roughness: 0.5, metalness: 0.5 }), lu = new THREE.MeshStandardMaterial({ color: 0xfff4da, emissive: 0xffe6b0, emissiveIntensity: 0.35 }), I = new THREE.Matrix4(), P = [g1, g2, g3].map((geo) => ({ geo, mat: 'lampe95', matiere: met2, matrix: I })); P.push({ geo: g4, mat: 'lampe95', matiere: lu, matrix: I });
    S.ajoute('lampe95', D.lam.filter(([x, z]) => !W.couloir(x / 10, z / 10, 0.5) && !W.reserve(x / 10, z / 10)).map(([x, z, a]) => { const X = x / 10, Z = z / 10; W.mur.ajoute(X, Z, X, Z, 0.15); return { x: X, z: Z, y: sol.at(X, Z), s: 1, ry: a / 1000 }; }), { P, L: P, hi: 60, lo: 260, h: 10, teinte: '' }); }
  // ---------- marquages ----------
  const Q = new Rubans(sol, scene), bl = new THREE.Color(0.62, 0.62, 0.6), ro = new THREE.Color(0.55, 0.03, 0.03), bv = new THREE.Color(0.7, 0.7, 0.68), no = new THREE.Color(0.03, 0.03, 0.035);
  for (const [x, z, a, w] of D.pas_) { const X = x / 10, Z = z / 10, an = a / 1000, n = Math.max(3, Math.floor(w / 10 / 1.6)), s = Math.sin(an), k = Math.cos(an); for (let i = 0; i < n; i++) { const o = (i - (n - 1) / 2) * 1.6; Q.bande(X + k * o, Z - s * o, an, 0.4, 2, bl); } }
  for (const [, f, a] of D.axes) if (f) { let r = 0; for (let i = 0; i + 3 < a.length; i += 2) { const x0 = a[i] / 10, z0 = a[i + 1] / 10, dx = a[i + 2] / 10 - x0, dz = a[i + 3] / 10 - z0, l = Math.hypot(dx, dz), an = Math.atan2(dx, dz); for (; r < l; r += 7.2) if (r > 1.2 && r < l - 1.2) Q.bande(x0 + dx * r / l, z0 + dz * r / l, an, 0.1, 1.2, bl); r -= l; } }
  for (const [P, t] of D.sport) { const p = []; for (let i = 0; i < P.length; i += 2) p.push([P[i] / 10, P[i + 1] / 10]); if (p.length !== 4 || !/tennis|basket|hand|multi|soccer|foot/.test(t)) continue; Q.ligne([...p, p[0]], 0.09, bl); const m = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], l1 = Math.hypot(p[1][0] - p[0][0], p[1][1] - p[0][1]), l2 = Math.hypot(p[2][0] - p[1][0], p[2][1] - p[1][1]); Q.ligne(l1 > l2 ? [m(p[0], p[1]), m(p[2], p[3])] : [m(p[1], p[2]), m(p[3], p[0])], 0.09, bl); const c = m(p[0], p[2]), C = []; for (let i = 0; i <= 20; i++) C.push([c[0] + Math.sin(i * pi / 10) * 2.6, c[1] + Math.cos(i * pi / 10) * 2.6]); Q.ligne(C, 0.09, bl); }
  // vibreurs dans les virages, damier de départ
  for (const k in W.circ) { const P = W.circ[k], n = P.length, w = P.w; const vif = P.map((p) => Math.abs(p.v) > 0.2); P.forEach((p, i) => { if (![-4, -3, -2, -1, 0, 1, 2, 3, 4].some((d) => vif[(i + d + n) % n])) return; const q = P[(i + 1) % n], a = Math.atan2(q.x - p.x, q.z - p.z), l = Math.hypot(q.x - p.x, q.z - p.z) / 2 + 0.05; for (const o of [-1, 1]) Q.bande((p.x + q.x) / 2 + Math.cos(a) * (w / 2 - 0.3) * o, (p.z + q.z) / 2 - Math.sin(a) * (w / 2 - 0.3) * o, a, 0.42, l, i % 2 ? ro : bv, 0.07); });
    const p = P[0]; for (let i = 0; i < 2; i++) for (let j = 0; j < 12; j++) { const o = (j - 5.5) * w / 12, u = i * 0.9; Q.bande(p.x + Math.cos(p.a) * o + Math.sin(p.a) * u, p.z - Math.sin(p.a) * o + Math.cos(p.a) * u, p.a, w / 24, 0.45, (i + j) % 2 ? bv : no, 0.08); } }
  Q.fini(); await pause();
  // ---------- voie ferrée et train ----------
  W.rails = D.rail.map((a) => { const P = []; for (let i = 0; i < a.length; i += 3) P.push(new THREE.Vector3(a[i] / 10, Math.max(a[i + 2] / 10, sol.at(a[i] / 10, a[i + 1] / 10)) + 0.25, a[i + 1] / 10)); return P; }); voie(W, scene); await pause(); train(W, scene);
  // plus rien ne sort de la carte
  W.lx = sol.lx - 70; W.lz = sol.lz - 70; W.borne = (p) => { const x = p.x, z = p.z; p.x = Math.min(W.lx, Math.max(-W.lx, x)); p.z = Math.min(W.lz, Math.max(-W.lz, z)); return p.x !== x || p.z !== z; };
  W.pousse = (p, r) => { const b = W.borne(p), h = W.mur.pousse(p, r); if (h) return h; return b ? { x: -Math.sign(p.x) * (Math.abs(p.x) >= W.lx ? 1 : 0), z: -Math.sign(p.z) * (Math.abs(p.z) >= W.lz ? 1 : 0) } : null; };
  // point de route le plus proche, avec sa direction
  W.route = (x, z) => { let bd = 1e9, r = { x, z, a: 0 }; for (const [, , a] of D.axes) for (let i = 0; i + 3 < a.length; i += 2) { const d = Math.hypot(a[i] / 10 - x, a[i + 1] / 10 - z); if (d < bd && Math.abs(a[i] / 10) < W.lx - 20 && Math.abs(a[i + 1] / 10) < W.lz - 20) { bd = d; r = { x: a[i] / 10, z: a[i + 1] / 10, a: Math.atan2(a[i + 2] - a[i], a[i + 3] - a[i + 1]) }; } } return r; };
  // endroit libre le plus proche (pour poser un kart sans jamais le coincer)
  W.place = (x, z, r = 1.9) => { for (let d = 0; d < 60; d += 1.2) for (let a = 0; a < 6.28; a += d ? 1.2 / d : 7) { const X = x + Math.sin(a) * d, Z = z + Math.cos(a) * d; if (W.mur.libre(X, Z, r)) return { x: X, z: Z }; } return { x, z }; };
  W.maj = (cam, fr) => { W.relief.maj(cam); W.ecole?.maj(cam); sol.maj(cam, fr); S.maj(cam, fr); for (const m of W.carres) { const s = m.geometry.boundingSphere; m.visible = s.center.distanceTo(cam.position) < 1500 + s.radius; } };
  return W;
}

function voie(W, scene) {
  const m = new THREE.MeshStandardMaterial({ roughness: 0.9, side: THREE.DoubleSide }); m.defines = { NO_FADE: 1 };
  m.onBeforeCompile = (sh) => { share(sh); sh.vertexShader = 'attribute vec2 aR; varying vec2 vR;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vR = aR;'); sh.fragmentShader = 'varying vec2 vR; float hh(vec2 p){ return fract(sin(dot(p, vec2(12.9, 78.2))) * 43758.5); }\n' + sh.fragmentShader.replace('#include <color_fragment>', `float d = length(vFogW - cameraPosition), lo = smoothstep(40., 160., d); vec3 bal = vec3(.17, .145, .125) * mix(.6 + .8 * hh(floor(vR * 7.)), 1., lo); float x = abs(vR.x); float tra = smoothstep(.2, .16, abs(fract(vR.y / .96) - .5) * .96) * step(x, 2.05); bal = mix(bal, vec3(.24, .225, .2), mix(tra, .35 * step(x, 2.05), lo)); float ra = smoothstep(.09, .05, abs(x - 1.17)); bal = mix(bal, vec3(.34, .32, .30), ra); if (x > 3.) bal = vec3(.30, .275, .24); diffuseColor.rgb = bal;`); };
  for (const P of W.rails) { if (P.length < 2) continue; const p = [], r = [], ix = [], X = [-2.9, -2.6, 2.6, 2.9]; let l = 0; P.forEach((q, i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)], d = Math.hypot(b.x - a.x, b.z - a.z) || 1, nx = -(b.z - a.z) / d, nz = (b.x - a.x) / d; if (i) l += q.distanceTo(P[i - 1]); X.forEach((o, j) => { const pont = q.y - W.sol.at(q.x, q.z) > 1.6; p.push(q.x + nx * o, j === 0 || j === 3 ? (pont ? q.y - 1.5 : W.sol.at(q.x + nx * o * 1.3, q.z + nz * o * 1.3) - 0.3) : q.y, q.z + nz * o); r.push(j === 0 ? -3.4 : j === 3 ? 3.4 : o, l); }); if (i) for (let j = 0; j < 3; j++) { const k = i * 4 + j; ix.push(k - 4, k - 3, k, k, k - 3, k + 1); } });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('aR', new THREE.Float32BufferAttribute(r, 2)); g.setIndex(ix); g.computeVertexNormals(); const o = new THREE.Mesh(g, m); o.receiveShadow = true; scene.add(o); }
}

// un train passe, ralentit et klaxonne si quelqu’un est sur la voie
function train(W, scene) {
  const P = W.rails.reduce((a, b) => (b.length > a.length ? b : a)), L = [0]; for (let i = 1; i < P.length; i++) L.push(L[i - 1] + P[i].distanceTo(P[i - 1])); const tot = L[L.length - 1]; if (tot < 200) return; const a = new THREE.Vector3(), b = new THREE.Vector3();
  const pt = (s, o) => { s = Math.min(tot - 0.01, Math.max(0, s)); let i = 0, j = L.length - 1; while (j - i > 1) { const m = i + j >> 1; if (L[m] <= s) i = m; else j = m; } return o.lerpVectors(P[i], P[j], (s - L[i]) / (L[j] - L[i])); };
  const lg = 30, N = 4, CE = [7, 34.6, 75, 102.6], DE = [4, 14, 14, 4], G = []; for (let i = 0; i < N; i++) { const g = place(i === 0 || i === N - 1 ? 'motrice' : 'rame', scene); g.rotation.order = 'YXZ'; G.push(g); } const T = W.train = { s: -40, v: 34, G, w: 6, sens: 1, joueur: null, klaxon: 0, lg };
  W.anim.push((dt) => {
    if (T.w > 0) { T.w -= dt; G.forEach((g) => { g.visible = false; }); return; } let vb = 34; T.pres = 1e9; if (T.joueur) for (let d = 0; d < 90; d += 4) { pt(T.sens > 0 ? T.s + d : tot - T.s - d, a); if (Math.hypot(a.x - T.joueur.x, a.z - T.joueur.z) < 5.5) { vb = d < 34 ? 0 : 12; T.klaxon = Math.max(T.klaxon, 0.01); break; } }
    T.v += (vb - T.v) * Math.min(1, dt * (vb < T.v ? 3.2 : 0.8)); T.s += T.v * dt; if (T.s - 110 > tot + 10) { T.s = -10; T.w = 14; T.sens *= -1; return; }
    G.forEach((g, i) => { const c = T.s - CE[i], e = DE[i], u = (k) => (T.sens > 0 ? k : tot - k); g.visible = c > 21 && c < tot - 21; if (!g.visible) return; pt(u(c + e), a); pt(u(c - e), b); g.position.addVectors(a, b).multiplyScalar(0.5); g.rotation.y = Math.atan2(a.x - b.x, a.z - b.z) + (i === N - 1 ? Math.PI : 0); g.rotation.x = -Math.atan2(a.y - b.y, Math.hypot(a.x - b.x, a.z - b.z)) * (i === N - 1 ? -1 : 1); if (T.joueur) T.pres = Math.min(T.pres, g.position.distanceTo(T.joueur)); });
  });
}
void material; void tinted;
