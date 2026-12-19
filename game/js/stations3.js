// Décors des énigmes 6 à 20 de la Forêt et du Monde sous-marin.
// Chaque décor raconte le problème ; il est grisé tant que l’énigme n’est pas résolue
// (matériaux de la « zone »), puis reprend ses couleurs et quelque chose de nouveau apparaît.
import * as THREE from '../lib/three.module.js';
import { mat, mesh, G } from './world.js';

const UP = new THREE.Vector3(0, 1, 0);
function addCol(W, S, lx, lz, r) {
  const v = new THREE.Vector3(lx, 0, lz).applyAxisAngle(UP, S.ang).add(S.propC);
  W.colliders.push({ x: v.x, z: v.z, r });
}
// panneau en bois avec l’icône et le titre de l’énigme
function sign(g, def, x, z, wood, sea) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 256; const k = c.getContext('2d');
  k.fillStyle = sea ? '#e0f7fa' : '#fff8e1'; k.fillRect(0, 0, 512, 256);
  k.strokeStyle = sea ? '#0277bd' : '#6d4c41'; k.lineWidth = 14; k.strokeRect(7, 7, 498, 242);
  k.font = '110px serif'; k.textAlign = 'center'; k.textBaseline = 'middle'; k.fillText(def.icon, 256, 96);
  k.fillStyle = '#263238'; let fs = 40; k.font = `bold ${fs}px sans-serif`;
  while (k.measureText(def.title).width > 470 && fs > 20) { fs -= 2; k.font = `bold ${fs}px sans-serif`; }
  k.fillText(def.title, 256, 200);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Group(); s.position.set(x, 0, z); g.add(s);
  mesh(G.cyl, wood, -1.3, 1.3, 0, 0.12, 2.6, 0.12, s); mesh(G.cyl, wood, 1.3, 1.3, 0, 0.12, 2.6, 0.12, s);
  mesh(G.box, wood, 0, 2.9, -0.04, 3.2, 1.7, 0.12, s);
  const face = new THREE.Mesh(new THREE.PlaneGeometry(3, 1.5), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.8 }));
  face.position.set(0, 2.9, 0.03); s.add(face);
  return s;
}
// apparition en douceur d’un groupe au moment de la réussite
function reveal(S, grp) {
  grp.visible = false; grp.scale.setScalar(0.01); let k = 0;
  const prev = S.update;
  S.solve = () => { grp.visible = true; k = 0.001; };
  S.update = (dt, t, solved) => {
    if (prev) prev(dt, t, solved);
    if (solved && !grp.visible) { grp.visible = true; k = 1; }
    if (k > 0 && k < 1) k = Math.min(1, k + dt * 1.2);
    if (grp.visible) grp.scale.setScalar(Math.max(0.01, k > 0 ? 1 - Math.pow(1 - k, 3) : 1));
  };
}

// ── petits objets de la forêt ──
const F = {
  tree(g, x, z, s, z2, leaf = 0x43a047) { mesh(G.cyl, mat(0x6d4c33, z2), x, 1.6 * s, z, 0.3 * s, 3.2 * s, 0.3 * s, g); return mesh(G.sphLow, mat(leaf, z2, { flat: true }), x, 4 * s, z, 1.9 * s, 2.1 * s, 1.9 * s, g); },
  pine(g, x, z, s, z2) { mesh(G.cyl, mat(0x5d4037, z2), x, 1 * s, z, 0.25 * s, 2 * s, 0.25 * s, g); for (let k = 0; k < 3; k++) mesh(G.cone, mat(0x2e7d32, z2), x, (2.4 + k * 1.3) * s, z, (1.8 - k * 0.45) * s, 2 * s, (1.8 - k * 0.45) * s, g); },
  birch(g, x, z, s, z2) { mesh(G.cyl, mat(0xf5f5f5, z2), x, 2 * s, z, 0.2 * s, 4 * s, 0.2 * s, g); mesh(G.sphLow, mat(0xc0ca33, z2, { flat: true }), x, 4.6 * s, z, 1.3 * s, 1.8 * s, 1.3 * s, g); },
  flower(g, x, z, c, z2) { mesh(G.cyl, mat(0x558b2f, z2), x, 0.3, z, 0.04, 0.6, 0.04, g); mesh(G.sph, mat(c, z2), x, 0.65, z, 0.18, 0.12, 0.18, g); },
  mush(g, x, z, s, z2) { mesh(G.cyl, mat(0xfff8e1, z2), x, 0.3 * s, z, 0.12 * s, 0.6 * s, 0.12 * s, g); mesh(G.sph, mat(0xd84343, z2), x, 0.62 * s, z, 0.4 * s, 0.22 * s, 0.4 * s, g); },
  rock(g, x, z, s, z2) { return mesh(G.sphLow, mat(0x8d8d86, z2, { flat: true }), x, 0.3 * s, z, s, 0.7 * s, s * 0.9, g); },
  log(g, x, z, l, z2, ry = 0) { const o = mesh(G.cyl, mat(0x795548, z2), x, 0.4, z, 0.4, l, 0.4, g); o.rotation.set(0, ry, Math.PI / 2); return o; },
  stump(g, x, z, z2) { mesh(G.cyl, mat(0x8d6e63, z2), x, 0.35, z, 0.55, 0.7, 0.55, g); mesh(G.cyl, mat(0xd7b98e, z2), x, 0.71, z, 0.5, 0.02, 0.5, g); },
  hut(g, x, z, z2, c = 0x8d6e63) { mesh(G.rbox, mat(c, z2), x, 1.4, z, 3.6, 2.8, 3, g); mesh(G.cone4, mat(0x4e342e, z2), x, 3.6, z, 3, 1.6, 2.6, g).rotation.y = Math.PI / 4; mesh(G.box, mat(0x3e2723, z2), x, 0.9, z + 1.51, 0.9, 1.6, 0.05, g); },
  fence(g, x0, z0, x1, z1, z2) { const n = Math.max(2, Math.round(Math.hypot(x1 - x0, z1 - z0) / 1.5)); const wm = mat(0xa1887f, z2); for (let i = 0; i <= n; i++) mesh(G.box, wm, x0 + (x1 - x0) * i / n, 0.6, z0 + (z1 - z0) * i / n, 0.15, 1.2, 0.15, g); const r = mesh(G.box, wm, (x0 + x1) / 2, 0.9, (z0 + z1) / 2, Math.hypot(x1 - x0, z1 - z0), 0.12, 0.08, g); r.rotation.y = -Math.atan2(z1 - z0, x1 - x0); },
  post(g, x, z, z2, h = 3.4) { mesh(G.cyl, mat(0x6d4c41, z2), x, h / 2, z, 0.14, h, 0.14, g); const c = new THREE.Group(); c.position.set(x, h + 0.2, z); g.add(c); mesh(G.rbox, mat(0x33691e, z2), 0, 0, 0, 0.8, 0.6, 0.6, c); mesh(G.cyl, mat(0x212121, z2), 0, 0, 0.38, 0.2, 0.2, 0.2, c).rotation.x = Math.PI / 2; mesh(G.sph, mat(0xff1744, null, { emissive: 0xff1744, ei: 1.4 }), 0.28, 0.2, 0.32, 0.05, 0.05, 0.05, c); return c; },
  table(g, x, z, z2) { mesh(G.box, mat(0xa1887f, z2), x, 1, z, 2.6, 0.15, 1.4, g); for (const a of [-1, 1]) for (const b of [-1, 1]) mesh(G.box, mat(0x6d4c41, z2), x + a * 1.1, 0.5, z + b * 0.5, 0.12, 1, 0.12, g); },
};
// ── petits objets de la mer ──
const O = {
  coral(g, x, z, c, s, z2) { const m = mat(c, z2); for (let k = 0; k < 5; k++) { const a = k * 1.3; const o = mesh(G.cyl, m, x + Math.cos(a) * 0.4 * s, 0.9 * s, z + Math.sin(a) * 0.4 * s, 0.16 * s, (1.2 + (k % 3) * 0.5) * s, 0.16 * s, g); o.rotation.set(Math.sin(a) * 0.4, 0, Math.cos(a) * 0.4); mesh(G.sph, m, o.position.x + Math.cos(a) * 0.25 * s, (1.6 + (k % 3) * 0.4) * s, o.position.z + Math.sin(a) * 0.25 * s, 0.2 * s, 0.2 * s, 0.2 * s, g); } },
  brain(g, x, z, c, s, z2) { mesh(G.sph, mat(c, z2, { rough: 0.95 }), x, 0.4 * s, z, s, 0.7 * s, s, g); },
  kelp(g, x, z, h, z2) { const m = mat(0x558b2f, z2); for (let k = 0; k < 3; k++) mesh(G.box, m, x + k * 0.3, h / 2, z, 0.25, h * (0.7 + k * 0.15), 0.05, g).rotation.y = k; },
  rock(g, x, z, s, z2) { return mesh(G.sphLow, mat(0x6d7b80, z2, { flat: true }), x, 0.3 * s, z, s, 0.75 * s, s * 0.9, g); },
  shell(g, x, z, z2) { mesh(G.sph, mat(0xffe0b2, z2), x, 0.12, z, 0.35, 0.15, 0.3, g); },
  buoy(g, x, z, c, z2) { mesh(G.cyl, mat(0x546e7a, z2), x, 1, z, 0.04, 2, 0.04, g); return mesh(G.sph, mat(c, z2, { rough: 0.4 }), x, 2.3, z, 0.5, 0.5, 0.5, g); },
  crate(g, x, z, s, z2) { mesh(G.rbox, mat(0xa1887f, z2), x, 0.5 * s, z, s, s, s, g); },
  dome(g, x, z, r, z2) { mesh(G.sph, new THREE.MeshPhysicalMaterial({ color: 0xd8f6ff, transmission: 0.6, transparent: true, opacity: 0.33, roughness: 0.05, side: THREE.DoubleSide }), x, 0, z, r, r, r, g).castShadow = false; mesh(G.cyl, mat(0x78909c, z2, { metal: 0.6 }), x, 0.2, z, r + 0.1, 0.4, r + 0.1, g); },
  fish(g, c, n) { const f = []; for (let i = 0; i < n; i++) { const o = mesh(G.sph, mat(c[i % c.length]), 0, 0, 0, 0.18, 0.24, 0.45, g); o.castShadow = false; f.push(o); } return f; },
  boat(g, x, z, z2) { mesh(G.sph, mat(0x8d6e63, z2), x, 1, z, 2, 1.1, 4.4, g); mesh(G.box, mat(0xeceff1, z2), x, 2.1, z - 0.8, 1.6, 1, 1.8, g); },
  table(g, x, z, z2) { mesh(G.box, mat(0xb0bec5, z2, { metal: 0.4 }), x, 1, z, 2.6, 0.15, 1.4, g); mesh(G.cyl, mat(0x78909c, z2, { metal: 0.5 }), x, 0.5, z, 0.2, 1, 0.2, g); },
};
const swim = (fish, cx, cz, r, y, sp = 0.6) => (dt, t) => fish.forEach((f, i) => { const a = t * sp + i * 0.7; const rr = r + (i % 3); f.position.set(cx + Math.cos(a) * rr, y + (i % 4) * 0.5 + Math.sin(t + i) * 0.2, cz + Math.sin(a) * rr); f.rotation.y = -a; });

// Les 15 décors de la forêt (fo6 → fo20), puis les 15 de la mer (oc6 → oc20)
const FOREST = {
  fo6: (S, g, z, W, A) => { // vieux chêne énorme + ruban de mesure + jeunes arbres
    mesh(G.cyl, mat(0x5d4037, z), 0, 3, 0, 1.4, 6, 1.4, g); mesh(G.sphLow, mat(0x2e7d32, z, { flat: true }), 0, 9, 0, 6, 4.5, 6, g); addCol(W, S, 0, 0, 2);
    mesh(G.tor, mat(0xffeb3b, z), 0, 1.4, 0, 1.5, 1.5, 0.4, g).rotation.x = Math.PI / 2;
    for (let i = 0; i < 4; i++) { F.tree(g, -9 + i * 2.2, 6, 0.35 + i * 0.12, z); }
    const plaque = new THREE.Group(); g.add(plaque); mesh(G.box, mat(0xffd54f, null, { emissive: 0xffb300, ei: 0.5 }), 0, 1.6, 1.55, 1.2, 0.7, 0.08, plaque); A(plaque);
  },
  fo7: (S, g, z, W, A) => { // potager de semis : rangées de terre + sachets
    for (let r = 0; r < 4; r++) mesh(G.box, mat(0x5d4037, z), -2 + r * 2.4, 0.15, 0, 1.6, 0.3, 9, g);
    F.table(g, -8, -2, z); for (let i = 0; i < 3; i++) mesh(G.box, mat([0xef5350, 0x42a5f5, 0x66bb6a][i], z), -8.8 + i * 0.8, 1.45, -2, 0.6, 0.8, 0.15, g); addCol(W, S, -8, -2, 1.4);
    const sprouts = new THREE.Group(); g.add(sprouts); for (let r = 0; r < 4; r++) for (let k = 0; k < 6; k++) { mesh(G.cyl, mat(0x7cb342), -2 + r * 2.4, 0.5, -3.8 + k * 1.5, 0.05, 0.5, 0.05, sprouts); mesh(G.sph, mat(0x8bc34a), -2 + r * 2.4, 0.8, -3.8 + k * 1.5, 0.2, 0.08, 0.12, sprouts); } A(sprouts);
  },
  fo8: (S, g, z, W, A) => { // ruchers
    for (let i = 0; i < 3; i++) { const x = -5 + i * 5; mesh(G.box, mat(0x6d4c41, z), x, 0.4, 0, 1.2, 0.8, 1.2, g); for (let k = 0; k < 3; k++) mesh(G.rbox, mat([0xffe082, 0xffcc80, 0xfff59d][k], z), x, 1.05 + k * 0.55, 0, 1.4, 0.5, 1.4, g); mesh(G.box, mat(0xeceff1, z), x, 2.75, 0, 1.6, 0.15, 1.6, g); addCol(W, S, x, 0, 1.1); }
    const bees = []; for (let i = 0; i < 14; i++) { const b = mesh(G.sph, mat(0xffc107, null, { emissive: 0x332200 }), 0, 0, 0, 0.12, 0.1, 0.16, g); b.castShadow = false; bees.push(b); }
    S.update = (dt, t) => bees.forEach((b, i) => { const a = t * (1.5 + (i % 3) * 0.4) + i; b.position.set(-5 + (i % 3) * 5 + Math.cos(a) * 1.6, 2 + Math.sin(a * 1.7) * 0.6, Math.sin(a) * 1.6); });
    const fl = new THREE.Group(); g.add(fl); for (let i = 0; i < 26; i++) F.flower(fl, -9 + (i % 13) * 1.5, 4 + Math.floor(i / 13) * 1.4, [0xe91e63, 0xffeb3b, 0x9c27b0, 0xffffff][i % 4]); A(fl);
  },
  fo9: (S, g, z, W, A) => { // petite route + tunnels pour les animaux
    mesh(G.box, mat(0x546e7a, z), 0, 0.06, 0, 22, 0.12, 4, g); for (let i = 0; i < 6; i++) mesh(G.box, mat(0xffffff, z), -9 + i * 3.6, 0.13, 0, 1.6, 0.02, 0.2, g);
    const tun = new THREE.Group(); g.add(tun); for (const x of [-6, 5]) { const ar = mesh(new THREE.TorusGeometry(1.4, 0.4, 8, 16, Math.PI), mat(0x9e9e9e), x, 0, -3, 1, 1, 1, tun); ar.rotation.y = Math.PI / 2; mesh(G.box, mat(0x8d6e63), x, 0.1, 0, 2.2, 0.2, 4.4, tun); }
    F.tree(g, -10, -6, 0.6, z); F.tree(g, 9, -6, 0.6, z); F.tree(g, -10, 6, 0.6, z); F.tree(g, 9, 6, 0.6, z);
    A(tun);
  },
  fo10: (S, g, z, W, A) => { // tente labo + arbre malade + champignons
    mesh(G.cone4, mat(0xffffff, z), 5, 1.6, 0, 3.4, 3.2, 3.4, g).rotation.y = Math.PI / 4; addCol(W, S, 5, 0, 2.5);
    F.table(g, 1, 3, z); for (let i = 0; i < 4; i++) mesh(G.cyl, mat([0xef5350, 0x42a5f5, 0x66bb6a, 0xffca28][i], null, { emissive: [0xef5350, 0x42a5f5, 0x66bb6a, 0xffca28][i], ei: 0.5 }), 0.1 + i * 0.6, 1.4, 3, 0.08, 0.6, 0.08, g);
    const crown = F.tree(g, -6, 0, 1, z, 0x8d6e3a); addCol(W, S, -6, 0, 0.7);
    for (let i = 0; i < 7; i++) F.mush(g, -7.5 + (i % 4) * 0.9, 1 + Math.floor(i / 4) * 0.8, 0.8, z);
    const ok = mat(0x43a047); S.solve = () => { crown.material = ok; }; S.update = (dt, t, solved) => { if (solved) crown.material = ok; };
  },
  fo11: (S, g, z, W, A) => { // tour de guet avec caméra
    for (const a of [-1, 1]) for (const b of [-1, 1]) mesh(G.cyl, mat(0x6d4c41, z), a * 1.2, 4, b * 1.2, 0.15, 8, 0.15, g);
    mesh(G.box, mat(0x8d6e63, z), 0, 8, 0, 3.2, 0.3, 3.2, g); mesh(G.cone4, mat(0xc62828, z), 0, 9.6, 0, 2.6, 1.4, 2.6, g).rotation.y = Math.PI / 4; addCol(W, S, 0, 0, 2);
    const cam = F.post(g, 0, 0, z, 8.6); S.update = (dt, t) => { cam.rotation.y = Math.sin(t * 0.5) * 1.2; };
    for (let i = 0; i < 8; i++) F.pine(g, -10 + (i % 4) * 6.5, i < 4 ? -7 : 7, 0.7, z);
    const lamp = new THREE.Group(); g.add(lamp); mesh(G.sph, mat(0x00e676, null, { emissive: 0x00e676, ei: 2 }), 0, 10.7, 0, 0.4, 0.4, 0.4, lamp); A(lamp);
  },
  fo12: (S, g, z, W, A) => { // trois arbres différents + étiquettes
    F.pine(g, -6, 0, 0.9, z); F.tree(g, 0, 0, 0.8, z); F.birch(g, 6, 0, 0.9, z); for (const x of [-6, 0, 6]) addCol(W, S, x, 0, 0.6);
    for (let i = 0; i < 14; i++) mesh(G.sph, mat([0xff7043, 0xffca28, 0x8bc34a][i % 3], z), -8 + i * 1.2, 0.05, 3 + (i % 2), 0.25, 0.03, 0.18, g);
    const tags = new THREE.Group(); g.add(tags); for (const x of [-6, 0, 6]) { mesh(G.cyl, mat(0x6d4c41), x + 1.4, 0.6, 1.2, 0.06, 1.2, 0.06, tags); mesh(G.box, mat(0xfff59d), x + 1.4, 1.3, 1.2, 0.9, 0.5, 0.06, tags); } A(tags);
  },
  fo13: (S, g, z, W, A) => { // hameau chaud + thermomètre géant
    F.hut(g, -6, 0, z, 0xbcaaa4); F.hut(g, 1, -2, z, 0xd7ccc8); addCol(W, S, -6, 0, 2.4); addCol(W, S, 1, -2, 2.4);
    mesh(G.cyl, mat(0xffffff, z), 8, 2.5, 0, 0.35, 5, 0.35, g); const merc = mesh(G.cyl, mat(0xe53935, null, { emissive: 0xb71c1c, ei: 0.5 }), 8, 1.9, 0.01, 0.2, 3.8, 0.2, g); mesh(G.sph, mat(0xe53935), 8, 0.4, 0, 0.5, 0.5, 0.5, g);
    S.update = (dt, t, solved) => { const h = solved ? 2 : 3.8; merc.scale.y += (h - merc.scale.y) * Math.min(1, dt * 2); merc.position.y = 0.2 + merc.scale.y / 2; };
    const trees = new THREE.Group(); g.add(trees); for (let i = 0; i < 6; i++) F.tree(trees, -10 + i * 3.6, 6, 0.55); A(trees);
  },
  fo14: (S, g, z, W, A) => { // champ de fleurs en parcelles + drone-abeille
    const cols = [0xe91e63, 0xffeb3b, 0x9c27b0, 0xff9800];
    for (let p = 0; p < 4; p++) for (let i = 0; i < 12; i++) F.flower(g, -9 + p * 5 + (i % 4) * 0.9, -2 + Math.floor(i / 4) * 1.2, cols[p], z);
    const d = new THREE.Group(); g.add(d); mesh(G.sph, mat(0xffc107), 0, 0, 0, 0.6, 0.45, 0.8, d); for (let k = 0; k < 3; k++) mesh(G.box, mat(0x212121), 0, 0, -0.3 + k * 0.3, 1.22, 0.9, 0.1, d);
    const rotors = []; for (const a of [-1, 1]) for (const b of [-1, 1]) { mesh(G.cyl, mat(0x455a64), a * 0.8, 0.3, b * 0.7, 0.04, 0.4, 0.04, d); rotors.push(mesh(G.box, mat(0xeceff1), a * 0.8, 0.5, b * 0.7, 0.9, 0.02, 0.1, d)); }
    S.update = (dt, t) => { const k = (Math.sin(t * 0.4) * 0.5 + 0.5); d.position.set(-7 + k * 15, 3 + Math.sin(t * 2) * 0.3, -1); rotors.forEach((r) => (r.rotation.y += dt * 30)); };
  },
  fo15: (S, g, z, W, A) => { // enclos de moutons + touffe de poil
    F.fence(g, -9, -5, 9, -5, z); F.fence(g, -9, 5, 9, 5, z); F.fence(g, -9, -5, -9, 5, z); F.fence(g, 9, -5, 9, 5, z);
    for (const [x0, z0, x1, z1] of [[-9, -5, 9, -5], [-9, 5, 9, 5]]) for (let k = 0; k <= 6; k++) addCol(W, S, x0 + (x1 - x0) * k / 6, z0, 0.8);
    const sheep = []; for (let i = 0; i < 5; i++) { const s = new THREE.Group(); g.add(s); mesh(G.sphLow, mat(0xfafafa, z, { flat: true }), 0, 0.9, 0, 0.9, 0.7, 1.1, s); mesh(G.sph, mat(0x37474f, z), 0, 1.1, 1, 0.35, 0.38, 0.35, s); sheep.push(s); }
    S.update = (dt, t) => sheep.forEach((s, i) => { s.position.set(-6 + i * 3, 0, Math.sin(t * 0.3 + i) * 2.5); s.rotation.y = Math.cos(t * 0.3 + i) > 0 ? 0 : Math.PI; });
    const dog = new THREE.Group(); g.add(dog); mesh(G.sph, mat(0xa1887f), 7, 0.8, -3.5, 0.5, 0.45, 0.8, dog); mesh(G.sph, mat(0xa1887f), 7, 1.3, -2.8, 0.35, 0.35, 0.35, dog); A(dog);
  },
  fo16: (S, g, z, W, A) => { // sentiers qui se croisent + marques d’érosion
    for (let i = 0; i < 3; i++) { const p = mesh(G.box, mat(0xbcaaa4, z), -2 + i * 2, 0.05, 0, 1.4, 0.06, 20, g); p.rotation.y = -0.5 + i * 0.5; }
    for (let i = 0; i < 6; i++) F.rock(g, -9 + i * 3.5, -6 + (i % 2) * 12, 0.7, z);
    const bar = new THREE.Group(); g.add(bar); for (const x of [-7, 7]) F.fence(bar, x, -3, x, 3); A(bar);
  },
  fo17: (S, g, z, W, A) => { // souches, tas de bûches, forêt autour
    for (let i = 0; i < 8; i++) F.stump(g, -8 + (i % 4) * 4, -3 + Math.floor(i / 4) * 5, z);
    for (let k = 0; k < 3; k++) for (let i = 0; i < 4 - k; i++) F.log(g, 8, -1.5 + i * 0.85 + k * 0.42, 3, z).position.y = 0.4 + k * 0.75;
    addCol(W, S, 8, 0, 2);
    for (let i = 0; i < 6; i++) F.pine(g, -10 + i * 4, -8, 0.7, z);
    const sap = new THREE.Group(); g.add(sap); for (let i = 0; i < 8; i++) F.tree(sap, -8 + (i % 4) * 4 + 1.2, -3 + Math.floor(i / 4) * 5 + 1, 0.3); A(sap);
  },
  fo18: (S, g, z, W, A) => { // trois pièges photo
    const cams = [-7, 0, 7].map((x, i) => { addCol(W, S, x, 0, 0.5); return F.post(g, x, 0, z, 2.2); });
    for (let i = 0; i < 8; i++) F.pine(g, -10 + i * 3, i % 2 ? -7 : 7, 0.65, z);
    const lynx = new THREE.Group(); g.add(lynx); const lm = mat(0xd8a86a); mesh(G.sph, lm, 0, 1, 0, 0.6, 0.5, 1.1, lynx); mesh(G.sph, lm, 0, 1.4, 1, 0.45, 0.42, 0.45, lynx); for (const s of [-1, 1]) mesh(G.cone, mat(0x3e2723), s * 0.25, 1.95, 1, 0.08, 0.35, 0.08, lynx);
    for (const a of [-1, 1]) for (const b of [-1, 1]) mesh(G.cyl, lm, a * 0.35, 0.4, b * 0.6, 0.12, 0.8, 0.12, lynx);
    lynx.position.set(0, 0, 4); lynx.rotation.y = Math.PI / 2;
    S.update = (dt, t) => { const k = (t * 0.15) % 1; lynx.position.x = -10 + k * 20; cams.forEach((c, i) => (c.rotation.y = Math.atan2(lynx.position.x - [-7, 0, 7][i], 4) * 0.6)); };
  },
  fo19: (S, g, z, W, A) => { // grand arbre + matériaux + cabane qui apparaît
    mesh(G.cyl, mat(0x5d4037, z), 0, 4, 0, 1.1, 8, 1.1, g); mesh(G.sphLow, mat(0x388e3c, z, { flat: true }), 0, 10, 0, 5, 3.5, 5, g); addCol(W, S, 0, 0, 1.6);
    for (let i = 0; i < 5; i++) F.log(g, -7, -2 + i * 0.6, 4, z, Math.PI / 2).position.y = 0.3;
    mesh(G.box, mat(0x90a4ae, z, { metal: 0.5 }), 7, 0.4, 0, 2, 0.8, 1.2, g);
    const house = new THREE.Group(); g.add(house); mesh(G.box, mat(0xa1887f), 0, 6, 0, 5, 0.3, 5, house); mesh(G.rbox, mat(0xd7a86e), 0, 7.4, 0, 3.4, 2.6, 3.4, house); mesh(G.cone4, mat(0xc62828), 0, 9.4, 0, 3, 1.4, 3, house).rotation.y = Math.PI / 4;
    for (let k = 0; k < 8; k++) mesh(G.box, mat(0x8d6e63), 2.6, 0.4 + k * 0.7, 2.6, 0.8, 0.08, 0.3, house);
    A(house);
  },
  fo20: (S, g, z, W, A) => { // arbres penchés par le vent + manche à air + abri
    const tops = []; for (let i = 0; i < 6; i++) { const t = new THREE.Group(); t.position.set(-9 + i * 3.4, 0, -5 + (i % 2) * 2); g.add(t); F.tree(t, 0, 0, 0.6, z); tops.push(t); }
    mesh(G.cyl, mat(0xeceff1, z), 7, 2.5, 4, 0.08, 5, 0.08, g); const sock = mesh(G.cone, mat(0xff6d00, z), 7.9, 4.7, 4, 0.35, 1.8, 0.35, g); sock.rotation.z = Math.PI / 2;
    S.update = (dt, t, solved) => { const w = solved ? 0.04 : 0.18; tops.forEach((o, i) => (o.rotation.z = Math.sin(t * 2 + i) * w + (solved ? 0 : 0.12))); sock.rotation.x = Math.sin(t * 5) * w; };
    const shelter = new THREE.Group(); g.add(shelter); F.hut(shelter, -2, 5, null, 0x6d4c41); A(shelter);
  },
};
const OCEAN = {
  oc6: (S, g, z, W, A) => { // règle de mesure du niveau de la mer + maisons de plage miniatures
    mesh(G.box, mat(0xffffff, z), 0, 4, 0, 0.6, 8, 0.2, g); for (let k = 0; k < 8; k++) mesh(G.box, mat(k % 2 ? 0x0277bd : 0xe53935, z), 0, 0.5 + k, 0.11, 0.6, 0.5, 0.02, g); addCol(W, S, 0, 0, 0.6);
    for (let i = 0; i < 4; i++) { mesh(G.rbox, mat([0xffcc80, 0xb3e5fc, 0xf8bbd0, 0xc5e1a5][i], z), -8 + i * 2.2, 0.6, 4, 1.6, 1.2, 1.6, g); mesh(G.cone4, mat(0xd84343, z), -8 + i * 2.2, 1.6, 4, 1.3, 0.8, 1.3, g).rotation.y = Math.PI / 4; }
    const dune = new THREE.Group(); g.add(dune); mesh(G.sph, mat(0xe6cf8e), -4.7, 0, 1.8, 5.5, 1, 1.2, dune); for (let i = 0; i < 9; i++) mesh(G.cyl, mat(0x9ccc65), -9 + i * 1.1, 0.9, 1.8, 0.04, 0.8, 0.04, dune); A(dune);
  },
  oc7: (S, g, z, W, A) => { // trois zones de pêche marquées par des bouées
    const c = [0xef5350, 0xffeb3b, 0x42a5f5]; [-7, 0, 7].forEach((x, i) => { O.buoy(g, x, 0, c[i], z); addCol(W, S, x, 0, 0.6); });
    const f = O.fish(g, [0xffa726, 0x29b6f6, 0xffee58], 18); S.update = swim(f, 0, 0, 3, 2.5, 0.5);
    O.boat(g, 0, -7, z); addCol(W, S, 0, -7, 2.5);
  },
  oc8: (S, g, z, W, A) => { // tables d’huîtres
    for (let r = 0; r < 3; r++) { O.table(g, -6 + r * 6, 0, z); for (let k = 0; k < 6; k++) O.shell(g, -7 + r * 6 + (k % 3) * 0.9, -0.4 + Math.floor(k / 3) * 0.7, z); addCol(W, S, -6 + r * 6, 0, 1.4); }
    g.children.slice(-30).forEach((o) => { if (o.position.y < 0.2) o.position.y = 1.2; });
    const pearls = new THREE.Group(); g.add(pearls); for (let i = 0; i < 5; i++) mesh(G.sph, mat(0xffffff, null, { emissive: 0xfff8e1, ei: 0.6, rough: 0.1 }), -6 + i * 3, 1.5, 2, 0.15, 0.15, 0.15, pearls); A(pearls);
  },
  oc9: (S, g, z, W, A) => { // plage sous la surface : bouées et maître-nageur
    for (let i = 0; i < 5; i++) O.buoy(g, -8 + i * 4, 3, [0xff5722, 0xffeb3b][i % 2], z);
    mesh(G.box, mat(0xffffff, z), 0, 2.5, -4, 0.2, 5, 0.2, g); mesh(G.box, mat(0xd32f2f, z), 0, 5, -4, 2, 1.4, 0.2, g); addCol(W, S, 0, -4, 0.6);
    const rope = new THREE.Group(); g.add(rope); mesh(G.box, mat(0xffeb3b), 0, 2.4, 3, 16, 0.08, 0.08, rope); A(rope);
  },
  oc10: (S, g, z, W, A) => { // pépinière de corail : coraux blanchis → couleurs
    for (let i = 0; i < 8; i++) O.coral(g, -8 + (i % 4) * 5, -3 + Math.floor(i / 4) * 6, [0xff7043, 0xec407a, 0xab47bc, 0x26c6da][i % 4], 0.9, z);
    O.dome(g, 9, 0, 2.6, z); addCol(W, S, 9, 0, 2.8);
  },
  oc11: (S, g, z, W, A) => { // bouée à micro sous-marin + baleine qui passe
    const b = O.buoy(g, 0, 0, 0xffeb3b, z); addCol(W, S, 0, 0, 0.6); mesh(G.tor, mat(0x00e5ff, null, { emissive: 0x00e5ff, ei: 0.8 }), 0, 2.3, 0, 0.8, 0.8, 0.8, g).rotation.x = Math.PI / 2;
    const wh = new THREE.Group(); g.add(wh); const wm = mat(0x37609c, z); mesh(G.sph, wm, 0, 0, 0, 1.6, 1.4, 5, wh); mesh(G.sph, mat(0xe3f2fd, z), 0, -0.6, 0.6, 1.2, 0.7, 4, wh); const tail = mesh(G.box, wm, 0, 0, -5.3, 3.4, 0.2, 1.2, wh);
    S.update = (dt, t) => { const a = t * 0.12; wh.position.set(Math.cos(a) * 11, 6 + Math.sin(t * 0.5), Math.sin(a) * 6); wh.rotation.y = -a; tail.rotation.x = Math.sin(t * 2) * 0.3; b.position.y = 2.3 + Math.sin(t * 1.5) * 0.1; };
  },
  oc12: (S, g, z, W, A) => { // récif avec des poissons de formes différentes
    for (let i = 0; i < 5; i++) O.brain(g, -8 + i * 4, -4, [0xffb74d, 0xce93d8, 0x80cbc4][i % 3], 1.1, z);
    for (let i = 0; i < 4; i++) O.kelp(g, -9 + i * 6, 4, 3.5, z);
    const f = O.fish(g, [0xff7043, 0xfff176, 0x4fc3f7, 0xba68c8, 0x81c784], 20); f.forEach((o, i) => o.scale.set(0.2 + (i % 3) * 0.08, 0.3 + (i % 2) * 0.25, 0.45)); S.update = swim(f, 0, 0, 4, 1.5, 0.4);
  },
  oc13: (S, g, z, W, A) => { // déchets sur le fond → bacs de tri
    const trash = []; for (let i = 0; i < 14; i++) trash.push(mesh(i % 2 ? G.cyl : G.box, mat([0x90caf9, 0xbdbdbd, 0xffffff][i % 3], z), -8 + (i * 1.3) % 16, 0.2, -3 + (i * 2.7) % 7, 0.3, 0.4, 0.3, g));
    const bins = new THREE.Group(); g.add(bins); [0xffeb3b, 0x43a047, 0x1e88e5].forEach((c, i) => mesh(G.rbox, mat(c), -3 + i * 3, 0.8, 5, 1.6, 1.6, 1.4, bins)); A(bins);
    S.update = (dt, t, solved) => trash.forEach((o) => (o.visible = !solved));
  },
  oc14: (S, g, z, W, A) => { // herbier + tortues + drone sous-marin
    for (let i = 0; i < 40; i++) mesh(G.box, mat(0x7cb342, z), -9 + (i * 0.47) % 18, 0.6, -4 + (i * 1.9) % 8, 0.1, 1.2, 0.04, g).rotation.y = i;
    const tt = []; for (let i = 0; i < 3; i++) { const t = new THREE.Group(); g.add(t); mesh(G.sph, mat(0x795548, z), 0, 0, 0, 1, 0.4, 1.2, t); mesh(G.sph, mat(0x9ccc65, z), 0, 0, 1.2, 0.35, 0.3, 0.4, t); tt.push(t); }
    const dr = new THREE.Group(); g.add(dr); mesh(G.cyl, mat(0xffeb3b), 0, 0, 0, 0.5, 2, 0.5, dr).rotation.x = Math.PI / 2; mesh(G.sph, new THREE.MeshPhysicalMaterial({ color: 0xbfe9ff, transmission: 0.7, transparent: true, opacity: 0.5 }), 0, 0, 1, 0.48, 0.48, 0.48, dr);
    S.update = (dt, t) => { tt.forEach((o, i) => { const a = t * 0.2 + i * 2; o.position.set(Math.cos(a) * 6, 2 + i, Math.sin(a) * 4); o.rotation.y = -a; }); dr.position.set(Math.sin(t * 0.3) * 8, 5, Math.cos(t * 0.2) * 3); dr.rotation.y = Math.cos(t * 0.3); };
  },
  oc15: (S, g, z, W, A) => { // étal du marché sous la mer + labo ADN portable
    mesh(G.box, mat(0xeceff1, z), 0, 1, 0, 8, 0.2, 2.4, g); for (let i = 0; i < 6; i++) mesh(G.sph, mat([0x90a4ae, 0xef9a9a, 0xb0bec5][i % 3], z), -3.3 + i * 1.3, 1.35, 0, 0.3, 0.25, 0.6, g);
    mesh(G.box, mat(0x0288d1, z), 0, 2.6, -1, 8.4, 0.1, 3, g); for (const x of [-4, 4]) mesh(G.cyl, mat(0x78909c, z), x, 1.3, -1, 0.08, 2.6, 0.08, g); addCol(W, S, 0, 0, 4);
    O.table(g, 7, 4, z); mesh(G.box, mat(0x263238, z), 7, 1.4, 4, 1, 0.6, 0.6, g);
    const stamp = new THREE.Group(); g.add(stamp); mesh(G.cyl, mat(0x43a047, null, { emissive: 0x1b5e20, ei: 0.5 }), 0, 3.4, -0.5, 0.6, 0.1, 0.6, stamp).rotation.x = Math.PI / 2; A(stamp);
  },
  oc16: (S, g, z, W, A) => { // petit port : pontons et bateaux
    mesh(G.box, mat(0x8d6e63, z), 0, 1, -2, 16, 0.3, 2, g); for (let i = 0; i < 6; i++) mesh(G.cyl, mat(0x5d4037, z), -7.5 + i * 3, 0.5, -2, 0.2, 1, 0.2, g);
    for (let i = 0; i < 3; i++) { O.boat(g, -6 + i * 6, 3, z); addCol(W, S, -6 + i * 6, 3, 2.2); }
    const ropes = new THREE.Group(); g.add(ropes); for (let i = 0; i < 3; i++) mesh(G.box, mat(0xffeb3b), -6 + i * 6, 1.2, 0.3, 0.1, 0.1, 3, ropes); A(ropes);
  },
  oc17: (S, g, z, W, A) => { // forêt d’algues géantes, une partie coupée
    for (let i = 0; i < 14; i++) O.kelp(g, -9 + (i % 7) * 3, -3 + Math.floor(i / 7) * 6, 6 + (i % 3), z);
    for (let i = 0; i < 4; i++) O.crate(g, 6 + (i % 2) * 1.2, 6 + Math.floor(i / 2) * 1.2, 1, z); addCol(W, S, 6.6, 6.6, 1.6);
    const regrow = new THREE.Group(); g.add(regrow); for (let i = 0; i < 6; i++) O.kelp(regrow, -8 + i * 3, 1.5, 3); A(regrow);
  },
  oc18: (S, g, z, W, A) => { // trois zones de plongée + requin-baleine
    [-7, 0, 7].forEach((x, i) => { O.buoy(g, x, -4, [0xef5350, 0xffeb3b, 0x42a5f5][i], z); O.rock(g, x, 2, 1.2, z); addCol(W, S, x, 2, 1.1); });
    const sh = new THREE.Group(); g.add(sh); const sm = mat(0x455a64, z); mesh(G.sph, sm, 0, 0, 0, 1.3, 1.1, 5.5, sh); const tail = mesh(G.box, sm, 0, 0.6, -5.6, 0.2, 2.6, 1, sh); mesh(G.box, sm, 0, 1.3, 0, 0.15, 1.4, 1, sh);
    for (let i = 0; i < 20; i++) mesh(G.sph, mat(0xffffff, z), Math.sin(i) * 1.1, 0.5 + Math.cos(i * 2) * 0.4, -4 + i * 0.4, 0.08, 0.08, 0.08, sh);
    S.update = (dt, t) => { const a = t * 0.1; sh.position.set(Math.cos(a) * 9, 5, Math.sin(a) * 5); sh.rotation.y = -a; tail.rotation.y = Math.sin(t * 2) * 0.4; };
  },
  oc19: (S, g, z, W, A) => { // station de recherche : modules
    O.dome(g, -5, 0, 3, z); O.dome(g, 4, 0, 2.4, z); mesh(G.cyl, mat(0x90a4ae, z, { metal: 0.5 }), -0.5, 1, 0, 0.7, 4, 0.7, g).rotation.z = Math.PI / 2; addCol(W, S, -5, 0, 3.2); addCol(W, S, 4, 0, 2.6);
    const lights = new THREE.Group(); g.add(lights); for (let i = 0; i < 6; i++) mesh(G.sph, mat(0x00e5ff, null, { emissive: 0x00e5ff, ei: 1.5 }), -8 + i * 3, 0.3, 3.4, 0.15, 0.15, 0.15, lights); A(lights);
  },
  oc20: (S, g, z, W, A) => { // grand récif à inspecter, carrés de comptage
    for (let i = 0; i < 12; i++) O.coral(g, -9 + (i % 6) * 3.6, -3 + Math.floor(i / 6) * 6, [0xff7043, 0xec407a, 0xffca28, 0x26c6da][i % 4], 0.7, z);
    for (let i = 0; i < 3; i++) { const q = mesh(G.box, mat(0xffffff), -6 + i * 6, 0.05, 0, 2, 0.04, 2, g); q.material.wireframe = true; }
    const f = O.fish(g, [0xffa726, 0x29b6f6, 0xffee58, 0xec407a], 16); S.update = swim(f, 0, 0, 5, 2.5, 0.35);
  },
};

function build(def, sea) {
  const fn = (sea ? OCEAN : FOREST)[def.id];
  return (S, g, scene, W) => {
    const z = def.zone;
    sign(g, def, sea ? -11 : 11, -7, mat(sea ? 0x78909c : 0x6d4c41), sea);
    addCol(W, S, sea ? -11 : 11, -7, 1.6);
    let toShow = null;
    if (fn) fn(S, g, z, W, (grp) => { toShow = grp; });
    if (toShow) reveal(S, toShow);
  };
}
export const forestBuild2 = (defs) => defs.map((d) => build(d, false));
export const oceanBuild2 = (defs) => defs.map((d) => build(d, true));
