// 3D 世界：一座连续的城市。从城郊农场出发，过河、进城、到港口、医院、山区，最后到未来广场。
import * as THREE from '../lib/three.module.js';
import { RoundedBoxGeometry } from '../lib/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from '../lib/addons/utils/BufferGeometryUtils.js';
import { Land, makeWater, makeRoad, fbm, smooth, lerp } from './gfx/land.js';
import { ridge, noise, matTex, rng } from './gfx/shared.js';
import { scatter, place } from './gfx/flora.js';
import { Town } from './gfx/town.js';
import { buildForest, buildOcean, buildStationHub, WORLDS, worldAt } from './worlds.js';
export const CITY_HUB = { x: -46, z: -140, rot: Math.PI / 2 }, CITY_LIFT = { x: -24, z: -80 };

export const riverX = (z) => 5 + 6 * Math.sin(z / 28);
const R1 = riverX(62), R2 = riverX(-20);
export const BRIDGES = [62, -20];

// 道路的关键点；带 's' 的是问题地点（顺序就是 15 个问题的顺序）
const WP = [
  [-112, 132], [-104, 106, 's'], [-100, 80], [-96, 58, 's'], [-80, 38], [-62, 30, 's'], [-46, 40], [-38, 58, 's'], [-28, 63],
  [R1 - 14, 62, 's'], [R1, 62], [R1 + 14, 62], [30, 64, 's'], [44, 76], [60, 88, 's'], [80, 78], [92, 56, 's'], [95, 36], [86, 16, 's'],
  [74, -4], [62, -24], [48, -46, 's'], [34, -32], [24, -20, 's'], [R2 + 12, -20], [R2, -20], [R2 - 12, -20], [-26, -24, 's'],
  [-44, -18], [-60, -14, 's'], [-80, -26], [-98, -46, 's'],
  // Quartier de la fête foraine : hasard, probabilités et sécurité
  [-108, -66], [-116, -90, 's'], [-120, -110], [-110, -128, 's'], [-96, -146], [-80, -152, 's'], [-64, -162],
  [-50, -166, 's'], [-34, -162], [-24, -150, 's'], [-22, -130], [-30, -112], [-46, -94, 's'],
];
// 每个问题地点：人物站在路的哪一边（1 / -1）
const SIDE = [1, -1, 1, -1, 1, 1, -1, 1, 1, -1, 1, -1, 1, 1, -1, 1, 1, -1, -1, 1];

export function isWater(x, z) {
  if (z < -62 && x > -12) return true;
  if (z > -64 && z < 150 && Math.abs(x - riverX(z)) < 6.5) {
    for (const b of BRIDGES) if (Math.abs(z - b) < 3.4) return false;
    return true;
  }
  return false;
}

// ---------- 材料与“区域变色” ----------
// 每个区域一开始灰灰的（城市需要帮助），问题解决后慢慢变得鲜艳
export const zones = {};
function zone(name) { return zones[name] || (zones[name] = { mats: [], amt: 0, target: 0, fx: [] }); }
const tmpC = new THREE.Color(), tmpA = new THREE.Color();
export function mat(color, z, opts = {}) {
  const m = new THREE.MeshStandardMaterial({ color, side: opts.side ?? THREE.FrontSide, roughness: opts.rough ?? 0.75, metalness: opts.metal ?? 0, flatShading: !!opts.flat, transparent: !!opts.opacity, opacity: opts.opacity ?? 1, emissive: opts.emissive || 0x000000, emissiveIntensity: opts.ei ?? 1 });
  if (z) {
    const orig = new THREE.Color(color);
    let from;
    if (opts.from !== undefined) from = new THREE.Color(opts.from);
    else { const l = orig.r * 0.3 + orig.g * 0.59 + orig.b * 0.11; from = new THREE.Color(l, l, l).lerp(orig, 0.62).multiplyScalar(0.92); }
    m.color.copy(from);
    zone(z).mats.push({ m, orig, from });
  }
  return m;
}
// une matière du kit qui change de couleur quand le problème est résolu
export function zoneMat(z, m, from, to) { m.color.set(from); zone(z).mats.push({ m, orig: new THREE.Color(to), from: new THREE.Color(from) }); return m; }
export function updateZones(dt) {
  for (const k in zones) {
    const zn = zones[k];
    if (Math.abs(zn.amt - zn.target) > 0.001) {
      zn.amt += Math.sign(zn.target - zn.amt) * Math.min(Math.abs(zn.target - zn.amt), dt * 0.6);
      for (const e of zn.mats) e.m.color.copy(tmpC.copy(e.from).lerp(e.orig, zn.amt));
    }
  }
}

const G = {
  box: new THREE.BoxGeometry(1, 1, 1),
  rbox: new RoundedBoxGeometry(1, 1, 1, 3, 0.08),
  sph: new THREE.SphereGeometry(1, 28, 20),
  sphLow: new THREE.SphereGeometry(1, 20, 14),
  cyl: new THREE.CylinderGeometry(1, 1, 1, 26),
  cone: new THREE.ConeGeometry(1, 1, 26),
  cone4: new THREE.ConeGeometry(1, 1, 4),
  tor: new THREE.TorusGeometry(1, 0.25, 10, 24),
};
export { G };
// les boîtes ont des arêtes adoucies (l’arrondi garde la même taille quelle que soit la boîte)
const RB = new Map();
function soft(sx, sy, sz) {
  const r = Math.min(0.09, Math.min(sx, sy, sz) * 0.3), k = [sx, sy, sz].map((v) => v.toFixed(2)).join(); if (r < 0.012) return G.box;
  if (!RB.has(k)) { const b = new RoundedBoxGeometry(sx, sy, sz, 2, r); b.scale(1 / sx, 1 / sy, 1 / sz); RB.set(k, b); }
  return RB.get(k);
}
function mesh(geo, m, x, y, z, sx = 1, sy = 1, sz = 1, parent) {
  if (geo === G.box || geo === G.rbox) geo = soft(Math.abs(sx), Math.abs(sy), Math.abs(sz));
  const o = new THREE.Mesh(geo, m);
  o.position.set(x, y, z); o.scale.set(sx, sy, sz);
  o.castShadow = true; o.receiveShadow = true;
  if (parent) parent.add(o);
  return o;
}
export { mesh };

// ---------- 世界 ----------
export function buildWorld(root, R) {
  const scene = new THREE.Group(); root.add(scene); // la ville
  const colliders = [];
  const anim = []; // 每帧更新的小动画
  const W = { R };

  // 道路曲线
  const pts = WP.map(([x, z]) => new THREE.Vector3(x, 0, z));
  const curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal');
  W.curve = curve;
  const samples = curve.getSpacedPoints(900);
  W.roadPts = samples;

  // ---------- lieux des problèmes ----------
  const stations = [];
  {
    let k = 0;
    WP.forEach((w, i) => {
      if (w[2] !== 's') return;
      const t = i / (WP.length - 1);
      // 找最近的采样点得到方向
      let best = 0, bd = 1e9;
      samples.forEach((p, j) => { const d = (p.x - w[0]) ** 2 + (p.z - w[1]) ** 2; if (d < bd) { bd = d; best = j; } });
      const p = samples[best], q = samples[Math.min(best + 3, samples.length - 1)], o = samples[Math.max(best - 3, 0)];
      const dir = new THREE.Vector3().subVectors(q, o).normalize();
      const nrm = new THREE.Vector3(-dir.z, 0, dir.x).multiplyScalar(SIDE[k]);
      stations.push({ idx: k, pos: p.clone(), dir, nrm, sampleIdx: best, t, road: samples, world: 'city' });
      k++;
    });
  }
  W.stations = stations;


  // ---------- terrain : plaine habitée, collines, rivière, plage, montagnes ----------
  const shoreD = (x, z) => Math.min(-62 - z, x + 12); // > 0 : dans la mer
  const seaSector = (x, z) => smooth(-40, 10, x) * smooth(-30, -62, z);
  const land = new Land(scene, {
    cx: 0, cz: 0, half: 224, step: 2, far: 1300, roads: [samples], roadW: 3.6,
    keep: [...stations.map((s) => [s.pos.x + s.nrm.x * 15, s.pos.z + s.nrm.z * 15, 19]), [CITY_HUB.x, CITY_HUB.z, 20], [CITY_LIFT.x, CITY_LIFT.z, 8]],
    height(x, z, clear) {
      const m = smooth(7, 46, clear); let h = m * (fbm(x * 0.016 + 3, z * 0.016 + 8, 4) * 15 - 3.2) + smooth(3, 14, clear) * (fbm(x * 0.06, z * 0.06, 3) - 0.42) * 1.1;
      const e = Math.max(Math.abs(x), Math.abs(z + 6)), sea = seaSector(x, z);
      const far = smooth(172, 420, Math.hypot(x, z + 6) * 0.55 + e * 0.5);
      h += (1 - sea) * far * (26 + ridge(x * 0.0034 + 4.2, z * 0.0034 + 1.7, 3) * 250 * smooth(260, 700, e + 20)) * (1 - smooth(820, 1220, e));
      // rivière
      if (z > -66) { const d = Math.abs(x - riverX(z)) + (noise(x * 0.12, z * 0.12) - 0.5) * 1.4, fade = 1 - smooth(230, 300, z); h = lerp(h, lerp(-2.3, 0, smooth(3.4, 9.6, d)), (1 - smooth(9.4, 24, d)) * fade); }
      const s = shoreD(x, z) + (noise(x * 0.07, z * 0.07) - 0.5) * 3; if (s > -16) h = lerp(h, s < 0 ? 0 : -smooth(0, 26, s) * 6, smooth(-16, -2, s));
      return h;
    },
    color(x, z, h, ny, clear, road, o) {
      const n1 = fbm(x * 0.021 + 40, z * 0.021, 3), n2 = noise(x * 0.13, z * 0.13), c = o.c;
      c.setRGB(0.095, 0.225, 0.040).lerp(tmpA.setRGB(0.205, 0.305, 0.050), smooth(0.38, 0.66, n1)).lerp(tmpA.setRGB(0.050, 0.170, 0.042), smooth(0.52, 0.3, n1) * 0.7);
      c.multiplyScalar(0.88 + n2 * 0.24);
      const dirt = (1 - smooth(0.1, 1.5 + n2 * 1.6, road)) * 0.85; c.lerp(tmpA.setRGB(0.30, 0.215, 0.125), dirt);
      const sh = shoreD(x, z), rd = z > -70 ? Math.abs(x - riverX(z)) : 99; let sand = Math.max(smooth(-9, -5, sh + n2 * 3), (1 - smooth(7.4, 9.6, rd + (n2 - 0.5) * 2)) * smooth(300, 230, z));
      sand = Math.max(sand, smooth(0.05, -0.25, h)); c.lerp(tmpA.setRGB(0.62, 0.50, 0.32), sand);
      const wet = smooth(-0.12, -0.42, h); c.multiplyScalar(1 - wet * 0.45);
      const rock = Math.max(smooth(0.86, 0.68, ny) * smooth(4, 12, h), smooth(58, 95, h + n1 * 40)); c.lerp(tmpA.setRGB(0.30, 0.285, 0.27), rock);
      const snow = smooth(96, 122, h + n2 * 22) * smooth(0.35, 0.62, ny); c.lerp(tmpA.setRGB(0.86, 0.90, 0.96), snow);
      o.m[1] = Math.max(sand, dirt * 0.7); o.m[2] = rock * (1 - snow * 0.7); o.m[3] = wet;
      o.g = Math.min(road - 0.5 - n2 * 0.5, sand > 0.25 ? -1 : (0.25 - sand) * 14, rock > 0.3 ? -1 : 5); if (h < -0.05) o.g = -1;
      o.flower = smooth(0.5, 0.72, fbm(x * 0.045 + 9, z * 0.045 + 70, 2)) * 0.8 + 0.05;
    },
  });
  W.land = land;
  const deckY = (x, z) => { for (const b of BRIDGES) { const dx = Math.abs(x - riverX(b)); if (Math.abs(z - b) < 4 && dx < 13) return 0.12 + 1.55 * smooth(13, 1.5, dx); } return -99; };
  W.bridgeY = deckY;
  W.walkY = (x, z) => Math.max(land.at(x, z), deckY(x, z));

  // route pavée, bordée de pierres
  const road = makeRoad(scene, samples, 3.3, new THREE.MeshStandardMaterial({ color: 0xfff2dd, roughness: 0.86, ...matTex('pave', 1, 1.1) }), land, { skip: (x, z) => deckY(x, z) > 0.2 });
  W.roadStones = road.stones;
  // eau : rivière + mer jusqu’à l’horizon
  W.water = makeWater(scene, land, W.R, { size: 2600, x: 500, z: -300 });
  W.waterM = { color: W.water.material.uniforms.uDeep.value };


  const nearRoad = (x, z, r) => { for (let i = 0; i < samples.length; i += 3) { const p = samples[i]; if ((p.x - x) ** 2 + (p.z - z) ** 2 < r * r) return true; } return false; };
  const keep = [[CITY_HUB.x, CITY_HUB.z, 22], [CITY_LIFT.x, CITY_LIFT.z, 9]];
  const nearStation = (x, z, r) => keep.some(([kx, kz, kr]) => (kx - x) ** 2 + (kz - z) ** 2 < (kr + r * 0.3) ** 2) || stations.some((s) => (s.pos.x - x) ** 2 + (s.pos.z - z) ** 2 < r * r || (s.pos.x + s.nrm.x * 18 - x) ** 2 + (s.pos.z + s.nrm.z * 18 - z) ** 2 < r * r);
  W.nearRoad = nearRoad;

  // ---------- arbres, buissons, rochers (kit Blender) ----------
  const free = (x, z, rRoad, rSt) => !isWater(x, z) && Math.abs(x - riverX(z)) > 9 && land.road(x, z) > rRoad - 3.6 && !nearStation(x, z, rSt) && land.at(x, z) > -0.1;
  W.plant = () => {
    const r = rng(77), T = {}, put = (n, o) => (T[n] ||= []).push(o), c = () => new THREE.Color();
    const busy = (x, z, d) => colliders.some((k) => Math.abs(k.x - x) < k.r + d && Math.abs(k.z - z) < k.r + d);
    const leafCol = (k) => k < 0.12 ? c().setHSL(0.13 + r() * 0.03, 0.62, 0.42) : c().setHSL(0.225 + r() * 0.07, 0.5, 0.25 + r() * 0.12);
    let n = 0, tries = 0;
    while (n < 330 && tries++ < 9000) {
      const x = r() * 390 - 195, z = r() * 390 - 200, y = land.at(x, z), clump = noise(x * 0.028 + 7, z * 0.028);
      if (r() > smooth(0.36, 0.62, clump) + 0.12) continue;
      if (!free(x, z, 9.5, 27) || y > 40 || busy(x, z, 3.4)) continue;
      const west = x < -60 && z < -20 || y > 9, k = r(), s = 0.8 + r() * 0.45;
      if (west ? k < 0.75 : k < 0.12) put(k * 7 % 1 < 0.5 ? 'sapin1' : 'sapin2', { x, y: y - 0.1, z, s, ry: r() * 6.3, c: c().setHSL(0.33 + r() * 0.05, 0.34, 0.24 + r() * 0.08) });
      else if (k < 0.3) put('bouleau', { x, y: y - 0.1, z, s, ry: r() * 6.3, c: c().setHSL(0.19 + r() * 0.05, 0.55, 0.36 + r() * 0.1) });
      else if (k < 0.38) put('peuplier', { x, y: y - 0.1, z, s, ry: r() * 6.3, c: c().setHSL(0.24 + r() * 0.03, 0.48, 0.28 + r() * 0.06) });
      else put('chene' + (1 + Math.floor(r() * 3)), { x, y: y - 0.1, z, s, ry: r() * 6.3, c: leafCol(r()) });
      colliders.push({ x, z, r: 0.6 * s }); n++;
    }
    for (let i = 0, m = 0; i < 4000 && m < 210; i++) { const x = r() * 330 - 165, z = r() * 330 - 170; if (!free(x, z, 6.2, 22) || busy(x, z, 1)) continue; if (noise(x * 0.05 + 30, z * 0.05) < 0.5 && r() < 0.7) continue; const s = 0.7 + r() * 0.6; put(r() < 0.5 ? 'buisson1' : 'buisson2', { x, y: land.at(x, z) - 0.1, z, s, ry: r() * 6.3, c: c().setHSL(0.24 + r() * 0.08, 0.45, 0.24 + r() * 0.1) }); colliders.push({ x, z, r: 0.5 * s }); m++; }
    for (let i = 0, m = 0; i < 4000 && m < 120; i++) { const x = r() * 380 - 190, z = r() * 380 - 200, y = land.at(x, z); const shore = Math.abs(Math.abs(x - riverX(z)) - 7.6) < 1.6 && z > -60 && BRIDGES.every((b) => Math.abs(z - b) > 7); if (!shore && !(free(x, z, 7, 24) && (y > 5 || r() < 0.18))) continue; const s = shore ? 0.35 + r() * 0.5 : 0.6 + r() * 1.3; put('roche' + (1 + Math.floor(r() * 3)), { x, y: y - 0.15 * s, z, s, ry: r() * 6.3 }); if (!shore) colliders.push({ x, z, r: 1.3 * s }); m++; }
    for (let i = 0, m = 0; i < 3000 && m < 90; i++) { const z = r() * 205 - 60, sd = r() < 0.5 ? -1 : 1, x = riverX(z) + sd * (6.2 + r() * 1.4); if (BRIDGES.some((b) => Math.abs(z - b) < 8) || noise(z * 0.09, sd * 5) < 0.42) continue; put('roseau', { x, y: land.at(x, z) - 0.05, z, s: 0.8 + r() * 0.5, ry: r() * 6.3 }); m++; }
    for (const k in T) scatter(scene, k, T[k], { cast: k !== 'roseau' });
    // bordure du chemin : une vraie pierre après l’autre
    scatter(scene, 'bordure', W.roadStones.map(([x, y, z, ry, sx, sy]) => ({ x, y: y - 0.06, z, ry, s: sx, sy })), { near: 75, far: 110, cast: false });
  };

  // 小房子（城里多一点）
  const town = new Town(scene, colliders), hr = rng(41);
  const PETITES = ['maison1', 'maison2', 'maison1'], VILLE = ['immeuble1', 'colombage', 'immeuble2', 'immeuble1', 'colombage', 'maison2'];
  const isTown = (x, z) => (x > -66 && z < 70 && z > -62 && x < 110) || (z < -120 && x > -100);
  W.house = (x, z) => town.add((isTown(x, z) ? VILLE : PETITES)[Math.floor(hr() * (isTown(x, z) ? 6 : 3))], x, z, 0, hr);
  W.townRows = () => {
    // des rangées de maisons le long de la rue, façades tournées vers les pavés
    for (const side of [1, -1]) for (let i = 8, last = -99; i < samples.length - 8; i++) {
      const p = samples[i], q = samples[i + 2], t = isTown(p.x, p.z); if (i - last < (t ? 13 : 22)) continue;
      const dir = new THREE.Vector3().subVectors(q, p).normalize(), x = p.x - dir.z * side * 12.6, z = p.z + dir.x * side * 12.6;
      if (isWater(x, z) || Math.abs(x - riverX(z)) < 15 || nearRoad(x, z, 11.4) || nearStation(x, z, 23.5) || Math.min(-62 - z, x + 12) > -10) continue;
      if (colliders.some((c) => (c.x - x) ** 2 + (c.z - z) ** 2 < (c.r + 5) ** 2)) continue;
      if (hr() < (t ? 0.08 : 0.4)) { last = i - 6; continue; }
      W.house(x, z).lookAt(p.x, 0, p.z); last = i;
    }
    town.build();
  };

  // réverbères fleuris, bancs et jardinières le long de la rue
  W.lampM = { emissiveIntensity: 1 };
  {
    const lamps = [], bancs = [], pots = [];
    for (let i = 10, k = 0; i < samples.length - 4; i += 22, k++) {
      const p = samples[i], q = samples[i + 1], dir = new THREE.Vector3().subVectors(q, p).normalize(), sd = k % 2 ? 1 : -1, at = (off, al) => [p.x - dir.z * sd * off + dir.x * al, p.z + dir.x * sd * off + dir.z * al];
      const [x, z] = at(4.5, 0); if (isWater(x, z) || W.bridgeY(x, z) > 0.1) continue;
      lamps.push({ x, y: 0, z, s: 1, ry: Math.atan2(dir.x, dir.z) }); colliders.push({ x, z, r: 0.35 });
      if (k % 3 === 0 && isTown(p.x, p.z)) { const [bx, bz] = at(5.0, 3.6); if (!nearStation(bx, bz, 9)) { bancs.push({ x: bx, y: 0, z: bz, s: 1, ry: Math.atan2(dir.z * sd, -dir.x * sd) }); colliders.push({ x: bx, z: bz, r: 1 }); const [jx, jz] = at(5.0, 7); pots.push({ x: jx, y: 0, z: jz, s: 1, ry: Math.atan2(dir.z * sd, -dir.x * sd) }); colliders.push({ x: jx, z: jz, r: 1 }); } }
    }
    scatter(scene, 'lampadaire', lamps, { near: 110, far: 170 }); scatter(scene, 'banc', bancs, { near: 90, far: 110 }); scatter(scene, 'jardiniere', pots, { near: 90, far: 110 });
    for (const b of BRIDGES) place('pont', scene, riverX(b), 0, b);
  }

  W.colliders = colliders;
  W.anim = anim;

  // ---------- les deux autres mondes + les moyens de transport ----------
  W.cityHub = buildStationHub(scene, CITY_HUB.x, CITY_HUB.z, CITY_HUB.rot, 'Gare → La Forêt', colliders, 0xd84343);
  {
    // bulle-ascenseur qui descend au fond de la mer
    const lift = new THREE.Group(); lift.position.set(CITY_LIFT.x, 0, CITY_LIFT.z); scene.add(lift);
    const glassM = new THREE.MeshPhysicalMaterial({ color: 0xcff6ff, roughness: 0.05, transmission: 0.7, transparent: true, opacity: 0.35, side: THREE.DoubleSide });
    mesh(G.cyl, new THREE.MeshStandardMaterial({ color: 0x546e7a, metalness: 0.7, roughness: 0.3 }), 0, 0.3, 0, 4.5, 0.6, 4.5, lift);
    const cab = mesh(G.sph, glassM, 0, 2.8, 0, 3, 2.6, 3, lift); cab.castShadow = false;
    mesh(G.tor, new THREE.MeshStandardMaterial({ color: 0xffca28, metalness: 0.5, roughness: 0.4 }), 0, 2.8, 0, 3, 3, 3, lift).rotation.x = Math.PI / 2;
    const c = document.createElement('canvas'); c.width = 512; c.height = 128; const x2 = c.getContext('2d');
    x2.fillStyle = '#01579b'; x2.fillRect(0, 0, 512, 128); x2.fillStyle = '#fff'; x2.font = 'bold 50px sans-serif'; x2.textAlign = 'center'; x2.textBaseline = 'middle'; x2.fillText('Ascenseur → la Mer', 256, 66);
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(5, 1.25), new THREE.MeshStandardMaterial({ map: tex, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.35, side: THREE.DoubleSide }));
    sign.position.set(0, 6.6, 0); lift.add(sign); mesh(G.cyl, new THREE.MeshStandardMaterial({ color: 0xeeeeee }), 0, 5.8, 0, 0.1, 1.2, 0.1, lift);
    anim.push(() => { sign.rotation.y = performance.now() / 3000; });
    colliders.push({ x: CITY_LIFT.x, z: CITY_LIFT.z, r: 3.2 });
    W.cityLift = { spot: new THREE.Vector3(CITY_LIFT.x + 5, 0, CITY_LIFT.z + 1), face: Math.atan2(5, 1) };
  }
  const gF = new THREE.Group(), gO = new THREE.Group(); root.add(gF, gO);
  const F = buildForest(gF, W);
  const O = buildOcean(gO, W);
  W.groups = { city: scene, forest: gF, ocean: gO }; W.lands = { city: land, forest: F.land, ocean: O.land };
  W.heightAt = (x, z) => { const w = worldAt(x); return w === 'city' ? W.walkY(x, z) : W.lands[w].at(x, z); };
  W.show = (w) => { for (const k in W.groups) W.groups[k].visible = k === w; };
  W.forest = F; W.ocean = O; W.WORLDS = WORLDS;
  // ordre des problèmes : ville (19) → forêt (20) → mer (20) → grande finale sur la place de la ville
  W.stations = [...stations.slice(0, -1), ...F.stations, ...O.stations, stations[stations.length - 1]];
  // les « portes » entre les mondes : [où, vers quel monde, arrivée, direction, texte, débloqué à partir du problème n°]
  const nf = stations.length - 1, no = nf + F.stations.length, ne = no + O.stations.length;
  W.portals = [
    { world: 'city', pos: W.cityHub.spot, to: 'forest', dest: F.hub.spot, face: F.hub.face, unlock: nf, label: '🚂 Prendre le train pour la Grande Forêt' },
    { world: 'forest', pos: F.hub.spot, to: 'city', dest: W.cityHub.spot, face: W.cityHub.face, unlock: nf, label: '🚂 Reprendre le train pour la ville' },
    { world: 'forest', pos: F.subDock, to: 'ocean', dest: O.subArrive, face: O.subFace, unlock: no, label: '🚤 Monter dans le sous-marin vers la mer' },
    { world: 'ocean', pos: O.subArrive, to: 'forest', dest: F.subDock, face: F.subFace, unlock: no, label: '🚤 Reprendre le sous-marin vers la forêt' },
    { world: 'ocean', pos: O.lift, to: 'city', dest: W.cityLift.spot, face: W.cityLift.face, unlock: ne, label: '🫧 Remonter en ville avec la bulle-ascenseur' },
    { world: 'city', pos: W.cityLift.spot, to: 'ocean', dest: O.lift, face: O.liftFace, unlock: ne, label: '🫧 Descendre au fond de la mer' },
  ];
  return W;
}
