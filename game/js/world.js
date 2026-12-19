// 3D 世界：一座连续的城市。从城郊农场出发，过河、进城、到港口、医院、山区，最后到未来广场。
import * as THREE from '../lib/three.module.js';

export const riverX = (z) => 5 + 6 * Math.sin(z / 28);
const R1 = riverX(62), R2 = riverX(-20);
export const BRIDGES = [62, -20];

// 道路的关键点；带 's' 的是问题地点（顺序就是 15 个问题的顺序）
const WP = [
  [-112, 132], [-104, 106, 's'], [-100, 80], [-96, 58, 's'], [-80, 38], [-62, 30, 's'], [-46, 40], [-38, 58, 's'], [-28, 63],
  [R1 - 14, 62, 's'], [R1, 62], [R1 + 14, 62], [30, 64, 's'], [44, 76], [60, 88, 's'], [80, 78], [92, 56, 's'], [95, 36], [86, 16, 's'],
  [74, -4], [62, -24], [48, -46, 's'], [34, -32], [24, -20, 's'], [R2 + 12, -20], [R2, -20], [R2 - 12, -20], [-26, -24, 's'],
  [-44, -18], [-60, -14, 's'], [-80, -26], [-98, -46, 's'], [-94, -70], [-72, -86], [-46, -94, 's'],
];
// 每个问题地点：人物站在路的哪一边（1 / -1）
const SIDE = [1, -1, 1, -1, 1, 1, -1, 1, 1, -1, 1, -1, 1, 1, 1];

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

  // 地面
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(420, 420, 1, 1), new THREE.MeshStandardMaterial({ color: 0x8fd16a, roughness: 1 }));
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
  W.groundMat = ground.material;
  // 草地上的颜色斑块
  const patchM = new THREE.MeshStandardMaterial({ color: 0x7cc45a, roughness: 1 });
  for (let i = 0; i < 40; i++) {
    const p = new THREE.Mesh(new THREE.CircleGeometry(6 + Math.random() * 10, 20), patchM);
    p.rotation.x = -Math.PI / 2; p.position.set(Math.random() * 300 - 150, 0.01, Math.random() * 300 - 150); p.receiveShadow = true; scene.add(p);
  }

  // 道路带
  {
    const pos = [], idx = [], wid = 3.4;
    for (let i = 0; i < samples.length; i++) {
      const p = samples[i], q = samples[Math.min(i + 1, samples.length - 1)], o = samples[Math.max(i - 1, 0)];
      const t = new THREE.Vector3().subVectors(q, o).normalize();
      const n = new THREE.Vector3(-t.z, 0, t.x);
      pos.push(p.x + n.x * wid, 0.04, p.z + n.z * wid, p.x - n.x * wid, 0.04, p.z - n.z * wid);
      if (i < samples.length - 1) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    const road = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: 0xf2dfb4, roughness: 0.95, side: THREE.DoubleSide }));
    road.receiveShadow = true; scene.add(road);
    // 路边小石子
    const dotM = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1 });
    const dots = new THREE.InstancedMesh(new THREE.CircleGeometry(0.35, 8), dotM, Math.floor(samples.length / 6));
    const m4 = new THREE.Matrix4(), qq = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -Math.PI / 2);
    for (let i = 0; i < dots.count; i++) { const p = samples[i * 6]; m4.compose(new THREE.Vector3(p.x, 0.06, p.z), qq, new THREE.Vector3(1, 1, 1)); dots.setMatrixAt(i, m4); }
    scene.add(dots);
  }

  // 河流与大海
  const waterM = new THREE.MeshStandardMaterial({ color: 0x4fb8ee, roughness: 0.25, metalness: 0.1, transparent: true, opacity: 0.92 });
  W.waterM = waterM;
  {
    const pos = [], idx = []; let n = 0;
    for (let z = 152; z >= -66; z -= 2) { const x = riverX(z); pos.push(x - 6.5, 0.08, z, x + 6.5, 0.08, z); if (n) { const a = (n - 1) * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } n++; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    const river = new THREE.Mesh(g, waterM); river.receiveShadow = true; scene.add(river);
    const bankM = new THREE.MeshStandardMaterial({ color: 0xe9d9a6, roughness: 1 });
    const pos2 = []; const idx2 = []; n = 0;
    for (let z = 152; z >= -66; z -= 2) { const x = riverX(z); pos2.push(x - 8, 0.03, z, x + 8, 0.03, z); if (n) { const a = (n - 1) * 2; idx2.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } n++; }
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
      stations.push({ idx: k, pos: p.clone(), dir, nrm, sampleIdx: best, t });
      k++;
    });
  }
  W.stations = stations;

  const nearRoad = (x, z, r) => { for (let i = 0; i < samples.length; i += 3) { const p = samples[i]; if ((p.x - x) ** 2 + (p.z - z) ** 2 < r * r) return true; } return false; };
  const nearStation = (x, z, r) => stations.some((s) => (s.pos.x - x) ** 2 + (s.pos.z - z) ** 2 < r * r);
  W.nearRoad = nearRoad;

  // 树（实例化，数量多也流畅）
  {
    const trunkG = new THREE.CylinderGeometry(0.35, 0.5, 2.4, 8); trunkG.translate(0, 1.2, 0);
    const leafG = new THREE.IcosahedronGeometry(1.8, 1); leafG.translate(0, 3.6, 0);
    const pineG = new THREE.ConeGeometry(1.8, 4.6, 8); pineG.translate(0, 4.2, 0);
    const N = 260;
    const trunks = new THREE.InstancedMesh(trunkG, new THREE.MeshStandardMaterial({ color: 0x9b6b43, roughness: 1 }), N);
    const leaves = new THREE.InstancedMesh(leafG, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9, flatShading: true }), N);
    const pines = new THREE.InstancedMesh(pineG, new THREE.MeshStandardMaterial({ color: 0x3f9b5a, roughness: 0.9, flatShading: true }), N);
    trunks.castShadow = leaves.castShadow = pines.castShadow = true;
    const m4 = new THREE.Matrix4(); const col = new THREE.Color();
    let n = 0, np = 0, tries = 0;
    while (n < N && tries < 6000) {
      tries++;
      const x = Math.random() * 300 - 150, z = Math.random() * 300 - 150;
      if (isWater(x, z) || Math.abs(x - riverX(z)) < 10 || nearRoad(x, z, 9) || nearStation(x, z, 26)) continue;
      if (x > -60 && x < 60 && z > -60 && z < 20 && Math.random() < 0.7) continue; // 市中心少一点树
      const s = 0.7 + Math.random() * 0.7;
      m4.makeRotationY(Math.random() * 6).scale(new THREE.Vector3(s, s, s)).setPosition(x, 0, z);
      trunks.setMatrixAt(n, m4);
      if (z < -40 && x < -60 || Math.random() < 0.25) { pines.setMatrixAt(np++, m4); leaves.setMatrixAt(n, new THREE.Matrix4().makeScale(0, 0, 0)); }
      else { leaves.setMatrixAt(n, m4); leaves.setColorAt(n, col.setHSL(0.25 + Math.random() * 0.08, 0.55, 0.45 + Math.random() * 0.1)); }
      colliders.push({ x, z, r: 0.9 * s });
      n++;
    }
    trunks.count = n; leaves.count = n; pines.count = np;
    if (leaves.instanceColor) leaves.instanceColor.needsUpdate = true;
    scene.add(trunks, leaves, pines);
  }

  // 小房子（城里多一点）
  const houseCols = [0xffb3b3, 0xffe0a3, 0xb5e3ff, 0xc9f2c0, 0xe6ccff, 0xfff1c9];
  const roofCols = [0xe85d5d, 0x5d8de8, 0xf2a03d, 0x7a5cff, 0x3fae6a];
  const house = (x, z, rot, s = 1, zn) => {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rot; g.scale.setScalar(s);
    const c = houseCols[Math.floor(Math.random() * houseCols.length)], rc = roofCols[Math.floor(Math.random() * roofCols.length)];
    const h = 3 + Math.random() * 3;
    mesh(G.box, mat(c, zn), 0, h / 2, 0, 6, h, 5, g);
    const roof = mesh(G.cone4, mat(rc, zn, { flat: true }), 0, h + 1.4, 0, 5, 2.8, 4.2, g); roof.rotation.y = Math.PI / 4;
    mesh(G.box, mat(0x8a5a3a, zn), 0, 1, 2.51, 1.3, 2, 0.1, g);
    for (const wx of [-1.9, 1.9]) mesh(G.box, mat(0xbfe9ff, zn, { emissive: 0x000000 }), wx, h * 0.6, 2.51, 1.1, 1.1, 0.1, g);
    scene.add(g); colliders.push({ x, z, r: 3.8 * s });
    return g;
  };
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
    const hills = [[-130, -40, 28, 34], [-140, -80, 34, 44], [-118, -110, 26, 30], [-150, -10, 22, 24], [-100, -130, 22, 26], [-150, 40, 22, 22], [-30, 160, 30, 26], [40, 165, 34, 30], [110, 150, 26, 26], [160, 60, 30, 30], [165, -10, 26, 24], [-150, 120, 26, 30], [-75, -128, 18, 20]];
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
  return W;
}
