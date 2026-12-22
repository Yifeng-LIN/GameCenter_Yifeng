// Décors des problèmes de la Forêt et du Monde sous-marin (et ce qui change quand on les résout)
import * as THREE from '../lib/three.module.js';
import { mat, mesh, G, zoneMat } from './world.js';
import { place, batch, tinted } from './gfx/flora.js';

const K = (g, name, x, y, z, o) => place(name, g, x, y, z, o);

function addCol(W, S, lx, lz, r) {
  const v = new THREE.Vector3(lx, 0, lz).applyAxisAngle(new THREE.Vector3(0, 1, 0), S.ang).add(S.propC);
  W.colliders.push({ x: v.x, z: v.z, r });
}
// tache de sol (boue, terre brûlée, herbe sèche) aux bords irréguliers
export function patch(g, m, x, z, rx, rz, y = 0.05) {
  const sh = new THREE.Shape(); for (let i = 0; i <= 40; i++) { const a = i / 40 * Math.PI * 2, k = 0.86 + 0.09 * Math.sin(a * 3 + x) + 0.06 * Math.sin(a * 7 + z); sh[i ? 'lineTo' : 'moveTo'](Math.cos(a) * rx * k, Math.sin(a) * rz * k); }
  const o = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.04, bevelEnabled: true, bevelSize: 0.35, bevelThickness: 0.05, bevelSegments: 2 }), m); o.rotation.x = -Math.PI / 2; o.position.set(x, y - 0.03, z); o.receiveShadow = true; g.add(o); return o;
}

export const FOREST_BUILD = [
  // fo1 : parcelle d’arbres, certains malades (jaunes) → redeviennent verts
  (S, g, scene, W) => {
    const z = 'f_sample';
    const sickM = zoneMat(z, tinted('feuille', 0xd8b03a), 0xd8b03a, 0xa9b886), okM = tinted('feuille', 0xa9b886);
    for (let i = 0; i < 5; i++) for (let j = 0; j < 4; j++) { const sick = (i * 4 + j) % 5 === 2, x = -8 + i * 4 + Math.sin(i * 7 + j) * 0.5, zz = -6 + j * 4 + Math.cos(i + j * 5) * 0.5; K(g, ['chene1', 'bouleau', 'chene2'][(i + j) % 3], x, 0, zz, { s: 0.42 + ((i * 3 + j) % 4) * 0.03, ry: i * 2 + j, mats: sick ? { feuille: sickM } : { feuille: okM } }); addCol(W, S, x, zz, 0.6); }
    K(g, 'cabane', 13.5, 0, -1, { ry: -0.5 }); addCol(W, S, 13.5, -1, 4.6);
    const lens = new THREE.Group(); lens.position.set(5, 3, 7); g.add(lens);
    mesh(G.tor, mat(0x795548, z), 0, 0, 0, 1.2, 1.2, 1.2, lens); mesh(G.cyl, new THREE.MeshPhysicalMaterial({ color: 0xbfe9ff, transmission: 0.7, transparent: true, opacity: 0.5, roughness: 0.05 }), 0, 0, 0, 1.1, 0.06, 1.1, lens).rotation.x = Math.PI / 2;
    mesh(G.cyl, mat(0x795548, z), 0, -1.9, 0, 0.15, 2.4, 0.15, lens);
    S.update = (dt, t) => { lens.rotation.y = Math.sin(t * 0.8) * 0.6; lens.position.y = 3 + Math.sin(t * 1.6) * 0.2; };
  },
  // fo2 : boue avec empreintes + caméra sur un piquet
  (S, g, scene, W) => {
    const z = 'f_tracks';
    patch(g, mat(0x5a3f2c, z, { rough: 0.42 }), 0, 0, 9.4, 6.2);
    const pr = mat(0x3e2723, z);
    for (let i = 0; i < 12; i++) { const x = -7 + i * 1.3, zz = Math.sin(i * 1.7) * 2.5; mesh(G.sph, pr, x, 0.12, zz, 0.32, 0.05, 0.4, g); for (let k = 0; k < 4; k++) mesh(G.sph, pr, x - 0.3 + k * 0.2, 0.12, zz + 0.45, 0.09, 0.04, 0.1, g); }
    K(g, 'poteau', 8, 0, -4, { s: 1.15 }); const cam = K(g, 'camera', 8, 4.05, -4);
    const led = mesh(G.sph, mat(0xff1744, z, { emissive: 0xff1744, ei: 1.5 }), 0.36, 0.2, 0.4, 0.06, 0.06, 0.06, cam);
    K(g, 'tronc', 4, 0, -5.5, { ry: 0.4 }); K(g, 'fougere', 6, 0, -6); K(g, 'roche3', -5, 0, -6.4, { s: 0.8 });
    addCol(W, S, 8, -4, 0.6);
    // panneau des 4 animaux
    mesh(G.box, mat(0xd7ccc8, z), -9, 2, -5, 0.2, 2.4, 4, g); mesh(G.cyl, mat(0x6d4c41, z), -9, 1, -6.5, 0.12, 2, 0.12, g); mesh(G.cyl, mat(0x6d4c41, z), -9, 1, -3.5, 0.12, 2, 0.12, g);
    addCol(W, S, -9, -5, 1.5);
    S.update = (dt, t, solved) => { cam.rotation.y = Math.sin(t * 0.6) * 0.8; led.visible = solved ? Math.sin(t * 6) > 0 : true; };
  },
  // fo3 : tour de guet + seau + zone d’herbe sèche
  (S, g, scene, W) => {
    const z = 'f_fire';
    K(g, 'tour', 0, 0, 0); addCol(W, S, 0, 0, 2.9);
    patch(g, mat(0xb99a48, z, { from: 0xa8842f }), -9, 4, 5.4, 5); for (const [x, zz] of [[-12, 1], [-6, 0.5], [-13, 6]]) K(g, 'souche', x, 0, zz, { s: 0.6, ry: x });
    const flames = [];
    for (let i = 0; i < 6; i++) { const f = mesh(G.cone, mat(0xff6d00, null, { emissive: 0xff3d00, ei: 2 }), -9 + Math.cos(i) * 2.5, 0.8, 4 + Math.sin(i * 2) * 2.5, 0.35, 1.4, 0.35, g); f.castShadow = false; flames.push(f); }
    // seaux et extincteur
    for (let i = 0; i < 3; i++) K(g, 'tonneau', 5 + i * 1.25, 0, 5 + (i % 2) * 0.4, { s: 0.85, ry: i, mats: { bois: tinted('bois', 0xc4382c) } });
    S.update = (dt, t, solved) => { flames.forEach((f, i) => { f.visible = !solved; f.scale.y = 1.2 + Math.sin(t * 9 + i * 2) * 0.4; }); };
  },
  // fo4 : piège photo sur un arbre + écran avec scores
  (S, g, scene, W) => {
    const z = 'f_camera';
    K(g, 'chene1', 0, 0, 0, { s: 0.85, mats: { feuille: tinted('feuille', 0xa9b886) } }); addCol(W, S, 0, 0, 1); K(g, 'camera', 0, 2.5, 0.85);
    const flash = mesh(G.sph, mat(0xffffff, null, { emissive: 0xffffff, ei: 3 }), 0, 2.75, 1.3, 0.12, 0.12, 0.05, g); flash.castShadow = false;
    // écran
    const c = document.createElement('canvas'); c.width = 256; c.height = 160; const x = c.getContext('2d');
    x.fillStyle = '#0b1a0b'; x.fillRect(0, 0, 256, 160); x.font = 'bold 30px sans-serif'; x.fillStyle = '#9cff9c'; x.fillText('🐺 93  🐕 66', 18, 60); x.fillText('🦊 54  🐇 9', 18, 120);
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(4, 2.5), new THREE.MeshStandardMaterial({ map: tex, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.6 }));
    scr.position.set(7, 2.6, 0); g.add(scr);
    mesh(G.box, mat(0x37474f, z), 7, 2.6, -0.08, 4.3, 2.8, 0.1, g); mesh(G.cyl, mat(0x37474f, z), 7, 0.6, -0.1, 0.12, 1.3, 0.12, g);
    addCol(W, S, 7, 0, 1.4);
    // mouton et berger au loin
    for (let i = 0; i < 4; i++) K(g, 'mouton', -8 + i * 2.1, 0, 5 + (i % 2) * 1.4, { ry: i * 1.3 });
    S.update = (dt, t) => { flash.visible = (t % 3) < 0.12; };
  },
  // fo5 : pépinière de jeunes arbres variés ; terre brûlée qui reverdit
  (S, g, scene, W) => {
    const z = 'f_seeds';
    patch(g, mat(0x4d6b2c, z, { from: 0x2b2420 }), 0, 0, 10.5, 8);
    const saps = [], jeune = tinted('feuille', 0xc4d49a);
    for (let i = 0; i < 10; i++) {
      const x = -7 + (i % 5) * 3.5, zz = -2.5 + Math.floor(i / 5) * 5;
      const sp = new THREE.Group(); sp.position.set(x, 0, zz); g.add(sp);
      K(sp, ['sapin2', 'chene2', 'bouleau'][i % 3], 0, 0, 0, { s: 0.26, ry: i, mats: { feuille: jeune } });
      sp.scale.setScalar(0.3); saps.push(sp);
    }
    // brouette de graines
    K(g, 'brouette', 11, 0, 2, { ry: 0.3 }); K(g, 'panier', 9.6, 0, 3.6); batch('pousse', g, [0, 1, 2, 3, 4].map((i) => ({ x: 9.6 + Math.cos(i * 1.3) * 0.35, y: 0.4, z: 3.6 + Math.sin(i * 1.3) * 0.35, s: 0.9, ry: i })));
    addCol(W, S, 11, 2, 1.4);
    let grow = 0;
    S.solve = () => { grow = 0.001; };
    S.update = (dt, t, solved) => { if (solved && grow < 1) { grow = Math.min(1, grow + dt * 0.25); saps.forEach((s) => s.scale.setScalar(0.3 + grow * 1.1)); } saps.forEach((s, i) => (s.rotation.z = Math.sin(t * 1.5 + i) * 0.05)); };
  },
];

// bulle d’habitation : verre + anneau et nervures
export function dome(g, x, z, r) { const o = new THREE.Group(); o.position.set(x, 0, z); g.add(o); K(o, 'bulle', 0, 0, 0, { s: r }); K(o, 'doverre', 0, 0.02, 0, { s: r * 0.99 }).traverse((m) => { m.castShadow = false; }); return o; }

export const OCEAN_BUILD = [
  // oc1 : récif blanchi → reprend ses couleurs + thermomètre géant
  (S, g, scene, W) => {
    const z = 'o_coral';
    const cols = [0xff6f61, 0xba68c8, 0xffd54f, 0x4dd0e1, 0xf06292];
    for (let i = 0; i < 16; i++) { const a = i * 0.9, r = 2.4 + (i % 4) * 1.9; K(g, ['corail1', 'corail3', 'corail4', 'anemone', 'corail2'][i % 5], Math.cos(a) * r, 0, Math.sin(a) * r * 0.75, { s: 1 + (i % 3) * 0.35, ry: i * 2, mats: { corail: zoneMat(z, tinted('corail', 0xffffff), 0xf6f2e8, cols[i % 5]) } }); }
    K(g, 'roche3', 0, 0, 0, { s: 1.6 });
    addCol(W, S, 0, 0, 5);
    const th = new THREE.Group(); th.position.set(10, 0, -2); g.add(th);
    K(th, 'thermometre', 0, 0, 0);
    const liquid = mesh(G.cyl, mat(0xe53935, null, { emissive: 0xb71c1c, ei: 0.6 }), 0, 3, 0.02, 0.13, 4.2, 0.13, th); void th;
    addCol(W, S, 10, -2, 1);
    // parasols d’ombre (apparaissent quand c’est résolu)
    let lv = 1; const shades = new THREE.Group(); shades.visible = false; g.add(shades);
    for (const [x, zz] of [[-4, 4], [4, 4]]) { mesh(G.cyl, mat(0xeceff1), x, 3, zz, 0.12, 6, 0.12, shades); for (let k = 0; k < 8; k++) { const o = new THREE.Mesh(new THREE.ConeGeometry(3.6, 1.1, 3, 1, true, k * Math.PI / 4, Math.PI / 4), mat(k % 2 ? 0xf5f5f0 : 0x2f7fd0, null, { side: THREE.DoubleSide })); o.position.set(x, 6.2, zz); o.castShadow = true; shades.add(o); } }
    S.solve = () => { shades.visible = true; };
    S.update = (dt, t, solved) => { const h = solved ? 0.55 : 1; lv += (h - lv) * Math.min(1, dt); liquid.scale.y = 4.6 * lv; liquid.position.y = 1.15 + 2.3 * lv; };
  },
  // oc2 : robot plongeur + tas de plastique qui disparaît
  (S, g, scene, W) => {
    const z = 'o_robot';
    const robot = new THREE.Group(); robot.position.set(0, 3, 0); g.add(robot);
    K(robot, 'plongeur', 0, 0, 0);
    const junk = [];
    const jc = [0xe53935, 0x1e88e5, 0xfdd835, 0x43a047, 0xffffff];
    for (let i = 0; i < 16; i++) { const n = ['bouteille', 'sac', 'bouteille', 'casier'][i % 4], j = K(g, n, -6 + Math.random() * 12, 0.15, -5 + Math.random() * 10, { s: 0.8 + Math.random() * 0.4, mats: n === 'bouteille' ? { boisp: tinted('boisp', jc[i % 5]) } : {} }); j.rotation.set(n === 'bouteille' ? 1.4 : 0.1, Math.random() * 6, 0); junk.push(j); }
    // bac de récupération
    for (const d of [-1.2, 1.2]) K(g, 'bac', 9, 0, d, { ry: -1.57, mats: { boisp: tinted('boisp', d < 0 ? 0x2e7d32 : 0xf2c21f) } }); addCol(W, S, 9, 0, 2);
    let left = 1;
    S.update = (dt, t, solved) => {
      robot.position.set(Math.sin(t * 0.4) * 5, 3 + Math.sin(t * 1.3) * 0.5, Math.cos(t * 0.3) * 3);
      robot.rotation.y = Math.cos(t * 0.4) * 1.2; robot.rotation.x = Math.sin(t * 1.1) * 0.08;
      if (solved && left > 0) { left = Math.max(0, left - dt * 0.3); junk.forEach((j, i) => { j.visible = i / junk.length < left; }); }
    };
  },
  // oc3 : tortues qui nagent en rond, bouée de la gardienne
  (S, g, scene, W) => {
    const z = 'o_turtles';
    const turtles = [];
    for (let i = 0; i < 7; i++) {
      const tg = new THREE.Group(); g.add(tg);
      K(tg, 'tortue', 0, 0, 0, { s: 0.75 + (i % 3) * 0.12 });
      if (i % 3 === 0) mesh(G.sph, mat(0xffeb3b, null, { emissive: 0xffeb3b, ei: 0.8 }), 0.3, 0.45, -0.2, 0.18, 0.1, 0.18, tg);
      turtles.push(tg);
    }
    K(g, 'bouee', -9, 0, 4, { mats: { boisp: tinted('boisp', 0xff5722) } }); K(g, 'ecran', 9, 0, -3, { ry: -0.5 }); addCol(W, S, 9, -3, 1.4); void z;
    S.update = (dt, t) => { turtles.forEach((tg, i) => { const a = t * 0.25 + i * 0.9; const r = 5 + (i % 3) * 1.5; tg.position.set(Math.cos(a) * r, 2 + (i % 3) * 1.4 + Math.sin(t + i) * 0.3, Math.sin(a) * r); tg.rotation.y = -a; tg.rotation.z = Math.sin(t * 2 + i) * 0.1; }); };
  },
  // oc4 : laboratoire bulle avec microscope + herbier d’algues et hippocampes
  (S, g, scene, W) => {
    const z = 'o_edna';
    dome(g, 6, 0, 4); K(g, 'table', 6, 0.35, 0); K(g, 'microscope', 5.4, 1.95, 0, { s: 0.75 }); K(g, 'fioles', 6.9, 1.95, 0.1, { s: 0.75 }); K(g, 'ecran', 6, 0.35, -2.2, { s: 0.7 });
    addCol(W, S, 6, 0, 4.2);
    batch('zostere', g, Array.from({ length: 34 }, (_, i) => ({ x: -6.5 + Math.random() * 7, z: -4 + Math.random() * 8, y: 0, s: 1.1 + Math.random() * 0.8, ry: i })), { mats: { algue2: zoneMat(z, tinted('algue2', 0xc9c6a0), 0xc9c6a0, 0xffffff) }, cast: false });
    // hippocampes
    const hs = [];
    for (let i = 0; i < 3; i++) hs.push(K(g, 'hippocampe', 0, 0, 0, { s: 0.75 + i * 0.12, mats: { peau: tinted('peau', [0xffffff, 0xffb8a0, 0xd8e6ff][i]) } }));
    // panneau réserve (apparaît)
    const sign = new THREE.Group(); sign.visible = false; g.add(sign);
    mesh(G.cyl, mat(0x8d6e63), -9, 1.5, 0, 0.12, 3, 0.12, sign); mesh(G.box, mat(0x2e7d32), -9, 3, 0, 0.15, 1.2, 2.6, sign);
    S.solve = () => { sign.visible = true; };
    S.update = (dt, t) => hs.forEach((h, i) => { h.position.set(-3 + i * 1.6, 2 + Math.sin(t * 1.2 + i) * 0.4, Math.cos(t * 0.5 + i) * 2); h.rotation.y = t * 0.3 + i; });
  },
  // oc5 : bateau de pêche (coque vue d’en dessous… on la pose au fond comme épave-musée) + filet + poissons
  (S, g, scene, W) => {
    const z = 'o_fish';
    void z; K(g, 'epave', 0, 0, 0, { s: 0.85 });
    addCol(W, S, 0, 0, 3.4); addCol(W, S, 0, 3.4, 2.4); addCol(W, S, 0, -3.4, 2.4); K(g, 'casier', 4.4, 0, 3, { ry: 0.5 }); K(g, 'casier', 4.8, 0, -2.4, { ry: 1.2 });
    // filet
    const net = mesh(G.sph, new THREE.MeshStandardMaterial({ color: 0xffffff, wireframe: true, transparent: true, opacity: 0.4 }), 8, 3, 2, 2.6, 2.2, 2.6, g); net.castShadow = false;
    // compteur de poissons : piliers de poissons
    const fish = [];
    for (let i = 0; i < 24; i++) { fish.push(K(g, 'poisson' + (1 + i % 3), 0, 0, 0, { s: 0.8 })); }
    S.update = (dt, t, solved) => { const n = solved ? 24 : 10; fish.forEach((f, i) => { f.visible = i < n; const a = t * 0.6 + i * 0.6; f.position.set(-8 + Math.cos(a) * (2 + (i % 4)), 2 + (i % 5) * 0.6, Math.sin(a) * (2 + (i % 4))); f.rotation.y = -a; }); net.rotation.y = t * 0.2; };
  },
];
