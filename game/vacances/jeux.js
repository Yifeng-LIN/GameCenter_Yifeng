// Trois activités : descente à ski, course de 4x4 et balade en vedette. Les autres sont dans arbres.js, mondes.js, neige.js et fete.js.
// Chaque activité a : debut(), maj(dt, t, I), arrete(), et des étoiles à attraper. I = { x, y, a (appui), tenu, tactile }.
import * as THREE from 'three';
import { place, material } from '../js/gfx/flora.js';
import { sfx } from '../js/audio.js';
import { PISTE, CS, CIRCUITS, peinture } from './monde.js';
import { posture, POSE, clamp, mix, doux, ecart, Trace, NEIGE, TERRE, ECUME, confetti, son } from './effets.js';

const V3 = THREE.Vector3, v = new V3(), w = new V3(), NC = CS.length;
const cache = (g, on) => { g.visible = on; };
const VERT = peinture(0x1f9a4a), ROUGE = peinture(0xe03030);
const roule = (a, b, k) => a + (b - a) * k;

// avance le long du sol avec de vrais sauts : si le sol descend plus vite que la chute libre, on décolle
function surLeSol(o, sol, dt, { colle = 3.2, g = 22 } = {}) {
  if (o.air) { o.vy -= g * dt; o.y += o.vy * dt; o.vol += dt; if (o.y <= sol) { o.air = false; o.choc = Math.min(1, Math.max(0, -o.vy - 4) / 16); o.y = sol; o.vy = 0; o.pose = o.vol; o.vol = 0; return true; } return false; }
  const vs = (sol - o.y) / dt, chute = o.vy - g * dt; if (o.pret && chute - vs > colle) { o.air = true; o.vol = 0; o.vy = Math.min(o.vy, 13); o.y += o.vy * dt; } else { o.vy = roule(o.vy, vs, Math.min(1, dt * 14)); o.y = sol; } o.pret = true; return false;
}

// ============================================================ SKI
export function ski(J) {
  const { G, W } = J, B = G.bleuet, C = G.citron, sk = [B, C].map((d, i) => { const g = place('skis', d.root, 0, 0, 0, { mats: { carros: peinture(i ? 0xf2571d : 0xffd23f) } }); cache(g, false); return g; });
  const tr = [new Trace(G.scene, { n: 200, w: 0.95, color: 0x9dbbe2, a: 0.5 }), new Trace(G.scene, { n: 120, w: 0.95, color: 0x9dbbe2, a: 0.4 })];
  const L = W.lift; let e, c, phase, T, siege, vus, neigeT = 0, Q = W.pentes[0], n3 = 0; const boule = place('bonhomme', G.scene, 0, -50, 0); boule.visible = false; boule.clear(); { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 5), material('neige').clone()); m.material.vertexColors = false; m.material.name = 'boule'; const P = m.geometry.attributes.position; for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i); const k = 1 + 0.06 * Math.sin(v.x * 9) * Math.sin(v.y * 8 + 1) * Math.sin(v.z * 7); P.setXYZ(i, v.x * k, v.y * k, v.z * k); } m.geometry.computeVertexNormals(); m.castShadow = m.receiveShadow = true; m.userData.seul = true; boule.add(m); } let bz = 0, br = 0, bv = 0;
  const suivant = (s) => { let b = L.sieges[0], bd = 1e9; for (const q of L.sieges) { const d = (q.s - s + L.LEN) % L.LEN; if (d < bd) { bd = d; b = q; } } return b; };
  const etoiles = () => { const E = []; Q.portes.forEach((p, i) => { E.push({ x: p.x, z: p.z, y: W.land.at(p.x, p.z) + 2.2, h: 5 }); if (i % 2) { const z = p.z + 13.5, x = Q.x(z) + (i % 4 === 1 ? -4 : 4); E.push({ x, z, y: W.land.at(x, z) + 2, h: 5 }); } }); for (const t of Q.tremplins) for (const k of [16, 21, 26]) { const x = t.x + t.s * k, z = t.z + t.c * k; E.push({ x, z, y: W.land.at(x, z) + 6.4 - Math.abs(k - 19) * 0.14, h: 4.5 }); } return E; };
  const enHaut = () => { phase = 'depart'; T = 0; L.v = 7; const z = PISTE.haut + 6, x = Q.x(z); e = { x, z, yaw: 0, v: 0, y: W.yPiste(x, z), vy: 0, air: false, vol: 0, inc: 0 }; c = { x: x + 4, z: z + 1, v: 0, y: 0, vy: 0, yaw: 0, inc: 0, air: false }; c.y = W.yPiste(c.x, c.z); tr.forEach((q) => q.efface()); sk.forEach((g) => cache(g, true)); J.camera.saute = true; bz = z - 60; br = 0; bv = 0; J.msg(n3 === 2 ? 'Attention, une énorme boule de neige va te suivre !' : 'Prêt ? Appuie pour partir !', 3); J.temps = 0; };
  return {
    nom: 'La Descente', debut() { Q = W.pentes[J.niv]; n3 = J.niv; boule.visible = false; J.E.pose(etoiles()); Q.bonshommes.forEach((b) => { b.vivant = true; b.g.visible = true; }); phase = 'monte'; T = 0; siege = suivant(3); const de = (siege.s - 3 + L.LEN) % L.LEN; L.sieges.forEach((q) => { q.s = (q.s - de + L.LEN) % L.LEN; }); L.v = 15; sk.forEach((g) => cache(g, true)); vus = 0; J.camera.saute = true; J.msg(J.tactile ? 'En route pour le sommet !' : 'En route pour le sommet ! (Espace : arriver tout de suite)', 3.5); },
    arrete() { boule.visible = false; sk.forEach((g) => cache(g, false)); tr.forEach((q) => q.efface()); L.v = 7; Q.bonshommes.forEach((b) => { b.vivant = true; b.g.visible = true; }); },
    fin: { x: 2, z: -47, yaw: 0 },
    maj(dt, t, I) {
      T += dt;
      if (phase === 'monte') {
        const p = siege.g.position, ry = siege.g.rotation.y, k = [1.25, -1.25]; [B, C].forEach((d, i) => { d.root.position.set(p.x + Math.cos(ry) * k[i], p.y - 6.7 - 1.36 * 1.2 - 0.25, p.z - Math.sin(ry) * k[i]); d.root.rotation.set(0, ry, 0); posture(d, { ...POSE.assis, regard: Math.sin(t * 0.6 + i * 2) * 0.6 }, t); });
        J.camera.suit(v.set(p.x, p.y - 4, p.z), ry + 2.5, { dist: 12, haut: 2.5, regard: 1 }); son(0.12, 0);
        if (!vus && siege.s > L.montee - 14 || T > 13 || (I.a && T > 1)) { vus = 1; T = -99; J.fondu(enHaut); } return;
      }
      if (phase === 'depart') { J.camera.suit(v.set(e.x, e.y, e.z), 0, { dist: 11, haut: 5, regard: 2.4 }); if (I.a || I.y < -0.5 || T > 3) { phase = 'descend'; e.v = 6; sfx.open(); B.quack(); J.chrono = true; } }
      if (phase === 'descend' || phase === 'arrive') {
        const d = Q.dir(e.z), dx = e.x - Q.x(e.z), oeuf = I.y < -0.4 && phase === 'descend', frein = I.y > 0.5 || phase === 'arrive';
        // virages : le caneton tourne, et ses skis se remettent doucement dans la pente
        e.inc = mix(e.inc, I.x, doux(7, dt)); if (phase === 'descend') { e.yaw -= e.inc * (oeuf ? 1.35 : 1.95) * (e.air ? 0.35 : 1) * dt; e.yaw += ecart(d - e.yaw) * (Math.abs(I.x) > 0.2 ? 0.35 : 1.3) * dt; } else e.yaw += ecart(Math.atan2(2 - e.x, 24) - e.yaw) * 2 * dt; e.yaw = d + clamp(ecart(e.yaw - d), -1.15, 1.15);
        const s = Math.sin(e.yaw), k = Math.cos(e.yaw), pente = (W.land.at(e.x, e.z) - W.land.at(e.x + s * 1.5, e.z + k * 1.5)) / 1.5;
        if (!e.air) e.v += (pente * 34 - e.v * e.v * (oeuf ? 0.0125 : 0.0215) * [1, 0.86, 0.76][n3] - Math.abs(e.inc) * e.v * 0.1 - (frein ? 13 : 0)) * dt; if (phase === 'descend') e.v = Math.max(e.v, 5); else e.v = Math.max(0, e.v * Math.exp(-dt * 0.9));
        e.x += s * e.v * dt; e.z += k * e.v * dt;
        // bords de la piste : un talus de neige molle ramène vers le milieu
        const bx = Q.x(e.z), ec = e.x - bx; if (Math.abs(ec) > 22 && e.z < PISTE.bas) { e.x = bx + Math.sign(ec) * 22; e.yaw = mix(e.yaw, d - Math.sign(ec) * 0.25, doux(6, dt)); e.v *= Math.exp(-dt * 0.8); for (let i = 0; i < 2; i++) J.P.jette(e.x, e.y + 0.4, e.z, (Math.random() - 0.5) * 4 - Math.sign(ec) * 3, 3 + Math.random() * 3, k * e.v * 0.4, NEIGE); }
        if (I.a && !e.air && phase === 'descend') { e.air = true; e.vol = 0; e.vy = Math.max(e.vy, -2) + 8.5; sfx.jump(); }
        const sol = e.z < PISTE.bas + 10 ? W.yPiste(e.x, e.z) : W.y(e.x, e.z), atterrit = surLeSol(e, sol, dt); if (atterrit && e.pose > 0.7) { sfx.good(); J.P.boum(e.x, e.y + 0.2, e.z, 26, NEIGE, 7); if (e.pose > 1) J.msg('Quel saut !', 1); }
        for (const b of Q.bonshommes) if (b.vivant && Math.hypot(b.x - e.x, b.z - e.z) < 2.3 && e.y - W.y(b.x, b.z) < 4) { b.vivant = false; b.g.visible = false; e.v *= 0.5; J.P.boum(b.x, e.y + 2, b.z, 60, { ...NEIGE, taille: 0.9, vie: 1 }, 9); sfx.bad(); J.camera.tremble = 0.4; J.msg('Oups, le bonhomme de neige !', 1.4); }
        // piste rouge : une boule de neige géante roule derrière ; si elle te rattrape, elle éclate et te freine
        if (n3 === 2 && phase === 'descend' && J.temps > 3) { if (!br) { br = 1.5; bz = e.z - 46; sfx.bad(); } br = Math.min(5.2, br + dt * 0.45); const g = e.z - bz; bv = mix(bv, clamp(15 + g * 0.22, 14, 30), doux(1.5, dt)); bz += bv * Math.cos(Q.dir(bz)) * dt; const bx2 = Q.x(bz), by = W.y(bx2, bz); boule.visible = true; boule.position.set(bx2 + (e.x - bx2) * 0.35 * clamp(1 - g / 60, 0, 1), by + br * 0.86, bz); boule.scale.setScalar(br); boule.rotation.x += bv / br * dt; if (g < 24) J.camera.tremble = Math.max(J.camera.tremble, 0.12); if (Math.random() < dt * 40) J.P.jette(boule.position.x + (Math.random() - 0.5) * br * 2, by + 0.5, bz, (Math.random() - 0.5) * 5, 3, 4, NEIGE);
          if (g < br + 0.8) { J.P.boum(e.x, e.y + 2, e.z - 2, 110, { ...NEIGE, taille: 1.2, vie: 1.2 }, 13); e.v *= 0.45; br = 0; bz = e.z - 70; boule.visible = false; J.camera.tremble = 0.8; sfx.bad(); J.msg('Splash ! La boule a éclaté.', 1.6); J.temps += 2; } } else if (phase === 'arrive') { boule.visible = false; }
        // gerbes de neige dans les virages
        neigeT += dt * (Math.abs(e.inc) * 70 + (frein ? 60 : 8)) * Math.min(1, e.v / 14); while (neigeT > 1) { neigeT--; if (!e.air) { const o = Math.sign(e.inc || 1); J.P.jette(e.x - s * 1.4 + k * o * 0.8, e.y + 0.15, e.z - k * 1.4 - s * o * 0.8, k * o * (2 + Math.random() * 4) + s * e.v * 0.35, 2 + Math.random() * 3, -s * o * (2 + Math.random() * 4) + k * e.v * 0.35, NEIGE); } }
        B.root.position.set(e.x, e.y, e.z); const inc = Math.atan(pente) * (e.air ? 0.3 : 1); B.root.rotation.set(inc * 0.9, e.yaw - e.inc * 0.25, e.inc * 0.4, 'YXZ'); posture(B, { ...(oeuf ? POSE.oeuf : POSE.ski), hanche: (oeuf ? 1.25 : 0.85) + (e.choc || 0) * 0.5, penche: -e.inc * 0.12, regard: -e.inc * 0.3, bec: e.air ? 0.3 : 0 }, t); e.choc = Math.max(0, (e.choc || 0) - dt * 3);
        tr[0].ajoute(e.x - s * 1.6, e.y + 0.05, e.z - k * 1.6, k, -s, e.air); tr[0].maj(0);
        // Citron slalome à côté, jamais très loin
        const gap = c.z - e.z, pc = Q.portes.find((p) => p.z > c.z + 3); let but = pc ? pc.x - (pc.x - Q.x(pc.z)) * 0.45 : 3; if (Math.abs(gap) < 9 && Math.abs(but - e.x) < 4.5) but = e.x + (c.x > e.x ? 5 : -5); const vc = phase === 'arrive' && c.z > -58 ? 0 : clamp((e.v || 12) - (gap - 6) * 0.5 + 3 * Math.sin(t * 0.5), 5, 27 + n3 * 3); c.v = mix(c.v, vc, doux(2, dt)); if (c.z > -52) c.v = 0; const dl = clamp((but - c.x) * 0.9, -8, 8), ay = Math.atan2(dl, Math.max(6, c.v)); c.inc = mix(c.inc, clamp(ecart(c.yaw - ay) * 3, -1, 1), doux(5, dt)); c.yaw += ecart(ay - c.yaw) * doux(3.5, dt);
        c.x += Math.sin(c.yaw) * c.v * dt; c.z += Math.cos(c.yaw) * c.v * dt; surLeSol(c, c.z < PISTE.bas + 10 ? W.yPiste(c.x, c.z) : W.y(c.x, c.z), dt); C.root.position.set(c.x, c.y, c.z); C.root.rotation.set(0.25, c.yaw, c.inc * 0.38, 'YXZ'); posture(C, { ...POSE.ski, penche: -c.inc * 0.1 }, t + 2); tr[1].ajoute(c.x - Math.sin(c.yaw) * 1.6, c.y + 0.05, c.z - Math.cos(c.yaw) * 1.6, Math.cos(c.yaw), -Math.sin(c.yaw), c.air); tr[1].maj(0);
        J.camera.suit(v.set(e.x, e.y, e.z), mix(d, e.yaw, 0.55), { dist: 10 + e.v * 0.1, haut: 6.2, regard: 0.6, avant: 7, fov: 50 + e.v * 0.5, roulis: -e.inc * 0.03 }); son(clamp(e.v / 28, 0, 1), 0);
        const n = J.E.maj(dt, [B.root.position], 2.9, (p) => J.gagne(p)); void n;
        if (phase === 'descend' && e.z > PISTE.bas - 8) { phase = 'arrive'; T = 0; J.chrono = false; sfx.win(); J.P.boum(e.x, e.y + 5, e.z + 4, 90, confetti, 12); }
        if (phase === 'arrive' && T > 2.2) J.fini({ citron: gap <= 0 });
      } else if (phase === 'depart') { [[B, e], [C, c]].forEach(([d, o], i) => { d.root.position.set(o.x, o.y, o.z); d.root.rotation.set(0.05, 0, 0, 'YXZ'); posture(d, { ...POSE.ski, regard: i ? Math.sin(t) * 0.4 : 0 }, t + i); }); J.E.maj(dt, [], 1); }
    },
    _etat: () => ({ phase, e }),
  };
}

// ============================================================ 4x4
export function auto(J) {
  const { G, W } = J, B = G.bleuet, C = G.citron; const fais = (c) => { const g = place('jeep', G.scene, 0, 0, 0, { mats: { carros: peinture(c) } }); g.rotation.order = 'YXZ'; g.r = [[-1.72, 2.15], [1.72, 2.15], [-1.72, -2.15], [1.72, -2.15]].map(([x, z]) => { const q = place('roue4', g, x, 1.02, z); q.rotation.order = 'YXZ'; if (x < 0) q.scale.x = -1; return q; }); return g; };
  const POUSSE = () => (K.neige ? NEIGE : TERRE), autos = [fais(0x2f86e0), fais(0xf2b51d)], tr = [-1, 1].map(() => new Trace(G.scene, { n: 110, w: 0.34, color: 0x3a2412, a: 0.34 })), parc = [[119, 1, 0.5], [105, -4, 0.5]];
  const gare = () => autos.forEach((g, i) => { const [x, z, a] = parc[i]; g.position.set(x, W.y(x, z), z); g.rotation.set(0, a, 0); }); gare();
  let e, c, phase, T, fumee = 0, tours, coince = 0, vit = 0; let TOURS = 3, N = NC * TOURS, K = CIRCUITS[0];
  const depart = (dec) => { const p = K.CS[(NC - 6) % NC], q = K.CS[(NC - 4) % NC], a = Math.atan2(q.x - p.x, q.z - p.z); const x = p.x + Math.cos(a) * dec, z = p.z - Math.sin(a) * dec; return { x, z, yaw: a, cap: a, v: 0, y: W.y(x, z), vy: 0, air: false, vol: 0, k: NC - 6, fait: -6, dir: 0, rou: 0, pi: 0, ro: 0 }; };
  const etoiles = () => { const E = []; for (let i = 10; i < NC; i += 10) { const p = K.CS[i], q = K.CS[(i + 1) % NC], a = Math.atan2(q.x - p.x, q.z - p.z), o = [0, 4, -4, 2][(i / 10) % 4], x = p.x + Math.cos(a) * o, z = p.z - Math.sin(a) * o; E.push({ x, z, y: W.y(x, z) + 2.4, h: 6, t: 1 }); } return E; };
  const assieds = (d, g, o, t) => { v.set(0, 2.77 - 1.36 * 1.2 - 0.1, -0.7).applyMatrix4(g.matrixWorld); d.root.position.copy(v); d.root.rotation.set(g.rotation.x, g.rotation.y, g.rotation.z, 'YXZ'); posture(d, { ...POSE.assis, penche: o.dir * 0.16, regard: -o.dir * 0.35, bec: o.air ? 0.3 : 0 }, t); };
  const pose = (g, o, dt) => { const s = Math.sin(o.yaw), k = Math.cos(o.yaw), h = (a, b) => W.y(o.x + s * a + k * b, o.z + k * a - s * b); if (!o.air) { o.pi = mix(o.pi, Math.atan2(h(-2.2, 0) - h(2.2, 0), 4.4), doux(12, dt)); o.ro = mix(o.ro, Math.atan2(h(0, 1.7) - h(0, -1.7), 3.4), doux(12, dt)); } else o.pi = mix(o.pi, clamp(-o.vy * 0.03, -0.35, 0.4), doux(2, dt)); o.rou += o.v * dt / 1.02; g.position.set(o.x, o.y + 0.02, o.z); g.rotation.set(o.pi, o.yaw, o.ro - o.dir * o.v * 0.0035); g.r.forEach((q, i) => { q.rotation.x = o.rou; q.rotation.y = i < 2 ? -o.dir * 0.45 : 0; q.position.y = 1.02 - (o.choc || 0) * 0.25; }); o.choc = Math.max(0, (o.choc || 0) - dt * 3); g.updateMatrixWorld(true); };
  const avance = (o) => { const [d, k] = W.presCircuit(o.x, o.z, J.niv); let n = k - o.k; if (n > NC / 2) n -= NC; if (n < -NC / 2) n += NC; if (d < 24 && Math.abs(n) < 30) { o.fait += n; o.k = k; } o.d = d; return d; };
  return {
    nom: 'La Course de 4x4', autos, debut() { K = CIRCUITS[J.niv]; TOURS = J.niv === 2 ? 2 : 3; N = NC * TOURS; phase = 'feu'; T = 0; tours = 1; J.temps = 0; e = depart(-3.4); c = depart(3.4); J.E.pose(etoiles()); tr.forEach((q) => q.efface()); J.camera.saute = true; coince = 0; vit = 0; },
    arrete() { gare(); tr.forEach((q) => q.efface()); }, fin: { x: 110, z: 12, yaw: -1.4 },
    maj(dt, t, I) {
      T += dt; const a = e.yaw;
      if (phase === 'feu') { const n = Math.floor(T / 0.8); if (n !== this.n) { this.n = n; if (n < 3) { J.gros(3 - n); sfx.move(); } } if (T > 2.4) { phase = 'course'; J.gros('Partez !'); sfx.good(); J.chrono = true; B.quack(); } }
      const course = phase === 'course', gaz = !course ? (phase === 'fini' ? -0.6 : 0) : J.tactile ? (I.y > 0.6 ? -1 : 1) : clamp(-I.y, -1, 1), x = course ? I.x : 0, hors = avance(e) > 8.2, der = I.tenu && course && e.v > 10 && !e.air;
      // moteur, freins, herbe qui ralentit
      if (vit > 0) vit -= dt; const max = (hors ? 15 : 28) + (vit > 0 ? 7 : 0);
      if (!e.air) { if (gaz > 0) e.v += (e.v < max ? (K.neige ? 13 : 15) * gaz * (1 - e.v / (max + 6)) + 3 : -14) * dt; else if (gaz < 0) e.v += (e.v > 0 ? -26 : -9) * dt; else e.v -= e.v * 0.7 * dt; if (e.v > max) e.v = mix(e.v, max, doux(1.6, dt)); e.v = Math.max(e.v, -8); if (phase === 'fini') e.v = Math.max(0, e.v); }
      e.dir = mix(e.dir, x, doux(8, dt)); const prise = clamp(Math.abs(e.v) / 9, 0, 1) * (1 - clamp((Math.abs(e.v) - 16) / 60, 0, 0.35)); e.yaw -= e.dir * (der ? 2.5 : 1.75) * prise * Math.sign(e.v || 1) * (e.air ? 0.3 : 1) * dt; if (phase === 'fini') { const q = K.CS[(e.k + 6) % NC]; e.yaw += ecart(Math.atan2(q.x - e.x, q.z - e.z) - e.yaw) * dt * 2; }
      e.cap += ecart(e.yaw - e.cap) * doux(e.air ? 0.6 : der ? 2.4 : K.neige ? 3.6 : 7, dt); e.x += Math.sin(e.cap) * e.v * dt; e.z += Math.cos(e.cap) * e.v * dt;
      if (der) { this.der = (this.der || 0) + dt * Math.abs(e.dir); } else { if (this.der > 0.7) { vit = 1.6; sfx.good(); J.msg('Turbo !', 0.9); } this.der = 0; }
      const q = v.set(e.x, 0, e.z), hit = W.pousse(q, 1.7); if (hit) { e.x = q.x; e.z = q.z; const f = -(Math.sin(e.cap) * hit.x + Math.cos(e.cap) * hit.z) * Math.sign(e.v); if (f > 0.25 && e.v > 7) { sfx.bad(); J.camera.tremble = 0.4; J.P.boum(e.x - hit.x * 1.6, e.y + 1, e.z - hit.z * 1.6, 14, POUSSE(), 5); } if (f > 0) { e.v *= 1 - f * 0.5; e.yaw += ecart(Math.atan2(hit.x + Math.sin(e.yaw), hit.z + Math.cos(e.yaw)) - e.yaw) * 0.12; } }
      if (surLeSol(e, W.y(e.x, e.z), dt, { colle: 3.4, g: 20 }) && e.pose > 0.45) { J.P.boum(e.x, e.y + 0.3, e.z, 18, POUSSE(), 5); J.camera.tremble = 0.25; if (e.pose > 0.8) J.msg('Quel saut !', 1); }
      // Citron : suit la piste, un peu plus lent quand il est devant, un peu plus rapide quand il est derrière
      { const k = (Math.round(c.fait) % NC + NC) % NC, p2 = K.CS[(k + 7) % NC], p3 = K.CS[(k + 16) % NC], o = Math.sin(c.fait * 0.05) * 3.2, a1 = Math.atan2(p3.x - p2.x, p3.z - p2.z), bx = p2.x + Math.cos(a1) * o, bz = p2.z - Math.sin(a1) * o, but = Math.atan2(bx - c.x, bz - c.z), vir = Math.abs(ecart(a1 - c.yaw)), ge = c.fait - e.fait; c.dir = mix(c.dir, clamp(-ecart(but - c.yaw) * 2.4, -1, 1), doux(8, dt)); c.yaw += ecart(but - c.yaw) * doux(3.4, dt); c.cap = c.yaw; const vb = phase === 'feu' ? 0 : c.fait > N + 4 ? 6 : clamp(24.4 + J.niv * 0.9 - vir * (5 - J.niv) - ge * 0.16 - (ge < 0 && ge > -9 ? 4 : 0), 14, 27.5 + J.niv); if (!c.air) c.v = mix(c.v, vb, doux(phase === 'feu' ? 9 : 1.3, dt)); c.x += Math.sin(c.yaw) * c.v * dt; c.z += Math.cos(c.yaw) * c.v * dt; surLeSol(c, W.y(c.x, c.z), dt, { colle: 3.4, g: 20 }); avance(c);
        const dx = c.x - e.x, dz = c.z - e.z, d = Math.hypot(dx, dz); if (d < 4 && d > 0.01 && Math.abs(c.y - e.y) < 2.5) { const m = (4 - d) / 2; e.x -= dx / d * m; e.z -= dz / d * m; c.x += dx / d * m; c.z += dz / d * m; } }
      pose(autos[0], e, dt); pose(autos[1], c, dt); assieds(B, autos[0], e, t); assieds(C, autos[1], c, t + 3);
      const s = Math.sin(e.yaw), k = Math.cos(e.yaw); tr.forEach((f, i) => { const o = i ? 1.72 : -1.72; f.ajoute(e.x - s * 2.1 + k * o, e.y + 0.06, e.z - k * 2.1 - s * o, k, -s, e.air || !(der || Math.abs(e.dir) > 0.75 || gaz < 0)); f.maj(0); });
      fumee += dt * (e.air ? 0 : (der ? 42 : 13) * clamp(e.v / 16, 0, 1.3)); while (fumee > 1) { fumee--; const o = Math.random() < 0.5 ? 1.6 : -1.6; J.P.jette(e.x - s * 2.6 + k * o, e.y + 0.4, e.z - k * 2.6 - s * o, (Math.random() - 0.5) * 2, 1 + Math.random(), (Math.random() - 0.5) * 2, POUSSE()); }
      if (course && Math.abs(e.v) < 2 && (J.tactile || I.y < -0.3)) coince += dt; else coince = 0; if (coince > 1.8 || (e.d > 45 && !e.air) || I.remet) { coince = 0; const p = K.CS[e.k], n = K.CS[(e.k + 2) % NC]; e.x = p.x; e.z = p.z; e.yaw = e.cap = Math.atan2(n.x - p.x, n.z - p.z); e.y = W.y(p.x, p.z); e.v = 6; e.air = false; e.vy = 0; J.camera.saute = true; }
      J.camera.suit(v.set(e.x, e.y + 0.4, e.z), mix(e.yaw, e.cap, 0.6), { dist: 12.5 + e.v * 0.09, haut: 5.4, regard: 2.4, avant: 5, fov: 50 + clamp(e.v, 0, 40) * 0.42, vite: 5 }); son(clamp(e.v / 40, 0, 0.6), 1, clamp(Math.abs(e.v) / 32 + (gaz > 0 ? 0.12 : 0), 0, 1));
      J.E.maj(dt, [v.set(e.x, e.y + 1.6, e.z)], 3.6, (p) => J.gagne(p));
      const tr2 = Math.floor(e.fait / NC) + 1; if (course && tr2 > tours) { tours = tr2; if (tours <= TOURS) { J.gros(tours === TOURS ? 'Dernier tour !' : 'Tour ' + tours); sfx.open(); J.E.L.forEach((p) => { if (p.pris) { p.pris = false; p.k = 0; } }); J.E.total = J.E.L.length * TOURS; } }
      J.place = e.fait >= c.fait ? 1 : 2; J.tour = `${Math.min(tours, TOURS)}/${TOURS}`;
      if (course && e.fait >= N) { phase = 'fini'; T = 0; this.gagne = c.fait < N; J.chrono = false; sfx.win(); J.gros(this.gagne ? 'Premier !' : 'Arrivée !'); J.P.boum(e.x, e.y + 5, e.z, 90, confetti, 12); if (this.gagne) J.bonus(5); } if (phase === 'fini' && T > 2.6) J.fini({ premier: this.gagne }); void a;
    },
    _etat: () => ({ phase, e, c }),
  };
}

// ============================================================ VEDETTE
const BOUCLES = [[[50, 154], [108, 160], [170, 176], [196, 216], [176, 262], [124, 274], [66, 256], [6, 240], [-52, 262], [-112, 286], [-176, 268], [-208, 222], [-178, 182], [-116, 176], [-56, 166], [0, 158]],
  [[52, 156], [120, 158], [186, 178], [214, 226], [204, 284], [160, 326], [112, 300], [70, 322], [30, 372], [-26, 388], [-74, 350], [-60, 296], [-104, 262], [-156, 292], [-204, 326], [-252, 292], [-250, 234], [-206, 194], [-152, 200], [-104, 176], [-50, 168], [0, 160]],
  [[56, 156], [128, 160], [198, 186], [236, 238], [226, 300], [172, 344], [196, 398], [156, 448], [92, 438], [62, 384], [14, 352], [-36, 390], [-60, 446], [-120, 456], [-160, 408], [-128, 352], [-164, 304], [-226, 324], [-278, 288], [-272, 226], [-220, 190], [-166, 214], [-112, 192], [-52, 170], [0, 160]]];
// rochers et tremplins flottants des niveaux 2 et 3
const ROCS = [[], [[86, 268, 7], [118, 352, 9], [70, 420, 8], [-14, 318, 8], [-116, 326, 10], [-170, 246, 7], [-226, 258, 7], [172, 262, 6], [242, 262, 8], [-20, 442, 7]], [[86, 262, 7], [196, 330, 7], [126, 392, 8], [20, 420, 9], [-14, 318, 8], [-98, 402, 9], [-186, 366, 9], [-222, 262, 9], [-100, 300, 7], [250, 340, 9], [108, 492, 8], [-312, 250, 8]]];
const SAUTS = [[], [[3, 0.5], [12, 0.5]], [[3, 0.5], [7, 0.5], [12, 0.5], [18, 0.5]]];
export function bateau(J) {
  const { G, W } = J, B = G.bleuet, C = G.citron, g = place('horsbord', G.scene, 7.4, 0, 129, { mats: { carros: peinture(0x1f9fd0) } }), b = place('boueetub', G.scene, 6.6, 0, 118.5, { ry: 0 }); g.rotation.order = b.rotation.order = 'YXZ';
  const PAR = BOUCLES.map((Bo, n) => { const gr = new THREE.Group(); gr.visible = false; G.scene.add(gr); const cr = new THREE.CatmullRomCurve3(Bo.map(([x, z]) => new V3(x, 0, z)), true, 'centripetal'); const P = Bo.map(([x, z], i) => { const a = Bo[(i + Bo.length - 1) % Bo.length], q = Bo[(i + 1) % Bo.length], d = Math.atan2(q[0] - a[0], q[1] - a[1]); return { x, z, d, g: [-1, 1].map((k) => place('porteau', gr, x + Math.cos(d) * k * 8.5, 0, z - Math.sin(d) * k * 8.5, { mats: { carros: k > 0 ? VERT : ROUGE } })) }; });
    const rocs = ROCS[n].map(([x, z, r], i) => { for (let k = 0; k < 3; k++) place('roche' + (1 + (i + k) % 3), gr, x + Math.sin(k * 2.2 + i) * r * 0.45, -2.2, z + Math.cos(k * 2.2 + i) * r * 0.45, { s: r * (0.62 - k * 0.12), ry: i * 2 + k }); if (i % 3 === 0) place('palmier' + (1 + i % 3), gr, x, r * 0.62, z, { s: 0.7, ry: i }); return { x, z, r: r * 1.05 }; });
    const sauts = SAUTS[n].map(([i, u]) => { const A = P[i], Bb = P[(i + 1) % P.length], d = Math.atan2(Bb.x - A.x, Bb.z - A.z), x = A.x + (Bb.x - A.x) * u, z = A.z + (Bb.z - A.z) * u, g = place('tremplin', gr, x, -0.35, z, { ry: d + Math.PI, mats: { carros: ROUGE } }); return { x, z, s: Math.sin(d), c: Math.cos(d), g }; });
    return { gr, cr, P, rocs, sauts }; }); let X = PAR[0], P = X.P; const PRB = [[-7, -0.2], [-3, 0.15], [1, 0.8], [4.5, 1.75], [7, 2.3]];
  const rampe = (x, z) => { for (const t of X.sauts) { const dx = x - t.x, dz = z - t.z, u = dx * t.s + dz * t.c, l = dx * t.c - dz * t.s; if (Math.abs(l) > 4.6 || u < -7 || u > 7) continue; let i = 0; while (i < 3 && u > PRB[i + 1][0]) i++; return mix(PRB[i][1], PRB[i + 1][1], (u - PRB[i][0]) / (PRB[i + 1][0] - PRB[i][0])); } return -9; };
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(3 * 14), 3)); const corde = new THREE.Line(geo, new THREE.LineBasicMaterial({ color: 0xf7f2e4 })); corde.frustumCulled = false; corde.visible = false; G.scene.add(corde);
  const sil = [new Trace(G.scene, { n: 120, w: 0.6, color: 0xeefaff, a: 0.55, ouvre: 1.5 }), new Trace(G.scene, { n: 70, w: 0.7, color: 0xeefaff, a: 0.4, ouvre: 0.7 })]; let houle = 1; const onde = (x, z, t) => (Math.sin(x * 0.09 + t * 1.3) * 0.16 + Math.sin(z * 0.12 - t * 1.1) * 0.14) * houle;
  W.anim.push((dt, t) => { if (!g.visible) return; P.forEach((p, i) => p.g.forEach((q) => { q.position.y = onde(q.position.x, q.position.z, t) - 0.1; q.rotation.z = Math.sin(t * 1.4 + i) * 0.06; const s = p.vu ? 0.75 : 1; q.scale.setScalar(s); })); if (!actif) { g.position.set(7.4, -0.1 + Math.sin(t * 1.3) * 0.08, 129); g.rotation.set(0, 0, Math.sin(t) * 0.03); b.position.set(6.8, Math.sin(t * 1.5 + 1) * 0.07, 119.6); b.rotation.set(0, 0, 0); } });
  let e, u, phase, T, suiv, actif = false, turbo = 0, recharge = 0, em = 0; const LC = 11;
  const etoiles = () => { const E = []; const nn = Math.round(X.cr.getLength() / 16), pts = X.cr.getSpacedPoints(nn); for (let i = 1; i < nn; i++) { const p = pts[i], q = pts[(i + 1) % nn], d = Math.atan2(q.x - p.x, q.z - p.z), o = [0, 8, -8, 0, 5, -5][i % 6]; if (P.some((r) => Math.hypot(r.x - p.x, r.z - p.z) < 6) || i % 3 === 2 || X.rocs.some((r) => Math.hypot(r.x - p.x, r.z - p.z) < r.r + 10)) continue; E.push({ x: p.x + Math.cos(d) * o, z: p.z - Math.sin(d) * o, y: 1.9, h: 6, t: 1 }); } return E; };
  return {
    nom: 'La Balade en vedette', bateau: g, bouee: b, debut() { X.gr.visible = false; X = PAR[J.niv]; P = X.P; X.gr.visible = true; houle = [1, 1.3, 2.2][J.niv]; actif = true; phase = 'feu'; T = 0; J.temps = 0; suiv = 0; turbo = recharge = 0; P.forEach((p) => { p.vu = false; }); const x = 9, z = 146, a = 1.35; e = { x, z, yaw: a, cap: a, v: 0, y: 0, vy: 0, dir: 0, ta: 0 }; u = { x: x - Math.sin(a) * LC, z: z - Math.cos(a) * LC, vx: 0, vz: 0, yaw: a, inc: 0 }; J.E.pose(etoiles()); corde.visible = true; sil.forEach((q) => q.efface()); J.camera.saute = true; },
    arrete() { actif = false; X.gr.visible = false; houle = 1; corde.visible = false; sil.forEach((q) => q.efface()); P.forEach((p) => { p.vu = false; }); }, fin: { x: 0, z: 128, yaw: Math.PI },
    maj(dt, t, I) {
      T += dt; if (phase === 'feu') { const n = Math.floor(T / 0.8); if (n !== this.n) { this.n = n; if (n < 3) { J.gros(3 - n); sfx.move(); } } if (T > 2.4) { phase = 'course'; J.gros('Partez !'); sfx.good(); J.chrono = true; C.quack(); } }
      const course = phase === 'course', gaz = !course ? 0 : J.tactile ? (I.y > 0.6 ? -1 : 1) : clamp(-I.y, -1, 1); recharge = Math.max(0, recharge - dt); turbo = Math.max(0, turbo - dt); if (I.a && course && !recharge) { turbo = 1.8; recharge = 4.5; sfx.jump(); J.msg('Turbo !', 0.8); }
      const max = turbo > 0 ? 33 : 23; if (gaz > 0) e.v += (e.v < max ? (turbo > 0 ? 24 : 12) * gaz * (1 - e.v / (max + 5)) + 1.5 : 0) * dt; else if (gaz < 0) e.v += (e.v > 0 ? -16 : -6) * dt; e.v -= e.v * (gaz > 0 ? 0.02 : 0.55) * dt; if (e.v > max) e.v = mix(e.v, max, doux(1.2, dt)); e.v = Math.max(-5, e.v);
      e.dir = mix(e.dir, course ? I.x : 0, doux(5, dt)); e.yaw -= e.dir * 1.55 * clamp(Math.abs(e.v) / 9, 0.15, 1) * Math.sign(e.v || 1) * dt; e.cap += ecart(e.yaw - e.cap) * doux(3, dt);
      let nx = e.x + Math.sin(e.cap) * e.v * dt, nz = e.z + Math.cos(e.cap) * e.v * dt; const fond = (x, z) => W.land.at(x, z) > -1.3 || Math.abs(x) < 6 && z < 145; // plage, île, ponton
      if (fond(nx, nz)) { const g1 = W.land.at(nx + 1, nz) - W.land.at(nx - 1, nz), g2 = W.land.at(nx, nz + 1) - W.land.at(nx, nz - 1), l = Math.hypot(g1, g2) || 1; nx = e.x - g1 / l * 6 * dt; nz = e.z - g2 / l * 6 * dt + (Math.abs(nx) < 6 && nz < 145 ? 6 * dt : 0); e.v *= Math.exp(-dt * 5); const a = Math.atan2(-g1, -g2); e.yaw += ecart(a - e.yaw) * dt * 2.2; if (!this.tape) { sfx.bad(); J.msg('Attention, le bord !', 1.2); } this.tape = 1; } else this.tape = Math.max(0, (this.tape || 0) - dt);
      for (const r of X.rocs) { const dx = nx - r.x, dz = nz - r.z, d = Math.hypot(dx, dz), m = r.r + 2.2; if (d < m) { nx = r.x + dx / d * m; nz = r.z + dz / d * m; if (e.v > 9) { sfx.bad(); J.camera.tremble = 0.4; J.P.boum(nx - dx / d * 2, 1, nz - dz / d * 2, 26, ECUME, 8); } e.v *= Math.exp(-dt * 5); e.yaw += ecart(Math.atan2(dx + Math.sin(e.yaw) * d, dz + Math.cos(e.yaw) * d) - e.yaw) * dt * 4; } }
      const dc = Math.hypot(nx, nz - 270); if (dc > 380) { const a = Math.atan2(-nx, 270 - nz); e.yaw += ecart(a - e.yaw) * dt * 2.5; } e.x = nx; e.z = nz;
      const ra = rampe(e.x, e.z), hb = Math.max(onde(e.x, e.z, t), ra); { const o = e.o ||= { y: hb, vy: 0, air: false, vol: 0 }; if (surLeSol(o, hb, dt, { colle: 4.2, g: 20 }) && o.pose > 0.4) { J.P.boum(e.x, 0.5, e.z, 46, ECUME, 10); sfx.good(); J.msg('Quel saut !', 1); J.bonus(2); } }
      const hv = e.o.y, saut = e.o.air ? 0 : Math.sin(T * (3 + e.v * 0.12)) * 0.12 * clamp(e.v / 20, 0, 1.4); e.y = hv + saut + clamp(e.v / 23, 0, 1.3) * 0.25; e.ta = mix(e.ta, clamp(e.v / 23, 0, 1.4) * 0.09 + (turbo > 0 ? 0.08 : 0), doux(3, dt)); g.position.set(e.x, e.y, e.z); g.rotation.set(-e.ta - clamp((e.o.air ? e.o.vy * 0.04 : ra > -1 ? 0.22 : 0), -0.3, 0.4) + Math.cos(T * 4) * 0.012, e.yaw, e.dir * 0.3 * clamp(e.v / 18, 0, 1)); g.updateMatrixWorld(true);
      v.set(0, 1.96 - 1.36 * 1.2 - 0.05, -1).applyMatrix4(g.matrixWorld); B.root.position.copy(v); B.root.rotation.set(-e.ta, e.yaw, g.rotation.z, 'YXZ'); posture(B, { ...POSE.assis, penche: e.dir * 0.12, regard: -e.dir * 0.4, bec: turbo > 0 ? 0.3 : 0 }, t);
      // la bouée de Citron : tirée par la corde, elle glisse vers l’extérieur dans les virages
      const hx = e.x - Math.sin(e.yaw) * 4.4, hz = e.z - Math.cos(e.yaw) * 4.4, f = Math.exp(-dt * 0.55), L0 = LC - 4.4; u.vx *= f; u.vz *= f; let ux = u.x + u.vx * dt, uz = u.z + u.vz * dt; const dx = ux - hx, dz = uz - hz, d = Math.hypot(dx, dz) || 1; if (d > L0) { ux = hx + dx / d * L0; uz = hz + dz / d * L0; u.vx = (ux - u.x) / dt; u.vz = (uz - u.z) / dt; } const vm = Math.hypot(u.vx, u.vz); if (vm > 46) { u.vx *= 46 / vm; u.vz *= 46 / vm; } u.x = ux; u.z = uz; const cap = Math.atan2(hx - ux, hz - uz), lat = ecart(cap - e.yaw); u.yaw += ecart(cap - u.yaw) * doux(6, dt); u.inc = mix(u.inc, clamp(lat * 0.45, -0.4, 0.4), doux(5, dt));
      const uy = onde(ux, uz, t) + Math.abs(Math.sin(T * 5.3)) * 0.28 * clamp(vm / 22, 0, 1.4); b.position.set(ux, uy, uz); b.rotation.set(-0.12 * clamp(vm / 20, 0, 1), u.yaw, -u.inc); C.root.position.set(ux, uy + 0.95 - 1.36 * 1.2 + 0.1, uz); C.root.rotation.set(-0.1, u.yaw, -u.inc, 'YXZ'); posture(C, { ...POSE.assis, hanche: 1.5, genou: 0.7, penche: u.inc * 0.5, bec: vm > 26 ? 0.35 : 0, regard: Math.sin(t) * 0.3 }, t);
      { const A = geo.attributes.position, tx = ux + Math.sin(u.yaw) * 1.7, tz = uz + Math.cos(u.yaw) * 1.7, mou = clamp((L0 - d) * 0.3, 0, 1); for (let i = 0; i < 14; i++) { const k = i / 13; A.setXYZ(i, mix(hx, tx, k), mix(e.y + 1.5, uy + 0.7, k) - Math.sin(k * Math.PI) * mou, mix(hz, tz, k)); } A.needsUpdate = true; }
      const s = Math.sin(e.yaw), k = Math.cos(e.yaw); sil[0].ajoute(e.x - s * 4, 0.12, e.z - k * 4, k, -s, e.v < 4); sil[1].ajoute(ux, 0.12, uz, Math.cos(u.yaw), -Math.sin(u.yaw), vm < 4); sil.forEach((q) => q.maj(dt));
      em += dt * clamp(e.v / 20, 0, 1.6) * (34 + Math.abs(e.dir) * 60); while (em > 1) { em--; const o = Math.random() < 0.5 + e.dir * 0.4 ? -1 : 1; J.P.jette(e.x + s * 1.5 + k * o * 1.6, 0.4, e.z + k * 1.5 - s * o * 1.6, k * o * (3 + Math.random() * 5) + s * e.v * 0.3, 2 + Math.random() * 3.5, -s * o * (3 + Math.random() * 5) + k * e.v * 0.3, ECUME); if (vm > 12 && Math.random() < 0.5) J.P.jette(ux, 0.3, uz, (Math.random() - 0.5) * 6, 2 + Math.random() * 2.5, (Math.random() - 0.5) * 6, ECUME); }
      J.camera.suit(v.set(e.x, Math.max(0, e.y), e.z), mix(e.yaw, e.cap, 0.5), { dist: 20 + e.v * 0.1, haut: 8.2, regard: 1.6, avant: 3, fov: 50 + clamp(e.v, 0, 36) * 0.4, vite: 3.6 }); son(clamp(e.v / 40, 0, 0.6), 0.8, clamp(Math.abs(e.v) / 34 + (gaz > 0 ? 0.08 : 0), 0, 1));
      J.E.maj(dt, [v.set(e.x, 1.6, e.z), C.root.position], 3.7, (p) => J.gagne(p));
      if (course) { const p = P[suiv]; J.cible.set(p.x, 4.5, p.z); if (Math.hypot(p.x - e.x, p.z - e.z) < 9.5) { p.vu = true; suiv++; sfx.click(); J.bonus(1); turbo = Math.max(turbo, 0.5); J.P.boum(p.x, 2, p.z, 24, ECUME, 8); if (suiv >= P.length) { phase = 'fini'; T = 0; J.chrono = false; sfx.win(); J.gros('Bravo !'); J.P.boum(e.x, 5, e.z, 90, confetti, 12); } } J.tour = `${suiv}/${P.length}`; }
      if (phase === 'fini') { J.cible.y = -99; if (T > 2.4) J.fini({}); }
    },
    _etat: () => ({ phase, e, u, but: P[suiv] }), P,
  };
}


