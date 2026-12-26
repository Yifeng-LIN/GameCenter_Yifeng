// Fêtes foraines : tyroliennes d’un parking à l’autre, grande roue, catapulte puis parapente, tour de chute et trampoline.
// Un tour se fait pendant la balade ; à la fin on retrouve toujours son kart ou ses patins sur un sol libre.
import * as THREE from 'three';
import { construit, SITES, HT, BT, ROUE, CHUTE } from './foire_modeles.js';
import { posture, POSE, confetti, son, clamp, mix, doux, ecart } from './effets.js';
import { ECH } from './scene.js';
import { place } from '../js/gfx/flora.js';
import { sfx } from '../js/audio.js';

const V3 = THREE.Vector3, v = new V3(), w = new V3(), PI = Math.PI, G0 = 30, VENT = { vie: 0.5, taille: 0.3, croit: 0.3, g: 0, c: [1, 1, 1], a: 0.35 };
const GENRES = {
  zip: { ic: '🚠', nom: 'Tyrolienne' }, roue: { ic: '🎡', nom: 'La Grande Roue' }, catap: { ic: '🚀', nom: 'La Catapulte' }, chute: { ic: '🗼', nom: 'La Tour de Chute' }, trampo: { ic: '🤸', nom: 'Le Super Trampoline' },
};

export function foire(J, { sauve, garde, pose, monture }) {
  const { G, W } = J, B = G.bleuet, C = G.citron, D = [B, C], F = construit(W, G.scene), A = [], E = J.E; let a = null, S = null, T = 0, ph = '', e = null, moi = null, pts = 0;
  // ---------- où l’on monte : un rond jaune devant chaque attraction ----------
  const ajoute = (id, type, q, x, z, k = {}) => { const p = W.place(x, z, 2.1); A.push({ id, type, q, fo: true, ...GENRES[type], ...k, x: p.x, z: p.z, y: W.y(p.x, p.z), a: Math.atan2(q.x - p.x, q.z - p.z) }); W.mur.S.length; };
  for (const id in F.sites) { const s = F.sites[id];
    for (const q of s.tour || []) for (const l of F.lignes) if (l.a === id) q.face === undefined ? ajoute('zip' + l.a + l.b, 'zip', q, q.x + l.ux * 9.5, q.z + l.uz * 9.5, { l, nom: 'Tyrolienne vers ' + SITES.find((o) => o.id === l.b).nom.replace(/^L(?=[ae] )/, 'l') }) : ajoute('zip' + l.a + l.b, 'zip', q, q.x + Math.sin(q.face) * 12, q.z + Math.cos(q.face) * 12, { l, ic: '🧗', nom: 'Le Grand Mur et sa tyrolienne' });
    for (const t of ['roue', 'catap', 'chute', 'trampo']) for (const q of s[t] || []) { const [x, z] = q.loc(0, { roue: 11.6, catap: 9.4, chute: 11.2, trampo: 10.6 }[t]); ajoute(t + id, t, q, x, z); } }
  const LX = SITES.map((s) => { const m = A.find((q) => q.id.replace(/^[a-z]+/, '')[0] === s.id && q.type !== 'zip') || A.find((q) => q.id.startsWith('zip' + s.id)), r = W.place(m.x - Math.sin(m.a) * 9, m.z - Math.cos(m.a) * 9, 2); return { id: 'fete' + s.id, ic: s.ic, nom: s.nom, x: s.x, z: s.z, arr: s.arr || [r.x, r.z, Math.atan2(m.x - r.x, m.z - r.z)], prive: 'GH'.includes(s.id) }; });
  sauve.foire ||= {};
  // ---------- grandes étoiles à viser depuis les hauteurs ----------
  const LOIN = [0, 1, 2, 3, 4, 5, 6, 7].map(() => { const g = place('etoile', G.scene, 0, -99, 0, { s: 8 }); g.traverse((o) => { o.castShadow = false; }); g.visible = false; return { g, pris: true, k: 0 }; });
  const vise = (x, y, z, n) => LOIN.forEach((s, i) => { const an = i * 2.4 + 0.6, r = 170 + (i * 97 % 260), X = x + Math.sin(an) * r, Z = z + Math.cos(an) * r; s.pris = i >= n; s.k = 0; s.g.visible = i < n; s.g.position.set(X, W.y(X, Z) + 26 + (i % 3) * 9, Z); s.g.scale.setScalar(8); });
  const regarde = (dt, t) => { G.camera.getWorldDirection(w); let r = 0; for (const s of LOIN) { if (s.pris) { if (s.g.visible) { s.k -= dt * 3; s.g.scale.setScalar(Math.max(0.01, s.k * 12)); if (s.k <= 0) s.g.visible = false; } continue; } r++; s.g.rotation.y = t * 1.6; const c = v.copy(s.g.position).sub(G.camera.position).normalize().dot(w); s.k = c > Math.cos(0.2) ? s.k + dt * 2.6 : Math.max(0, s.k - dt); s.g.scale.setScalar(8 + s.k * 4); if (s.k > 1) { s.pris = true; s.k = 1; gagne(s.g.position, 22); } } return r; };
  const gagne = (p, n = 8) => { pts++; sfx.good(); J.P.boum(p.x, p.y, p.z, n, { vie: 0.7, taille: n > 9 ? 2.4 : 0.4, croit: 0, g: 4, c: [1, 0.8, 0.15], a: 1 }, n > 9 ? 16 : 6); J.msg(`⭐ ${pts}`, 0.8); };
  const touche = (dt, p, r) => E.maj(dt, [p], r, (s) => gagne(s));
  // ---------- petites aides ----------
  const met = (d, x, y, z, ry, rx = 0, rz = 0) => { d.root.position.set(x, y, z); d.root.rotation.set(rx, ry, rz, 'YXZ'); };
  // regarder autour de soi avec les mêmes commandes que pour conduire : la vue ne bouge que si le joueur le veut
  const tourne = (I, dt, k = 1) => { const c = J.camera; if (Math.abs(I.x) > 0.12) c.dy = ecart(c.dy - I.x * dt * 1.5 * k); if (Math.abs(I.y) > 0.12) c.dp = clamp(c.dp - I.y * dt * 0.8 * k, -0.55, 1.1); };
  const monteT = (k) => k * k * (3 - 2 * k), va = (p) => { ph = p; T = 0; };
  const DESC = 3.55;                                       // du câble aux pattes du caneton
  const pend = (i, q, s, th, t, av = 0) => { q.at(s, w); const k = i ? 1.7 : -1.7, px = w.x - q.uz * k, pz = w.z + q.ux * k, sx = Math.sin(th), c = F.chariots[i]; c.visible = true; c.position.set(px, w.y, pz); c.rotation.set(0, q.yaw, th); met(D[i], px + q.uz * sx * -DESC * -1, w.y - Math.cos(th) * DESC, pz - q.ux * sx * DESC, q.yaw, av, th); posture(D[i], { ...POSE.pend, avant: av, regard: i ? Math.sin(t * 0.9) * 0.3 : 0, bec: Math.abs(th) > 0.5 ? 0.3 : 0 }, t + i); };
  const cherche = (x, z, yaw) => { const r = W.route(x + Math.sin(yaw) * 26, z + Math.cos(yaw) * 26); return W.place(r.x, r.z, 2.2); };

  function monte(q) {
    a = q; S = q.q; T = 0; pts = 0; ph = 'monte'; moi = { x: q.x, z: q.z, a: q.a, y: q.y, vx: 0 }; monture(null); D.forEach((d) => { d.root.visible = true; }); J.camera.saute = true; J.camera.dy = J.camera.dp = 0; E.pose([]); J.vus = []; J.cible.y = -99; sfx.open(); e = { x: q.x, y: q.y, z: q.z, yaw: q.a, v: 0, sort: [q.x, q.z, q.a] }; TOURS[q.type].debut();
  }
  function fini() { // retour au sol, sur une place libre
    const q = a, [x, z, an] = e.sort, r = sauve.foire[q.id] || 0; range(); pose(x, z, an); if (pts > r) sauve.foire[q.id] = pts; garde(); sfx.win(); if (pts) J.msg(pts > r ? `⭐ ${pts}, ton record !` : `⭐ ${pts}, record : ${r}`, 3);
  }
  function range() { if (!a) return; a = null; E.pose([]); F.chariots.forEach((g) => { g.visible = false; }); F.voiles.forEach((g) => { g.visible = false; }); LOIN.forEach((s) => { s.g.visible = false; s.pris = true; }); for (const id in F.sites) { const s = F.sites[id]; (s.roue || []).forEach((q) => { q.vit = 0.05; }); (s.catap || []).forEach((q) => q.tend(q.y + 3.4)); (s.chute || []).forEach((q) => { q.nac.position.y = q.y + 1.1; }); (s.tour || []).forEach((q) => { q.asc.position.y = q.y + 0.4; }); (s.trampo || []).forEach((q) => q.toile.scale.set(1, 1, 1)); } G.cadre.fov = 54; son(); }

  // parapente : après la catapulte, on redescend où l’on veut
  const plane = {
    debut() { va('plane'); e.v = 12; e.vy = 0; e.dir = 0; F.voiles.forEach((g) => { g.visible = true; g.scale.setScalar(0.05); }); J.P.boum(e.x, e.y + 6, e.z, 40, confetti, 9); sfx.open(); J.msg(J.tactile ? 'Pouce gauche : tourner. Pouce droit : plonger ou planer !' : '← → : tourner. ↑ : plonger. ↓ : planer.', 3.5);
      const L = []; for (let k = 0; k < 3; k++) for (let i = 0; i < 9; i++) { const an = e.yaw + (k - 1) * 1.5 + (i - 4) * 0.12 * (k - 1 || 0.6), r = 46 + i * 19; L.push({ x: e.x + Math.sin(an) * r, z: e.z + Math.cos(an) * r, y: Math.max(W.y(e.x, e.z) + 40, e.y - r * 0.42), h: 5, t: 1.5 }); } E.pose(L); },
    maj(dt, t, I) {
      T += dt; const sol = W.y(e.x, e.z), h = e.y - sol, k = Math.min(1, T * 1.6); F.voiles.forEach((g, i) => g.scale.setScalar(Math.max(0.05, k) * (i ? 0.74 : 0.8)));
      if (ph === 'plane') {
        e.dir = mix(e.dir, clamp(I.x, -1, 1), doux(3.5, dt)); e.yaw -= e.dir * 1.15 * dt; const p = clamp(-I.y, -1, 1); e.v = mix(e.v, 17 + p * 8, doux(1.5, dt)); e.vy = mix(e.vy, -7.2 - Math.max(0, p) * 11 - Math.min(0, p) * 2.6, doux(1.5, dt)); e.x += Math.sin(e.yaw) * e.v * dt; e.z += Math.cos(e.yaw) * e.v * dt; W.borne(e); e.y += e.vy * dt;
        if (h < 46) { va('pose'); const r = cherche(e.x, e.z, e.yaw), s = [r.x, r.z]; e.de = [e.x, e.y, e.z]; e.vers = [s[0], W.y(...s), s[1]]; const d = Math.hypot(s[0] - e.x, s[1] - e.z); e.dur = clamp(d / 15, 3.6, 9); e.ya = d > 4 ? Math.atan2(s[0] - e.x, s[1] - e.z) : e.yaw; J.cible.set(s[0], e.vers[1] + 1, s[1]); } }
      else { // l’atterrissage vise la route la plus proche : d’abord au-dessus, puis tout droit vers le bas
        const f = clamp(T / e.dur, 0, 1), g = monteT(clamp(f / 0.72, 0, 1)), q = monteT(clamp((f - 0.3) / 0.7, 0, 1)); e.x = mix(e.de[0], e.vers[0], g); e.z = mix(e.de[2], e.vers[2], g); e.y = mix(e.de[1], e.vers[1], q); e.yaw += ecart(e.ya - e.yaw) * doux(2, dt); e.dir = mix(e.dir, 0, doux(3, dt)); F.voiles.forEach((o) => { o.scale.y = Math.max(0.12, 0.8 * clamp((1 - f) * 9, 0, 1)); }); if (f >= 1) { J.cible.y = -99; e.sort = [e.x, e.z, e.yaw]; J.P.boum(e.x, e.y + 0.3, e.z, 14, VENT, 4); fini(); return; } }
      D.forEach((d, i) => { const o = i ? 9 : 0, x = e.x + Math.cos(e.yaw) * -o + Math.sin(e.yaw) * o * 0.5, z = e.z + Math.sin(e.yaw) * o + Math.cos(e.yaw) * o * 0.5, y = e.y + (i ? 1.5 * Math.min(1, (e.y - sol) / 20) + Math.sin(t * 1.3) * 0.4 : 0), rz = e.dir * 0.42, g = F.voiles[i]; met(d, x, y, z, e.yaw, 0, rz); posture(d, ph === 'pose' && T > e.dur - 0.7 ? { hanche: 0.4, genou: 0.7 } : { ...POSE.assis, hanche: 1.1, genou: 0.9 }, t + i); g.position.set(x, y + 1.7, z); g.rotation.set(0, e.yaw, rz); });
      touche(dt, v.set(e.x, e.y + 1.5, e.z), 4.4); J.camera.suit(v.set(e.x, e.y, e.z), e.yaw, { dist: 15, haut: 8, regard: 1.5, avant: 9, fov: 56, vite: 3 }, dt); son(clamp(0.2 + e.v / 50, 0, 1), 0);
    },
  };

  const TOURS = {
    // ------------------------------------------------------ tyrolienne
    zip: {
      debut() { const q = a.l, L = [], gd = Math.max(1, q.l / 620); e.gd = gd; e.s = 0; e.th = e.w = 0; e.cs = 0; e.cth = 0; e.vr = 0; e.fig = 0; if (S.face !== undefined) { ph = 'grimpe'; e.h = 0; e.ch = 1.5; e.lx = 1.5; e.saut = 0; e.pas = 0; e.no = 0; const f = S.face; for (let i = 0; i < 17; i++) { const o = Math.sin(i * 1.9) * 3, r = 6.9; L.push({ x: S.x + Math.sin(f) * r - Math.cos(f) * o, y: S.y + 7 + i * 5.2, z: S.z + Math.cos(f) * r + Math.sin(f) * o, h: 2, t: 0.8 }); } J.msg(J.tactile ? 'Pouce droit : grimper. Pouce gauche : choisir. Bouton : sauter !' : '↑ : grimper. ← → : choisir. Espace : sauter plus haut !', 6); }
        for (let s = 70 * gd, i = 0; s < q.l - 90 * gd; s += (i % 5 === 4 ? 46 : 17) * gd * (gd > 1 ? 1.4 : 1), i++) { q.at(s, w); const o = [0, 1.7, 2.3, 1.7, 0, 0, -1.7, -2.3, -1.7, 0][i % 10]; L.push({ x: w.x + q.uz * (1.7 + o), y: w.y - 2.2 + Math.abs(o) * 0.35, z: w.z - q.ux * (1.7 + o), h: 2.6, t: 0.8 }); } E.pose(L); },
      maj(dt, t, I) {
        T += dt; const q = a.l, h0 = S.y, top = h0 + HT;
        if (ph === 'grimpe' || ph === 'sommet') {
          // le mur : on monte tant que l’on pousse vers le haut ; sauter fait gagner plusieurs prises ; on ne tombe jamais
          const f = S.face, sf = Math.sin(f), cf = Math.cos(f), D1 = 6.35, pose2 = (d, lx, h, ph2, w2) => { const k = Math.sin(ph2); met(d, S.x + sf * D1 - cf * lx, h0 + 0.35 + h + Math.abs(k) * 0.18, S.z + cf * D1 + sf * lx, f + PI, 0, k * 0.09); posture(d, { hanche: 0.75, genou: 1.25, avant: -0.1, tete: -0.25, regard: w2 }, t); d.legs.forEach((G2, i) => { const o = (i ? -k : k) * 0.55; G2.hip.rotation.x -= o; G2.knee.rotation.x += o * 1.1; }); };
          if (ph === 'grimpe') {
            const up = clamp(-I.y, -1, 1); e.no = Math.max(0, e.no - dt); if (I.a && e.no <= 0) { e.saut = 0.42; e.no = 0.75; sfx.jump(); } const js = e.saut > 0; if (js) e.saut -= dt; const v0 = (js ? 13 : Math.abs(up) > 0.15 ? up * 5 : 0), h1 = clamp(e.h + v0 * dt, 0, HT); e.pas += (Math.abs(h1 - e.h) + Math.abs(I.x) * dt * 3) * 1.7; e.h = h1; e.lx = clamp(e.lx + I.x * 6 * dt, -3.7, 3.7);
            const cible2 = Math.min(HT - 0.5, e.h + 4 + Math.sin(t * 0.5) * 2); e.ch = mix(e.ch, cible2, doux(1.6, dt)); e.cl = mix(e.cl ?? -2.6, e.lx > 0 ? -2.8 : 2.8, doux(2.5, dt)); e.cp = (e.cp || 0) + Math.min(9, Math.abs(cible2 - e.ch) * 1.5 + 1.4) * dt * 1.6;
            pose2(B, e.lx, e.h, e.pas, 0); pose2(C, e.cl, e.ch, e.cp, Math.sin(t) * 0.4); touche(dt, v.copy(B.root.position).setY(B.root.position.y + 1), 2.1); if (e.h >= HT - 0.05) { va('sommet'); e.de = [B.root.position.x, B.root.position.z, C.root.position.x, C.root.position.z]; sfx.win(); J.gros('Tout en haut !'); e.pris = pts; } }
          else { const k = clamp(T / 1.1, 0, 1), m = monteT(k); D.forEach((d, i) => { met(d, mix(e.de[i * 2], S.x, m), top + Math.sin(k * PI) * 1.6 + (i ? (1 - k) * 0 : 0), mix(e.de[i * 2 + 1], S.z, m), f + PI + ecart(q.yaw - f - PI) * m); posture(d, { hanche: 0.5 * (1 - k), genou: 0.9 * (1 - k) }, t); }); S.asc.position.y = top - 0.1; if (k >= 1) { va('pret'); J.msg(J.tactile ? 'Appuie pour t’élancer !' : 'Espace ou ↑ : t’élancer !', 6); e.go = false; e.vue = 1.2; } }
          const p = B.root.position; e.x = p.x; e.y = p.y; e.z = p.z; J.camera.suit(v.set(S.x + sf * D1 - cf * e.lx * 0.5, p.y, S.z + cf * D1 + sf * e.lx * 0.5), f + PI, { dist: 12.5, haut: 3.2, regard: 3.4, avant: 0, fov: 58, vite: 4 }, dt); son(0.05 + clamp(e.h / HT, 0, 1) * 0.3, 0); return; }
        if (ph === 'monte') { const k = clamp(T / 5.2, 0, 1), y = mix(h0 + 0.5, top, monteT(k)); S.asc.position.y = y - 0.1; D.forEach((d, i) => { met(d, S.x - q.uz * (i ? 0.8 : -0.8), y, S.z + q.ux * (i ? 0.8 : -0.8), q.yaw); posture(d, { regard: Math.sin(t * 0.8 + i) * 0.5 }, t + i); }); e.x = S.x; e.y = y; e.z = S.z; J.camera.suit(B.root.position, q.yaw, { dist: 13, haut: 4, regard: 2, avant: 2, fov: 58, vite: 4 }, dt); son(0.1 + k * 0.2, 0.3, 0.3); if (k >= 1 || I.a && T > 1.2 && k > 0.9) { va('pret'); sfx.good(); J.msg(J.tactile ? 'Appuie pour t’élancer !' : 'Espace ou ↑ : t’élancer !', 6); } return; }
        if (ph === 'pret') { const k = Math.min(1, T * 1.4); if (I.a || I.y < -0.4 && !(e.vue > 0)) e.go = true; e.vue = I.y < -0.4 ? e.vue : 0; D.forEach((d, i) => { const o = i ? 1.7 : -1.7; met(d, S.x + q.ux * k * 3.4 - q.uz * o * k, top + Math.abs(Math.sin(k * 9)) * 0.12 * (1 - k), S.z + q.uz * k * 3.4 + q.ux * o * k, q.yaw); posture(d, { regard: i ? 0.4 : 0, hanche: 0.15, genou: 0.2 }, t + i); F.chariots[i].visible = true; q.at(0, w); F.chariots[i].position.set(w.x - q.uz * o, w.y, w.z + q.ux * o); F.chariots[i].rotation.set(0, q.yaw, 0); }); if (Math.abs(I.x) > 0.1) tourne({ x: I.x, y: 0 }, dt); J.camera.suit(B.root.position, q.yaw, { dist: 9, haut: 3.4, regard: 1.4, avant: 10, fov: 58, vite: 4 }, dt); son(0.25, 0); if (k >= 1 && e.go || T > 25) { va('file'); e.v = 9; J.camera.dy = 0; sfx.jump(); B.quack(); } return; }
        if (ph === 'file') {
          const rest = q.l - e.s, vb = (I.y > 0.4 ? 26 : I.y < -0.3 || J.tactile && Math.abs(I.y) < 0.3 ? 60 : 46) * e.gd; e.v = rest < 95 * e.gd ? Math.min(e.v, Math.max(5, rest * 0.52)) : mix(e.v, vb, doux(0.75, dt)); e.s += e.v * dt; e.w += (-I.x * 7.2 - Math.sin(e.th) * 7.5 - e.w * 0.9) * dt; e.th = clamp(e.th + e.w * dt, -1.15, 1.15); if (rest < 60) e.th *= Math.exp(-dt * 3);
          if (I.a && !(e.vr > 0) && rest > 120) { e.vr = 1; sfx.move(); } if (e.vr > 0) { e.vr -= dt * 1.5; if (e.vr <= 0) { e.vr = 0; e.fig++; if (e.fig % 2) { gagne(B.root.position); } } }
          e.cs = clamp(mix(e.cs, e.s + 7 + e.v / 3 + Math.sin(t * 0.7) * 2.5, doux(3, dt)), 0, q.l); e.cth = Math.sin(t * 1.5) * 0.35 * clamp((q.l - e.cs) / 40, 0, 1); pend(1, q, e.cs, e.cth, t, 0.1); pend(0, q, e.s, e.th, t, clamp((e.v - 40) * 0.02, 0, 0.35)); if (e.vr > 0) B.root.rotation.y += e.vr * PI * 2;
          const p = B.root.position; e.x = p.x; e.y = p.y; e.z = p.z; if (e.v > 44 && Math.random() < dt * 22) J.P.jette(p.x + q.ux * 9 + (Math.random() - 0.5) * 9, p.y + Math.random() * 6 - 1, p.z + q.uz * 9 + (Math.random() - 0.5) * 9, 0, 0, 0, VENT);
          touche(dt, v.set(p.x, p.y + 1, p.z), 1.7); q.at(e.s, w); J.camera.suit(v.set(w.x + q.uz * 1.7 + (p.x - w.x - q.uz * 1.7) * 0.5, w.y - DESC, w.z - q.ux * 1.7 + (p.z - w.z + q.ux * 1.7) * 0.5), q.yaw, { dist: 9, haut: 3.6, regard: 1.1, avant: 9, fov: 56 + Math.min(62, e.v) * 0.22, vite: 5 }, dt); son(clamp(e.v / 60, 0, 1), 0.12, 0.9);
          if (rest < 0.6) { va('arrive'); const o = F.sites[q.b]; S = o.tour[0]; sfx.win(); J.P.boum(p.x, p.y + 4, p.z, 60, confetti, 8); e.de = [p.x, p.z]; } return; }
        // arrivée : quelques pas, puis l’ascenseur descend tout seul
        const y0 = S.y + BT, k = clamp(T / 0.9, 0, 1), d = monteT(clamp((T - 1.3) / 3.2, 0, 1)), y = mix(y0, S.y + 0.5, d); S.asc.position.y = y - 0.1; F.chariots.forEach((g) => { g.visible = T < 0.3; }); D.forEach((o, i) => { const s = i ? 0.8 : -0.8; met(o, mix(e.de[0] - (i ? q.uz * 3.4 : 0), S.x - q.uz * s, k), y + Math.abs(Math.sin(k * 9)) * 0.14 * (1 - k), mix(e.de[1] + (i ? q.ux * 3.4 : 0), S.z + q.ux * s, k), q.yaw); posture(o, { regard: Math.sin(t + i) * 0.4 }, t + i); });
        J.camera.suit(B.root.position, q.yaw, { dist: 12, haut: 4, regard: 1.8, avant: 2, fov: 56, vite: 4 }, dt); son(0.1, 0.25 * Math.sign(d), 0.3); if (d >= 1) { const n = A.find((o) => o.type === 'zip' && o.id === 'zip' + q.b + (q.b === 'B' && q.a === 'A' ? 'C' : 'ABCDEF'.replace(q.a, ''))) || A.find((o) => o.id.startsWith('zip' + q.b) && o.l.b !== q.a) || A.find((o) => o.id.startsWith('zip' + q.b)); e.sort = [n.x + Math.sin(n.a + PI) * 6, n.z + Math.cos(n.a + PI) * 6, n.a]; fini(); }
      },
    },
    // ------------------------------------------------------ grande roue
    roue: {
      debut() { S.i = 0; let b = 9; for (let i = 0; i < ROUE.n; i++) { const an = Math.abs(ecart(S.ang + i * PI * 2 / ROUE.n - PI)); if (an < b) { b = an; S.i = i; } } S.a0 = S.ang; e.tot = 0; vise(S.x, S.y, S.z, 8); J.msg(J.tactile ? 'Regarde autour et vise les étoiles !' : 'Flèches : regarder et viser les étoiles. Espace : jumelles.', 5); },
      maj(dt, t, I) {
        T += dt; const n = regarde(dt, t); S.vit = mix(S.vit, I.a0 ? 0.05 : 0.088, doux(1, dt)); e.tot += S.vit * dt; S.pose(S.i, w); const k = Math.min(1, T); D.forEach((d, i) => { met(d, w.x + Math.cos(S.ry) * (i ? 0.62 : -0.62), w.y - 4.02, w.z - Math.sin(S.ry) * (i ? 0.62 : -0.62), S.ry); posture(d, { ...POSE.assis, regard: clamp(ecart(J.camera.dy), -1.2, 1.2) * (i ? 0.6 : 1) }, t + i); }); e.x = w.x; e.y = w.y - 4; e.z = w.z; tourne(I, dt, I.tenu ? 0.4 : 1);
        J.camera.suit(v.set(w.x, w.y - 4, w.z), S.ry, { dist: 8.5, haut: 2.9, regard: 2.2, avant: 5, fov: I.tenu ? 24 : 58, vite: 5 }, dt); son(0.12 + clamp((w.y - S.y) / 400, 0, 0.3), 0.05, 0.1); void k;
        if (e.tot > PI * 2 || n === 0 && T > 4 && e.tot > PI * 1.2 && w.y < S.y + 16) fini();
      },
    },
    // ------------------------------------------------------ catapulte
    catap: {
      debut() { e.p = 0; e.n = 0; e.yaw = S.ry; J.msg(J.tactile ? 'Garde le doigt appuyé pour tendre, puis lâche !' : 'Garde Espace appuyé pour tendre, puis lâche !', 5); ph = 'tend'; },
      maj(dt, t, I) {
        if (ph === 'plane' || ph === 'pose') return plane.maj(dt, t, I); T += dt; const y0 = S.y + 4.6;
        if (ph === 'tend') { const te = I.tenu || T > 12; if (te) { e.n += dt; e.p = Math.min(1, e.p + dt * 0.62); if (Math.random() < dt * 9 * e.p) sfx.move(); } const y = mix(y0 + 4, y0 - 1.6, e.p) + Math.sin(t * 40) * 0.05 * e.p; S.tend(y); e.y = y; if (e.p > 0.12 && (!te || e.n > 4)) { va('vole'); e.vy = Math.sqrt(2 * G0 * mix(95, 210, e.p)); e.h0 = y; sfx.jump(); B.quack(); J.camera.dy = J.camera.dp = 0; J.P.boum(S.x, S.y + 1, S.z, 40, { ...VENT, taille: 1.2, a: 0.6 }, 9); J.gros('3, 2, 1… Zou !'); } if (!te) tourne({ x: I.x, y: 0 }, dt); }
        else if (ph === 'vole') { e.vy -= G0 * dt; e.y += e.vy * dt; const c = S.y + 34; if (e.y < c) S.tend(e.y); else { e.cy = e.cy ?? 0; S.tend(c - 9 + Math.cos(T * 5) * 9 * Math.exp(-T * 0.5)); e.x += Math.sin(e.yaw) * 6 * dt; e.z += Math.cos(e.yaw) * 6 * dt; } if (e.vy < 2) { plane.debut(); } }
        const ej = ph !== 'tend' && e.y > S.y + 34, x = ej ? e.x : S.x, z = ej ? e.z : S.z; if (!ej) { e.x = S.x; e.z = S.z; } D.forEach((d, i) => { const o = (i ? 0.85 : -0.85) * (ej ? 1 + Math.min(4, (e.y - S.y - 34) * 0.05) : 1); met(d, x + Math.cos(S.ry) * o, e.y - 1.72, z - Math.sin(S.ry) * o, S.ry, ej ? Math.sin(t * 3 + i) * 0.12 : 0); posture(d, ej ? { hanche: 0.5, genou: 0.6, ecarte: 0.3, bec: 0.35 } : { ...POSE.assis, bec: e.p * 0.3 }, t + i); });
        if (ph !== 'plane') { J.camera.suit(v.set(x, e.y - 2, z), S.ry, { dist: 13, haut: ph === 'tend' ? 3.4 : 7, regard: 1.6, avant: 3, fov: 58 + clamp(e.vy || 0, 0, 90) * 0.12, vite: 5 }, dt); son(clamp((e.vy || 0) / 90, 0, 1), 0.1 * e.p, e.p); }
      },
    },
    // ------------------------------------------------------ tour de chute
    chute: {
      debut() { e.h = 1.1; e.n = 0; e.yaw = S.ry; vise(S.x, S.y, S.z, 6); },
      maj(dt, t, I) {
        T += dt; const top = CHUTE.h - 4;
        if (ph === 'monte') { e.h = mix(1.1, top, monteT(clamp(T / 9, 0, 1))); if (T > 9) { va('haut'); J.msg(J.tactile ? 'Vise les étoiles. Appuie pour tomber !' : 'Flèches : viser les étoiles. Espace : tomber !', 5); } }
        else if (ph === 'haut') { if (I.a && T > 0.5 || T > 45) { va('tombe'); e.v = 0; sfx.jump(); B.quack(); J.camera.dp = 0; } }
        else if (ph === 'tombe') { e.v += (e.h > 34 ? -42 : clamp(-e.v * 3.4 + (30 - e.h) * 4, -20, 150)) * dt; e.h += e.v * dt; if (e.h < 32 && Math.abs(e.v) < 3 || T > 9) { va(++e.n < 2 ? 'remonte' : 'bas'); e.h1 = e.h; pts += 2; sfx.good(); J.msg('Wouhou !', 1.2); } }
        else if (ph === 'remonte') { e.h = mix(e.h1, top, monteT(clamp(T / 4.5, 0, 1))); if (T > 4.6) { va('haut'); J.msg('Encore une fois !', 1.6); } }
        else if (ph === 'bas') { e.h = mix(e.h1, 1.1, monteT(clamp(T / 3, 0, 1))); if (T > 3.1) return fini(); }
        S.nac.position.y = S.y + e.h; if (ph !== 'tombe') { regarde(dt, t); tourne(I, dt, I.tenu && ph !== 'haut' ? 0.4 : 1); } D.forEach((d, i) => { const an = S.ry + (i ? -PI / 6 : 0), x = S.x + Math.sin(an) * 3.86, z = S.z + Math.cos(an) * 3.86; met(d, x, S.y + e.h - 0.33, z, an); posture(d, { ...POSE.assis, bec: ph === 'tombe' ? 0.4 : 0, avant: ph === 'tombe' ? -0.15 : 0, regard: i ? 0.3 : 0 }, t + i); if (!i) { e.x = x; e.z = z; } }); e.y = S.y + e.h;
        J.camera.suit(v.set(e.x, e.y, e.z), S.ry, { dist: 9.5, haut: 5, regard: 1.6, avant: 5, fov: ph === 'tombe' ? 66 : 58, vite: 5 }, dt); son(ph === 'tombe' ? clamp(-e.v / 60, 0, 1) : 0.18, ph === 'monte' || ph === 'remonte' ? 0.2 : 0, 0.4);
      },
    },
    // ------------------------------------------------------ trampoline
    trampo: {
      debut() { e.n = 0; e.h = 5; e.y = 0; e.vy = 14; e.sa = -9; e.sp = 0; e.ro = 0; ph = 'saute'; e.x = S.x; e.z = S.z; const L = []; for (let i = 0; i < 26; i++) L.push({ x: S.x + Math.sin(i * 1.3) * 1.6, z: S.z + Math.cos(i * 1.3) * 1.6, y: S.y + 6 + i * 3.1, h: 1.8, t: 0.8 }); E.pose(L); J.msg(J.tactile ? 'Appuie juste quand tu touches la toile !' : 'Espace juste quand tu touches la toile !', 4); },
      maj(dt, t, I) {
        T += dt; if (I.a) e.sa = T; const g = 34, y0 = 1.55; e.vy -= g * dt; e.y += e.vy * dt; e.sp += (clamp(-I.x, -1, 1) * 9 - e.sp * 1.6) * dt; e.ro += e.sp * dt; if (e.y > 3) e.cr = 0; let cr = 0;
        if (e.y < y0 && e.vy < 0) { cr = 1; if (!e.att) { e.att = T; } if (T - e.att > 0.16) { const bon = T - e.sa < 0.34 || I.tenu && e.n < 1; e.n++; if (Math.abs(e.ro) > 5.5) { gagne(v.set(e.x, S.y + 3, e.z)); } e.ro = ecart(e.ro); e.h = Math.min(84, bon ? e.h * 1.5 + 3 : e.h * 1.12 + 1.5); if (e.n > 9 || I.y > 0.5 && e.n > 2) { e.h = 3; e.fin = (e.fin || 0) + 1; } e.vy = Math.sqrt(2 * g * e.h); e.y = y0; e.att = 0; bon ? sfx.jump() : sfx.move(); if (bon && !e.fin) J.msg(e.h > 60 ? 'Jusqu’aux nuages !' : e.h > 28 ? 'Super saut !' : 'Bien !', 0.8); J.P.boum(S.x, S.y + 1.8, S.z, bon ? 14 : 5, VENT, 5); if (e.fin > 1) return fini(); } else { e.y = y0 - Math.sin((T - e.att) / 0.16 * PI) * 0.9; e.vy = -1; } }
        S.toile.scale.set(1, 1, 1); S.toile.position.y = S.y + 1.5 - (cr ? (y0 - e.y) * 0.75 : 0); met(B, S.x, S.y + e.y, S.z, S.ry + PI + e.ro); posture(B, cr ? { hanche: 0.8, genou: 1.3 } : e.vy > 0 ? { hanche: 0.1, genou: 0.1, ecarte: 0.1 } : { hanche: 0.5, genou: 0.8, bec: 0.25 }, t);
        { const [x, z] = S.loc(5, 8.6); met(C, x, W.y(x, z) + Math.abs(Math.sin(t * 4)) * 0.5, z, Math.atan2(S.x - x, S.z - z)); posture(C, { hanche: 0.2, genou: 0.3, tete: -clamp(e.y / 60, 0, 0.5) }, t); }
        touche(dt, v.set(S.x + 0.5, S.y + e.y + 1, S.z), 3.4); const p = clamp(e.y / 60, 0, 1); J.camera.suit(v.set(S.x, S.y + e.y, S.z), S.ry + PI, { dist: 12 + p * 5, haut: 4.5 + p * 7, regard: 1.6, avant: 3, fov: 56, vite: 5 }, dt); son(clamp(Math.abs(e.vy) / 80, 0, 0.8), 0);
      },
    },
  };
  return {
    F, A, lieux: LX, monte, arrete: range, get actif() { return !!a; }, get cur() { return a; }, get etat() { return { ph, T, e, pts, S }; },
    maj(dt, t, I) { if (I.remet) { e.sort = [moi.x, moi.z, moi.a]; fini(); return; } TOURS[a.type].maj(dt, t, I); if (a) J.moi = { x: e.x, z: e.z, yaw: J.camera.ya ?? 0 }; },
    decor(dt, t) { F.maj(dt, t, G.camera.position); },
  };
}
void ECH;
