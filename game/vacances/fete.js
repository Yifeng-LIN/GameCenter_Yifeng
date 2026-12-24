// La Fête : montagnes russes, autos tamponneuses et grande roue (avec un appareil photo).
import * as THREE from 'three';
import { place, material } from '../js/gfx/flora.js';
import { sfx } from '../js/audio.js';
import { peinture, ILE } from './monde.js';
import { FETE, TRAINS } from './manege.js';
import { posture, POSE, clamp, mix, doux, ecart, confetti, son, ECUME } from './effets.js';
import { lot } from './plateforme.js';

const V3 = THREE.Vector3, v = new V3(), w = new V3(), u = new V3(), PI = Math.PI, TAU = PI * 2;

// ============================================================ MONTAGNES RUSSES
// On se penche pour attraper les étoiles de côté, on lève les bras pour celles du haut.
export function train(J) {
  const { G, W } = J, B = G.bleuet, C = G.citron, F = W.fete, GARE = 14, NT = [3, 2, 2], m4 = new THREE.Matrix4(), dr = new V3(), up = new V3();
  let TOURS = 2, D, s, vit, phase, T, la, vl, br, tour, fin0, tenu, lb;
  // repère du rail : côté droit et haut, penchés dans les virages
  const cadre = (S, o) => { const r = D.at(S, o, w); dr.set(-w.z, 0, w.x).normalize(); up.crossVectors(dr, w).normalize(); const c = Math.cos(r), q = Math.sin(r), x = dr.x, y = dr.y, z = dr.z; dr.set(x * c + up.x * q, y * c + up.y * q, z * c + up.z * q); up.crossVectors(dr, w).normalize(); return r; };
  const etoiles = (n) => { const E = [], pas = [12, 12, 12][J.niv]; for (let i = 0, S = 40; S < D.n - 26; S += pas, i++) { cadre(S, v); const c = (i + n * 2) % 5, l = [0, 2.1, 2.1, -2.1, -2.1][c], h = i % 7 === 5 || J.niv && i % 5 === 0 ? 6.5 : 3.4; E.push({ x: v.x + dr.x * l + up.x * h, y: v.y + dr.y * l + up.y * h, z: v.z + dr.z * l + up.z * h, h: 3, t: 0.9, S, l, haut: h > 5 }); } return E; };
  const assis = (d, g, k, t) => { d.root.quaternion.copy(g.quaternion); v.set(0, 0.25, -0.35).applyQuaternion(g.quaternion).add(g.position); d.root.position.copy(v); posture(d, { ...POSE.assis, penche: -(k ? Math.sin(t) * 0.1 : la * 0.42), avant: k ? 0.05 : clamp((vit - 20) * -0.012, -0.2, 0.1), tete: br > 0.3 ? -0.3 : 0, bec: vit > 22 || br > 0.4 ? 0.4 : 0 }, t + k); if (!k) d.root.position.addScaledVector(up, br * 1.1); };
  const range = () => { F.voie(0); D = TRAINS[0]; F.s = GARE; F.train(0, GARE); };
  return {
    nom: 'Les Montagnes russes', fin: { x: 78, z: 76, yaw: PI }, debut() { D = TRAINS[J.niv]; F.voie(J.niv); F.train(J.niv, GARE); s = GARE; vit = 0; phase = 'pret'; T = 0; la = vl = br = tenu = 0; lb = 0; tour = 1; TOURS = NT[J.niv]; J.E.pose(etoiles(1)); J.E.total *= TOURS; J.temps = 0; J.camera.saute = true; J.tour = `1/${TOURS}`; J.msg(J.tactile ? 'Penche-toi à gauche et à droite, appuie pour lever les bras !' : '← → : se pencher. Espace : lever les bras.', 4); },
    arrete() { range(); [B, C].forEach((d) => { d.root.rotation.set(0, 0, 0, 'XYZ'); }); },
    maj(dt, t, I) {
      T += dt; if (phase === 'pret' && T > 1.4) { phase = 'jeu'; J.chrono = true; J.gros('C’est parti !'); sfx.good(); }
      D.at(s - 5, v, w); const pente = w.y, S = s % D.n, monte = S > 24 && S < D.haut - 2;
      if (phase === 'jeu') { // chaîne dans la grande montée, puis la pente fait tout
        if (monte) { vit = mix(vit, 9.5, doux(1.6, dt)); if ((this.k = (this.k || 0) + dt * vit) > 1.6) { this.k = 0; sfx.move(); } } else { vit += (-pente * 21 - vit * vit * 0.0035) * dt; vit = clamp(vit, S < 24 ? 8 : 12.5, 36); if (S < 24) vit = mix(vit, 12, doux(1, dt)); }
        s += vit * dt; if (s - GARE > D.n * tour) { tour++; if (tour <= TOURS) { const n = J.E.total; J.E.pose(etoiles(tour)); J.E.total = n; J.tour = `${tour}/${TOURS}`; J.gros(tour === 2 ? 'Deuxième tour !' : 'Dernier tour !'); sfx.win(); } else { phase = 'frein'; T = 0; J.chrono = false; fin0 = GARE + D.n * TOURS; } } }
      if (phase === 'frein') { vit = Math.max(0, vit - dt * 12); s = Math.min(fin0 + 5, s + vit * dt); if (T > 1 && !this.f) { this.f = 1; sfx.win(); J.gros('Quel tour !'); J.P.boum(B.root.position.x, B.root.position.y + 5, B.root.position.z, 90, confetti, 11); } if (T > 3.2) J.fini({}); } else this.f = 0;
      F.train(J.niv, s); vl += ((I.x * 1 - la) * 60 - vl * 11) * dt; la = clamp(la + vl * dt, -1.15, 1.15); if (I.a) { tenu = 0.75; sfx.jump(); } tenu = I.tenu ? Math.max(tenu, 0.12) : tenu - dt; br = mix(br, tenu > 0 && phase === 'jeu' ? 1 : 0, doux(10, dt)); lb = Math.max(0, lb - dt);
      const g = F.trains[2]; cadre(s - 10, v); assis(C, F.trains[0], 1, t); cadre(s - 10, v); assis(B, g, 0, t);
      // les ailes levées
      cadre(s - 10, v); w.copy(v).addScaledVector(dr, la * 2.1).addScaledVector(up, 3.2 + br * 2.6); J.E.maj(dt, phase === 'jeu' ? [w] : [], br > 0.5 ? 2.1 : 1.75, (q) => { J.gagne(q); });
      { const q = J.E.L.filter((o) => !o.pris && o.S - ((s - 10) % D.n) > 1 && o.S - ((s - 10) % D.n) < vit * 1.1 && o.haut)[0]; if (q && br < 0.5) J.cible.set(q.x, q.y + 0.8, q.z); else J.cible.y = -99; }
      if (vit > 24 && Math.random() < dt * 30) { const k = Math.random() < 0.5 ? 1 : -1; cadre(s - 12, v); J.P.jette(v.x + dr.x * k, v.y + 0.2, v.z + dr.z * k, (Math.random() - 0.5) * 3, 2 + Math.random() * 2, (Math.random() - 0.5) * 3, { vie: 0.4, taille: 0.18, croit: 0, g: 9, c: [1, 0.75, 0.3], a: 1 }); }
      if (v.y < 6 && v.z > 124 && Math.random() < dt * 50) J.P.jette(v.x + (Math.random() - 0.5) * 4, 0.4, v.z + (Math.random() - 0.5) * 4, (Math.random() - 0.5) * 5, 5 + Math.random() * 4, (Math.random() - 0.5) * 5, ECUME);
      D.at(s - 10, v, w); const yaw = Math.atan2(w.x, w.z), py = w.y; u.copy(v); D.at(s - 2, v, w); J.camera.suit(u.set(u.x + dr.x * la * 0.7, u.y + 1.2, u.z + dr.z * la * 0.7), yaw, { dist: 11 - py * 1.5, haut: 6.8 - py * 7, regard: 2.4 + w.y * 7, avant: 8, fov: 54 + clamp(vit - 12, 0, 24) * 0.85, vite: 5, roulis: -clamp(D.at(s - 6, v) * 0.4, -0.3, 0.3), libre: true }); son(clamp(vit / 34, 0, 1), monte ? 0.4 : 0.1, 0.2); void m4; void lb;
    },
    _etat: () => ({ phase, s, D, la, br, vit }),
  };
}

// ============================================================ AUTOS TAMPONNEUSES
export function tampon(J) {
  const { G, W } = J, B = G.bleuet, C = G.citron, F = W.fete, P = FETE.piste, Y = FETE.y + 0.32, RA = P.r - 2.1, RC = 2.35, DUREE = 75, COUL = [0x2f86e0, 0xf2b51d, 0xe5383b, 0x3fae5a, 0x8a5be0, 0xf07a22, 0xff7aa8, 0x22b3b0, 0xf4f3ee], NB = [5, 7, 8];
  let gr = null, L = [], ET, etoile, T, phase, serie, der;
  const prepare = () => { if (gr) return; gr = new THREE.Group(); G.scene.add(gr); gr.autos = COUL.map((c) => { const g = place('tampon', gr, 0, -99, 0, { mats: { carros: peinture(c) } }); g.rotation.order = 'YXZ'; return g; }); etoile = lot('etoile', gr, Array.from({ length: 5 }, () => ({ x: 0, y: -99, z: 0 })), { etoile: material('etoile') }); };
  const seme = (q) => { const a = Math.random() * TAU, d = Math.sqrt(Math.random()) * (RA - 1); q.x = P.x + Math.sin(a) * d; q.z = P.z + Math.cos(a) * d; q.k = 0; q.or = Math.random() < 0.18; };
  return {
    nom: 'Les Autos tamponneuses', fin: { x: 66, z: 45, yaw: PI }, debut() { prepare(); gr.visible = true; F.autos.forEach((g) => { g.visible = false; }); const n = NB[J.niv]; L = Array.from({ length: n }, (_, i) => { const a = i / n * TAU; return { i, x: P.x - Math.sin(a) * RA * 0.8, z: P.z - Math.cos(a) * RA * 0.8, yaw: a, vx: 0, vz: 0, tu: 0, cho: 0, buz: 0, rec: 0, but: null, tb: 0, coin: 0 }; }); gr.autos.forEach((g, i) => { g.visible = i < n; }); ET = [0, 1, 2, 3, 4].map(() => { const q = {}; seme(q); return q; }); J.E.pose([]); J.E.total = 92 + J.niv * 8; T = 0; phase = 'pret'; serie = 0; der = -9; J.temps = 0; J.camera.saute = true; J.msg(J.tactile ? 'Fonce sur les autres autos ! Appuie : turbo.' : 'Fonce sur les autres autos ! Espace : turbo.', 3.6); },
    arrete() { if (gr) gr.visible = false; F.autos.forEach((g) => { g.visible = true; }); },
    maj(dt, t, I) {
      T += dt; if (phase === 'pret' && T > 1.6) { phase = 'jeu'; T = 0; J.chrono = true; J.gros('Partez !'); sfx.good(); } const joue = phase === 'jeu';
      for (const o of L) {
        o.tu = Math.max(0, o.tu - dt); o.rec -= dt; o.cho = Math.max(0, o.cho - dt); let gaz = 0, dir = 0;
        if (o.i === 0) { gaz = clamp(-I.y, -0.7, 1); dir = I.x; if (J.tactile && Math.hypot(I.x, I.y) > 0.25) { /* au doigt : on va où l’on pousse */ const ya = J.camera.ya, s = Math.sin(ya), k = Math.cos(ya), mx = -k * I.x - s * I.y, mz = s * I.x - k * I.y, e = ecart(Math.atan2(mx, mz) - o.yaw); dir = clamp(-e * 2, -1, 1); gaz = Math.abs(e) > 2.2 ? -0.4 : 1; } if (I.a && o.rec <= 0 && joue) { o.tu = 0.55; o.rec = 1.6; sfx.jump(); } }
        else { // pilotes : ils cherchent une étoile, un ami à tamponner, et reculent s’ils sont coincés
          o.tb -= dt; if (o.tb <= 0 || !o.but) { const cible = Math.random(), moi = o.i === 2 && J.niv === 2; o.but = moi || cible < 0.3 + J.niv * 0.1 ? L[0] : cible < 0.65 ? L[Math.floor(Math.random() * L.length)] : ET[Math.floor(Math.random() * 5)]; if (o.but === o) o.but = L[0]; o.tb = 2 + Math.random() * 2.5; }
          const e = ecart(Math.atan2(o.but.x - o.x, o.but.z - o.z) - o.yaw); if (o.coin > 0) { o.coin -= dt; gaz = -0.8; dir = 1; } else { gaz = Math.abs(e) > 1.4 ? 0.45 : 0.62 + J.niv * 0.12; dir = clamp(-e * 1.6, -1, 1); if (Math.hypot(o.vx, o.vz) < 0.8 && joue) { o.im = (o.im || 0) + dt; if (o.im > 1) { o.im = 0; o.coin = 0.7; } } else o.im = 0; } }
        if (!joue) gaz = dir = 0; const f = Math.sin(o.yaw), g = Math.cos(o.yaw), av = o.vx * f + o.vz * g; o.dir = mix(o.dir || 0, dir, doux(9, dt)); o.yaw -= o.dir * (1.1 + Math.min(1.6, Math.abs(av) * 0.22)) * dt * (av < -0.5 ? -1 : 1) * 1.15 - (o.vrille || 0) * dt; o.vrille = (o.vrille || 0) * Math.exp(-dt * 3);
        const ac = gaz * 21 + (o.tu > 0 ? 34 : 0), lx = o.vx - av * f, lz = o.vz - av * g; o.vx += (f * ac - o.vx * 1.75 - lx * 4) * dt; o.vz += (g * ac - o.vz * 1.75 - lz * 4) * dt; o.x += o.vx * dt; o.z += o.vz * dt;
        const dx = o.x - P.x, dz = o.z - P.z, d = Math.hypot(dx, dz); if (d > RA) { const nx = dx / d, nz = dz / d, vn = o.vx * nx + o.vz * nz; o.x = P.x + nx * RA; o.z = P.z + nz * RA; if (vn > 0) { o.vx -= nx * vn * 1.7; o.vz -= nz * vn * 1.7; if (vn > 4) { o.cho = 0.3; if (o.i === 0) { sfx.move(); J.camera.tremble = 0.12; } } } } }
      for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) { const a = L[i], b = L[j], dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz) || 0.01; if (d > RC * 2) continue; const nx = dx / d, nz = dz / d, p = (RC * 2 - d) / 2; a.x -= nx * p; a.z -= nz * p; b.x += nx * p; b.z += nz * p; const vn = (a.vx - b.vx) * nx + (a.vz - b.vz) * nz; if (vn <= 0) continue; const k = vn * 0.95 + 2.2; a.vx -= nx * k; a.vz -= nz * k; b.vx += nx * k; b.vz += nz * k; a.cho = b.cho = 0.35; if (vn > 3) { if (i) a.vrille = (Math.random() - 0.5) * 2; b.vrille = (Math.random() - 0.5) * 3.4; }
        if (vn > 3) { v.set((a.x + b.x) / 2, Y + 1.2, (a.z + b.z) / 2); J.P.boum(v.x, v.y, v.z, 14, { vie: 0.45, taille: 0.22, croit: 0, g: 9, c: [1, 0.85, 0.35], a: 1 }, 8);
          if (i === 0 && joue) { J.camera.tremble = Math.min(0.35, vn * 0.025); const face = (Math.sin(a.yaw) * nx + Math.cos(a.yaw) * nz) > 0.55; if (face && !(b.imm > t)) { b.imm = t + 1.1; serie = t - der < 4 ? serie + 1 : 1; der = t; J.gagne(v); if (vn > 13) { J.bonus(1); J.msg('Gros choc ! +1 ⭐', 0.9); } if (serie % 4 === 0) J.bonus(3); C.quack && j === 1 && B.quack(); } else sfx.bad(); } } }
      const e = L[0], c = L[1];
      ET.forEach((q, i) => { q.k = Math.min(1, q.k + dt * 2); if (joue && q.k > 0.6) for (const o of L) if (Math.hypot(o.x - q.x, o.z - q.z) < 2.5 && (o.i === 0 || o.i > 0 && Math.random() < 0.02)) { if (o.i === 0) { v.set(q.x, Y + 1.8, q.z); J.gagne(v); if (q.or) J.bonus(2); } seme(q); break; } etoile.set(i, { x: q.x, y: Y + 1.6 + Math.sin(t * 3 + i) * 0.2, z: q.z, ry: t * 2.4 + i, s: Math.max(0.001, q.k * (q.or ? 1.5 : 0.95)) }); });
      L.forEach((o, i) => { const g = gr.autos[i], q = Math.sin(o.cho * 40) * o.cho * 0.22; g.position.set(o.x, Y + Math.abs(q) * 0.6, o.z); g.rotation.set(q, o.yaw, -o.dir * 0.05 + q * 0.6); if (i < 2) { const d = i ? C : B; d.root.position.set(o.x - Math.sin(o.yaw) * 0.55, Y + 0.25, o.z - Math.cos(o.yaw) * 0.55); d.root.rotation.set(q, o.yaw, q * 0.6, 'YXZ'); posture(d, { ...POSE.assis, penche: o.dir * 0.2, regard: -o.dir * 0.4, avant: o.cho * 0.6, bec: o.cho > 0.1 || o.tu > 0 ? 0.4 : 0 }, t + i); } });
      if (e.tu > 0 && Math.random() < dt * 60) J.P.jette(e.x - Math.sin(e.yaw) * 2, Y + 0.8, e.z - Math.cos(e.yaw) * 2, -Math.sin(e.yaw) * 4, 1, -Math.cos(e.yaw) * 4, { vie: 0.4, taille: 0.5, croit: 1, g: 0, c: [0.6, 0.9, 1], a: 0.7 });
      const vm = Math.hypot(e.vx, e.vz); J.camera.suit(v.set(mix(e.x, P.x, 0.12), Y, mix(e.z, P.z, 0.12)), e.yaw, { dist: 11.5, haut: 7.6, regard: 1.4, avant: 5, fov: 54 + vm * 0.5, vite: 2.6 }); son(0.04, 0.5, clamp(vm / 14, 0, 1)); J.E.maj(dt, [], 1); J.tour = joue ? `${Math.ceil(DUREE - T)} s` : ''; void c;
      if (joue && T > DUREE) { phase = 'fin'; T = 0; J.chrono = false; sfx.win(); J.gros('Terminé !'); J.P.boum(e.x, Y + 5, e.z, 90, confetti, 11); } if (phase === 'fin' && T > 2.4) J.fini({});
    },
    _etat: () => ({ phase, L, ET, T }),
  };
}

// ============================================================ GRANDE ROUE : L’APPAREIL PHOTO
export function roue(J) {
  const { G, W } = J, B = G.bleuet, C = G.citron, F = W.fete, R = FETE.roue, cam = G.camera, cadre = document.createElement('div'), eclair = document.createElement('div'); cadre.id = 'viseur'; cadre.innerHTML = '<i></i><i></i><i></i><i></i><b></b>'; eclair.id = 'eclair'; document.body.append(cadre, eclair);
  const FIXES = { phare: ['le phare', () => [ILE.x, 14, ILE.z, 9]], hotel: ['l’hôtel', () => [-25, 10, -10, 9]], fontaine: ['la fontaine', () => [0, 5, 20, 4]], chalut: ['le bateau de pêche', () => [W.chalut.position.x, 5, W.chalut.position.z, 9]], manege: ['le manège', () => [FETE.manege.x, 10, FETE.manege.z, 6]], ballon0: ['le ballon rayé', () => bal(0)], ballon1: ['le grand ballon', () => bal(1)], ballon2: ['le ballon très haut', () => bal(2)], portique: ['l’entrée de la fête', () => [70, 9, 35, 6]], tour: ['la grande tour', () => [-86, 40, 18, 8]], glace: ['le marchand de glaces', () => [11.5, 7, 31, 4]], sapin: ['l’arche de la piste de ski', () => [-6, 8, -62, 7]], train: ['le train', () => { const p = F.trains[1].position; return [p.x, p.y + 1, p.z, 5]; }], singes: ['l’île aux singes', () => [345, 24, 262, 26]], ponton: ['le ponton', () => [0, 3, 128, 9]] };
  const IC = { phare: '🗼', hotel: '🏨', fontaine: '⛲', chalut: '🚢', manege: '🎠', ballon0: '🎈', ballon1: '🎈', ballon2: '🎈', portique: '🎪', tour: '🗼', glace: '🍦', sapin: '🎿', train: '🎢', singes: '🐒', ponton: '🌊' }, montreIc = () => { cadre.lastChild.textContent = IC[L[k]] || '📷'; };
  const LISTES = [['manege', 'fontaine', 'phare', 'ballon0', 'hotel', 'ponton', 'train', 'glace', 'portique', 'ballon1'], ['ballon0', 'train', 'phare', 'portique', 'chalut', 'ballon1', 'sapin', 'fontaine', 'singes', 'glace', 'manege', 'ballon2'], ['train', 'ballon2', 'fontaine', 'chalut', 'ballon0', 'phare', 'manege', 'ballon1', 'train', 'hotel', 'singes', 'ponton', 'glace', 'portique', 'ballon2']];
  let gr, B3, etoile, T, phase, yaw, pit, L, k, a0, da, et, rec, feux, tq, tf; const b3 = [[30, 34, 110, 16, 0.12], [150, 42, 40, 26, -0.09], [40, 62, -10, 34, 0.16]], bal = (i) => { const q = B3 ? B3.p[i] : { x: 0, y: 0, z: 0 }; return [q.x, q.y + 5.5, q.z, 6.5]; };
  const prepare = () => { if (gr) return; gr = new THREE.Group(); G.scene.add(gr); B3 = lot('montgolfiere', gr, b3.map(() => ({ x: 0, y: -99, z: 0 }))); B3.p = b3.map(() => new V3()); etoile = lot('etoile', gr, Array.from({ length: 6 }, () => ({ x: 0, y: -99, z: 0 })), { etoile: material('etoile') }); };
  const vise = ([x, y, z, r]) => { v.set(x, y, z); const d = v.distanceTo(cam.position); v.project(cam); if (v.z > 1) return -1; const h = Math.tan(cam.fov * PI / 360), m = 0.3 + r / d / h * 0.6; return Math.hypot(v.x * cam.aspect, v.y) < m ? 1 : 0; };
  const nouvelle = (q) => { const a = yaw + (Math.random() - 0.5) * 2.4, d = 26 + Math.random() * 22; q.x = R.x + Math.sin(a) * d; q.z = R.z + Math.cos(a) * d; q.y = 12 + Math.random() * 20; q.vy = 0.6 + Math.random() * 0.8; q.k = 0; q.vie = 9 + Math.random() * 5; };
  return {
    nom: 'La Grande Roue', fin: { x: 87, z: 67, yaw: -2.2 }, debut() { prepare(); gr.visible = true; L = LISTES[J.niv]; k = 0; T = 0; phase = 'monte'; F.vit = 0; a0 = PI; F.ang = PI; da = 0; yaw = R.ry; pit = -0.1; et = [0, 1, 2, 3, 4, 5].map((i) => { const q = { i }; nouvelle(q); return q; }); feux = []; tq = tf = 0; rec = 0; J.E.pose([]); J.E.total = L.length * 3 + 14; J.temps = 0; J.camera.saute = true; J.tour = `0/${L.length}`; if (J.niv) F.voie(0); },
    arrete() { [B, C].forEach((d) => { d.model.visible = true; }); F.structure(true); if (gr) gr.visible = false; F.vit = 0.1; F.train(0, 14); cadre.classList.remove('on'); J.camera.saute = true; G.cadre.fov = 50; cam.fov = 50; },
    maj(dt, t, I) {
      T += dt; rec -= dt; const jeu = phase === 'jeu', TOUR = [66, 74, 82][J.niv]; F.pose(0, F.ang, u); const cy = u.y - 3.6; F.s = (F.s + dt * 17) % TRAINS[0].n; F.train(0, F.s); // le train roule en bas
      b3.forEach(([x, y, z, r, s], i) => { const q = B3.p[i]; q.set(x + Math.sin(t * s + i * 2) * r, y + Math.sin(t * 0.3 + i) * 3, z + Math.cos(t * s + i * 2) * r); B3.set(i, { x: q.x, y: q.y, z: q.z, ry: t * 0.1 + i, s: 1.15 }); });
      et.forEach((q) => { if (jeu || phase === 'monte') { q.y += q.vy * dt; q.k = Math.min(1, q.k + dt); q.vie -= dt; if (q.vie < 0) nouvelle(q); } etoile.set(q.i, { x: q.x, y: q.y, z: q.z, ry: t * 1.8 + q.i, s: jeu ? Math.max(0.001, 1.5 * q.k * clamp(q.vie, 0, 1)) : 0.001 }); });
      // les deux canetons sont assis côte à côte dans la nacelle
      [[B, 0.75], [C, -0.75]].forEach(([d, x], i) => { d.root.position.set(u.x + Math.cos(R.ry) * x, cy - 0.35, u.z - Math.sin(R.ry) * x); d.root.rotation.set(0, i ? R.ry : phase === 'monte' ? R.ry : yaw, 0, 'YXZ'); posture(d, { ...POSE.assis, bec: Math.sin(t * 2 + i * 2) > 0.8 ? 0.3 : 0, regard: Math.sin(t * 0.7 + i) * 0.4 }, t + i); });
      if (phase === 'monte' || phase === 'descend') { F.vit = phase === 'monte' ? mix(F.vit, 0.16, doux(1, dt)) : mix(F.vit, 0, doux(3, dt)); const D = 15; J.camera.suit(v.set(u.x, u.y - 2, u.z), R.ry + PI + 0.5, { dist: D, haut: 3, regard: 0, fov: 50, vite: 5, libre: true }); if (phase === 'monte' && T > 2.6) { phase = 'jeu'; T = 0; J.chrono = true; cadre.classList.add('on'); montreIc(); { const p = FIXES[L[0]][1](), a = Math.atan2(p[0] - u.x, p[2] - u.z); yaw = a + 0.36; pit = clamp(Math.atan2(p[1] - cy - 2.6, Math.hypot(p[0] - u.x, p[2] - u.z)), -1.1, 0.8); } /* le premier modèle est déjà dans l’image, un peu à côté du cadre */ [B, C].forEach((d) => { d.model.visible = false; }); F.structure(false); J.msg(J.tactile ? `Vise ${FIXES[L[0]][0]} et appuie pour la photo !` : `Vise ${FIXES[L[0]][0]}. Espace : photo !`, 4); } if (phase === 'descend' && T > 2.6) J.fini({}); }
      if (jeu) {
        da += dt * F.vit; F.vit = mix(F.vit, TAU * 1.5 / TOUR, doux(1, dt)); const p0 = L[k] && FIXES[L[k]][1](), pres = p0 ? Math.hypot(ecart(Math.atan2(p0[0] - u.x, p0[2] - u.z) - yaw), Math.atan2(p0[1] - cy - 2.6, Math.hypot(p0[0] - u.x, p0[2] - u.z)) - pit) : 9, doucement = mix(0.4, 1, clamp((pres - 0.08) / 0.35, 0, 1)), vz = 1.25 * doucement; /* le regard ralentit près du modèle : viser est plus facile */ yaw -= I.x * dt * vz; pit = clamp(pit - I.y * dt * 0.95 * doucement, -1.15, 0.9); yaw += J.camera.dy; pit = clamp(pit - J.camera.dp * 0.8, -1.15, 0.9); J.camera.dy = J.camera.dp = 0;
        cam.position.set(u.x, cy + 2.6, u.z); w.set(Math.sin(yaw) * Math.cos(pit), Math.sin(pit), Math.cos(yaw) * Math.cos(pit)); cam.position.addScaledVector(w, 0.4); cam.lookAt(v.copy(cam.position).add(w)); const f = (I.tenu && false ? 30 : 48) + (cam.aspect < 1 ? 14 : 0); if (Math.abs(cam.fov - f) > 0.1) { cam.fov = f; cam.updateProjectionMatrix(); } cam.updateMatrixWorld(); J.camera.ya = yaw; J.camera.saute = true;
        const q = FIXES[L[k]], p = q && q[1](), ok = p && vise(p) > 0; tq += dt; let et2 = et.find((s) => s.k > 0.5 && vise([s.x, s.y, s.z, 1.5]) > 0), fe = feux.find((s) => vise([s.x, s.y, s.z, 8]) > 0); cadre.classList.toggle('ok', !!(ok || et2 || fe)); if (p) J.cible.set(p[0], p[1] + p[3] * 0.9 + 1.5, p[2]); else J.cible.y = -99;
        // flèche au bord du cadre quand le sujet est hors champ
        if (p && !ok && tq > 0.4) { const e = ecart(Math.atan2(p[0] - cam.position.x, p[2] - cam.position.z) - yaw), h = Math.atan2(p[1] - cam.position.y, Math.hypot(p[0] - cam.position.x, p[2] - cam.position.z)) - pit; cadre.dataset.v = Math.abs(e) > 0.2 && Math.abs(e) > Math.abs(h) ? (e > 0 ? 'g' : 'd') : h > 0.16 ? 'h' : h < -0.16 ? 'b' : ''; } else cadre.dataset.v = '';
        if (I.a && rec <= 0) { rec = 0.35; eclair.classList.remove('on'); void eclair.offsetWidth; eclair.classList.add('on'); sfx.click(); let n = 0; if (ok) { n = 3 + (tq < 5 ? 1 : 0); J.msg(`Belle photo : ${q[0]} !`, 1.4); k++; tq = 0; if (L[k]) montreIc(); J.tour = `${k}/${L.length}`; } else if (fe) { n = 2; fe.t = 9; J.msg('Feu d’artifice dans la boîte !', 1.2); } else if (et2) { n = 1; nouvelle(et2); } if (n) { w.multiplyScalar(9).add(cam.position); for (let i = 0; i < n; i++) J.gagne(w); if (ok) { sfx.win(); if (L[k]) setTimeout(() => { if (phase === 'jeu' && L[k]) J.msg(`Maintenant : ${FIXES[L[k]][0]} !`, 2.6); }, 1300); } } else { sfx.bad(); if (p) J.msg(`Cherche ${q[0]} !`, 1.6); } }
        if (p && tq > 14 && Math.floor(tq) % 8 === 0 && tq - Math.floor(tq) < dt) J.msg(`Cherche ${q[0]} : suis la flèche !`, 2);
        if (J.niv === 2) { tf -= dt; if (tf <= 0) { tf = 2.6; const a = Math.random() * TAU, s = { x: 20 + Math.sin(a) * 60, y: 42 + Math.random() * 16, z: 60 + Math.cos(a) * 70, t: 0 }; feux.push(s); const c = [[1, 0.35, 0.3], [0.4, 0.8, 1], [1, 0.85, 0.3], [0.7, 0.5, 1]][Math.floor(Math.random() * 4)]; for (let i = 0; i < 60; i++) { const b = Math.random() * TAU, h = Math.random() * 2 - 1, r = Math.sqrt(1 - h * h) * 13; J.P.jette(s.x, s.y, s.z, Math.cos(b) * r, h * 13, Math.sin(b) * r, { vie: 1.8, taille: 1.1, croit: 0, g: 4, c, a: 1 }); } } feux.forEach((s) => { s.t += dt; }); feux = feux.filter((s) => s.t < 1.6); }
        son(0.12 + clamp((cy - 10) / 60, 0, 0.3), 0); if (k >= L.length || T > TOUR) { if (k >= L.length) { J.bonus(4); J.gros('Album complet !'); } else J.gros('Le tour est fini !'); phase = 'descend'; T = 0; J.chrono = false; cadre.classList.remove('on'); [B, C].forEach((d) => { d.model.visible = true; }); F.structure(true); J.cible.y = -99; sfx.win(); J.P.boum(u.x, u.y, u.z, 70, confetti, 9); }
      }
      J.E.maj(dt, [], 1); void a0;
    },
    _etat: () => ({ phase, yaw, pit, k, L, p: L && L[k] && FIXES[L[k]][1](), T }),
  };
}
