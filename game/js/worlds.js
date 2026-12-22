// Les deux autres grands mondes : la Forêt (à l’est, x ≈ +1000) et le Monde sous-marin (à l’ouest, x ≈ −1000).
// Chaque monde est un grand endroit continu avec son chemin, ses habitants et ses problèmes.
// On voyage entre les mondes en train (ville ↔ forêt), en sous-marin (forêt ↔ mer) et en bulle-ascenseur (mer ↔ ville).
import * as THREE from '../lib/three.module.js';
import { mergeGeometries } from '../lib/addons/utils/BufferGeometryUtils.js';
import { mat, mesh, G } from './world.js';
import { Land, makeWater, makeRoad, fbm, smooth, lerp } from './gfx/land.js';
import { ridge, noise, matTex, U, share, tex as gtex } from './gfx/shared.js';
import { scatter } from './gfx/flora.js';
const cA = new THREE.Color();

export const WORLDS = {
  city: { name: 'La Cité des Canetons', cx: 0, cz: 0, half: 185 },
  forest: { name: 'La Grande Forêt', cx: 1000, cz: 0, half: 150 },
  ocean: { name: 'Le Monde sous-marin', cx: -1000, cz: 0, half: 150 },
};
export function worldAt(x) { return x > 600 ? 'forest' : x < -600 ? 'ocean' : 'city'; }

// chemins (coordonnées locales au centre du monde) ; 's' = problème.
// Chaque monde a 20 problèmes : le chemin serpente en 5 allées de 4 problèmes.
// Les décors de toutes les allées sont du même côté (dir), pour que chaque espace entre deux allées
// n’accueille les décors que d’une seule allée.
function serpentine(start, rows, xs, turn, end, dir) {
  const wp = [...start], side = [];
  rows.forEach((z, r) => {
    const east = r % 2 === 0, X = east ? xs : [...xs].reverse(), sgn = east ? 1 : -1;
    wp.push([-turn * sgn, z]);
    X.forEach((x) => { wp.push([x - sgn * 9, z]); wp.push([x, z, 's']); side.push(east ? dir : -dir); });
    if (r < rows.length - 1) { const zn = rows[r + 1]; wp.push([turn * sgn, z]); wp.push([(turn + 14) * sgn, (z + zn) / 2]); }
  });
  wp.push(...end);
  return { wp, side };
}
// forêt : on arrive en train en haut à gauche, on finit au lac (sous-marin) en bas à droite ; décors vers le nord (+z)
const FP = serpentine([[-110, 90], [-114, 78]], [72, 36, 0, -36, -72], [-75, -25, 25, 75], 104, [[92, -76], [74, -88]], 1);
const FOREST_WP = FP.wp, FOREST_SIDE = FP.side;
// mer : on arrive en sous-marin en bas à gauche, on finit à la bulle-ascenseur en haut à droite ; décors vers le sud (−z)
const OP = serpentine([[-112, -100], [-110, -84]], [-72, -36, 0, 36, 72], [-66, -22, 22, 66], 100, [[90, 80], [86, 98]], -1);
const OCEAN_WP = OP.wp, OCEAN_SIDE = OP.side;

function roadStrip(scene, samples, wid, material, y = 0.05) {
  const pos = [], idx = [], uvs = []; let vlen = 0;
  for (let i = 0; i < samples.length; i++) {
    if (i) vlen += samples[i].distanceTo(samples[i - 1]);
    uvs.push(0, vlen / 6.8, 1, vlen / 6.8);
    const p = samples[i], q = samples[Math.min(i + 1, samples.length - 1)], o = samples[Math.max(i - 1, 0)];
    const t = new THREE.Vector3().subVectors(q, o).normalize();
    const w = wid * (1 + Math.sin(i * 0.37) * 0.12);
    pos.push(p.x - t.z * w, y, p.z + t.x * w, p.x + t.z * w, y, p.z - t.x * w);
    if (i < samples.length - 1) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2)); g.setIndex(idx); g.computeVertexNormals();
  const m = new THREE.Mesh(g, material); m.receiveShadow = true; scene.add(m); return m;
}

function makePath(WP, cx, cz, SIDE, world) {
  const pts = WP.map(([x, z]) => new THREE.Vector3(x + cx, 0, z + cz));
  const curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal');
  const samples = curve.getSpacedPoints(500);
  const stations = []; let k = 0;
  WP.forEach((w) => {
    if (w[2] !== 's') return;
    let best = 0, bd = 1e9;
    samples.forEach((p, j) => { const d = (p.x - w[0] - cx) ** 2 + (p.z - w[1] - cz) ** 2; if (d < bd) { bd = d; best = j; } });
    const p = samples[best], q = samples[Math.min(best + 3, samples.length - 1)], o = samples[Math.max(best - 3, 0)];
    const dir = new THREE.Vector3().subVectors(q, o).normalize();
    const nrm = new THREE.Vector3(-dir.z, 0, dir.x).multiplyScalar(SIDE[k]);
    stations.push({ idx: k, pos: p.clone(), dir, nrm, sampleIdx: best, road: samples, world });
    k++;
  });
  return { samples, stations };
}

const clearOf = (samples, stations, extra) => (x, z, rRoad, rSt) => {
  for (let i = 0; i < samples.length; i += 3) { const p = samples[i]; if ((p.x - x) ** 2 + (p.z - z) ** 2 < rRoad * rRoad) return false; }
  for (const s of stations) {
    if ((s.pos.x - x) ** 2 + (s.pos.z - z) ** 2 < rSt * rSt) return false;
    if ((s.pos.x + s.nrm.x * 18 - x) ** 2 + (s.pos.z + s.nrm.z * 18 - z) ** 2 < rSt * rSt) return false;
  }
  for (const [ex, ez, er] of extra) if ((ex - x) ** 2 + (ez - z) ** 2 < er * er) return false;
  return true;
};

// Un train à vapeur jouet, pour la gare
export function makeTrain(color = 0xd84343) {
  const g = new THREE.Group();
  const body = mat(color), dark = mat(0x263238, null, { metal: 0.5, rough: 0.4 }), gold = mat(0xffc107, null, { metal: 0.7, rough: 0.3 }), win = mat(0xbfe9ff, null, { rough: 0.1, emissive: 0x335566, ei: 0.4 });
  // locomotive
  mesh(G.cyl, body, 0, 2.2, 2.4, 1.3, 4.2, 1.3, g).rotation.x = Math.PI / 2;
  mesh(G.rbox, body, 0, 2.6, -0.6, 2.8, 3.2, 2.6, g);
  mesh(G.rbox, dark, 0, 4.3, -0.6, 3.1, 0.3, 2.9, g);
  for (const s of [-1, 1]) mesh(G.box, win, s * 1.41, 3.1, -0.6, 0.05, 1.1, 1.4, g);
  mesh(G.cyl, dark, 0, 4.2, 3.6, 0.42, 1.6, 0.42, g); mesh(G.cyl, dark, 0, 5.05, 3.6, 0.62, 0.25, 0.62, g);
  mesh(G.sph, gold, 0, 2.2, 4.55, 0.42, 0.42, 0.2, g);
  for (const s of [-1, 1]) for (const z of [-1.4, 0.6, 2.6]) { const w = mesh(G.cyl, dark, s * 1.25, 0.8, z, 0.75, 0.25, 0.75, g); w.rotation.z = Math.PI / 2; mesh(G.cyl, gold, s * 1.39, 0.8, z, 0.3, 0.05, 0.3, g).rotation.z = Math.PI / 2; }
  // wagons
  for (let k = 1; k <= 2; k++) {
    const z = -k * 5.6;
    mesh(G.rbox, mat(k === 1 ? 0x1e88e5 : 0x43a047), 0, 2.4, z, 2.7, 2.6, 4.6, g);
    mesh(G.rbox, mat(0xfff8e1), 0, 3.85, z, 2.9, 0.3, 4.8, g);
    for (const s of [-1, 1]) for (const dz of [-1.2, 1.2]) mesh(G.box, win, s * 1.36, 2.8, z + dz, 0.05, 1, 1.4, g);
    for (const s of [-1, 1]) for (const dz of [-1.5, 1.5]) mesh(G.cyl, dark, s * 1.2, 0.7, z + dz, 0.6, 0.22, 0.6, g).rotation.z = Math.PI / 2;
  }
  return g;
}

// Gare : quai, rails, panneau, train
export function buildStationHub(scene, x, z, rot, label, colliders, trainColor) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rot; scene.add(g);
  mesh(G.box, mat(0xd7ccc8), 0, 0.35, 0, 6, 0.7, 26, g);
  mesh(G.box, mat(0xfff59d), 2.85, 0.72, 0, 0.3, 0.05, 26, g);
  // rails
  const railM = mat(0x8d8d8d, null, { metal: 0.8, rough: 0.35 }), sleeperM = mat(0x6d4c41);
  for (const s of [-1, 1]) mesh(G.box, railM, 6.2 + s * 1.1, 0.22, 0, 0.18, 0.2, 30, g);
  for (let i = -7; i <= 7; i++) mesh(G.box, sleeperM, 6.2, 0.08, i * 2.1, 3.2, 0.16, 0.5, g);
  // abri
  const roofM = mat(0x5d4037), postM = mat(0xeeeeee);
  for (const dz of [-8, 0, 8]) mesh(G.cyl, postM, -1.8, 2.6, dz, 0.18, 4.2, 0.18, g);
  const roof = mesh(G.box, roofM, -0.6, 4.8, 0, 5.4, 0.3, 20, g); roof.rotation.z = 0.12;
  mesh(G.rbox, mat(0xffffff), -2.4, 2.4, -4, 0.4, 1.2, 4.6, g);
  // panneau
  const c = document.createElement('canvas'); c.width = 512; c.height = 128; const x2 = c.getContext('2d');
  x2.fillStyle = '#1a237e'; x2.fillRect(0, 0, 512, 128); x2.fillStyle = '#fff'; x2.font = 'bold 54px sans-serif'; x2.textAlign = 'center'; x2.textBaseline = 'middle'; x2.fillText(label, 256, 66);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(6, 1.5), new THREE.MeshStandardMaterial({ map: tex, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.35 }));
  sign.position.set(-0.2, 6.2, 0); sign.rotation.y = Math.PI / 2; g.add(sign);
  const sign2 = sign.clone(); sign2.rotation.y = -Math.PI / 2; sign2.position.x = -0.25; g.add(sign2);
  mesh(G.cyl, postM, -0.2, 5.5, -2.6, 0.1, 1.4, 0.1, g); mesh(G.cyl, postM, -0.2, 5.5, 2.6, 0.1, 1.4, 0.1, g);
  const train = makeTrain(trainColor); train.position.set(6.2, 0, 4); g.add(train);
  const wp = (lx, lz) => new THREE.Vector3(lx, 0, lz).applyAxisAngle(new THREE.Vector3(0, 1, 0), rot).add(new THREE.Vector3(x, 0, z));
  for (let i = -3; i <= 3; i++) { const p = wp(6.2, i * 4); colliders.push({ x: p.x, z: p.z, r: 2.2 }); }
  for (const dz of [-8, 0, 8]) { const p = wp(-1.8, dz); colliders.push({ x: p.x, z: p.z, r: 0.5 }); }
  return { group: g, train, spot: wp(1.5, 0), face: rot - Math.PI / 2 };
}

// ─────────────────────────── LA FORÊT ───────────────────────────
export function buildForest(scene, W) {
  const { cx, cz } = WORLDS.forest;
  const colliders = W.colliders, anim = W.anim;
  const { samples, stations } = makePath(FOREST_WP, cx, cz, FOREST_SIDE, 'forest');
  const lk = (x, z) => Math.hypot(x - cx - 88, z - cz + 110) + (noise(x * 0.11, z * 0.11) - 0.5) * 3;
  const land = new Land(scene, {
    cx, cz, half: 200, step: 2, far: 800, roads: [samples], roadW: 3, details: ['sousbois', 'sable', 'roche'], tall: 0.8,
    keep: [...stations.map((s) => [s.pos.x + s.nrm.x * 15, s.pos.z + s.nrm.z * 15, 17]), [cx - 114, cz + 102, 20], [cx + 74, cz - 98, 9]],
    height(x, z, clear) {
      let h = smooth(3, 22, clear) * (fbm(x * 0.03, z * 0.03 + 5, 4) * 9 - 2.4) + smooth(1, 6, clear) * (fbm(x * 0.09, z * 0.09, 3) - 0.4) * 1.2;
      const r = Math.hypot(x - cx, z - cz), far = smooth(172, 330, r); h += far * (30 + ridge(x * 0.0045, z * 0.0045 + 3, 3) * 190 * smooth(190, 420, r)) * (1 - smooth(540, 760, r));
      return lerp(-smooth(20, 6, lk(x, z)) * 3.4, h, smooth(20, 34, lk(x, z)));
    },
    color(x, z, h, ny, clear, road, o) {
      const n1 = fbm(x * 0.03, z * 0.03 + 40, 3), n2 = noise(x * 0.15, z * 0.15), c = o.c;
      c.setRGB(0.085, 0.165, 0.035).lerp(cA.setRGB(0.20, 0.245, 0.045), smooth(0.42, 0.68, n1)).lerp(cA.setRGB(0.165, 0.115, 0.06), smooth(0.5, 0.3, n1) * 0.75); c.multiplyScalar(0.85 + n2 * 0.3);
      const dirt = 1 - smooth(-0.6, 1.8 + n2 * 1.6, road); c.lerp(cA.setRGB(0.29, 0.195, 0.115), dirt);
      const sand = Math.max(1 - smooth(21, 25, lk(x, z)), smooth(0, -0.3, h)); c.lerp(cA.setRGB(0.50, 0.42, 0.28), sand);
      const wet = smooth(-0.12, -0.42, h); c.multiplyScalar(1 - wet * 0.45);
      const rock = Math.max(smooth(0.84, 0.66, ny) * smooth(3, 10, h), smooth(70, 110, h + n1 * 40)); c.lerp(cA.setRGB(0.27, 0.27, 0.255), rock);
      const snow = smooth(105, 130, h + n2 * 22) * smooth(0.35, 0.62, ny); c.lerp(cA.setRGB(0.86, 0.9, 0.96), snow);
      o.m[1] = Math.max(sand, dirt * 0.8); o.m[2] = rock * (1 - snow * 0.7); o.m[3] = wet;
      o.g = Math.min(road + 0.1 - n2 * 0.6, sand > 0.25 ? -1 : 5, (smooth(0.3, 0.42, n1) - 0.35) * 4, rock > 0.3 ? -1 : 5); if (h < -0.05) o.g = -1;
      o.flower = smooth(0.52, 0.7, fbm(x * 0.05 + 9, z * 0.05 + 70, 2)) * 0.55 + 0.03;
    },
  });
  // chemin de terre, bordé de pierres rondes
  const road = makeRoad(scene, samples, 2.7, new THREE.MeshStandardMaterial({ color: 0xa8825a, roughness: 1, ...matTex('sable', 1, 1.4) }), land, { wob: 0.12, gap: 2.4 });
  // lac au bout du chemin (avec le sous-marin)
  makeWater(scene, land, W.R, { size: 64, x: cx + 88, z: cz - 110, shallow: 0x4a9a7a, deep: 0x124a4a });
  for (let a = 0; a < Math.PI * 2; a += 0.2) colliders.push({ x: cx + 88 + Math.cos(a) * 15, z: cz - 110 + Math.sin(a) * 15, r: 3.5 });
  const lakeHit = (x, z) => (x - cx - 88) ** 2 + (z - cz + 110) ** 2 < 24 * 24;
  // gare (arrivée du train venant de la ville)
  const hub = buildStationHub(scene, cx - 114, cz + 102, Math.PI * 0.25, 'Gare de la Forêt', colliders, 0x2e7d32);
  // ponton du sous-marin
  const dock = new THREE.Group(); dock.position.set(cx + 74, 0, cz - 98); scene.add(dock);
  mesh(G.box, mat(0x8d6e63), 4, 0.5, -4, 4, 0.3, 14, dock).rotation.y = -0.8;
  const sub = makeSub(); sub.position.set(cx + 86, 0.6, cz - 108); sub.rotation.y = -0.8; scene.add(sub);
  anim.push(() => { const t = performance.now() / 1000; sub.position.y = 0.6 + Math.sin(t * 1.3) * 0.15; sub.rotation.z = Math.sin(t * 0.9) * 0.04; });
  const extra = [[cx - 114, cz + 102, 24], [cx + 88, cz - 110, 28], [cx + 74, cz - 98, 10]];
  const free = clearOf(samples, stations, extra);

  // forêt : sapins, chênes et bouleaux par bosquets ; fougères, buissons, champignons, rochers moussus, troncs couchés
  W.plantForest = () => {
    const r = Math.random, T = {}, put = (n, o) => (T[n] ||= []).push(o), C = () => new THREE.Color(), hub2 = extra;
    const ok = (x, z, a, b) => !lakeHit(x, z) && free(x, z, a, b); void hub2;
    const grid = new Map(), key = (x, z) => Math.floor(x / 5) + ',' + Math.floor(z / 5);
    colliders.forEach((k) => grid.set(key(k.x, k.z), 1));
    let n = 0, tries = 0;
    while (n < 900 && tries++ < 20000) {
      const x = cx + r() * 370 - 185, z = cz + r() * 370 - 185, y = land.at(x, z), d = land.road(x, z);
      if (y > 42 || !ok(x, z, 7.5, 21) || grid.has(key(x, z))) continue; if (d < 14 && r() < 0.45) continue;
      grid.set(key(x, z), 1); const k = noise(x * 0.02, z * 0.02 + 9) + (r() - 0.5) * 0.35, s = (d < 12 ? 0.72 : 0.95) + r() * (d < 22 ? 0.3 : 0.6), o = { x, y: y - 0.12, z, s, ry: r() * 6.3 };
      if (k > 0.5) put(r() < 0.6 ? 'sapin1' : 'sapin2', { ...o, c: C().setHSL(0.34 + r() * 0.05, 0.36, 0.2 + r() * 0.08) });
      else if (k > 0.4) put('bouleau', { ...o, c: C().setHSL(0.17 + r() * 0.06, 0.55, 0.34 + r() * 0.1) });
      else put('chene' + (1 + Math.floor(r() * 3)), { ...o, c: C().setHSL(0.21 + r() * 0.08, 0.5, 0.22 + r() * 0.1) });
      colliders.push({ x, z, r: 0.6 * s }); n++;
    }
    const many = (N, a, b, f) => { let m = 0; for (let i = 0; i < N * 8 && m < N; i++) { const x = cx + r() * 320 - 160, z = cz + r() * 320 - 160; if (!ok(x, z, a, b) || land.at(x, z) > 14) continue; if (f(x, land.at(x, z), z) !== false) m++; } };
    many(1500, 4.4, 13, (x, y, z) => { if (noise(x * 0.06, z * 0.06 + 20) < 0.45) return false; put('fougere', { x, y: y - 0.05, z, s: 0.7 + r() * 0.8, ry: r() * 6.3, c: C().setHSL(0.24 + r() * 0.05, 0.5, 0.26 + r() * 0.12) }); });
    many(170, 5.5, 17, (x, y, z) => { const s = 0.7 + r() * 0.8; put(r() < 0.5 ? 'buisson1' : 'buisson2', { x, y: y - 0.1, z, s, ry: r() * 6.3, c: C().setHSL(0.24 + r() * 0.07, 0.45, 0.2 + r() * 0.1) }); });
    many(150, 4.2, 11, (x, y, z) => { put(r() < 0.6 ? 'champi1' : 'champi2', { x, y, z, s: 0.7 + r() * 0.9, ry: r() * 6.3 }); });
    many(120, 6, 17, (x, y, z) => { const s = 0.5 + r() * 1.5; put('roche' + (1 + Math.floor(r() * 3)), { x, y: y - 0.2 * s, z, s, ry: r() * 6.3, c: C().setHSL(0.2, 0.12, 0.8) }); colliders.push({ x, z, r: s * 1.3 }); });
    many(26, 6, 18, (x, y, z) => { put('souche', { x, y, z, s: 0.8 + r() * 0.5, ry: r() * 6.3 }); colliders.push({ x, z, r: 1 }); });
    many(24, 7.5, 19, (x, y, z) => { const a = r() * 6.3; put('tronc', { x, y, z, s: 1, ry: a }); for (const k of [-2, 0, 2]) colliders.push({ x: x + Math.cos(a) * k, z: z - Math.sin(a) * k, r: 0.8 }); });
    for (let a = 0; a < 60; a++) { const t = r() * 6.3, R = 18 + r() * 2.5, x = cx + 88 + Math.cos(t) * R, z = cz - 110 + Math.sin(t) * R; if (Math.hypot(x - cx - 76, z - cz + 98) > 8) put('roseau', { x, y: land.at(x, z) - 0.1, z, s: 0.8 + r() * 0.5, ry: r() * 6.3 }); }
    for (const k in T) scatter(scene, k, T[k], { near: k === 'fougere' ? 40 : 55, far: /fougere|champi/.test(k) ? 95 : 400, cast: !/fougere|roseau/.test(k) });
    scatter(scene, 'roche1', road.stones.map(([x, y, z, ry, sx]) => ({ x: x + (r() - 0.5) * 0.7, y: y - 0.08, z: z + (r() - 0.5) * 0.7, ry: ry * 9, s: 0.16 + sx * 0.12 * (0.6 + r()) })), { near: 60, far: 70, cast: false });
  };
  // lucioles (brillent grâce au bloom) et rayons de soleil
  {
    const N = 220; const geo = new THREE.BufferGeometry(); const p = new Float32Array(N * 3); const base = [];
    for (let i = 0; i < N; i++) { base.push([cx + Math.random() * 300 - 150, 0.8 + Math.random() * 4, cz + Math.random() * 300 - 150, Math.random() * 6]); }
    geo.setAttribute('position', new THREE.BufferAttribute(p, 3));
    const pts = new THREE.Points(geo, new THREE.PointsMaterial({ color: 0xfff59d, size: 0.35, transparent: true, opacity: 0.9, depthWrite: false, blending: THREE.AdditiveBlending }));
    pts.frustumCulled = false; scene.add(pts);
    let t = 0;
    anim.push((dt) => { t += dt; base.forEach(([x, y, z, ph], i) => { p[i * 3] = x + Math.sin(t * 0.4 + ph) * 2; p[i * 3 + 1] = y + Math.sin(t * 0.9 + ph * 2) * 0.6; p[i * 3 + 2] = z + Math.cos(t * 0.3 + ph) * 2; }); geo.attributes.position.needsUpdate = true; });
    const rayM = new THREE.MeshBasicMaterial({ color: 0xfff3c4, transparent: true, opacity: 0.05, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
    for (let i = 0; i < 24; i++) {
      const r = mesh(new THREE.CylinderGeometry(1.2, 3.2, 24, 10, 1, true), rayM, cx + Math.random() * 280 - 140, 24, cz + Math.random() * 280 - 140, 1, 1, 1, scene);
      r.rotation.z = 0.35; r.rotation.y = 0.6; r.castShadow = false; r.receiveShadow = false;
    }
  }
  return { samples, stations, land, roadStones: road.stones, hub: { ...hub, label: 'train' }, subDock: new THREE.Vector3(cx + 72, 0, cz - 94), subFace: Math.atan2(-16, 16) };
}

// petit sous-marin jaune
export function makeSub() {
  const g = new THREE.Group();
  const y = mat(0xffca28, null, { rough: 0.35, metal: 0.2 }), d = mat(0x37474f, null, { metal: 0.6, rough: 0.3 }), glass = new THREE.MeshPhysicalMaterial({ color: 0x9be7ff, roughness: 0.05, transmission: 0.6, transparent: true, opacity: 0.7 });
  mesh(G.sph, y, 0, 1.6, 0, 2.2, 1.6, 4, g);
  mesh(G.rbox, y, 0, 3.4, 0.4, 1.4, 1.2, 1.8, g);
  mesh(G.cyl, d, 0, 4.6, 0.8, 0.12, 1.6, 0.12, g); mesh(G.cyl, d, 0, 5.3, 1.1, 0.12, 0.7, 0.12, g).rotation.x = Math.PI / 2;
  for (const s of [-1, 1]) for (const z of [-1.4, 0.2, 1.8]) mesh(G.cyl, glass, s * 2.05, 1.8, z, 0.45, 0.12, 0.45, g).rotation.z = Math.PI / 2;
  mesh(G.cone, d, 0, 1.6, -4.4, 0.7, 1.4, 0.7, g).rotation.x = -Math.PI / 2;
  const prop = new THREE.Group(); prop.position.set(0, 1.6, -5.1); g.add(prop);
  for (let k = 0; k < 3; k++) { const b = mesh(G.box, d, 0, 0.5, 0, 0.2, 1, 0.08, new THREE.Group()); b.parent.rotation.z = k * 2.09; prop.add(b.parent); }
  g.userData.prop = prop;
  return g;
}

// ─────────────────────── LE MONDE SOUS-MARIN ───────────────────────
export function buildOcean(scene, W) {
  const { cx, cz } = WORLDS.ocean;
  const colliders = W.colliders, anim = W.anim;
  const { samples, stations } = makePath(OCEAN_WP, cx, cz, OCEAN_SIDE, 'ocean');
  // fond de sable en dunes, avec des collines de roche au loin ; la lumière qui danse est dans tous les matériaux (uCaust)
  const land = new Land(scene, {
    cx, cz, half: 200, step: 2, far: 420, roads: [samples], roadW: 3, details: ['sable', 'sable', 'roche'], tall: 1.5,
    keep: [...stations.map((s) => [s.pos.x + s.nrm.x * 15, s.pos.z + s.nrm.z * 15, 17]), [cx - 126, cz - 118, 13], [cx + 86, cz + 108, 13]],
    height(x, z, clear) {
      const dune = Math.sin(x * 0.55 + Math.sin(z * 0.16) * 2.4 + fbm(x * 0.05, z * 0.05, 2) * 7) * 0.09;
      let h = smooth(3, 20, clear) * (fbm(x * 0.028, z * 0.028 + 5, 4) * 13 - 4.2) + dune * smooth(0, 3, clear);
      const r = Math.hypot(x - cx, z - cz); h += smooth(158, 235, r) * (14 + ridge(x * 0.012, z * 0.012, 4) * 48); return h;
    },
    color(x, z, h, ny, clear, road, o) {
      const n1 = fbm(x * 0.03, z * 0.03 + 40, 3), n2 = noise(x * 0.15, z * 0.15), c = o.c;
      c.setRGB(0.66, 0.56, 0.38).lerp(cA.setRGB(0.50, 0.46, 0.36), smooth(0.4, 0.65, n1)); c.multiplyScalar(0.9 + n2 * 0.2);
      const rock = Math.max(smooth(0.87, 0.68, ny), smooth(9, 16, h + n1 * 6)); c.lerp(cA.setRGB(0.24, 0.27, 0.30), rock);
      const weed = smooth(0.47, 0.56, fbm(x * 0.035 + 60, z * 0.035, 3)) * (1 - rock); c.lerp(cA.setRGB(0.10, 0.19, 0.075), weed * smooth(1, 4, road) * 0.8);
      o.m[1] = 1 - rock; o.m[2] = rock; o.g = Math.min(road - 0.8, (weed - 0.3) * 5, clear + 6); o.flower = 0;
    },
  });
  makeRoad(scene, samples, 2.5, new THREE.MeshStandardMaterial({ color: 0xe9dcc0, roughness: 0.95, ...matTex('pave', 1, 1.1) }), land, { wob: 0.12, stones: 0 });
  // surface de l’eau vue d’en dessous
  const surf = new THREE.Mesh(new THREE.PlaneGeometry(420, 420), new THREE.MeshStandardMaterial({ color: 0x4fc3f7, emissive: 0x2a8fbf, emissiveIntensity: 0.6, transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false }));
  surf.rotation.x = Math.PI / 2; surf.position.set(cx, 46, cz); scene.add(surf);
  // arrivée : sous-marin posé + bulle-ascenseur vers la ville
  const sub = makeSub(); sub.position.set(cx - 126, 0.2, cz - 118); sub.rotation.y = Math.PI * 0.25; scene.add(sub);
  colliders.push({ x: cx - 126, z: cz - 118, r: 4 });
  anim.push(() => { sub.userData.prop.rotation.z += 0.05; });
  const lift = new THREE.Group(); lift.position.set(cx + 86, 0, cz + 108); scene.add(lift);
  const glassM = new THREE.MeshPhysicalMaterial({ color: 0xcff6ff, roughness: 0.05, transmission: 0.7, transparent: true, opacity: 0.35, side: THREE.DoubleSide });
  mesh(G.cyl, mat(0x546e7a, null, { metal: 0.7, rough: 0.3 }), 0, 0.3, 0, 4.5, 0.6, 4.5, lift);
  mesh(new THREE.CylinderGeometry(4, 4, 48, 32, 1, true), glassM, 0, 24, 0, 1, 1, 1, lift).castShadow = false;
  const cab = new THREE.Group(); lift.add(cab);
  mesh(G.sph, glassM, 0, 2.6, 0, 3, 2.6, 3, cab).castShadow = false; mesh(G.tor, mat(0xffca28, null, { metal: 0.5 }), 0, 2.6, 0, 3, 3, 3, cab).rotation.x = Math.PI / 2;
  anim.push(() => { cab.position.y = (Math.sin(performance.now() / 4000) * 0.5 + 0.5) * 2; });
  colliders.push({ x: cx + 86, z: cz + 108, r: 3.2 });
  const extra = [[cx - 126, cz - 118, 14], [cx + 86, cz + 108, 14]];
  const free = clearOf(samples, stations, extra);

  // coraux, éponges, anémones, algues géantes, rochers
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), ps = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), c = new THREE.Color();
  {
    // récif : coraux branchus, cerveaux, éponges, tables, anémones — par massifs de couleurs
    const r = Math.random, T = {}, cols = [0xff5a4e, 0xff8a3c, 0xb45ee0, 0xffc63a, 0x2fc4cf, 0xf0528f, 0x8fd14a, 0xf7e3c0]; let n = 0, tries = 0;
    while (n < 620 && tries++ < 20000) {
      const x = cx + r() * 320 - 160, z = cz + r() * 320 - 160; if (noise(x * 0.055, z * 0.055 + 4) < 0.47 && r() < 0.85) continue; if (!free(x, z, 5, 14) || land.at(x, z) > 16) continue;
      const k = r(), name = k < 0.45 ? 'corail1' : k < 0.6 ? 'corail2' : k < 0.76 ? 'corail3' : k < 0.86 ? 'corail4' : 'anemone', s = (name === 'corail4' ? 1 : 0.8) + r() * 1.3;
      (T[name] ||= []).push({ x, y: land.at(x, z) - 0.1, z, s, ry: r() * 6.3, c: new THREE.Color(cols[Math.floor((noise(x * 0.04 + 50, z * 0.04) * 1.6 + r() * 0.5) * cols.length) % cols.length]) });
      if (s > 1.4) colliders.push({ x, z, r: s * 0.6 }); n++;
    }
    for (let i = 0, m = 0; i < 4000 && m < 130; i++) { const x = cx + r() * 340 - 170, z = cz + r() * 340 - 170; if (!free(x, z, 6.5, 16)) continue; const s = 0.7 + r() * 2.4; (T['roche' + (1 + Math.floor(r() * 3))] ||= []).push({ x, y: land.at(x, z) - 0.3 * s, z, s, ry: r() * 6.3, c: new THREE.Color(0x9fb4c4) }); colliders.push({ x, z, r: s * 1.3 }); m++; }
    for (const k in T) scatter(scene, k, T[k], { near: 90, far: 120 });
  }
  // algues géantes (kelp) qui ondulent
  {
    const N = 700;
    // feuilles d’algue : larges au milieu, fines au bout, un peu vrillées, plus claires vers le haut
    const leaf = (rot, w) => { const g = new THREE.PlaneGeometry(w, 1, 1, 14); g.translate(0, 0.5, 0); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i); const k = Math.sin(Math.PI * Math.min(1, y * 1.05)) * 0.8 + 0.2; const x = p.getX(i) * k; const a = y * 2.2; p.setXYZ(i, x * Math.cos(a), y, x * Math.sin(a)); } g.rotateY(rot); return g; };
    const kelpG = mergeGeometries([leaf(0, 1.1), leaf(Math.PI / 2, 0.9), leaf(Math.PI / 4, 0.7)]);
    { const p = kelpG.attributes.position, col = new Float32Array(p.count * 3); const a = new THREE.Color(0x2f5a14), b = new THREE.Color(0xa5c94a); for (let i = 0; i < p.count; i++) { const cc = a.clone().lerp(b, p.getY(i)); col.set([cc.r, cc.g, cc.b], i * 3); } kelpG.setAttribute('color', new THREE.BufferAttribute(col, 3)); }
    kelpG.computeVertexNormals();
    const km = new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: 0.7, side: THREE.DoubleSide });
    const time = { value: 0 };
    km.onBeforeCompile = (sh) => {
      share(sh); void time;
      sh.vertexShader = 'uniform float uTime;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
        vec3 ip = vec3(instanceMatrix[3][0], 0.0, instanceMatrix[3][2]);
        float h = position.y;
        transformed.x += sin(uTime * 1.1 + ip.x * 0.3 + h * 1.6) * 0.18 * h;
        transformed.z += cos(uTime * 0.8 + ip.z * 0.3 + h * 1.3) * 0.14 * h;`);
    };
    const kelp = new THREE.InstancedMesh(kelpG, km, N); kelp.castShadow = true;
    let n = 0, tries = 0;
    while (n < N && tries++ < 20000) {
      // forêts d’algues en groupes
      const gx = Math.floor(Math.random() * 9), gz = Math.floor(Math.random() * 9);
      const x = cx - 150 + gx * 36 + Math.random() * 14, z = cz - 150 + gz * 36 + Math.random() * 14;
      if (!free(x, z, 5, 14)) continue;
      const s = 6 + Math.random() * 14;
      q.setFromAxisAngle(up, Math.random() * 6.28); sc.set(1 + Math.random() * 0.5, s, 1); ps.set(x, land.at(x, z) - 0.1, z);
      kelp.setMatrixAt(n, m4.compose(ps, q, sc)); kelp.setColorAt(n++, c.setHSL(0.18 + Math.random() * 0.1, 0.5, 0.28 + Math.random() * 0.12));
    }
    kelp.count = n; scene.add(kelp);
    let t = 0; anim.push((dt) => { t += dt; time.value = t; });
  }
  // rochers et étoiles de mer
  {
    const rocks = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1, 1), new THREE.MeshStandardMaterial({ color: 0x6d7f8a, roughness: 1, flatShading: true }), 0);
    const star = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2, r = i % 2 ? 0.25 : 0.6; i ? star.lineTo(Math.cos(a) * r, Math.sin(a) * r) : star.moveTo(Math.cos(a) * r, Math.sin(a) * r); }
    const starG = new THREE.ExtrudeGeometry(star, { depth: 0.12, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 2 }); starG.rotateX(-Math.PI / 2);
    const stars = new THREE.InstancedMesh(starG, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6 }), 120);
    rocks.castShadow = true;
    let nr = 0, ns = 0, tries = 0;
    while (tries++ < 8000 && (nr < rocks.count || ns < stars.count)) {
      const x = cx + Math.random() * 300 - 150, z = cz + Math.random() * 300 - 150;
      if (!free(x, z, 3.6, 10)) continue;
      q.setFromAxisAngle(up, Math.random() * 6.28);
      if (Math.random() < 0.45 && nr < rocks.count) { const s = 1 + Math.random() * 3; sc.set(s * 1.2, s * 0.8, s); ps.set(x, s * 0.2, z); rocks.setMatrixAt(nr++, m4.compose(ps, q, sc)); colliders.push({ x, z, r: s * 1.1 }); }
      else if (ns < stars.count) { const s = 0.8 + Math.random() * 0.8; sc.set(s, s, s); ps.set(x, land.at(x, z) + 0.03, z); stars.setMatrixAt(ns, m4.compose(ps, q, sc)); stars.setColorAt(ns++, c.set([0xff7043, 0xffca28, 0xec407a, 0xab47bc][ns % 4])); }
    }
    rocks.count = nr; stars.count = ns; scene.add(rocks, stars);
  }
  // bancs de poissons qui tournent
  {
    const body = new THREE.SphereGeometry(0.35, 10, 8); body.scale(0.55, 0.8, 1.3);
    const tail = new THREE.ConeGeometry(0.3, 0.5, 4); tail.rotateX(Math.PI / 2); tail.translate(0, 0, -0.6);
    const fishG = mergeGeometries([body.toNonIndexed(), tail.toNonIndexed()].map((g) => { for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k); return g; }));
    const schools = [];
    const fishM = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.35, metalness: 0.3 });
    const cols = [0xffa726, 0x29b6f6, 0xffee58, 0xef5350, 0xab47bc, 0x26a69a];
    for (let k = 0; k < 22; k++) {
      const N = 26 + Math.floor(Math.random() * 20);
      const im = new THREE.InstancedMesh(fishG, fishM, N); im.frustumCulled = false;
      const ccol = new THREE.Color(cols[k % cols.length]);
      const offs = []; for (let i = 0; i < N; i++) { offs.push([Math.random() * 6 - 3, Math.random() * 3 - 1.5, Math.random() * 6 - 3, Math.random() * 6]); im.setColorAt(i, ccol.clone().offsetHSL(0, 0, Math.random() * 0.15 - 0.07)); }
      const sp0 = samples[Math.floor(Math.random() * samples.length)];
      schools.push({ im, offs, ox: sp0.x + Math.random() * 30 - 15, oz: sp0.z + Math.random() * 30 - 15, R: 8 + Math.random() * 16, y: 2.5 + Math.random() * 6, sp: (0.12 + Math.random() * 0.15) * (Math.random() < 0.5 ? -1 : 1), ph: Math.random() * 6 });
      scene.add(im);
    }
    // une grande baleine au loin
    const whale = new THREE.Group();
    const wm = mat(0x455a64, null, { rough: 0.6 }), wb = mat(0xcfd8dc, null, { rough: 0.6 });
    mesh(G.sph, wm, 0, 0, 0, 3.2, 2.8, 9, whale); mesh(G.sph, wb, 0, -1, 1.5, 2.6, 1.8, 6.5, whale);
    mesh(G.cone, wm, 0, 0, -9.5, 1.6, 4, 1.2, whale).rotation.x = -Math.PI / 2;
    const fl = mesh(G.box, wm, 0, 0, -11.5, 6, 0.3, 2, whale);
    for (const s of [-1, 1]) mesh(G.box, wm, s * 3.5, -1.2, 2, 4, 0.25, 1.4, whale).rotation.z = s * -0.4;
    for (const s of [-1, 1]) mesh(G.sph, mat(0x111111), s * 2.4, 0.2, 6.4, 0.3, 0.3, 0.3, whale);
    scene.add(whale);
    const mm = new THREE.Matrix4(), qq = new THREE.Quaternion(), e = new THREE.Euler(), s1 = new THREE.Vector3(1, 1, 1), pp = new THREE.Vector3();
    let t = 0;
    anim.push((dt) => {
      t += dt;
      for (const S of schools) {
        const a = t * S.sp + S.ph;
        const bx = S.ox + Math.cos(a) * S.R, bz = S.oz + Math.sin(a) * S.R, by = S.y + Math.sin(a * 2) * 1.5;
        const head = Math.atan2(-Math.sin(a) * S.sp, Math.cos(a) * S.sp);
        S.offs.forEach(([x, y, z, ph], i) => { e.set(0, Math.atan2(-Math.sin(a), Math.cos(a)) * Math.sign(S.sp) + Math.sin(t * 6 + ph) * 0.15, 0); qq.setFromEuler(e); pp.set(bx + x + Math.sin(t + ph) * 0.4, by + y, bz + z); S.im.setMatrixAt(i, mm.compose(pp, qq, s1)); });
        void head;
        S.im.instanceMatrix.needsUpdate = true;
      }
      const wa = t * 0.03;
      whale.position.set(cx + Math.cos(wa) * 110, 30 + Math.sin(t * 0.2) * 2, cz + Math.sin(wa) * 110);
      whale.rotation.y = -wa; fl.rotation.x = Math.sin(t * 0.8) * 0.3;
    });
  }
  // bulles qui montent
  {
    const N = 500; const geo = new THREE.BufferGeometry(); const p = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) { p[i * 3] = cx + Math.random() * 300 - 150; p[i * 3 + 1] = Math.random() * 45; p[i * 3 + 2] = cz + Math.random() * 300 - 150; }
    geo.setAttribute('position', new THREE.BufferAttribute(p, 3));
    const b = new THREE.Points(geo, new THREE.PointsMaterial({ color: 0xe1f5fe, size: 0.28, transparent: true, opacity: 0.7, depthWrite: false }));
    b.frustumCulled = false; scene.add(b);
    anim.push((dt) => { for (let i = 0; i < N; i++) { p[i * 3 + 1] += dt * (1 + (i % 5) * 0.4); p[i * 3] += Math.sin(p[i * 3 + 1] + i) * dt * 0.3; if (p[i * 3 + 1] > 45) p[i * 3 + 1] = 0; } geo.attributes.position.needsUpdate = true; });
    // rayons de lumière
    const rayM = new THREE.MeshBasicMaterial({ color: 0xb3ecff, transparent: true, opacity: 0.06, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
    const rays = [];
    for (let i = 0; i < 30; i++) { const r = mesh(new THREE.CylinderGeometry(1, 4, 40, 10, 1, true), rayM, cx + Math.random() * 280 - 140, 28, cz + Math.random() * 280 - 140, 1, 1, 1, scene); r.rotation.z = 0.25; r.castShadow = r.receiveShadow = false; rays.push(r); }
    let t = 0; anim.push((dt) => { t += dt; rayM.opacity = 0.05 + Math.sin(t * 0.7) * 0.02; });
  }
  return { samples, stations, land, subArrive: new THREE.Vector3(cx - 118, 0, cz - 108), subFace: Math.PI * 0.25, lift: new THREE.Vector3(cx + 80, 0, cz + 101), liftFace: Math.atan2(-6, -7) };
}
