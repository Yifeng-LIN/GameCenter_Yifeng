// Décors des problèmes de la Forêt et du Monde sous-marin (et ce qui change quand on les résout)
import * as THREE from '../lib/three.module.js';
import { mat, mesh, G } from './world.js';

function addCol(W, S, lx, lz, r) {
  const v = new THREE.Vector3(lx, 0, lz).applyAxisAngle(new THREE.Vector3(0, 1, 0), S.ang).add(S.propC);
  W.colliders.push({ x: v.x, z: v.z, r });
}
const tree = (g, x, z, s, leaf, z2) => { mesh(G.cyl, mat(0x6d4c33, z2), x, 1.6 * s, z, 0.3 * s, 3.2 * s, 0.3 * s, g); return mesh(G.sph, leaf, x, 4 * s, z, 1.8 * s, 2 * s, 1.8 * s, g); };

export const FOREST_BUILD = [
  // fo1 : parcelle d’arbres, certains malades (jaunes) → redeviennent verts
  (S, g, scene, W) => {
    const z = 'f_sample';
    const sickM = mat(0xc9a227, z, { from: 0xa08a3a }), okM = mat(0x3f9b4a, z);
    const leaves = [];
    for (let i = 0; i < 5; i++) for (let j = 0; j < 4; j++) { const sick = (i * 4 + j) % 5 === 2; leaves.push([tree(g, -8 + i * 4, -6 + j * 4, 0.6, sick ? sickM : okM, z), sick]); addCol(W, S, -8 + i * 4, -6 + j * 4, 0.6); }
    // cabane de la garde forestière + loupe géante
    mesh(G.rbox, mat(0x8d6e63, z), 12, 1.8, 0, 5, 3.6, 4, g); mesh(G.cone4, mat(0x4e342e, z), 12, 4.6, 0, 4, 2, 3.4, g).rotation.y = Math.PI / 4;
    addCol(W, S, 12, 0, 3);
    const lens = new THREE.Group(); lens.position.set(5, 3, 7); g.add(lens);
    mesh(G.tor, mat(0x795548, z), 0, 0, 0, 1.2, 1.2, 1.2, lens); mesh(G.cyl, new THREE.MeshPhysicalMaterial({ color: 0xbfe9ff, transmission: 0.7, transparent: true, opacity: 0.5, roughness: 0.05 }), 0, 0, 0, 1.1, 0.06, 1.1, lens).rotation.x = Math.PI / 2;
    mesh(G.cyl, mat(0x795548, z), 0, -1.9, 0, 0.15, 2.4, 0.15, lens);
    S.solve = () => { leaves.forEach(([l, sick]) => { if (sick) l.material = okM; }); };
    S.update = (dt, t) => { lens.rotation.y = Math.sin(t * 0.8) * 0.6; lens.position.y = 3 + Math.sin(t * 1.6) * 0.2; };
  },
  // fo2 : boue avec empreintes + caméra sur un piquet
  (S, g, scene, W) => {
    const z = 'f_tracks';
    const mud = mesh(G.cyl, mat(0x6d4c41, z, { rough: 0.6 }), 0, 0.06, 0, 9, 0.12, 6, g); mud.receiveShadow = true;
    const pr = mat(0x3e2723, z);
    for (let i = 0; i < 12; i++) { const x = -7 + i * 1.3, zz = Math.sin(i * 1.7) * 2.5; mesh(G.sph, pr, x, 0.12, zz, 0.32, 0.05, 0.4, g); for (let k = 0; k < 4; k++) mesh(G.sph, pr, x - 0.3 + k * 0.2, 0.12, zz + 0.45, 0.09, 0.04, 0.1, g); }
    mesh(G.cyl, mat(0x8d6e63, z), 8, 2, -4, 0.18, 4, 0.18, g);
    const cam = new THREE.Group(); cam.position.set(8, 4.2, -4); g.add(cam);
    mesh(G.rbox, mat(0x33691e, z), 0, 0, 0, 1.2, 0.9, 0.8, cam); mesh(G.cyl, mat(0x212121, z), 0, 0, 0.5, 0.28, 0.3, 0.28, cam).rotation.x = Math.PI / 2;
    const led = mesh(G.sph, mat(0xff1744, z, { emissive: 0xff1744, ei: 1.5 }), 0.4, 0.3, 0.42, 0.07, 0.07, 0.07, cam);
    addCol(W, S, 8, -4, 0.6);
    // panneau des 4 animaux
    mesh(G.box, mat(0xd7ccc8, z), -9, 2, -5, 0.2, 2.4, 4, g); mesh(G.cyl, mat(0x6d4c41, z), -9, 1, -6.5, 0.12, 2, 0.12, g); mesh(G.cyl, mat(0x6d4c41, z), -9, 1, -3.5, 0.12, 2, 0.12, g);
    addCol(W, S, -9, -5, 1.5);
    S.update = (dt, t, solved) => { cam.rotation.y = Math.sin(t * 0.6) * 0.8; led.visible = solved ? Math.sin(t * 6) > 0 : true; };
  },
  // fo3 : tour de guet + seau + zone d’herbe sèche
  (S, g, scene, W) => {
    const z = 'f_fire';
    const wood = mat(0x8d6e63, z);
    for (const [x, zz] of [[-1.5, -1.5], [1.5, -1.5], [-1.5, 1.5], [1.5, 1.5]]) mesh(G.cyl, wood, x, 5, zz, 0.2, 10, 0.2, g);
    mesh(G.box, wood, 0, 10, 0, 4.4, 0.3, 4.4, g); mesh(G.box, mat(0xffffff, z), 0, 11, 0, 4.4, 1.4, 0.1, g).position.z = 2.2;
    const roof = mesh(G.cone4, mat(0xc62828, z), 0, 13, 0, 3.6, 2.4, 3.6, g); roof.rotation.y = Math.PI / 4;
    addCol(W, S, 0, 0, 2.6);
    const dry = mesh(G.cyl, mat(0xd4b85a, z, { from: 0xb8963a }), -9, 0.05, 4, 5, 0.1, 5, g); dry.receiveShadow = true;
    const flames = [];
    for (let i = 0; i < 6; i++) { const f = mesh(G.cone, mat(0xff6d00, null, { emissive: 0xff3d00, ei: 2 }), -9 + Math.cos(i) * 2.5, 0.8, 4 + Math.sin(i * 2) * 2.5, 0.35, 1.4, 0.35, g); f.castShadow = false; flames.push(f); }
    // seaux et extincteur
    for (let i = 0; i < 3; i++) mesh(G.cyl, mat(0xd32f2f, z), 5 + i * 1.1, 0.5, 5, 0.4, 1, 0.4, g);
    S.update = (dt, t, solved) => { flames.forEach((f, i) => { f.visible = !solved; f.scale.y = 1.2 + Math.sin(t * 9 + i * 2) * 0.4; }); };
  },
  // fo4 : piège photo sur un arbre + écran avec scores
  (S, g, scene, W) => {
    const z = 'f_camera';
    tree(g, 0, 0, 1, mat(0x2e7d32, z), z); addCol(W, S, 0, 0, 1);
    const cam = mesh(G.rbox, mat(0x4e5d3a, z), 0, 2.5, 0.6, 0.9, 1.2, 0.6, g);
    mesh(G.cyl, mat(0x111111, z), 0, 2.7, 0.95, 0.22, 0.2, 0.22, g).rotation.x = Math.PI / 2;
    const flash = mesh(G.sph, mat(0xffffff, null, { emissive: 0xffffff, ei: 3 }), 0, 2.2, 0.95, 0.12, 0.12, 0.05, g); flash.castShadow = false;
    // écran
    const c = document.createElement('canvas'); c.width = 256; c.height = 160; const x = c.getContext('2d');
    x.fillStyle = '#0b1a0b'; x.fillRect(0, 0, 256, 160); x.font = 'bold 30px sans-serif'; x.fillStyle = '#9cff9c'; x.fillText('🐺 93  🐕 66', 18, 60); x.fillText('🦊 54  🐇 9', 18, 120);
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(4, 2.5), new THREE.MeshStandardMaterial({ map: tex, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.6 }));
    scr.position.set(7, 2.6, 0); g.add(scr);
    mesh(G.box, mat(0x37474f, z), 7, 2.6, -0.08, 4.3, 2.8, 0.1, g); mesh(G.cyl, mat(0x37474f, z), 7, 0.6, -0.1, 0.12, 1.3, 0.12, g);
    addCol(W, S, 7, 0, 1.4);
    // mouton et berger au loin
    for (let i = 0; i < 4; i++) { const sh = mesh(G.sph, mat(0xf5f5f5, z), -7 + i * 1.8, 0.8, 5 + (i % 2), 0.8, 0.6, 1, g); mesh(G.sph, mat(0x424242, z), -7 + i * 1.8, 1, 5.9 + (i % 2), 0.35, 0.35, 0.35, g); void sh; }
    S.update = (dt, t) => { flash.visible = (t % 3) < 0.12; void cam; };
  },
  // fo5 : pépinière de jeunes arbres variés ; terre brûlée qui reverdit
  (S, g, scene, W) => {
    const z = 'f_seeds';
    const burnt = mesh(G.cyl, mat(0x5d8a3a, z, { from: 0x2b2420 }), 0, 0.05, 0, 10, 0.1, 8, g); burnt.receiveShadow = true;
    const saps = [];
    const kinds = [[0x2e7d32, 'cone'], [0x66bb6a, 'sph'], [0xd4a017, 'sph']];
    for (let i = 0; i < 10; i++) {
      const [col, k] = kinds[i % 3]; const x = -7 + (i % 5) * 3.5, zz = -2.5 + Math.floor(i / 5) * 5;
      const sp = new THREE.Group(); sp.position.set(x, 0, zz); g.add(sp);
      mesh(G.cyl, mat(0x6d4c33, z), 0, 0.6, 0, 0.1, 1.2, 0.1, sp);
      if (k === 'cone') mesh(G.cone, mat(col, z), 0, 1.6, 0, 0.6, 1.6, 0.6, sp); else mesh(G.sph, mat(col, z), 0, 1.5, 0, 0.6, 0.6, 0.6, sp);
      sp.scale.setScalar(0.3); saps.push(sp);
    }
    // brouette de graines
    mesh(G.box, mat(0xb71c1c, z), 11, 1, 2, 2, 0.8, 1.4, g); mesh(G.cyl, mat(0x212121, z), 12.2, 0.4, 2, 0.4, 0.2, 0.4, g).rotation.x = Math.PI / 2;
    for (let i = 0; i < 6; i++) mesh(G.sph, mat([0x8d6e63, 0xffb300, 0x6d4c41][i % 3], z), 10.4 + (i % 3) * 0.5, 1.5, 1.7 + Math.floor(i / 3) * 0.5, 0.2, 0.2, 0.2, g);
    addCol(W, S, 11, 2, 1.4);
    let grow = 0;
    S.solve = () => { grow = 0.001; };
    S.update = (dt, t, solved) => { if (solved && grow < 1) { grow = Math.min(1, grow + dt * 0.25); saps.forEach((s) => s.scale.setScalar(0.3 + grow * 1.1)); } saps.forEach((s, i) => (s.rotation.z = Math.sin(t * 1.5 + i) * 0.05)); };
  },
];

export const OCEAN_BUILD = [
  // oc1 : récif blanchi → reprend ses couleurs + thermomètre géant
  (S, g, scene, W) => {
    const z = 'o_coral';
    const cols = [0xff6f61, 0xba68c8, 0xffd54f, 0x4dd0e1, 0xf06292];
    for (let i = 0; i < 14; i++) {
      const a = i * 0.9, r = 3 + (i % 4) * 2;
      const c = mat(cols[i % 5], z, { from: 0xf4f1ea });
      mesh(G.sph, c, Math.cos(a) * r, 0.4, Math.sin(a) * r * 0.7, 0.9 + (i % 3) * 0.3, 0.7, 0.9, g);
      mesh(G.cyl, c, Math.cos(a) * r + 0.6, 1.2, Math.sin(a) * r * 0.7, 0.15, 1.6, 0.15, g);
    }
    addCol(W, S, 0, 0, 5);
    const th = new THREE.Group(); th.position.set(10, 0, -2); g.add(th);
    mesh(G.cyl, new THREE.MeshPhysicalMaterial({ color: 0xffffff, transmission: 0.5, transparent: true, opacity: 0.6 }), 0, 4, 0, 0.5, 7, 0.5, th);
    const liquid = mesh(G.cyl, mat(0xe53935, null, { emissive: 0xb71c1c, ei: 0.6 }), 0, 2.5, 0, 0.32, 4, 0.32, th);
    mesh(G.sph, mat(0xe53935, null, { emissive: 0xb71c1c, ei: 0.6 }), 0, 0.6, 0, 0.75, 0.75, 0.75, th);
    addCol(W, S, 10, -2, 1);
    // parasols d’ombre (apparaissent quand c’est résolu)
    const shades = new THREE.Group(); shades.visible = false; g.add(shades);
    for (const [x, zz] of [[-4, 4], [4, 4]]) { mesh(G.cyl, mat(0xeceff1), x, 3, zz, 0.12, 6, 0.12, shades); mesh(G.cone, mat(0x1e88e5), x, 6.2, zz, 4, 1, 4, shades); }
    S.solve = () => { shades.visible = true; };
    S.update = (dt, t, solved) => { const h = solved ? 0.55 : 1; liquid.scale.y += (h - liquid.scale.y) * Math.min(1, dt); liquid.position.y = 0.5 + 2 * liquid.scale.y; };
  },
  // oc2 : robot plongeur + tas de plastique qui disparaît
  (S, g, scene, W) => {
    const z = 'o_robot';
    const robot = new THREE.Group(); robot.position.set(0, 3, 0); g.add(robot);
    const rm = mat(0xffb300, z, { metal: 0.4, rough: 0.35 });
    mesh(G.rbox, rm, 0, 0, 0, 2.6, 1.4, 3.4, robot);
    for (const s of [-1, 1]) mesh(G.cyl, mat(0x37474f, z), s * 1.6, 0, -0.8, 0.45, 1, 0.45, robot).rotation.x = Math.PI / 2;
    const eye = mesh(G.sph, mat(0x00e5ff, null, { emissive: 0x00e5ff, ei: 2 }), 0, 0.2, 1.75, 0.35, 0.35, 0.15, robot);
    const claw = mesh(G.box, mat(0x90a4ae, z), 0, -1, 1.4, 0.3, 1, 0.3, robot);
    const junk = [];
    const jc = [0xe53935, 0x1e88e5, 0xfdd835, 0x43a047, 0xffffff];
    for (let i = 0; i < 16; i++) { const j = mesh(i % 2 ? G.cyl : G.box, mat(jc[i % 5], z), -6 + Math.random() * 12, 0.3, -5 + Math.random() * 10, 0.5 + Math.random() * 0.5, 0.3, 0.8, g); j.rotation.set(Math.random(), Math.random() * 3, Math.random()); junk.push(j); }
    // bac de récupération
    mesh(G.box, mat(0x2e7d32, z), 9, 1, 0, 3, 2, 3, g); addCol(W, S, 9, 0, 2);
    let left = 1;
    S.update = (dt, t, solved) => {
      robot.position.set(Math.sin(t * 0.4) * 5, 3 + Math.sin(t * 1.3) * 0.5, Math.cos(t * 0.3) * 3);
      robot.rotation.y = Math.cos(t * 0.4) * 1.2; claw.rotation.x = Math.sin(t * 3) * 0.3;
      if (solved && left > 0) { left = Math.max(0, left - dt * 0.3); junk.forEach((j, i) => { j.visible = i / junk.length < left; }); }
      eye.material.emissiveIntensity = 1.5 + Math.sin(t * 5) * 0.5;
    };
  },
  // oc3 : tortues qui nagent en rond, bouée de la gardienne
  (S, g, scene, W) => {
    const z = 'o_turtles';
    const turtles = [];
    for (let i = 0; i < 7; i++) {
      const tg = new THREE.Group(); g.add(tg);
      mesh(G.sph, mat(0x6d8b3a, z), 0, 0, 0, 1.1, 0.45, 1.3, tg); mesh(G.sph, mat(0x8bc34a, z), 0, 0, 1.4, 0.4, 0.35, 0.45, tg);
      for (const s of [-1, 1]) for (const dz of [-0.7, 0.7]) mesh(G.sph, mat(0x8bc34a, z), s * 1.1, -0.1, dz, 0.6, 0.12, 0.3, tg);
      if (i % 3 === 0) mesh(G.sph, mat(0xffeb3b, null, { emissive: 0xffeb3b, ei: 0.8 }), 0.3, 0.45, -0.2, 0.18, 0.1, 0.18, tg);
      turtles.push(tg);
    }
    const buoy = mesh(G.tor, mat(0xff5722, z), -9, 0.5, 4, 1.2, 1.2, 1.2, g); buoy.rotation.x = Math.PI / 2;
    mesh(G.box, mat(0xeceff1, z), 9, 1.2, -3, 2.4, 2.4, 0.2, g); addCol(W, S, 9, -3, 1.4);
    S.update = (dt, t) => { turtles.forEach((tg, i) => { const a = t * 0.25 + i * 0.9; const r = 5 + (i % 3) * 1.5; tg.position.set(Math.cos(a) * r, 2 + (i % 3) * 1.4 + Math.sin(t + i) * 0.3, Math.sin(a) * r); tg.rotation.y = -a; tg.rotation.z = Math.sin(t * 2 + i) * 0.1; }); };
  },
  // oc4 : laboratoire bulle avec microscope + herbier d’algues et hippocampes
  (S, g, scene, W) => {
    const z = 'o_edna';
    mesh(G.sph, new THREE.MeshPhysicalMaterial({ color: 0xd8f6ff, transmission: 0.6, transparent: true, opacity: 0.35, roughness: 0.05, side: THREE.DoubleSide }), 6, 0, 0, 4, 4, 4, g).castShadow = false;
    mesh(G.cyl, mat(0x78909c, z, { metal: 0.6 }), 6, 0.2, 0, 4.1, 0.4, 4.1, g);
    mesh(G.box, mat(0xeceff1, z), 6, 1.1, 0, 2.6, 0.2, 1.2, g); mesh(G.cyl, mat(0x546e7a, z), 6, 1.8, 0, 0.12, 1.4, 0.12, g); mesh(G.cyl, mat(0x263238, z), 6, 2.4, 0.2, 0.18, 0.7, 0.18, g).rotation.x = 0.6;
    for (let i = 0; i < 4; i++) mesh(G.cyl, mat([0xef5350, 0x42a5f5, 0x66bb6a, 0xffca28][i], null, { emissive: [0xef5350, 0x42a5f5, 0x66bb6a, 0xffca28][i], ei: 0.6 }), 5 + i * 0.5, 1.5, -0.4, 0.1, 0.6, 0.1, g);
    addCol(W, S, 6, 0, 4.2);
    // herbier
    const grassM = mat(0x7cb342, z);
    for (let i = 0; i < 30; i++) mesh(G.box, grassM, -6 + Math.random() * 6, 0.9, -4 + Math.random() * 8, 0.12, 1.8 + Math.random(), 0.05, g).rotation.y = Math.random() * 3;
    // hippocampes
    const hs = [];
    for (let i = 0; i < 3; i++) { const h = new THREE.Group(); g.add(h); const hm = mat([0xffb300, 0xff7043, 0xffd54f][i], z); mesh(G.sph, hm, 0, 0, 0, 0.3, 0.55, 0.3, h); mesh(G.sph, hm, 0, 0.6, 0.15, 0.25, 0.22, 0.32, h); mesh(G.cyl, hm, 0, 0.55, 0.45, 0.06, 0.35, 0.06, h).rotation.x = Math.PI / 2; mesh(G.tor, hm, 0, -0.6, -0.1, 0.18, 0.18, 0.18, h); hs.push(h); }
    // panneau réserve (apparaît)
    const sign = new THREE.Group(); sign.visible = false; g.add(sign);
    mesh(G.cyl, mat(0x8d6e63), -9, 1.5, 0, 0.12, 3, 0.12, sign); mesh(G.box, mat(0x2e7d32), -9, 3, 0, 0.15, 1.2, 2.6, sign);
    S.solve = () => { sign.visible = true; };
    S.update = (dt, t) => hs.forEach((h, i) => { h.position.set(-3 + i * 1.6, 2 + Math.sin(t * 1.2 + i) * 0.4, Math.cos(t * 0.5 + i) * 2); h.rotation.y = t * 0.3 + i; });
  },
  // oc5 : bateau de pêche (coque vue d’en dessous… on la pose au fond comme épave-musée) + filet + poissons
  (S, g, scene, W) => {
    const z = 'o_fish';
    const hull = new THREE.Group(); hull.position.set(0, 0, 0); g.add(hull);
    mesh(G.sph, mat(0x8d6e63, z), 0, 1.2, 0, 2.6, 1.4, 6, hull); mesh(G.box, mat(0xeceff1, z), 0, 2.6, -1, 2.2, 1.4, 2.4, hull);
    mesh(G.cyl, mat(0x6d4c41, z), 0, 5, 1.5, 0.12, 5, 0.12, hull);
    addCol(W, S, 0, 0, 3.5); addCol(W, S, 0, 3.5, 2); addCol(W, S, 0, -3.5, 2);
    // filet
    const net = mesh(G.sph, new THREE.MeshStandardMaterial({ color: 0xffffff, wireframe: true, transparent: true, opacity: 0.4 }), 8, 3, 2, 2.6, 2.2, 2.6, g); net.castShadow = false;
    // compteur de poissons : piliers de poissons
    const fish = [];
    for (let i = 0; i < 24; i++) { const f = mesh(G.sph, mat([0x29b6f6, 0xffa726, 0xffee58][i % 3], z), 0, 0, 0, 0.22, 0.28, 0.5, g); fish.push(f); }
    S.update = (dt, t, solved) => { const n = solved ? 24 : 10; fish.forEach((f, i) => { f.visible = i < n; const a = t * 0.6 + i * 0.6; f.position.set(-8 + Math.cos(a) * (2 + (i % 4)), 2 + (i % 5) * 0.6, Math.sin(a) * (2 + (i % 4))); f.rotation.y = -a; }); net.rotation.y = t * 0.2; };
  },
];
