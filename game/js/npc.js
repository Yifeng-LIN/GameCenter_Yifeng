// 城市居民：圆润、毛绒质感的动物角色（高细分曲面 + 物理材质 + 衣服配饰 + 待机动画）
import * as THREE from '../lib/three.module.js';

const SPH = new THREE.SphereGeometry(1, 40, 28);
const CAP = new THREE.CapsuleGeometry(1, 1, 10, 24);
const CONE = new THREE.ConeGeometry(1, 1, 32, 1);
const TOR = new THREE.TorusGeometry(1, 0.28, 16, 48);
const CYL = new THREE.CylinderGeometry(1, 1, 1, 40);
// 梨形身体（车床旋转曲线）
const [BODY, COAT] = (() => {
  const pts = [];
  for (let i = 0; i <= 24; i++) {
    const t = i / 24, y = t * 2.1;
    const r = 0.02 + Math.sin(Math.PI * Math.pow(t, 0.85)) * (0.92 - t * 0.28);
    pts.push(new THREE.Vector2(Math.max(0.02, r), y));
  }
  return [new THREE.LatheGeometry(pts, 48), new THREE.LatheGeometry(pts, 40, 0.55, Math.PI * 2 - 1.1)];
})();

const cache = new Map();
function fur(color, sheen = 0xffffff) {
  const k = 'f' + color;
  if (!cache.has(k)) cache.set(k, new THREE.MeshPhysicalMaterial({ color: new THREE.Color(color).multiplyScalar(0.92), roughness: 0.85, sheen: 0.35, sheenRoughness: 0.6, sheenColor: new THREE.Color(color).lerp(new THREE.Color(sheen), 0.25) }));
  return cache.get(k);
}
function cloth(color) {
  const k = 'c' + color;
  if (!cache.has(k)) cache.set(k, new THREE.MeshPhysicalMaterial({ color, roughness: 0.85, sheen: 0.25, sheenRoughness: 0.8, sheenColor: new THREE.Color(color).lerp(new THREE.Color(0xffffff), 0.3) }));
  return cache.get(k);
}
function glossy(color) {
  const k = 'g' + color;
  if (!cache.has(k)) cache.set(k, new THREE.MeshPhysicalMaterial({ color, roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.1 }));
  return cache.get(k);
}
const EYEW = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.2, clearcoat: 1 });
const IRIS = new THREE.MeshPhysicalMaterial({ color: 0x2a1c14, roughness: 0.1, clearcoat: 1, clearcoatRoughness: 0.05 });
const GLINT = new THREE.MeshBasicMaterial({ color: 0xffffff });
const BLUSH = new THREE.MeshStandardMaterial({ color: 0xff8f9c, roughness: 0.9, transparent: true, opacity: 0.55, depthWrite: false });

function m(geo, mat, parent, x, y, z, sx, sy, sz, rx = 0, ry = 0, rz = 0) {
  const o = new THREE.Mesh(geo, mat);
  o.position.set(x, y, z); o.scale.set(sx, sy ?? sx, sz ?? sx); o.rotation.set(rx, ry, rz);
  o.castShadow = true; o.receiveShadow = true;
  parent.add(o); return o;
}

// 每种动物的样子：毛色、肚皮/口鼻颜色、衣服、配饰
const LOOK = {
  cow: { fur: 0xfbf7f0, muzzle: 0xf6b8b0, spots: 0x3a3330, cloth: 0x4f8fd6, hat: 'straw', ears: 'side', horns: 0xf1e2c4 },
  rabbit: { fur: 0xf3ecf6, muzzle: 0xffffff, cloth: 0xe58fb7, ears: 'long', hat: 'scarf', glasses: true },
  cat: { fur: 0xf5b26b, muzzle: 0xfff1df, cloth: 0xff6f91, ears: 'tri', tail: 'long', hat: 'bow' },
  bear: { fur: 0x9a6b4c, muzzle: 0xe4c3a2, cloth: 0x3f9c6b, ears: 'round', hat: 'cap', capColor: 0xffb02e },
  goose: { fur: 0xffffff, muzzle: 0xff9a3d, cloth: 0x7a5cff, ears: 'none', beak: true, hat: 'scarf' },
  fox: { fur: 0xf07a33, muzzle: 0xfff3e6, cloth: 0x2f6fb5, ears: 'tri', tail: 'bushy' },
  goat: { fur: 0xf3efe6, muzzle: 0xe9ddd0, cloth: 0x7cb342, ears: 'side', horns: 0xb8a58c, hat: 'straw', beard: true },
  squirrel: { fur: 0xc8763f, muzzle: 0xf7dcc0, cloth: 0x2e7d32, ears: 'tuft', tail: 'curl', hat: 'cap', capColor: 0x2e7d32 },
  raccoon: { fur: 0x8e949c, muzzle: 0xf2f2f2, mask: 0x30343b, cloth: 0xff8f00, ears: 'round', tail: 'ring', hat: 'cap', capColor: 0x1e88e5 },
  seal: { fur: 0x9fb3c6, muzzle: 0xe9f0f6, cloth: 0x1f3a68, ears: 'none', hat: 'captain', whiskers: true },
  giraffe: { fur: 0xf4c56a, muzzle: 0xf9e2b3, spots: 0xb76a2c, cloth: 0xffffff, ears: 'side', ossicones: true, neck: 0.9, coat: true },
  owl: { fur: 0xb08968, muzzle: 0xf2e3cf, cloth: 0xffffff, ears: 'tuft', beak: true, bigEyes: true, coat: true, glasses: true },
  panda: { fur: 0xffffff, muzzle: 0xffffff, patches: 0x23252b, cloth: 0xffffff, ears: 'round', earColor: 0x23252b, coat: true },
  deer: { fur: 0xc58b56, muzzle: 0xf4e2cc, cloth: 0xd84343, ears: 'side', antlers: 0x8a6440, hat: 'scarf' },
  elephant: { fur: 0xa6b0bf, muzzle: 0xa6b0bf, cloth: 0x8e24aa, ears: 'elephant', trunk: true, hat: 'top' },
};

export function makeNPC(kind) {
  const L = LOOK[kind] || LOOK.bear;
  const g = new THREE.Group();
  const F = fur(L.fur), M = fur(L.muzzle), C = cloth(L.cloth), dark = fur(0x2b2522);
  const root = new THREE.Group(); g.add(root);

  // 腿和脚
  for (const s of [-1, 1]) {
    m(CAP, kind === 'panda' ? fur(L.patches) : F, root, s * 0.38, 0.42, 0, 0.26, 0.26, 0.26);
    m(SPH, kind === 'panda' ? fur(L.patches) : F, root, s * 0.4, 0.12, 0.14, 0.3, 0.16, 0.38);
  }
  // 身体 + 衣服
  const body = m(BODY, F, root, 0, 0.35, 0, 1, 1, 0.9);
  m(SPH, M, root, 0, 1.15, 0.42, 0.62, 0.72, 0.5); // 肚皮
  if (L.coat) { // 白大褂
    const cm = cloth(L.cloth).clone(); cm.side = THREE.DoubleSide;
    m(COAT, cm, root, 0, 0.3, 0, 1.08, 0.95, 1.0);
    m(TOR, cm, root, 0, 1.95, 0, 0.5, 0.5, 0.6, Math.PI / 2); // 领子
    m(SPH, glossy(0xe53935), root, 0.42, 1.55, 0.62, 0.1, 0.1, 0.04); // 口袋上的红十字徽章
  } else { // 背心
    const vest = m(CYL, C, root, 0, 1.25, 0, 0.86, 0.7, 0.78);
    vest.material = cloth(L.cloth);
    m(TOR, cloth(L.cloth), root, 0, 1.6, 0, 0.62, 0.62, 0.62, Math.PI / 2);
  }
  // 手臂（会挥手）
  const arms = [];
  for (const s of [-1, 1]) {
    const sh = new THREE.Group(); sh.position.set(s * 0.72, 1.62, 0.05); root.add(sh);
    m(CAP, L.coat ? cloth(L.cloth) : F, sh, 0, -0.38, 0, 0.17, 0.3, 0.17);
    m(SPH, kind === 'panda' ? fur(L.patches) : F, sh, 0, -0.82, 0.02, 0.2, 0.2, 0.2);
    sh.rotation.z = s * 0.35; arms.push(sh);
  }
  // 脖子
  let headY = 2.55;
  if (L.neck) { m(CAP, F, root, 0, 2.3, 0, 0.26, L.neck, 0.26); headY += L.neck * 1.2; }
  const head = new THREE.Group(); head.position.set(0, headY, 0.05); root.add(head);
  m(SPH, F, head, 0, 0, 0, 0.82, 0.76, 0.76);
  // 脸
  if (L.mask) m(SPH, fur(L.mask), head, 0, 0.12, 0.42, 0.7, 0.26, 0.38);
  if (L.patches) for (const s of [-1, 1]) m(SPH, fur(L.patches), head, s * 0.28, 0.1, 0.55, 0.2, 0.25, 0.15, 0, 0, s * -0.5);
  if (L.spots) for (let i = 0; i < 6; i++) { const a = i * 1.7; m(SPH, fur(L.spots), head, Math.sin(a) * 0.7, Math.cos(a * 1.3) * 0.4 + 0.15, Math.cos(a) * 0.45 - 0.2, 0.16, 0.12, 0.08); }
  if (L.beak) {
    m(SPH, glossy(L.muzzle === 0xffffff ? 0xff9a3d : 0xe0a030), head, 0, -0.12, 0.72, 0.22, 0.13, 0.34);
  } else if (L.trunk) {
    const tr = new THREE.Group(); tr.position.set(0, -0.15, 0.62); head.add(tr);
    for (let i = 0; i < 6; i++) m(SPH, F, tr, 0, -i * 0.17, Math.sin(i * 0.4) * 0.25 + i * 0.05, 0.2 - i * 0.017, 0.2, 0.2 - i * 0.017);
  } else {
    m(SPH, M, head, 0, -0.2, 0.55, 0.42, 0.3, 0.3); // 口鼻
    m(SPH, glossy(0x2a1f1d), head, 0, -0.08, 0.84, 0.11, 0.08, 0.07); // 鼻子
    m(TOR, dark, head, 0, -0.32, 0.78, 0.08, 0.05, 0.05, 0, 0, Math.PI); // 微笑
  }
  // 眼睛（白 + 瞳孔 + 高光）
  const er = L.bigEyes ? 0.2 : 0.14;
  const eyes = [];
  for (const s of [-1, 1]) {
    const e = new THREE.Group(); e.position.set(s * 0.3, 0.14, 0.6); e.rotation.y = s * 0.28; head.add(e);
    if (L.bigEyes) m(SPH, fur(0xf6ead6), e, 0, 0, -0.02, er * 1.5, er * 1.5, er * 0.5);
    m(SPH, EYEW, e, 0, 0, 0, er, er * 1.1, er * 0.6);
    m(SPH, IRIS, e, 0, -0.01, er * 0.42, er * 0.66, er * 0.76, er * 0.3);
    m(SPH, GLINT, e, er * 0.25, er * 0.32, er * 0.62, er * 0.2, er * 0.2, er * 0.1);
    eyes.push(e);
  }
  if (!L.beak) for (const s of [-1, 1]) m(SPH, BLUSH, head, s * 0.5, -0.18, 0.52, 0.14, 0.08, 0.05, 0, s * 0.5);
  if (L.glasses) for (const s of [-1, 1]) m(TOR, glossy(0x333333), head, s * 0.3, 0.14, 0.74, 0.19, 0.19, 0.19);
  if (L.whiskers) for (const s of [-1, 1]) for (let i = 0; i < 3; i++) m(CYL, dark, head, s * 0.5, -0.16 + i * 0.06, 0.7, 0.008, 0.38, 0.008, 0, 0, Math.PI / 2 + (i - 1) * 0.15 * s);
  if (L.beard) m(CONE, M, head, 0, -0.62, 0.48, 0.12, 0.3, 0.12, Math.PI);
  // 耳朵
  const earM = L.earColor ? fur(L.earColor) : F, inner = fur(0xffb3c0);
  for (const s of [-1, 1]) {
    if (L.ears === 'long') { const e = m(CAP, earM, head, s * 0.26, 0.95, -0.05, 0.13, 0.42, 0.07, 0, 0, -s * 0.12); m(CAP, inner, e, 0, 0, 0.6, 0.6, 0.8, 0.4); }
    else if (L.ears === 'tri' || L.ears === 'tuft') { const e = m(CONE, earM, head, s * 0.45, 0.68, 0, 0.23, L.ears === 'tuft' ? 0.5 : 0.42, 0.12, 0, 0, -s * 0.35); m(CONE, inner, e, 0, -0.05, 0.45, 0.6, 0.7, 0.4); }
    else if (L.ears === 'round') m(SPH, earM, head, s * 0.55, 0.6, -0.05, 0.24, 0.24, 0.13);
    else if (L.ears === 'side') { const e = m(SPH, earM, head, s * 0.85, 0.25, -0.05, 0.3, 0.12, 0.16, 0, 0, s * -0.4); m(SPH, inner, e, 0, -0.2, 0.4, 0.7, 0.5, 0.4); }
    else if (L.ears === 'elephant') m(SPH, F, head, s * 0.82, 0.05, -0.15, 0.12, 0.6, 0.55, 0, s * 0.3, 0);
    if (L.horns) m(CONE, glossy(L.horns), head, s * 0.38, 0.78, -0.05, 0.1, 0.38, 0.1, 0, 0, -s * 0.45);
    if (L.ossicones) { m(CYL, F, head, s * 0.22, 0.85, -0.1, 0.06, 0.4, 0.06); m(SPH, fur(L.spots), head, s * 0.22, 1.07, -0.1, 0.1); }
    if (L.antlers) {
      const a = new THREE.Group(); a.position.set(s * 0.3, 0.72, -0.1); a.rotation.z = -s * 0.4; head.add(a);
      m(CYL, glossy(L.antlers), a, 0, 0.3, 0, 0.05, 0.6, 0.05);
      m(CYL, glossy(L.antlers), a, s * 0.1, 0.38, 0, 0.04, 0.3, 0.04, 0, 0, -s * 0.9);
      m(CYL, glossy(L.antlers), a, -s * 0.05, 0.55, 0, 0.04, 0.25, 0.04, 0, 0, s * 0.7);
    }
  }
  // 帽子 / 配饰
  if (L.hat === 'straw') { const st = cloth(0xe9c46a); m(CYL, st, head, 0, 0.62, 0, 0.95, 0.05, 0.95); m(SPH, st, head, 0, 0.66, 0, 0.5, 0.32, 0.5); m(CYL, cloth(0xd84343), head, 0, 0.7, 0, 0.51, 0.08, 0.51); }
  else if (L.hat === 'cap') { const cc = cloth(L.capColor); m(SPH, cc, head, 0, 0.42, -0.02, 0.78, 0.48, 0.76); m(CYL, cc, head, 0, 0.5, 0.62, 0.4, 0.04, 0.3); }
  else if (L.hat === 'captain') { m(CYL, cloth(0xffffff), head, 0, 0.75, 0, 0.62, 0.3, 0.62); m(CYL, cloth(0x1f3a68), head, 0, 0.6, 0, 0.64, 0.1, 0.64); m(CYL, glossy(0x111111), head, 0, 0.58, 0.5, 0.36, 0.04, 0.24); m(SPH, glossy(0xffcc33), head, 0, 0.7, 0.6, 0.08, 0.08, 0.03); }
  else if (L.hat === 'top') { m(CYL, glossy(0x222222), head, 0, 0.62, 0, 0.8, 0.05, 0.8); m(CYL, glossy(0x222222), head, 0, 1.0, 0, 0.48, 0.75, 0.48); m(CYL, cloth(0xd84343), head, 0, 0.72, 0, 0.49, 0.12, 0.49); }
  else if (L.hat === 'bow') for (const s of [-1, 1]) m(SPH, glossy(0xff4f7b), head, s * 0.16 + 0.35, 0.62, 0.1, 0.16, 0.11, 0.06, 0, 0, s * 0.4);
  else if (L.hat === 'scarf') m(TOR, cloth(0xe53935), root, 0, 2.1, 0, 0.55, 0.55, 0.7, Math.PI / 2);
  // 尾巴
  if (L.tail) {
    const tl = new THREE.Group(); tl.position.set(0, 0.7, -0.75); root.add(tl);
    const n = L.tail === 'long' ? 6 : 5;
    for (let i = 0; i < n; i++) {
      const sz = L.tail === 'bushy' || L.tail === 'curl' ? 0.24 + Math.sin(i / n * Math.PI) * 0.2 : 0.11;
      const col = L.tail === 'ring' ? (i % 2 ? fur(L.mask) : F) : (L.tail === 'bushy' && i === n - 1 ? M : F);
      const a = i / n * (L.tail === 'curl' ? 3.6 : 1.6);
      m(SPH, col, tl, 0, Math.sin(a) * 0.7, -Math.cos(a) * 0.5 - i * 0.04, sz);
    }
    g.userData.tail = tl;
  }

  g.userData.head = head;
  g.userData.tick = (dt, t, isNext) => {
    root.scale.y = 1 + Math.sin(t * 2.2) * 0.015;
    head.rotation.z = Math.sin(t * 1.3) * 0.06;
    head.rotation.y = Math.sin(t * 0.7) * 0.2;
    arms[1].rotation.z = isNext ? -2.4 + Math.sin(t * 9) * 0.35 : -0.35 + Math.sin(t * 2) * 0.05;
    arms[0].rotation.z = 0.35 + Math.sin(t * 2 + 1) * 0.05;
    if (g.userData.tail) g.userData.tail.rotation.y = Math.sin(t * 3) * 0.3;
    // 眨眼
    const blink = (t % 4.2) < 0.12 ? 0.1 : 1;
    eyes.forEach((e) => (e.scale.y = blink));
    root.position.y = isNext ? Math.abs(Math.sin(t * 4)) * 0.18 : 0;
  };
  g.scale.setScalar(1.18);
  return g;
}
