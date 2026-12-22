// Défis d’action de biologie : couper et coller des gènes, piloter des bactéries, tester un médicament, réparer l’ADN…
// Mêmes règles que action.js : une seule main, et un robot joueur (`bot`) qui prouve que c’est gagnable.
import { H } from './dessin.js';
import { jeu, fit, bouton, sur, coeurs, clamp, near, shuffle } from './action.js';
const { txt, rr, circle, line, emoji, rng } = H;
const COL = { A: '#ef5350', T: '#42a5f5', C: '#66bb6a', G: '#ffb300' };

// ── Les ciseaux à gènes : découper le bon morceau, puis le coller dans un espace libre ──
export function ciseaux(cfg) {
  return jeu(cfg, { tech: 'Génie génétique', goal: () => 'Découpe le gène anti-sécheresse du cactus, juste au bord de chaque côté, puis colle-le dans un espace libre de l’ADN du riz. Deux plants à sauver !',
    how: () => 'L’ADN du cactus défile en haut. Coupe au début, puis à la fin du gène 💧 : pas au milieu, sinon il est abîmé ! Ensuite, porte le morceau vers l’ADN du riz en bas et lâche-le sur un espace vide. Le deuxième plant va plus vite.',
    start: () => 'Coupe au début puis à la fin du gène 💧 bleu.' }, (K) => {
    const S = [['🌵', 'épines', '#8bc34a', 120], ['💧', 'anti-sécheresse', '#29b6f6', 150], ['🌸', 'fleurs', '#f48fb1', 110], ['🟢', 'vert', '#66bb6a', 100]], Rz = [['croissance', 150], ['', 84], ['grain', 130], ['', 84], ['racine', 110]], L1 = S.reduce((s, g) => s + g[3], 0), L2 = Rz.reduce((s, g) => s + g[1], 0), g0 = S[0][3], g1 = g0 + S[1][3]; let st = 'coupe', a = 0, b = 0, coupes = [], plants = 0, vie = 5, u = 0, hh = { x: 280, y: 100 }, colle = null, pousse = 0;
    const vit = () => 52 + plants * 26, mod = (v, m) => ((v % m) + m) % m, perd = (s) => { vie--; K.non(s); if (vie <= 0) { vie = 5; plants = 0; coupes = []; st = 'coupe'; K.non('L’ADN est trop abîmé. On reprend avec un nouveau cactus !'); } };
    return {
      get icone() { return st === 'coupe' ? '✂️' : '💧'; }, viseur: true,
      update(dt, h) {
        u += dt; hh = h; a += vit() * dt; b -= vit() * 0.9 * dt; pousse = Math.max(0, pousse - dt);
        if (st === 'pousse') { if (pousse <= 0) { if (plants >= 2) { K.gagne(cfg.ok); return; } st = 'coupe'; coupes = []; colle = null; K.dit('Un plant sauvé ! Au suivant, plus vite.'); } return; }
        if (!h.act) return;
        if (st === 'coupe') {
          if (Math.abs(h.y - 84) > 60) { K.dit('Place les ciseaux sur l’ADN du cactus, en haut.'); return; } const p = mod(h.x + a, L1); K.api.sfx.click(); K.fx.eclat(h.x, 84, '#fff', 10);
          const bord = Math.abs(p - g0) < 20 ? 0 : Math.abs(p - g1) < 20 ? 1 : -1;
          if (bord < 0) { perd(p > g0 && p < g1 ? 'Coupé au milieu du gène : il ne marche plus ! Vise le bord.' : 'Ici, ce n’est pas le bord du gène 💧. Vise juste au début ou juste à la fin.'); return; } if (coupes.includes(bord)) { K.dit('Ce bord est déjà coupé : va de l’autre côté du gène.'); return; } coupes.push(bord); if (coupes.length === 2) { st = 'porte'; K.ok('Découpé ! Porte-le dans un espace vide de l’ADN du riz.'); } else K.dit('Bien ! Maintenant l’autre bord.');
        } else {
          if (Math.abs(h.y - 226) > 60) { K.dit('Descends le gène vers l’ADN du riz.'); return; } const p = mod(h.x + b, L2); let c = 0, i = 0; while (p >= c + Rz[i][1]) c += Rz[i++][1]; if (Rz[i][0]) { K.fx.eclat(h.x, 226, '#e53935', 12); perd(`Collé au milieu du gène « ${Rz[i][0]} » : il serait cassé ! Vise un espace vide.`); return; }
          colle = i; st = 'pousse'; pousse = 1.7; plants++; K.fx.eclat(h.x, 226, '#29b6f6', 18); K.ok('Collé au bon endroit : le riz reverdit !');
        }
      },
      bot() { const vise = (c, L, o) => { let x = mod(c - o, L); while (x < 60) x += L; return x > 520 ? null : x; }; if (st === 'coupe') { const x = vise(coupes.includes(0) ? g1 : g0, L1, a); return x ? { x: x - vit() / 30, y: 84, act: true } : { x: 480, y: 84 }; } if (st === 'porte') { const x = vise(Rz[0][1] + 42, L2, b); return x ? { x: x + vit() / 30, y: 226, act: true } : { x: 80, y: 226 }; } return {}; },
      draw(ctx) {
        const brin = (y, L, o, seg, f) => { rr(ctx, -10, y - 34, 580, 8, 4, '#8e99a4'); rr(ctx, -10, y + 26, 580, 8, 4, '#8e99a4'); for (let k = -1; k < 3; k++) { let c = k * L - mod(o, L); seg.forEach((g, i) => { const w = g[g.length - 1]; if (c + w > -20 && c < 580) f(g, i, c, w); c += w; }); } };
        txt(ctx, '🌵 ADN du cactus', 12, 28, 15, '#4e342e', 'left', '900'); brin(84, L1, a, S, (g, i, x, w) => { const pris = i === 1 && st !== 'coupe'; rr(ctx, x + 2, 60, w - 4, 48, 12, pris ? '#ffffff60' : g[2], i === 1 && !pris ? '#ffffff' : '#0002', i === 1 && !pris ? 4 : 1); if (!pris) fit(ctx, `${g[0]} ${g[1]}`, x + w / 2, 84, 14, '#fff', '900', w - 12); if (i === 1 && st === 'coupe') coupes.forEach((q) => { const X = x + q * w; line(ctx, X, 48, X, 122, '#ff1744', 5); }); });
        txt(ctx, '🌾 ADN du riz', 12, 168, 15, '#4e342e', 'left', '900'); brin(226, L2, b, Rz, (g, i, x, w) => { if (g[0]) { rr(ctx, x + 2, 202, w - 4, 48, 12, '#c0a060', '#0002', 1); fit(ctx, g[0], x + w / 2, 226, 14, '#fff', '900', w - 12); } else if (colle === i) { rr(ctx, x + 2, 202, w - 4, 48, 12, '#29b6f6', '#fff', 3); emoji(ctx, '💧', x + w / 2, 226, 26); } else { rr(ctx, x + 6, 206, w - 12, 40, 12, '#ffffff90', st === 'porte' ? '#ff6f00' : '#0002', st === 'porte' ? 4 : 1); txt(ctx, 'vide', x + w / 2, 226, 14, '#6d4c41', 'center', '800'); } });
        for (let i = 0; i < 2; i++) emoji(ctx, i < plants ? '🌾' : '🍂', 60 + i * 60, 316 - (i === plants - 1 && pousse ? Math.sin(pousse * 6) * 10 : 0), 46); coeurs(ctx, vie, 5, 460, 330);
        if (st === 'coupe') { line(ctx, hh.x, 44, hh.x, 126, '#ff1744', 2, [5, 5]); emoji(ctx, '✂️', hh.x, clamp(hh.y, 30, 330), 38); } else if (st === 'porte') { rr(ctx, hh.x - 42, hh.y - 22, 84, 44, 12, '#29b6f6', '#fff', 4); emoji(ctx, '💧', hh.x, hh.y, 28); }
      } };
  });
}

// ── L’essaim : assembler une bactérie, puis la guider pour qu’elle dévore le plastique ──
export function essaim(cfg) {
  return jeu(cfg, { tech: 'Biologie synthétique', goal: () => 'Attrape les 3 briques de gènes dans le bon ordre, puis guide tes bactéries : elles doivent manger tout le plastique !',
    how: () => 'D’abord, touche les briques qui flottent, dans l’ordre : l’interrupteur ▶, le gène mange-plastique 🍽️, le point final ⏹. Ensuite, l’essaim suit ta main. Il grandit à chaque déchet mangé. Évite les nuages d’eau de Javel rouges : ils tuent les bactéries !',
    start: () => 'Touche d’abord l’interrupteur ▶ (le promoteur).' }, (K) => {
    const PI = [['▶', 'interrupteur', '#7cb342'], ['🍽️', 'mange-plastique', '#1e88e5'], ['⏹', 'point final', '#e53935'], ['💡', 'lumière', '#fbc02d'], ['🦨', 'mauvaise odeur', '#8d6e63']], r = rng(9), P = PI.map((p, i) => ({ p, i, x: 70 + i * 105, y: 170 + (i % 2) * 60, vx: (r() - 0.5) * 70, vy: (r() - 0.5) * 60 })); let st = 'briques', pris = 0, B = [], D = [], J = [], t = 0, u = 0, hx = 280, hy = 180;
    const lance = () => { st = 'mer'; t = 0; B = Array.from({ length: 7 }, () => ({ x: 280 + r() * 40, y: 180 + r() * 40, vx: 0, vy: 0, f: r() * 6 })); D = Array.from({ length: 24 }, (_, i) => ({ e: ['🧴', '🛍️', '🥤', '🧃'][i % 4], x: 30 + r() * 500, y: 56 + r() * 280, f: r() * 6 })); J = [0, 1, 2].map((i) => ({ x: 100 + i * 180, y: i % 2 ? 90 : 300, a: r() * 6 })); };
    return {
      icone: '👆', get viseur() { return st === 'mer'; },
      update(dt, h) {
        u += dt; hx = h.x; hy = h.y;
        if (st === 'briques') { for (const o of P) { if (o.ok) continue; o.x += o.vx * dt; o.y += o.vy * dt; if (o.x < 55 || o.x > 505) o.vx *= -1; if (o.y < 130 || o.y > 325) o.vy *= -1; o.x = clamp(o.x, 55, 505); o.y = clamp(o.y, 130, 325); }
          if (!h.act) return; const o = P.filter((q) => !q.ok).find((q) => Math.abs(q.x - h.x) < 58 && Math.abs(q.y - h.y) < 30); if (!o) return; if (o.i === pris) { o.ok = 1; pris++; K.api.sfx.good(); K.fx.eclat(o.x, o.y, o.p[2], 14); if (pris === 3) { lance(); K.ok('La bactérie est prête ! Guide l’essaim vers le plastique, évite la Javel.'); } else K.dit(pris === 1 ? 'Interrupteur posé ! Et maintenant, le gène qui fait le travail.' : 'Plus que le point final ⏹.'); } else K.non(o.i > 2 ? `Le gène « ${o.p[1]} » ne mange pas le plastique !` : pris === 0 ? 'Sans interrupteur ▶ au début, la cellule ne lit rien.' : 'Pas encore : d’abord le gène mange-plastique 🍽️.'); return; }
        t += dt; for (const j of J) { j.a += (Math.sin(u * 0.7 + j.x) * 0.8) * dt; j.x += Math.cos(j.a) * 42 * dt; j.y += Math.sin(j.a) * 34 * dt; if (j.x < 40 || j.x > 520) j.a = Math.PI - j.a; if (j.y < 70 || j.y > 320) j.a = -j.a; j.x = clamp(j.x, 40, 520); j.y = clamp(j.y, 70, 320); }
        for (const b of B) { const dx = h.x + Math.cos(b.f + u) * (8 + B.length * 0.9) - b.x, dy = h.y + Math.sin(b.f * 2 + u * 1.3) * (8 + B.length * 0.8) - b.y; b.vx += (dx * 5 - b.vx * 3.6) * dt; b.vy += (dy * 5 - b.vy * 3.6) * dt; const v = Math.hypot(b.vx, b.vy), m = 210; if (v > m) { b.vx *= m / v; b.vy *= m / v; } b.x += b.vx * dt; b.y += b.vy * dt; }
        for (let i = D.length - 1; i >= 0; i--) { const d = D[i]; d.x += Math.sin(u + d.f) * 8 * dt; if (B.some((b) => near(b, d.x, d.y, 17))) { K.fx.eclat(d.x, d.y, '#aed581', 8); K.api.sfx.move(); D.splice(i, 1); if (B.length < 40) B.push({ x: d.x, y: d.y, vx: 0, vy: 0, f: r() * 6 }); } }
        const n = B.length; B = B.filter((b) => !J.some((j) => near(b, j.x, j.y, 27))); if (B.length < n) { K.api.sfx.bad(); K.fx.eclat(h.x, h.y, '#ef9a9a', 6); }
        if (!D.length) K.gagne(`Tout le plastique est mangé en ${Math.round(t)} secondes, avec ${B.length} bactéries. ${cfg.ok}`); else if (!B.length) { K.non('La Javel a tué tout l’essaim ! On repart avec 7 bactéries. Contourne les nuages rouges.'); lance(); } else if (t > 60) { K.non('Trop lent : le courant a ramené du plastique ! On recommence.'); lance(); }
      },
      bot() { if (st === 'briques') { const o = P[pris]; return { x: o.x, y: o.y, act: true }; } const c = B.length ? B.reduce((s, b) => ({ x: s.x + b.x / B.length, y: s.y + b.y / B.length }), { x: 0, y: 0 }) : { x: 280, y: 180 }; const cout = (d) => Math.hypot(d.x - c.x, d.y - c.y) + J.reduce((s, j) => s + (near(d, j.x, j.y, 80) ? 400 : 0), 0); const d = D.reduce((a, b) => (cout(b) < cout(a) ? b : a), D[0]); if (!d) return {}; let x = d.x, y = d.y; for (const j of J) { const q = Math.hypot(c.x - j.x, c.y - j.y); if (q < 95) { x = c.x + (c.x - j.x) * 1.2; y = c.y + (c.y - j.y) * 1.2; } } return { x: clamp(x, 10, 550), y: clamp(y, 50, 350) }; },
      draw(ctx) {
        if (st === 'briques') { rr(ctx, 20, 14, 520, 78, 18, '#ffffffc8', '#0002', 1); for (let i = 0; i < 3; i++) { const x = 110 + i * 170, p = PI[i]; rr(ctx, x - 76, 24, 152, 58, 14, i < pris ? p[2] : '#eceff1', i === pris ? '#ff6f00' : '#0002', i === pris ? 4 : 1); if (i < pris) fit(ctx, `${p[0]} ${p[1]}`, x, 53, 14, '#fff', '900', 140); else txt(ctx, `brique ${i + 1}`, x, 53, 14, '#607d8b', 'center', '800'); } for (const o of P) if (!o.ok) { rr(ctx, o.x - 56, o.y - 28, 112, 56, 16, o.p[2], '#fff', 3); emoji(ctx, o.p[0] === '▶' ? '▶️' : o.p[0] === '⏹' ? '⏹️' : o.p[0], o.x, o.y - 8, 22); fit(ctx, o.p[1], o.x, o.y + 16, 12, '#fff', '900', 106); } return; }
        for (const d of D) emoji(ctx, d.e, d.x, d.y + Math.sin(u * 2 + d.f) * 3, 27); for (const j of J) { for (let k = 0; k < 6; k++) circle(ctx, j.x + Math.cos(k * 1.05 + u) * 17, j.y + Math.sin(k * 1.05 + u) * 14, 12, '#ef9a9a'); circle(ctx, j.x, j.y, 15, '#e53935'); txt(ctx, '!', j.x, j.y, 18, '#fff', 'center', '900'); }
        circle(ctx, hx, hy, 12, null, '#ffffff', 3); for (const b of B) { circle(ctx, b.x, b.y, 8, '#7cb342', '#33691e', 2); circle(ctx, b.x + 3, b.y - 2, 2, '#1b2a10'); }
        rr(ctx, 8, 6, 544, 32, 12, '#ffffffe8'); txt(ctx, `🦠 ${B.length} bactéries`, 20, 22, 15, '#33691e', 'left', '900'); txt(ctx, `plastique : ${D.length}`, 300, 22, 15, '#0d47a1', 'center', '900'); rr(ctx, 400, 17, 140, 10, 5, '#cfd8dc'); rr(ctx, 400, 17, Math.max(10, 140 * (1 - t / 60)), 10, 5, t > 45 ? '#e53935' : '#42a5f5');
      } };
  });
}

// ── Le labo virtuel : emboîter la bonne molécule, puis doser le médicament en direct ──
export function labo(cfg) {
  return jeu(cfg, { tech: 'Biologie numérique', goal: () => 'Trouve la molécule qui s’emboîte dans la bactérie. Puis dose le médicament : tue toutes les bactéries, sans abîmer les bonnes cellules !',
    how: () => 'Prends une molécule et porte-la dans la poche de la protéine : un + attire un −, un − attire un +, et un rond va avec un rond. Ensuite, donne des doses en appuyant : garde le niveau dans la bande verte. Trop bas, les bactéries reviennent ; trop haut, les bonnes cellules souffrent.',
    start: () => 'Prends la molécule dont les 3 charges s’accrochent à la poche.' }, (K) => {
    const INV = { '+': '−', '−': '+', '●': '●' }, POCHES = [['+', '−', '●'], ['−', '−', '+']], CARTES = [[['+', '−', '●'], ['−', '+', '●'], ['−', '●', '+'], ['+', '+', '−']], [['−', '+', '+'], ['+', '●', '−'], ['+', '+', '−'], ['●', '+', '−']]]; let m = 0, st = 'dock', main = -1, u = 0, hh = { x: 280, y: 180 }, py = 180, colle = 0, c = 0, b = 40, s = 100, t = 0, G = [], V = [];
    const ok = (k) => CARTES[m][k].every((q, i) => q === INV[POCHES[m][i]]), CC = CARTES[0].map((_, i) => ({ x: 70 + (i % 2) * 104, y: 106 + Math.floor(i / 2) * 146, w: 86, h: 128 })), r = rng(6), CH = { '+': '#e53935', '−': '#1e88e5', '●': '#fbc02d' };
    const debut = () => { c = 1.4; b = 40; s = 100; t = 0; G = Array.from({ length: 70 }, () => ({ x: 24 + r() * 330, y: 24 + r() * 250, f: r() * 6 })); V = Array.from({ length: 26 }, (_, i) => ({ x: 34 + (i % 7) * 48 + (Math.floor(i / 7) % 2) * 22, y: 46 + Math.floor(i / 7) * 64 })); };
    const pastille = (ctx, x, y, q) => { circle(ctx, x, y, 15, CH[q], '#fff', 3); if (q !== '●') txt(ctx, q, x, y, 22, '#fff', 'center', '900'); };
    return {
      get icone() { return st === 'dose' ? '💊' : main >= 0 ? '✊' : '✋'; },
      update(dt, h) {
        u += dt; hh = h;
        if (st === 'dock') {
          py = 176 + Math.sin(u * 1.1) * 46; if (colle > 0) { colle -= dt; if (colle <= 0) { main = -1; if (++m >= 2) { st = 'dose'; m = 1; debut(); K.ok('Molécule trouvée ! Essayons-la dans un malade virtuel : appuie pour donner une dose.'); } else K.dit('Autre bactérie, autre poche ! Trouve la bonne molécule.'); } return; }
          if (!h.act) return; if (main < 0) { const i = CC.findIndex((k) => sur(h, k)); if (i >= 0) { main = i; K.api.sfx.click(); K.dit('Porte-la dans la poche, et appuie quand elle est bien en face.'); } return; }
          if (h.x > 330 && Math.abs(h.y - py) < 40) { if (ok(main)) { colle = 1.1; K.api.sfx.good(); K.fx.eclat(420, py, '#ffd54f', 20); K.ok('Clac ! Les 3 charges s’accrochent.'); } else { const i = CARTES[m][main].findIndex((q, k) => q !== INV[POCHES[m][k]]); K.non(`Repoussée ! ${CARTES[m][main][i]} ne s’accroche pas à ${POCHES[m][i]}. Un + va avec un −, un rond avec un rond.`); K.fx.eclat(400, py, '#e53935', 10); main = -1; } } else if (h.x > 330) K.dit('Presque : mets-la bien en face de la poche, qui bouge.'); else main = -1; return;
        }
        t += dt; if (h.act) { c = Math.min(5, c + 0.85); K.api.sfx.click(); K.fx.eclat(450, 300 - c * 50, '#7e57c2', 7); } c *= Math.exp(-0.3 * dt); b *= Math.exp((0.5 - 0.29 * c) * dt); if (c > 3.2) s -= (c - 3.2) * 13 * dt; else s = Math.min(100, s + 2 * dt); s -= Math.max(0, b - 60) * 0.05 * dt;
        for (const g of G) { g.x += Math.cos(g.f + u) * 26 * dt; g.y += Math.sin(g.f * 2 + u) * 22 * dt; }
        if (b < 1) K.gagne(`Zéro bactérie, et ${Math.round(s)} % des bonnes cellules vont bien. ${cfg.ok}`); else if (s < 70) { K.non('Trop de médicament : moins de 70 % des bonnes cellules vont bien ! On relance la simulation : espace les doses.'); debut(); } else if (b > 110) { K.non('Pas assez de médicament : les bactéries ont tout envahi ! Donne des doses plus souvent.'); debut(); }
      },
      bot() { if (st === 'dose') return { x: 450, y: 180, act: c < 2.3, rep: 1 }; if (colle > 0) return {}; if (main < 0) { const k = CC[CARTES[m].findIndex((_, i) => ok(i))]; return { x: k.x, y: k.y, act: true }; } return { x: 400, y: py, act: true }; },
      draw(ctx) {
        if (st === 'dock') {
          CARTES[m].forEach((q, i) => { const k = CC[i], ht = main < 0 && sur(hh, k); rr(ctx, k.x - k.w / 2, k.y - k.h / 2, k.w, k.h, 18, i === main ? '#ffffff60' : '#ffffffd8', ht ? '#ff6f00' : '#0002', ht ? 4 : 1); if (i !== main) { line(ctx, k.x, k.y - 38, k.x, k.y + 38, '#6d4c41', 8); q.forEach((v, j) => pastille(ctx, k.x, k.y - 38 + j * 38, v)); } });
          circle(ctx, 480, py, 92, '#ab47bc', '#7b1fa2', 5); circle(ctx, 505, py - 34, 9, '#fff'); circle(ctx, 507, py - 34, 4, '#311b92'); circle(ctx, 528, py - 26, 9, '#fff'); circle(ctx, 530, py - 26, 4, '#311b92'); rr(ctx, 382, py - 60, 58, 120, 16, '#f3e5f5', '#7b1fa2', 3); POCHES[m].forEach((v, j) => pastille(ctx, 424, py - 38 + j * 38, v));
          if (main >= 0) { const x = colle > 0 ? 392 : clamp(hh.x, 20, 392), y = colle > 0 ? py : hh.y; line(ctx, x, y - 38, x, y + 38, '#6d4c41', 8); CARTES[m][main].forEach((v, j) => pastille(ctx, x, y - 38 + j * 38, v)); } txt(ctx, `Bactérie ${m + 1} / 2`, 470, 340, 15, '#4a148c', 'center', '900'); fit(ctx, 'Tes molécules', 122, 22, 15, '#4a148c', '900', 200); return;
        }
        rr(ctx, 8, 8, 366, 276, 18, '#fff3f0', '#0002', 1); V.forEach((v, i) => { const mal = i >= V.length * s / 100; circle(ctx, v.x, v.y, 20, mal ? '#cfd8dc' : '#f8bbd0', mal ? '#90a4ae' : '#ec407a', 2); circle(ctx, v.x, v.y, 7, mal ? '#90a4ae' : '#ec407a'); }); for (let i = 0; i < Math.min(G.length, Math.ceil(b * 0.62)); i++) emoji(ctx, '🦠', clamp(G[i].x, 20, 362), clamp(G[i].y, 20, 272), 23);
        const Y = (v) => 278 - v * 50; rr(ctx, 418, 20, 64, 266, 20, '#eceff1', '#90a4ae', 3); rr(ctx, 422, Y(3.2), 56, 60, 4, '#a5d6a7'); rr(ctx, 426, Y(c), 48, Math.max(10, 282 - Y(c)), 14, c > 3.2 ? '#e53935' : c < 2 ? '#ffb300' : '#7e57c2'); line(ctx, 410, Y(c), 490, Y(c), '#311b92', 5); txt(ctx, 'trop', 520, 60, 15, '#c62828', 'center', '900'); txt(ctx, 'bien', 520, Y(2.6), 15, '#2e7d32', 'center', '900'); txt(ctx, 'peu', 520, 236, 15, '#ef6c00', 'center', '900');
        rr(ctx, 8, 296, 366, 56, 14, '#ffffffe8'); txt(ctx, '🦠 bactéries', 20, 311, 13, '#6a1b9a', 'left', '900'); rr(ctx, 150, 306, 210, 10, 5, '#cfd8dc'); rr(ctx, 150, 306, clamp(210 * b / 110, 10, 210), 10, 5, '#ab47bc'); txt(ctx, '💗 bonnes cellules', 20, 336, 13, '#ad1457', 'left', '900'); rr(ctx, 170, 331, 190, 10, 5, '#cfd8dc'); rr(ctx, 170, 331, Math.max(10, 190 * s / 100), 10, 5, '#ec407a'); rr(ctx, 170 + 133, 327, 3, 18, 1, '#b71c1c'); txt(ctx, 'appuie = 1 dose', 456, 326, 15, '#4527a0', 'center', '900');
      } };
  });
}

// ── CRISPR : repérer la lettre fausse qui défile, la couper, attraper la bonne ──
export function crispr(cfg) {
  return jeu(cfg, { tech: 'ADN · Édition génétique', goal: () => 'Repère la lettre fausse dans le gène du malade, coupe-la, puis attrape la bonne lettre. Trois malades à guérir !',
    how: () => 'Le gène sain défile en haut, celui du malade en bas. Quand deux lettres ne sont pas pareilles, touche celle du bas : CRISPR la coupe. Des lettres flottent alors : attrape la même que dans le gène sain. Chaque malade a 2 erreurs, et ça accélère.',
    start: () => 'Compare le haut et le bas, et touche la lettre fausse en bas.' }, (K) => {
    const M = [['🐰', 'Lulu', 'ATGGCTTACGATCG', { 4: 'A', 11: 'G' }], ['🐻', 'Nours', 'CCATAGGCTTAGCA', { 3: 'G', 9: 'C' }], ['🦊', 'Roxie', 'GATTCGCAATCGTC', { 5: 'T', 12: 'A' }]], r = rng(12), SP = 50; let m = 0, o = 0, vie = 5, trou = -1, bul = [], P, u = 0, gueri = 0, hh = { x: 280, y: 150 };
    const charge = () => { P = [...M[m][2]]; for (const k in M[m][3]) P[k] = M[m][3][k]; o = -120; trou = -1; }; charge(); const n = 14, LT = n * SP, X = (i) => { let x = (i * SP - o) % LT; if (x < -40) x += LT; return x; }, reste = () => P.filter((c, i) => c !== M[m][2][i]).length, perd = (s) => { vie--; K.non(s); if (vie <= 0) { vie = 5; m = 0; charge(); K.non('Trop d’erreurs de coupe : on reprend avec le premier malade.'); } };
    return {
      get icone() { return trou < 0 ? '✂️' : '🖐️'; },
      update(dt, h) {
        u += dt; hh = h; if (gueri > 0) { gueri -= dt; if (gueri <= 0) { if (m === 2) { K.gagne(cfg.ok); return; } m++; charge(); K.dit(`Au tour de ${M[m][1]} : 2 lettres fausses à trouver.`); } return; }
        o += dt * (46 + m * 20) * (trou < 0 ? 1 : 0.15); for (const b of bul) { b.x += b.vx * dt; b.y += b.vy * dt; if (b.x < 40 || b.x > 520) b.vx *= -1; if (b.y < 232 || b.y > 316) b.vy *= -1; b.x = clamp(b.x, 40, 520); b.y = clamp(b.y, 232, 316); }
        if (!h.act) return;
        if (trou < 0) { if (Math.abs(h.y - 146) > 40) return; const i = P.findIndex((_, k) => Math.abs(X(k) - h.x) < 25); if (i < 0) return; K.api.sfx.click(); if (P[i] === M[m][2][i]) { K.fx.eclat(h.x, 146, '#90a4ae', 5); perd(`Cette lettre était juste : ${P[i]} en haut, ${P[i]} en bas. Cherche deux lettres différentes.`); return; } trou = i; P[i] = ''; K.fx.eclat(X(i), 146, '#ff4081', 16); bul = shuffle(['A', 'T', 'C', 'G'], r).map((l, k) => ({ l, x: 100 + k * 120, y: 250 + r() * 50, vx: (r() < 0.5 ? -1 : 1) * (50 + m * 25), vy: (r() - 0.5) * 80 })); K.ok('Coupé ! Attrape la même lettre que dans le gène sain.'); return; }
        const b = bul.find((q) => near(q, h.x, h.y, 30)); if (!b) return; if (b.l !== M[m][2][trou]) { K.fx.eclat(b.x, b.y, '#e53935', 8); perd(`${b.l} n’est pas la bonne : regarde la lettre du gène sain, au-dessus du trou.`); return; } P[trou] = b.l; K.fx.eclat(X(trou), 146, COL[b.l], 16); trou = -1; bul = []; if (reste()) K.ok('Une de réparée ! Il en reste une.'); else { gueri = 1.4; K.ok(`${M[m][1]} est guéri !`); }
      },
      bot() { if (trou >= 0) { const b = bul.find((q) => q.l === M[m][2][trou]); return b ? { x: b.x + b.vx / 30, y: b.y + b.vy / 30, act: true } : {}; } const i = P.findIndex((c, k) => c !== M[m][2][k] && X(k) > 30 && X(k) < 530); return i < 0 || gueri > 0 ? { x: 300, y: 146 } : { x: X(i), y: 146, act: true }; },
      draw(ctx) {
        txt(ctx, 'Gène sain', 12, 18, 15, '#1b5e20', 'left', '900'); txt(ctx, `Gène de ${M[m][1]}`, 12, 198, 15, '#b71c1c', 'left', '900'); rr(ctx, -10, 34, 580, 7, 3, '#81c784'); rr(ctx, -10, 175, 580, 7, 3, '#e57373');
        for (let i = 0; i < n; i++) { const x = X(i); if (x > 600) continue; const g = M[m][2][i], w = Math.sin(u * 2 + i * 0.6) * 3; rr(ctx, x - 21, 46 + w, 42, 48, 11, COL[g], trou === i ? '#fff' : '#0002', trou === i ? 5 : 1); txt(ctx, g, x, 71 + w, 24, '#fff', 'center', '900'); line(ctx, x, 96 + w, x, 120 + w, '#b0bec5', 5); if (P[i]) { rr(ctx, x - 21, 122 + w, 42, 48, 11, COL[P[i]], '#0002', 1); txt(ctx, P[i], x, 147 + w, 24, '#fff', 'center', '900'); } else rr(ctx, x - 21, 122 + w, 42, 48, 11, '#ffffff', '#ff4081', 5); }
        for (const b of bul) { circle(ctx, b.x, b.y, 27, COL[b.l], '#fff', 4); txt(ctx, b.l, b.x, b.y, 25, '#fff', 'center', '900'); } if (trou < 0) { emoji(ctx, M[m][0], 280, 270 - (gueri > 0 ? Math.abs(Math.sin(u * 8)) * 26 : 0), 62); if (!gueri) emoji(ctx, '🤒', 318, 250, 30); fit(ctx, gueri > 0 ? 'Guéri !' : `${reste()} lettre${reste() > 1 ? 's' : ''} fausse${reste() > 1 ? 's' : ''}`, 280, 318, 16, '#333', '900', 300); }
        coeurs(ctx, vie, 5, 470, 18); for (let i = 0; i < 3; i++) emoji(ctx, M[i][0], 40 + i * 40, 340, i < m || (i === m && gueri > 0) ? 28 : 18); void hh;
      } };
  });
}

// ── La forêt variée : peindre la parcelle, puis voir les maladies se propager de voisin en voisin ──
export function foret(cfg) {
  return jeu(cfg, { tech: 'Diversité génétique', goal: () => 'Plante la parcelle avec au moins 10 chênes, puis affronte 3 maladies. Il faut garder au moins 19 arbres sur 28 !',
    how: () => 'Choisis une sorte d’arbre, puis garde appuyé et passe sur la parcelle pour planter. Une maladie saute d’un arbre à son voisin de la MÊME sorte : mélange-les pour lui couper la route ! Pendant l’épidémie, tu peux soigner 3 arbres malades par maladie.',
    start: () => 'Tout est en chênes : dangereux ! Choisis une autre sorte et passe sur la parcelle.' }, (K) => {
    const T = [['🌳', 'chêne', '#2e7d32'], ['🌲', 'pin', '#00695c'], ['🍁', 'érable', '#ef6c00']], C = 7, R = 4, S = 58, ox = 10, oy = 12, r = rng(33), PAL = T.map((_, i) => ({ x: 490, y: 42 + i * 64, w: 120, h: 56 })), B = { x: 490, y: 262, w: 124, h: 46 }; let g = Array(28).fill(0), e = Array(28).fill(0), tm = Array(28).fill(0), sel = 1, st = 'plante', vague = 0, soin = 3, u = 0, pause = 0, hh = { x: 0, y: 0 }, dur = 0;
    const X = (i) => ox + (i % C + 0.5) * S, Y = (i) => oy + (Math.floor(i / C) + 0.5) * S, vois = (i) => [i % C ? i - 1 : -1, i % C < C - 1 ? i + 1 : -1, i - C, i + C].filter((k) => k >= 0 && k < 28), nbv = () => e.filter((v) => v !== 2).length, ch = () => g.filter((v) => !v).length, cell = (h) => { const x = Math.floor((h.x - ox) / S), y = Math.floor((h.y - oy) / S); return x >= 0 && x < C && y >= 0 && y < R ? y * C + x : -1; };
    const attaque = () => { const L = shuffle([...Array(28).keys()].filter((i) => g[i] === vague && e[i] === 0), r).slice(0, 2); L.forEach((i) => { e[i] = 1; tm[i] = 0; }); soin = 3; dur = 0; K.non(`Maladie des ${T[vague][1]}s ! Elle saute de voisin en voisin.`); };
    return {
      icone: '🌱',
      update(dt, h) {
        u += dt; hh = h; const i = cell(h);
        if (st === 'plante') { if (h.act) { const k = PAL.findIndex((p) => sur(h, p)); if (k >= 0) { sel = k; K.api.sfx.click(); return; } if (sur(h, B)) { if (ch() < 10) { K.non(`${ch()} chênes seulement : il en faut 10 pour que la forêt repousse vite.`); return; } st = 'maladie'; vague = 0; attaque(); return; } } if ((h.hold || h.act) && i >= 0 && g[i] !== sel) { g[i] = sel; K.api.sfx.move(); K.fx.eclat(X(i), Y(i), T[sel][2], 5); } return; }
        if (pause > 0) { pause -= dt; if (pause <= 0) { vague++; if (vague < 3) attaque(); else if (nbv() >= 19) K.gagne(`Il reste ${nbv()} arbres sur 28 après 3 maladies. ${cfg.ok}`); else { K.non(`Il ne reste que ${nbv()} arbres sur 28. Évite de mettre côte à côte deux arbres de la même sorte !`); st = 'plante'; e.fill(0); } } return; }
        dur += dt; if (h.act && i >= 0 && e[i] === 1) { if (soin > 0) { soin--; e[i] = 3; K.api.sfx.good(); K.fx.mot('soigné !', X(i), Y(i), '#1b5e20'); } else K.dit('Plus de remède pour cette maladie !'); }
        for (let k = 0; k < 28; k++) if (e[k] === 1) { const a = tm[k]; tm[k] += dt; if (a < 0.9 && tm[k] >= 0.9) for (const v of vois(k)) if (e[v] === 0 && g[v] === g[k] && r() < 0.85) { e[v] = 1; tm[v] = 0; K.fx.eclat(X(v), Y(v), '#ab47bc', 6); } if (tm[k] > 2.4) { e[k] = 2; K.api.sfx.bad(); K.fx.eclat(X(k), Y(k), '#8d6e63', 9); } }
        if (!e.includes(1) && dur > 0.5) { for (let k = 0; k < 28; k++) if (e[k] === 3) e[k] = 0; pause = 1.3; K.dit(`${nbv()} arbres encore debout.`); }
      },
      bot() { if (st !== 'plante') return {}; for (const s of [1, 2]) { const k = g.findIndex((v, i) => (i % C + 2 * Math.floor(i / C)) % 3 === s && v !== s); if (k < 0) continue; if (sel !== s) return { x: PAL[s].x, y: PAL[s].y, act: true }; return { x: X(k), y: Y(k), act: true }; } if (ch() < 10) { const k = g.findIndex((v) => v === 2); return sel ? { x: PAL[0].x, y: PAL[0].y, act: true } : { x: X(k), y: Y(k), act: true }; } return { x: B.x, y: B.y, act: true }; },
      draw(ctx) {
        rr(ctx, ox - 4, oy - 4, C * S + 8, R * S + 8, 16, '#a1887f'); const c = cell(hh); for (let i = 0; i < 28; i++) { rr(ctx, X(i) - 27, Y(i) - 27, 54, 54, 11, e[i] === 1 ? '#e1bee7' : e[i] === 2 ? '#8d6e63' : '#aed581', i === c ? '#ff6f00' : '#0001', i === c ? 4 : 1); if (e[i] === 2) emoji(ctx, '🪵', X(i), Y(i) + 6, 26); else emoji(ctx, T[g[i]][0], X(i) + (e[i] === 1 ? Math.sin(u * 30) * 2 : 0), Y(i), 42); if (e[i] === 1) emoji(ctx, '🦠', X(i) + 15, Y(i) - 14, 21); }
        if (st === 'plante') { T.forEach((t, i) => { const p = PAL[i], n = g.filter((v) => v === i).length; rr(ctx, p.x - 60, p.y - 28, 120, 56, 14, i === sel ? '#fff59d' : '#ffffffd8', i === sel ? '#ff6f00' : '#0002', i === sel ? 4 : 1); emoji(ctx, t[0], p.x - 34, p.y, 36); txt(ctx, `${n}`, p.x + 22, p.y, 21, '#333', 'center', '900'); }); bouton(ctx, B, '🦠 Affronter', sur(hh, B), ch() >= 10); rr(ctx, 10, 262, 400, 40, 12, '#ffffffe0'); txt(ctx, `chênes : ${ch()} / 10 minimum`, 210, 282, 16, ch() >= 10 ? '#1b5e20' : '#c62828', 'center', '900'); }
        else { rr(ctx, 430, 14, 122, 112, 14, '#ffffffe0'); fit(ctx, `Maladie ${Math.min(3, vague + 1)} / 3`, 491, 34, 15, '#4a148c', '900', 112); emoji(ctx, T[Math.min(2, vague)][0], 470, 82, 44); emoji(ctx, '🦠', 514, 82, 34); rr(ctx, 430, 140, 122, 54, 14, '#ffffffe0'); txt(ctx, `💊 × ${soin}`, 491, 167, 19, '#333', 'center', '900'); const n = nbv(); rr(ctx, 10, 262, 540, 40, 12, '#ffffffe0'); rr(ctx, 24, 284, 512, 10, 5, '#cfd8dc'); rr(ctx, 24, 284, 512 * n / 28, 10, 5, n >= 19 ? '#43a047' : '#e53935'); rr(ctx, 24 + 512 * 19 / 28, 279, 4, 20, 2, '#b71c1c'); txt(ctx, `${n} arbres sur 28`, 280, 272, 14, '#333', 'center', '900'); }
      } };
  });
}

// ── Les tortues : étiqueter, attendre la nuit, photographier au hasard, puis calculer ──
export function tortues(cfg) {
  return jeu(cfg, { tech: 'Probabilités', goal: () => 'Étiquette 20 tortues. La nuit suivante, photographie-en 30 au hasard, puis règle le compteur : combien y en a-t-il en tout ?',
    how: () => 'Jour 1 : garde appuyé et passe sur les tortues pour les étiqueter. Puis elles se mélangent dans l’eau trouble. Jour 2 : prends des photos un peu partout. Si 1 tortue sur 5 a une étiquette, alors tes 20 étiquettes sont 1/5 de toutes les tortues !',
    start: () => 'Jour 1 : garde appuyé et passe sur les tortues pour les étiqueter.' }, (K) => {
    const N = 100, TAG = 20, VU = 30, r = rng(14), A = Array.from({ length: N }, () => ({ x: 20 + r() * 520, y: 20 + r() * 270, a: r() * 6.3, v: 24 + r() * 26 })); let st = 'jour1', t = 0, u = 0, hh = { x: 280, y: 150, hold: false }, val = 0, flash = 0; const tag = () => A.filter((q) => q.tag).length, vus = () => A.filter((q) => q.vu), part = () => vus().filter((q) => q.tag).length / Math.max(1, vus().length), est = () => TAG / Math.max(0.05, part());
    return {
      icone: '🏷️', get viseur() { return st !== 'jour1'; },
      update(dt, h) {
        u += dt; hh = { x: h.x, y: h.y, hold: h.hold }; flash = Math.max(0, flash - dt * 3); const k = st === 'nuit' ? 5 : 1; for (const q of A) { if (q.vu && st === 'compte') continue; q.a += Math.sin(u * 0.8 + q.v * 3) * dt * (st === 'nuit' ? 5 : 1); q.x += Math.cos(q.a) * q.v * k * dt; q.y += Math.sin(q.a) * q.v * k * dt; if (q.x < 16 || q.x > 544) q.a = Math.PI - q.a; if (q.y < 16 || q.y > 292) q.a = -q.a; q.x = clamp(q.x, 16, 544); q.y = clamp(q.y, 16, 292); }
        if (st === 'jour1') { if (h.hold || h.act) for (const q of A) if (!q.tag && tag() < TAG && near(q, h.x, h.y, 22)) { q.tag = 1; K.api.sfx.move(); K.fx.eclat(q.x, q.y, '#ffeb3b', 7); } if (tag() >= TAG) { st = 'nuit'; t = 0; K.ok('20 étiquettes posées ! La nuit tombe, les tortues se mélangent…'); } }
        else if (st === 'nuit') { t += dt; if (t > 3) { st = 'jour2'; K.dit('Jour 2 : l’eau est trouble. Prends des photos un peu partout !'); } }
        else if (st === 'jour2') { if (!h.act) return; const L = A.filter((q) => !q.vu && near(q, h.x, h.y, 50)); if (!L.length) { K.dit('Personne ici : essaie ailleurs.'); return; } flash = 1; K.api.sfx.click(); L.forEach((q) => { q.vu = 1; }); K.fx.mot(`${L.filter((q) => q.tag).length} étiquette(s) sur ${L.length}`, h.x, h.y - 40, '#fff59d'); if (vus().length >= VU) { st = 'compte'; const n = vus().length, k2 = vus().filter((q) => q.tag).length; K.ok(`${k2} étiquettes sur ${n} tortues photographiées : environ 1 sur ${Math.round(n / Math.max(1, k2))}. Combien en tout ?`); } else K.dit(`${vus().length} tortues vues sur ${VU}.`); }
        else { val = Math.round(clamp((h.x - 40) / 480, 0, 1) * 250 / 5) * 5; if (h.act) { if (Math.abs(val - est()) <= 14 || Math.abs(val - N) <= 14) K.gagne(`Bravo ! Tes photos disaient environ ${Math.round(est())}, et il y en a vraiment ${N}. ${cfg.ok}`); else { const k2 = Math.max(1, vus().filter((q) => q.tag).length), s = vus().length / k2; K.non(`1 tortue vue sur ${Math.round(s)} a une étiquette. Tes 20 étiquettes sont donc 1 part sur ${Math.round(s)} : combien font 20 × ${Math.round(s)} ?`); } } }
      },
      bot(h) { if (st === 'jour1') { const q = A.filter((a) => !a.tag).reduce((a, b) => (Math.hypot(b.x - h.x, b.y - h.y) < Math.hypot(a.x - h.x, a.y - h.y) ? b : a)); return { x: q.x, y: q.y, hold: true }; } if (st === 'jour2') { const Z = [[120, 80], [430, 230], [430, 80], [120, 230], [280, 150]], z = Z[Math.floor(u * 1.4) % 5]; return { x: z[0], y: z[1], act: true, rep: 1 }; } return st === 'compte' ? { x: 40 + clamp(est(), 0, 250) / 250 * 480, y: 330, act: true } : {}; },
      draw(ctx) {
        for (const q of A) { const flou = st === 'jour2' && !q.vu; if (st === 'compte' && !q.vu) continue; if (flou) { ctx.globalAlpha = 0.3; circle(ctx, q.x, q.y, 9, '#b3e5fc'); ctx.globalAlpha = 1; continue; } emoji(ctx, '🐢', q.x, q.y, st === 'compte' ? 26 : 23); if (q.tag) circle(ctx, q.x + 8, q.y - 8, 6, '#ffeb3b', '#e65100', 2); }
        if (st === 'nuit') { ctx.globalAlpha = 0.5 * Math.sin(Math.min(1, t / 3) * 3.14); rr(ctx, 0, 0, 560, 360, 0, '#0d1b3e'); ctx.globalAlpha = 1; emoji(ctx, '🌙', 280, 60, 50); }
        if (st === 'jour1') circle(ctx, hh.x, hh.y, 22, null, hh.hold ? '#ffeb3b' : '#ffffff', 4); if (st === 'jour2') circle(ctx, hh.x, hh.y, 50, null, flash > 0 ? '#ffffff' : '#ffb300', 4 + flash * 8);
        rr(ctx, 6, 308, 548, 46, 12, '#ffffffe8'); if (st === 'jour1' || st === 'nuit') { txt(ctx, `🏷️ étiquettes : ${tag()} / ${TAG}`, 280, 331, 17, '#e65100', 'center', '900'); } else if (st === 'jour2') { for (let i = 0; i < VU; i++) { const q = vus()[i]; circle(ctx, 24 + i * 17.6, 331, 7, q ? (q.tag ? '#ffeb3b' : '#4db6ac') : '#cfd8dc', '#0003', 1); } }
        else { rr(ctx, 40, 327, 480, 9, 4, '#cfd8dc'); circle(ctx, 40 + 480 * val / 250, 331, 12, '#00897b', '#fff', 3); rr(ctx, 170, 118, 220, 72, 16, '#fffffff0', '#0002', 1); txt(ctx, `${val} tortues`, 280, 142, 25, '#00695c', 'center', '900'); txt(ctx, `${vus().filter((q) => q.tag).length} étiquettes sur ${vus().length} vues`, 280, 170, 14, '#444', 'center', '800'); }
      } };
  });
}

// ── Le grand final : freiner l’épidémie, attraper le virus, remplir les vaccins ──
export function virus(cfg) {
  return jeu(cfg, { tech: 'IA + biologie numérique + biologie synthétique', goal: () => 'Trois missions : isole les malades avant que l’hôpital déborde, accroche les anticorps au virus, puis remplis 8 vaccins !',
    how: () => 'Mission 1 : touche les malades pour les isoler dans une bulle, avant qu’ils contaminent les autres. Mission 2 : le virus tourne ; tire l’anticorps quand la bosse de la même forme passe en bas. Mission 3 : garde appuyé pour remplir chaque flacon jusqu’à la zone verte, sans déborder.',
    start: () => 'Mission 1 : touche vite les malades 🤒 pour les isoler !' }, (K) => {
    const LITS = 16, r = rng(17), SH = ['▲', '●', '■', '◆'], CS = ['#e53935', '#fdd835', '#1e88e5', '#43a047'], NV = 8; let st = 0, u = 0, t = 0, D, prise = 0, hh = { x: 280, y: 180, hold: false }, an = 0, faits = [], cur = 0, tir = -1, F = [], bons = 0, nf = 0, fini = 0;
    const ville = () => { D = Array.from({ length: 34 }, (_, i) => ({ x: 30 + r() * 500, y: 60 + r() * 270, a: r() * 6.3, s: i < 3 ? 1 : 0, t: 0, b: 0 })); t = 0; }; ville(); const mal = () => D.filter((d) => d.s === 1).length, suiv = () => { const L = [0, 1, 2, 3].filter((k) => !faits.includes(k)); cur = L[Math.floor(r() * L.length)]; };
    return {
      get icone() { return ['🫧', '🎯', '💧'][st]; }, get viseur() { return st > 0; }, relatif: () => false,
      update(dt, h) {
        u += dt; t += dt; hh = { x: h.x, y: h.y, hold: h.hold }; if (fini > 0) { fini -= dt; if (fini <= 0) { st++; t = 0; if (st === 1) { suiv(); K.dit('Mission 2 : tire quand la bosse de la même forme passe en bas !'); } else K.dit('Mission 3 : garde appuyé pour remplir le flacon jusqu’au vert.'); } return; }
        if (st === 0) {
          prise = Math.max(0, prise - dt); for (const d of D) { d.a += Math.sin(u + d.x) * dt * 1.4; const v = d.b > 0 ? 0 : d.s === 1 ? 26 : 42; d.x += Math.cos(d.a) * v * dt; d.y += Math.sin(d.a) * v * dt; if (d.x < 22 || d.x > 538) d.a = Math.PI - d.a; if (d.y < 56 || d.y > 338) d.a = -d.a; d.x = clamp(d.x, 22, 538); d.y = clamp(d.y, 56, 338); if (d.s === 1) { d.t += dt; if (d.t > 9) { d.s = 2; d.b = 0; } } }
          for (const d of D) if (d.s === 1 && !d.b) for (const q of D) if (!q.s && near(q, d.x, d.y, 27) && r() < dt * 1.05) { q.s = 1; q.t = 0; K.fx.eclat(q.x, q.y, '#ab47bc', 6); K.api.sfx.move(); }
          if (h.act && !prise) { const L = D.filter((d) => d.s === 1 && !d.b && near(d, h.x, h.y, 34)); if (L.length) { L[0].b = 1; prise = 0.25; K.api.sfx.good(); K.fx.eclat(L[0].x, L[0].y, '#81d4fa', 9); } }
          const m = mal(); if (m > LITS) { K.non(`${m} malades pour ${LITS} lits : l’hôpital déborde ! On recommence : isole-les plus vite.`); ville(); } else if (!m) { fini = 1.5; K.ok('L’épidémie est freinée ! Maintenant, attaquons le virus lui-même.'); }
        } else if (st === 1) {
          an += dt * (0.85 + faits.length * 0.22); if (tir >= 0) { tir += dt * 2.6; if (tir >= 1) { tir = -1; const k = [0, 1, 2, 3].find((i) => { const w = Math.atan2(Math.sin(an + i * 1.571 - 1.571), Math.cos(an + i * 1.571 - 1.571)); return Math.abs(w) < 0.4; }); if (k === cur && !faits.includes(k)) { faits.push(k); K.api.sfx.good(); K.fx.eclat(280, 236, CS[k], 18); if (faits.length === 4) { fini = 1.6; K.ok('Le virus est bloqué ! Reste à fabriquer le vaccin pour tout le monde.'); return; } K.ok('Accroché ! Bosse suivante.'); suiv(); } else { K.non(k === undefined ? 'Dans le vide ! Attends que la bosse soit tout en bas.' : `La forme ${SH[cur]} ne s’accroche pas à ${SH[k]}.`); K.fx.eclat(280, 240, '#90a4ae', 8); } } } else if (h.act) { tir = 0; K.api.sfx.click(); }
        } else {
          nf -= dt; if (nf <= 0) { F.push({ x: -40, v: 0 }); nf = 1.5 - bons * 0.05; } const f0 = F.find((f) => Math.abs(f.x - 280) < 34); if (h.hold && f0) f0.v += dt * 1.35;
          for (const f of F) { const a = f.x; f.x += dt * (74 + bons * 4); if (a <= 314 && f.x > 314) { if (f.v >= 0.62 && f.v <= 0.92) { bons++; K.api.sfx.good(); K.fx.mot('parfait !', 330, 150, '#1b5e20'); if (bons >= NV) { K.gagne(cfg.ok); return; } } else { K.non(f.v > 0.92 ? 'Ça déborde ! Lâche un peu plus tôt.' : f.v < 0.1 ? 'Flacon vide ! Garde appuyé quand il est sous le robinet.' : 'Pas assez rempli : garde appuyé plus longtemps.'); } } } F = F.filter((f) => f.x < 620);
        }
      },
      bot(h) { if (st === 0) { const L = D.filter((d) => d.s === 1 && !d.b); if (!L.length) return {}; const d = L.reduce((a, b) => (Math.hypot(b.x - h.x, b.y - h.y) < Math.hypot(a.x - h.x, a.y - h.y) ? b : a)); return { x: d.x, y: d.y, act: true }; } if (st === 1) { const w = an + (0.85 + faits.length * 0.22) / 2.6 + cur * 1.571 - 1.571; return { x: 280, y: 320, act: tir < 0 && Math.abs(Math.atan2(Math.sin(w), Math.cos(w))) < 0.12 }; } const f = F.find((q) => Math.abs(q.x - 280) < 34); return { x: 280, y: 200, hold: !!f && f.v < 0.76 }; },
      draw(ctx) {
        ['1 · Freiner', '2 · Accrocher', '3 · Fabriquer'].forEach((s, i) => { rr(ctx, 10 + i * 182, 6, 176, 28, 14, i < st ? '#66bb6a' : i === st ? '#ffca28' : '#ffffffb0'); fit(ctx, s, 98 + i * 182, 20, 14, '#263238', '900', 160); });
        if (st === 0) { for (const d of D) { emoji(ctx, d.s === 1 ? '🤒' : d.s === 2 ? '😎' : '🐥', d.x, d.y, 27); if (d.s === 1 && !d.b) circle(ctx, d.x, d.y, 22, null, '#e53935', 3); if (d.b) circle(ctx, d.x, d.y, 21, '#81d4fa55', '#0288d1', 4); } const m = mal(); rr(ctx, 110, 40, 340, 14, 7, '#cfd8dc'); rr(ctx, 110, 40, clamp(340 * m / LITS, 14, 340), 14, 7, m > LITS * 0.7 ? '#e53935' : '#ffa726'); txt(ctx, `🏥 ${m} / ${LITS}`, 500, 47, 15, '#b71c1c', 'center', '900'); }
        else if (st === 1) { circle(ctx, 280, 150, 62 + Math.sin(u * 3) * 2, '#ad1457', '#880e4f', 5); emoji(ctx, '😈', 280, 150, 56); for (let i = 0; i < 4; i++) { const w = an + i * 1.571, x = 280 + Math.cos(w) * 86, y = 150 + Math.sin(w) * 86, f = faits.includes(i); line(ctx, 280 + Math.cos(w) * 60, 150 + Math.sin(w) * 60, x, y, '#880e4f', 9); circle(ctx, x, y, 21, f ? '#b0bec5' : CS[i], '#fff', 3); txt(ctx, f ? '🔒' : SH[i], x, y, 22, '#fff', 'center', '900'); } const Y = 322 - (tir >= 0 ? tir * 78 : 0); if (!fini) { line(ctx, 280, Y, 280, Y + 26, '#5c6bc0', 9); line(ctx, 280, Y, 264, Y - 16, '#5c6bc0', 8); line(ctx, 280, Y, 296, Y - 16, '#5c6bc0', 8); circle(ctx, 280, Y - 20, 17, CS[cur], '#fff', 3); txt(ctx, SH[cur], 280, Y - 20, 19, '#fff', 'center', '900'); } line(ctx, 280, 290, 280, 250, '#5c6bc055', 3, [5, 5]); }
        else { rr(ctx, 246, 44, 68, 60, 14, '#607d8b'); rr(ctx, 268, 100, 24, 26, 6, '#455a64'); if (hh.hold) line(ctx, 280, 126, 280, 232, '#4dd0e1', 10); rr(ctx, -10, 276, 580, 20, 8, '#78909c'); for (let i = 0; i < 12; i++) circle(ctx, ((i * 50 + u * 74) % 600) - 20, 300, 9, '#455a64'); for (const f of F) { rr(ctx, f.x - 25, 176, 50, 100, 14, '#ffffffc0', '#90a4ae', 3); rr(ctx, f.x - 22, 276 - 92, 44, 28, 5, '#a5d6a7'); const hF = clamp(f.v, 0, 1.05) * 92; if (hF > 4) rr(ctx, f.x - 21, 274 - hF, 42, hF, 8, f.v > 0.92 ? '#ef5350' : '#26c6da'); } for (let i = 0; i < NV; i++) emoji(ctx, '💉', 60 + i * 63, 334, i < bons ? 32 : 15); }
      } };
  });
}
