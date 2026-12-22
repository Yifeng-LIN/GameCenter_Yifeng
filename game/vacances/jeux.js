// Les quatre activités : descente à ski, course de 4x4, balade en vedette et parcours dans les arbres.
// Chaque activité a : debut(), maj(dt, t, I), arrete(), et des étoiles à attraper. I = { x, y, a (appui), tenu, tactile }.
import * as THREE from 'three';
import { place } from '../js/gfx/flora.js';
import { sfx } from '../js/audio.js';
import { PISTE, pisteX, pisteDir, CS, CL, ACRO, peinture } from './monde.js';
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
  const L = W.lift; let e, c, phase, T, siege, vus, neigeT = 0;
  const suivant = (s) => { let b = L.sieges[0], bd = 1e9; for (const q of L.sieges) { const d = (q.s - s + L.LEN) % L.LEN; if (d < bd) { bd = d; b = q; } } return b; };
  const etoiles = () => { const E = []; W.portes.forEach((p, i) => { E.push({ x: p.x, z: p.z, y: W.land.at(p.x, p.z) + 2.2, h: 5 }); if (i % 2) { const z = p.z + 13.5, x = pisteX(z) + (i % 4 === 1 ? -4 : 4); E.push({ x, z, y: W.land.at(x, z) + 2, h: 5 }); } }); for (const t of W.tremplins) for (const k of [16, 21, 26]) { const x = t.x + t.s * k, z = t.z + t.c * k; E.push({ x, z, y: W.land.at(x, z) + 6.4 - Math.abs(k - 19) * 0.14, h: 4.5 }); } return E; };
  const enHaut = () => { phase = 'depart'; T = 0; L.v = 7; const z = PISTE.haut + 6, x = pisteX(z); e = { x, z, yaw: 0, v: 0, y: W.yPiste(x, z), vy: 0, air: false, vol: 0, inc: 0 }; c = { x: x + 4, z: z + 1, v: 0, y: 0, vy: 0, yaw: 0, inc: 0, air: false }; c.y = W.yPiste(c.x, c.z); tr.forEach((q) => q.efface()); sk.forEach((g) => cache(g, true)); J.camera.saute = true; J.msg('Prêt ? Appuie pour partir !', 3); J.temps = 0; };
  return {
    nom: 'La Descente', debut() { J.E.pose(etoiles()); W.bonshommes.forEach((b) => { b.vivant = true; b.g.visible = true; }); phase = 'monte'; T = 0; siege = suivant(3); const de = (siege.s - 3 + L.LEN) % L.LEN; L.sieges.forEach((q) => { q.s = (q.s - de + L.LEN) % L.LEN; }); L.v = 15; sk.forEach((g) => cache(g, true)); vus = 0; J.camera.saute = true; J.msg(J.tactile ? 'En route pour le sommet !' : 'En route pour le sommet ! (Espace : arriver tout de suite)', 3.5); },
    arrete() { sk.forEach((g) => cache(g, false)); tr.forEach((q) => q.efface()); L.v = 7; W.bonshommes.forEach((b) => { b.g.visible = true; }); },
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
        const d = pisteDir(e.z), dx = e.x - pisteX(e.z), oeuf = I.y < -0.4 && phase === 'descend', frein = I.y > 0.5 || phase === 'arrive';
        // virages : le caneton tourne, et ses skis se remettent doucement dans la pente
        e.inc = mix(e.inc, I.x, doux(7, dt)); if (phase === 'descend') { e.yaw -= e.inc * (oeuf ? 1.35 : 1.95) * (e.air ? 0.35 : 1) * dt; e.yaw += ecart(d - e.yaw) * (Math.abs(I.x) > 0.2 ? 0.35 : 1.3) * dt; } else e.yaw += ecart(Math.atan2(2 - e.x, 24) - e.yaw) * 2 * dt; e.yaw = d + clamp(ecart(e.yaw - d), -1.15, 1.15);
        const s = Math.sin(e.yaw), k = Math.cos(e.yaw), pente = (W.land.at(e.x, e.z) - W.land.at(e.x + s * 1.5, e.z + k * 1.5)) / 1.5;
        if (!e.air) e.v += (pente * 34 - e.v * e.v * (oeuf ? 0.0125 : 0.0215) - Math.abs(e.inc) * e.v * 0.1 - (frein ? 13 : 0)) * dt; if (phase === 'descend') e.v = Math.max(e.v, 5); else e.v = Math.max(0, e.v * Math.exp(-dt * 0.9));
        e.x += s * e.v * dt; e.z += k * e.v * dt;
        // bords de la piste : un talus de neige molle ramène vers le milieu
        const bx = pisteX(e.z), ec = e.x - bx; if (Math.abs(ec) > 22 && e.z < PISTE.bas) { e.x = bx + Math.sign(ec) * 22; e.yaw = mix(e.yaw, d - Math.sign(ec) * 0.25, doux(6, dt)); e.v *= Math.exp(-dt * 0.8); for (let i = 0; i < 2; i++) J.P.jette(e.x, e.y + 0.4, e.z, (Math.random() - 0.5) * 4 - Math.sign(ec) * 3, 3 + Math.random() * 3, k * e.v * 0.4, NEIGE); }
        if (I.a && !e.air && phase === 'descend') { e.air = true; e.vol = 0; e.vy = Math.max(e.vy, -2) + 8.5; sfx.jump(); }
        const sol = e.z < PISTE.bas + 10 ? W.yPiste(e.x, e.z) : W.y(e.x, e.z), atterrit = surLeSol(e, sol, dt); if (atterrit && e.pose > 0.7) { sfx.good(); J.P.boum(e.x, e.y + 0.2, e.z, 26, NEIGE, 7); if (e.pose > 1) J.msg('Quel saut !', 1); }
        for (const b of W.bonshommes) if (b.vivant && Math.hypot(b.x - e.x, b.z - e.z) < 2.3 && e.y - W.y(b.x, b.z) < 4) { b.vivant = false; b.g.visible = false; e.v *= 0.5; J.P.boum(b.x, e.y + 2, b.z, 60, { ...NEIGE, taille: 0.9, vie: 1 }, 9); sfx.bad(); J.camera.tremble = 0.4; J.msg('Oups, le bonhomme de neige !', 1.4); }
        // gerbes de neige dans les virages
        neigeT += dt * (Math.abs(e.inc) * 70 + (frein ? 60 : 8)) * Math.min(1, e.v / 14); while (neigeT > 1) { neigeT--; if (!e.air) { const o = Math.sign(e.inc || 1); J.P.jette(e.x - s * 1.4 + k * o * 0.8, e.y + 0.15, e.z - k * 1.4 - s * o * 0.8, k * o * (2 + Math.random() * 4) + s * e.v * 0.35, 2 + Math.random() * 3, -s * o * (2 + Math.random() * 4) + k * e.v * 0.35, NEIGE); } }
        B.root.position.set(e.x, e.y, e.z); const inc = Math.atan(pente) * (e.air ? 0.3 : 1); B.root.rotation.set(inc * 0.9, e.yaw - e.inc * 0.25, e.inc * 0.4, 'YXZ'); posture(B, { ...(oeuf ? POSE.oeuf : POSE.ski), hanche: (oeuf ? 1.25 : 0.85) + (e.choc || 0) * 0.5, penche: -e.inc * 0.12, regard: -e.inc * 0.3, bec: e.air ? 0.3 : 0 }, t); e.choc = Math.max(0, (e.choc || 0) - dt * 3);
        tr[0].ajoute(e.x - s * 1.6, e.y + 0.05, e.z - k * 1.6, k, -s, e.air); tr[0].maj(0);
        // Citron slalome à côté, jamais très loin
        const gap = c.z - e.z, pc = W.portes.find((p) => p.z > c.z + 3); let but = pc ? pc.x - (pc.x - pisteX(pc.z)) * 0.45 : 3; if (Math.abs(gap) < 9 && Math.abs(but - e.x) < 4.5) but = e.x + (c.x > e.x ? 5 : -5); const vc = phase === 'arrive' && c.z > -58 ? 0 : clamp((e.v || 12) - (gap - 6) * 0.5 + 3 * Math.sin(t * 0.5), 5, 27); c.v = mix(c.v, vc, doux(2, dt)); if (c.z > -52) c.v = 0; const dl = clamp((but - c.x) * 0.9, -8, 8), ay = Math.atan2(dl, Math.max(6, c.v)); c.inc = mix(c.inc, clamp(ecart(c.yaw - ay) * 3, -1, 1), doux(5, dt)); c.yaw += ecart(ay - c.yaw) * doux(3.5, dt);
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
  const autos = [fais(0x2f86e0), fais(0xf2b51d)], tr = [-1, 1].map(() => new Trace(G.scene, { n: 110, w: 0.34, color: 0x3a2412, a: 0.34 })), parc = [[119, 1, 0.5], [105, -4, 0.5]];
  const gare = () => autos.forEach((g, i) => { const [x, z, a] = parc[i]; g.position.set(x, W.y(x, z), z); g.rotation.set(0, a, 0); }); gare();
  let e, c, phase, T, fumee = 0, tours, coince = 0, vit = 0; const TOURS = 2, N = NC * TOURS;
  const depart = (dec) => { const p = CS[(NC - 6) % NC], q = CS[(NC - 4) % NC], a = Math.atan2(q.x - p.x, q.z - p.z); const x = p.x + Math.cos(a) * dec, z = p.z - Math.sin(a) * dec; return { x, z, yaw: a, cap: a, v: 0, y: W.y(x, z), vy: 0, air: false, vol: 0, k: NC - 6, fait: -6, dir: 0, rou: 0, pi: 0, ro: 0 }; };
  const etoiles = () => { const E = []; for (let i = 10; i < NC; i += 10) { const p = CS[i], q = CS[(i + 1) % NC], a = Math.atan2(q.x - p.x, q.z - p.z), o = [0, 4, -4, 2][(i / 10) % 4], x = p.x + Math.cos(a) * o, z = p.z - Math.sin(a) * o; E.push({ x, z, y: W.y(x, z) + 2.4, h: 6, t: 1 }); } return E; };
  const assieds = (d, g, o, t) => { v.set(0, 2.77 - 1.36 * 1.2 - 0.1, -0.7).applyMatrix4(g.matrixWorld); d.root.position.copy(v); d.root.rotation.set(g.rotation.x, g.rotation.y, g.rotation.z, 'YXZ'); posture(d, { ...POSE.assis, penche: o.dir * 0.16, regard: -o.dir * 0.35, bec: o.air ? 0.3 : 0 }, t); };
  const pose = (g, o, dt) => { const s = Math.sin(o.yaw), k = Math.cos(o.yaw), h = (a, b) => W.y(o.x + s * a + k * b, o.z + k * a - s * b); if (!o.air) { o.pi = mix(o.pi, Math.atan2(h(-2.2, 0) - h(2.2, 0), 4.4), doux(12, dt)); o.ro = mix(o.ro, Math.atan2(h(0, 1.7) - h(0, -1.7), 3.4), doux(12, dt)); } else o.pi = mix(o.pi, clamp(-o.vy * 0.03, -0.35, 0.4), doux(2, dt)); o.rou += o.v * dt / 1.02; g.position.set(o.x, o.y + 0.02, o.z); g.rotation.set(o.pi, o.yaw, o.ro - o.dir * o.v * 0.0035); g.r.forEach((q, i) => { q.rotation.x = o.rou; q.rotation.y = i < 2 ? -o.dir * 0.45 : 0; q.position.y = 1.02 - (o.choc || 0) * 0.25; }); o.choc = Math.max(0, (o.choc || 0) - dt * 3); g.updateMatrixWorld(true); };
  const avance = (o) => { const [d, k] = W.presCircuit(o.x, o.z); let n = k - o.k; if (n > NC / 2) n -= NC; if (n < -NC / 2) n += NC; if (d < 24 && Math.abs(n) < 30) { o.fait += n; o.k = k; } o.d = d; return d; };
  return {
    nom: 'La Course de 4x4', autos, debut() { phase = 'feu'; T = 0; tours = 1; J.temps = 0; e = depart(-3.4); c = depart(3.4); J.E.pose(etoiles()); tr.forEach((q) => q.efface()); J.camera.saute = true; coince = 0; vit = 0; },
    arrete() { gare(); tr.forEach((q) => q.efface()); }, fin: { x: 110, z: 12, yaw: -1.4 },
    maj(dt, t, I) {
      T += dt; const a = e.yaw;
      if (phase === 'feu') { const n = Math.floor(T / 0.8); if (n !== this.n) { this.n = n; if (n < 3) { J.gros(3 - n); sfx.move(); } } if (T > 2.4) { phase = 'course'; J.gros('Partez !'); sfx.good(); J.chrono = true; B.quack(); } }
      const course = phase === 'course', gaz = !course ? (phase === 'fini' ? -0.6 : 0) : J.tactile ? (I.y > 0.6 ? -1 : 1) : clamp(-I.y, -1, 1), x = course ? I.x : 0, hors = avance(e) > 8.2, der = I.tenu && course && e.v > 10 && !e.air;
      // moteur, freins, herbe qui ralentit
      if (vit > 0) vit -= dt; const max = (hors ? 15 : 28) + (vit > 0 ? 7 : 0);
      if (!e.air) { if (gaz > 0) e.v += (e.v < max ? 15 * gaz * (1 - e.v / (max + 6)) + 3 : -14) * dt; else if (gaz < 0) e.v += (e.v > 0 ? -26 : -9) * dt; else e.v -= e.v * 0.7 * dt; if (e.v > max) e.v = mix(e.v, max, doux(1.6, dt)); e.v = Math.max(e.v, -8); if (phase === 'fini') e.v = Math.max(0, e.v); }
      e.dir = mix(e.dir, x, doux(8, dt)); const prise = clamp(Math.abs(e.v) / 9, 0, 1) * (1 - clamp((Math.abs(e.v) - 16) / 60, 0, 0.35)); e.yaw -= e.dir * (der ? 2.5 : 1.75) * prise * Math.sign(e.v || 1) * (e.air ? 0.3 : 1) * dt; if (phase === 'fini') { const q = CS[(e.k + 6) % NC]; e.yaw += ecart(Math.atan2(q.x - e.x, q.z - e.z) - e.yaw) * dt * 2; }
      e.cap += ecart(e.yaw - e.cap) * doux(e.air ? 0.6 : der ? 2.4 : 7, dt); e.x += Math.sin(e.cap) * e.v * dt; e.z += Math.cos(e.cap) * e.v * dt;
      if (der) { this.der = (this.der || 0) + dt * Math.abs(e.dir); } else { if (this.der > 0.7) { vit = 1.6; sfx.good(); J.msg('Turbo !', 0.9); } this.der = 0; }
      const q = v.set(e.x, 0, e.z), hit = W.pousse(q, 1.7); if (hit) { e.x = q.x; e.z = q.z; const f = -(Math.sin(e.cap) * hit.x + Math.cos(e.cap) * hit.z) * Math.sign(e.v); if (f > 0.25 && e.v > 7) { sfx.bad(); J.camera.tremble = 0.4; J.P.boum(e.x - hit.x * 1.6, e.y + 1, e.z - hit.z * 1.6, 14, TERRE, 5); } if (f > 0) { e.v *= 1 - f * 0.5; e.yaw += ecart(Math.atan2(hit.x + Math.sin(e.yaw), hit.z + Math.cos(e.yaw)) - e.yaw) * 0.12; } }
      if (surLeSol(e, W.y(e.x, e.z), dt, { colle: 3.4, g: 20 }) && e.pose > 0.45) { J.P.boum(e.x, e.y + 0.3, e.z, 18, TERRE, 5); J.camera.tremble = 0.25; if (e.pose > 0.8) J.msg('Quel saut !', 1); }
      // Citron : suit la piste, un peu plus lent quand il est devant, un peu plus rapide quand il est derrière
      { const k = (Math.round(c.fait) % NC + NC) % NC, p2 = CS[(k + 7) % NC], p3 = CS[(k + 16) % NC], o = Math.sin(c.fait * 0.05) * 3.2, a1 = Math.atan2(p3.x - p2.x, p3.z - p2.z), bx = p2.x + Math.cos(a1) * o, bz = p2.z - Math.sin(a1) * o, but = Math.atan2(bx - c.x, bz - c.z), vir = Math.abs(ecart(a1 - c.yaw)), ge = c.fait - e.fait; c.dir = mix(c.dir, clamp(-ecart(but - c.yaw) * 2.4, -1, 1), doux(8, dt)); c.yaw += ecart(but - c.yaw) * doux(3.4, dt); c.cap = c.yaw; const vb = phase === 'feu' ? 0 : c.fait > N + 4 ? 6 : clamp(24.4 - vir * 5 - ge * 0.16 - (ge < 0 && ge > -9 ? 4 : 0), 14, 27.5); if (!c.air) c.v = mix(c.v, vb, doux(phase === 'feu' ? 9 : 1.3, dt)); c.x += Math.sin(c.yaw) * c.v * dt; c.z += Math.cos(c.yaw) * c.v * dt; surLeSol(c, W.y(c.x, c.z), dt, { colle: 3.4, g: 20 }); avance(c);
        const dx = c.x - e.x, dz = c.z - e.z, d = Math.hypot(dx, dz); if (d < 4 && d > 0.01 && Math.abs(c.y - e.y) < 2.5) { const m = (4 - d) / 2; e.x -= dx / d * m; e.z -= dz / d * m; c.x += dx / d * m; c.z += dz / d * m; } }
      pose(autos[0], e, dt); pose(autos[1], c, dt); assieds(B, autos[0], e, t); assieds(C, autos[1], c, t + 3);
      const s = Math.sin(e.yaw), k = Math.cos(e.yaw); tr.forEach((f, i) => { const o = i ? 1.72 : -1.72; f.ajoute(e.x - s * 2.1 + k * o, e.y + 0.06, e.z - k * 2.1 - s * o, k, -s, e.air || !(der || Math.abs(e.dir) > 0.75 || gaz < 0)); f.maj(0); });
      fumee += dt * (e.air ? 0 : (der ? 42 : 13) * clamp(e.v / 16, 0, 1.3)); while (fumee > 1) { fumee--; const o = Math.random() < 0.5 ? 1.6 : -1.6; J.P.jette(e.x - s * 2.6 + k * o, e.y + 0.4, e.z - k * 2.6 - s * o, (Math.random() - 0.5) * 2, 1 + Math.random(), (Math.random() - 0.5) * 2, TERRE); }
      if (course && Math.abs(e.v) < 2 && (J.tactile || I.y < -0.3)) coince += dt; else coince = 0; if (coince > 1.8 || (e.d > 45 && !e.air) || I.remet) { coince = 0; const p = CS[e.k], n = CS[(e.k + 2) % NC]; e.x = p.x; e.z = p.z; e.yaw = e.cap = Math.atan2(n.x - p.x, n.z - p.z); e.y = W.y(p.x, p.z); e.v = 6; e.air = false; e.vy = 0; J.camera.saute = true; }
      J.camera.suit(v.set(e.x, e.y + 0.4, e.z), mix(e.yaw, e.cap, 0.6), { dist: 12.5 + e.v * 0.09, haut: 5.4, regard: 2.4, avant: 5, fov: 50 + clamp(e.v, 0, 40) * 0.42, vite: 5 }); son(clamp(e.v / 40, 0, 0.6), 1, clamp(Math.abs(e.v) / 32 + (gaz > 0 ? 0.12 : 0), 0, 1));
      J.E.maj(dt, [v.set(e.x, e.y + 1.6, e.z)], 3.6, (p) => J.gagne(p));
      const tr2 = Math.floor(e.fait / NC) + 1; if (course && tr2 > tours) { tours = tr2; if (tours <= TOURS) { J.gros('Dernier tour !'); sfx.open(); J.E.L.forEach((p) => { if (p.pris) { p.pris = false; p.k = 0; } }); J.E.total = J.E.L.length * 2; } }
      J.place = e.fait >= c.fait ? 1 : 2; J.tour = `${Math.min(tours, TOURS)}/${TOURS}`;
      if (course && e.fait >= N) { phase = 'fini'; T = 0; this.gagne = c.fait < N; J.chrono = false; sfx.win(); J.gros(this.gagne ? 'Premier !' : 'Arrivée !'); J.P.boum(e.x, e.y + 5, e.z, 90, confetti, 12); if (this.gagne) J.bonus(5); } if (phase === 'fini' && T > 2.6) J.fini({ premier: this.gagne }); void a;
    },
    _etat: () => ({ phase, e, c }),
  };
}

// ============================================================ VEDETTE
const BOUCLE = [[50, 154], [108, 160], [170, 176], [196, 216], [176, 262], [124, 274], [66, 256], [6, 240], [-52, 262], [-112, 286], [-176, 268], [-208, 222], [-178, 182], [-116, 176], [-56, 166], [0, 158]];
export function bateau(J) {
  const { G, W } = J, B = G.bleuet, C = G.citron, g = place('horsbord', G.scene, 7.4, 0, 129, { mats: { carros: peinture(0x1f9fd0) } }), b = place('boueetub', G.scene, 6.6, 0, 118.5, { ry: 0 }); g.rotation.order = b.rotation.order = 'YXZ';
  const cr = new THREE.CatmullRomCurve3(BOUCLE.map(([x, z]) => new V3(x, 0, z)), true, 'centripetal'), P = BOUCLE.map(([x, z], i) => { const a = BOUCLE[(i + BOUCLE.length - 1) % BOUCLE.length], n = BOUCLE[(i + 1) % BOUCLE.length], d = Math.atan2(n[0] - a[0], n[1] - a[1]); return { x, z, d, g: [-1, 1].map((k) => place('porteau', G.scene, x + Math.cos(d) * k * 8.5, 0, z - Math.sin(d) * k * 8.5, { mats: { carros: k > 0 ? VERT : ROUGE } })) }; });
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(3 * 14), 3)); const corde = new THREE.Line(geo, new THREE.LineBasicMaterial({ color: 0xf7f2e4 })); corde.frustumCulled = false; corde.visible = false; G.scene.add(corde);
  const sil = [new Trace(G.scene, { n: 120, w: 0.6, color: 0xeefaff, a: 0.55, ouvre: 1.5 }), new Trace(G.scene, { n: 70, w: 0.7, color: 0xeefaff, a: 0.4, ouvre: 0.7 })]; const onde = (x, z, t) => Math.sin(x * 0.09 + t * 1.3) * 0.16 + Math.sin(z * 0.12 - t * 1.1) * 0.14;
  W.anim.push((dt, t) => { if (!g.visible) return; P.forEach((p, i) => p.g.forEach((q) => { q.position.y = onde(q.position.x, q.position.z, t) - 0.1; q.rotation.z = Math.sin(t * 1.4 + i) * 0.06; const s = p.vu ? 0.75 : 1; q.scale.setScalar(s); })); if (!actif) { g.position.set(7.4, -0.1 + Math.sin(t * 1.3) * 0.08, 129); g.rotation.set(0, 0, Math.sin(t) * 0.03); b.position.set(6.8, Math.sin(t * 1.5 + 1) * 0.07, 119.6); b.rotation.set(0, 0, 0); } });
  let e, u, phase, T, suiv, actif = false, turbo = 0, recharge = 0, em = 0; const LC = 11;
  const etoiles = () => { const E = []; const pts = cr.getSpacedPoints(66); for (let i = 1; i < 66; i++) { const p = pts[i], q = pts[(i + 1) % 66], d = Math.atan2(q.x - p.x, q.z - p.z), o = [0, 8, -8, 0, 5, -5][i % 6]; if (P.some((r) => Math.hypot(r.x - p.x, r.z - p.z) < 6) || i % 3 === 2) continue; E.push({ x: p.x + Math.cos(d) * o, z: p.z - Math.sin(d) * o, y: 1.9, h: 6, t: 1 }); } return E; };
  return {
    nom: 'La Balade en vedette', bateau: g, bouee: b, debut() { actif = true; phase = 'feu'; T = 0; J.temps = 0; suiv = 0; turbo = recharge = 0; P.forEach((p) => { p.vu = false; }); const x = 9, z = 146, a = 1.35; e = { x, z, yaw: a, cap: a, v: 0, y: 0, vy: 0, dir: 0, ta: 0 }; u = { x: x - Math.sin(a) * LC, z: z - Math.cos(a) * LC, vx: 0, vz: 0, yaw: a, inc: 0 }; J.E.pose(etoiles()); corde.visible = true; sil.forEach((q) => q.efface()); J.camera.saute = true; },
    arrete() { actif = false; corde.visible = false; sil.forEach((q) => q.efface()); P.forEach((p) => { p.vu = false; }); }, fin: { x: 0, z: 128, yaw: Math.PI },
    maj(dt, t, I) {
      T += dt; if (phase === 'feu') { const n = Math.floor(T / 0.8); if (n !== this.n) { this.n = n; if (n < 3) { J.gros(3 - n); sfx.move(); } } if (T > 2.4) { phase = 'course'; J.gros('Partez !'); sfx.good(); J.chrono = true; C.quack(); } }
      const course = phase === 'course', gaz = !course ? 0 : J.tactile ? (I.y > 0.6 ? -1 : 1) : clamp(-I.y, -1, 1); recharge = Math.max(0, recharge - dt); turbo = Math.max(0, turbo - dt); if (I.a && course && !recharge) { turbo = 1.8; recharge = 4.5; sfx.jump(); J.msg('Turbo !', 0.8); }
      const max = turbo > 0 ? 33 : 23; if (gaz > 0) e.v += (e.v < max ? (turbo > 0 ? 24 : 12) * gaz * (1 - e.v / (max + 5)) + 1.5 : 0) * dt; else if (gaz < 0) e.v += (e.v > 0 ? -16 : -6) * dt; e.v -= e.v * (gaz > 0 ? 0.02 : 0.55) * dt; if (e.v > max) e.v = mix(e.v, max, doux(1.2, dt)); e.v = Math.max(-5, e.v);
      e.dir = mix(e.dir, course ? I.x : 0, doux(5, dt)); e.yaw -= e.dir * 1.55 * clamp(Math.abs(e.v) / 9, 0.15, 1) * Math.sign(e.v || 1) * dt; e.cap += ecart(e.yaw - e.cap) * doux(3, dt);
      let nx = e.x + Math.sin(e.cap) * e.v * dt, nz = e.z + Math.cos(e.cap) * e.v * dt; const fond = (x, z) => W.land.at(x, z) > -1.3 || Math.abs(x) < 6 && z < 145; // plage, île, ponton
      if (fond(nx, nz)) { const g1 = W.land.at(nx + 1, nz) - W.land.at(nx - 1, nz), g2 = W.land.at(nx, nz + 1) - W.land.at(nx, nz - 1), l = Math.hypot(g1, g2) || 1; nx = e.x - g1 / l * 6 * dt; nz = e.z - g2 / l * 6 * dt + (Math.abs(nx) < 6 && nz < 145 ? 6 * dt : 0); e.v *= Math.exp(-dt * 5); const a = Math.atan2(-g1, -g2); e.yaw += ecart(a - e.yaw) * dt * 2.2; if (!this.tape) { sfx.bad(); J.msg('Attention, le bord !', 1.2); } this.tape = 1; } else this.tape = Math.max(0, (this.tape || 0) - dt);
      const dc = Math.hypot(nx, nz - 215); if (dc > 300) { const a = Math.atan2(-nx, 215 - nz); e.yaw += ecart(a - e.yaw) * dt * 2.5; } e.x = nx; e.z = nz;
      const hv = onde(e.x, e.z, t), saut = Math.sin(T * (3 + e.v * 0.12)) * 0.12 * clamp(e.v / 20, 0, 1.4); e.y = hv + saut + clamp(e.v / 23, 0, 1.3) * 0.25; e.ta = mix(e.ta, clamp(e.v / 23, 0, 1.4) * 0.09 + (turbo > 0 ? 0.08 : 0), doux(3, dt)); g.position.set(e.x, e.y, e.z); g.rotation.set(-e.ta + Math.cos(T * 4) * 0.012, e.yaw, e.dir * 0.3 * clamp(e.v / 18, 0, 1)); g.updateMatrixWorld(true);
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


// ============================================================ PARCOURS DANS LES ARBRES
export function acro(J) {
  const { G, W } = J, B = G.bleuet, C = G.citron, po = [0, 1].map(() => { const g = place('poulie', G.scene, 0, 0, 0); g.rotation.order = 'YXZ'; g.visible = false; return g; });
  const gl = new THREE.BufferGeometry(); gl.setAttribute('position', new THREE.BufferAttribute(new Float32Array(3 * 8), 3)); const cordes = new THREE.LineSegments(gl, new THREE.LineBasicMaterial({ color: 0xffd23f })); cordes.frustumCulled = false; cordes.visible = false; G.scene.add(cordes);
  let etape, sous, T, z, c, p, vent = 0, chutes; const suite = ['monte', 'zip', 'pont', 'zip', 'pont', 'zip']; const DESC = 6.9;
  const etoiles = () => { const E = []; W.zips.forEach((q) => { const n = Math.round(q.L / 11), k = Math.cos(q.yaw), s = Math.sin(q.yaw); for (let i = 1; i < n; i++) { const u = i / n, th = [0, 0.55, 0.55, 0, -0.55, -0.55][i % 6]; if (u < 0.1 || u > 0.9) continue; q.at(u, v); E.push({ x: v.x + k * Math.sin(th) * 4.6, y: v.y - Math.cos(th) * 4.6, z: v.z - s * Math.sin(th) * 4.6, h: 3, t: 0.9 }); } }); W.ponts.forEach((q) => { for (let i = 1; i < 7; i++) { q.at(4.2 + i / 7 * (q.L - 8.4), v); E.push({ x: v.x, y: v.y + (i % 2 ? 2.4 : 6.6), z: v.z, h: 2.5, t: 0.85 }); } }); return E; };
  const etapeSuivante = () => { etape++; T = 0; if (etape >= suite.length) { sous = 'fin'; J.chrono = false; sfx.win(); J.gros('Bravo !'); J.P.boum(B.root.position.x, B.root.position.y + 5, B.root.position.z, 90, confetti, 11); return; } sous = suite[etape];
    if (sous === 'zip') { const q = W.zips[(etape - 1) / 2]; z = { q, s: 3, v: 6, th: 0, w: 0, prep: 0 }; c = { s: 16, th: 0.2, w: 0 }; J.msg(J.tactile ? 'Balance-toi à gauche et à droite !' : 'Balance-toi avec les flèches ← →', 2.4); po.forEach((g) => { g.visible = true; }); cordes.visible = true; sfx.open(); }
    if (sous === 'pont') { const q = W.ponts[(etape - 2) / 2]; p = { q, u: 1.5, b: 0, w: 0, y: 0, vy: 0, marche: 0, tombe: 0, c: 8 }; po.forEach((g) => { g.visible = false; }); cordes.visible = false; J.msg('Le vent te pousse : penche-toi de l’autre côté !', 3); } };
  const suspend = (d, i, q, s, th, t) => { q.at(clamp(s / q.L, 0, 1), w); const k = Math.cos(q.yaw), n = Math.sin(q.yaw), sx = Math.sin(th), cx = Math.cos(th), pl = po[i]; pl.position.copy(w); pl.rotation.set(0, q.yaw, th); d.root.position.set(w.x + k * sx * DESC, w.y - cx * DESC, w.z - n * sx * DESC); d.root.rotation.set(0.1, q.yaw, th, 'YXZ'); posture(d, { ...POSE.pend, regard: Math.sin(t * 0.9 + i) * 0.25, bec: Math.abs(th) > 0.6 ? 0.3 : 0 }, t + i); const A = gl.attributes.position; for (const [j, o] of [[0, -0.55], [1, 0.55]]) { const m = i * 4 + j * 2, r = 1.5, y2 = DESC - 2.7; A.setXYZ(m, w.x + k * sx * r + k * o * 0.4, w.y - cx * r, w.z - n * sx * r - n * o * 0.4); A.setXYZ(m + 1, w.x + k * sx * y2 + k * o * 1.6, w.y - cx * y2, w.z - n * sx * y2 - n * o * 1.6); } A.needsUpdate = true; };
  return {
    nom: 'Le Grand Parcours', debut() { etape = 0; sous = 'monte'; T = 0; chutes = 0; J.temps = 0; J.E.pose(etoiles()); J.camera.saute = true; },
    arrete() { po.forEach((g) => { g.visible = false; }); cordes.visible = false; W.nacelle.position.y = W.nacelle.bas; }, fin: { x: ACRO.fin.x, z: ACRO.fin.z - 6, yaw: 2 },
    maj(dt, t, I) {
      T += dt; const N = W.nacelle, A = ACRO.tours[0];
      if (sous === 'monte') { const k = clamp(T / 6, 0, 1), e = k * k * (3 - 2 * k); N.position.y = mix(N.bas, N.haut, e); const s = Math.sin(A.ry), n = Math.cos(A.ry), av = clamp((T - 6) / 1, 0, 1) * 7; [B, C].forEach((d, i) => { const o = i ? 1.1 : -1.1; d.root.position.set(N.position.x + n * o + s * av * (i ? 0.75 : 1), N.position.y + 0.2, N.position.z - s * o + n * av * (i ? 0.75 : 1)); d.root.rotation.set(0, A.ry, 0); if (av > 0 && av < 7) d.walk += dt * 12; posture(d, { hanche: 0.15, genou: 0.3, balance: false, regard: Math.sin(t * 0.8 + i) * 0.7 }, t + i); }); J.camera.suit(v.set(N.position.x, N.position.y + 1, N.position.z), A.ry + 0.9 - e * 0.7, { dist: 15, haut: 4, regard: 2 }); son(0.1 + e * 0.1, 0.25 * (k < 1), 0.1); J.E.maj(dt, [], 1); if (T > 7 || (I.a && T > 0.6)) { N.position.y = N.haut; J.chrono = true; etapeSuivante(); } return; }
      if (sous === 'zip') {
        const q = z.q, der = etape === suite.length - 1, fin = q.L - (der ? 1.5 : 2.5), k = clamp(z.s / q.L, 0, 1), pente = (q.p0.y - q.p1.y) / q.L + 4 * q.sag * (1 - 2 * k) / q.L, but = clamp(17 + pente * 26, 11, 24) * (I.y < -0.4 ? 1.25 : I.y > 0.5 ? 0.62 : 1), arr = clamp((fin - z.s) / 14, 0.32, 1); z.v = mix(z.v, but * arr, doux(arr < 1 ? 4 : 1.1, dt)); z.s += z.v * dt;
        // pendule : le caneton se balance pour de vrai
        z.w += (I.x * 6.8 - Math.sin(z.th) * 7.5 - z.w * 0.9) * dt; z.th = clamp(z.th + z.w * dt, -1.2, 1.2); if (arr < 1) { z.th *= Math.exp(-dt * 3); }
        c.s = Math.max(c.s, mix(c.s, z.s + 17, doux(2.5, dt))); c.w += (-Math.sin(c.th) * 7 - c.w * 0.5 + Math.sin(t * 1.7) * 3) * dt; c.th += c.w * dt; suspend(B, 0, q, z.s, -z.th, t); suspend(C, 1, q, Math.min(fin, c.s), c.th * clamp((fin - c.s) / 14, 0, 1), t);
        J.camera.suit(v.copy(B.root.position), q.yaw, { dist: 12, haut: 4.4, regard: 2.4, avant: 8, fov: 52 + z.v * 0.5, vite: 7, roulis: z.th * 0.05 }); son(clamp(z.v / 26, 0, 1), 0.16, 0.9); w.copy(B.root.position); w.y += 2.4; J.E.maj(dt, [w], 2.6, (r) => J.gagne(r)); if (z.s >= fin) etapeSuivante(); return;
      }
      if (sous === 'pont') {
        const q = p.q, s = Math.sin(q.d), n = Math.cos(q.d), sur = p.u > 4.4 && p.u < q.L - 4.4; let va = J.tactile ? (I.y > 0.5 ? -0.5 : 1) : clamp(-I.y, -0.6, 1); if (p.tombe > 0) { p.tombe -= dt; va = 0; if (p.tombe <= 0) { p.b = p.w = 0; p.u = Math.max(4.4, p.u - 2); J.temps += 2; } }
        // équilibre : un pendule à l’envers, poussé par le vent
        vent = mix(vent, Math.sin(t * 0.55 + etape) * 0.9 + Math.sin(t * 1.3) * 0.5, doux(2, dt)); if (sur && p.tombe <= 0) { p.w += (p.b * 1.5 + vent * 0.95 - I.x * 3.6 - p.w * 1.5) * dt; p.b += p.w * dt; if (Math.abs(p.b) > 1) { p.tombe = 1.5; chutes++; sfx.bad(); J.camera.tremble = 0.3; J.msg('Ouf, le harnais !', 1.3); } } else if (!sur) { p.b *= Math.exp(-dt * 5); p.w *= Math.exp(-dt * 5); }
        if (I.a && p.y <= 0 && p.tombe <= 0) { p.vy = 11; sfx.jump(); } p.vy -= 28 * dt; p.y = Math.max(0, p.y + p.vy * dt); if (p.y <= 0) p.vy = Math.max(0, p.vy); p.u = clamp(p.u + va * 5.2 * dt, 1.5, q.L); if (Math.abs(va) > 0.1) p.marche += dt * 9.5 * va;
        const pose = (d, u, bb, m, dy, i) => { const pl = u < 4.2 || u > q.L - 4.2; q.at(u, w); const y = pl ? q.y : w.y + 0.1, ch = i ? 0 : p.tombe > 0 ? Math.sin(clamp(p.tombe / 1.5, 0, 1) * Math.PI) * 3.4 : 0; d.root.position.set(w.x + n * bb * (ch ? 1.8 : 0.35), y + dy - ch, w.z - s * bb * (ch ? 1.8 : 0.35)); d.root.rotation.set(0, q.d, ch ? 0 : -bb * 0.6, 'YXZ'); const a = 0.5; posture(d, ch ? { ...POSE.pend, penche: 0 } : { hanche: 0.2, genou: 0.35, penche: bb * 0.15, regard: 0 }, t + i); if (!ch) d.legs.forEach((L, j) => { const f = m + (j ? Math.PI : 0); L.hip.rotation.x = -Math.sin(f) * a - Math.max(0, Math.cos(f)) * 0.3 * (dy ? 0 : 1); L.knee.rotation.x = Math.max(0, Math.cos(f)) * 0.8 + 0.15; L.ankle.rotation.x = -(L.hip.rotation.x + L.knee.rotation.x); }); };
        const avC = Math.min(p.u + 8.5, q.L + 1); if (avC > p.c) { p.c = mix(p.c, avC, doux(3, dt)); p.mc = (p.mc || 0) + dt * 8; } pose(B, p.u, p.b, p.marche, p.y, 0); pose(C, p.c, Math.sin(t * 1.4) * 0.25 * (p.c > 4), p.mc || 0, 0, 1);
        // les planches s’enfoncent sous les pas
        q.its.forEach((it, i) => { const u = 4.7 + i * (q.L - 9.4) / (q.its.length - 1), f = Math.exp(-((u - p.u) ** 2) / 5) * (p.y > 0 ? 0 : 1) + Math.exp(-((u - p.c) ** 2) / 5); q.B.set(i, { ...it, y: it.y - f * 0.14 + Math.sin(t * 2 + i * 0.4) * 0.03, rz: Math.sin(t * 1.3 + i * 0.25) * 0.035 + p.b * 0.12 * Math.exp(-((u - p.u) ** 2) / 14) }); });
        if (Math.random() < dt * 14) { const o = Math.sign(vent || 1); J.P.jette(B.root.position.x - n * o * 9, B.root.position.y + 1 + Math.random() * 5, B.root.position.z + s * o * 9 + (Math.random() - 0.5) * 8, n * o * 13, 0, -s * o * 13, { vie: 1.2, taille: 0.22, croit: 0, g: 0, c: [0.8, 0.95, 0.6], a: 0.7 * Math.min(1, Math.abs(vent)) }); }
        J.jauge = sur ? p.b : 0; J.camera.suit(v.copy(B.root.position), q.d, { dist: 11, haut: 4.6, regard: 2.4, avant: 5, vite: 5, roulis: p.b * 0.05 }); son(0.12 + Math.abs(vent) * 0.3, 0); w.copy(B.root.position); w.y += 2.4; J.E.maj(dt, [w], 2.2, (r) => J.gagne(r)); if (p.u >= q.L - 0.5) { if (!p.chu && chutes === 0) J.bonus(3); chutes = 0; J.jauge = 0; etapeSuivante(); } return;
      }
      if (sous === 'fin') { const f = ACRO.fin, q = W.zips[2], x = f.x - Math.sin(q.yaw) * 2, zf = f.z - Math.cos(q.yaw) * 2, k = clamp(T / 0.6, 0, 1); po.forEach((g) => { g.visible = false; }); cordes.visible = false; [B, C].forEach((d, i) => { const X = x + (i ? 2.6 : 0), Z = zf - (i ? 1.5 : 0); d.root.position.set(mix(d.root.position.x, X, doux(6, dt)), mix(d.root.position.y, W.y(X, Z), k), mix(d.root.position.z, Z, doux(6, dt))); d.root.rotation.set(0, q.yaw + Math.PI * clamp(T, 0, 1) * 0.8, 0); posture(d, { hanche: 0.2, genou: 0.35, bec: Math.abs(Math.sin(t * 8)) * 0.3 }, t + i); d.model.position.y = Math.abs(Math.sin(T * 6 + i)) * 0.8 * k; }); J.camera.suit(v.copy(B.root.position), q.yaw, { dist: 13, haut: 4.5, regard: 2.5 }); son(0, 0); J.E.maj(dt, [], 1); if (T > 2.6) J.fini({}); }
    },
    _etat: () => ({ sous, etape, z, p }),
  };
}
void CL;
