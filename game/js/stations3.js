// Décors des énigmes 6 à 20 de la Forêt et du Monde sous-marin.
// Chaque décor raconte le problème ; il est grisé tant que l’énigme n’est pas résolue
// (matériaux de la « zone »), puis reprend ses couleurs et quelque chose de nouveau apparaît.
import * as THREE from '../lib/three.module.js';
import { mat, mesh, G, zoneMat } from './world.js';
import { place, batch, tinted } from './gfx/flora.js';
import { patch, dome } from './stations2.js';

const K = (g, name, x, y, z, o) => place(name, g, x, y, z, o);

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
const VERT = {}, vert = (c) => (VERT[c] ||= tinted('feuille', c));
const F = {
  tree(g, x, z, s, z2, leaf) { return K(g, Math.abs(Math.round(x * 3)) % 2 ? 'chene1' : 'chene2', x, 0, z, { s: s * 0.52, ry: x * 3 + z, mats: { feuille: leaf || vert(0xa9b886) } }); },
  pine(g, x, z, s) { return K(g, Math.abs(Math.round(x + z)) % 2 ? 'sapin1' : 'sapin2', x, 0, z, { s: s * 0.62, ry: x + z * 2, mats: { feuille: vert(0x8ba386) } }); },
  birch(g, x, z, s) { return K(g, 'bouleau', x, 0, z, { s: s * 0.5, ry: x, mats: { feuille: vert(0xd2c46a) } }); },
  flowers(g, list) { return batch('fleur', g, list.map(([x, z, c], i) => ({ x, z, y: 0, c, ry: i * 1.9, s: 1 + 0.25 * Math.sin(i * 5) })), { tint: 'petale', cast: false }); },
  mush(g, x, z, s) { K(g, 'champi1', x, 0, z, { s: s * 0.8, ry: x * 5 }); },
  rock(g, x, z, s) { return K(g, ['roche1', 'roche2', 'roche3'][Math.abs(Math.round(x * 2)) % 3], x, -0.05, z, { s, ry: x }); },
  stump(g, x, z) { K(g, 'souche', x, 0, z, { s: 0.55, ry: x + z }); },
  hut(g, x, z, z2, ry = 0) { return K(g, 'cabane', x, 0, z, { s: 0.72, ry }); },
  fence(g, x0, z0, x1, z1) { const L = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(L / 4)), a = -Math.atan2(z1 - z0, x1 - x0); for (let i = 0; i < n; i++) { const k = (i + 0.5) / n, o = K(g, 'cloture', x0 + (x1 - x0) * k, 0, z0 + (z1 - z0) * k, { ry: a }); o.scale.x = L / n / 4; } },
  post(g, x, z, z2, h = 3.4) { if (h < 5) K(g, 'poteau', x, 0, z).scale.y = h / 3.4; const c = K(g, 'camera', x, h + 0.2, z); mesh(G.sph, mat(0xff1744, null, { emissive: 0xff1744, ei: 1.4 }), 0.36, 0.2, 0.4, 0.05, 0.05, 0.05, c); return c; },
  table(g, x, z) { K(g, 'table', x, 0, z); },
};
// ── petits objets de la mer ──
const O = {
  coral(g, x, z, c, s, z2, white) { return K(g, ['corail1', 'corail3', 'corail4', 'anemone'][Math.abs(Math.round(x * 2 + z)) % 4], x, 0, z, { s: s * 1.3, ry: x * 2, mats: { corail: zoneMat(z2, tinted('corail', c), white ? 0xf6f2e8 : c, c) } }); },
  brain(g, x, z, c, s) { K(g, 'corail2', x, 0, z, { s: s * 1.4, ry: x, mats: { corail: tinted('corail', c) } }); },
  kelp(g, list) { return batch('laminaire', g, list.map(([x, z, h], i) => ({ x, z, y: 0, s: 1.25 + (i % 3) * 0.2, sy: h / (1.25 + (i % 3) * 0.2), ry: i * 2.1 }))); },
  rock(g, x, z, s) { return K(g, 'roche1', x, -0.05, z, { s: s * 1.1, ry: x }); },
  buoy(g, x, z, c) { mesh(G.cyl, mat(0x546e7a), x, 1, z, 0.04, 2, 0.04, g); return K(g, 'flotteur', x, 2, z, { s: 1.15, mats: { boisp: tinted('boisp', c) } }); },
  crate(g, x, z, s) { K(g, 'casier', x, 0, z, { s, ry: x }); },
  fish(g, n, s = 0.8, tint) { return Array.from({ length: n }, (_, i) => K(g, 'poisson' + (1 + i % 3), 0, 0, 0, { s: s * (0.85 + (i % 4) * 0.12), mats: tint ? { peau: tint[i % tint.length] } : {} })); },
  table(g, x, z) { K(g, 'table', x, 0, z); },
};
const swim = (fish, cx, cz, r, y, sp = 0.6) => (dt, t) => fish.forEach((f, i) => { const a = t * sp + i * 0.7; const rr = r + (i % 3); f.position.set(cx + Math.cos(a) * rr, y + (i % 4) * 0.5 + Math.sin(t + i) * 0.2, cz + Math.sin(a) * rr); f.rotation.y = -a; });

// Les 15 décors de la forêt (fo6 → fo20), puis les 15 de la mer (oc6 → oc20)
const FOREST = {
  fo6: (S, g, z, W, A) => { // vieux chêne énorme + ruban de mesure + jeunes arbres
    K(g, 'chene3', 0, 0, 0, { s: 1.15, mats: { feuille: vert(0xa9b886) } }); addCol(W, S, 0, 0, 2);
    mesh(G.tor, mat(0xffd21f, z), 0, 1.4, 0, 1.15, 1.15, 0.5, g).rotation.x = Math.PI / 2;
    for (let i = 0; i < 4; i++) F.tree(g, -9 + i * 2.6, 6, 0.4 + i * 0.14, z);
    K(g, 'banc', 5, 0, 4, { ry: -0.5 }); const plaque = new THREE.Group(); g.add(plaque); mesh(G.cyl, mat(0x6d4c41), 2.6, 0.7, 3, 0.07, 1.4, 0.07, plaque); mesh(G.box, new THREE.MeshStandardMaterial({ color: 0xf0b840, metalness: 0.85, roughness: 0.3 }), 2.6, 1.7, 3, 1.5, 0.9, 0.1, plaque); A(plaque);
  },
  fo7: (S, g, z, W, A) => { // potager de semis : rangées de terre + sachets
    for (let r = 0; r < 4; r++) { mesh(G.box, mat(0x5d4037, z), -2 + r * 2.4, 0.15, 0, 1.5, 0.3, 9, g); for (const s of [-1, 1]) mesh(G.box, mat(0x9a7350, z), -2 + r * 2.4 + s * 0.8, 0.2, 0, 0.12, 0.44, 9.2, g); }
    F.table(g, -8, -2, z); for (let i = 0; i < 3; i++) K(g, 'colis', -8.9 + i * 0.85, 1.62, -2, { s: 0.55, ry: i }); addCol(W, S, -8, -2, 1.4); K(g, 'brouette', -7, 0, 3, { ry: 1 });
    const sprouts = new THREE.Group(); g.add(sprouts); const L = []; for (let r = 0; r < 4; r++) for (let k = 0; k < 9; k++) L.push({ x: -2 + r * 2.4 + Math.sin(k * 3) * 0.2, y: 0.28, z: -4 + k, s: 1.3, ry: k * 2 + r }); batch('pousse', sprouts, L); A(sprouts);
  },
  fo8: (S, g, z, W, A) => { // ruchers
    for (let i = 0; i < 3; i++) { const x = -5 + i * 5; K(g, 'ruche', x, 0, 0, { ry: (i - 1) * -0.2 }); addCol(W, S, x, 0, 1.1); }
    const bees = []; for (let i = 0; i < 14; i++) { const b = mesh(G.sph, mat(0xffc107, null, { emissive: 0x332200 }), 0, 0, 0, 0.12, 0.1, 0.16, g); b.castShadow = false; bees.push(b); }
    S.update = (dt, t) => bees.forEach((b, i) => { const a = t * (1.5 + (i % 3) * 0.4) + i; b.position.set(-5 + (i % 3) * 5 + Math.cos(a) * 1.6, 2 + Math.sin(a * 1.7) * 0.6, Math.sin(a) * 1.6); });
    const fl = new THREE.Group(); g.add(fl); F.flowers(fl, Array.from({ length: 52 }, (_, i) => [-9 + (i % 13) * 1.5 + Math.sin(i * 7) * 0.4, 3.6 + Math.floor(i / 13) * 0.9 + Math.cos(i * 5) * 0.3, [0xe91e63, 0xffd62b, 0x9c4fd0, 0xffffff][i % 4]])); A(fl);
  },
  fo9: (S, g, z, W, A) => { // petite route + tunnels pour les animaux
    mesh(G.box, mat(0x4b4d50, z, { rough: 0.95 }), 0, 0.06, 0, 22, 0.12, 4, g); for (let i = 0; i < 6; i++) mesh(G.box, mat(0xffffff, z), -9 + i * 3.6, 0.13, 0, 1.6, 0.02, 0.2, g);
    const tun = new THREE.Group(); g.add(tun); for (const x of [-6, 5]) K(tun, 'tunnel', x, 0, 0);
    F.tree(g, -10, -6, 0.6, z); F.tree(g, 9, -6, 0.6, z); F.tree(g, -10, 6, 0.6, z); F.tree(g, 9, 6, 0.6, z);
    A(tun);
  },
  fo10: (S, g, z, W, A) => { // tente labo + arbre malade + champignons
    K(g, 'tente', 6, 0, -1, { ry: -0.3 }); addCol(W, S, 6, -1, 3.6);
    F.table(g, 1, 3, z); K(g, 'fioles', 0.4, 1.62, 3, { s: 0.75 }); K(g, 'microscope', 1.7, 1.62, 3, { s: 0.75 });
    const lm = zoneMat(z, tinted('feuille', 0xa87c34), 0xa87c34, 0xa9b886); F.tree(g, -6, 0, 1.25, z, lm); addCol(W, S, -6, 0, 0.7);
    for (let i = 0; i < 7; i++) F.mush(g, -7.5 + (i % 4) * 0.9, 1.2 + Math.floor(i / 4) * 0.8, 0.8, z);
  },
  fo11: (S, g, z, W, A) => { // tour de guet avec caméra
    K(g, 'tour', 0, 0, 0, { s: 0.95 }); addCol(W, S, 0, 0, 2.8);
    const cam = K(g, 'camera', 0, 10.3, 2.75, { s: 1.4 }); S.update = (dt, t) => { cam.rotation.y = Math.sin(t * 0.5) * 1.2; };
    for (let i = 0; i < 8; i++) F.pine(g, -10 + (i % 4) * 6.5, i < 4 ? -7 : 7, 0.7, z);
    const lamp = new THREE.Group(); g.add(lamp); mesh(G.sph, mat(0x00e676, null, { emissive: 0x00e676, ei: 2 }), 0, 14.6, 0, 0.35, 0.35, 0.35, lamp); A(lamp);
  },
  fo12: (S, g, z, W, A) => { // trois arbres différents + étiquettes
    F.pine(g, -6, 0, 1.1, z); F.tree(g, 0, 0, 1.2, z); F.birch(g, 6, 0, 1.2, z); for (const x of [-6, 0, 6]) addCol(W, S, x, 0, 0.6);
    for (let i = 0; i < 14; i++) mesh(G.sph, mat([0xff7043, 0xffca28, 0x8bc34a][i % 3], z), -8 + i * 1.2, 0.05, 3 + (i % 2), 0.25, 0.03, 0.18, g);
    const tags = new THREE.Group(); g.add(tags); for (const x of [-6, 0, 6]) { mesh(G.cyl, mat(0x6d4c41), x + 1.4, 0.6, 1.2, 0.06, 1.2, 0.06, tags); mesh(G.box, mat(0xfff59d), x + 1.4, 1.3, 1.2, 0.9, 0.5, 0.06, tags); } A(tags);
  },
  fo13: (S, g, z, W, A) => { // hameau chaud + thermomètre géant
    F.hut(g, -6.5, 0, z, 0.25); F.hut(g, 1, -2, z, -0.15); addCol(W, S, -6.5, 0, 3.2); addCol(W, S, 1, -2, 3.2);
    K(g, 'thermometre', 8, 0, 0); addCol(W, S, 8, 0, 1); const merc = mesh(G.cyl, mat(0xe53935, null, { emissive: 0xb71c1c, ei: 0.5 }), 8, 3, 0.02, 0.13, 4.4, 0.13, g);
    S.update = (dt, t, solved) => { const h = solved ? 2 : 4.4; merc.scale.y += (h - merc.scale.y) * Math.min(1, dt * 2); merc.position.y = 1.15 + merc.scale.y / 2; };
    const trees = new THREE.Group(); g.add(trees); for (let i = 0; i < 6; i++) F.tree(trees, -10 + i * 3.6, 6, 0.55); A(trees);
  },
  fo14: (S, g, z, W, A) => { // champ de fleurs en parcelles + drone-abeille
    const cols = [0xe91e63, 0xffd62b, 0x9c4fd0, 0xff8a1f], L = [];
    for (let p = 0; p < 4; p++) for (let i = 0; i < 20; i++) L.push([-9 + p * 5 + (i % 5) * 0.75, -2 + Math.floor(i / 5) * 1.1 + Math.sin(i * 7) * 0.2, cols[p]]); F.flowers(g, L); void z;
    const d = K(g, 'dronea', 0, 0, 0), rotors = []; for (const a of [-1, 1]) for (const b of [-1, 1]) rotors.push(K(d, 'helice', a * 0.92, 0.42, b * 0.82));
    S.update = (dt, t) => { const k = (Math.sin(t * 0.4) * 0.5 + 0.5); d.position.set(-7 + k * 15, 3 + Math.sin(t * 2) * 0.3, -1); d.rotation.y = Math.cos(t * 0.4) > 0 ? 1.57 : -1.57; rotors.forEach((r) => (r.rotation.y += dt * 30)); };
  },
  fo15: (S, g, z, W, A) => { // enclos de moutons + touffe de poil
    F.fence(g, -9, -5, 9, -5, z); F.fence(g, -9, 5, 9, 5, z); F.fence(g, -9, -5, -9, 5, z); F.fence(g, 9, -5, 9, 5, z);
    for (const [x0, z0, x1, z1] of [[-9, -5, 9, -5], [-9, 5, 9, 5]]) for (let k = 0; k <= 6; k++) addCol(W, S, x0 + (x1 - x0) * k / 6, z0, 0.8);
    const sheep = []; for (let i = 0; i < 5; i++) sheep.push(K(g, 'mouton', 0, 0, 0, { s: 0.95 }));
    S.update = (dt, t) => sheep.forEach((s, i) => { s.position.set(-6 + i * 3, 0, Math.sin(t * 0.3 + i) * 2.5); s.rotation.y = Math.cos(t * 0.3 + i) > 0 ? 0 : Math.PI; });
    const dog = new THREE.Group(); g.add(dog); K(dog, 'chienberger', 7, 0, -3.2, { ry: -0.6 }); A(dog);
  },
  fo16: (S, g, z, W, A) => { // sentiers qui se croisent + marques d’érosion
    for (let i = 0; i < 3; i++) patch(g, mat(0x9a7b58, z), 0, 0, 1.1, 10, 0.03 + i * 0.015).rotation.z = -0.6 + i * 0.6;
    for (let i = 0; i < 6; i++) F.rock(g, -9 + i * 3.5, -6 + (i % 2) * 12, 0.7, z);
    const bar = new THREE.Group(); g.add(bar); for (const x of [-7, 7]) F.fence(bar, x, -3, x, 3); A(bar);
  },
  fo17: (S, g, z, W, A) => { // souches, tas de bûches, forêt autour
    for (let i = 0; i < 8; i++) F.stump(g, -8 + (i % 4) * 4, -3 + Math.floor(i / 4) * 5, z);
    K(g, 'buches', 8, 0, 0); K(g, 'tronc', 5, 0, 5.5, { ry: 0.2 });
    addCol(W, S, 8, 0, 2);
    for (let i = 0; i < 6; i++) F.pine(g, -10 + i * 4, -8, 0.7, z);
    const sap = new THREE.Group(); g.add(sap); for (let i = 0; i < 8; i++) F.tree(sap, -8 + (i % 4) * 4 + 1.4, -3 + Math.floor(i / 4) * 5 + 1.2, 0.42); A(sap);
  },
  fo18: (S, g, z, W, A) => { // trois pièges photo
    const cams = [-7, 0, 7].map((x, i) => { addCol(W, S, x, 0, 0.5); return F.post(g, x, 0, z, 2.2); });
    for (let i = 0; i < 8; i++) F.pine(g, -10 + i * 3, i % 2 ? -7 : 7, 0.65, z);
    const lynx = K(g, 'lynxs', 0, 0, 4);
    lynx.position.set(0, 0, 4); lynx.rotation.y = Math.PI / 2;
    S.update = (dt, t) => { const k = (t * 0.15) % 1; lynx.position.x = -10 + k * 20; cams.forEach((c, i) => (c.rotation.y = Math.atan2(lynx.position.x - [-7, 0, 7][i], 4) * 0.6)); };
  },
  fo19: (S, g, z, W, A) => { // grand arbre + matériaux + cabane qui apparaît
    K(g, 'chene3', 0, 0, 0, { s: 1.1, mats: { feuille: vert(0xa9b886) } }); addCol(W, S, 0, 0, 1.6);
    K(g, 'buches', -7, 0, 0, { s: 0.8 }); addCol(W, S, -7, 0, 1.8); K(g, 'caisse', 7, 0, 0, { s: 1.3 }); K(g, 'tonneau', 8.6, 0, 0.6); void z;
    const house = new THREE.Group(); g.add(house); K(house, 'cabanearbre', 0, 5, 0);
    for (const s of [-1, 1]) mesh(G.cyl, mat(0x8d6e63), 2.4 + s * 0.42, 2.6, 2.9, 0.07, 5.4, 0.07, house); for (let k = 0; k < 9; k++) { const r = mesh(G.cyl, mat(0xa98058), 2.4, 0.4 + k * 0.55, 2.9, 0.05, 0.86, 0.05, house); r.rotation.z = Math.PI / 2; }
    A(house);
  },
  fo20: (S, g, z, W, A) => { // arbres penchés par le vent + manche à air + abri
    const tops = []; for (let i = 0; i < 6; i++) { const t = new THREE.Group(); t.position.set(-9 + i * 3.4, 0, -5 + (i % 2) * 2); g.add(t); F.tree(t, 0, 0, 0.6, z); tops.push(t); }
    K(g, 'mancheair', 7, 0, 4); const sock = K(g, 'manche', 7, 5, 4, { ry: 1.57 });
    S.update = (dt, t, solved) => { const w = solved ? 0.04 : 0.18; tops.forEach((o, i) => (o.rotation.z = Math.sin(t * 2 + i) * w + (solved ? 0 : 0.12))); sock.rotation.set(0, 1.57 + Math.sin(t * 5) * w, 0); };
    const shelter = new THREE.Group(); g.add(shelter); F.hut(shelter, -2, 5, null, 0.2); A(shelter);
  },
};
const OCEAN = {
  oc6: (S, g, z, W, A) => { // règle de mesure du niveau de la mer + maisons de plage miniatures
    K(g, 'regle', 0, 0, 0); addCol(W, S, 0, 0, 0.9);
    for (let i = 0; i < 4; i++) K(g, 'cabineplage', -9 + i * 2.7, 0, 4.4, { s: 0.85, mats: { boisp: tinted('boisp', [0xe58a3c, 0x3f8fd0, 0xe0708f, 0x6fae4a][i]) } }); void z;
    const dune = new THREE.Group(); g.add(dune); mesh(G.sph, mat(0xe6cf8e), -4.7, -0.1, 1.6, 5.8, 0.9, 1.3, dune); batch('riz', dune, Array.from({ length: 14 }, (_, i) => ({ x: -9 + i * 0.66, y: 0.75 * Math.sqrt(Math.max(0, 1 - ((i * 0.66 - 4.3) / 5.8) ** 2)), z: 1.6 + Math.sin(i * 4) * 0.4, s: 0.8, ry: i }))); A(dune);
  },
  oc7: (S, g, z, W, A) => { // trois zones de pêche marquées par des bouées
    const c = [0xef5350, 0xffeb3b, 0x42a5f5]; [-7, 0, 7].forEach((x, i) => { O.buoy(g, x, 0, c[i], z); addCol(W, S, x, 0, 0.6); });
    const f = O.fish(g, 18); S.update = swim(f, 0, 0, 3, 2.5, 0.5);
    K(g, 'epave', 0, 0, -8, { s: 0.6, ry: 1.3 }); addCol(W, S, 0, -8, 3.2);
  },
  oc8: (S, g, z, W, A) => { // tables d’huîtres
    for (let r = 0; r < 3; r++) for (const d of [-1, 1]) { K(g, 'huitres', -6 + r * 6, 0, d); addCol(W, S, -6 + r * 6, d, 1.4); }
    for (let i = 0; i < 9; i++) K(g, 'coquille', -8 + i * 2, 0.05, 3 + Math.sin(i * 3), { ry: i * 2, s: 0.9 }); K(g, 'casier', 9, 0, 2, { ry: 0.5 }); void z;
    const pearls = new THREE.Group(); g.add(pearls); for (let i = 0; i < 5; i++) mesh(G.sph, mat(0xffffff, null, { emissive: 0xfff8e1, ei: 0.35, rough: 0.1 }), -6 + i * 3, 1.5, i % 2 ? 0 : 1, 0.17, 0.17, 0.17, pearls); A(pearls);
  },
  oc9: (S, g, z, W, A) => { // plage sous la surface : bouées et maître-nageur
    for (let i = 0; i < 5; i++) O.buoy(g, -8 + i * 4, 3, [0xff5722, 0xffeb3b][i % 2], z);
    K(g, 'poteau', 0, 0, -4, { s: 1.4 }); mesh(G.box, mat(0xd32f2f, z), 1.05, 4.1, -4, 2, 1.2, 0.06, g); mesh(G.box, mat(0xffd21f, z), 1.05, 3.8, -4, 2.02, 0.5, 0.08, g); addCol(W, S, 0, -4, 0.6); K(g, 'cabineplage', 4, 0, -5); addCol(W, S, 4, -5, 1.6);
    const rope = new THREE.Group(); g.add(rope); mesh(G.box, mat(0xffeb3b), 0, 2.4, 3, 16, 0.08, 0.08, rope); A(rope);
  },
  oc10: (S, g, z, W, A) => { // pépinière de corail : coraux blanchis → couleurs
    for (let i = 0; i < 8; i++) O.coral(g, -8 + (i % 4) * 5, -3 + Math.floor(i / 4) * 6, [0xff7043, 0xec407a, 0xab47bc, 0x26c6da][i % 4], 1.1, z, true);
    dome(g, 9, 0, 2.6); K(g, 'table', 9, 0.25, 0, { s: 0.8 }); K(g, 'anemone', 9, 1.55, 0, { s: 0.4 }); addCol(W, S, 9, 0, 2.8);
  },
  oc11: (S, g, z, W, A) => { // bouée à micro sous-marin + baleine qui passe
    const b = O.buoy(g, 0, 0, 0xffeb3b, z); addCol(W, S, 0, 0, 0.6); mesh(G.tor, mat(0x00e5ff, null, { emissive: 0x00e5ff, ei: 0.8 }), 0, 2.3, 0, 0.8, 0.8, 0.8, g).rotation.x = Math.PI / 2;
    const wh = K(g, 'baleine', 0, 0, 0, { s: 0.9 });
    S.update = (dt, t) => { const a = t * 0.12; wh.position.set(Math.cos(a) * 11, 6 + Math.sin(t * 0.5), Math.sin(a) * 6); wh.rotation.set(Math.sin(t * 0.8) * 0.07, -a, 0); b.position.y = 2 + Math.sin(t * 1.5) * 0.1; };
  },
  oc12: (S, g, z, W, A) => { // récif avec des poissons de formes différentes
    for (let i = 0; i < 5; i++) O.brain(g, -8 + i * 4, -4, [0xffb74d, 0xce93d8, 0x80cbc4][i % 3], 1.1, z);
    O.kelp(g, [0, 1, 2, 3, 4, 5].map((i) => [-9 + i * 3.6, 5 + (i % 2), 3.5 + (i % 3) * 0.6]));
    const f = O.fish(g, 20, 0.9, [0xffffff, 0xffd0a8, 0xb8f0ff, 0xf0c8ff].map((c) => tinted('peau', c))); S.update = swim(f, 0, 0, 4, 1.5, 0.4);
  },
  oc13: (S, g, z, W, A) => { // déchets sur le fond → bacs de tri
    const trash = []; for (let i = 0; i < 14; i++) { const o = K(g, i % 3 ? 'bouteille' : 'sac', -8 + (i * 1.3) % 16, 0.15, -3 + (i * 2.7) % 7, { s: i % 3 ? 1.1 : 0.9 }); if (i % 3) o.rotation.set(1.45, i * 2, 0); trash.push(o); } void z;
    const bins = new THREE.Group(); g.add(bins); [0xffeb3b, 0x43a047, 0x1e88e5].forEach((c, i) => K(bins, 'bac', -3 + i * 3, 0, 5, { mats: { boisp: tinted('boisp', c) } })); A(bins);
    S.update = (dt, t, solved) => trash.forEach((o) => (o.visible = !solved));
  },
  oc14: (S, g, z, W, A) => { // herbier + tortues + drone sous-marin
    batch('zostere', g, Array.from({ length: 44 }, (_, i) => ({ x: -9 + (i * 0.47) % 18, y: 0, z: -4 + (i * 1.9) % 8, s: 1 + (i % 4) * 0.2, ry: i })), { mats: { algue2: zoneMat(z, tinted('algue2', 0xc9c6a0), 0xc9c6a0, 0xffffff) }, cast: false });
    const tt = [0.8, 1, 0.7].map((s) => K(g, 'tortue', 0, 0, 0, { s })), dr = K(g, 'sousmarin', 0, 0, 0);
    S.update = (dt, t) => { tt.forEach((o, i) => { const a = t * 0.2 + i * 2; o.position.set(Math.cos(a) * 6, 2 + i, Math.sin(a) * 4); o.rotation.y = -a; }); dr.position.set(Math.sin(t * 0.3) * 8, 5, Math.cos(t * 0.2) * 3); dr.rotation.y = Math.cos(t * 0.3); };
  },
  oc15: (S, g, z, W, A) => { // étal du marché sous la mer + labo ADN portable
    K(g, 'etal', 0, 0, 0); addCol(W, S, -2.4, 0, 2.2); addCol(W, S, 2.4, 0, 2.2);
    for (let i = 0; i < 6; i++) { const f = K(g, 'poisson' + (1 + i % 3), -3 + i * 1.2, 1.75, 0.5, { s: 0.7, ry: 0.4 }); f.rotation.z = 1.4; }
    O.table(g, 7, 4, z); K(g, 'microscope', 6.5, 1.62, 4, { s: 0.75 }); K(g, 'fioles', 7.6, 1.62, 4, { s: 0.75 });
    const stamp = new THREE.Group(); g.add(stamp); mesh(G.cyl, mat(0x2fae4a, null, { emissive: 0x1b5e20, ei: 0.4 }), 0, 5.1, 0.6, 0.8, 0.14, 0.8, stamp).rotation.x = Math.PI / 2; for (const [x, y, l, r] of [[-0.26, 4.98, 0.42, 0.8], [0.14, 5.12, 0.8, -0.75]]) mesh(G.box, mat(0xffffff), x, y, 0.7, l, 0.15, 0.06, stamp).rotation.z = -r; A(stamp);
  },
  oc16: (S, g, z, W, A) => { // petit port : pontons et bateaux
    for (const x of [-7.2, 7.2]) K(g, 'ponton', x * 0.5, 0, -3, { s: 0.62, ry: Math.PI / 2 }); void z;
    for (let i = 0; i < 3; i++) { K(g, i === 1 ? 'chalutier' : 'barque', -6 + i * 6, 0, 3.4, { s: i === 1 ? 0.75 : 1, ry: (i - 1) * 0.15 }); addCol(W, S, -6 + i * 6, 3, 2.2); }
    const ropes = new THREE.Group(); g.add(ropes); for (let i = 0; i < 3; i++) mesh(G.cyl, mat(0xe8b93a), -6 + i * 6, 1.2, -0.4, 0.05, 2.4, 0.05, ropes).rotation.x = Math.PI / 2; A(ropes);
  },
  oc17: (S, g, z, W, A) => { // forêt d’algues géantes, une partie coupée
    O.kelp(g, Array.from({ length: 24 }, (_, i) => [-10 + (i % 8) * 2.7 + Math.sin(i * 5) * 0.6, -4.5 + Math.floor(i / 8) * 3.6 + Math.cos(i * 3) * 0.6, 6 + (i % 3)]));
    for (let i = 0; i < 4; i++) O.crate(g, 6 + (i % 2) * 1.2, 6 + Math.floor(i / 2) * 1.2, 1, z); addCol(W, S, 6.6, 6.6, 1.6);
    const regrow = new THREE.Group(); g.add(regrow); O.kelp(regrow, [0, 1, 2, 3, 4, 5, 6, 7].map((i) => [-8 + i * 2.2, 5.6, 3])); A(regrow);
  },
  oc18: (S, g, z, W, A) => { // trois zones de plongée + requin-baleine
    [-7, 0, 7].forEach((x, i) => { O.buoy(g, x, -4, [0xef5350, 0xffeb3b, 0x42a5f5][i], z); O.rock(g, x, 2, 1.2, z); addCol(W, S, x, 2, 1.1); });
    const sh = K(g, 'requin', 0, 0, 0);
    S.update = (dt, t) => { const a = t * 0.1; sh.position.set(Math.cos(a) * 9, 5, Math.sin(a) * 5); sh.rotation.set(0, -a + Math.sin(t * 1.4) * 0.06, Math.sin(t * 0.7) * 0.06); };
  },
  oc19: (S, g, z, W, A) => { // station de recherche : modules
    dome(g, -5, 0, 3); dome(g, 4, 0, 2.4); K(g, 'sas', -0.4, 0, 0, { ry: Math.PI / 2, s: 0.8 }); K(g, 'ecran', -5, 0.3, -1, { s: 0.7 }); K(g, 'table', 4, 0.25, 0, { s: 0.75 }); K(g, 'microscope', 4, 1.45, 0, { s: 0.6 }); K(g, 'sousmarin', 8.6, 1.1, 2, { ry: 0.6 }); addCol(W, S, -5, 0, 3.2); addCol(W, S, 4, 0, 2.6);
    const lights = new THREE.Group(); g.add(lights); for (let i = 0; i < 6; i++) mesh(G.sph, mat(0x00e5ff, null, { emissive: 0x00e5ff, ei: 1.5 }), -8 + i * 3, 0.3, 3.4, 0.15, 0.15, 0.15, lights); A(lights);
  },
  oc20: (S, g, z, W, A) => { // grand récif à inspecter, carrés de comptage
    for (let i = 0; i < 12; i++) O.coral(g, -9 + (i % 6) * 3.6, -3 + Math.floor(i / 6) * 6, [0xff7043, 0xec407a, 0xffca28, 0x26c6da][i % 4], 0.9, z);
    for (let i = 0; i < 3; i++) for (const [dx, dz, a, b] of [[0, -1, 2.1, 0.08], [0, 1, 2.1, 0.08], [-1, 0, 0.08, 2.1], [1, 0, 0.08, 2.1], [0, 0, 2, 0.04], [0, 0, 0.04, 2]]) mesh(G.box, mat(0xffffff), -6 + i * 6 + dx, 0.12, dz, a, 0.08, b, g);
    const f = O.fish(g, 16); S.update = swim(f, 0, 0, 5, 2.5, 0.35);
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
