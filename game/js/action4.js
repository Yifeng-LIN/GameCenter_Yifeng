// Défis du bureau et du potager : le courrier piégé, le laboratoire d’algues, le réseau électrique, l’arrosage.
import { H, TXT_MIN } from './dessin.js';
import { jeu, bouton, sur, coeurs, clamp, near, nb, shuffle, fit } from './action.js';
const { txt, rr, circle, line, emoji, rng, gauss } = H;

// ── Le courrier : on trie, et le filtre apprend les mots suspects en regardant ──
export function courrier(cfg) {
  return jeu(cfg, { tech: 'Classification', goal: () => 'Trie le courrier : les messages pièges à gauche dans la corbeille, les vrais à droite. Le robot apprend en te regardant !',
    how: () => 'Lis le message qui descend. Emmène-le à gauche s’il est piégé, à droite s’il est vrai, puis appuie pour l’envoyer. À chaque fois, le robot retient les mots : rouge = suspect, vert = normal. Après 8 bons tris, il trie tout seul le reste, à toute vitesse !',
    start: () => 'Emmène le message à gauche (piège) ou à droite (vrai), puis appuie.' }, (K) => {
    const r = rng(12), P = {}; let q = [], m = null, y = 0, vie = 3, bon = 0, st = 'main', hx = 280, u = 0, vol = [], nt = 0, passe = 0;
    const suiv = () => { if (!q.length) q = shuffle([...cfg.mails], r); m = q.pop(); y = 0; }; suiv();
    const note = (k, s) => { for (const w of k.mots) P[w] = clamp((P[w] || 0) + s, -3, 3); };
    const juge = (c) => { // c = −1 corbeille, 1 bureau
      const ok = (c < 0) === !!m.piege; vol.push({ m, c, t: 0, y: 86 + y, ok });
      if (ok) { bon++; note(m, m.piege ? 1 : -1); K.api.sfx.good(); K.fx.eclat(280 + c * 190, 220, '#ffd54f', 10); if (bon >= 8) { st = 'robot'; passe = 0; nt = 0.6; m = null; K.ok('Le robot a compris ! Regarde : il trie les 100 messages suivants tout seul.'); return; } K.dit(m.piege ? `Bien vu : ${m.why}` : 'Oui, c’est un vrai message.'); }
      else { vie--; K.non(m.piege ? `C’était un piège : ${m.why}` : 'Ce message était vrai ! Aucun mot ne presse ni ne menace.'); if (vie <= 0) { vie = 3; bon = Math.max(0, bon - 3); K.non('Trop d’erreurs. Prends ton temps : qui écrit ? Que demande-t-il ?'); } }
      suiv();
    };
    return {
      icone: '✋', relatif: () => true,
      update(dt, h) {
        u += dt; hx = h.x; for (const v of vol) v.t += dt; vol = vol.filter((v) => v.t < 0.6);
        if (st === 'main') { y = Math.min(24, y + dt * 5); if (h.act) { if (Math.abs(h.x - 280) < 45) K.dit('À gauche ou à droite ? Emmène d’abord le message d’un côté.'); else juge(h.x < 280 ? -1 : 1); } return; }
        nt -= dt; if (nt <= 0 && passe < 100) { nt = 0.09; passe += 4; const k = cfg.mails[Math.floor(r() * cfg.mails.length)]; vol.push({ m: k, c: k.piege ? -1 : 1, t: 0.05, y: 110, ok: true, vite: 1 }); K.fx.eclat(280 + (k.piege ? -190 : 190), 230, k.piege ? '#ef9a9a' : '#a5d6a7', 3); }
        if (passe >= 100 && !vol.length) K.gagne(cfg.ok);
      },
      bot() { return st === 'main' && m ? { x: m.piege ? 90 : 470, y: 200, act: true, rep: 1 } : {}; },
      draw(ctx) {
        const side = hx < 235 ? -1 : hx > 325 ? 1 : 0;
        for (const s of [-1, 1]) { const x = 280 + s * 205, on = side === s && st === 'main'; rr(ctx, x - 70, 210, 140, 88, 16, s < 0 ? (on ? '#ff8a80' : '#ffcdd2') : (on ? '#81c784' : '#c8e6c9'), on ? '#fff' : '#0002', on ? 4 : 1); emoji(ctx, s < 0 ? '🗑️' : '📥', x, 243, 36); txt(ctx, s < 0 ? 'Piège' : 'Vrai', x, 280, 16, '#333', 'center', '900'); }
        // le robot et ses mots
        rr(ctx, 6, 306, 548, 48, 14, '#ffffffd8'); emoji(ctx, '🤖', 30, 330, 32); const W = Object.entries(P).filter(([, v]) => v).sort((a, b) => Math.abs(b[1]) - Math.abs(a[1])).slice(0, TXT_MIN.v > 14 ? 4 : 6); let x = 58;
        if (!W.length) txt(ctx, 'Je regarde comment tu fais…', 60, 331, 14, '#555', 'left', '700'); for (const [w, v] of W) { ctx.font = `800 ${Math.max(13, TXT_MIN.v)}px Nunito, sans-serif`; const l = ctx.measureText(w).width + 18; if (x + l > 548) break; rr(ctx, x, 317, l, 27, 13, v > 0 ? `rgba(229,57,53,${0.3 + v * 0.2})` : `rgba(67,160,71,${0.3 - v * 0.2})`); txt(ctx, w, x + l / 2, 331, 13, '#fff', 'center', '800'); x += l + 6; }
        const carte = (k, X, Y, z, full) => { rr(ctx, X - 150 * z, Y - 62 * z, 300 * z, 124 * z, 12 * z, '#ffffff', '#90a4ae', 2); if (!full) { rr(ctx, X - 130 * z, Y - 40 * z, 160 * z, 12 * z, 4, '#90caf9'); rr(ctx, X - 130 * z, Y - 10 * z, 250 * z, 10 * z, 4, '#cfd8dc'); return; } fit(ctx, `De : ${k.de}`, X - 136, Y - 40, 14, '#1565c0', '900', 270, 'left'); const L = k.txt.split('|'); L.forEach((s, i) => txt(ctx, s, X - 136, Y - 10 + i * 24, 15, '#222', 'left', '700')); };
        for (const v of vol) { const p = v.t / 0.6; carte(v.m, 280 + v.c * 205 * p, v.y + 24 + (240 - v.y) * p, (v.vite ? 0.4 : 0.9) * (1 - p * 0.75)); }
        if (st === 'main' && m) { const X = 280 + clamp((hx - 280) * 0.45, -118, 118); carte(m, X, 118 + y, 1, true); }
        if (st === 'main') { for (let i = 0; i < 8; i++) circle(ctx, 20 + i * 17, 16, 6.5, i < bon ? '#43a047' : '#cfd8dc', '#0002', 1); coeurs(ctx, vie, 3, 506, 16); } else { rr(ctx, 170, 14, 220, 40, 20, '#fff'); txt(ctx, `${Math.min(100, passe)} messages triés`, 280, 34, 17, '#2e7d32', 'center', '900'); }
      } };
  });
}

// ── L’algue idéale : une IA dessine la carte des cultures à partir de quelques essais (processus gaussien) ──
export function culture(cfg) {
  return jeu(cfg, { tech: 'Biologie numérique', goal: (c) => `Trouve où l’algue pousse le mieux : au moins ${c.cible} %. Tu n’as que ${c.essais} flacons !`,
    how: () => 'Choisis une lumière et une température, puis appuie : un flacon pousse pour de vrai. L’IA colorie la carte avec ce qu’elle devine : vert = ça devrait bien pousser, brume = elle ne sait pas encore. Essaie dans la brume pour découvrir, puis dans le vert pour réussir !',
    start: () => 'Choisis un endroit de la carte et appuie pour lancer un flacon.' }, (K) => {
    const B = { x: 62, y: 26, w: 326, h: 266 }, NX = 13, NY = 11, r = rng(cfg.seed || 4); let S = [], N = cfg.essais, u = 0, pousse = null, hh = { x: 0, y: 0 }, best = 0, opt, mu = new Float32Array(NX * NY), sg = new Float32Array(NX * NY).fill(1);
    const tire = () => { opt = { x: (r() < 0.5 ? 0.14 : 0.68) + r() * 0.18, y: (r() < 0.5 ? 0.16 : 0.66) + r() * 0.18 }; }; tire();
    const vrai = (x, y) => clamp(98 * Math.exp(-(((x - opt.x) / 0.25) ** 2 + ((y - opt.y) / 0.27) ** 2)) + 26 * Math.exp(-(((x - 1 + opt.x) / 0.2) ** 2 + ((y - 1 + opt.y) / 0.2) ** 2)), 2, 99);
    const noyau = (a, b) => Math.exp(-((a.x - b.x) ** 2 + (a.y - b.y) ** 2) / (2 * 0.2 ** 2));
    function apprend() { // régression par processus gaussien : résolution directe, quelques points seulement
      const n = S.length, A = S.map((a, i) => [...S.map((b, j) => noyau(a, b) + (i === j ? 0.01 : 0)), ...S.map((_, j) => (i === j ? 1 : 0))]); for (let i = 0; i < n; i++) { const p = A[i][i]; for (let j = 0; j < 2 * n; j++) A[i][j] /= p; for (let k = 0; k < n; k++) if (k !== i) { const f = A[k][i]; if (f) for (let j = 0; j < 2 * n; j++) A[k][j] -= f * A[i][j]; } }
      const inv = A.map((l) => l.slice(n)), al = inv.map((l) => l.reduce((s, v, j) => s + v * (S[j].v - 30), 0));
      for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) { const p = { x: (i + 0.5) / NX, y: (j + 0.5) / NY }, k = S.map((s) => noyau(p, s)); mu[j * NX + i] = clamp(30 + k.reduce((s, v, q) => s + v * al[q], 0), 0, 100); let z = 1; for (let a = 0; a < n; a++) { let s = 0; for (let b = 0; b < n; b++) s += inv[a][b] * k[b]; z -= k[a] * s; } sg[j * NX + i] = Math.sqrt(Math.max(0, z)); }
    }
    return {
      icone: '🧪',
      update(dt, h) {
        u += dt; hh = h; if (pousse) { pousse.t += dt; if (pousse.t > 0.9) { const p = pousse; pousse = null; S.push(p); best = Math.max(best, p.v); apprend(); K.fx.mot(`${p.v} %`, p.px, p.py - 18, p.v >= cfg.cible ? '#1b5e20' : '#4e342e'); if (p.v >= cfg.cible) { K.fx.eclat(p.px, p.py, '#66bb6a', 18); K.gagne(`${p.v} % ! ${cfg.ok}`); } else if (!N) { K.non(`Plus de flacons : ton meilleur était ${best} %. Nouvelle algue ! Cherche large, puis resserre autour du vert.`); S = []; N = cfg.essais; best = 0; tire(); sg.fill(1); mu.fill(0); } else { K.api.sfx.move(); K.dit(p.v > 65 ? `${p.v} % : tu chauffes ! Resserre autour.` : S.length < 4 ? `${p.v} % ici. Essaie loin, dans la brume.` : `${p.v} %. Suis le vert de la carte.`); } } return; }
        if (!h.act) return; const x = (h.x - B.x) / B.w, y = 1 - (h.y - B.y) / B.h; if (x < 0 || x > 1 || y < 0 || y > 1) { K.dit('Appuie sur la carte.'); return; } N--; pousse = { x, y, px: clamp(h.x, B.x + 12, B.x + B.w - 12), py: clamp(h.y, B.y + 12, B.y + B.h - 12), v: Math.round(vrai(x, y)), t: 0 }; K.api.sfx.click();
      },
      bot() { if (pousse) return {}; let b = 0, bv = -1; if (!S.length) return { x: B.x + B.w / 2, y: B.y + B.h / 2, act: true, rep: 1 }; for (let i = 0; i < NX * NY; i++) { const s = mu[i] + sg[i] * 55; if (s > bv) { bv = s; b = i; } } return { x: B.x + ((b % NX) + 0.5) / NX * B.w, y: B.y + (1 - (Math.floor(b / NX) + 0.5) / NY) * B.h, act: true, rep: 1 }; },
      draw(ctx) {
        const cw = B.w / NX, ch = B.h / NY; rr(ctx, B.x - 4, B.y - 4, B.w + 8, B.h + 8, 10, '#eceff1', '#546e7a', 3);
        for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) { const k = j * NX + i, m = mu[k] / 100, s = clamp(sg[k], 0, 1), R0 = 255 - m * 215, G0 = 224 - m * 50, B0 = 178 - m * 105; ctx.fillStyle = `rgb(${Math.round(R0 + (207 - R0) * s)},${Math.round(G0 + (216 - G0) * s)},${Math.round(B0 + (228 - B0) * s)})`; ctx.fillRect(B.x + i * cw, B.y + (NY - 1 - j) * ch, cw + 0.6, ch + 0.6); }
        for (const s of S) { circle(ctx, s.px, s.py, 14, s.v >= 65 ? '#2e7d32' : s.v >= 35 ? '#9e9d24' : '#8d6e63', '#fff', 3); txt(ctx, String(s.v), s.px, s.py, 13, '#fff', 'center', '900'); } if (pousse) { circle(ctx, pousse.px, pousse.py, 8 + pousse.t * 10, '#b2dfdb', '#00897b', 3); for (let i = 0; i < 4; i++) circle(ctx, pousse.px + Math.sin(u * 9 + i * 2) * 7, pousse.py - ((u * 30 + i * 9) % 26), 3, '#ffffff'); }
        txt(ctx, 'lumière  →', B.x + B.w / 2, B.y + B.h + 17, 14, '#37474f', 'center', '900'); ctx.save(); ctx.translate(B.x - 22, B.y + B.h / 2); ctx.rotate(-Math.PI / 2); txt(ctx, 'température  →', 0, 0, 14, '#37474f', 'center', '900'); ctx.restore(); emoji(ctx, '🌙', B.x + 14, B.y + B.h + 17, 20); emoji(ctx, '☀️', B.x + B.w - 14, B.y + B.h + 17, 20);
        // la grande cuve montre le meilleur essai
        rr(ctx, 416, 40, 118, 196, 26, '#e3f2fd', '#546e7a', 4); const hf = 186 * Math.max(0.12, best / 100); rr(ctx, 421, 231 - hf, 108, hf, 20, best >= 65 ? '#43a047' : best >= 30 ? '#9ccc65' : '#c5e1a5'); for (let i = 0; i < 7; i++) circle(ctx, 434 + (i * 37) % 84, 226 - ((u * (16 + i * 3) + i * 40) % hf), 3.5, '#ffffff'); txt(ctx, best ? `${best} %` : '?', 475, 140, 28, '#1b5e20', 'center', '900'); txt(ctx, 'meilleur essai', 475, 24, 14, '#33691e', 'center', '900');
        for (let i = 0; i < cfg.essais; i++) emoji(ctx, i < N ? '🧪' : '▫️', 418 + (i % 5) * 28, 264 + Math.floor(i / 5) * 30, 21); txt(ctx, `${N} flacon${N > 1 ? 's' : ''}`, 475, 330, 14, '#37474f', 'center', '900');
      } };
  });
}

// ── La pointe de 19 h : garder le réseau à 50 hertz, en direct ──
export function reseau(cfg) {
  return jeu(cfg, { tech: 'Réseau électrique', goal: () => 'Garde l’aiguille dans le vert jusqu’à 21 h : monte ou baisse la vanne du barrage, et sors tes batteries au bon moment !',
    how: () => 'Monte ou descends la main pour ouvrir la vanne : plus d’eau, plus d’électricité. Appuie pour brancher une batterie pendant quelques secondes. Pas assez d’électricité : l’aiguille tombe et la ville s’éteint. Trop : elle s’emballe. Regarde le vent et les fenêtres, et anticipe !',
    start: () => 'Monte ou descends pour ouvrir la vanne. Garde l’aiguille dans le vert !' }, (K) => {
    const DUR = 38, r = rng(5), F = Array.from({ length: 40 }, () => r()), VM = 7; let t = 0, van = 3, bat = 3, dech = 0, f = 50, mal = 0, u = 0, note = 0;
    const besoin = (s) => 7 + 5.2 * Math.exp(-(((s - 20) / 9) ** 2)) + (s > 12 && s < 16 ? 1 : 0), soleil = (s) => 2.6 * clamp(1 - s / 13, 0, 1), vent = (s) => 3.4 + 1.5 * Math.sin(s * 0.42 + 0.6) + (s > 24 && s < 30 ? -1.4 : 0);
    const reste = () => besoin(t) - soleil(t) - vent(t) - (dech > 0 ? 3 : 0);
    return {
      viseur: true, relatif: () => true,
      update(dt, h) {
        u += dt; t += dt; van += (clamp((286 - h.y) / 240, 0, 1) * VM - van) * Math.min(1, dt * 5); dech -= dt; note -= dt;
        if (h.act) { if (dech > 0) K.dit('Une batterie est déjà branchée.'); else if (bat <= 0) K.non('Plus de batterie ! Ouvre la vanne.'); else { bat--; dech = 5; K.api.sfx.good(); K.fx.mot('+ 3 MW', 392, 200, '#2e7d32'); } }
        const d = van - reste(); f += (50 + clamp(d * 0.2, -1.2, 1.2) - f) * Math.min(1, dt * 2.6); const e = Math.abs(f - 50); if (e > 0.3 && t > 3) mal += dt * (e > 0.6 ? 1.6 : 1); else mal = Math.max(0, mal - dt * 0.35);
        if (note <= 0 && e > 0.3) { note = 2.4; K.non(f < 50 ? 'Il manque de l’électricité : ouvre la vanne ou branche une batterie !' : 'Trop d’électricité : ferme un peu la vanne !'); }
        if (mal > 5) { K.non('Coupure générale ! On relance la journée : garde un œil sur le vent et sur les fenêtres.'); t = 0; mal = 0; bat = 3; dech = 0; f = 50; } else if (t >= DUR) K.gagne(cfg.ok);
      },
      bot() { const w = clamp(reste(), 0, VM); return { x: 280, y: 286 - w / VM * 240, act: reste() > VM - 0.6 && dech <= 0 && bat > 0 }; },
      draw(ctx) {
        const nuit = clamp(t / 16, 0, 1), mix = (a, b) => Math.round(a + (b - a) * nuit), noir = mal > 3.6 && Math.sin(u * 22) > 0; ctx.fillStyle = `rgb(${mix(255, 26)},${mix(196, 35)},${mix(140, 90)})`; ctx.fillRect(0, 0, 560, 360);
        circle(ctx, 470 - nuit * 10, 60 + nuit * 200, 26, '#ffca28'); 
        // ville : autant de fenêtres allumées que de besoin
        rr(ctx, 0, 232, 560, 130, 0, `rgb(${mix(124, 32)},${mix(160, 52)},${mix(96, 56)})`); const on = (besoin(t) - 6) / 7; for (let i = 0; i < 8; i++) { const x = 176 + i * 30, h = 48 + F[i] * 52; rr(ctx, x, 262 - h, 27, h, 4, `rgb(${mix(176, 60)},${mix(190, 72)},${mix(197, 104)})`); for (let k = 0; k < 8; k++) if (12 + k * 14 < h - 12) for (let s = 0; s < 2; s++) rr(ctx, x + 5 + s * 10, 268 - h + k * 14, 7, 8, 1, F[(i * 5 + k * 3 + s * 7) % 40] < on && !noir ? '#fff176' : '#37474f'); }
        // éoliennes
        for (let i = 0; i < 2; i++) { const x = 446 + i * 62, y = 140 + i * 22; line(ctx, x, 250, x, y, '#eceff1', 6); const a = u * vent(t) * 0.9 + i; for (let k = 0; k < 3; k++) line(ctx, x, y, x + Math.cos(a + k * 2.094) * 36, y + Math.sin(a + k * 2.094) * 36, '#ffffff', 6); circle(ctx, x, y, 6, '#90a4ae'); } txt(ctx, `vent ${nb(Math.max(0, vent(t)))} MW`, 478, 266, 14, '#fff', 'center', '900');
        // barrage et vanne
        rr(ctx, 10, 34, 74, 262, 10, '#4fc3f7'); rr(ctx, 84, 22, 24, 274, 6, '#b0bec5', '#78909c', 2); const y = 286 - van / VM * 240; if (van > 0.1) { rr(ctx, 104, 286 - van * 3, 40, 8 + van * 6, 6, '#4fc3f7'); for (let i = 0; i < Math.round(van * 1.5); i++) circle(ctx, 112 + (i * 17 + u * 90) % 46, 284 + Math.sin(i * 5 + u * 9) * 7, 4, '#e1f5fe'); } line(ctx, 96, 30, 96, y, '#546e7a', 5); rr(ctx, 68, y - 13, 56, 26, 9, '#ff8f00', '#fff', 3); txt(ctx, `${nb(van)}`, 96, y, 14, '#fff', 'center', '900'); txt(ctx, '💧 vanne', 60, 318, 15, '#fff', 'center', '900');
        // batteries
        for (let i = 0; i < 3; i++) rr(ctx, 340 + i * 26, 300, 21, 38, 5, i < bat ? '#66bb6a' : '#546e7a', '#fff', 2); if (dech > 0) { rr(ctx, 336, 344, 82, 7, 3, '#0005'); rr(ctx, 336, 344, Math.max(7, 82 * dech / 5), 7, 3, '#aeea00'); line(ctx, 330, 316, 300, 272, Math.sin(u * 30) > 0 ? '#fff59d' : '#aeea00', 5); } txt(ctx, 'appuie = batterie', 484, 319, 14, '#fff', 'center', '900');
        // cadran
        const cx = 250, cy = 98, A = (v) => Math.PI * 1.5 + clamp((v - 50) / 1.1, -1, 1) * 1.25, arc = (a, b, c) => { ctx.beginPath(); ctx.arc(cx, cy, 58, A(a), A(b)); ctx.strokeStyle = c; ctx.lineWidth = 15; ctx.stroke(); }; circle(ctx, cx, cy, 72, '#ffffff', '#455a64', 4); arc(48.9, 49.4, '#e53935'); arc(49.4, 49.7, '#ffb300'); arc(49.7, 50.3, '#43a047'); arc(50.3, 50.6, '#ffb300'); arc(50.6, 51.1, '#e53935'); line(ctx, cx, cy, cx + Math.cos(A(f)) * 48, cy + Math.sin(A(f)) * 48, '#263238', 6); circle(ctx, cx, cy, 8, '#263238'); txt(ctx, `${f.toFixed(1).replace('.', ',')} Hz`, cx, cy + 34, 19, Math.abs(f - 50) > 0.3 ? '#c62828' : '#2e7d32', 'center', '900');
        // heure et patience
        rr(ctx, 160, 300, 160, 12, 6, '#0004'); rr(ctx, 160, 300, Math.max(12, 160 * t / DUR), 12, 6, '#ffca28'); txt(ctx, `${18 + Math.floor(t / DUR * 3)} h ${String(Math.floor((t / DUR * 180) % 60 / 10) * 10).padStart(2, '0')}`, 240, 329, 17, '#fff', 'center', '900'); for (let i = 0; i < 5; i++) circle(ctx, 356 + i * 17, 24, 6.5, i < 5 - mal ? '#e53935' : '#0004', '#fff', 1);
      } };
  });
}
