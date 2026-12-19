// 每个问题地点的场景道具、居民，以及“解决后世界怎么变化”
import * as THREE from '../lib/three.module.js';
import { mat, mesh, G, zones, isWater } from './world.js';

// 动物居民（不同耳朵和颜色）
function makeNPC(kind, color) {
  const g = new THREE.Group();
  const body = mat(color), white = mat(0xffffff), dark = mat(0x222831);
  mesh(G.cyl, body, 0, 1.1, 0, 0.75, 1.6, 0.75, g);
  mesh(G.sph, body, 0, 1.9, 0, 0.75, 0.6, 0.75, g);
  const head = new THREE.Group(); head.position.y = 2.9; g.add(head);
  mesh(G.sph, body, 0, 0, 0, 0.85, 0.8, 0.8, head);
  mesh(G.sph, white, 0, -0.15, 0.6, 0.4, 0.3, 0.3, head);
  for (const s of [-1, 1]) { mesh(G.sph, dark, s * 0.3, 0.15, 0.68, 0.11, 0.13, 0.08, head); }
  mesh(G.sph, dark, 0, -0.05, 0.88, 0.1, 0.08, 0.08, head);
  const ear = (x, y, sx, sy, rz) => { const e = mesh(G.sph, body, x, y, 0, sx, sy, 0.18, head); e.rotation.z = rz; };
  if (kind === 'rabbit') { ear(-0.3, 0.95, 0.18, 0.55, 0.15); ear(0.3, 0.95, 0.18, 0.55, -0.15); }
  else if (kind === 'cat' || kind === 'fox') { for (const s of [-1, 1]) { const e = mesh(G.cone4, body, s * 0.45, 0.75, 0, 0.3, 0.5, 0.2, head); e.rotation.z = -s * 0.3; } }
  else if (kind === 'bear' || kind === 'panda') { for (const s of [-1, 1]) mesh(G.sph, kind === 'panda' ? dark : body, s * 0.55, 0.65, 0, 0.25, 0.25, 0.15, head); if (kind === 'panda') for (const s of [-1, 1]) mesh(G.sph, dark, s * 0.3, 0.12, 0.6, 0.2, 0.22, 0.1, head); }
  else if (kind === 'cow' || kind === 'deer' || kind === 'goat') { for (const s of [-1, 1]) { const h = mesh(G.cone, mat(0xf3e2c2), s * 0.4, 0.85, 0, 0.1, 0.5, 0.1, head); h.rotation.z = -s * 0.4; } }
  else if (kind === 'owl') { for (const s of [-1, 1]) mesh(G.sph, white, s * 0.3, 0.15, 0.62, 0.25, 0.25, 0.1, head); }
  else if (kind === 'goose') { mesh(G.cone, mat(0xff9a3d), 0, -0.1, 1.0, 0.18, 0.5, 0.18, head).rotation.x = Math.PI / 2; }
  else if (kind === 'elephant') { for (const s of [-1, 1]) mesh(G.sph, body, s * 0.85, 0, 0, 0.15, 0.6, 0.5, head); const tr = mesh(G.cyl, body, 0, -0.45, 0.85, 0.16, 0.8, 0.16, head); tr.rotation.x = 0.5; }
  else if (kind === 'giraffe') { head.position.y = 4.2; mesh(G.cyl, body, 0, 3.3, 0, 0.3, 1.8, 0.3, g); }
  else { for (const s of [-1, 1]) mesh(G.sph, body, s * 0.6, 0.6, 0, 0.22, 0.22, 0.15, head); }
  for (const s of [-1, 1]) mesh(G.sph, mat(0xff9aa2), s * 0.5, -0.2, 0.58, 0.14, 0.09, 0.05, head);
  g.userData.head = head;
  return g;
}

const NPCS = [['cow', 0xffffff], ['rabbit', 0xf6e6ff], ['cat', 0xffc58a], ['bear', 0xa57a5a], ['goose', 0xffffff], ['fox', 0xff8a3d], ['goat', 0xf2efe6], ['squirrel', 0xc77a45], ['raccoon', 0x9aa0a8], ['seal', 0x8fa7bd], ['giraffe', 0xffcf6b], ['owl', 0xb08968], ['panda', 0xffffff], ['deer', 0xc8915c], ['elephant', 0xa9b4c2]];

export function buildStations(scene, W) {
  const list = [];
  W.stations.forEach((st, i) => {
    const g = new THREE.Group();
    const base = st.pos.clone().addScaledVector(st.nrm, 6);
    // 场景道具放在路边稍远一点
    const propC = st.pos.clone().addScaledVector(st.nrm, 18);
    const ang = Math.atan2(-st.nrm.x, -st.nrm.z); // 面向道路
    const [kind, col] = NPCS[i];
    const npc = makeNPC(kind, col);
    npc.position.copy(base); npc.rotation.y = ang;
    scene.add(npc);
    W.colliders.push({ x: base.x, z: base.z, r: 1.1 });
    const props = new THREE.Group(); props.position.copy(propC); props.rotation.y = ang; scene.add(props);
    const S = { idx: i, st, npc, props, anchor: base, propC, ang, update: null, solve: null };
    BUILD[i](S, props, scene, W);
    list.push(S);
  });
  return list;
}

const col = (S, r) => { S.colList = S.colList || []; };
function addCol(W, S, lx, lz, r) {
  const v = new THREE.Vector3(lx, 0, lz).applyAxisAngle(new THREE.Vector3(0, 1, 0), S.ang).add(S.propC);
  W.colliders.push({ x: v.x, z: v.z, r });
}

const BUILD = [
  // 1 农场：谷仓、风车、机器狗
  (S, g, scene, W) => {
    const z = 'farm';
    mesh(G.box, mat(0xd94c4c, z), 0, 3, 0, 10, 6, 8, g);
    const roof = mesh(new THREE.CylinderGeometry(5.2, 5.2, 10.4, 3), mat(0x7a3b2e, z, { flat: true }), 0, 6.6, 0, 1, 1, 0.55, g); roof.rotation.z = Math.PI / 2; roof.rotation.y = Math.PI / 2;
    mesh(G.box, mat(0xffffff, z), 0, 2, 4.01, 3.6, 4, 0.1, g);
    mesh(G.cyl, mat(0xc9d6df, z), 8, 4, -1, 2, 8, 2, g); mesh(G.sph, mat(0x8aa1b4, z), 8, 8, -1, 2, 1.2, 2, g);
    addCol(W, S, 0, 0, 6.5); addCol(W, S, 8, -1, 2.4);
    // 风车
    const mill = new THREE.Group(); mill.position.set(-10, 0, -3); g.add(mill);
    mesh(G.cone, mat(0xf5ecd7, z), 0, 5, 0, 1.6, 10, 1.6, mill);
    const blades = new THREE.Group(); blades.position.set(0, 9, 1.4); mill.add(blades);
    for (let k = 0; k < 4; k++) { const b = mesh(G.box, mat(0xfff7e6, z), 0, 2.4, 0, 0.8, 4.8, 0.1, new THREE.Group()); const h = b.parent; h.rotation.z = k * Math.PI / 2; blades.add(h); }
    addCol(W, S, -10, -3, 2);
    // 干草
    for (let k = 0; k < 4; k++) mesh(G.cyl, mat(0xf2d16b, z), -4 + k * 2.6, 0.8, 6, 1, 1.6, 1, g).rotation.z = Math.PI / 2;
    // 机器狗
    const dog = new THREE.Group(); const dm = mat(0xaab8d0, z, { metal: 0.3, rough: 0.4 });
    mesh(G.box, dm, 0, 1.2, 0, 1.2, 0.8, 2.2, dog); mesh(G.box, dm, 0, 1.9, 1.2, 0.9, 0.8, 0.9, dog);
    mesh(G.sph, mat(0x36b37e, z, { emissive: 0x36b37e, ei: 0.6 }), 0, 2, 1.7, 0.15, 0.15, 0.1, dog);
    const legs = []; for (const [x, zz] of [[-0.45, 0.8], [0.45, 0.8], [-0.45, -0.8], [0.45, -0.8]]) { const l = new THREE.Group(); l.position.set(x, 0.9, zz); mesh(G.box, mat(0x6d7a92, z), 0, -0.45, 0, 0.25, 0.9, 0.25, l); dog.add(l); legs.push(l); }
    dog.position.set(4, 0, 9); g.add(dog);
    let t0 = 0;
    S.update = (dt, t, solved) => {
      blades.rotation.z += dt * (solved ? 2.2 : 0.3);
      if (solved) { t0 += dt; dog.position.set(Math.cos(t0 * 0.6) * 7, 0, 8 + Math.sin(t0 * 0.6) * 4); dog.rotation.set(0, -t0 * 0.6, 0); legs.forEach((l, k) => l.rotation.x = Math.sin(t0 * 10 + k * Math.PI) * 0.6); }
      else { const ph = (t % 3) / 3; dog.rotation.z = ph > 0.6 ? Math.min(1.4, (ph - 0.6) * 6) : 0; legs.forEach((l, k) => l.rotation.x = Math.sin(t * 7 + k) * 0.8); }
    };
  },
  // 2 果园
  (S, g, scene, W) => {
    const z = 'orchard';
    const fruits = [];
    for (let a = 0; a < 2; a++) for (let b = 0; b < 3; b++) {
      const x = -8 + b * 8, zz = -4 + a * 8;
      mesh(G.cyl, mat(0x8b5a3c, z), x, 1.5, zz, 0.4, 3, 0.4, g);
      mesh(G.sphLow, mat(0x4caf50, z, { flat: true }), x, 4.2, zz, 2.6, 2.2, 2.6, g);
      for (let k = 0; k < 7; k++) { const an = k * 0.9; const f = mesh(G.sph, mat(0xe53935, z), x + Math.cos(an) * 2.2, 3.6 + (k % 3) * 0.7, zz + Math.sin(an) * 2.2, 0.35, 0.35, 0.35, g); f.visible = k < 2; fruits.push(f); }
      addCol(W, S, x, zz, 1.2);
    }
    const baskets = [];
    for (let k = 0; k < 5; k++) { const b = mesh(G.cyl, mat(0xc98b54, z), -6 + k * 3, 0.5, 8, 0.8, 1, 0.8, g); const ap = mesh(G.sph, mat(0xe53935, z), -6 + k * 3, 1.1, 8, 0.6, 0.35, 0.6, g); ap.visible = k < 1; baskets.push(ap); }
    S.solve = () => { fruits.forEach((f) => f.visible = true); baskets.forEach((b) => b.visible = true); };
  },
  // 3 花店
  (S, g, scene, W) => {
    const z = 'flower';
    mesh(G.box, mat(0xffd1e8, z), 0, 3, 0, 9, 6, 6, g);
    for (let k = 0; k < 6; k++) mesh(G.box, mat(k % 2 ? 0xffffff : 0xff6fa8, z), -3.75 + k * 1.5, 5, 3.6, 1.5, 0.3, 1.6, g).rotation.x = 0.35;
    mesh(G.box, mat(0x9be7ff, z), 0, 2.4, 3.01, 5, 2.6, 0.1, g);
    addCol(W, S, 0, 0, 5.5);
    const flowers = [];
    const fc = [0xff4f8b, 0xffd23f, 0xb36bff, 0xff7a3d, 0x4d96ff];
    for (let k = 0; k < 26; k++) {
      const x = -9 + (k % 13) * 1.5, zz = 6 + Math.floor(k / 13) * 2;
      mesh(G.cyl, mat(0x3c9a3c, z), x, 0.5, zz, 0.07, 1, 0.07, g);
      const f = mesh(G.sph, mat(fc[k % 5], z, { from: 0xbdbdbd }), x, 1.1, zz, 0.35, 0.25, 0.35, g);
      f.scale.setScalar(0.15); flowers.push(f);
    }
    S.update = (dt, t, solved) => { flowers.forEach((f, k) => { const target = solved ? 0.4 + 0.05 * Math.sin(t * 2 + k) : 0.15; f.scale.setScalar(f.scale.x + (target - f.scale.x) * dt * 2); }); };
  },
  // 4 街道垃圾
  (S, g, scene, W) => {
    const z = 'street';
    W.house(S.propC.x + S.st.dir.x * 10, S.propC.z + S.st.dir.z * 10, 0, 1, z).lookAt(S.st.pos.x, 0, S.st.pos.z);
    W.house(S.propC.x - S.st.dir.x * 10, S.propC.z - S.st.dir.z * 10, 0, 1, z).lookAt(S.st.pos.x, 0, S.st.pos.z);
    const trash = [];
    for (let k = 0; k < 9; k++) {
      const p = S.st.pos.clone().addScaledVector(S.st.dir, (k - 4) * 3).addScaledVector(S.st.nrm, (k % 3 - 1) * 2.5 - 1);
      const m = mesh(G.sphLow, mat([0x8d6e63, 0x9e9e9e, 0x6d4c41][k % 3], null, { flat: true }), p.x, 0.4, p.z, 0.8, 0.5, 0.7, scene);
      m.rotation.y = k; trash.push(m);
    }
    const bins = [];
    [[0x4d96ff, -2.5], [0x5cc96b, 0], [0x9aa3ad, 2.5]].forEach(([c, x]) => { const b = mesh(G.box, mat(c, z), x, 0.9, 7, 1.8, 1.8, 1.6, g); b.visible = false; bins.push(b); });
    S.update = (dt, t, solved) => { if (solved) trash.forEach((m) => { m.scale.multiplyScalar(Math.max(0, 1 - dt * 2)); }); };
    S.solve = () => bins.forEach((b) => b.visible = true);
  },
  // 5 河边：河堤会升高
  (S, g, scene, W) => {
    const z = 'river';
    W.house(S.propC.x + S.st.dir.x * 8, S.propC.z + S.st.dir.z * 8, 0, 1, z).lookAt(S.st.pos.x, 0, S.st.pos.z);
    W.house(S.propC.x - S.st.dir.x * 6 + S.st.nrm.x * 6, S.propC.z - S.st.dir.z * 6 + S.st.nrm.z * 6, 0, 1, z).lookAt(S.st.pos.x, 0, S.st.pos.z);
    // 水位尺
    const pole = mesh(G.box, mat(0xffffff, z), 0, 3, -6, 0.4, 6, 0.4, g);
    for (let k = 0; k < 6; k++) mesh(G.box, mat(k > 3 ? 0xff5d5d : 0x4d96ff, z), 0.25, 0.5 + k, -6, 0.15, 0.5, 0.45, g);
    // 河堤（沿河西岸）
    const levees = [];
    for (let k = -6; k <= 6; k++) {
      const zz = S.st.pos.z + k * 3 + 14; if (Math.abs(zz - 62) < 5) continue;
      const x = 5 + 6 * Math.sin(zz / 28) - 7.2;
      const l = mesh(G.box, mat(0xb0a089, z), x, 0, zz, 1.2, 1, 3.1, scene); l.scale.y = 0.2; levees.push(l);
      const x2 = 5 + 6 * Math.sin(zz / 28) + 7.2;
      const l2 = mesh(G.box, mat(0xb0a089, z), x2, 0, zz, 1.2, 1, 3.1, scene); l2.scale.y = 0.2; levees.push(l2);
    }
    S.update = (dt, t, solved) => { const target = solved ? 2.2 : 0.2; levees.forEach((l) => { l.scale.y += (target - l.scale.y) * dt; l.position.y = l.scale.y / 2; }); W.riverLevel = solved ? 0 : 0.1 * Math.sin(t); };
  },
  // 6 快递站：楼梯和送货机器人
  (S, g, scene, W) => {
    const z = 'delivery';
    mesh(G.box, mat(0xff9f43, z), -4, 3, -2, 10, 6, 7, g);
    mesh(G.box, mat(0x2f3542, z), -4, 2, 1.51, 4, 4, 0.1, g);
    addCol(W, S, -4, -2, 6);
    for (let k = 0; k < 5; k++) mesh(G.box, mat(0xd7ccc8, z), 5, 0.4 + k * 0.8, -4 + k * 1.4, 3, 0.8 + k * 1.6, 1.4, g).position.y = (0.8 + k * 1.6) / 2;
    addCol(W, S, 5, -1, 3);
    const bot = new THREE.Group(); g.add(bot);
    mesh(G.box, mat(0xeceff1, z, { metal: 0.3 }), 0, 0.9, 0, 1.4, 1.2, 1.2, bot); mesh(G.box, mat(0xc98b54, z), 0, 1.8, 0, 1, 0.6, 1, bot);
    mesh(G.sph, mat(0x4d96ff, z, { emissive: 0x4d96ff, ei: 0.8 }), 0, 1.1, 0.62, 0.18, 0.18, 0.05, bot);
    for (const s of [-1, 1]) mesh(G.cyl, mat(0x37474f, z), s * 0.75, 0.35, 0, 0.35, 0.2, 0.35, bot).rotation.z = Math.PI / 2;
    bot.position.set(5, 0, -6);
    for (let k = 0; k < 4; k++) mesh(G.box, mat(0xc98b54, z), -9 + k * 1.3, 0.5, 4, 1.1, 1, 1.1, g);
    S.update = (dt, t, solved) => {
      if (solved) { const p = (Math.sin(t * 0.6) + 1) / 2; bot.position.set(5, 0.8 + p * 6.4, -5 + p * 5.6); bot.rotation.y = Math.cos(t * 0.6) > 0 ? 0 : Math.PI; }
      else { bot.position.set(5 + Math.sin(t * 3) * 1.2, 0, -6.5 + Math.cos(t * 3) * 1.2); bot.rotation.y = t * 3; }
    };
  },
  // 7 干旱的田
  (S, g, scene, W) => {
    const z = 'field';
    const rice = [];
    const dry = mat(0xc2a46b, z, { from: 0xb08e5a }); dry.color.set(0xb08e5a);
    const soil = mesh(G.box, mat(0x7a9a3c, z, { from: 0xa8875a }), 0, 0.05, 0, 22, 0.1, 14, g); soil.receiveShadow = true;
    for (let a = 0; a < 7; a++) for (let b = 0; b < 11; b++) { const r = mesh(G.cone, mat(0x8bc34a, z, { from: 0xa1885a }), -10 + b * 2, 0.6, -6 + a * 2, 0.35, 1.2, 0.35, g); r.scale.y = 0.4; rice.push(r); }
    mesh(G.sph, mat(0xffc93c, z, { emissive: 0xffa000, ei: 0.6 }), 0, 16, -18, 3, 3, 3, g);
    S.update = (dt, t, solved) => { const target = solved ? 1.5 : 0.4; rice.forEach((r, k) => { r.scale.y += (target - r.scale.y) * dt; r.position.y = r.scale.y * 0.5; r.rotation.z = Math.sin(t * 2 + k * 0.3) * 0.08; }); };
  },
  // 8 公园：生病（黄色）的树会变绿
  (S, g, scene, W) => {
    const z = 'park';
    for (let k = 0; k < 7; k++) {
      const an = k / 7 * Math.PI * 2, r = 8;
      const x = Math.cos(an) * r, zz = Math.sin(an) * r;
      mesh(G.cyl, mat(0x8b5a3c, z), x, 1.5, zz, 0.45, 3, 0.45, g);
      mesh(G.sphLow, mat(0x43a047, z, { flat: true, from: k % 2 ? 0xd4b83a : 0x8fb04a }), x, 4.4, zz, 2.6, 2.4, 2.6, g);
      addCol(W, S, x, zz, 1.2);
    }
    mesh(G.cyl, mat(0x9be7ff, z), 0, 0.3, 0, 3, 0.6, 3, g); mesh(G.cyl, mat(0xffffff, z), 0, 1, 0, 0.4, 2, 0.4, g);
    addCol(W, S, 0, 0, 3.2);
    for (let k = 0; k < 2; k++) { const b = new THREE.Group(); b.position.set(-4 + k * 8, 0, 5); mesh(G.box, mat(0xc98b54, z), 0, 0.8, 0, 2.6, 0.2, 0.8, b); mesh(G.box, mat(0xc98b54, z), 0, 1.4, -0.4, 2.6, 0.8, 0.15, b); g.add(b); }
  },
  // 9 回收中心
  (S, g, scene, W) => {
    const z = 'recycle';
    mesh(G.box, mat(0x78909c, z), 0, 4, -2, 14, 8, 9, g);
    mesh(G.cyl, mat(0x546e7a, z), 5, 9, -4, 0.9, 6, 0.9, g);
    addCol(W, S, 0, -2, 8);
    mesh(G.box, mat(0x37474f, z), -2, 0.9, 5, 10, 0.3, 2, g);
    const items = []; for (let k = 0; k < 6; k++) items.push(mesh(G.box, mat([0x4d96ff, 0xc8a165, 0x9aa3ad][k % 3], z), -6 + k * 2, 1.4, 5, 0.8, 0.8, 0.8, g));
    [[0x4d96ff], [0xc8a165], [0x9aa3ad], [0x7d6b5d]].forEach(([c], k) => mesh(G.box, mat(c, z), -6 + k * 3, 0.9, 9, 2, 1.8, 2, g));
    const smoke = []; for (let k = 0; k < 6; k++) { const s = mesh(G.sphLow, mat(0x777777, null, { opacity: 0.7 }), 5, 12 + k, -4, 1, 1, 1, g); s.castShadow = false; smoke.push(s); }
    S.update = (dt, t, solved) => {
      items.forEach((m, k) => { m.position.x = solved ? -7 + ((t * 2 + k * 2) % 12) : -6 + k * 2; });
      smoke.forEach((s, k) => { const p = (t * 0.4 + k / 6) % 1; s.position.y = 12 + p * 8; s.scale.setScalar((solved ? 0.3 : 1.2) * (0.5 + p)); s.material.color.set(solved ? 0xffffff : 0x666666); s.material.opacity = (1 - p) * (solved ? 0.5 : 0.8); });
    };
  },
  // 10 港口：海上的塑料
  (S, g, scene, W) => {
    const z = 'harbor';
    mesh(G.box, mat(0xa1887f, z), 0, 0.5, -8, 6, 1, 16, g);
    for (let k = 0; k < 6; k++) mesh(G.cyl, mat(0x6d4c41, z), (k % 2 ? 2.6 : -2.6), 0, -2 - Math.floor(k / 2) * 6, 0.3, 2, 0.3, g);
    // 灯塔
    mesh(G.cyl, mat(0xffffff, z), -9, 5, -4, 1.4, 10, 1.4, g); mesh(G.cyl, mat(0xe53935, z), -9, 7, -4, 1.45, 1.5, 1.45, g); mesh(G.cone, mat(0xe53935, z), -9, 11, -4, 1.8, 2, 1.8, g);
    const lamp = mesh(G.sph, mat(0xfff59d, z, { emissive: 0xffeb3b, ei: 1 }), -9, 10.3, -4, 0.8, 0.8, 0.8, g);
    addCol(W, S, -9, -4, 2);
    // 小船
    const boats = [];
    for (let k = 0; k < 3; k++) {
      const b = new THREE.Group();
      mesh(G.box, mat([0xff6b6b, 0x4d96ff, 0xffd23f][k], z), 0, 0.6, 0, 2.4, 1, 5, b); mesh(G.box, mat(0xffffff, z), 0, 1.6, -0.5, 1.6, 1.2, 2, b);
      b.position.set(S.propC.x + 10 + k * 12, 0, -75 - k * 8); scene.add(b); boats.push(b);
    }
    // 塑料垃圾漂浮
    const plastic = [];
    for (let k = 0; k < 40; k++) {
      const x = -6 + Math.random() * 90, zz = -66 - Math.random() * 40;
      const p = mesh(G.box, mat([0xffffff, 0xff8a80, 0x80d8ff, 0xfff59d][k % 4]), x, 0.2, zz, 0.9, 0.25, 0.6, scene);
      p.rotation.y = Math.random() * 6; plastic.push(p);
    }
    S.update = (dt, t, solved) => {
      lamp.material.emissiveIntensity = 0.6 + Math.sin(t * 3) * 0.4;
      boats.forEach((b, k) => { b.position.y = Math.sin(t * 1.5 + k) * 0.15; b.rotation.z = Math.sin(t + k) * 0.05; });
      plastic.forEach((p, k) => { p.position.y = 0.2 + Math.sin(t * 2 + k) * 0.08; if (solved) p.scale.multiplyScalar(Math.max(0, 1 - dt * 1.5)); });
    };
    S.solve = () => { W.waterM.color.set(0x29b6f6); };
  },
  // 11 医院
  (S, g, scene, W) => {
    const z = 'hospital';
    mesh(G.box, mat(0xf5f7fa, z), 0, 6, -2, 14, 12, 9, g);
    mesh(G.box, mat(0xe53935, z), 0, 9, 2.55, 3, 1, 0.1, g); mesh(G.box, mat(0xe53935, z), 0, 9, 2.55, 1, 3, 0.1, g);
    const wins = [];
    for (let a = 0; a < 3; a++) for (let b = 0; b < 5; b++) if (!(a === 2 && b === 2)) wins.push(mesh(G.box, mat(0x90caf9, z, { emissive: 0xfff3b0, ei: 0 }), -5 + b * 2.5, 2.5 + a * 3, 2.51, 1.4, 1.4, 0.08, g));
    addCol(W, S, 0, -2, 8);
    const amb = new THREE.Group(); mesh(G.box, mat(0xffffff, z), 0, 1.2, 0, 2.2, 1.8, 4.4, amb); mesh(G.box, mat(0xe53935, z), 0, 1.2, 0, 2.25, 0.4, 4.45, amb);
    const siren = mesh(G.box, mat(0x2196f3, z, { emissive: 0x2196f3, ei: 0 }), 0, 2.25, 0.8, 0.8, 0.3, 0.4, amb);
    amb.position.set(-9, 0, 6); g.add(amb);
    S.update = (dt, t, solved) => { if (solved) { siren.material.emissiveIntensity = (Math.sin(t * 10) > 0) ? 1.5 : 0.1; wins.forEach((w) => w.material.emissiveIntensity = 0.5); } };
  },
  // 12 实验室：玻璃圆顶
  (S, g, scene, W) => {
    const z = 'lab';
    mesh(G.cyl, mat(0xe0e7ff, z), 0, 2, 0, 7, 4, 7, g);
    const dome = mesh(new THREE.SphereGeometry(6.6, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), mat(0x9fd8ff, z, { opacity: 0.55, rough: 0.1 }), 0, 4, 0, 1, 1, 1, g);
    dome.castShadow = false;
    const core = mesh(G.sphLow, mat(0x7a5cff, z, { emissive: 0x7a5cff, ei: 0.2, flat: true }), 0, 6, 0, 1.6, 1.6, 1.6, g);
    addCol(W, S, 0, 0, 7.2);
    const screens = []; for (let k = 0; k < 3; k++) { const s = mesh(G.box, mat(0x263238, z, { emissive: 0x00e5ff, ei: 0 }), -4 + k * 4, 2.4, 7.2, 2.6, 1.6, 0.15, g); screens.push(s); mesh(G.box, mat(0x90a4ae, z), -4 + k * 4, 0.8, 7.2, 0.2, 1.6, 0.2, g); }
    S.update = (dt, t, solved) => { core.rotation.y += dt * (solved ? 2 : 0.3); core.rotation.x += dt * 0.5; core.material.emissiveIntensity = solved ? 0.8 + Math.sin(t * 3) * 0.3 : 0.15; screens.forEach((s, k) => s.material.emissiveIntensity = solved ? 0.6 + Math.sin(t * 4 + k) * 0.3 : 0); };
  },
  // 13 基因诊所：旋转的 DNA 雕塑
  (S, g, scene, W) => {
    const z = 'clinic';
    mesh(G.box, mat(0xd1f2eb, z), 6, 3, -3, 9, 6, 7, g);
    addCol(W, S, 6, -3, 5.5);
    const helix = new THREE.Group(); helix.position.set(-5, 0, 0); g.add(helix);
    const cs = [0xff6b6b, 0xffc93c, 0x4d96ff, 0x5cc96b];
    for (let k = 0; k < 18; k++) {
      const y = 1 + k * 0.55, an = k * 0.55;
      const a = mesh(G.sph, mat(cs[k % 4], z), Math.cos(an) * 1.5, y, Math.sin(an) * 1.5, 0.3, 0.3, 0.3, helix);
      const b = mesh(G.sph, mat(cs[(k + 2) % 4], z), -Math.cos(an) * 1.5, y, -Math.sin(an) * 1.5, 0.3, 0.3, 0.3, helix);
      const r = mesh(G.cyl, mat(0xffffff, z), 0, y, 0, 0.08, 3, 0.08, helix); r.rotation.z = Math.PI / 2; r.rotation.y = -an;
    }
    addCol(W, S, -5, 0, 2);
    const bunny = makeNPC('rabbit', 0xffffff); bunny.scale.setScalar(0.6); bunny.position.set(0, 0, 5); g.add(bunny);
    S.update = (dt, t, solved) => { helix.rotation.y += dt * (solved ? 1.5 : 0.4); bunny.position.y = solved ? Math.abs(Math.sin(t * 5)) * 1.2 : 0; bunny.rotation.z = solved ? 0 : 0.25; };
  },
  // 14 山区救援
  (S, g, scene, W) => {
    const z = 'mountain';
    const rocks = mat(0x8d8d8d, z, { flat: true });
    for (let k = 0; k < 8; k++) { const r = mesh(G.sphLow, rocks, -8 + (k % 4) * 5, 0.6, -4 + Math.floor(k / 4) * 5, 1 + (k % 3) * 0.5, 0.8 + (k % 2) * 0.6, 1.2, g); r.rotation.y = k; addCol(W, S, -8 + (k % 4) * 5, -4 + Math.floor(k / 4) * 5, 1.4); }
    mesh(G.box, mat(0xffd23f, z), 6, 2.4, 6, 0.2, 4.8, 0.2, g); mesh(G.box, mat(0xe53935, z), 6.9, 4.3, 6, 1.6, 1, 0.1, g);
    const bot = new THREE.Group(); g.add(bot);
    mesh(G.box, mat(0xff7043, z), 0, 1.2, 0, 1.6, 1.4, 1.6, bot); mesh(G.sph, mat(0xffffff, z), 0, 2.4, 0, 0.7, 0.6, 0.7, bot);
    mesh(G.sph, mat(0x00e676, z, { emissive: 0x00e676, ei: 0.8 }), 0, 2.5, 0.55, 0.2, 0.15, 0.1, bot);
    for (const s of [-1, 1]) mesh(G.box, mat(0x455a64, z), s * 0.9, 0.4, 0, 0.4, 0.8, 1.8, bot);
    bot.position.set(-2, 0, 8);
    S.update = (dt, t, solved) => { if (solved) { bot.position.set(Math.sin(t * 0.5) * 8, 0, 8); bot.rotation.y = Math.cos(t * 0.5) > 0 ? Math.PI / 2 : -Math.PI / 2; } else bot.rotation.y = Math.sin(t) * 0.6; };
  },
  // 15 未来广场
  (S, g, scene, W) => {
    const z = 'plaza';
    { const pm = mat(0xf0e2c8, z); pm.map = W.tex.road.clone(); pm.map.repeat.set(5, 5); pm.normalMap = W.tex.roadN.clone(); pm.normalMap.repeat.set(5, 5); mesh(G.cyl, pm, 0, 0.15, 0, 14, 0.3, 14, g).receiveShadow = true; mesh(G.tor, mat(0xd8c7a6, z), 0, 0.3, 0, 14, 14, 1.2, g).rotation.x = Math.PI / 2; }
    mesh(G.cyl, mat(0x90caf9, z), 0, 0.6, 0, 4, 0.8, 4, g);
    mesh(G.cyl, mat(0xffffff, z), 0, 1.8, 0, 0.6, 2.4, 0.6, g);
    const water = []; for (let k = 0; k < 8; k++) { const w = mesh(G.sph, mat(0x7fd3ff, z, { emissive: 0x2a8ad0, ei: 0.4 }), 0, 3, 0, 0.25, 0.25, 0.25, g); w.castShadow = false; water.push(w); }
    addCol(W, S, 0, 0, 4.5);
    // 两只鸭子雕像（金色）
    const gold = mat(0xffc107, z, { metal: 0.6, rough: 0.3 });
    for (const s of [-1, 1]) { mesh(G.box, mat(0xbdbdbd, z), s * 9, 1, -6, 3, 2, 3, g); mesh(G.sph, gold, s * 9, 3, -6, 1.2, 1, 1.4, g); mesh(G.sph, gold, s * 9, 4.4, -5.4, 0.8, 0.8, 0.8, g); addCol(W, S, s * 9, -6, 2.2); }
    const flags = []; for (let k = 0; k < 8; k++) { const an = k / 8 * Math.PI * 2; mesh(G.cyl, mat(0xffffff, z), Math.cos(an) * 12, 3, Math.sin(an) * 12, 0.1, 6, 0.1, g); const f = mesh(G.box, mat([0xff6b6b, 0xffd23f, 0x4d96ff, 0x5cc96b][k % 4], z), Math.cos(an) * 12 + 0.8, 5.3, Math.sin(an) * 12, 1.6, 1, 0.05, g); flags.push(f); }
    S.update = (dt, t, solved) => {
      water.forEach((w, k) => { const p = (t * 0.8 + k / 8) % 1; const an = k / 8 * Math.PI * 2; w.position.set(Math.cos(an) * p * 3, 3 + Math.sin(p * Math.PI) * 2.5, Math.sin(an) * p * 3); });
      flags.forEach((f, k) => f.rotation.y = Math.sin(t * 3 + k) * 0.3);
    };
  },
];
