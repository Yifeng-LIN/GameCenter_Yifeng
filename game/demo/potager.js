// « Le Potager de Bleuet » : de la graine à la récolte, en six missions où l’on court, arrose, mesure, chasse et croise.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { petitMonde, etiquette } from '../js/petit.js';
import { place, scatter, batch } from '../js/gfx/flora.js';
import { Land, Grass, makeRoad, noise, fbm, smooth } from '../js/gfx/land.js';
import '../js/gfx/town.js'; // matières des bâtiments et des objets
import { matTex } from '../js/gfx/shared.js';
import { makeNPC } from '../js/npc.js';
import { DEFIS } from './defis.js';

const G = await petitMonde({ id: 'potager', nom: 'Le Potager de Bleuet', k: 1, dist: 15, vise: 3.7, ombre: 40, kits: ['nature', 'ville', 'lieux'] });
const { scene, camera, R, U, ducks } = G, V3 = (x, z) => new THREE.Vector3(x, 0, z), alea = ((s) => () => { s = (s * 16807) % 2147483647; return s / 2147483647; })(77);
const std = (color, roughness = 0.8, o = {}) => new THREE.MeshStandardMaterial({ color, roughness, ...o }), verni = (color, o = {}) => new THREE.MeshPhysicalMaterial({ color, roughness: 0.42, clearcoat: 0.5, clearcoatRoughness: 0.3, ...o });
const ajoute = (g, geo, mat, x = 0, y = 0, z = 0, s = 1) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); if (Array.isArray(s)) m.scale.set(...s); else m.scale.setScalar(s); m.castShadow = m.receiveShadow = true; g.add(m); return m; };

// ---------------- Le terrain ----------------
// quatre carrés de terre autour d’une allée en croix
const LIT = { semis: { x: -15, z: 11, w: 17, d: 11 }, soleil: { x: 15, z: 11, w: 17, d: 11 }, salade: { x: -15, z: -11, w: 17, d: 11 }, courge: { x: 15, z: -11, w: 17, d: 11 } }, LITS = Object.values(LIT), HAUT = 0.42;
const dansLit = (x, z, m = 0) => LITS.find((l) => Math.abs(x - l.x) < l.w / 2 + m && Math.abs(z - l.z) < l.d / 2 + m);
const droite = (a, b) => { const L = [], n = Math.ceil(a.distanceTo(b)); for (let i = 0; i <= n; i++) L.push(new THREE.Vector3().lerpVectors(a, b, i / n)); return L; };
const allee = droite(V3(0, 44), V3(0, -27)), travers = droite(V3(-30, 0), V3(30, 0));
const cA = new THREE.Color();
const land = new Land(scene, {
  cx: 0, cz: 0, half: 96, step: 1.5, far: 900, roads: [allee, travers], roadW: 2.6, keep: [[0, 0, 40], [0, -34, 20]],
  height(x, z, clear) { const d = Math.hypot(x, z), loin = smooth(110, 420, d); return smooth(4, 40, clear) * (fbm(x * 0.018 + 3, z * 0.018 + 8, 4) * 13 - 3.4) + loin * (22 + fbm(x * 0.006, z * 0.006, 4) * 130 * smooth(180, 620, d)) * (1 - smooth(620, 880, d)); },
  color(x, z, h, ny, clear, road, o) {
    const n1 = fbm(x * 0.021 + 40, z * 0.021, 3), n2 = noise(x * 0.13, z * 0.13), c = o.c, d = Math.hypot(x, z);
    c.setRGB(0.095, 0.225, 0.04).lerp(cA.setRGB(0.205, 0.305, 0.05), smooth(0.38, 0.66, n1)).lerp(cA.setRGB(0.05, 0.17, 0.042), smooth(0.52, 0.3, n1) * 0.7).multiplyScalar(0.88 + n2 * 0.24);
    const dirt = (1 - smooth(0.1, 1.5 + n2 * 1.6, road)) * 0.85; c.lerp(cA.setRGB(0.3, 0.215, 0.125), dirt);
    const champ = smooth(120, 190, d) * smooth(0.5, 0.56, noise(x * 0.012 + 5, z * 0.012 + 9)); c.lerp(cA.setRGB(0.46, 0.36, 0.09), champ * 0.8 * smooth(420, 300, d));
    const roc = smooth(60, 100, h + n1 * 40); c.lerp(cA.setRGB(0.3, 0.285, 0.27), roc); const neige = smooth(98, 124, h + n2 * 22); c.lerp(cA.setRGB(0.86, 0.9, 0.96), neige);
    o.m[1] = dirt * 0.7; o.m[2] = roc * (1 - neige * 0.7); o.g = Math.min(road - 0.4 - n2 * 0.5, dansLit(x, z, 0.9) ? -1 : 5, roc > 0.3 ? -1 : 5); o.flower = smooth(0.45, 0.7, fbm(x * 0.045 + 9, z * 0.045 + 70, 2)) * 0.9 + 0.06;
  },
});
const pave = new THREE.MeshStandardMaterial({ color: 0xfff2dd, roughness: 0.86, ...matTex('pave', 1, 1.1) }), pierres = [];
pierres.push(...makeRoad(scene, allee, 2.4, pave, land, { y: 0.06, skip: (x, z) => Math.abs(z) < 3 && Math.abs(x) < 4 }).stones, ...makeRoad(scene, travers, 2.2, pave, land, { y: 0.05, skip: (x) => Math.abs(x) < 3 }).stones);
scatter(scene, 'bordure', pierres.map(([x, y, z, ry, s]) => ({ x, y: y - 0.05, z, ry, s })), { near: 60, far: 160, tint: false });
const grass = new Grass(scene); grass.use(land); { const q0 = R.onQuality, q = (v) => { q0(v); grass.setQuality(v); }; q(R.quality); R.onQuality = q; } G.anim.push(() => grass.update(camera, ducks));

// carrés surélevés : planches et terre bosselée
const bois = std(0x9a6a3e, 0.85, matTex('bois', 1, 1)), terre = std(0xffffff, 1, { vertexColors: true, ...matTex('sable', 1, 1.6) });
for (const l of LITS) {
  const g = new THREE.Group(); g.position.set(l.x, 0, l.z); scene.add(g);
  for (const [w, d, x, z] of [[l.w + 0.5, 0.28, 0, l.d / 2], [l.w + 0.5, 0.28, 0, -l.d / 2], [0.28, l.d, l.w / 2, 0], [0.28, l.d, -l.w / 2, 0]]) ajoute(g, new THREE.BoxGeometry(w, 0.62, d), bois, x, 0.3, z);
  for (const x of [-1, 1]) for (const z of [-1, 1]) ajoute(g, new THREE.BoxGeometry(0.42, 0.8, 0.42), bois, x * l.w / 2, 0.38, z * l.d / 2);
  const p = new THREE.PlaneGeometry(l.w, l.d, 50, 34); p.rotateX(-Math.PI / 2); const a = p.attributes.position, uv = p.attributes.uv, c = new Float32Array(a.count * 3);
  for (let i = 0; i < a.count; i++) { const x = a.getX(i), z = a.getZ(i), s = Math.sin(z * 2.28), n = noise(x * 1.3 + l.x, z * 1.3); a.setY(i, HAUT + s * 0.09 + n * 0.1); uv.setXY(i, x / 4, z / 4); const k = 0.62 + s * 0.12 + n * 0.3; c.set([0.3 * k, 0.17 * k, 0.095 * k], i * 3); }
  p.setAttribute('color', new THREE.BufferAttribute(c, 3)); p.computeVertexNormals(); ajoute(g, p, terre).castShadow = false;
}
G.sol = (x, z) => (dansLit(x, z, -0.1) ? HAUT : Math.max(0, land.at(x, z)) + 0.08);

// ---------------- Le décor ----------------
const S = G.solides, solide = (x, z, r) => S.push({ x, z, r });
const pose = (n, x, z, o = {}, r = 0) => { const g = place(n, scene, x, land.at(x, z), z, o); if (r) solide(x, z, r); return g; };
pose('grange', -27, -36, { ry: 0.5, s: 1.15 }); solide(-27, -36, 9); pose('moulin', 24, -40, { ry: -0.35, s: 1.25 }, 4.4);
const ailes = place('ailes', scene, 24 - Math.sin(0.35) * 4.6, 15.2, -40 + Math.cos(0.35) * 4.6, { ry: -0.35, s: 1.05 }), pales = ailes.children[0]; G.anim.push((dt) => { pales.rotation.z += dt * 0.55; });
for (const [x, z, y] of [[-15, -29, 0], [-12.6, -30, 0], [-14, -29.6, 2.1]]) { const f = pose('foin', x, z, { ry: x, s: 1.1 }); f.position.y += y; if (!y) solide(x, z, 1.3); }
pose('brouette', 9, 21, { ry: 0.5, s: 1.1 }, 1.4); pose('banc', -9, 24, { ry: 2.6, s: 1.2 }, 1.3); pose('ruche', 30, 20, { ry: -1.2, s: 1.15 }, 1.2); pose('ruche', 33.5, 17.5, { ry: -1, s: 1.05 }, 1.1);
const marche = V3(0, -30); pose('table', -1.8, -31.5, { s: 1.25 }, 1.5); pose('table', 2, -31.5, { s: 1.25 }, 1.5); pose('caisse', 6, -31, { s: 1.5, ry: 0.3 }, 1); pose('caisse', 7.6, -30, { s: 1.4, ry: 0.9 }, 1); pose('jardiniere', -7, -30.5, { s: 1.4 }, 1.4);
pose('lampadaire', -4.6, 21, {}, 0.4); pose('lampadaire', 4.6, -20, {}, 0.4);
const EAU = V3(-3.6, 1.2); // le point d’eau, au croisement des allées
for (const [x, z] of [[-6.2, 3.7], [-7.8, 3.5]]) { pose('tonneau', x, z, { s: 1.9 }, 1.1); const e = ajoute(scene, new THREE.CylinderGeometry(0.8, 0.8, 0.05, 24), verni(0x4aa8d8, { roughness: 0.05 }), x, 2.36, z); e.castShadow = false; } EAU.set(-6.6, 0, 1.2);
// clôture tout autour, avec l’entrée au sud
{ const L = [], X = 39, Z0 = -48, Z1 = 33; for (let x = -X; x < X; x += 4) { L.push([x + 2, Z0, 0]); if (Math.abs(x + 2) > 4) L.push([x + 2, Z1, 0]); } for (let z = Z0; z < Z1; z += 4) { L.push([-X, z + 2, Math.PI / 2]); L.push([X, z + 2, Math.PI / 2]); } batch('cloture', scene, L.map(([x, z, ry]) => ({ x, y: land.at(x, z), z, ry, s: 1 }))); G.mur = (p, r) => { p.x = Math.max(-X + r, Math.min(X - r, p.x)); p.z = Math.max(Z0 + r, Math.min(Z1 + 6 - r, p.z)); if (p.z > Z1 - r && Math.abs(p.x) > 5 - r) p.z = Z1 - r; }; }
// vergers, haies et bois
{
  const T = {}, put = (n, x, z, s, c) => (T[n] ||= []).push({ x, y: land.at(x, z) - 0.1, z, s, ry: alea() * 6.3, c: new THREE.Color().setHSL(...c) }), pris = [];
  for (const [x, z] of [[-34, 26], [-34, 14], [-34, 2], [-34, -12], [34, -6], [34, -20], [34, 4], [-22, 27], [22, 28]]) { put('pommier', x, z, 0.95 + alea() * 0.2, [0.27, 0.42, 0.34]); solide(x, z, 0.9); pris.push([x, z]); }
  let n = 0; for (let i = 0; i < 6000 && n < 330; i++) { const x = alea() * 340 - 170, z = alea() * 340 - 170, d = Math.hypot(x, z); if ((Math.abs(x) < 47 && z > -56 && z < 62) || land.at(x, z) > 30 || (Math.abs(x) < 7 && z > 0) || pris.some(([a, b]) => (a - x) ** 2 + (b - z) ** 2 < 30)) continue; if (noise(x * 0.03, z * 0.03) < 0.47 && alea() < 0.85) continue; pris.push([x, z]); n++; const k = alea(); put(k < 0.3 ? 'chene1' : k < 0.5 ? 'chene2' : k < 0.65 ? 'chene3' : k < 0.8 ? 'bouleau' : 'peuplier', x, z, 0.85 + alea() * 0.45, [0.25 + alea() * 0.07, 0.42, 0.24 + alea() * 0.1]); void d; }
  for (let i = 0; i < 150; i++) { const a = alea() * 6.3, d = 46 + alea() * 40, x = Math.cos(a) * d, z = Math.sin(a) * d; if (Math.abs(x) < 7 && z > 0) continue; if (Math.abs(x) < 42 && z > -51 && z < 37) continue; put(alea() < 0.6 ? 'buisson1' : 'buisson2', x, z, 0.7 + alea() * 0.7, [0.26 + alea() * 0.06, 0.45, 0.24 + alea() * 0.08]); }
  for (const n in T) scatter(scene, n, T[n]);
}

// ---------------- Les légumes ----------------
const FEUILLE = std(0x4f9a35, 0.75, { side: THREE.DoubleSide }), TIGE = std(0x5f9a3c, 0.8), SALADE = std(0x86c440, 0.7, { side: THREE.DoubleSide }), TUTEUR = std(0xb98a55, 0.9), ROUGE = verni(0xe5281f), VERT = verni(0x8fbf4a), ORANGE = verni(0xf07a12, { clearcoat: 0.3 }), VERTC = verni(0x6f9a3a, { clearcoat: 0.3 }), PETALE = std(0xffc21a, 0.65, { side: THREE.DoubleSide }), COEUR = std(0x5a3416, 1);
// une feuille courbée : longueur, largeur, retombée
function feuille(L, W, tombe, creux = 0.25) { const g = new THREE.PlaneGeometry(1, 1, 4, 7), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const u = p.getX(i) * 2, v = p.getY(i) + 0.5, w = Math.sin(Math.PI * Math.pow(v, 0.75)) * W * 0.5 + 0.01; p.setXYZ(i, u * w, v * L * (1 - tombe * v * 0.4) * 0.75 + Math.abs(u) * w * creux - tombe * v * v * L * 0.35, v * L * 0.75); } g.computeVertexNormals(); return g; }
const tourne = (g, ry, y = 0, rx = 0) => { const h = g.clone(); if (rx) h.rotateX(rx); h.rotateY(ry); h.translate(0, y, 0); return h; };
const geoTomate = (() => { const f = feuille(1.25, 0.62, 0.9), L = []; for (let i = 0; i < 15; i++) L.push(tourne(f, i * 2.4, 0.4 + i * 0.2, -0.1)); return mergeGeometries(L); })();
const geoSalade = (() => { const L = []; for (let i = 0; i < 26; i++) { const k = i / 26, f = feuille(1.25 - k * 0.55, 1.0 - k * 0.35, 0.8 - k * 1.1, 0.35); L.push(tourne(f, i * 2.4, 0.03 + k * 0.12, -k * 0.75)); } return mergeGeometries(L); })();
const geoCourge = (() => { const g = new THREE.SphereGeometry(1, 40, 24), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(z, x), k = 1 - 0.09 * Math.pow(Math.abs(Math.cos(a * 5)), 0.6) * Math.sqrt(Math.max(0, 1 - y * y)), h = Math.sqrt(x * x + z * z); p.setXYZ(i, x * k, y * 0.76 - Math.exp(-h * h * 9) * 0.2 * Math.sign(y), z * k); } g.computeVertexNormals(); return g; })();
const geoPieds = (() => { const f = feuille(1.6, 1.5, 0.9), L = []; for (let i = 0; i < 7; i++) { const a = i * 0.9 + 0.3, h = tourne(f, a, 0.15 + (i % 3) * 0.12); h.translate(Math.sin(a) * 0.7, 0, Math.cos(a) * 0.7); L.push(h); } return mergeGeometries(L); })();
const geoPetales = (() => { const L = []; for (let c = 0; c < 2; c++) for (let i = 0; i < 17; i++) { const f = feuille(0.95 - c * 0.12, 0.34, 0.25, 0.15); f.rotateX(1.15 - c * 0.2); const h = f.clone(); h.translate(0, 0, 0.42); h.rotateY((i + c * 0.5) / 17 * 6.283); L.push(h); } return mergeGeometries(L); })();
const boule = new THREE.SphereGeometry(1, 20, 14), baton = new THREE.CylinderGeometry(1, 1, 1, 9); baton.translate(0, 0.5, 0);
function tomate(x, z, mur) { const g = new THREE.Group(); g.position.set(x, HAUT, z); g.rotation.y = alea() * 6; ajoute(g, baton, TUTEUR, 0.12, 0, 0, [0.06, 4.2, 0.06]); ajoute(g, baton, TIGE, 0, 0, 0, [0.07, 3.4, 0.07]); ajoute(g, geoTomate, FEUILLE); g.fruits = []; for (let i = 0; i < 5; i++) { const a = i * 2.2, m = ajoute(g, boule, mur ? ROUGE : VERT, Math.cos(a) * 0.62, 0.9 + i * 0.46, Math.sin(a) * 0.62, 0.3); g.fruits.push(m); } scene.add(g); return g; }
function salade(x, z, s = 1.3) { const g = new THREE.Group(); g.position.set(x, HAUT - 0.03, z); g.rotation.y = alea() * 6; ajoute(g, geoSalade, SALADE, 0, 0, 0, s); scene.add(g); return g; }
function courge(x, z, r, mat = ORANGE) { const g = new THREE.Group(); g.position.set(x, HAUT, z); g.rotation.y = alea() * 6; ajoute(g, geoPieds, FEUILLE, -r * 0.7, 0, -r * 0.5, 0.95); const c = new THREE.Group(); ajoute(c, geoCourge, mat, 0, 0.7, 0); const t = ajoute(c, baton, TIGE, 0, 1.2, 0, [0.12, 0.5, 0.12]); t.rotation.z = 0.3; c.scale.setScalar(r); g.add(c); g.fruit = c; scene.add(g); return g; }
function tournesol(x, z, h) { const g = new THREE.Group(); g.position.set(x, HAUT, z); const t = ajoute(g, baton, TIGE, 0, 0, 0, [0.1, 1, 0.1]), F = new THREE.Group(), f = feuille(1.5, 1.05, 0.9); for (let i = 0; i < 6; i++) { const m = ajoute(F, f, FEUILLE, 0, (i + 1) / 7.5, 0); m.rotation.y = i * 2.3; m.userData.k = i; } const tete = new THREE.Group(); ajoute(tete, geoPetales, PETALE); ajoute(tete, boule, COEUR, 0, 0.02, 0, [0.52, 0.16, 0.52]); tete.rotation.x = 1.15; g.add(F, tete); scene.add(g); g.taille = (H) => { g.h = H; t.scale.y = H; F.children.forEach((m) => { m.position.y = H * (m.userData.k + 1) / 7.5; m.scale.setScalar(0.55 + H * 0.09); }); tete.position.y = H; tete.scale.setScalar(0.55 + H * 0.12); }; g.taille(h); G.anim.push((dt, tt) => { g.rotation.z = Math.sin(tt * 1.1 + x) * 0.02; tete.rotation.z = Math.sin(tt * 0.9 + x) * 0.06; }); return g; }

const CM = 0.036; // 1 cm de tournesol à l’écran
const XS = [8.7, 12.6, 16.5, 20.8], soleils = [62, 104, 138, 26].map((cm, i) => tournesol(XS[i], 10.2, cm * CM)), seauM = verni(0xd4452f), eauM = verni(0x55b4e4, { roughness: 0.06 });
const seau = (() => { const L = new THREE.CylinderGeometry(0.42, 0.32, 0.62, 18, 1, true), o = new THREE.TorusGeometry(0.42, 0.035, 6, 20); o.rotateX(Math.PI / 2); o.translate(0, 0.31, 0); return mergeGeometries([L, o]); })(); seauM.side = THREE.DoubleSide;
const seaux = (i, n) => { for (let k = 0; k < n; k++) { const x = XS[i] - (n - 1) * 0.45 + k * 0.9, z = 13.2 + (k % 2) * 0.3; ajoute(scene, seau, seauM, x, HAUT + 0.38, z); ajoute(scene, boule, eauM, x, HAUT + 0.55, z, [0.38, 0.03, 0.38]).castShadow = false; } }; [1, 2, 3].forEach((n, i) => seaux(i, n));
const salades = []; for (let j = 0; j < 3; j++) for (let i = 0; i < 6; i++) salades.push(salade(-22 + i * 2.8, -14.2 + j * 3.2, 1.15 + alea() * 0.35));
const courges = [[9, -13, 0.8, VERTC], [12.4, -9, 0.7, ORANGE], [16, -13.4, 0.95, VERTC], [20.6, -9.4, 0.75, ORANGE], [21, -14, 0.65, VERTC]].map((a) => courge(...a)); let geante = null;
const TROUS = [-20.5, -16.8, -13.1, -9.4].map((x) => V3(x, 11)), pieds = TROUS.map((p) => { const g = tomate(p.x, p.z, false); g.visible = false; g.fruits.forEach((f) => { f.visible = false; }); g.etat = 0; g.eau = 0; return g; });
const trous = TROUS.map((p) => { const g = new THREE.Group(); g.position.set(p.x, HAUT + 0.06, p.z); ajoute(g, new THREE.TorusGeometry(0.62, 0.22, 8, 22), std(0x4a2c18, 1), 0, 0.05, 0).rotation.x = -Math.PI / 2; const c = ajoute(g, new THREE.CircleGeometry(0.6, 22), std(0x1d110a, 1), 0, 0.04, 0); c.rotation.x = -Math.PI / 2; c.castShadow = false; scene.add(g); return g; });
const MONTE = [0.02, 0.42, 1]; G.anim.push((dt) => { for (const p of pieds) { const v = MONTE[p.etat] ?? 1; p.g0 = (p.g0 ?? v) + (v - (p.g0 ?? v)) * Math.min(1, dt * 2.2); p.scale.setScalar(Math.max(0.02, p.g0)); p.visible = p.etat > 0; } });

// ---------------- Les voisins ----------------
const gens = [];
function voisin(kind, x, z, face) { const n = makeNPC(kind); n.scale.multiplyScalar(1.12); n.position.set(x, G.sol(x, z), z); n.rotation.y = face; scene.add(n); solide(x, z, 1.1); const p = { n, x, z, veut: false, content: 0, devant: V3(x + Math.sin(face) * 3.6, z + Math.cos(face) * 3.6) }; gens.push(p); return p; }
const lili = voisin('rabbit', -13, 3.2, 1.2), biquette = voisin('goat', 7, 3.6, -0.6), groin = voisin('pig', 7.2, -4, -2.4), chef = voisin('bear', 0, -34, 0), taupe = voisin('fox', -7.6, -4, 2.4);
G.anim.push((dt, t) => { const p0 = ducks[0].pos; for (const p of gens) { const d = Math.hypot(p.x - camera.position.x, p.z - camera.position.z); if (d > 70) continue; p.content -= dt; p.n.userData.tick(dt, t + p.x, p.veut, { duck: Math.hypot(p0.x - p.x, p0.z - p.z) < 9 ? p0 : null, cam: d, solved: p.content > 0 }); } });

// ---------------- Outils communs ----------------
const eclats = []; const perle = new THREE.SphereGeometry(0.13, 8, 6), pluieM = new THREE.MeshBasicMaterial({ color: 0xbfe6ff, transparent: true, opacity: 0.75, depthWrite: false }), im = new THREE.InstancedMesh(perle, new THREE.MeshStandardMaterial({ roughness: 0.3 }), 90); im.frustumCulled = false; im.setColorAt(0, new THREE.Color(1, 1, 1)); scene.add(im);
function eclat(x, y, z, c, n = 12, v = 4) { for (let i = 0; i < n; i++) { const a = i / n * 6.283 + Math.random(), s = v * (0.5 + Math.random()); eclats.push({ x, y, z, vx: Math.cos(a) * s, vy: v + Math.random() * v, vz: Math.sin(a) * s, t: 0.8, c: new THREE.Color(c), s: 0.8 + Math.random() }); } if (eclats.length > 90) eclats.splice(0, eclats.length - 90); }
{ const M = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), s = new THREE.Vector3(); G.anim.push((dt) => { for (let i = eclats.length - 1; i >= 0; i--) { const e = eclats[i]; e.t -= dt; e.vy -= 14 * dt; e.x += e.vx * dt; e.y += e.vy * dt; e.z += e.vz * dt; if (e.t <= 0 || e.y < 0) eclats.splice(i, 1); } im.count = eclats.length; im.visible = im.count > 0; eclats.forEach((e, i) => { im.setMatrixAt(i, M.compose(p.set(e.x, e.y, e.z), q, s.setScalar(e.s * Math.min(1, e.t * 3)))); im.setColorAt(i, e.c); }); im.instanceMatrix.needsUpdate = true; im.instanceColor.needsUpdate = true; }); }
// jauge d’eau au-dessus d’une plante, avec sa zone verte
function jauge() { const c = document.createElement('canvas'); c.width = 256; c.height = 72; const g = c.getContext('2d'), t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false, toneMapped: false })); s.scale.set(4.2, 1.18, 1); s.renderOrder = 5; scene.add(s); let vu = -1; s.val = (v) => { if (Math.abs(v - vu) < 0.004) return; vu = v; g.clearRect(0, 0, 256, 72); g.fillStyle = '#fffffff5'; g.beginPath(); g.roundRect(2, 8, 252, 56, 28); g.fill(); g.fillStyle = '#d9e2ea'; g.beginPath(); g.roundRect(14, 20, 228, 32, 16); g.fill(); g.fillStyle = '#7ed957'; g.fillRect(14 + 228 * 0.68, 20, 228 * 0.24, 32); g.fillStyle = v > 0.92 ? '#e5392b' : '#2f9be8'; g.beginPath(); g.roundRect(14, 26, Math.max(20, 228 * Math.min(1, v)), 20, 10); g.fill(); t.needsUpdate = true; }; return s; }
const jauges = pieds.map((p, i) => { const j = jauge(); j.position.set(TROUS[i].x, 4, TROUS[i].z); j.visible = false; return j; });
// l’arrosoir, porté par Bleuet
const arrosoir = new THREE.Group(); { const m = verni(0x2fa36b, { side: THREE.DoubleSide }); ajoute(arrosoir, new THREE.CylinderGeometry(0.5, 0.58, 0.9, 22), m); const b = ajoute(arrosoir, new THREE.CylinderGeometry(0.08, 0.13, 1.1, 12), m, 0, 0.12, 0.85); b.rotation.x = 0.95; const p = ajoute(arrosoir, new THREE.CylinderGeometry(0.24, 0.1, 0.18, 14), m, 0, 0.47, 1.32); p.rotation.x = 0.95; ajoute(arrosoir, new THREE.TorusGeometry(0.42, 0.07, 8, 20, Math.PI), m, 0, 0.45, 0).rotation.y = Math.PI / 2; arrosoir.position.y = 4.35; arrosoir.visible = false; ducks[0].model.add(arrosoir); }
const panier = place('panier', ducks[0].model, 0, 3.75, -0.1, { s: 0.8 }); panier.visible = false; const contenu = new THREE.Group(); panier.add(contenu);
const dist = (p) => Math.hypot(ducks[0].pos.x - p.x, ducks[0].pos.z - p.z);
const compte = (n, t) => { if (document.body.classList.contains('clean')) G.toast(`${n} / ${t}`, 900); }; // téléphone : le but est rangé, on montre juste le compte
let actif = null; G.anim.push((dt, t) => { if (actif && G.etat === 'jeu') actif(dt, t); });

// ---------------- 1 · Semer ----------------
function semer(f) {
  const reste = TROUS.map((_, i) => i).filter((i) => !pieds[i].etat); G.but(`🌱 Sème une graine de tomate dans chaque trou (<b>${4 - reste.length} / 4</b>).`);
  if (!reste.length) { G.cibles = []; G.dit('Mme Lili', 'Parfait ! Elles vont avoir soif, maintenant.', 3200); f(); return; }
  G.cibles = reste.map((i) => ({ pos: TROUS[i], r: 3, label: '🌱 Semer', act: () => { pieds[i].etat = 1; trous[i].visible = false; G.garde({ pieds: pieds.map((p) => p.etat) }); eclat(TROUS[i].x, HAUT + 0.4, TROUS[i].z, 0x6b4327, 14, 3.4); G.sfx.good(); ducks[0].jump(); semer(f); } }));
}
// ---------------- 2 · Arroser, juste ce qu’il faut ----------------
let eau = 0, goutte = 0; const PORTEE = 3.3;
function arroser(f) {
  const maj = () => {
    const n = pieds.filter((p) => p.etat > 1).length; if (n) G.garde({ pieds: pieds.map((p) => p.etat) }); G.but(`💧 Arrose les tomates : arrête-toi dans la <b>zone verte</b> (<b>${n} / 4</b>).${eau > 0.05 ? '' : ' Remplis l’arrosoir au tonneau.'}`);
    if (n === 4) { actif = null; arrosoir.visible = false; jauges.forEach((j) => { j.visible = false; }); G.cibles = []; G.sfx.win(); G.dit('Mme Lili', 'Ni trop, ni trop peu : regarde-les pousser !', 3600); f(); return; }
    G.cibles = eau > 0.05 ? pieds.map((p, i) => ({ p, i })).filter((o) => o.p.etat === 1).map(({ p, i }) => ({ pos: TROUS[i], r: PORTEE, auto: true, label: '💧 Ça coule ! Recule dans le vert', act: () => {}, essai: () => { p.etat = 2; eau -= 0.8; maj(); } })) : [{ pos: EAU, label: '💧 Remplir l’arrosoir', act: () => { eau = 2; arrosoir.visible = true; eclat(EAU.x, 2.6, EAU.z + 2, 0x7fd0ff, 16, 4); G.sfx.good(); maj(); } }];
  };
  eau = 0; pieds.forEach((p) => { p.eau = 0; }); maj();
  actif = (dt, t) => {
    let coule = null; if (eau > 0) pieds.forEach((p, i) => { if (p.etat === 1 && dist(TROUS[i]) < PORTEE && (!coule || dist(TROUS[i]) < dist(TROUS[coule.i]))) coule = { p, i }; });
    pieds.forEach((p, i) => { const j = jauges[i]; j.visible = p.etat === 1 && j.position.distanceTo(camera.position) > 8; j.val(p.eau); j.position.y = 3.6 + Math.sin(t * 2 + i) * 0.12; if (p.etat !== 1 || (coule && coule.p === p)) return; if (p.eau >= 0.68 && p.eau <= 0.92) { p.etat = 2; eclat(TROUS[i].x, 2, TROUS[i].z, 0x7ed957, 18, 5); G.sfx.good(); maj(); } });
    arrosoir.rotation.x += ((coule ? 0.75 : 0) - arrosoir.rotation.x) * Math.min(1, dt * 9); if (!coule) return;
    const { p, i } = coule; p.eau += dt * 0.42; eau -= dt * 0.42; goutte -= dt; if (goutte < 0) { goutte = 0.05; const a = ducks[0].pos, q = TROUS[i]; eclats.push({ x: a.x + (q.x - a.x) * 0.3, y: 4.6, z: a.z + (q.z - a.z) * 0.3, vx: (q.x - a.x) * 1.1 + Math.random() - 0.5, vy: 1, vz: (q.z - a.z) * 1.1 + Math.random() - 0.5, t: 0.75, c: new THREE.Color(0x6cc4f5), s: 1 }); }
    if (p.eau > 1) { p.eau = 0.3; G.sfx.bad(); eclat(TROUS[i].x, 1, TROUS[i].z, 0x7a5a3a, 20, 5); G.toast('Trop d’eau ! Les racines se noient. Recule un peu plus tôt.'); }
    if (eau <= 0) { eau = 0; G.toast('L’arrosoir est vide.'); maj(); }
  };
}
// ---------------- 3 · Mesurer ----------------
const TAILLES = [62, 104, 138], mesures = [];
const note = (i) => { const s = etiquette(`${i + 1} seau${i ? 'x' : ''} : ${TAILLES[i]} cm`, { w: 4.6, bord: '#7ed957' }); s.position.set(XS[i], HAUT + TAILLES[i] * CM + 1.7, 10.2); scene.add(s); mesures[i] = s; };
function mesurer(f) {
  const reste = [0, 1, 2].filter((i) => !mesures[i]); G.but(reste.length ? `📏 Mesure les tournesols de Mme Biquette (<b>${3 - reste.length} / 3</b>) : combien de seaux d’eau, quelle taille ?` : '🌻 Le quatrième va recevoir <b>5 seaux</b>. Aide Mme Biquette à deviner sa taille !');
  G.cibles = reste.length ? reste.map((i) => ({ pos: V3(XS[i], 13.4), r: 2.9, label: '📏 Mesurer', act: () => { note(i); G.garde({ mesures: [0, 1, 2].filter((j) => mesures[j]) }); eclat(XS[i], 2, 12, 0xffd23f, 12, 4); G.sfx.good(); G.say(`${TAILLES[i]} centimètres`); mesurer(f); } })) : [{ pos: biquette.devant, label: '🌻 Deviner la taille', act: () => G.defi(DEFIS.tournesol, () => { seaux(3, 5); let h = soleils[3].h; const but = 214 * CM; const pousse = (dt) => { h += (but - h) * Math.min(1, dt * 1.2); soleils[3].taille(h); }; G.anim.push(pousse); G.dit('Mme Biquette', '214 centimètres : ta droite avait raison !', 4200); eclat(XS[3], 3, 10, 0xffd23f, 24, 6); f(); }) }];
}
// ---------------- 4 · La chasse aux pucerons ----------------
const betes = []; const jambes = std(0x26301a, 0.8), noirM = verni(0x17181c), dosM = verni(0xe0261c), pucM = verni(0x7fce3c), blancM = std(0xffffff, 0.3);
function bete(amie) { const g = new THREE.Group(); if (amie) { ajoute(g, new THREE.SphereGeometry(1, 24, 12, 0, 6.3, 0, 1.6), dosM, 0, 0.12, 0, [0.78, 0.68, 0.92]); ajoute(g, boule, noirM, 0, 0.35, 0.82, 0.36); for (const [x, z] of [[0.36, 0.28], [-0.36, 0.28], [0.42, -0.36], [-0.42, -0.36], [0, -0.05]]) ajoute(g, boule, noirM, x, 0.12 + 0.68 * Math.sqrt(1 - (x / 0.78) ** 2 - (z / 0.92) ** 2), z, [0.17, 0.05, 0.17]); } else { ajoute(g, boule, pucM, 0, 0.55, -0.25, [0.62, 0.56, 0.8]); ajoute(g, boule, pucM, 0, 0.6, 0.62, 0.42); for (const s of [-1, 1]) { const a = ajoute(g, baton, jambes, s * 0.15, 0.9, 0.75, [0.03, 0.7, 0.03]); a.rotation.set(0.7, 0, -s * 0.5); } } for (const s of [-1, 1]) { ajoute(g, boule, blancM, s * 0.2, amie ? 0.5 : 0.75, amie ? 1.05 : 0.95, 0.13); ajoute(g, boule, noirM, s * 0.2, amie ? 0.5 : 0.76, amie ? 1.15 : 1.05, 0.075); for (let i = -1; i < 2; i++) { const p = ajoute(g, baton, amie ? noirM : jambes, s * 0.5, 0.35, i * 0.42, [0.045, 0.5, 0.045]); p.rotation.z = s * 2.3; } } g.visible = false; scene.add(g); return g; }
const ZONE = { x: -15, z: -11, rx: 12.5, rz: 9.2 };
let dejaPris = [];
function chasse(f) {
  G.cibles = []; if (!betes.length) for (let i = 0; i < 10; i++) betes.push({ g: bete(i > 6), amie: i > 6 });
  betes.forEach((b, i) => { b.x = ZONE.x + Math.cos(i * 2.4) * (4 + i * 0.7); b.z = ZONE.z + Math.sin(i * 2.4) * (3 + i * 0.4); b.a = i * 1.7; b.pris = false; b.fuit = 0; b.choc = 0; b.g.visible = true; if (dejaPris.includes(i)) { b.pris = true; b.g.visible = false; } }); dejaPris = [];
  const maj = () => { const n = betes.filter((b) => b.pris).length; if (n < 7) G.garde({ pris: betes.map((b, i) => (b.pris ? i : -1)).filter((i) => i >= 0) }); G.but(`🐛 Fonce sur les <b>pucerons verts</b> (<b>${n} / 7</b>), mais pas sur les coccinelles rouges : ce sont nos amies !`); if (n >= 7) { actif = null; G.cibles = []; G.sfx.win(); G.dit('Rouquin', 'Mes salades sont sauvées ! Et les coccinelles mangeront les derniers.', 4200); setTimeout(() => betes.forEach((b) => { b.g.visible = b.amie; }), 50); taupe.content = 6; f(); return true; } };
  if (maj()) return;
  actif = (dt, t) => {
    const p = ducks[0].pos, c = ducks[1].pos; let pres = null, bd = 1e9;
    for (const b of betes) {
      if (b.pris) continue; const dx = b.x - p.x, dz = b.z - p.z, d = Math.hypot(dx, dz) || 1; b.choc -= dt; let v = b.amie ? 1.6 : 1.9;
      if (!b.amie && d < 7.5) { const but = Math.atan2(dx, dz) + Math.sin(t * 3 + b.a * 9) * 0.5; let e = but - b.a; e = Math.atan2(Math.sin(e), Math.cos(e)); b.a += e * Math.min(1, dt * 7); b.fuit = Math.min(1, b.fuit + dt * 0.25); v = 7.4 - b.fuit * 2.4; } else { b.fuit = Math.max(0, b.fuit - dt * 0.4); b.a += Math.sin(t * 1.3 + b.a * 5) * dt * 1.6; const ex = b.x - c.x, ez = b.z - c.z; if (!b.amie && ex * ex + ez * ez < 9) b.a = Math.atan2(ex, ez); }
      b.x += Math.sin(b.a) * v * dt; b.z += Math.cos(b.a) * v * dt; const qx = (b.x - ZONE.x) / ZONE.rx, qz = (b.z - ZONE.z) / ZONE.rz, q = qx * qx + qz * qz; if (q > 1) { const k = 1 / Math.sqrt(q); b.x = ZONE.x + (b.x - ZONE.x) * k; b.z = ZONE.z + (b.z - ZONE.z) * k; b.a += (Math.sin(b.a) * qz - Math.cos(b.a) * qx > 0 ? 1 : -1) * dt * 6; }
      b.g.position.set(b.x, G.sol(b.x, b.z) + Math.abs(Math.sin(t * v * 2.2 + b.a)) * 0.16, b.z); b.g.rotation.y = b.a; b.g.rotation.z = b.choc > 0 ? Math.sin(t * 40) * 0.25 : 0;
      if (d < 1.95) { if (b.amie) { if (b.choc <= 0) { b.choc = 1.6; G.sfx.bad(); b.a = Math.atan2(dx, dz); G.toast('Doucement ! Une coccinelle mange 50 pucerons par jour.'); const l = betes.find((o) => o.pris); if (l) { l.pris = false; l.g.visible = true; l.x = ZONE.x + ZONE.rx * 0.8; l.z = ZONE.z; maj(); } } } else { b.pris = true; b.g.visible = false; eclat(b.x, 1, b.z, 0x9be04a, 16, 5); G.sfx.good(); compte(betes.filter((o) => o.pris).length, 7); if (maj()) return; } }
      if (!b.amie && !b.pris && d < bd) { bd = d; pres = b; }
    }
    if (pres) { const b = pres; if (!cible.pos) cible.pos = V3(0, 0); cible.pos.set(b.x, 0, b.z); cible.essai = () => { b.pris = true; b.g.visible = false; maj(); }; if (G.cibles[0] !== cible) G.cibles = [cible]; }
  };
}
const cible = { auto: true, r: 3, label: '🐛 Attrape-le !', act: () => {} };
// ---------------- 6 · La récolte avant la pluie ----------------
const PRET = { tomate: [], salade: [], courge: [] }; let fin6 = 0, cueilli = 0;
const nuage = (k) => { U.uFogCol.value.set(0x9cc6ea).lerp(cB.set(0x76828e), k); U.uFogSun.value.set(0xffdfa8).lerp(cB.set(0x8a949e), k); R.skyU.uGain.value = 1 - k * 0.6; G.sun.intensity = 3.7 - k * 2.9; scene.environmentIntensity = R.envI * (1 - k * 0.35); R.rays = 0.4 * (1 - k); }, cB = new THREE.Color();
const gouttes = new THREE.InstancedMesh(new THREE.BoxGeometry(0.035, 1.1, 0.035), pluieM, 420); gouttes.frustumCulled = false; gouttes.visible = false; scene.add(gouttes); const G0 = [...Array(420)].map(() => [alea() * 60, alea() * 24, alea() * 60]);
let pluie = 0; { const M = new THREE.Matrix4(); G.anim.push((dt) => { gouttes.visible = pluie > 0; if (!pluie) return; const c = camera.position, w = (v, o) => ((v - o) % 60 + 60) % 60 - 30 + o; G0.forEach((g, i) => { g[1] -= dt * 26; if (g[1] < 0) g[1] += 24; M.makeTranslation(w(g[0], c.x), g[1], w(g[2], c.z)); gouttes.setMatrixAt(i, M); }); gouttes.instanceMatrix.needsUpdate = true; }); }
function prepareRecolte() {
  contenu.clear(); cueilli = 0; pluie = 0; PRET.L = [];
  const mets = (o, x, z, mur, prend, rend) => PRET.L.push({ o, x, z, mur, prend, rend, fait: false });
  pieds.forEach((p, i) => { p.etat = 2; const mur = i !== 2; p.fruits.forEach((q) => { q.visible = true; q.material = mur ? ROUGE : VERT; }); mets(p, TROUS[i].x, TROUS[i].z, mur, () => p.fruits.forEach((q) => { q.visible = false; })); });
  salades.forEach((s, i) => { s.visible = true; if ([1, 3, 4, 8, 10, 12, 15, 17].includes(i)) mets(s, s.position.x, s.position.z, true, () => { s.visible = false; }); });
  courges.forEach((c) => { c.fruit.visible = true; const mur = c.fruit.children[0].material === ORANGE; mets(c, c.position.x, c.position.z, mur, () => { c.fruit.visible = false; }); });
  if (geante) { geante.fruit.visible = true; mets(geante, geante.position.x, geante.position.z, true, () => { geante.fruit.visible = false; }); }
  for (const l of PRET.L) if (l.mur && !l.halo) { l.halo = ajoute(scene, new THREE.RingGeometry(1.25, 1.55, 30), haloM, l.x, HAUT + 0.22, l.z); l.halo.rotation.x = -Math.PI / 2; l.halo.castShadow = false; }
}
const haloM = new THREE.MeshBasicMaterial({ color: 0xffe36b, transparent: true, opacity: 0.85, depthWrite: false, toneMapped: false });
const MIN = 12; let essais = 0;
function recolte(f) {
  if (PRET.L) for (const l of PRET.L) if (l.halo) scene.remove(l.halo); prepareRecolte(); panier.visible = true; const T = 38 + essais * 10; fin6 = T; let vu = -1;
  const maj = () => G.but(cueilli < MIN ? `⛈️ Vite, la pluie arrive ! Cueille ce qui est <b>mûr</b> (<b>${cueilli} / ${MIN}</b>) : tomates rouges, courges orange, salades. <b>${Math.ceil(Math.max(0, fin6))}\u202fs</b>` : `🧺 Panier plein ! Porte-le à la <b>table du marché</b>. <b>${Math.ceil(Math.max(0, fin6))}\u202fs</b>`);
  const vise = () => { if (cueilli >= MIN) { G.cibles = [{ pos: marche, r: 5, label: '🧺 Poser le panier', act: () => { actif = null; panier.visible = false; G.cibles = []; PRET.L.forEach((l) => { if (l.halo) scene.remove(l.halo); }); pluie = 1; nuage(1); const g = panier.clone(); g.visible = true; g.scale.setScalar(1.3); g.position.set(0, 2.1, -31.4); g.rotation.set(0, 0, 0); scene.add(g); chef.content = 9; ducks.forEach((d) => d.jump()); G.sfx.win(); eclat(0, 3, -31, 0xffd23f, 30, 6); setTimeout(f, 1500); } }]; return; }
    let b = null, d = 1e9; for (const l of PRET.L) if (l.mur && !l.fait && dist(l) < d) { d = dist(l); b = l; } G.cibles = b ? [{ pos: V3(b.x, b.z), r: 2.2, auto: true, label: '🧺 Hop !', act: () => {}, essai: () => { cueille(b); } }] : []; };
  const cueille = (l) => { l.fait = true; l.prend(); if (l.halo) l.halo.visible = false; cueilli++; const m = l.o === geante || courges.includes(l.o) ? [geoCourge, ORANGE, 0.42] : pieds.includes(l.o) ? [boule, ROUGE, 0.3] : [geoSalade, SALADE, 0.5]; const a = cueilli * 2.4; ajoute(contenu, m[0], m[1], Math.cos(a) * 0.45, 1.1 + cueilli * 0.07, Math.sin(a) * 0.45, m[2]); eclat(l.x, 1.6, l.z, 0xffd23f, 12, 4); G.sfx.good(); compte(cueilli, MIN); maj(); vise(); };
  maj(); vise();
  actif = (dt, t) => {
    fin6 -= dt; const s = Math.ceil(fin6); if (s !== vu) { vu = s; maj(); if (cueilli < MIN) vise(); nuage(Math.min(1, Math.max(0, 1 - fin6 / T) ** 1.4)); } haloM.opacity = 0.55 + Math.sin(t * 5) * 0.3;
    for (const l of PRET.L) { if (l.fait || dist(l) > 1.9) { l.sur = false; continue; } if (l.mur) { if (cueilli < MIN) cueille(l); } else if (!l.sur) { l.sur = true; G.sfx.bad(); fin6 -= 2; G.toast('Pas encore mûr ! Laisse-le grandir.'); } }
    if (fin6 <= 0) { essais++; G.garde({ essais }); pluie = 1; G.sfx.bad(); G.toast('Trop tard, il pleut ! On sèche, et on recommence avec plus de temps.', 3400); actif = null; G.cibles = []; setTimeout(() => G.noir(() => { pluie = 0; nuage(0); G.vaA(0, 18, Math.PI); recolte(f); }), 2600); }
  };
}

// ---------------- L’histoire ----------------
const rePieds = (o) => (o.pieds || []).forEach((v, i) => { pieds[i].etat = v; trous[i].visible = !v; });
G.etapes = [
  { h: 'Avril', but: '', debut: semer, reprend: (o) => rePieds(o), qui: lili },
  { h: 'Mai', but: '', debut: arroser, reprend: (o) => rePieds(o), qui: lili },
  { h: 'Juin', but: '', debut: mesurer, reprend: (o) => (o.mesures || []).forEach((i) => { if (!mesures[i]) note(i); }), qui: biquette },
  { h: 'Juillet', but: '', debut: chasse, reprend: (o) => { dejaPris = o.pris || []; }, qui: taupe },
  { h: 'Août', but: '🎃 Rejoins <b>M. Groin</b> : il rêve d’une citrouille géante.', label: '🎃 Croiser les citrouilles', pos: groin.devant, qui: groin, defi: DEFIS.citrouille, fin: () => { fais(true); eclat(15.5, 2, -9.5, 0xff9a2a, 30, 7); groin.content = 6; } },
  { h: 'Octobre', but: '', debut: recolte, reprend: (o) => { essais = o.essais || 0; }, qui: chef },
];
G.heure = (s) => { document.getElementById('heure').textContent = '🌤 ' + s; };
function fais(anime) { if (geante) return; geante = courge(15.8, -9.6, 1.9); if (anime) { let k = 0.05; G.anim.push((dt) => { if (k < 1) { k = Math.min(1, k + dt * 0.7); geante.fruit.scale.setScalar(1.9 * k * (1 + Math.sin(k * 14) * 0.06)); } }); } }
const SOLEIL = [[43, 215], [48, 205], [56, 195], [52, 180], [40, 165], [27, 150]];
G.onEtape = (n, e) => { // chaque mission peut être reprise seule : on remet le jardin dans le bon état
  actif = null; arrosoir.visible = panier.visible = false; jauges.forEach((j) => { j.visible = false; }); for (const p of gens) p.veut = p === e.qui;
  pieds.forEach((p, i) => { if (n > 0) { p.etat = Math.max(p.etat, n > 1 ? 2 : 1); trous[i].visible = false; } p.fruits.forEach((q) => { q.visible = n > 2; q.material = n > 4 && i !== 2 ? ROUGE : VERT; }); }); if (n > 4) fais(false); betes.forEach((b) => { b.g.visible = b.amie && n > 3; }); pluie = 0; R.setSun(...SOLEIL[n]); R.updateEnv(); nuage(0);
};
G.texteFin = () => ({ titre: '🧺 Quelle récolte !', voix: 'Bravo ! Le panier est plein, et le jardin boit la pluie.', html: 'La pluie peut tomber : tout est à l’abri. Cette année, tu as :<ul><li>🌱 semé et arrosé, ni trop ni trop peu</li><li>🌻 deviné la taille d’un tournesol avec une droite</li><li>🐞 protégé les salades avec l’aide des coccinelles</li><li>🎃 créé une citrouille géante, en choisissant ses parents</li><li>⛈️ tout récolté avant l’orage</li></ul>' });
U.uFogP.value.set(0.0014, 0.006, 40, 0.93); G.hemi.color.set(0xdff3ff); G.hemi.groundColor.set(0x6f9a52); G.hemi.intensity = 0.12; G.sun.color.set(0xffe9c4); R.r.toneMappingExposure = 0.92; R.envGround.material.color.set(0x7f9a4c); R.envI = 0.95; R.setSun(...SOLEIL[0]); R.updateEnv(); nuage(0);
G.vaA(0, 25, Math.PI);
G.debut({ titre: '🌱 Le Potager de Bleuet', html: 'De la graine au panier plein, une année entière au jardin !<br>Sème, arrose, mesure, chasse les pucerons, crée une <b>citrouille géante</b>… et rentre la récolte <b>avant la pluie</b>.', bouton: 'Au jardin !' });
Object.assign(G, { LIT, TROUS, pieds, courges, salades, soleils });
