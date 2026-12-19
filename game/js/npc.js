// 城市居民：圆润、毛绒质感的动物角色（高细分曲面 + 物理材质 + 衣服配饰 + 待机动画）
import * as THREE from '../lib/three.module.js';

const SPH = new THREE.SphereGeometry(1, 40, 28);
const BOX = new THREE.BoxGeometry(1, 1, 1);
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
  pig: { fur: 0xffb6c1, muzzle: 0xff8fa3, cloth: 0xd32f2f, ears: 'tri', hat: 'top', snout: true, tail: 'curl' },
  koala: { fur: 0x9ea7ad, muzzle: 0xdfe4e8, cloth: 0x6a1b9a, ears: 'koala', hat: 'wizard', nose: 0x30343b },
  beaver: { fur: 0x8d5b3a, muzzle: 0xd7b899, cloth: 0xff8f00, ears: 'round', hat: 'hard', teeth: true, tail: 'flat' },
  penguin: { fur: 0x263238, muzzle: 0xffffff, cloth: 0x29b6f6, ears: 'none', beak: true, hat: 'scarf', belly: 0xffffff },
  lion: { fur: 0xf0b34a, muzzle: 0xffe7b8, cloth: 0x1565c0, ears: 'round', mane: 0xb5651d, hat: 'hard', tail: 'long' },
  hedgehog: { fur: 0xa1887f, muzzle: 0xf3e5d8, cloth: 0x558b2f, ears: 'round', hat: 'cap', capColor: 0x33691e, spikes: 0x5d4037 },
  wolf: { fur: 0x90a4ae, muzzle: 0xeceff1, cloth: 0x6d4c41, ears: 'tri', tail: 'bushy', hat: 'scarf' },
  bear2: { fur: 0x7b5a44, muzzle: 0xe4c3a2, cloth: 0xd32f2f, ears: 'round', hat: 'hard' },
  owl2: { fur: 0x8d6e63, muzzle: 0xf2e3cf, cloth: 0x00897b, ears: 'tuft', beak: true, bigEyes: true },
  deer2: { fur: 0xb08050, muzzle: 0xf4e2cc, cloth: 0x2e7d32, ears: 'side', antlers: 0x8a6440, hat: 'straw', beard: true, glasses: true },
  turtle: { fur: 0x9ccc65, muzzle: 0xdcedc8, cloth: 0xffffff, ears: 'none', coat: true, glasses: true, shell: 0x5d7a2e },
  octopus: { fur: 0xba68c8, muzzle: 0xe1bee7, cloth: 0xffb300, ears: 'none', tentacles: true, hat: 'hard' },
  dolphin: { fur: 0x78a9cf, muzzle: 0xe3f2fd, cloth: 0xff7043, ears: 'none', beak: true, fin: true, hat: 'cap', capColor: 0x0277bd },
  crab: { fur: 0xef5350, muzzle: 0xffcdd2, cloth: 0xffffff, ears: 'none', coat: true, claws: true, stalks: true },
  seal2: { fur: 0x8fa7bd, muzzle: 0xe9f0f6, cloth: 0xffca28, ears: 'none', hat: 'captain', whiskers: true },
  // forêt et mer : 30 nouveaux habitants
  squirrel2: { fur: 0xb5652e, muzzle: 0xf7dcc0, cloth: 0x8e24aa, ears: 'tuft', tail: 'curl', glasses: true, coat: true },
  rabbit2: { fur: 0xd7c4b0, muzzle: 0xffffff, cloth: 0x7cb342, ears: 'long', hat: 'straw' },
  bear3: { fur: 0x8a5f3f, muzzle: 0xe4c3a2, cloth: 0xffffff, ears: 'round', hat: 'straw', coat: true },
  doe: { fur: 0xc9925e, muzzle: 0xf4e2cc, cloth: 0x00897b, ears: 'side', hat: 'scarf', glasses: true },
  mole: { fur: 0x4e4a52, muzzle: 0xf4b6c2, cloth: 0xffffff, ears: 'none', snout: true, coat: true, glasses: true },
  fox2: { fur: 0xe8692a, muzzle: 0xfff3e6, cloth: 0xc62828, ears: 'tri', tail: 'bushy', hat: 'hard' },
  owl3: { fur: 0xa1887f, muzzle: 0xf2e3cf, cloth: 0x5d4037, ears: 'tuft', beak: true, bigEyes: true, glasses: true },
  badger: { fur: 0x9e9e9e, muzzle: 0xffffff, mask: 0x263238, cloth: 0x1565c0, ears: 'round', hat: 'top' },
  bee: { fur: 0xffc107, muzzle: 0xfff3c4, cloth: 0x37474f, ears: 'none', stalks: true, glasses: true },
  boar: { fur: 0x6d4c41, muzzle: 0xa1887f, cloth: 0x2e7d32, ears: 'tri', snout: true, teeth: true, hat: 'cap', capColor: 0x6d4c41 },
  marmot: { fur: 0xb08a5a, muzzle: 0xead7bd, cloth: 0xef6c00, ears: 'round', teeth: true, hat: 'cap', capColor: 0xd32f2f },
  beaver2: { fur: 0x7a4e30, muzzle: 0xd7b899, cloth: 0x1e88e5, ears: 'round', hat: 'hard', teeth: true, tail: 'flat' },
  lynx: { fur: 0xd8a86a, muzzle: 0xfff1df, spots: 0x6d4c41, cloth: 0x43a047, ears: 'tuft', tail: 'long' },
  bear4: { fur: 0x5d4037, muzzle: 0xd7b899, cloth: 0xffa000, ears: 'round', hat: 'hard', beard: true },
  deer3: { fur: 0xa57444, muzzle: 0xf4e2cc, cloth: 0x6a1b9a, ears: 'side', antlers: 0x8a6440, hat: 'straw', beard: true },
  gull: { fur: 0xffffff, muzzle: 0xffb300, cloth: 0x90a4ae, ears: 'none', beak: true, hat: 'cap', capColor: 0x1e88e5 },
  pelican: { fur: 0xf5f5f5, muzzle: 0xff9800, cloth: 0x1f3a68, ears: 'none', beak: true, hat: 'captain' },
  otter: { fur: 0x795548, muzzle: 0xd7ccc8, cloth: 0x00acc1, ears: 'round', whiskers: true, tail: 'long', hat: 'scarf' },
  walrus: { fur: 0xa1887f, muzzle: 0xd7ccc8, cloth: 0xe53935, ears: 'none', whiskers: true, teeth: true, hat: 'cap', capColor: 0xffeb3b },
  starfish: { fur: 0xff8a65, muzzle: 0xffccbc, cloth: 0xffffff, ears: 'none', coat: true, glasses: true },
  whale: { fur: 0x37609c, muzzle: 0xe3f2fd, cloth: 0xffca28, ears: 'none', fin: true, hat: 'captain' },
  grouper: { fur: 0x8d6e63, muzzle: 0xd7ccc8, cloth: 0x26a69a, ears: 'none', fin: true, hat: 'straw' },
  shrimp: { fur: 0xff8a80, muzzle: 0xffcdd2, cloth: 0xffeb3b, ears: 'none', stalks: true, hat: 'cap', capColor: 0xff5722 },
  turtle2: { fur: 0x7cb342, muzzle: 0xdcedc8, cloth: 0xffffff, ears: 'none', coat: true, shell: 0x795548 },
  herring: { fur: 0xb0bec5, muzzle: 0xeceff1, cloth: 0x283593, ears: 'none', fin: true, hat: 'top' },
  seal3: { fur: 0x78909c, muzzle: 0xeceff1, cloth: 0xffca28, ears: 'none', hat: 'captain', whiskers: true, beard: true },
  sealion: { fur: 0x8d6e63, muzzle: 0xd7ccc8, cloth: 0x43a047, ears: 'none', whiskers: true, hat: 'straw' },
  dolphin2: { fur: 0x90b4d4, muzzle: 0xe3f2fd, cloth: 0xab47bc, ears: 'none', beak: true, fin: true, hat: 'scarf' },
  crab2: { fur: 0xff7043, muzzle: 0xffccbc, cloth: 0xffffff, ears: 'none', coat: true, claws: true, stalks: true, glasses: true },
  octopus2: { fur: 0xef6c8a, muzzle: 0xf8bbd0, cloth: 0x0288d1, ears: 'none', tentacles: true, glasses: true },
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
  if (L.snout) { m(CYL, fur(L.muzzle), head, 0, -0.12, 0.78, 0.24, 0.16, 0.2, Math.PI / 2); for (const s of [-1, 1]) m(SPH, fur(0x8a3b4a), head, s * 0.08, -0.12, 0.87, 0.05, 0.06, 0.03); }
  if (L.nose) m(SPH, glossy(L.nose), head, 0, -0.05, 0.8, 0.2, 0.26, 0.14);
  if (L.teeth) m(BOX, fur(0xffffff), head, 0, -0.42, 0.74, 0.16, 0.14, 0.04);
  if (L.mane) for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2; m(SPH, fur(L.mane), head, Math.cos(a) * 0.82, Math.sin(a) * 0.78, -0.15, 0.32, 0.32, 0.26); }
  // 耳朵
  const earM = L.earColor ? fur(L.earColor) : F, inner = fur(0xffb3c0);
  for (const s of [-1, 1]) {
    if (L.ears === 'long') { const e = m(CAP, earM, head, s * 0.26, 0.95, -0.05, 0.13, 0.42, 0.07, 0, 0, -s * 0.12); m(CAP, inner, e, 0, 0, 0.6, 0.6, 0.8, 0.4); }
    else if (L.ears === 'tri' || L.ears === 'tuft') { const e = m(CONE, earM, head, s * 0.45, 0.68, 0, 0.23, L.ears === 'tuft' ? 0.5 : 0.42, 0.12, 0, 0, -s * 0.35); m(CONE, inner, e, 0, -0.05, 0.45, 0.6, 0.7, 0.4); }
    else if (L.ears === 'round') m(SPH, earM, head, s * 0.55, 0.6, -0.05, 0.24, 0.24, 0.13);
    else if (L.ears === 'side') { const e = m(SPH, earM, head, s * 0.85, 0.25, -0.05, 0.3, 0.12, 0.16, 0, 0, s * -0.4); m(SPH, inner, e, 0, -0.2, 0.4, 0.7, 0.5, 0.4); }
    else if (L.ears === 'koala') { m(SPH, earM, head, s * 0.78, 0.5, -0.05, 0.42, 0.4, 0.14); m(SPH, fur(0xffffff), head, s * 0.8, 0.48, 0.03, 0.28, 0.26, 0.08); }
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
  else if (L.hat === 'wizard') { const wm = cloth(0x4a148c); m(CYL, wm, head, 0, 0.62, 0, 0.85, 0.05, 0.85); m(CONE, wm, head, 0, 1.25, -0.05, 0.55, 1.3, 0.55, -0.15); for (let i = 0; i < 4; i++) m(SPH, glossy(0xffd54f), head, Math.sin(i * 1.7) * 0.32, 0.9 + i * 0.22, 0.3 - i * 0.07, 0.06); }
  else if (L.hat === 'hard') { const hm = glossy(0xffc107); m(SPH, hm, head, 0, 0.45, 0, 0.8, 0.5, 0.8); m(CYL, hm, head, 0, 0.47, 0.1, 0.95, 0.05, 0.95); }
  else if (L.hat === 'bow') for (const s of [-1, 1]) m(SPH, glossy(0xff4f7b), head, s * 0.16 + 0.35, 0.62, 0.1, 0.16, 0.11, 0.06, 0, 0, s * 0.4);
  else if (L.hat === 'scarf') m(TOR, cloth(0xe53935), root, 0, 2.1, 0, 0.55, 0.55, 0.7, Math.PI / 2);
  // nouveaux détails : piquants, carapace, tentacules, aileron, pinces, yeux sur tiges
  if (L.spikes) { const sm = fur(L.spikes); for (let i = 0; i < 26; i++) { const a = (i % 13) / 13 * Math.PI * 1.6 - Math.PI * 0.8, row = Math.floor(i / 13); m(CONE, sm, root, Math.sin(a) * 0.85, 1.2 + row * 0.7 + Math.cos(a * 2) * 0.1, -0.35 - Math.cos(a) * 0.45, 0.13, 0.5, 0.13, -1.1 - row * 0.3, 0, -Math.sin(a) * 0.8); } for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 1.4 - Math.PI * 0.7; m(CONE, sm, head, Math.sin(a) * 0.6, 0.45 + Math.cos(a) * 0.2, -0.4, 0.1, 0.4, 0.1, -1.2, 0, -Math.sin(a) * 0.9); } }
  if (L.shell) { const sh = fur(L.shell); m(SPH, sh, root, 0, 1.25, -0.55, 0.95, 1.0, 0.6); for (let i = 0; i < 5; i++) m(SPH, fur(0x7c9a3e), root, Math.sin(i * 1.3) * 0.45, 0.9 + (i % 3) * 0.35, -1.05, 0.22, 0.22, 0.12); }
  if (L.tentacles) for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; const tg = new THREE.Group(); tg.position.set(Math.cos(a) * 0.55, 0.2, Math.sin(a) * 0.55); tg.rotation.y = -a; root.add(tg); for (let k = 0; k < 4; k++) m(SPH, F, tg, 0.18 + k * 0.22, 0.05 + Math.sin(k) * 0.06, 0, 0.17 - k * 0.03); }
  if (L.fin) m(CONE, F, root, 0, 2.2, -0.7, 0.18, 0.9, 0.45, -0.6);
  if (L.claws) for (const s of [-1, 1]) { const arm = arms[s < 0 ? 0 : 1]; m(SPH, F, arm, 0, -1.05, 0.1, 0.32, 0.38, 0.22); m(CONE, F, arm, s * 0.12, -1.35, 0.15, 0.1, 0.35, 0.1, 0, 0, s * 0.4); }
  if (L.stalks) for (const s of [-1, 1]) { m(CYL, F, head, s * 0.3, 0.7, 0.3, 0.06, 0.5, 0.06); m(SPH, EYEW, head, s * 0.3, 1.0, 0.3, 0.16); m(SPH, IRIS, head, s * 0.3, 1.0, 0.44, 0.09); }
  // 尾巴
  if (L.tail) {
    const tl = new THREE.Group(); tl.position.set(0, 0.7, -0.75); root.add(tl);
    const n = L.tail === 'long' ? 6 : 5;
    for (let i = 0; i < n; i++) {
      if (L.tail === 'flat') { m(SPH, fur(0x5d3a22), tl, 0, -0.4, -0.5, 0.45, 0.12, 0.8); break; }
      const sz = L.tail === 'bushy' || L.tail === 'curl' ? 0.24 + Math.sin(i / n * Math.PI) * 0.2 : 0.11;
      const col = L.tail === 'ring' ? (i % 2 ? fur(L.mask) : F) : (L.tail === 'bushy' && i === n - 1 ? M : F);
      const a = i / n * (L.tail === 'curl' ? 3.6 : 1.6);
      m(SPH, col, tl, 0, Math.sin(a) * 0.7, -Math.cos(a) * 0.5 - i * 0.04, sz);
    }
    g.userData.tail = tl;
  }

  g.userData.head = head;
  // 居民动画：呼吸、看向小鸭、轮流做小动作（挥手、挠头、伸懒腰、跳一跳），解决后欢呼
  let lookY = 0, act = 0, actT = 3 + Math.random() * 4, actKind = 0;
  const wp = new THREE.Vector3();
  g.userData.tick = (dt, t, isNext, ctx = {}) => {
    const breathe = Math.sin(t * 2.2);
    root.scale.set(1 + breathe * 0.008, 1 + breathe * 0.018, 1 + breathe * 0.008);
    // 看向最近的小鸭
    let want = Math.sin(t * 0.5) * 0.35;
    if (ctx.duck) {
      g.getWorldPosition(wp);
      const dx = ctx.duck.x - wp.x, dz = ctx.duck.z - wp.z;
      if (dx * dx + dz * dz < 144) {
        let d = Math.atan2(dx, dz) - g.rotation.y;
        while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2;
        want = Math.max(-1.1, Math.min(1.1, d));
      }
    }
    lookY += (want - lookY) * Math.min(1, dt * 4);
    head.rotation.y = lookY * 0.75; root.rotation.y = lookY * 0.2;
    head.rotation.z = Math.sin(t * 1.3) * 0.05;
    head.rotation.x = 0;
    // 小动作
    actT -= dt;
    if (actT <= 0) { act = 1.6; actKind = (actKind + 1 + Math.floor(Math.random() * 3)) % 4; actT = 5 + Math.random() * 6; }
    act = Math.max(0, act - dt);
    const e = act > 0 ? Math.sin((1.6 - act) / 1.6 * Math.PI) : 0;
    let rA = -0.35 + Math.sin(t * 2) * 0.05, lA = 0.35 + Math.sin(t * 2 + 1) * 0.05, hop = 0;
    if (ctx.solved) {
      // 解决后：双手举高庆祝
      const c = Math.sin(t * 6 + 1);
      rA = -2.5 + c * 0.25; lA = 2.5 - c * 0.25; hop = Math.max(0, Math.sin(t * 6)) * 0.12;
    } else if (isNext) {
      rA = -2.4 + Math.sin(t * 9) * 0.35; hop = Math.abs(Math.sin(t * 4)) * 0.18;
    } else if (actKind === 0) { rA = -0.35 - e * 2.0 + Math.sin(t * 10) * 0.3 * e; }
    else if (actKind === 1) { rA = -0.35 - e * 2.6; head.rotation.z += e * 0.25; }
    else if (actKind === 2) { rA = -0.35 - e * 2.3; lA = 0.35 + e * 2.3; root.scale.y += e * 0.05; head.rotation.x = -e * 0.25; }
    else { hop = e * 0.35; }
    arms[1].rotation.z = rA; arms[0].rotation.z = lA;
    if (g.userData.tail) g.userData.tail.rotation.y = Math.sin(t * (ctx.solved ? 8 : 3)) * 0.3;
    // 眨眼
    const blink = (t % 4.2) < 0.12 ? 0.1 : 1;
    eyes.forEach((ey) => (ey.scale.y = blink));
    root.position.y = hop;
  };
  g.scale.setScalar(1.18);
  return g;
}
