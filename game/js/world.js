// 3D 世界：一座连续的城市。从城郊农场出发，过河、进城、到港口、医院、山区，最后到未来广场。
import * as THREE from '../lib/three.module.js';
import { RoundedBoxGeometry } from '../lib/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from '../lib/addons/utils/BufferGeometryUtils.js';
import { makeTextures } from './render.js';
import { makeHouseBuilder } from './houses.js';
import { buildForest, buildOcean, buildStationHub, WORLDS } from './worlds.js';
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
const tmpC = new THREE.Color();
export function mat(color, z, opts = {}) {
  const m = new THREE.MeshStandardMaterial({ color, roughness: opts.rough ?? 0.75, metalness: opts.metal ?? 0, flatShading: !!opts.flat, transparent: !!opts.opacity, opacity: opts.opacity ?? 1, emissive: opts.emissive || 0x000000, emissiveIntensity: opts.ei ?? 1 });
  if (z) {
    const orig = new THREE.Color(color);
    let from;
    if (opts.from !== undefined) from = new THREE.Color(opts.from);
    else { const l = orig.r * 0.3 + orig.g * 0.59 + orig.b * 0.11; from = new THREE.Color(l, l, l).lerp(orig, 0.3).multiplyScalar(0.85); }
    m.color.copy(from);
    zone(z).mats.push({ m, orig, from });
  }
  return m;
}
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
  sph: new THREE.SphereGeometry(1, 20, 14),
  sphLow: new THREE.IcosahedronGeometry(1, 1),
  cyl: new THREE.CylinderGeometry(1, 1, 1, 18),
  cone: new THREE.ConeGeometry(1, 1, 18),
  cone4: new THREE.ConeGeometry(1, 1, 4),
  tor: new THREE.TorusGeometry(1, 0.25, 10, 24),
};
export { G };
function mesh(geo, m, x, y, z, sx = 1, sy = 1, sz = 1, parent) {
  const o = new THREE.Mesh(geo, m);
  o.position.set(x, y, z); o.scale.set(sx, sy, sz);
  o.castShadow = true; o.receiveShadow = true;
  if (parent) parent.add(o);
  return o;
}
export { mesh };

// ---------- 世界 ----------
export function buildWorld(scene) {
  const colliders = [];
  const anim = []; // 每帧更新的小动画
  const W = {};

  // 道路曲线
  const pts = WP.map(([x, z]) => new THREE.Vector3(x, 0, z));
  const curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal');
  W.curve = curve;
  const samples = curve.getSpacedPoints(900);
  W.roadPts = samples;

  // 地面（程序生成的草地纹理 + 法线凹凸）
  const TX = makeTextures();
  W.tex = TX;
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(420, 420, 1, 1), new THREE.MeshStandardMaterial({ color: 0x7fc25a, map: TX.grass, normalMap: TX.grassN, normalScale: new THREE.Vector2(0.6, 0.6), roughness: 0.95 }));
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
  W.groundMat = ground.material;

  // 道路带
  {
    const pos = [], idx = [], uvs = [], wid = 3.4; let vlen = 0;
    for (let i = 0; i < samples.length; i++) {
      if (i) vlen += samples[i].distanceTo(samples[i - 1]);
      uvs.push(0, vlen / 6.8, 1, vlen / 6.8);
      const p = samples[i], q = samples[Math.min(i + 1, samples.length - 1)], o = samples[Math.max(i - 1, 0)];
      const t = new THREE.Vector3().subVectors(q, o).normalize();
      const n = new THREE.Vector3(-t.z, 0, t.x);
      pos.push(p.x + n.x * wid, 0.04, p.z + n.z * wid, p.x - n.x * wid, 0.04, p.z - n.z * wid);
      if (i < samples.length - 1) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2)); g.setIndex(idx); g.computeVertexNormals();
    const road = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: 0xfff1d6, map: TX.road, normalMap: TX.roadN, roughness: 0.85, side: THREE.DoubleSide }));
    // 路边的石头路沿
    {
      const cp = [], ci = [];
      for (const sd of [1, -1]) {
        const base = cp.length / 3;
        for (let i = 0; i < samples.length; i++) {
          const p = samples[i], q = samples[Math.min(i + 1, samples.length - 1)], o = samples[Math.max(i - 1, 0)];
          const t = new THREE.Vector3().subVectors(q, o).normalize(); const nx = -t.z * sd, nz = t.x * sd;
          cp.push(p.x + nx * (wid + 0.05), 0.02, p.z + nz * (wid + 0.05), p.x + nx * (wid + 0.05), 0.2, p.z + nz * (wid + 0.05), p.x + nx * (wid + 0.45), 0.2, p.z + nz * (wid + 0.45), p.x + nx * (wid + 0.55), 0.02, p.z + nz * (wid + 0.55));
          if (i < samples.length - 1) { const a = base + i * 4; for (let k = 0; k < 3; k++) { const A = a + k, B = a + k + 1, C = a + 4 + k, D = a + 5 + k; sd > 0 ? ci.push(A, C, B, B, C, D) : ci.push(A, B, C, B, D, C); } }
        }
      }
      const cg = new THREE.BufferGeometry(); cg.setAttribute('position', new THREE.Float32BufferAttribute(cp, 3)); cg.setIndex(ci); cg.computeVertexNormals();
      const curb = new THREE.Mesh(cg, new THREE.MeshStandardMaterial({ color: 0xd9d2c3, roughness: 0.8, side: THREE.DoubleSide })); curb.receiveShadow = true; scene.add(curb);
    }
    road.receiveShadow = true; scene.add(road);
  }

  // 河流与大海
  const waterM = new THREE.MeshPhysicalMaterial({ color: 0x1769ad, roughness: 0.22, metalness: 0, normalMap: TX.waterN, normalScale: new THREE.Vector2(0.3, 0.3), clearcoat: 0.3, clearcoatRoughness: 0.2, envMapIntensity: 0.25, specularIntensity: 0.35 });
  W.waterM = waterM;
  anim.push((dt) => { TX.waterN.offset.x += dt * 0.012; TX.waterN.offset.y += dt * 0.007; });
  {
    const pos = [], idx = [], uv = []; let n = 0;
    for (let z = 152; z >= -66; z -= 2) { const x = riverX(z); pos.push(x - 6.5, 0.08, z, x + 6.5, 0.08, z); uv.push((x - 6.5) / 240, z / 240, (x + 6.5) / 240, z / 240); if (n) { const a = (n - 1) * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } n++; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    const river = new THREE.Mesh(g, waterM); river.receiveShadow = true; scene.add(river);
    const bankM = new THREE.MeshStandardMaterial({ color: 0xe9d9a6, roughness: 1 });
    const pos2 = []; const idx2 = []; n = 0;
    for (let z = 152; z >= -66; z -= 2) { const x = riverX(z); pos2.push(x - 8, 0.03, z, x + 8, 0.03, z); if (n) { const a = (n - 1) * 2; idx2.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } n++; }
    const g2 = new THREE.BufferGeometry(); g2.setAttribute('position', new THREE.Float32BufferAttribute(pos2, 3)); g2.setIndex(idx2); g2.computeVertexNormals();
    const bank = new THREE.Mesh(g2, bankM); bank.receiveShadow = true; scene.add(bank);
    const sea = new THREE.Mesh(new THREE.PlaneGeometry(240, 160), waterM); sea.rotation.x = -Math.PI / 2; sea.position.set(108, 0.08, -142); scene.add(sea);
    const beach = new THREE.Mesh(new THREE.PlaneGeometry(240, 8), bankM); beach.rotation.x = -Math.PI / 2; beach.position.set(108, 0.03, -59); beach.receiveShadow = true; scene.add(beach);
    const beach2 = new THREE.Mesh(new THREE.PlaneGeometry(8, 160), bankM); beach2.rotation.x = -Math.PI / 2; beach2.position.set(-14, 0.03, -142); scene.add(beach2);
    // 桥
    const woodM = mat(0xc98b54), railM = mat(0xffffff);
    for (const bz of BRIDGES) {
      const x = riverX(bz);
      mesh(G.box, woodM, x, 0.35, bz, 18, 0.4, 7, scene);
      for (const s of [-1, 1]) {
        mesh(G.box, railM, x, 1.2, bz + s * 3.3, 18, 0.25, 0.25, scene);
        for (let i = -4; i <= 4; i++) mesh(G.box, railM, x + i * 2, 0.8, bz + s * 3.3, 0.3, 1, 0.3, scene);
      }
    }
  }

  // ---------- 通用装饰 ----------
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

  const nearRoad = (x, z, r) => { for (let i = 0; i < samples.length; i += 3) { const p = samples[i]; if ((p.x - x) ** 2 + (p.z - z) ** 2 < r * r) return true; } return false; };
  const keep = [[CITY_HUB.x, CITY_HUB.z, 22], [CITY_LIFT.x, CITY_LIFT.z, 9]];
  const nearStation = (x, z, r) => keep.some(([kx, kz, kr]) => (kx - x) ** 2 + (kz - z) ** 2 < (kr + r * 0.3) ** 2) || stations.some((s) => (s.pos.x - x) ** 2 + (s.pos.z - z) ** 2 < r * r || (s.pos.x + s.nrm.x * 18 - x) ** 2 + (s.pos.z + s.nrm.z * 18 - z) ** 2 < r * r);
  W.nearRoad = nearRoad;

  // 树（实例化，数量多也流畅）
  {
    const trunkG = new THREE.CylinderGeometry(0.35, 0.5, 2.4, 8); trunkG.translate(0, 1.2, 0);
    const blob = (r, x, y, z) => { const g = new THREE.IcosahedronGeometry(r, 2); g.translate(x, y, z); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const k = 1 + Math.sin(p.getX(i) * 3.1 + p.getY(i) * 2.3) * 0.06 + Math.cos(p.getZ(i) * 2.7) * 0.05; p.setXYZ(i, x + (p.getX(i) - x) * k, y + (p.getY(i) - y) * k, z + (p.getZ(i) - z) * k); } g.computeVertexNormals(); return g; };
    const leafG = mergeGeometries([blob(1.7, 0, 3.7, 0), blob(1.25, 0.95, 3.1, 0.3), blob(1.2, -0.9, 3.25, -0.25), blob(1.1, 0.15, 4.7, -0.2), blob(1.05, -0.2, 3.2, 1.0)]);
    const pineG = mergeGeometries([0, 1, 2].map((k) => { const g = new THREE.ConeGeometry(2.1 - k * 0.5, 2.6, 10); g.translate(0, 3 + k * 1.45, 0); return g; }));
    const N = 260;
    const trunks = new THREE.InstancedMesh(trunkG, new THREE.MeshStandardMaterial({ color: 0x9b6b43, roughness: 1 }), N);
    const leaves = new THREE.InstancedMesh(leafG, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.8 }), N);
    const pines = new THREE.InstancedMesh(pineG, new THREE.MeshStandardMaterial({ color: 0x3f9b5a, roughness: 0.9, flatShading: true }), N);
    trunks.castShadow = leaves.castShadow = pines.castShadow = true;
    const m4 = new THREE.Matrix4(); const col = new THREE.Color();
    let n = 0, np = 0, tries = 0;
    while (n < N && tries < 6000) {
      tries++;
      const x = Math.random() * 300 - 150, z = Math.random() * 345 - 192;
      if (isWater(x, z) || Math.abs(x - riverX(z)) < 10 || nearRoad(x, z, 9) || nearStation(x, z, 26)) continue;
      if (x > -60 && x < 60 && z > -60 && z < 20 && Math.random() < 0.7) continue; // 市中心少一点树
      const s = 0.7 + Math.random() * 0.7;
      m4.makeRotationY(Math.random() * 6).scale(new THREE.Vector3(s, s, s)).setPosition(x, 0, z);
      trunks.setMatrixAt(n, m4);
      if (z < -40 && x < -60 || Math.random() < 0.25) { pines.setMatrixAt(np++, m4); leaves.setMatrixAt(n, new THREE.Matrix4().makeScale(0, 0, 0)); }
      else { leaves.setMatrixAt(n, m4); leaves.setColorAt(n, col.setHSL(0.24 + Math.random() * 0.08, 0.62, 0.3 + Math.random() * 0.08)); }
      colliders.push({ x, z, r: 0.9 * s });
      n++;
    }
    trunks.count = n; leaves.count = n; pines.count = np;
    if (leaves.instanceColor) leaves.instanceColor.needsUpdate = true;
    scene.add(trunks, leaves, pines);
  }

  // 草丛（会随风摆动）+ 野花
  {
    const blade = (a) => { const g = new THREE.BufferGeometry(); const w = 0.09; g.setAttribute('position', new THREE.Float32BufferAttribute([-w, 0, 0, w, 0, 0, 0, 1, 0], 3)); g.rotateY(a); return g; };
    const tuftG = mergeGeometries([0, 1, 2, 3, 4].map((k) => { const g = blade(k * 1.25); g.scale(1, 0.7 + (k % 3) * 0.25, 1); g.translate(Math.cos(k * 2.1) * 0.12, 0, Math.sin(k * 2.1) * 0.12); g.rotateZ((k - 2) * 0.12); return g; }));
    tuftG.computeVertexNormals();
    const cols = new Float32Array(tuftG.attributes.position.count * 3);
    for (let i = 0; i < tuftG.attributes.position.count; i++) { const y = tuftG.attributes.position.getY(i); const c = new THREE.Color(0x5e9e3a).lerp(new THREE.Color(0xb2dc78), Math.min(1, y)); cols.set([c.r, c.g, c.b], i * 3); }
    tuftG.setAttribute('color', new THREE.BufferAttribute(cols, 3));
    const gm = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, side: THREE.DoubleSide });
    const wind = { value: 0 }; W.windU = wind;
    gm.onBeforeCompile = (sh) => {
      sh.uniforms.uTime = wind;
      sh.vertexShader = 'uniform float uTime;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
        vec3 ip = vec3(instanceMatrix[3][0], 0.0, instanceMatrix[3][2]);
        float sw = sin(uTime * 1.8 + ip.x * 0.25 + ip.z * 0.18) * 0.18 + sin(uTime * 3.7 + ip.x) * 0.05;
        transformed.x += sw * position.y; transformed.z += sw * 0.5 * position.y;`);
    };
    const N = 17000;
    const tufts = new THREE.InstancedMesh(tuftG, gm, N); tufts.receiveShadow = true;
    const fl = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.16, 1), new THREE.MeshStandardMaterial({ roughness: 0.6 }), 2500);
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), ps = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), c = new THREE.Color();
    const fcols = [0xffffff, 0xffe066, 0xff8fab, 0xc39bff, 0xff6b6b];
    let n = 0, nf = 0, tries = 0;
    while (n < N && tries < N * 3) {
      tries++;
      const x = Math.random() * 296 - 148, z = Math.random() * 338 - 190;
      if (isWater(x, z) || Math.abs(x - riverX(z)) < 8.5) continue;
      if (nearRoad(x, z, 4.4) || nearStation(x, z, 15)) continue;
      const s2 = 0.6 + Math.random() * 0.9;
      q.setFromAxisAngle(up, Math.random() * 6.28); sc.set(s2, s2 * (0.7 + Math.random() * 0.6), s2); ps.set(x, 0, z);
      tufts.setMatrixAt(n++, m4.compose(ps, q, sc));
      if (nf < fl.count && Math.random() < 0.1) { ps.y = 0.5 + Math.random() * 0.3; sc.setScalar(0.8 + Math.random() * 0.6); fl.setMatrixAt(nf, m4.compose(ps, q, sc)); fl.setColorAt(nf, c.set(fcols[nf % fcols.length])); nf++; }
    }
    tufts.count = n; fl.count = nf;
    scene.add(tufts, fl);
  }

  // 小房子（城里多一点）
  const houseCols = [0xffb3b3, 0xffe0a3, 0xb5e3ff, 0xc9f2c0, 0xe6ccff, 0xfff1c9];
  const roofCols = [0xe85d5d, 0x5d8de8, 0xf2a03d, 0x7a5cff, 0x3fae6a];
  const hb = makeHouseBuilder(scene, colliders, mat);
  W.houses = [];
  const house = (...a) => { const g = hb(...a); W.houses.push(g); return g; };
  W.house = house;
  {
    let placed = 0, tries = 0;
    while (placed < 46 && tries < 5000) {
      tries++;
      const i = Math.floor(Math.random() * samples.length); const p = samples[i];
      const q = samples[Math.min(i + 2, samples.length - 1)];
      const dir = new THREE.Vector3().subVectors(q, p).normalize();
      const side = Math.random() < 0.5 ? 1 : -1;
      const x = p.x + -dir.z * side * 12, z = p.z + dir.x * side * 12;
      if (isWater(x, z) || Math.abs(x - riverX(z)) < 13 || nearRoad(x, z, 9) || nearStation(x, z, 24)) continue;
      if (colliders.some((c) => (c.x - x) ** 2 + (c.z - z) ** 2 < (c.r + 4.5) ** 2)) continue;
      house(x, z, Math.atan2(-dir.z * side, dir.x * side) + Math.PI / 2 * 0 - Math.atan2(0, 1), 0.9 + Math.random() * 0.4);
      // 让门朝向道路
      const gObj = scene.children[scene.children.length - 1]; gObj.lookAt(p.x, 0, p.z);
      placed++;
    }
  }

  // 路灯
  {
    const poleM = new THREE.MeshStandardMaterial({ color: 0x5b6b7c, roughness: 0.6 });
    const lampM = new THREE.MeshStandardMaterial({ color: 0xfff2b3, emissive: 0xffd36b, emissiveIntensity: 0.15 });
    W.lampM = lampM;
    for (let i = 10; i < samples.length; i += 26) {
      const p = samples[i], q = samples[i + 1] || p;
      const dir = new THREE.Vector3().subVectors(q, p).normalize();
      const x = p.x - dir.z * 4.6, z = p.z + dir.x * 4.6;
      if (isWater(x, z)) continue;
      mesh(G.cyl, poleM, x, 2.2, z, 0.12, 4.4, 0.12, scene);
      mesh(G.sph, lampM, x, 4.6, z, 0.45, 0.45, 0.45, scene).castShadow = false;
    }
  }

  // 远处的山
  {
    const mM = new THREE.MeshStandardMaterial({ color: 0x7fa37a, roughness: 1, flatShading: true });
    const sM = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, flatShading: true });
    const hills = [[-130, -40, 28, 34], [-178, -80, 34, 44], [-172, -132, 26, 30], [-150, -10, 22, 24], [-140, -188, 22, 26], [-150, 40, 22, 22], [-30, 160, 30, 26], [40, 165, 34, 30], [110, 150, 26, 26], [160, 60, 30, 30], [165, -10, 26, 24], [-150, 120, 26, 30], [-92, -196, 18, 20]];
    for (const [x, z, r, h] of hills) {
      mesh(new THREE.ConeGeometry(1, 1, 7), mM, x, h / 2, z, r, h, r, scene);
      if (h > 28) mesh(new THREE.ConeGeometry(1, 1, 7), sM, x, h * 0.86, z, r * 0.3, h * 0.3, r * 0.3, scene);
      colliders.push({ x, z, r: r * 0.85 });
    }
  }

  // 云
  {
    const cM = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, flatShading: true, transparent: true, opacity: 0.95 });
    for (let i = 0; i < 22; i++) {
      const g = new THREE.Group();
      for (let j = 0; j < 4; j++) mesh(G.sphLow, cM, j * 2.6 - 4, Math.random(), Math.random() * 2, 2.4 + Math.random() * 1.5, 1.6 + Math.random(), 2.2, g).castShadow = false;
      g.position.set(Math.random() * 320 - 160, 38 + Math.random() * 14, Math.random() * 320 - 160);
      const sp = 1 + Math.random() * 1.5;
      anim.push((dt) => { g.position.x += sp * dt; if (g.position.x > 180) g.position.x = -180; });
      scene.add(g);
    }
  }

  // 世界边界的小篱笆
  {
    const fM = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.8 });
    const fence = new THREE.InstancedMesh(new THREE.BoxGeometry(0.3, 1.4, 0.3), fM, 4 * 80);
    const m4 = new THREE.Matrix4(); let n = 0;
    for (let i = 0; i < 80; i++) {
      const t = -150 + i * 3.8;
      for (const [x, z] of [[t, 150], [t, -150], [150, t], [-150, t]]) { if (isWater(x, z)) continue; m4.makeTranslation(x, 0.7, z); fence.setMatrixAt(n++, m4); }
    }
    fence.count = n; scene.add(fence);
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
  const F = buildForest(scene, W, TX);
  const O = buildOcean(scene, W, TX);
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
