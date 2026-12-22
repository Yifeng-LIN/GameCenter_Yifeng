// 每个问题地点的场景道具、居民，以及“解决后世界怎么变化”
import * as THREE from '../lib/three.module.js';
import { mat, mesh, G, zoneMat } from './world.js';
import { makeNPC } from './npc.js';
import { matTex } from './gfx/shared.js';
import { place, batch, tinted } from './gfx/flora.js';
import { Duck } from './duck.js';
import { FOREST_BUILD, OCEAN_BUILD } from './stations2.js';
import { forestBuild2, oceanBuild2 } from './stations3.js';
import { FOREST2, OCEAN2 } from './encounters4.js';

const NPCS = [['cow', 0xffffff], ['rabbit', 0xf6e6ff], ['cat', 0xffc58a], ['bear', 0xa57a5a], ['goose', 0xffffff], ['fox', 0xff8a3d], ['goat', 0xf2efe6], ['squirrel', 0xc77a45], ['raccoon', 0x9aa0a8], ['seal', 0x8fa7bd], ['giraffe', 0xffcf6b], ['owl', 0xb08968], ['panda', 0xffffff], ['deer', 0xc8915c], ['pig', 0xffb6c1], ['koala', 0x9e9e9e], ['beaver', 0x8d5b3a], ['penguin', 0x263238], ['lion', 0xf0b34a], ['hedgehog'], ['wolf'], ['bear2'], ['owl2'], ['deer2'], ['turtle'], ['octopus'], ['dolphin'], ['crab'], ['seal2'], ['elephant', 0xa9b4c2]];
// habitants des énigmes 6 à 20 de la forêt et de la mer (dans l’ordre de encounters4.js)
const NPCS_F2 = ['squirrel2', 'rabbit2', 'bear3', 'doe', 'mole', 'fox2', 'owl3', 'badger', 'bee', 'boar', 'marmot', 'beaver2', 'lynx', 'bear4', 'deer3'].map((k) => [k]);
const NPCS_O2 = ['gull', 'pelican', 'otter', 'walrus', 'starfish', 'whale', 'grouper', 'shrimp', 'turtle2', 'herring', 'seal3', 'sealion', 'dolphin2', 'crab2', 'octopus2'].map((k) => [k]);
NPCS.splice(24, 0, ...NPCS_F2); NPCS.splice(44, 0, ...NPCS_O2);

export function buildStations(root, W, C = {}) {
  const list = [];
  W.stations.forEach((st, i) => {
    const scene = W.groups[st.world];
    const base = st.pos.clone().addScaledVector(st.nrm, 6);
    // 场景道具放在路边稍远一点
    const propC = st.pos.clone().addScaledVector(st.nrm, 18);
    const ang = Math.atan2(-st.nrm.x, -st.nrm.z); // 面向道路
    const [kind, col] = NPCS[i];
    const npc = makeNPC(kind);
    npc.position.copy(base); npc.rotation.y = ang;
    scene.add(npc);
    W.colliders.push({ x: base.x, z: base.z, r: 1.1 });
    const props = new THREE.Group(); props.position.copy(propC); props.rotation.y = ang; scene.add(props);
    const S = { idx: i, st, npc, props, anchor: base, propC, ang, update: null, solve: null };
    BUILD[i](S, props, scene, W);
    list.push(S);
  });
  mowUnder(list, W);
  return list;
}

// l’herbe ne traverse pas les sols, les tables, les bâtiments… : on la retire sous tout ce qui est large et posé par terre
function mowUnder(list, W) {
  const T = { city: [], forest: [], ocean: [] }, bb = new THREE.Box3(), size = new THREE.Vector3(), q = new THREE.Vector3();
  for (const S of list) { S.props.updateMatrixWorld(true); S.props.traverse((o) => {
    if (!o.isMesh || o.isInstancedMesh || /feuille|ecorce|corail|roche/.test(o.material.name) || o.geometry.type === 'PlaneGeometry') return;
    o.geometry.computeBoundingBox(); const L = o.geometry.boundingBox; bb.copy(L).applyMatrix4(o.matrixWorld); bb.getSize(size);
    if (bb.min.y > 0.45 || Math.min(size.x, size.z) < 0.9) return;
    const inv = o.matrixWorld.clone().invert(), y = (bb.min.y + bb.max.y) / 2, c = L.getCenter(new THREE.Vector3()), h = L.getSize(new THREE.Vector3()).multiplyScalar(0.5), round = /Extrude|Cylinder|Sphere/.test(o.geometry.type), up = new THREE.Vector3(0, 1, 0).transformDirection(inv), k = Math.abs(up.x) > 0.7 ? 'x' : Math.abs(up.y) > 0.7 ? 'y' : 'z';
    const m = 0.35, sx = new THREE.Vector3().setFromMatrixScale(o.matrixWorld);
    T[bb.min.x > 500 ? 'forest' : bb.max.x < -500 ? 'ocean' : 'city'].push({ box: [bb.min.x - m, bb.min.z - m, bb.max.x + m, bb.max.z + m], in(x, z) {
      q.set(x, y, z).applyMatrix4(inv).sub(c); let r = 0; for (const a of ['x', 'y', 'z']) if (a !== k) { const v = Math.abs(q[a]) / (h[a] + m / sx[a]); r = round ? r + v * v : Math.max(r, v); } return r < 1; } });
  }); }
  for (const w in T) W.lands[w].mow(T[w]);
}

const col = (S, r) => { S.colList = S.colList || []; };
function addCol(W, S, lx, lz, r) {
  const v = new THREE.Vector3(lx, 0, lz).applyAxisAngle(new THREE.Vector3(0, 1, 0), S.ang).add(S.propC);
  W.colliders.push({ x: v.x, z: v.z, r });
}

const K = (g, name, x, y, z, o) => place(name, g, x, y, z, o);
const CITY_BUILD = [
  // 1 ferme : grange, silo, moulin, chien-robot
  (S, g, scene, W) => {
    K(g, 'grange', 1, 0, -2); K(g, 'silo', 11.4, 0, -4); K(g, 'moulin', -14.5, 0, -5);
    for (const x of [-3.5, 1, 5.5]) addCol(W, S, x, -2, 5); addCol(W, S, 11.4, -4, 2.6); addCol(W, S, -14.5, -5, 3.6);
    const blades = K(g, 'ailes', -14.5, 10.6, -1.7);
    for (const [x, zz, r] of [[-8, 4.5, 0.4], [-9.8, 3.2, 1.9], [9, 3.4, 0.2], [-8.9, 5.9, -0.5]]) K(g, 'foin', x, 0, zz, { ry: r });
    K(g, 'tonneau', 7, 0, 5); K(g, 'caisse', 8.2, 0, 5.3, { ry: 0.3 });
    for (let k = 0; k < 3; k++) K(g, 'cloture', 8 + k * 4, 0, 8);
    const dog = new THREE.Group(); K(dog, 'chien', 0, 1.0, 0); dog.position.set(4, 0, 9); g.add(dog);
    const legs = []; for (const [x, zz] of [[-0.52, 0.8], [0.52, 0.8], [-0.52, -0.8], [0.52, -0.8]]) legs.push(K(dog, 'chienpatte', x, 0.9, zz));
    let t0 = 0;
    S.update = (dt, t, solved) => {
      blades.rotation.z += dt * (solved ? 1.2 : 0.25);
      if (solved) { t0 += dt; dog.position.set(Math.cos(t0 * 0.6) * 6, 0, 9 + Math.sin(t0 * 0.6) * 2.5); dog.rotation.set(0, -t0 * 0.6, 0); legs.forEach((l, k) => l.rotation.x = Math.sin(t0 * 10 + (k === 0 || k === 3 ? 0 : Math.PI)) * 0.6); }
      else { const ph = (t % 3) / 3; dog.rotation.z = ph > 0.6 ? Math.min(1.4, (ph - 0.6) * 6) : 0; dog.position.y = dog.rotation.z * 0.3; legs.forEach((l, k) => l.rotation.x = Math.sin(t * 7 + k) * 0.8); }
    };
  },
  // 2 verger : pommiers, caisses qui se remplissent
  (S, g, scene, W) => {
    const more = [];
    for (let a = 0; a < 2; a++) for (let b = 0; b < 4; b++) { const x = -10.5 + b * 7, zz = -5 + a * 7.5; K(g, 'pommier', x, 0, zz, { s: 0.92, ry: a * 2 + b }); addCol(W, S, x, zz, 1.1); for (let k = 0; k < 5; k++) { const an = k * 1.3 + a; more.push({ x: x + Math.cos(an) * 1.9, z: zz + Math.sin(an) * 1.9, y: 0.02, s: 0.75, ry: k }); } }
    const few = [], full = [];
    for (let k = 0; k < 5; k++) { const x = -6 + k * 3; K(g, 'panier', x, 0, 7.6, { ry: k }); for (let i = 0; i < 9; i++) { const an = i * 2.4, r = 0.16 * Math.sqrt(i); (k < 1 ? few : full).push({ x: x + Math.cos(an) * r * 1.6, z: 7.6 + Math.sin(an) * r * 1.2, y: 0.45 + (i < 4 ? 0.22 : 0), s: 0.8, ry: i }); } }
    batch('pomme', g, few); const late = new THREE.Group(); late.visible = false; g.add(late); batch('pomme', late, [...full, ...more]);
    K(g, 'brouette', 9.5, 0, 6.6, { ry: 0.5 });
    S.solve = () => { late.visible = true; };
  },
  // 3 fleuriste : les fleurs poussent quand l’ADN est réparé
  (S, g, scene, W) => {
    K(g, 'fleuriste', 0, 0, -2); for (const x of [-2.8, 2.8]) addCol(W, S, x, -2, 4.4);
    const fc = [0xff4f8b, 0xffc21f, 0xa45cf0, 0xff7a3d, 0xffffff], it = [];
    for (let k = 0; k < 60; k++) it.push({ x: -9 + (k % 15) * 1.28 + Math.sin(k * 7) * 0.25, z: 6.2 + Math.floor(k / 15) * 0.8 + Math.cos(k * 5) * 0.2, y: 0, s: 1, ry: k * 1.7, c: fc[(k * 3) % 5] });
    const F = batch('fleur', g, it, { tint: 'petale' }); let h = 0.35, last = 0; const put = () => it.forEach((o, i) => { o.s = h * (1 + 0.25 * Math.sin(i * 3)); F.set(i, o); }); put();
    K(g, 'jardiniere', -8.6, 0, -1, { ry: 1.57 }); K(g, 'banc', 8.4, 0, 1, { ry: -0.6 });
    S.update = (dt, t, solved) => { const w = solved ? 1.45 : 0.35; h += (w - h) * Math.min(1, dt * 1.5); if (Math.abs(h - last) > 0.01) { last = h; put(); } };
  },
  // 4 街道垃圾
  (S, g, scene, W) => {
    const z = 'street'; void mat;
    W.house(S.propC.x + S.st.dir.x * 10, S.propC.z + S.st.dir.z * 10, 0, 1, z).lookAt(S.st.pos.x, 0, S.st.pos.z);
    W.house(S.propC.x - S.st.dir.x * 10, S.propC.z - S.st.dir.z * 10, 0, 1, z).lookAt(S.st.pos.x, 0, S.st.pos.z);
    const trash = [];
    for (let k = 0; k < 9; k++) {
      const p = S.st.pos.clone().addScaledVector(S.st.dir, (k - 4) * 3).addScaledVector(S.st.nrm, (k % 3 - 1) * 2.5 - 1);
      const m = K(scene, ['sac', 'colis', 'bouteille', 'sac', 'tonneau'][k % 5], p.x, 0.02, p.z, { s: [1, 0.6, 0.9, 0.8, 0.6][k % 5], ry: k }); if (k % 5 === 2) { m.rotation.z = 1.57; m.position.y = 0.2; } trash.push(m);
    }
    const bins = [];
    [[0x4d96ff, -2.5], [0x5cc96b, 0], [0x9aa3ad, 2.5]].forEach(([c, x]) => { const b = K(g, 'bac', x, 0, 6.3, { mats: { boisp: tinted('boisp', c) } }); b.visible = false; bins.push(b); });
    S.update = (dt, t, solved) => { if (solved) trash.forEach((m) => { m.scale.multiplyScalar(Math.max(0, 1 - dt * 2)); }); };
    S.solve = () => bins.forEach((b) => b.visible = true);
  },
  // 5 河边：河堤会升高
  (S, g, scene, W) => {
    const z = 'river';
    // deux maisons au bord de l’eau, sur la terre ferme
    for (const [x, zz] of [[8.5, 0], [10.5, -13]]) { const v = new THREE.Vector3(x, 0, zz).applyAxisAngle(new THREE.Vector3(0, 1, 0), S.ang).add(S.propC); W.house(v.x, v.z, 0, 1, z).lookAt(S.st.pos.x, 0, S.st.pos.z); }
    // 水位尺
    K(g, 'regle', -3.2, -0.4, 3, { s: 0.85 }); addCol(W, S, -3.2, 3, 0.9);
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
  // 6 relais colis : escalier et robot livreur
  (S, g, scene, W) => {
    K(g, 'relais', -7, 0, -3); addCol(W, S, -9.4, -3, 4.2); addCol(W, S, -4.8, -3, 4.2);
    K(g, 'escalier', 1.3, 0, 0); addCol(W, S, 1.3, -1.5, 1.9); addCol(W, S, 1.3, 2, 1.9);
    const bot = K(g, 'livreur', 1.3, 0, -5);
    K(g, 'camionette', -12.6, 0, 5.8, { ry: 1.2 }); addCol(W, S, -12.6, 5.8, 2.4);
    for (const [x, y, zz, r] of [[-5.6, 0, 2.4, 0.2], [-4.3, 0, 2.6, -0.3], [-5, 1, 2.5, 0.5], [-2.9, 0, 2.3, 0.1]]) K(g, 'colis', x, y, zz, { ry: r });
    S.update = (dt, t, solved) => {
      if (solved) { const p = (Math.sin(t * 0.6) + 1) / 2, k = p * 4; bot.position.set(1.3, 0.88 + 0.8 * (Math.floor(k) + Math.min(1, (k % 1) * 3)), -2.8 + p * 5.4); bot.rotation.y = Math.cos(t * 0.6) > 0 ? 0 : Math.PI; }
      else { bot.position.set(1.3 + Math.sin(t * 3) * 0.9, 0, -5.2 + Math.cos(t * 3) * 1.2); bot.rotation.y = t * 3; }
    };
  },
  // 7 rizière à sec
  (S, g, scene, W) => {
    const z = 'field';
    const soil = mat(0x6b4a2c, z, { from: 0xb39063, rough: 0.95 }); Object.assign(soil, matTex('sable', 5)); mesh(G.box, soil, 0, 0.05, 0, 23, 0.16, 15, g);
    for (let a = 0; a < 8; a++) mesh(G.box, soil, 0, 0.16, -6.4 + a * 1.85, 22, 0.2, 0.7, g);
    const riceM = zoneMat(z, tinted('plante', 0xffffff), 0xe8c060, 0xffffff), it = [];
    for (let a = 0; a < 8; a++) for (let b = 0; b < 17; b++) it.push({ x: -10.4 + b * 1.3 + Math.sin(a * 9 + b) * 0.2, z: -6.4 + a * 1.85, y: 0.22, s: 1.25, sy: 0.4, ry: a * 3 + b, rz: 0 });
    const R = batch('riz', g, it, { mats: { plante: riceM } }); let h = 0.4, last = 1;
    K(g, 'tonneau', -12.6, 0, 7.6); K(g, 'cloture', 9, 0, 8.6); K(g, 'cloture', 13, 0, 8.6);
    S.update = (dt, t, solved) => { h += ((solved ? 1.15 : 0.45) - h) * Math.min(1, dt); if (Math.abs(h - last) > 0.01) { last = h; it.forEach((o, i) => { o.sy = h * (0.9 + 0.2 * Math.sin(i * 5)); o.rx = (1 - h) * 0.35 * Math.sin(i * 3); R.set(i, o); }); } };
  },
  // 8 parc : les arbres malades (jaunes) reverdissent
  (S, g, scene, W) => {
    const z = 'park', leaf = [0xd9b23a, 0xb8c24a].map((c) => zoneMat(z, tinted('feuille', c), c, 0xffffff));
    for (let k = 0; k < 7; k++) { const an = k / 7 * Math.PI * 2 + 0.2, x = Math.cos(an) * 10, zz = Math.sin(an) * 8.4 - 1; if (zz > 5) continue; K(g, k % 2 ? 'chene1' : 'chene2', x, 0, zz, { s: 0.6, ry: k, mats: { feuille: leaf[k % 2] } }); addCol(W, S, x, zz, 1); }
    K(g, 'fontaine', 0, 0, 0, { s: 0.8 }); addCol(W, S, 0, 0, 4);
    K(g, 'banc', -5.4, 0, 4, { ry: 0.4 }); K(g, 'banc', 5.4, 0, 4, { ry: -0.4 }); K(g, 'jardiniere', 0, 0, 5.6);
  },
  // 9 centre de tri
  (S, g, scene, W) => {
    K(g, 'triage', 0, 0, -3); for (const x of [-5, 0, 5]) addCol(W, S, x, -4.5, 5);
    K(g, 'convoyeur', -1, 0, 4.6); for (const x of [-5, -1, 3]) addCol(W, S, x, 4.6, 1.6);
    const items = []; for (let k = 0; k < 6; k++) items.push(K(g, ['bouteille', 'colis', 'tonneau'][k % 3], -5 + k * 1.7, 1.2, 4.6, { s: [1, 0.75, 0.55][k % 3], ry: k }));
    [0xf2c21f, 0x2f6fc4, 0x3c9a4a, 0x6b5a4c].forEach((c, k) => { K(g, 'bac', -6 + k * 3.2, 0, 7.6, { mats: { boisp: tinted('boisp', c) } }); addCol(W, S, -6 + k * 3.2, 8.2, 1.2); });
    const smoke = []; for (let k = 0; k < 8; k++) { const s = mesh(G.sph, new THREE.MeshLambertMaterial({ color: 0x777777, transparent: true, opacity: 0.7, depthWrite: false }), 5.4, 14 + k, -7.6, 1, 1, 1, g); s.castShadow = s.receiveShadow = false; smoke.push(s); }
    S.update = (dt, t, solved) => {
      items.forEach((m, k) => { m.position.x = solved ? -6 + ((t * 1.6 + k * 1.75) % 10) : -5.4 + k * 1.7; });
      smoke.forEach((s, k) => { const p = (t * 0.22 + k / 8) % 1; s.position.set(5.4 + p * p * 5, 13.2 + p * 9, -7.6); s.scale.setScalar((solved ? 0.5 : 1.3) * (0.45 + p * 1.6)); s.material.color.set(solved ? 0xffffff : 0x6a6a6a); s.material.opacity = Math.sin(p * Math.PI) * (solved ? 0.22 : 0.5); });
    };
  },
  // 10 port : ponton, phare, chalutiers, plastique en mer
  (S, g, scene, W) => {
    K(scene, 'ponton', S.propC.x + 4, 0.25, -69); K(g, 'phare', -10, 0, -4); addCol(W, S, -10, -4, 3);
    const lamp = mesh(G.sph, mat(0xfff0b0, null, { emissive: 0xffd060, ei: 1 }), -10, 12.4, -4, 0.5, 0.6, 0.5, g);
    K(g, 'casier', 6.6, 0, 1.5, { ry: 0.4 }); K(g, 'casier', 6.8, 0.62, 1.4, { ry: 0.2 }); K(g, 'casier', 8.3, 0, 1.9, { ry: -0.5 }); K(g, 'tonneau', 7.6, 0, 3.6); K(g, 'caisse', -5.5, 0, 1);
    const boats = [];
    for (let k = 0; k < 3; k++) { const b = K(scene, k === 1 ? 'barque' : 'chalutier', S.propC.x + 10 + k * 12, 0, -75 - k * 8, { s: k === 1 ? 1.2 : 1.1, ry: 0.6 + k * 1.3 }); b.position.y = -0.4; boats.push(b); }
    // 塑料垃圾漂浮
    const plastic = [];
    for (let k = 0; k < 40; k++) {
      const x = -6 + Math.random() * 90, zz = -66 - Math.random() * 40;
      const p = K(scene, k % 3 ? 'bouteille' : 'sac', x, 0.2, zz, { s: 1.1 }); p.rotation.set(1.4, Math.random() * 6, 0); plastic.push(p);
    }
    S.update = (dt, t, solved) => {
      lamp.material.emissiveIntensity = 0.6 + Math.sin(t * 3) * 0.4;
      boats.forEach((b, k) => { b.position.y = -0.4 + Math.sin(t * 1.5 + k) * 0.15; b.rotation.z = Math.sin(t + k) * 0.05; });
      plastic.forEach((p, k) => { p.position.y = 0.2 + Math.sin(t * 2 + k) * 0.08; if (solved) p.scale.multiplyScalar(Math.max(0, 1 - dt * 1.5)); });
    };
    S.solve = () => { W.waterM.color.set(0x29b6f6); };
  },
  // 11 hôpital et ambulance
  (S, g, scene, W) => {
    K(g, 'hopital', 1, 0, -3); for (const x of [-4.5, 1, 6.5]) addCol(W, S, x, -4.5, 5); addCol(W, S, 3.6, 0.5, 4);
    const amb = K(g, 'ambulance', -3.6, 0, 6, { ry: 1.35 }); addCol(W, S, -4.6, 5.8, 1.9); addCol(W, S, -2.4, 6.2, 1.9); const gyro = K(amb, 'gyrophare', 0, 3.62, 1);
    const glow = [-4.6, 0.6, 3.6, 6.6].map((x) => { const m = mesh(G.box, new THREE.MeshBasicMaterial({ color: 0xffe3a0, transparent: true, opacity: 0.55 }), x, 5.3, -0.78, 2, 1.7, 0.02, g); m.castShadow = false; m.visible = false; return m; });
    K(g, 'banc', 9.8, 0, 5, { ry: -0.5 });
    S.update = (dt, t, solved) => { gyro.visible = solved && Math.sin(t * 10) > 0; glow.forEach((m) => { m.visible = solved; }); };
  },
  // 12 laboratoire sous dôme : une molécule tourne au centre
  (S, g, scene, W) => {
    const z = 'lab'; K(g, 'labo', 0, 0, -1); addCol(W, S, 0, -1, 7.8); const dome = K(g, 'doverre', 0, 4.3, -1, {}); dome.scale.set(6.55, 6.35, 6.55);
    const core = new THREE.Group(); core.position.set(0, 7, -1); g.add(core); const at = [mat(0x7a5cff, z, { rough: 0.25, emissive: 0x3a1fb0, ei: 0.4 }), mat(0x2fc4e8, z, { rough: 0.25, emissive: 0x0a5a80, ei: 0.4 }), mat(0xffb52e, z, { rough: 0.25, emissive: 0x7a4a00, ei: 0.4 })], bar = mat(0xe8edf2, z, { metal: 0.6, rough: 0.3 });
    mesh(G.sph, at[0], 0, 0, 0, 1.1, 1.1, 1.1, core);
    for (let k = 0; k < 8; k++) { const d = new THREE.Vector3(Math.sin(k * 2.4) * Math.sqrt(1 - ((k - 3.5) / 4) ** 2), (k - 3.5) / 4, Math.cos(k * 2.4) * Math.sqrt(1 - ((k - 3.5) / 4) ** 2)), p = d.clone().multiplyScalar(2.3); mesh(G.sph, at[1 + (k % 2)], p.x, p.y, p.z, 0.55, 0.55, 0.55, core); const b = mesh(G.cyl, bar, p.x / 2, p.y / 2, p.z / 2, 0.12, 2.3, 0.12, core); b.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d); }
    const lights = []; for (let k = 0; k < 3; k++) { K(g, 'ecran', -5 + k * 5 + (k === 1 ? 0 : 0), 0, k === 1 ? 9.6 : 9, { s: 0.9, ry: (k - 1) * -0.25 }); const l = mesh(G.box, new THREE.MeshBasicMaterial({ color: 0x55e0ff, transparent: true, opacity: 0 }), -5 + k * 5, 2.25, (k === 1 ? 9.6 : 9) + 0.14, 2.3, 1.4, 0.01, g); l.rotation.y = (k - 1) * -0.25; l.castShadow = false; lights.push(l); }
    S.update = (dt, t, solved) => { core.rotation.y += dt * (solved ? 1.2 : 0.25); core.rotation.x += dt * 0.2; lights.forEach((l, k) => { l.material.opacity = solved ? 0.18 + Math.sin(t * 4 + k) * 0.12 : 0; }); };
  },
  // 13 clinique génétique : grande hélice d’ADN
  (S, g, scene, W) => {
    const z = 'clinic'; K(g, 'clinique', 6.4, 0, -4); addCol(W, S, 4, -4, 4.4); addCol(W, S, 9, -4, 4.4);
    K(g, 'socle', -6, 0, -1, { s: 1.15 }); addCol(W, S, -6, -1, 2.6);
    const helix = new THREE.Group(); helix.position.set(-6, 2.6, -1); g.add(helix);
    const cs = [0xff5a5a, 0xffc02e, 0x3f8cff, 0x4cc060].map((c) => mat(c, z, { rough: 0.3 })), rail = mat(0xf2f4f6, z, { rough: 0.3 }), pa = [], pb = [];
    for (let k = 0; k < 15; k++) {
      const y = 0.4 + k * 0.6, an = k * 0.5, c = Math.cos(an) * 1.55, d = Math.sin(an) * 1.55; pa.push(new THREE.Vector3(c, y, d)); pb.push(new THREE.Vector3(-c, y, -d));
      for (const s of [1, -1]) { const r = mesh(G.cyl, cs[(k + (s > 0 ? 0 : 2)) % 4], s * c / 2, y, s * d / 2, 0.13, 1.5, 0.13, helix); r.rotation.set(0, -an, Math.PI / 2, 'YXZ'); }
    }
    for (const p of [pa, pb]) { const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p), 80, 0.2, 10), rail); m.castShadow = true; helix.add(m); }
    const bunny = makeNPC('rabbit'); bunny.scale.setScalar(0.6); bunny.position.set(0, 0, 5); g.add(bunny);
    S.update = (dt, t, solved) => { helix.rotation.y += dt * (solved ? 1.2 : 0.35); bunny.userData.tick(dt, t, false, { solved }); bunny.position.y = solved ? Math.abs(Math.sin(t * 5)) * 1.2 : 0; bunny.rotation.z = solved ? 0 : 0.2; };
  },
  // 14 secours en montagne
  (S, g, scene, W) => {
    const z = 'mountain';
    for (let k = 0; k < 9; k++) { const x = -9 + (k % 5) * 4.4, zz = k < 5 ? -6 : -0.5, s = 1.5 + ((k * 7) % 5) * 0.35; K(g, ['roche1', 'roche2', 'roche3'][k % 3], x + Math.sin(k * 5), -0.1, zz + Math.cos(k * 3), { s, ry: k * 1.9 }); addCol(W, S, x + Math.sin(k * 5), zz + Math.cos(k * 3), s * 1.1); }
    for (const [x, zz, s] of [[-11, -9, 0.7], [11, -8, 0.85], [8, -11, 0.6]]) K(g, 'sapin1', x, 0, zz, { s });
    mesh(G.cyl, mat(0xf0f0ec, z), 8, 2.9, 5, 0.1, 5.8, 0.1, g); const flag = mesh(G.box, mat(0xd23b36, z), 9.05, 5.1, 5, 2, 1.3, 0.06, g); mesh(G.box, mat(0xffffff, z), 9.05, 5.1, 5, 0.9, 0.24, 0.1, g); mesh(G.box, mat(0xffffff, z), 9.05, 5.1, 5, 0.24, 0.9, 0.1, g); void flag;
    const bot = K(g, 'sauveteur', -2, 0, 7);
    S.update = (dt, t, solved) => { if (solved) { bot.position.set(Math.sin(t * 0.5) * 7, 0, 7); bot.rotation.y = Math.cos(t * 0.5) > 0 ? Math.PI / 2 : -Math.PI / 2; } else bot.rotation.y = Math.sin(t) * 0.6; };
  },
  // 15 fête foraine : stand des billes + grande roue
  (S, g, scene, W) => {
    const z = 'fair';
    K(g, 'chapiteau', -7, 0, 1);
    addCol(W, S, -7, 2, 4.2);
    // grande roue
    const wheel = new THREE.Group(); wheel.position.set(8, 9, -3); g.add(wheel);
    const rimM = mat(0x7a5cff, z, { metal: 0.4, rough: 0.4 });
    const rim = new THREE.Mesh(new THREE.TorusGeometry(7, 0.22, 10, 48), rimM); rim.castShadow = true; wheel.add(rim);
    const rim2 = rim.clone(); rim2.position.z = 1.4; wheel.add(rim2);
    for (let k = 0; k < 12; k++) { const sp = mesh(G.cyl, rimM, 0, 0, 0.7, 0.08, 14, 0.08, wheel); sp.rotation.z = k / 12 * Math.PI; }
    const cabins = [];
    for (let k = 0; k < 8; k++) { const c = new THREE.Group(); mesh(G.rbox, mat([0xff6b6b, 0xffd23f, 0x4d96ff, 0x5cc96b][k % 4], z), 0, -0.9, 0.7, 1.2, 1.1, 1.2, c); mesh(G.cyl, rimM, 0, -0.2, 0.7, 0.05, 0.6, 0.05, c); wheel.add(c); cabins.push(c); }
    for (const sx of [-1, 1]) { const leg = mesh(G.cyl, mat(0x5d4bb5, z), sx * 2.6, -4.5, 0.7, 0.25, 10, 0.25, wheel); leg.rotation.z = sx * 0.28; }
    addCol(W, S, 8, -3, 4);
    // guirlande de fanions
    for (let k = 0; k < 14; k++) { const f = mesh(G.cone4, mat([0xff6b6b, 0xffd23f, 0x4d96ff, 0x5cc96b][k % 4], z), -9 + k * 1.4, 6.6 - Math.sin(k / 13 * Math.PI) * 1.2, 7, 0.35, 0.6, 0.1, g); f.rotation.x = Math.PI; }
    const bear = makeNPC('bear'); bear.scale.setScalar(0.45); bear.position.set(-5.3, 1.1, 4.7); bear.visible = false; g.add(bear);
    S.solve = () => { bear.visible = true; };
    S.update = (dt, t, solved) => {
      wheel.rotation.z += dt * (solved ? 0.35 : 0.05);
      cabins.forEach((c, k) => { const a = k / 8 * Math.PI * 2; c.position.set(Math.cos(a) * 7, Math.sin(a) * 7, 0); c.rotation.z = -wheel.rotation.z; });
    };
  },
  // 16 dés du magicien
  (S, g, scene, W) => {
    const z = 'dice';
    const dieM = [mat(0xff5d5d, z, { rough: 0.35 }), mat(0x4d96ff, z, { rough: 0.35 })], dot = mat(0xffffff, z);
    const dice = [];
    const PIPS = [[[0, 0]], [[-1, -1], [1, 1]], [[-1, -1], [0, 0], [1, 1]], [[-1, -1], [1, -1], [-1, 1], [1, 1]], [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]]];
    const FACES = [[0, 0, 1], [0, 0, -1], [1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0]];
    for (let d = 0; d < 2; d++) {
      const die = new THREE.Group(); die.position.set(-5 + d * 9, 1.6, 0); g.add(die);
      mesh(G.rbox, dieM[d], 0, 0, 0, 3, 3, 3, die);
      FACES.forEach((n, fi) => PIPS[fi].forEach(([a, b]) => {
        const p = new THREE.Vector3(...n).multiplyScalar(1.52); const u = n[0] ? [0, a, b] : n[1] ? [a, 0, b] : [a, b, 0];
        mesh(G.sph, dot, p.x + u[0] * 0.75, p.y + u[1] * 0.75, p.z + u[2] * 0.75, 0.24, 0.24, 0.24, die).scale.setComponent(Math.abs(n[0]) ? 0 : Math.abs(n[1]) ? 1 : 2, 0.06);
      }));
      dice.push(die); addCol(W, S, -5 + d * 9, 0, 2.4);
    }
    // chapeau de magicien et baguette
    const hat = new THREE.Group(); hat.position.set(2, 0, -6); g.add(hat);
    mesh(G.cyl, mat(0x222244, z), 0, 0.1, 0, 1.8, 0.2, 1.8, hat); mesh(G.cyl, mat(0x222244, z), 0, 1.5, 0, 1.1, 2.8, 1.1, hat); mesh(G.cyl, mat(0xb388ff, z), 0, 0.6, 0, 1.12, 0.4, 1.12, hat);
    const stars = []; for (let k = 0; k < 6; k++) { const st = mesh(G.sph, mat(0xffe066, z, { emissive: 0xffd23f, ei: 0.8 }), 0, 3, 0, 0.2, 0.2, 0.2, hat); st.castShadow = false; stars.push(st); }
    addCol(W, S, 2, -6, 2);
    S.update = (dt, t, solved) => {
      dice.forEach((d, k) => { if (solved) { d.position.y = 1.6 + Math.abs(Math.sin(t * 2 + k)) * 2; d.rotation.x += dt * (1 + k); d.rotation.y += dt * 0.7; } else { d.rotation.y = Math.sin(t * 0.5 + k) * 0.3; } });
      stars.forEach((s2, k) => { const a = t * 1.5 + k; s2.position.set(Math.cos(a) * 1.6, 3.2 + Math.sin(t * 3 + k) * 0.5, Math.sin(a) * 1.6); });
    };
  },
  // 17 parc de jeux
  (S, g, scene, W) => {
    const z = 'playground';
    const wood = mat(0xc28a55, z), metal = mat(0x90a4ae, z, { metal: 0.6, rough: 0.35 });
    { const sm = mat(0xf0cf98, z, { rough: 0.95 }); Object.assign(sm, matTex('sable', 5)); mesh(G.cyl, sm, 0, 0.05, 0, 11, 0.1, 11, g).receiveShadow = true; }
    // toboggan
    const sl = new THREE.Group(); sl.position.set(-5, 0, -3); g.add(sl);
    for (const sx of [-1, 1]) mesh(G.cyl, metal, sx * 0.8, 1.6, -1.4, 0.1, 3.2, 0.1, sl);
    mesh(G.box, wood, 0, 3.2, -1.4, 1.8, 0.2, 1.4, sl);
    const ramp = mesh(G.rbox, mat(0xff7043, z, { rough: 0.3 }), 0, 1.7, 1.2, 1.4, 0.15, 4.2, sl); ramp.rotation.x = 0.72;
    for (let k = 0; k < 5; k++) mesh(G.box, metal, 0, 0.6 + k * 0.55, -2.2, 1.2, 0.08, 0.08, sl);
    addCol(W, S, -5, -3, 2.5);
    // balançoire
    const sw = new THREE.Group(); sw.position.set(5, 0, -2); g.add(sw);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const l = mesh(G.cyl, metal, sx * 2.4, 2, sz * 0.7, 0.1, 4.2, 0.1, sw); l.rotation.x = -sz * 0.3; }
    mesh(G.cyl, metal, 0, 4, 0, 0.1, 4.9, 0.1, sw).rotation.z = Math.PI / 2;
    const seats = []; for (const sx of [-1.1, 1.1]) { const s2 = new THREE.Group(); s2.position.set(sx, 4, 0); sw.add(s2); for (const cx of [-0.35, 0.35]) mesh(G.cyl, mat(0x8d6e63, z, { metal: 0.3 }), cx, -1.5, 0, 0.03, 3, 0.03, s2); mesh(G.rbox, mat(0x4d96ff, z), 0, -3, 0, 0.9, 0.12, 0.5, s2); seats.push(s2); }
    addCol(W, S, 5, -2, 2.8);
    // clôture avec un trou (réparé une fois résolu)
    for (const x of [-9, -5, -1, 9]) K(g, 'cloture', x, 0, 7.4);
    const fix = new THREE.Group(); fix.visible = false; g.add(fix); for (const x of [3, 5.4]) K(fix, 'cloture', x, 0, 7.4, { s: 0.98, mats: { blanc: tinted('blanc', 0x7cc47a) } });
    const ball = mesh(G.sph, mat(0xff5252, z, { rough: 0.4 }), 5, 0.35, 5, 0.35, 0.35, 0.35, g);
    S.solve = () => { fix.visible = true; };
    S.update = (dt, t, solved) => {
      seats.forEach((s2, k) => (s2.rotation.x = Math.sin(t * 1.8 + k * 1.3) * (solved ? 0.6 : 0.2)));
      ball.position.z = solved ? 3 + Math.sin(t * 1.2) * 2 : 5 + Math.sin(t * 0.8) * 1.6; ball.rotation.x += dt * 2;
    };
  },
  // 18 station météo + pique-nique
  (S, g, scene, W) => {
    const z = 'weather';
    const metal = mat(0xcfd8dc, z, { metal: 0.7, rough: 0.3 });
    mesh(G.cyl, metal, 0, 4, -4, 0.12, 8, 0.12, g);
    const cups = new THREE.Group(); cups.position.set(0, 8, -4); g.add(cups);
    for (let k = 0; k < 3; k++) { const a = k / 3 * Math.PI * 2; const arm = mesh(G.cyl, metal, Math.cos(a) * 0.6, 0, Math.sin(a) * 0.6, 0.04, 1.2, 0.04, cups); arm.rotation.set(0, -a, Math.PI / 2); mesh(G.sph, mat(0xff7043, z), Math.cos(a) * 1.2, 0, Math.sin(a) * 1.2, 0.25, 0.25, 0.25, cups); }
    const vane = new THREE.Group(); vane.position.set(0, 7, -4); g.add(vane); mesh(G.box, mat(0x1e88e5, z), 0.8, 0, 0, 1.6, 0.5, 0.05, vane); mesh(G.cone, mat(0x1e88e5, z), -0.3, 0, 0, 0.18, 0.6, 0.18, vane).rotation.z = Math.PI / 2;
    mesh(G.rbox, mat(0xffffff, z), 3, 1, -4, 1.6, 2, 1.2, g); mesh(G.box, mat(0x263238, z), 3, 1.4, -3.38, 1.1, 0.6, 0.02, g);
    addCol(W, S, 1.5, -4, 2);
    // tables de pique-nique
    for (const tx of [-6, 6]) { K(g, 'table', tx, 0, 3, { s: 1.2 }); K(g, 'banc', tx, 0, 5, { ry: Math.PI }); K(g, 'banc', tx, 0, 1); addCol(W, S, tx, 3, 2.4); }
    // parasol + nuage de pluie (avant) / soleil (après)
    const um = new THREE.Group(); um.position.set(0, 0, 3); g.add(um);
    mesh(G.cyl, metal, 0, 1.8, 0, 0.06, 3.6, 0.06, um); const top = new THREE.Mesh(new THREE.ConeGeometry(2.4, 1, 16, 1, true), mat(0xff5d8f, z)); top.position.y = 3.6; top.castShadow = true; um.add(top);
    const cloud = new THREE.Group(); cloud.position.set(0, 10, 2); g.add(cloud);
    const cm = mat(0x90a4ae, z); for (let k = 0; k < 4; k++) mesh(G.sphLow, cm, k * 1.3 - 2, Math.sin(k) * 0.3, 0, 1.3, 0.9, 1.1, cloud);
    const drops = []; for (let k = 0; k < 14; k++) { const d = mesh(G.sph, mat(0x64b5f6, z), 0, 0, 0, 0.06, 0.25, 0.06, g); d.castShadow = false; drops.push(d); }
    const blanket = new THREE.Group(); blanket.visible = false; g.add(blanket);
    mesh(G.box, mat(0xe53935, z), 0, 0.06, 8, 3, 0.05, 2.4, blanket); mesh(G.rbox, mat(0xc68642, z), 0.6, 0.45, 8, 0.9, 0.7, 0.6, blanket);
    for (let k = 0; k < 3; k++) mesh(G.sph, mat([0xff5252, 0xffeb3b, 0x8bc34a][k], z), -0.8 + k * 0.45, 0.2, 7.7, 0.18, 0.18, 0.18, blanket);
    S.solve = () => { blanket.visible = true; };
    S.update = (dt, t, solved) => {
      cups.rotation.y += dt * (solved ? 3 : 6); vane.rotation.y = Math.sin(t * 0.4) * 0.8;
      cloud.visible = !solved; drops.forEach((d, k) => { d.visible = !solved; const p = (t * 1.2 + k / 14) % 1; d.position.set(-2.5 + (k % 7) * 0.8, 9.5 - p * 9, 2 + Math.floor(k / 7) * 0.8); });
    };
  },
  // 19 chantier du pont : grue + pont en treillis + camion
  (S, g, scene, W) => {
    const z = 'bridge2';
    const steel = mat(0xff8f00, z, { metal: 0.5, rough: 0.4 }), dark = mat(0x455a64, z, { metal: 0.4 });
    // fossé
    mesh(G.box, mat(0x8d6e63, z), 0, 0.02, 0, 3.6, 0.04, 16, g);
    // pont en treillis
    void dark; void steel; K(g, 'pontfer', 0, 0, 0); K(g, 'grue', -8, 0, -7); const jib = K(g, 'fleche', -8, 11.3, -7);
    mesh(G.cyl, mat(0x333333), 7, -3, 0, 0.03, 6, 0.03, jib); mesh(G.box, steel, 7, -6.2, 0, 2.4, 0.3, 0.3, jib);
    for (const [x, zz, r] of [[8, -6, 0.3], [9.4, -5.4, 0.8]]) K(g, 'caisse', x, 0, zz, { ry: r, s: 1.2 });
    addCol(W, S, -8, -7, 1.6);
    // camion (traverse le pont une fois résolu)
    const truck = new THREE.Group(); g.add(truck);
    K(truck, 'camion', 0, -0.35, 0, { s: 0.92, ry: -Math.PI / 2 });
    truck.position.set(10, 0.4, 0);
    S.update = (dt, t, solved) => {
      jib.rotation.y = Math.sin(t * 0.25) * 0.9;
      if (solved) { const p = (t * 0.12) % 1, x = 13 - p * 26; truck.position.set(x, Math.abs(x) < 5 ? 1.25 : 0.4, 0); truck.visible = true; } else truck.visible = false;
    };
    addCol(W, S, 4.2, 0, 1.5); addCol(W, S, -4.2, 0, 1.5);
  },
  // 15 未来广场
  (S, g, scene, W) => {
    const z = 'plaza';
    { const pm = mat(0xf0e2c8, z); Object.assign(pm, matTex('dalle', 6)); mesh(G.cyl, pm, 0, 0.15, 0, 14, 0.3, 14, g).receiveShadow = true; mesh(G.tor, mat(0xd8c7a6, z), 0, 0.3, 0, 14, 14, 1.2, g).rotation.x = Math.PI / 2; }
    K(g, 'fontaine', 0, 0.2, 0); K(g, 'mairie', -20.6, 0, -4.7, { ry: 1.346 }); for (const k of [-7, 0, 7]) addCol(W, S, -20.6 + k * 0.223, -4.7 - k * 0.975, 5.6);
    const water = []; for (let k = 0; k < 8; k++) { const w = mesh(G.sph, mat(0x7fd3ff, z, { emissive: 0x2a8ad0, ei: 0.4 }), 0, 3, 0, 0.25, 0.25, 0.25, g); w.castShadow = false; water.push(w); }
    addCol(W, S, 0, 0, 4.5);
    // 两只鸭子雕像（金色）
    const gold = new THREE.MeshStandardMaterial({ color: 0xf2b430, metalness: 0.9, roughness: 0.28 });
    for (const s of [-1, 1]) { K(g, 'socle', s * 9, 0.2, -6); const d = new Duck({ shell: 0xffc107, beak: 0xffc107, eye: 0xffc107, feet: 0xffc107, sole: 0xffc107, name: '' }).root; d.traverse((o) => { if (o.isMesh) o.material = gold; }); d.position.set(s * 9, 2.4, -6); d.rotation.y = -s * 0.4; g.add(d); addCol(W, S, s * 9, -6, 2.2); }
    const flags = []; for (let k = 0; k < 8; k++) { const an = k / 8 * Math.PI * 2; mesh(G.cyl, mat(0xffffff, z), Math.cos(an) * 12, 3, Math.sin(an) * 12, 0.1, 6, 0.1, g); const f = mesh(G.box, mat([0xff6b6b, 0xffd23f, 0x4d96ff, 0x5cc96b][k % 4], z), Math.cos(an) * 12 + 0.8, 5.3, Math.sin(an) * 12, 1.6, 1, 0.05, g); flags.push(f); }
    S.update = (dt, t, solved) => {
      water.forEach((w, k) => { const p = (t * 0.8 + k / 8) % 1; const an = k / 8 * Math.PI * 2; w.position.set(Math.cos(an) * p * 3, 3 + Math.sin(p * Math.PI) * 2.5, Math.sin(an) * p * 3); });
      flags.forEach((f, k) => f.rotation.y = Math.sin(t * 3 + k) * 0.3);
    };
  },
];
const BUILD = [...CITY_BUILD.slice(0, -1), ...FOREST_BUILD, ...forestBuild2(FOREST2), ...OCEAN_BUILD, ...oceanBuild2(OCEAN2), CITY_BUILD[CITY_BUILD.length - 1]];
