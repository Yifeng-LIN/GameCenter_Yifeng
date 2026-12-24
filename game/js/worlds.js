// Les deux autres grands mondes : la Forêt (à l’est, x ≈ +1000) et le Monde sous-marin (à l’ouest, x ≈ −1000).
// Chaque monde est un grand endroit continu avec son chemin, ses habitants et ses problèmes.
// On voyage entre les mondes en train (ville ↔ forêt), en sous-marin (forêt ↔ mer) et en bulle-ascenseur (mer ↔ ville).
import * as THREE from '../lib/three.module.js';
import { mergeGeometries } from '../lib/addons/utils/BufferGeometryUtils.js';
import { mat, mesh, G } from './world.js';
import { Land, makeWater, makeRoad, fbm, smooth, lerp } from './gfx/land.js';
import { ridge, noise, matTex, U, share, tex as gtex } from './gfx/shared.js';
import { place, plain, scatter, forme, addMats, material } from './gfx/flora.js';
import { FORMES, matiere, rayons, bulles, lueur, papillons, meduses, poissons, arche } from './gfx/decor.js';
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
  // le ruisseau : il traverse la forêt du nord au sud, passe sous cinq petits ponts et finit dans le lac
  const ruis = new THREE.CatmullRomCurve3([[5, 178], [-1, 130], [3, 104], [-2, 86], [0, 72], [2, 54], [0, 36], [-2, 18], [0, 0], [2, -18], [0, -36], [-2, -56], [0, -72], [3, -90], [18, -108], [44, -119], [72, -114]].map(([x, z]) => new THREE.Vector3(x + cx, 0, z + cz))).getSpacedPoints(150);
  const dR = (x, z) => { if (x < cx - 40 || x > cx + 110) return 60; let m = 3600; for (let i = 0; i < ruis.length; i++) { const a = ruis[i].x - x, b = ruis[i].z - z, d = a * a + b * b; if (d < m) m = d; } return Math.sqrt(m); };
  // au bout de chaque allée, droit devant : cascade, chêne géant, champignons géants, arche de pierre
  const FIN = { cascade: [cx + 139, cz + 71], chene: [cx - 137, cz + 36], champis: [cx + 134, cz], arche: [cx - 134, cz - 36] };
  const land = new Land(scene, {
    cx, cz, half: 200, step: 2, far: 800, roads: [samples], roadW: 3, details: ['sousbois', 'sable', 'roche'], tall: 0.8, herbe: 0.7,
    keep: [...stations.map((s) => [s.pos.x + s.nrm.x * 15, s.pos.z + s.nrm.z * 15, 17]), [cx - 114, cz + 102, 20], [cx + 74, cz - 98, 9], [cx + 128, cz + 71, 9], [...FIN.chene, 8], [...FIN.champis, 9], [...FIN.arche, 9]],
    height(x, z, clear) {
      let h = smooth(3, 22, clear) * (fbm(x * 0.03, z * 0.03 + 5, 4) * 9 - 2.4) + smooth(1, 6, clear) * (fbm(x * 0.09, z * 0.09, 3) - 0.4) * 1.2;
      const r = Math.hypot(x - cx, z - cz), far = smooth(172, 330, r); h += far * (30 + ridge(x * 0.0045, z * 0.0045 + 3, 3) * 190 * smooth(190, 420, r)) * (1 - smooth(540, 760, r));
      h = lerp(-smooth(20, 6, lk(x, z)) * 3.4, h, smooth(20, 34, lk(x, z)));
      const d = dR(x, z) + (noise(x * 0.35, z * 0.35) - 0.5) * 0.9; if (d < 18 && lk(x, z) > 14) h = lerp(lerp(-1.25, 0, smooth(1.5, 3.9, d)) * smooth(0.2, 1.6, clear), h, smooth(3.4, 18, d));
      const dx = x - FIN.cascade[0], dz = z - FIN.cascade[1], mare = Math.hypot(x - cx - 128, dz); // la cascade : une falaise, et une mare à ses pieds
      if (mare < 12) h = lerp(-1.3, h, smooth(4, 9.5, mare)); if (Math.abs(dz) < 26 && dx > -4) h = lerp(h, 13 + noise(z * 0.2, 3) * 3, smooth(-4, 0, dx) * smooth(26, 14, Math.abs(dz))); return h;
    },
    color(x, z, h, ny, clear, road, o) {
      const n1 = fbm(x * 0.03, z * 0.03 + 40, 3), n2 = noise(x * 0.15, z * 0.15), c = o.c;
      c.setRGB(0.055, 0.155, 0.028).lerp(cA.setRGB(0.19, 0.30, 0.035), smooth(0.46, 0.66, n1)).lerp(cA.setRGB(0.125, 0.070, 0.032), smooth(0.48, 0.3, n1) * 0.85); c.multiplyScalar(0.7 + n2 * 0.5);
      const dirt = 1 - smooth(-0.6, 1.8 + n2 * 1.6, road); c.lerp(cA.setRGB(0.29, 0.195, 0.115), dirt);
      const sand = Math.max(1 - smooth(21, 25, lk(x, z)), smooth(0, -0.3, h)); c.lerp(cA.setRGB(0.42, 0.36, 0.25), sand);
      const wet = smooth(-0.12, -0.42, h); c.multiplyScalar(1 - wet * 0.45);
      const rock = Math.max(smooth(0.84, 0.66, ny) * smooth(3, 10, h), smooth(70, 110, h + n1 * 40)); c.lerp(cA.setRGB(0.27, 0.27, 0.255), rock);
      const snow = smooth(105, 130, h + n2 * 22) * smooth(0.35, 0.62, ny); c.lerp(cA.setRGB(0.86, 0.9, 0.96), snow);
      o.m[1] = Math.max(sand, dirt * 0.8); o.m[2] = rock * (1 - snow * 0.7); o.m[3] = wet;
      o.g = Math.min(road + 0.1 - n2 * 0.6, sand > 0.25 ? -1 : 5, (smooth(0.3, 0.42, n1) - 0.35) * 4, rock > 0.3 ? -1 : 5); if (h < -0.05) o.g = -1;
      o.flower = smooth(0.48, 0.66, fbm(x * 0.05 + 9, z * 0.05 + 70, 2)) * 0.75 + 0.06;
    },
  });
  // chemin de terre, bordé de pierres rondes
  const road = makeRoad(scene, samples, 2.7, new THREE.MeshStandardMaterial({ color: 0xa8825a, roughness: 1, ...matTex('sable', 1, 1.4) }), land, { wob: 0.12, gap: 2.4 });
  // lac au bout du chemin (avec le sous-marin)
  makeWater(scene, land, W.R, { size: 320, x: cx, z: cz, shallow: 0x5fb59a, deep: 0x12504f }); // une seule nappe pour le lac, le ruisseau et la mare
  for (let a = 0; a < Math.PI * 2; a += 0.2) colliders.push({ x: cx + 88 + Math.cos(a) * 15, z: cz - 110 + Math.sin(a) * 15, r: 3.5 });
  const lakeHit = (x, z) => (x - cx - 88) ** 2 + (z - cz + 110) ** 2 < 24 * 24;
  // gare (arrivée du train venant de la ville)
  const hub = buildStationHub(scene, cx - 114, cz + 102, Math.PI * 0.25, 'Gare de la Forêt', colliders, 0x2e7d32);
  // ponton du sous-marin
  const dock = new THREE.Group(); dock.position.set(cx + 74, 0, cz - 98); scene.add(dock);
  mesh(G.box, mat(0x8d6e63), 4, 0.5, -4, 4, 0.3, 14, dock).rotation.y = -0.8;
  const sub = makeSub(); sub.position.set(cx + 86, 0.6, cz - 108); sub.rotation.y = -0.8; scene.add(sub);
  anim.push(() => { const t = performance.now() / 1000; sub.position.y = 0.6 + Math.sin(t * 1.3) * 0.15; sub.rotation.z = Math.sin(t * 0.9) * 0.04; });
  const extra = [[cx - 114, cz + 102, 24], [cx + 88, cz - 110, 28], [cx + 74, cz - 98, 10], [cx + 128, cz + 71, 13], [...FIN.chene, 11], [...FIN.champis, 11], [...FIN.arche, 11]];
  const free0 = clearOf(samples, stations, extra), vue = (x, z) => Math.abs(x - cx) > 98 && [[1, 71], [-1, 36], [1, 0], [-1, -36]].some(([s, r]) => (x - cx) * s > 0 && Math.abs(z - cz - r) < 7.5), free = (x, z, a, b) => dR(x, z) > 4.6 && !(b > 13 && vue(x, z)) && free0(x, z, a, b);
  // petits ponts de bois là où le chemin croise le ruisseau
  for (const z0 of [72, 36, 0, -36, -72]) {
    let p = null, bd = 1e9; for (const q of samples) { const d = dR(q.x, q.z) + Math.abs(q.z - cz - z0) * 0.5; if (d < bd) { bd = d; p = q; } }
    const L = [], B = (x, y, z, sx, sy, sz) => { const g = new THREE.BoxGeometry(sx, sy, sz); g.translate(x, y, z); L.push(g); };
    for (let k = -9; k <= 9; k++) B(k * 0.52, 0.12 + Math.cos(k / 9 * 1.5) * 0.05, 0, 0.46, 0.12, 6.7 + (k % 3) * 0.12);
    for (const s of [-1, 1]) { for (const x of [-4.6, 0, 4.6]) B(x, 0.75, s * 3.35, 0.24, 1.5, 0.24); B(0, 1.32, s * 3.35, 9.7, 0.16, 0.2); }
    const g = mergeGeometries(L); g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 3).fill(1), 3)); const m = mesh(g, material('bois'), p.x, 0, p.z, 1, 1, 1, scene); m.receiveShadow = true;
  }
  // cascade : un rideau d’eau qui coule, et de l’écume
  {
    const [x, z] = FIN.cascade, eau = new THREE.MeshLambertMaterial({ color: 0xbfeaf2, transparent: true, opacity: 0.9, side: THREE.DoubleSide, emissive: 0x3f7f8c, emissiveIntensity: 0.35, vertexColors: false });
    eau.onBeforeCompile = (sh) => { share(sh); sh.vertexShader = 'varying vec2 vE;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vE = position.xy;'); sh.fragmentShader = 'varying vec2 vE;\n' + sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n { float t = uTime * 2.2, a = sin(vE.x * 3.1 + sin(vE.y * .5 + t) * .6) * .5 + .5, b = sin(vE.x * 7.3 + 2.) * sin(vE.y * 1.3 + t * 2.4 + vE.x) * .5 + .5; diffuseColor.rgb = mix(vec3(.16, .46, .54), vec3(.92, .98, 1.), clamp(a * .45 + b * .5 + smoothstep(-4., -6.6, vE.y) * .6, 0., 1.)); diffuseColor.a *= smoothstep(3.6, 2.9, abs(vE.x) + sin(vE.y * 2. + t) * .25); }'); }; eau.customProgramCacheKey = () => 'cascade';
    const g = new THREE.PlaneGeometry(7.4, 14.5, 10, 14), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const y = P.getY(i); P.setZ(i, y > 6 ? -(y - 6) * 1.6 : (6 - y) * 0.09 + Math.cos(P.getX(i)) * 0.15); } g.computeVertexNormals();
    const c = mesh(g, eau, x - 4.4, 6.4, z, 1, 1, 1, scene); c.rotation.y = -Math.PI / 2; c.castShadow = false; for (const [dx, dz, s] of [[-2.6, -5.2, 2.6], [-2.4, 5.4, 2.9], [-5.6, -6.6, 1.5], [-5.4, 7, 1.7], [-1.4, -8.4, 3.4], [-1.2, 8.8, 3.2]]) { place('roche' + (1 + (Math.abs(dz) | 0) % 3), scene, x + dx, land.at(x + dx, z + dz) - 0.4, z + dz, { s, ry: dz }); colliders.push({ x: x + dx, z: z + dz, r: s * 1.2 }); }
    colliders.push({ x: x + 1, z, r: 4 });
    bulles(scene, Array.from({ length: 70 }, () => [x - 6 + Math.random() * 1.8, Math.random() * 3, z - 3 + Math.random() * 6]), { haut: 2.2, taille: 0.5, vite: 0.7 });
  }
  // chêne géant creux, avec une petite porte de lutin et des fenêtres éclairées
  {
    const [x, z] = FIN.chene, tronc = (() => { const g = new THREE.CylinderGeometry(1, 1, 1, 22, 12, true), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const h = P.getY(i) + 0.5, a = Math.atan2(P.getZ(i), P.getX(i)), rr = (3.1 - h * 1.3 + Math.pow(1 - h, 5) * 2.6) * (1 + Math.cos(a * 6 + h * 1.2) * 0.11 * (1.3 - h)); P.setXYZ(i, Math.cos(a) * rr, h * 15 - 0.5, Math.sin(a) * rr); } const U2 = g.attributes.uv; for (let i = 0; i < U2.count; i++) U2.setXY(i, U2.getX(i) * 4, U2.getY(i) * 5); g.computeVertexNormals(); g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(P.count * 3).fill(1), 3)); return g; })();
    mesh(tronc, material('ecorce'), x, 0, z, 1, 1, 1, scene); for (let k = 0; k < 5; k++) { const a = k / 5 * 6.283; place('chene' + (1 + k % 3), scene, x + Math.cos(a) * 3.4, 8.6 + (k % 2) * 2, z + Math.sin(a) * 3.4, { s: 1.35, ry: a }); } place('chene1', scene, x, 11.5, z, { s: 1.5 });
    const p = new THREE.Group(); p.position.set(x + 4.3, 0, z); p.rotation.y = Math.PI / 2; scene.add(p); const bois = mat(0xa8542a, null, { rough: 0.7 }), clair = mat(0xffd98a, null, { emissive: 0xffb63f, ei: 1.3 });
    mesh(G.cyl, mat(0x5b3a22), 0, 1.7, -0.6, 1.5, 1.2, 1.5, p).rotation.x = Math.PI / 2; mesh(G.box, mat(0x5b3a22), 0, 0.8, -0.6, 3, 1.7, 1.2, p); mesh(G.cyl, bois, 0, 1.7, -0.5, 1.2, 1.2, 1.2, p).rotation.x = Math.PI / 2; mesh(G.box, bois, 0, 0.85, -0.5, 2.4, 1.7, 1.2, p); mesh(G.sph, mat(0xf0b840, null, { metal: 0.8, rough: 0.3 }), 0.75, 1.3, 0.14, 0.13, 0.13, 0.13, p);
    for (const [wx, wy, s] of [[-1, 5.4, 0.62], [1.1, 7, 0.5]]) { mesh(G.cyl, mat(0x5b3a22), wx, wy, -1.7, s * 1.28, 0.9, s * 1.28, p).rotation.x = Math.PI / 2; mesh(G.cyl, clair, wx, wy, -1.6, s, 0.9, s, p).rotation.x = Math.PI / 2; } colliders.push({ x, z, r: 4.6 });
  }
  // le rond des champignons géants, et l’arche de pierre moussue
  { const [x, z] = FIN.champis; for (const [dx, dz, s, n] of [[6, -1, 6, 1], [3, -7, 4.2, 1], [4, 7, 4.8, 1], [9, 5, 7, 1], [10, -8, 6.4, 1], [-2, 9.5, 2.6, 2], [-1, -10, 3, 2]]) { place('champi' + n, scene, x + dx, land.at(x + dx, z + dz) - 0.1, z + dz, { s: s * 0.8, ry: dx + dz }); colliders.push({ x: x + dx, z: z + dz, r: s * 0.22 }); } }
  { const [x, z] = FIN.arche, a = arche(8.5, 2.1, 3), c = new Float32Array(a.attributes.position.count * 3); for (let i = 0; i < c.length / 3; i++) { const m = smooth(0.1, 0.75, a.attributes.normal.getY(i) + noise(i * 0.7, 2) * 0.4 - 0.2); c.set([1 - m * 0.62, 1 - m * 0.3, 1 - m * 0.75], i * 3); } a.setAttribute('color', new THREE.BufferAttribute(c, 3)); mesh(a, material('roche'), x, 0, z, 1, 1, 1, scene).rotation.y = Math.PI / 2; for (const s of [-1, 1]) colliders.push({ x, z: z + s * 8.5, r: 3 }); }

  // forêt : sapins, chênes et bouleaux par bosquets ; fougères, buissons, champignons, rochers moussus, troncs couchés
  W.plantForest = () => {
    const r = Math.random, T = {}, put = (n, o) => (T[n] ||= []).push(o), C = () => new THREE.Color(), hub2 = extra;
    const ok = (x, z, a, b) => !lakeHit(x, z) && free(x, z, a, b); void hub2;
    const grid = new Map(), key = (x, z) => Math.floor(x / 5) + ',' + Math.floor(z / 5);
    colliders.forEach((k) => grid.set(key(k.x, k.z), 1));
    let n = 0, tries = 0;
    while (n < 1250 && tries++ < 30000) {
      const x = cx + r() * 370 - 185, z = cz + r() * 370 - 185, y = land.at(x, z), d = land.road(x, z);
      if (y > 42 || !ok(x, z, 7.5, 21) || grid.has(key(x, z))) continue;
      grid.set(key(x, z), 1); const k = noise(x * 0.02, z * 0.02 + 9) + (r() - 0.5) * 0.35, s = (d < 12 ? 0.72 : 0.95) + r() * (d < 22 ? 0.3 : 0.6), o = { x, y: y - 0.12, z, s, ry: r() * 6.3 };
      if (k > 0.5) put(r() < 0.6 ? 'sapin1' : 'sapin2', { ...o, c: C().setHSL(0.34 + r() * 0.05, 0.36, 0.2 + r() * 0.08) });
      else if (k > 0.4) put('bouleau', { ...o, c: C().setHSL(0.17 + r() * 0.06, 0.55, 0.34 + r() * 0.1) });
      else put('chene' + (1 + Math.floor(r() * 3)), { ...o, c: r() < 0.09 ? C().setHSL(0.07 + r() * 0.05, 0.75, 0.42) : C().setHSL(0.21 + r() * 0.09, 0.58, 0.2 + r() * 0.13) });
      colliders.push({ x, z, r: 0.6 * s }); n++;
    }
    const many = (N, a, b, f) => { let m = 0; for (let i = 0; i < N * 8 && m < N; i++) { const x = cx + r() * 320 - 160, z = cz + r() * 320 - 160; if (!ok(x, z, a, b) || land.at(x, z) > 14) continue; if (f(x, land.at(x, z), z) !== false) m++; } };
    many(2300, 3.9, 12, (x, y, z) => { if (noise(x * 0.06, z * 0.06 + 20) < 0.4) return false; put('fougere', { x, y: y - 0.05, z, s: 0.8 + r() * 1.1, ry: r() * 6.3, c: C().setHSL(0.23 + r() * 0.09, 0.62, 0.24 + r() * 0.16) }); });
    many(330, 5.5, 17, (x, y, z) => { const s = 0.7 + r() * 0.8; put(r() < 0.5 ? 'buisson1' : 'buisson2', { x, y: y - 0.1, z, s, ry: r() * 6.3, c: C().setHSL(0.22 + r() * 0.1, 0.55, 0.27 + r() * 0.14) }); });
    many(80, 4.2, 11, (x, y, z) => { const n = r() < 0.6 ? 'champi1' : 'champi2'; for (let k = 0, N = 2 + r() * 4; k < N; k++) { const a = k * 2.2, d = k ? 0.7 + r() * 0.8 : 0, X = x + Math.cos(a) * d, Z = z + Math.sin(a) * d; put(n, { x: X, y: land.at(X, Z), z: Z, s: (k ? 0.4 : 1) * (0.8 + r() * 0.8), ry: r() * 6.3 }); } });
    many(120, 6, 17, (x, y, z) => { const s = 0.5 + r() * 1.5; put('roche' + (1 + Math.floor(r() * 3)), { x, y: y - 0.2 * s, z, s, ry: r() * 6.3, c: C().setHSL(0.2, 0.12, 0.8) }); colliders.push({ x, z, r: s * 1.3 }); });
    many(36, 6, 18, (x, y, z) => { put('souche', { x, y, z, s: 0.8 + r() * 0.5, ry: r() * 6.3 }); colliders.push({ x, z, r: 1 }); });
    many(46, 7.5, 19, (x, y, z) => { const a = r() * 6.3; if (noise(x * 0.4, z * 0.4) < 0.5) put('champi2', { x: x + Math.sin(a) * 0.9, y, z: z + Math.cos(a) * 0.9, s: 0.6 }); for (let k = 0; k < 4; k++) put('fougere', { x: x + Math.cos(a) * (k * 1.5 - 2.4) + Math.sin(a) * 1.1, y: y - 0.05, z: z - Math.sin(a) * (k * 1.5 - 2.4) + Math.cos(a) * 1.1, s: 0.7 + r() * 0.5, ry: r() * 6, c: C().setHSL(0.25, 0.6, 0.3) }); put('tronc', { x, y, z, s: 1.15, ry: a }); for (const k of [-2, 0, 2]) colliders.push({ x: x + Math.cos(a) * k, z: z - Math.sin(a) * k, r: 0.8 }); });
    for (let a = 0; a < 60; a++) { const t = r() * 6.3, R = 18 + r() * 2.5, x = cx + 88 + Math.cos(t) * R, z = cz - 110 + Math.sin(t) * R; if (Math.hypot(x - cx - 76, z - cz + 98) > 8) put('roseau', { x, y: land.at(x, z) - 0.1, z, s: 0.8 + r() * 0.5, ry: r() * 6.3 }); }
    // le long du ruisseau : galets, joncs et fougères
    ruis.forEach((p, i) => { if (i % 2 || lakeHit(p.x, p.z) || land.road(p.x, p.z) < 2.5) return; for (const s of [-1, 1]) { const q = ruis[Math.min(i + 1, ruis.length - 1)], l = Math.hypot(q.x - p.x, q.z - p.z) || 1, d = 2.6 + r() * 1.3, x = p.x + (q.z - p.z) / l * s * d, z = p.z - (q.x - p.x) / l * s * d, y = land.at(x, z), k = r(); if (k < 0.45) put('caillou', { x, y: y - 0.1, z, s: 0.3 + r() * 0.5, ry: r() * 6 }); else if (k < 0.62) put('roseau', { x, y: y - 0.1, z, s: 0.6 + r() * 0.4, ry: r() * 6 }); else put('fougere', { x, y, z, s: 0.8 + r() * 0.6, ry: r() * 6, c: C().setHSL(0.25, 0.65, 0.33) }); } });
    for (const k in T) scatter(scene, k, T[k], { near: k === 'fougere' ? 40 : /champi|roche|roseau/.test(k) ? 26 : 50, far: /fougere|champi|caillou|roseau/.test(k) ? 95 : 400, cast: !/fougere|roseau|caillou/.test(k) });
    scatter(scene, 'caillou', road.stones.map(([x, y, z, ry, sx]) => ({ x: x + (r() - 0.5) * 0.7, y: y - 0.08, z: z + (r() - 0.5) * 0.7, ry: ry * 9, s: 0.16 + sx * 0.12 * (0.6 + r()) })), { near: 60, far: 70, cast: false });
  };
  // lucioles (brillent grâce au bloom) et rayons de soleil
  {
    const N = 220; const geo = new THREE.BufferGeometry(); const p = new Float32Array(N * 3); const base = [];
    for (let i = 0; i < N; i++) { base.push([cx + Math.random() * 300 - 150, 0.8 + Math.random() * 4, cz + Math.random() * 300 - 150, Math.random() * 6]); }
    geo.setAttribute('position', new THREE.BufferAttribute(p, 3));
    const pts = new THREE.Points(geo, new THREE.PointsMaterial({ map: lueur(), color: 0xfff08a, size: 0.55, transparent: true, opacity: 0.95, depthWrite: false, blending: THREE.AdditiveBlending }));
    pts.frustumCulled = false; scene.add(pts);
    let t = 0;
    anim.push((dt) => { t += dt; base.forEach(([x, y, z, ph], i) => { p[i * 3] = x + Math.sin(t * 0.4 + ph) * 2; p[i * 3 + 1] = y + Math.sin(t * 0.9 + ph * 2) * 0.6; p[i * 3 + 2] = z + Math.cos(t * 0.3 + ph) * 2; }); geo.attributes.position.needsUpdate = true; });
    // voiles de soleil entre les arbres, le long du chemin
    const L = []; for (let i = 12, k = 0; i < samples.length - 8; i += 14, k++) { const p = samples[i], q = samples[i + 2], l = Math.hypot(q.x - p.x, q.z - p.z) || 1, d = (k % 2 ? 1 : -1) * (7 + (k * 37 % 11)); const x = p.x + (q.z - p.z) / l * d, z = p.z - (q.x - p.x) / l * d; L.push([x, land.at(x, z) - 0.5, z, 3.5 + k % 3 * 1.6, 24 + k % 4 * 3]); }
    rayons(scene, L, 0xffe2a0, 0.32);
    const cols = [0xffb52e, 0xff7a45, 0x6fc3ff, 0xffffff, 0xd98bff, 0xfff04d], P = []; for (let i = 0; i < 70; i++) { const p = samples[(i * 7 + 5) % samples.length], a = i * 2.4, d = 4 + i * 1.7 % 7, x = p.x + Math.cos(a) * d, z = p.z + Math.sin(a) * d; P.push({ x, y: land.at(x, z) + 1.3 + i % 4 * 0.6, z, s: 0.8 + i % 3 * 0.3, c: cols[i % 6] }); } papillons(scene, P);
  }
  return { samples, stations, land, roadStones: road.stones, hub: { ...hub, label: 'train' }, subDock: new THREE.Vector3(cx + 72, 0, cz - 94), subFace: Math.atan2(-16, 16) };
}

// petit sous-marin jaune
export function makeSub() {
  const g = new THREE.Group();
  const y = mat(0xffca28, null, { rough: 0.35, metal: 0.2 }), d = mat(0x37474f, null, { metal: 0.6, rough: 0.3 }), glass = new THREE.MeshPhysicalMaterial({ color: 0x9be7ff, roughness: 0.05, transparent: true, opacity: 0.7 });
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
  // au bout de chaque allée, droit devant : épave, temple englouti, grande arche, perle géante
  const FIN = { epave: [cx + 137, cz - 72], temple: [cx - 136, cz - 36], arche: [cx + 131, cz], perle: [cx - 134, cz + 36] };
  // fond de sable en dunes, avec des collines de roche au loin ; la lumière qui danse est dans tous les matériaux (uCaust)
  const land = new Land(scene, {
    cx, cz, half: 200, step: 2, far: 420, roads: [samples], roadW: 3, details: ['sable', 'sable', 'roche'], tall: 1.9, herbe: 0.55, algue: 1,
    keep: [...stations.map((s) => [s.pos.x + s.nrm.x * 15, s.pos.z + s.nrm.z * 15, 17]), [cx - 126, cz - 118, 13], [cx + 86, cz + 108, 13], ...Object.values(FIN).map((p) => [...p, 11])],
    height(x, z, clear) {
      const dune = Math.sin(x * 0.55 + Math.sin(z * 0.16) * 2.4 + fbm(x * 0.05, z * 0.05, 2) * 7) * 0.09;
      let h = smooth(3, 20, clear) * (fbm(x * 0.028, z * 0.028 + 5, 4) * 13 - 4.2) + dune * smooth(0, 3, clear);
      const r = Math.hypot(x - cx, z - cz); h += smooth(158, 235, r) * (14 + ridge(x * 0.012, z * 0.012, 4) * 48); return h;
    },
    color(x, z, h, ny, clear, road, o) {
      const n1 = fbm(x * 0.03, z * 0.03 + 40, 3), n2 = noise(x * 0.15, z * 0.15), c = o.c;
      c.setRGB(0.78, 0.62, 0.38).lerp(cA.setRGB(0.62, 0.50, 0.36), smooth(0.4, 0.65, n1)); c.multiplyScalar(0.88 + n2 * 0.24);
      const rose = smooth(0.56, 0.7, fbm(x * 0.045 + 11, z * 0.045 + 30, 3)); c.lerp(cA.setRGB(0.62, 0.30, 0.34), rose * 0.55); // sable de corail rose
      const rock = Math.max(smooth(0.87, 0.68, ny), smooth(9, 16, h + n1 * 6)); c.lerp(cA.setRGB(0.20, 0.17, 0.30), rock);
      // prairies d’algues : vertes, dorées ou pourpres selon l’endroit
      const weed = smooth(0.50, 0.57, fbm(x * 0.05 + 60, z * 0.05, 3)) * (1 - rock), t = fbm(x * 0.022 + 5, z * 0.022 + 90, 2); cA.setRGB(0.025, 0.21, 0.09); if (t > 0.56) cA.setRGB(0.30, 0.035, 0.16); else if (t < 0.43) cA.setRGB(0.32, 0.21, 0.02); c.lerp(cA, weed * smooth(1, 4, road) * 0.92);
      o.m[1] = 1 - rock; o.m[2] = rock; o.g = Math.min(road - 1.6 - n2, (weed - 0.45) * 5, clear + 4); o.flower = 0;
    },
  });
  // chemin de sable clair, bordé de coquillages et de perles qui luisent
  const road = makeRoad(scene, samples, 2.6, new THREE.MeshStandardMaterial({ color: 0xfff0cf, roughness: 1, ...matTex('sable', 1, 0.9) }), land, { wob: 0.16, gap: 1.7 });
  forme('coquillage', FORMES.coquillage(), 'corail'); addMats({ perle: () => new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0x66ffe0, emissiveIntensity: 0.9, roughness: 0.2, vertexColors: true }) });
  { const g = new THREE.SphereGeometry(0.17, 7, 5); g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 3).fill(1), 3)); forme('perlette', g, 'perle'); }
  { const A = [], B = [], cc = [0xffb8a0, 0xffe2b0, 0xf7a8c8, 0xfff4e4, 0xd8b0f0]; road.stones.forEach(([x, y, z, ry, sx], i) => { if (i % 6 < 2) B.push({ x, y: y + 0.14, z, s: 1, ry }); else A.push({ x: x + Math.sin(i * 7) * 0.35, y: y - 0.02, z: z + Math.cos(i * 5) * 0.35, ry: ry * 9, s: 0.55 + sx * 0.35 * (1 + Math.sin(i * 3)), c: new THREE.Color(cc[i * 7 % 5]) }); }); scatter(scene, 'coquillage', A, { near: 60, far: 70, cast: false }); scatter(scene, 'perlette', B, { near: 80, far: 95, cast: false, tint: false }); }
  // surface de l’eau vue d’en dessous
  const surf = new THREE.Mesh(new THREE.PlaneGeometry(420, 420), new THREE.MeshBasicMaterial({ color: 0x9fe6f5, transparent: true, opacity: 0.6, depthWrite: false }));
  surf.rotation.x = Math.PI / 2; surf.position.set(cx, 46, cz); scene.add(surf);
  // arrivée : sous-marin posé + bulle-ascenseur vers la ville
  const sub = makeSub(); sub.position.set(cx - 126, 0.2, cz - 118); sub.rotation.y = Math.PI * 0.25; scene.add(sub);
  colliders.push({ x: cx - 126, z: cz - 118, r: 4 });
  anim.push(() => { sub.userData.prop.rotation.z += 0.05; });
  const lift = new THREE.Group(); lift.position.set(cx + 86, 0, cz + 108); scene.add(lift);
  const glassM = new THREE.MeshPhysicalMaterial({ color: 0xcff6ff, roughness: 0.05, transparent: true, opacity: 0.35, side: THREE.DoubleSide });
  mesh(G.cyl, mat(0x546e7a, null, { metal: 0.7, rough: 0.3 }), 0, 0.3, 0, 4.5, 0.6, 4.5, lift);
  mesh(new THREE.CylinderGeometry(4, 4, 48, 32, 1, true), glassM, 0, 24, 0, 1, 1, 1, lift).castShadow = false;
  const cab = new THREE.Group(); lift.add(cab);
  mesh(G.sph, glassM, 0, 2.6, 0, 3, 2.6, 3, cab).castShadow = false; mesh(G.tor, mat(0xffca28, null, { metal: 0.5 }), 0, 2.6, 0, 3, 3, 3, cab).rotation.x = Math.PI / 2;
  anim.push(() => { cab.position.y = (Math.sin(performance.now() / 4000) * 0.5 + 0.5) * 2; });
  colliders.push({ x: cx + 86, z: cz + 108, r: 3.2 });
  const extra = [[cx - 126, cz - 118, 14], [cx + 86, cz + 108, 14], ...Object.values(FIN).map((p) => [...p, 12])];
  const free = clearOf(samples, stations, extra);

  // ---------- les grands repères ----------
  const blancs = (g) => { g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 3).fill(1), 3)); return g; };
  const TC = {}, corail = (n, x, y, z, s, c) => (TC[n] ||= []).push({ x, y, z, s, ry: x * 3 + z, c: new THREE.Color(c) }), VIF = [0xff4f45, 0xff8a2c, 0xb04df0, 0xffc91f, 0x18c8d8, 0xff4b98, 0x86dc3a, 0xfff0d0];
  const porte = (x, z, ry, R, r, g) => { // arche de pierre violette couverte de coraux
    const a = arche(R, r, g), P = a.attributes.position, N = a.attributes.normal, c = new Float32Array(P.count * 3), m = new THREE.Matrix4().makeRotationY(ry).setPosition(x, land.at(x, z), z), v = new THREE.Vector3();
    for (let i = 0; i < P.count; i++) { const k = 0.6 + noise(i * 0.9, g) * 0.6, u = Math.max(0, N.getY(i)); c.set([0.62 * k + u * 0.35, 0.5 * k + u * 0.16, 0.78 * k + u * 0.1], i * 3); if (N.getY(i) > 0.45 && i % 3 === 0) { v.fromBufferAttribute(P, i).applyMatrix4(m); corail(['corail1', 'corail3', 'corail1', 'anemone'][i % 4], v.x, v.y - 0.25, v.z, 0.7 + (i % 5) * 0.16, VIF[(i * 5 + g) % 8]); } }
    a.setAttribute('color', new THREE.BufferAttribute(c, 3)); mesh(a, material('roche'), x, land.at(x, z), z, 1, 1, 1, scene).rotation.y = ry; for (const s of [-1, 1]) colliders.push({ x: x + Math.cos(ry) * R * s, z: z - Math.sin(ry) * R * s, r: r * 1.5 });
  };
  porte(FIN.arche[0], FIN.arche[1], Math.PI / 2, 11, 2.6, 4); porte(FIN.arche[0] + 9, FIN.arche[1] + 13, 1.1, 6, 1.6, 5);
  for (const [x0, z0] of [[0, -36], [0, 36]]) { let i = 0, bd = 1e9; samples.forEach((p, j) => { const d = Math.hypot(p.x - cx - x0, p.z - cz - z0); if (d < bd) { bd = d; i = j; } }); const p = samples[i], q = samples[i + 2]; porte(p.x, p.z, Math.atan2(q.x - p.x, q.z - p.z), 10.2, 1.9, 7 + z0); }
  { // épave d’un vieux bateau, couchée sur le sable
    const [x, z] = FIN.epave, e = place('epave', scene, x + 3, -0.3, z + 1, { s: 2.3, ry: 0.5 }); e.rotation.z = 0.1; for (const [a, b] of [[-5, 4], [0, 2], [5, -1], [9, -4]]) colliders.push({ x: x + 3 + a, z: z + 1 + b, r: 3.6 }); for (let k = 0; k < 12; k++) corail(k % 3 ? 'corail1' : 'anemone', x - 8 + k * 1.5, land.at(x - 8 + k * 1.5, z + 9 - k) - 0.1, z + 9 - k + Math.sin(k * 4) * 1.5, 0.9 + k % 4 * 0.25, VIF[k * 3 % 8]);
  }
  { // temple englouti : colonnes, marches et fronton
    const [x, z] = FIN.temple, p = new THREE.Group(); p.position.set(x, 0, z); p.rotation.y = Math.PI / 2; scene.add(p); const pi = material('pierre'), bl = (sx, sy, sz) => { const g = blancs(new THREE.BoxGeometry(sx, sy, sz)), q = g.attributes.uv; for (let i = 0; i < q.count; i++) q.setXY(i, q.getX(i) * sx * 0.3, q.getY(i) * Math.max(sy, sz) * 0.3); return g; };
    const cy = (r0, r1, h) => { const g = blancs(new THREE.CylinderGeometry(r0, r1, h, 12, 1)), n = g.attributes.uv; for (let i = 0; i < n.count; i++) n.setXY(i, n.getX(i) * 3, n.getY(i) * h * 0.3); return g; }, M = (g, a, b, c, rz = 0, ry = 0) => { const o = mesh(g, pi, a, b, c, 1, 1, 1, p); o.rotation.set(0, ry, rz); return o; };
    for (let k = 0; k < 3; k++) M(bl(17 - k * 1.6, 0.5, 13 - k * 1.6), 0, 0.2 + k * 0.45, -4); [-6, -2, 2, 6].forEach((a, i) => { const h = [8, 8, 8, 4.2][i]; M(cy(0.68, 0.82, h), a, 1.3 + h / 2, 0); if (h > 5) M(bl(2, 0.6, 2), a, 1.3 + h + 0.3, 0); const h2 = [3.4, 8, 6, 8][i]; M(cy(0.68, 0.82, h2), a, 1.3 + h2 / 2, -8); }); M(bl(10.4, 1, 1.9), -2, 10.4, 0); M(cy(0.68, 0.82, 6), 7.6, 0.8, 5, 1.5, 0.5); M(bl(2, 0.6, 2), 3.4, 0.6, 6.4, 0.3, 0.7);
    { const g = new THREE.CylinderGeometry(3.4, 3.4, 1.2, 3, 1); g.rotateX(-Math.PI / 2); g.scale(1.5, 0.75, 1); M(blancs(g), -2, 12.2, 0); }
    for (const [a, b, r] of [[0, -4, 5], [0, 4, 5], [-7, 0, 5], [1, -7, 3], [1, 7, 3]]) colliders.push({ x: x + a, z: z + b, r }); for (let k = 0; k < 10; k++) corail(k % 2 ? 'corail1' : 'corail3', x + 7 + Math.sin(k * 3) * 1.5, land.at(x + 7, z + k * 2 - 9) - 0.1, z + k * 2 - 9, 0.8 + k % 3 * 0.3, VIF[k * 5 % 8]);
  }
  { // coquille géante et sa perle
    const [x, z] = FIN.perle, V = (up) => { const g = new THREE.SphereGeometry(1, 30, 9, 0, Math.PI * 2, 0, Math.PI / 2), P = g.attributes.position, c = new Float32Array(P.count * 3), k = new THREE.Color(); for (let i = 0; i < P.count; i++) { const a = Math.atan2(P.getZ(i), P.getX(i)), y = P.getY(i), w = Math.cos(a * 9), r = (1 + w * 0.07 * (1 - y)) * 4.6; P.setXYZ(i, P.getX(i) * r, y * 1.7, P.getZ(i) * r * 0.86 + 4); k.set(up ? 0xf28ac0 : 0xe77fb4).lerp(cA.set(0xfff0e6), 0.35 + w * 0.3); c.set([k.r, k.g, k.b], i * 3); } g.computeVertexNormals(); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); return g; };
    const p = new THREE.Group(); p.position.set(x - 3, 1.7, z); p.rotation.y = Math.PI / 2; scene.add(p); const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.4, side: THREE.DoubleSide }); const bas = mesh(V(0), m, 0, 0, 0, 1, 1, 1, p); bas.rotation.x = Math.PI; bas.position.z = 8; bas.rotation.x = Math.PI; bas.rotation.y = 0; const haut = mesh(V(1), m, 0, 0.1, 0, 1, 1, 1, p); anim.push(() => { haut.rotation.x = -0.75 + Math.sin(performance.now() / 1700) * 0.12; });
    mesh(G.sph, new THREE.MeshPhysicalMaterial({ color: 0xfff6fb, roughness: 0.12, clearcoat: 1, emissive: 0xffc8e8, emissiveIntensity: 0.55 }), 0, 0.5, 4.4, 1.5, 1.5, 1.5, p); colliders.push({ x: x + 1, z, r: 5 }); for (let k = 0; k < 9; k++) { const a = k * 0.7 - 2.8; corail('anemone', x + 1 + Math.cos(a) * 6.6, 0, z + Math.sin(a) * 6.6, 0.8 + k % 3 * 0.3, VIF[k * 3 % 8]); }
  }

  // coraux, éponges, anémones, algues géantes, rochers
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), ps = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), c = new THREE.Color();
  {
    // récif : coraux branchus, cerveaux, éponges, tables, anémones — par massifs de couleurs
    const r = Math.random, T = TC, cols = VIF; let n = 0, tries = 0;
    // jardins de corail tout au long du chemin : chaque massif a sa couleur, les plus hauts derrière
    for (let i = 6, k = 0; i < samples.length - 4; i += 5, k++) {
      const p = samples[i], q = samples[i + 2], l = Math.hypot(q.x - p.x, q.z - p.z) || 1, sd = k % 2 ? 1 : -1, d0 = 6.3 + r() * 3; const x0 = p.x + (q.z - p.z) / l * d0 * sd, z0 = p.z - (q.x - p.x) / l * d0 * sd; if (!free(x0, z0, 5.6, 11)) continue; const c0 = Math.floor(r() * 8);
      for (let j = 0, N = 4 + r() * 5; j < N; j++) { const a = r() * 6.3, d = r() * 2.6, x = x0 + Math.cos(a) * d, z = z0 + Math.sin(a) * d; if (land.road(x, z) < 1.7) continue; const h = land.road(x, z), nm = h < 3 ? ['anemone', 'corail3', 'corail2'][j % 3] : ['corail1', 'corail1', 'corail3', 'corail4'][j % 4]; T[nm] ||= []; T[nm].push({ x, y: land.at(x, z) - 0.1, z, s: h < 3 ? 0.45 + r() * 0.45 : 0.8 + r() * 0.9, ry: r() * 6.3, c: new THREE.Color(cols[(c0 + (j % 3 === 2 ? 3 : 0)) % 8]) }); }
    }
    while (n < 560 && tries++ < 20000) {
      const x = cx + r() * 320 - 160, z = cz + r() * 320 - 160; if (noise(x * 0.055, z * 0.055 + 4) < 0.47 && r() < 0.85) continue; if (!free(x, z, 5, 14) || land.at(x, z) > 16) continue;
      const k = r(), name = k < 0.45 ? 'corail1' : k < 0.6 ? 'corail2' : k < 0.76 ? 'corail3' : k < 0.86 ? 'corail4' : 'anemone', s = (name === 'corail4' ? 1 : 0.8) + r() * 1.3;
      (T[name] ||= []).push({ x, y: land.at(x, z) - 0.1, z, s, ry: r() * 6.3, c: new THREE.Color(cols[Math.floor((noise(x * 0.04 + 50, z * 0.04) * 1.6 + r() * 0.5) * cols.length) % cols.length]) });
      if (s > 1.4) colliders.push({ x, z, r: s * 0.6 }); n++;
    }
    for (let i = 0, m = 0; i < 4000 && m < 130; i++) { const x = cx + r() * 340 - 170, z = cz + r() * 340 - 170; if (!free(x, z, 6.5, 16)) continue; const s = 0.7 + r() * 2.4; (T['roche' + (1 + Math.floor(r() * 3))] ||= []).push({ x, y: land.at(x, z) - 0.3 * s, z, s, ry: r() * 6.3, c: new THREE.Color(0x9fb4c4) }); colliders.push({ x, z, r: s * 1.3 }); m++; }
    for (const k in T) scatter(scene, k, T[k], { near: 24, far: 100 });
  }
  // forêts d’algues géantes qui ondulent, en retrait du chemin
  {
    addMats({ laminaire: () => { const m = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }); m.onBeforeCompile = (sh) => { share(sh); sh.vertexShader = 'uniform float uTime;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
        { vec3 ip = vec3(instanceMatrix[3][0], 0.0, instanceMatrix[3][2]); float h = position.y; transformed.x += (sin(uTime * 1.1 + ip.x * 0.3 + h * 4.) * .9 + sin(uTime * .5 + ip.z * .2) * .8) * h; transformed.z += cos(uTime * 0.8 + ip.z * 0.3 + h * 3.4) * 0.8 * h; }`); }; m.customProgramCacheKey = () => 'laminaire'; return m; } });
    forme('kelp', plain('laminaire'), 'laminaire'); const L = []; let tries = 0;
    while (L.length < 520 && tries++ < 20000) {
      const x = cx - 150 + Math.floor(Math.random() * 9) * 36 + Math.random() * 14, z = cz - 150 + Math.floor(Math.random() * 9) * 36 + Math.random() * 14; if (!free(x, z, 9, 15)) continue;
      const h = 7 + Math.random() * 13, w = 1.1 + h * 0.05; L.push({ x, y: land.at(x, z) - 0.1, z, s: w, sy: h / w, ry: Math.random() * 6.3, cols: { laminaire: c.setHSL(0.13 + Math.random() * 0.2, 0.75, 0.2 + Math.random() * 0.16).clone() } });
    }
    scatter(scene, 'kelp', L, { near: 100, far: 100, cast: false });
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
    const cols = [0xff9a1f, 0x2fc0ff, 0xffe13a, 0xff4f4a, 0xc460ff, 0x2fe0b0, 0xff7ac0], bancs = [];
    for (let k = 0; k < 34; k++) { const p = samples[Math.floor((k + 0.5) / 34 * (samples.length - 1))], a = k * 2.4, d = 7 + k % 3 * 3, gros = k % 3 === 0; bancs.push({ x: p.x + Math.cos(a) * d, z: p.z + Math.sin(a) * d, y: gros ? 3.4 + k % 4 : 2.2 + k % 5 * 1.1, R: 5 + k % 4 * 3, n: gros ? 9 : 22, s: gros ? 1.55 : 0.75, c: cols[k % 7], v: (0.14 + k % 4 * 0.05) * (k % 2 ? 1 : -1) }); }
    poissons(scene, bancs, anim, () => scene.visible, W.R.camera.position);
    // méduses, et tortues qui planent au-dessus du chemin
    const Q = []; for (let k = 0; k < 26; k++) { const p = samples[(k * 19 + 9) % samples.length], a = k * 1.9, d = 10 + k % 4 * 4, x = p.x + Math.cos(a) * d, z = p.z + Math.sin(a) * d; Q.push({ x, y: Math.max(0, land.at(x, z)) + 6 + k % 5 * 1.6, z, s: 0.9 + k % 3 * 0.45, c: [0xff9ad8, 0x9fb4ff, 0xffc890, 0xa8fff0][k % 4] }); } meduses(scene, Q);
    for (let k = 0; k < 3; k++) { const t = place('tortue_l', scene, 0, 0, 0, { s: 1.5 }), a0 = k * 2.1, x0 = cx + (k - 1) * 58, z0 = cz + (k % 2 ? 18 : -20); let u = 0; anim.push((dt) => { if (!scene.visible) return; u += dt * 0.13; const a = u + a0; t.position.set(x0 + Math.cos(a) * 20, 9 + Math.sin(a * 2) * 1.4, z0 + Math.sin(a) * 20); t.rotation.set(Math.sin(a * 3) * 0.08, -a, 0.18); }); }
    // une grande baleine au loin
    const whale = new THREE.Group();
    const fl = place('baleine', whale, 0, 0, 0, { s: 1.9 });
    scene.add(whale);
        let t = 0;
    anim.push((dt) => {
      t += dt;
      const wa = t * 0.03;
      whale.position.set(cx + Math.cos(wa) * 110, 30 + Math.sin(t * 0.2) * 2, cz + Math.sin(wa) * 110);
      whale.rotation.y = -wa; fl.rotation.x = Math.sin(t * 0.8) * 0.06;
    });
  }
  // bulles qui montent
  {
    const P = []; for (let k = 0; k < 260; k++) P.push([cx + Math.random() * 300 - 150, Math.random() * 45, cz + Math.random() * 300 - 150]);
    for (let k = 0; k < 26; k++) { const p = samples[(k * 19 + 3) % samples.length], a = k * 2.7, d = 5 + k % 3 * 2, x = p.x + Math.cos(a) * d, z = p.z + Math.sin(a) * d; for (let j = 0; j < 16; j++) P.push([x + Math.random() * 0.6, Math.random() * 45, z + Math.random() * 0.6]); } // petites sources de bulles
    bulles(scene, P, { taille: 0.42 });
    // rayons de lumière
    const L = []; for (let i = 8, k = 0; i < samples.length - 8; i += 15, k++) { const p = samples[i], a = k * 2.4, d = 8 + k * 37 % 12, x = p.x + Math.cos(a) * d, z = p.z + Math.sin(a) * d; L.push([x, land.at(x, z) - 0.5, z, 4 + k % 3 * 2, 38]); } rayons(scene, L, 0xa8f0ff, 0.2);
  }
  return { samples, stations, land, subArrive: new THREE.Vector3(cx - 118, 0, cz - 108), subFace: Math.PI * 0.25, lift: new THREE.Vector3(cx + 80, 0, cz + 101), liftFace: Math.atan2(-6, -7) };
}
