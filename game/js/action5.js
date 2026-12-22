// Défi du potager : croiser des citrouilles, génération après génération (sélection et génétique).
import { H } from './dessin.js';
import { jeu, clamp } from './action.js';
const { txt, rr, circle, bar, rng, gauss } = H;

// Chaque citrouille porte trois gènes entre 0 et 1 : la taille, la couleur et les taches.
export function croisement(cfg) {
  return jeu(cfg, { tech: 'Génétique', goal: (c) => `Obtiens une citrouille géante, bien orange et sans taches, en ${c.generations} générations !`,
    how: () => 'Choisis deux parents : vise une citrouille et appuie, puis une autre. Leurs six graines poussent aussitôt ! Chaque bébé reçoit ses gènes au hasard, de l’un ou de l’autre parent. Marie une grosse avec une bien orange : un bébé peut avoir les deux.',
    start: () => 'Choisis le premier parent.' }, (K) => {
    const P = [0, 1, 2, 3, 4, 5].map((i) => ({ x: 74 + (i % 3) * 132, y: 96 + Math.floor(i / 3) * 158 })), r = rng(cfg.seed || 5);
    let L, gen, a = -1, b = -1, t = 0, u = 0, vise = 0, best = 0;
    const note = (g) => Math.round(100 * clamp(1 - ((1 - g.t) + (1 - g.c) + g.m) / 3, 0, 1));
    const debut = () => { gen = 1; a = b = -1; L = P.map((_, i) => ({ t: 0.12 + r() * 0.25 + (i % 3 === 0 ? 0.35 : 0), c: 0.08 + r() * 0.25 + (i % 3 === 1 ? 0.45 : 0), m: 0.55 + r() * 0.35 - (i % 3 === 2 ? 0.45 : 0), n: 0 })); }; debut();
    const bebe = (p, q) => { const g = (k) => clamp((r() < 0.5 ? p : q)[k] + gauss(r) * 0.11, 0, 1); return { t: g('t'), c: g('c'), m: g('m'), n: 0 }; };
    const meilleur = () => L.reduce((s, g, i) => (note(g) > note(L[s]) ? i : s), 0);
    function choisit(i) {
      if (a < 0) { a = i; K.api.sfx.click(); K.dit('Et maintenant, avec qui ? Cherche une qualité qui lui manque.'); return; }
      if (i === a) { a = -1; K.api.sfx.move(); K.dit('Choisis le premier parent.'); return; }
      b = i; t = 0.001; K.api.sfx.good(); K.dit('Les abeilles portent le pollen… les graines germent !');
    }
    return {
      icone: '🐝',
      update(dt, h) {
        u += dt; let d = 1e9; P.forEach((p, i) => { const e = Math.hypot(h.x - p.x, h.y - p.y); if (e < d) { d = e; vise = i; } }); for (const g of L) g.n = Math.min(1, g.n + dt * 1.8);
        if (t > 0) { t += dt; if (t > 1.1) {
          const p = L[a], q = L[b]; L = P.map(() => bebe(p, q)); gen++; a = b = -1; t = 0; const m = meilleur(), s = note(L[m]); best = s; P.forEach((o, i) => { if (i === m) K.fx.eclat(o.x, o.y, '#ffb300', 12); });
          if (s >= cfg.cible) K.gagne(`${s} % ! ${cfg.ok}`);
          else if (gen > cfg.generations) { K.non(`Plus de graines : la meilleure était à ${s} %. Nouvelle récolte ! Garde toujours la meilleure, et marie-la avec celle qui a ce qui lui manque.`); debut(); }
          else { K.api.sfx.move(); K.dit(`Génération ${gen} : la meilleure est à ${s} %. ${L[m].t < 0.7 ? 'Il faut plus gros !' : L[m].c < 0.7 ? 'Il faut plus orange !' : 'Encore moins de taches !'}`); }
        } return; }
        if (h.act && d < 74) choisit(vise);
      },
      bot() { if (t > 0) return {}; const m = meilleur(); if (a < 0) return { ...P[m], act: true, rep: 1 }; let k = -1, bv = -1; L.forEach((g, i) => { if (i === a) return; const p = L[a], v = Math.max(g.t, p.t) + Math.max(g.c, p.c) + 1 - Math.min(g.m, p.m) + note(g) / 100; if (v > bv) { bv = v; k = i; } }); return { ...P[k], act: true, rep: 1 }; },
      draw(ctx) {
        P.forEach((p, i) => {
          const g = L[i], sel = i === a || i === b; rr(ctx, p.x - 62, p.y - 74, 124, 148, 16, sel ? '#ffe082' : '#a9744f', sel ? '#ff8f00' : i === vise && !t ? '#ffffff' : '#7b4f32', sel || i === vise ? 4 : 2);
          const R = (13 + g.t * 28) * g.n * (sel && t ? 1 + Math.sin(t * 18) * 0.05 : 1); if (R < 2) return; const y = p.y + 30 - R * 0.75, col = `hsl(${Math.round(100 - g.c * 76)},${Math.round(48 + g.c * 45)}%,${Math.round(38 + g.c * 13)}%)`;
          ctx.relief = 4 + g.t * 3; rr(ctx, p.x - 4, y - R - 9, 8, 16, 3, '#4e7d2b'); circle(ctx, p.x - R * 0.42, y, R * 0.78, col); circle(ctx, p.x + R * 0.42, y, R * 0.78, col); circle(ctx, p.x, y, R * 0.9, col); ctx.relief = 0;
          const n = Math.round(g.m * 7); for (let k = 0; k < n; k++) circle(ctx, p.x + Math.sin(k * 2.4 + i) * R * 0.75, y + Math.cos(k * 3.1 + i) * R * 0.5, 2 + R * 0.09, '#4a5d23');
          txt(ctx, `${note(g)} %`, p.x, p.y + 58, 15, sel ? '#4e2c00' : '#ffffff', 'center', '900');
        });
        if (t > 0) { const p = P[a], q = P[b], s = (t / 1.1), k = Math.abs(((s * 2) % 2) - 1); circle(ctx, p.x + (q.x - p.x) * k, p.y + (q.y - p.y) * k - 20 + Math.sin(u * 22) * 5, 8, '#ffca28', '#5d4037', 3); }
        // la fiche : ce que l’on voit de la citrouille visée
        const g = L[vise]; rr(ctx, 418, 22, 132, 316, 16, '#fffdf4', '#c9b27c', 3); txt(ctx, `génération ${Math.min(gen, cfg.generations)} / ${cfg.generations}`, 484, 44, 14, '#5d4037', 'center', '900');
        [['taille', g.t, '#42a5f5'], ['orange', g.c, '#fb8c00'], ['peau lisse', 1 - g.m, '#66bb6a']].forEach(([s, v, c], i) => { txt(ctx, s, 484, 76 + i * 50, 14, '#37474f', 'center', '900'); bar(ctx, 430, 88 + i * 50, 108, 14, v, c, '#d7ccc8'); });
        txt(ctx, 'le but', 484, 232, 14, '#5d4037', 'center', '900'); circle(ctx, 466, 284, 29, '#f57c00'); circle(ctx, 502, 284, 29, '#f57c00'); circle(ctx, 484, 284, 33, '#fb8c00'); rr(ctx, 480, 242, 8, 16, 3, '#4e7d2b'); txt(ctx, `${cfg.cible} %`, 484, 326, 15, '#bf5b00', 'center', '900');
      } };
  });
}
