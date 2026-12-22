// Défis d’action, suite : robots qui apprennent, neurones, tri, dés et météo.
// Mêmes règles que action.js : une seule main (h.x, h.y, h.act, h.hold), et un robot joueur (`bot`) qui prouve que c’est gagnable.
import { H } from './dessin.js';
import { jeu, fit, bouton, sur, coeurs, clamp, nb, shuffle } from './action.js';
const { txt, rr, circle, line, emoji, rng } = H;

// ── Le dressage : lancer la friandise au bon moment (apprentissage par renforcement) ──
export function dressage(cfg) {
  return jeu(cfg, { tech: 'Apprentissage par renforcement', goal: () => 'Lance une friandise PENDANT que le robot avance une patte. Il doit avoir envie d’avancer à plus de 80 % !',
    how: () => 'Le chien-robot essaie des gestes au hasard. Appuie seulement quand il avance une patte : la friandise lui fait aimer ce geste. Si tu te trompes de geste, il apprend une bêtise ! Il va de plus en plus vite, et tu as 16 friandises.',
    start: () => 'Regarde le robot, et appuie seulement quand il avance une patte.' }, (K) => {
    const ACTS = ['Il avance une patte', 'Il saute sur place', 'Il se couche', 'Il tourne en rond'], r = rng(3); let env, cur, t, phase, treats, vol, x, essais, u = 0, fin = 0;
    const p = () => { const e = env.map(Math.exp), s = e.reduce((a, b) => a + b, 0); return e.map((v) => v / s); };
    const appris = (w) => { const q = p(); for (let a = 0; a < 4; a++) env[a] += w * ((a === cur ? 1 : 0) - q[a]); };
    const raz = () => { env = [0, 0, 0, 0]; cur = -1; t = 0; phase = 'pause'; treats = 16; vol = null; x = 90; essais = 0; }; raz();
    const DUR = () => Math.max(0.85, 1.7 - essais * 0.045);
    return {
      icone: '🦴',
      update(dt, h) {
        u += dt; t += dt;
        if (fin) { x += dt * 190; if (x > 500) K.gagne(cfg.ok); return; }
        if (vol) { vol.t += dt * 3.2; if (vol.t >= 1) { appris(vol.bon ? 1.25 : 1.1); K.fx.eclat(x, 178, vol.bon ? '#ffca28' : '#90a4ae', 12); if (vol.bon) K.ok('Miam ! Il a compris : avancer, c’est bien.'); else K.non(`Oups : tu as récompensé « ${ACTS[cur].toLowerCase()} ». Il va le refaire !`); vol = null; phase = 'pause'; t = 0; if (p()[0] >= 0.8) { fin = 1; K.dit('Il sait marcher ! Regarde-le courir jusqu’à sa niche !'); } else if (treats <= 0) { K.non('Plus de friandises, et il n’a pas encore appris. On recommence !'); raz(); } } return; }
        if (phase === 'pause' && t > 0.45) { const q = p(); let v = r(), a = 0; while (a < 3 && v > q[a]) { v -= q[a]; a++; } cur = a; phase = 'geste'; t = 0; essais++; }
        else if (phase === 'geste') {
          if (cur === 0) x = Math.min(330, x + dt * 26);
          if (h.act) { treats--; vol = { t: 0, bon: cur === 0, x: h.x, y: h.y }; K.api.sfx.click(); }
          else if (t > DUR()) { if (cur) appris(-0.3); else K.dit('Raté : il avançait, il fallait lancer la friandise !'); phase = 'pause'; t = 0; }
        }
      },
      bot() { return { x: 280, y: 90, act: phase === 'geste' && cur === 0 && t > 0.25 && !vol }; },
      draw(ctx) {
        rr(ctx, -10, 226, 580, 150, 0, '#9ed36a'); emoji(ctx, '🏠', 515, 196, 58); const a = fin ? 0 : phase === 'geste' || vol ? cur : -1, q = p(), T = t * 7;
        const y = 188 - (a === 1 ? Math.abs(Math.sin(T)) * 44 : 0), marche = a === 0;
        ctx.save(); ctx.translate(x, y + (a === 2 ? 16 : 0)); ctx.scale(a === 3 ? Math.cos(T * 0.7) || 0.01 : 1, 1);
        for (const [dx, ph] of [[-30, 0], [26, 3.1], [-18, 3.1], [38, 0]]) { const s = marche ? Math.sin(T + ph) * 0.55 : 0, L = a === 2 ? 8 : 30; line(ctx, dx, 10, dx + Math.sin(s) * L, 10 + Math.cos(s) * L, '#7d8aa3', 9); circle(ctx, dx + Math.sin(s) * L, 10 + Math.cos(s) * L, 7, '#495468'); }
        rr(ctx, -46, -18, 92, 36, 14, '#aab8d0'); rr(ctx, 28, -48, 46, 36, 12, '#c5d2e8'); circle(ctx, 60, -33, 7, '#263238'); circle(ctx, 62, -35, 2.5, '#fff'); line(ctx, -45, -10, -62, -30 + Math.sin(u * 9) * 5, '#5d6b85', 6); circle(ctx, 42, -53, 5, '#ff5d73'); ctx.restore();
        if (a >= 0 && !fin) { rr(ctx, 160, 12, 240, 34, 17, a === 0 ? '#c8f7c5' : '#ffffff', '#0002', 1); txt(ctx, ACTS[a], 280, 29, 17, a === 0 ? '#1b5e20' : '#455a64', 'center', '900'); }
        if (vol) emoji(ctx, '🦴', vol.x + (x + 50 - vol.x) * vol.t, vol.y + (160 - vol.y) * vol.t - Math.sin(vol.t * 3.1) * 40, 28);
        txt(ctx, `🦴 × ${treats}`, 500, 29, 17, '#5d4037', 'center', '900');
        rr(ctx, 10, 252, 540, 102, 14, '#ffffffe0'); ['Avancer', 'Sauter', 'Se coucher', 'Tourner'].forEach((n, i) => { const yy = 268 + i * 23; txt(ctx, n, 24, yy, 13, '#334', 'left', '800'); rr(ctx, 130, yy - 6, 340, 12, 6, '#dfe6ec'); rr(ctx, 130, yy - 6, Math.max(12, 340 * q[i]), 12, 6, i ? '#90a4ae' : '#43a047'); txt(ctx, `${Math.round(q[i] * 100)} %`, 508, yy, 14, '#334', 'center', '900'); }); rr(ctx, 130 + 340 * 0.8 - 2, 258, 4, 20, 2, '#e53935');
      } };
  });
}

// ── Le tri : d’abord à la main, puis en choisissant la question d’une machine (arbre de décision) ──
export function tri(cfg) {
  return jeu(cfg, { tech: 'Arbre de décision', goal: () => 'Trie d’abord toi-même : plastique à gauche, le reste à droite. Puis donne à la machine LA question qui trie comme toi !',
    how: () => 'Va à gauche ou à droite pour basculer le volet. Après 8 bons objets, il y en a trop pour toi : choisis la question que la machine doit poser, et regarde-la trier à toute vitesse.',
    start: () => 'Bascule le volet : plastique à gauche, tout le reste à droite !' }, (K) => {
    const I = cfg.items, Q = cfg.qs, r = rng(8), CARD = Q.map((_, i) => ({ x: 95 + i * 185, y: 30, w: 176, h: 44 })); let st = 'main', q = [], L = [], nt = 0.4, bon = 0, vie = 3, pan = 1, choix = -1, faux = 0, passe = 0, hh = { x: 0, y: 0 };
    const suivant = () => { if (!q.length) q = shuffle([...I], r); return q.pop(); }, oui = (o) => o[Q[choix][1]] === 1;
    return {
      icone: st === 'main' ? '✋' : '👆', relatif: () => st === 'main',
      update(dt, h) {
        hh = h; nt -= dt;
        if (st === 'main') { pan += ((h.x < 280 ? -1 : 1) - pan) * Math.min(1, dt * 16); if (nt <= 0 && bon + L.length < 9) { L.push({ o: suivant(), x: 280, y: 62, c: 0 }); nt = Math.max(0.95, 1.55 - bon * 0.07); } }
        else if (st === 'question') { const i = CARD.findIndex((c) => sur(h, c)); if (h.act && i >= 0) { choix = i; st = 'machine'; q = shuffle([...I], r); passe = faux = 0; nt = 0.2; K.api.sfx.click(); K.dit(`La machine demande : « ${Q[i][0]} »`); } }
        else if (st === 'machine') { if (nt <= 0 && q.length) { L.push({ o: q.pop(), x: 280, y: 62, c: 0 }); nt = 0.3; } if (!q.length && !L.length) { if (!faux) K.gagne(cfg.ok); else { K.non(`${faux} objets au mauvais endroit ! « ${Q[choix][0]} » ne suit pas ton tri. Essaie une autre question.`); st = 'question'; choix = -1; } } }
        const v = st === 'machine' ? 330 : 125 + bon * 7;
        for (const o of L) {
          o.y += v * dt; if (!o.c && o.y > 176) { o.c = st === 'machine' ? (oui(o.o) ? -1 : 1) : pan < 0 ? -1 : 1; } if (o.c) o.x += (280 + o.c * 150 - o.x) * Math.min(1, dt * (st === 'machine' ? 10 : 5));
          if (o.y < 286) continue; o.fini = 1; const ok = (o.c < 0) === !!o.o.plastic; K.fx.eclat(o.x, 282, ok ? '#a5d6a7' : '#ef9a9a', 9);
          if (st === 'machine') { passe++; if (!ok) { faux++; K.fx.mot('✗', o.x, 262, '#c62828'); } continue; }
          if (st !== 'main') continue;
          if (ok) { bon++; K.api.sfx.good(); if (bon >= 8) { st = 'question'; L.length = 0; K.ok('Bravo ! Mais 1000 objets arrivent… Quelle question la machine doit-elle poser ?'); break; } } else { vie--; K.non(`${o.o.n} : ${o.o.plastic ? 'c’est du plastique, à gauche' : 'ce n’est pas du plastique, à droite'} !`); if (vie <= 0) { vie = 3; bon = 0; L.length = 0; K.non('Trop d’erreurs : on recommence le tri. Regarde bien chaque objet !'); break; } }
        }
        L = L.filter((o) => !o.fini);
      },
      bot() { if (st === 'main') { const o = L.find((k) => !k.c); return { x: o ? (o.o.plastic ? 150 : 410) : 280, y: 200 }; } const w = CARD[Math.min(2, faux ? 2 : 0)]; return { x: w.x, y: w.y, act: st === 'question' }; },
      draw(ctx) {
        for (const s of [-1, 1]) { rr(ctx, 280 + s * 150 - 88, 268, 176, 82, 16, s < 0 ? '#1e88e5' : '#78909c', '#0002', 1); fit(ctx, s < 0 ? 'Plastique' : 'Tout le reste', 280 + s * 150, 326, 17, '#fff', '900', 160); }
        const p = st === 'machine' && L.length ? (L.find((o) => o.c) || { c: 1 }).c : pan; rr(ctx, 214, 60, 14, 118, 7, '#90a4ae'); rr(ctx, 332, 60, 14, 118, 7, '#90a4ae'); line(ctx, 280 - p * 62, 178, 280 + p * 62, 222, '#ff8f00', 13); circle(ctx, 280, 200, 11, '#6d4c41', '#fff', 3);
        for (const o of L) emoji(ctx, o.o.e, o.x, o.y, 36); const f = L.find((o) => !o.c);
        if (st === 'main') { if (f) { rr(ctx, 190, 14, 180, 32, 16, '#ffffffe8'); fit(ctx, f.o.n, 280, 30, 15, '#333', '900', 170); } for (let i = 0; i < 8; i++) circle(ctx, 24 + i * 18, 30, 7, i < bon ? '#43a047' : '#cfd8dc', '#0002', 1); coeurs(ctx, vie, 3, 490, 30); }
        else Q.forEach((q2, i) => { const c = CARD[i], on = i === choix, ht = st === 'question' && sur(hh, c); rr(ctx, c.x - c.w / 2, c.y - c.h / 2, c.w, c.h, 12, on ? '#ffca28' : '#fff8e1', ht ? '#ff6f00' : '#0003', ht ? 4 : 1); fit(ctx, q2[0], c.x, c.y, 14, '#4a3500', '900', c.w - 14); });
        if (st === 'machine') txt(ctx, `${passe} objets · ${faux} erreurs`, 280, 250, 14, faux ? '#c62828' : '#1b5e20', 'center', '900');
      } };
  });
}

// ── Le robot sur la grille : il apprend en direct (vrai Q-learning) avec les récompenses que tu poses ──
export function grille(cfg) {
  const R = cfg.grid.length, C = cfg.grid[0].length, cs = Math.min(64, Math.floor(300 / R)), ox = (560 - C * cs) / 2, oy = 8, mines = cfg.outil === 'danger';
  return jeu(cfg, { tech: 'Apprentissage par renforcement', goal: () => cfg.but, how: () => cfg.mode, start: () => cfg.debut }, (K) => {
    const D = [[0, -1], [1, 0], [0, 1], [-1, 0]], at = (x, y) => (cfg.grid[y] || '')[x] || '#', id = (x, y) => y * C + x, r = rng(cfg.seed || 7), pose = new Set((cfg.bonbons || []).map(([x, y]) => id(x, y))); let S, G; cfg.grid.forEach((l, y) => [...l].forEach((c, x) => { if (c === 'S') S = [x, y]; if (c === 'G') G = [x, y]; }));
    let Q = new Float32Array(R * C * 4), e = [...S], bot = { a: [...S], b: [...S], f: 0, n: 0, pas: [], mal: 0 }, reste = mines ? cfg.max : 0, suite = 0, u = 0, pause = 0, lecon = 0, hh = { x: 0, y: 0 };
    const pas = (x, y, a) => { const X = x + D[a][0], Y = y + D[a][1], c = at(X, Y); if (c === '#') return [x, y, cfg.rw.step - 0.3, false]; return [X, Y, (c === 'G' ? cfg.rw.goal : cfg.rw.step) + (pose.has(id(X, Y)) ? cfg.rw.pose : 0), c === 'G']; };
    const arg = (x, y) => { let b = 0; for (let a = 1; a < 4; a++) if (Q[id(x, y) * 4 + a] > Q[id(x, y) * 4 + b] + 1e-6) b = a; return b; }, X = (x) => ox + (x + 0.5) * cs, Y = (y) => oy + (y + 0.5) * cs;
    const apprend = (n) => { for (let i = 0; i < n; i++) { const a = r() < 0.35 ? Math.floor(r() * 4) : arg(e[0], e[1]), [nx, ny, w, fin] = pas(e[0], e[1], a), k = id(e[0], e[1]) * 4 + a, m = fin ? 0 : Math.max(...Q.subarray(id(nx, ny) * 4, id(nx, ny) * 4 + 4)); Q[k] += 0.5 * (w + 0.93 * m - Q[k]); if (fin || r() < 0.02) { do e = [Math.floor(r() * C), Math.floor(r() * R)]; while (at(...e) === '#' || at(...e) === 'G'); } else e = [nx, ny]; } };
    const repart = () => { bot = { a: [...S], b: [...S], f: 1, n: 0, pas: [], mal: 0 }; };
    return {
      icone: mines ? '⚡' : '🖐️',
      update(dt, h) {
        u += dt; hh = h; apprend(Math.min(260, Math.round(u * 40))); lecon = Math.max(0, lecon - dt);
        if (h.act) { const x = Math.floor((h.x - ox) / cs), y = Math.floor((h.y - oy) / cs), k = id(x, y), c = at(x, y);
          if (x >= 0 && x < C && y < R && c !== '#' && c !== 'G' && c !== 'S') { if (pose.has(k)) { pose.delete(k); reste++; } else if (reste > 0) { pose.add(k); reste--; } else { K.non(mines ? 'Plus de panneaux : reprends-en un d’abord.' : 'Ta poche est vide : prends d’abord un bonbon sur la grille.'); return; } suite = 0; K.api.sfx.move(); K.fx.eclat(X(x), Y(y), mines ? '#ffca28' : '#f48fb1', 9); lecon = 1.4; K.dit('Le robot réapprend tout de suite avec tes nouvelles règles…'); } }
        if (pause > 0) { pause -= dt; if (pause <= 0) repart(); return; } if (lecon > 0) return;
        bot.f += dt * 6.5; if (bot.f < 1) return; bot.f = 0; bot.a = bot.b; const [x, y] = bot.a;
        if (at(x, y) === 'R') { bot.mal++; K.fx.eclat(X(x), Y(y), '#e53935', 14); K.fx.mot('aïe !', X(x), Y(y) - 14, '#c62828'); K.api.sfx.bad(); }
        if (pose.has(id(x, y)) && !mines && bot.n) { K.fx.mot('+2 miam', X(x), Y(y) - 14, '#ad1457'); }
        if (at(x, y) === 'G') { if (bot.mal) { suite = 0; K.non(cfg.mal); } else { suite++; K.fx.eclat(X(x), Y(y), '#66bb6a', 16); if (suite >= cfg.fois) { K.gagne(cfg.ok); return; } K.ok(`Réussi ! ${suite} sur ${cfg.fois}.`); } pause = 0.7; return; }
        if (bot.n > 26) { suite = 0; K.non(cfg.boucle); pause = 0.6; return; } const [nx, ny] = pas(x, y, arg(x, y)); bot.b = [nx, ny]; bot.n++; bot.pas.push([x, y]);
      },
      bot() { const w = mines ? cfg.solution.find(([x, y]) => !pose.has(id(x, y))) : pose.size ? [[...pose][0] % C, Math.floor([...pose][0] / C)] : null; return w ? { x: X(w[0]), y: Y(w[1]), act: true, rep: 0 } : {}; },
      draw(ctx) {
        for (let y = 0; y < R; y++) for (let x = 0; x < C; x++) { const c = at(x, y), px = ox + x * cs, py = oy + y * cs, hv = Math.floor((hh.x - ox) / cs) === x && Math.floor((hh.y - oy) / cs) === y;
          rr(ctx, px + 2, py + 2, cs - 4, cs - 4, 9, c === '#' ? '#90a4ae' : c === 'R' ? '#d7ccc8' : '#fffdf5', hv && c !== '#' ? '#ff6f00' : '#0001', hv && c !== '#' ? 4 : 1); if (c === '#') { emoji(ctx, cfg.mur, X(x), Y(y), cs * 0.62); continue; } if (c === 'G') { emoji(ctx, cfg.cible, X(x), Y(y), cs * 0.72); continue; }
          const m = Math.max(...Q.subarray(id(x, y) * 4, id(x, y) * 4 + 4)); if (Math.abs(m) > 0.05) { const a = arg(x, y), l = cs * 0.2; line(ctx, X(x) - D[a][0] * l, Y(y) - D[a][1] * l, X(x) + D[a][0] * l, Y(y) + D[a][1] * l, '#80cbc4', 4); circle(ctx, X(x) + D[a][0] * l, Y(y) + D[a][1] * l, 5, '#00897b'); }
          if (c === 'R') { const f = (u * 1.3 + x * 0.37 + y * 0.6) % 1; emoji(ctx, '🪨', X(x), Y(y) - (1 - f) * cs * 0.35, cs * (0.34 + 0.2 * f)); } if (pose.has(id(x, y))) emoji(ctx, mines ? '⚡' : '🍬', X(x), Y(y) + Math.sin(u * 4 + x) * 2, cs * 0.5); }
        bot.pas.forEach(([x, y]) => circle(ctx, X(x), Y(y), 4, '#ffb74d')); emoji(ctx, '🤖', X(bot.a[0] + (bot.b[0] - bot.a[0]) * Math.min(1, bot.f)), Y(bot.a[1] + (bot.b[1] - bot.a[1]) * Math.min(1, bot.f)) - Math.abs(Math.sin(bot.f * 3.1)) * 5, cs * 0.66);
        rr(ctx, 8, 318, 544, 36, 12, '#ffffffe8'); txt(ctx, mines ? `⚡ panneaux : ${reste}` : `🍬 dans ta poche : ${reste}`, 24, 336, 15, '#4e342e', 'left', '900'); for (let i = 0; i < cfg.fois; i++) circle(ctx, 536 - (cfg.fois - 1 - i) * 22, 336, 8, i < suite ? '#43a047' : '#cfd8dc', '#0002', 1); txt(ctx, 'réussites', 520 - cfg.fois * 22, 336, 14, '#333', 'right', '800');
      } };
  });
}

// ── Le neurone : ouvrir ou fermer les robinets (les poids) pendant que les feuilles défilent ──
export function neurone(cfg) {
  return jeu(cfg, { tech: 'Réseau de neurones', goal: () => 'Règle les trois robinets (les poids) pour que le neurone reconnaisse les feuilles malades. Il faut 8 bonnes réponses de suite !',
    how: () => 'Chaque feuille envoie trois signaux : le jaune, les taches, la taille. Ouvre un robinet avec + si ce signal est utile, ferme-le avec − s’il trompe le neurone. Si le réservoir dépasse la ligne rouge, il dit « malade ». Regarde ses erreurs et corrige !',
    start: () => 'Regarde les erreurs du neurone, puis ouvre (+) ou ferme (−) les robinets.' }, (K) => {
    const F = [[0.9, 0.8, 0.2], [0.2, 0.1, 0.9], [0.8, 0.5, 0.5], [0.1, 0.3, 0.7], [0.6, 0.9, 0.9], [0.3, 0.2, 0.3], [0.9, 0.6, 0.1], [0.2, 0.2, 1], [0.7, 0.7, 0.3], [0.1, 0.1, 0.8]].map((f) => ({ f, mal: f[0] + f[1] > 1 })), N = ['jaune', 'taches', 'taille'], COL = ['#fbc02d', '#8d6e63', '#4fc3f7'], w = [0.5, 0, 1.5], YS = [54, 158, 262], bt = (i, s) => ({ x: 214 + s * 34, y: YS[i] + 37, w: 46, h: 34 }); let k = 0, t = 0, suite = 0, u = 0, res = null, hh = { x: 0, y: 0 }, cuve = 0;
    const r = rng(4), somme = (f) => f.reduce((s, v, i) => s + v * w[i], 0); let ordre = shuffle([...F], r), cur = ordre[0];
    return {
      icone: '👆',
      update(dt, h) {
        hh = h; u += dt; if (h.act) for (let i = 0; i < 3; i++) for (const s of [-1, 1]) if (sur(h, bt(i, s))) { const v = clamp(w[i] + s * 0.5, 0, 2); if (v !== w[i]) { w[i] = v; K.api.sfx.move(); K.dit(`${N[i]} : poids ${nb(v)}. ${v ? 'Ce signal compte' + (v > 1 ? ' beaucoup' : '') : 'Le neurone ignore ce signal'}.`); } }
        t += dt * (suite > 3 ? 1.35 : 1); if (t > 0.9 && t < 1.7) cuve += (somme(cur.f) - cuve) * Math.min(1, dt * 7); if (t > 1.7 && !res) { cuve = somme(cur.f); const dit = cuve > 1; res = { dit, ok: dit === cur.mal }; if (res.ok) { suite++; K.api.sfx.good(); K.fx.eclat(420, 164, '#ffd54f', 12); if (suite >= 8) { K.gagne(cfg.ok); return; } K.dit(`Bonne réponse ! ${suite} de suite.`); } else { suite = 0; const p = cur.f.map((v, i) => v * w[i]), g = p.indexOf(Math.max(...p)); K.non(dit ? `Erreur : cette feuille va bien ! C’est le signal « ${N[g]} » qui a trop rempli le réservoir.` : `Erreur : elle est malade (jaune et tachée) et le réservoir n’a pas débordé. Ouvre les bons robinets !`); } }
        if (t > 2.7) { t = 0; cuve = 0; res = null; k++; if (k % F.length === 0) ordre = shuffle([...F], r); cur = ordre[k % F.length]; }
      },
      bot() { const W = [1, 1, 0], i = W.findIndex((v, j) => v !== w[j]); if (i < 0) return { x: 480, y: 330 }; const b = bt(i, Math.sign(W[i] - w[i])); return { x: b.x, y: b.y, act: true }; },
      draw(ctx) {
        const [j, ta, g] = cur.f, z = 0.6 + g * 0.5, X = 76 + (t < 0.4 ? (t / 0.4 - 1) * 120 : t > 2.3 ? (t - 2.3) * 0 : 0), y = 150; ctx.save(); ctx.translate(X, y); ctx.rotate(Math.sin(u * 2) * 0.08); ctx.beginPath(); ctx.ellipse(0, 0, 40 * z, 62 * z, 0, 0, 6.3); ctx.fillStyle = `hsl(${105 - j * 55},68%,${42 + j * 12}%)`; ctx.fill(); line(ctx, 0, -54 * z, 0, 70 * z, '#33691e', 4); for (let q = 0; q < Math.round(ta * 9); q++) circle(ctx, Math.cos(q * 2.4) * 24 * z, Math.sin(q * 1.7) * 40 * z, 5, '#5d4037'); ctx.restore();
        for (let i = 0; i < 3; i++) { const v = cur.f[i]; const e = 5 + w[i] * 7, cl = w[i] ? COL[i] : '#cfd8dc'; line(ctx, 130, YS[i], 292, YS[i], cl, e); line(ctx, 292, YS[i], 368, 158, cl, e); for (let q = 0; q < Math.round(v * 5); q++) { const s = (t - 0.35 - q * 0.09) / 0.7; if (s > 0 && s < 1) { const lim = w[i] ? s : Math.min(s, 0.42); const d = Math.max(0, (lim - 0.65) / 0.35); circle(ctx, 130 + 240 * lim, YS[i] + (158 - YS[i]) * d, 8 + w[i] * 2, COL[i], '#fff', 3); } } rr(ctx, 152, YS[i] - 42, 124, 26, 12, '#ffffffe8'); txt(ctx, `${N[i]} × ${nb(w[i])}`, 214, YS[i] - 29, 15, '#333', 'center', '900'); for (const s of [-1, 1]) { const b = bt(i, s), ht = sur(hh, b); rr(ctx, b.x - 23, b.y - 17, 46, 34, 11, s > 0 ? '#66bb6a' : '#ef9a9a', ht ? '#ff6f00' : '#0002', ht ? 4 : 1); txt(ctx, s > 0 ? '+' : '−', b.x, b.y, 24, '#fff', 'center', '900'); } }
        circle(ctx, 420, 164, 58, res ? (res.dit ? '#ffab91' : '#c5e1a5') : '#ede7f6', '#7e57c2', 6); rr(ctx, 402, 122, 36, 84, 9, '#ffffff', '#0003', 1); const n = clamp(cuve / 2.4, 0, 1); rr(ctx, 402, 206 - Math.max(6, 84 * n), 36, Math.max(6, 84 * n), 9, cuve > 1 ? '#ff7043' : '#9575cd'); line(ctx, 392, 206 - 84 / 2.4, 448, 206 - 84 / 2.4, '#d50000', 5);
        if (res) { rr(ctx, 348, 30, 204, 62, 14, res.ok ? '#c8f7c5' : '#ffcdd2', '#0002', 1); txt(ctx, `Il dit : ${res.dit ? 'malade' : 'en forme'}`, 450, 49, 15, '#333', 'center', '900'); txt(ctx, `Vrai : ${cur.mal ? 'malade' : 'en forme'}`, 450, 73, 15, res.ok ? '#1b5e20' : '#b71c1c', 'center', '900'); }
        rr(ctx, 330, 316, 222, 36, 12, '#ffffffe8'); for (let i = 0; i < 8; i++) circle(ctx, 352 + i * 25, 334, 9, i < suite ? '#43a047' : '#cfd8dc', '#0002', 1);
      } };
  });
}

// ── Les couches : chaque neurone trace une coupure ; ensemble, ils entourent la zone malade ──
export function couches(cfg) {
  return jeu(cfg, { tech: 'Réseau de neurones', goal: () => 'Pose des coupures droites (une par neurone) pour entourer les points rouges, puis réussis l’examen avec de nouveaux patients.',
    how: () => 'Chaque neurone ne sait tracer qu’une ligne droite. Déplace la main autour de la zone rouge : la ligne te suit. Appuie pour la fixer. Plus tu ajoutes de neurones, mieux la frontière épouse la forme ! À 95 % de réussite, l’examen commence.',
    start: () => 'Tourne autour des points rouges, et appuie pour poser une coupure.' }, (K) => {
    const r = rng(21), MAX = 7, cx = 180, cy = 180, Z = 162, pt = () => { for (;;) { const x = r() * 2 - 1, y = r() * 2 - 1, d = Math.hypot(x * 1.1, y); if (Math.abs(d - 0.6) >= 0.08) return { x, y, m: d < 0.6, f: r() * 6 }; } }, D = Array.from({ length: 90 }, pt), B = { x: 458, y: 330, w: 176, h: 38 }; let L = [], st = 'trace', u = 0, hh = { x: 400, y: 180 }, N = [], nt = 0, bonnes = 0;
    const dedans = (p, S = L) => S.length > 0 && S.every((l) => p.x * l.nx + p.y * l.ny <= l.d), acc = (S = L) => D.filter((p) => dedans(p, S) === p.m).length / D.length, ligne = (h) => { const x = (h.x - cx) / Z, y = (h.y - cy) / Z, d = Math.hypot(x, y) || 1; return { nx: x / d, ny: y / d, d: Math.max(0.12, d) }; }, dans = (h) => h.x < 350;
    const trait = (ctx, l, c, w) => { const a = [l.nx * l.d - l.ny * 3, l.ny * l.d + l.nx * 3], b = [l.nx * l.d + l.ny * 3, l.ny * l.d - l.nx * 3]; let t0 = 0, t1 = 1; const dx = b[0] - a[0], dy = b[1] - a[1]; for (const [p, q] of [[-dx, a[0] + 1], [dx, 1 - a[0]], [-dy, a[1] + 1], [dy, 1 - a[1]]]) { if (!p) { if (q < 0) return; continue; } const v = q / p; if (p < 0) t0 = Math.max(t0, v); else t1 = Math.min(t1, v); } if (t0 < t1) line(ctx, cx + (a[0] + dx * t0) * Z, cy + (a[1] + dy * t0) * Z, cx + (a[0] + dx * t1) * Z, cy + (a[1] + dy * t1) * Z, c, w); };
    return {
      viseur: true,
      update(dt, h) {
        u += dt; hh = h;
        if (st === 'examen') { nt -= dt; if (nt <= 0) { if (N.length < 12) { const p = pt(), ok = dedans(p) === p.m; N.push({ ...p, ok }); if (ok) bonnes++; K.api.sfx[ok ? 'move' : 'bad'](); K.fx.eclat(cx + p.x * Z, cy + p.y * Z, ok ? '#66bb6a' : '#e53935', 9); nt = 0.36; } else if (bonnes >= 10) K.gagne(`${bonnes} nouveaux patients sur 12 bien lus, avec ${L.length} neurones. ${cfg.ok}`); else { K.non(`Seulement ${bonnes} sur 12 à l’examen. Resserre la frontière !`); st = 'trace'; L.pop(); N = []; } } return; }
        if (!h.act) return; if (sur(h, B)) { L = []; K.api.sfx.move(); K.dit('Tout est effacé : tourne autour de la zone rouge.'); return; } if (!dans(h)) return;
        if (L.length >= MAX) { K.non(`${MAX} neurones au maximum. Appuie sur « Effacer » et serre un peu plus.`); return; } L.push(ligne(h)); K.api.sfx.click(); K.fx.eclat(h.x, h.y, '#7e57c2', 9); const a = acc(); if (a >= 0.95) { st = 'examen'; N = []; bonnes = 0; nt = 0.9; K.ok(`${Math.round(a * 100)} % ! Place à l’examen : 12 nouveaux patients.`); } else K.dit(L.length === 1 ? `${Math.round(a * 100)} % : une seule droite ne suffit pas. Ajoute un neurone de l’autre côté !` : `${L.length} neurones : ${Math.round(a * 100)} % de bonnes réponses.`);
      },
      bot() { if (st !== 'trace') return {}; const a = L.length * 6.283 / 6 + 0.3, c = Math.cos(a), s = Math.sin(a), R = 0.585 * Math.hypot(c / 1.1, s); return { x: cx + c * R * Z, y: cy + s * R * Z, act: true }; },
      draw(ctx) {
        rr(ctx, cx - Z - 4, cy - Z - 4, Z * 2 + 8, Z * 2 + 8, 14, '#ffffff', '#0002', 1); const S = st === 'trace' && dans(hh) && L.length < MAX ? [...L, ligne(hh)] : L, n = 26, c = Z * 2 / n; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const p = { x: (i + 0.5) / n * 2 - 1, y: (j + 0.5) / n * 2 - 1 }; if (dedans(p, S)) { ctx.fillStyle = '#ffcdd2'; ctx.fillRect(cx - Z + i * c, cy - Z + j * c, c + 0.6, c + 0.6); } }
        for (const p of D) circle(ctx, cx + p.x * Z + Math.sin(u * 2 + p.f), cy + p.y * Z + Math.cos(u * 2 + p.f), 5.5, p.m ? '#e53935' : '#43a047', dedans(p, S) === p.m ? '#fff' : '#212121', dedans(p, S) === p.m ? 1 : 3); L.forEach((l) => trait(ctx, l, '#5e35b1', 5)); if (S.length > L.length) trait(ctx, S[S.length - 1], '#ff8f00', 5); for (const p of N) { circle(ctx, cx + p.x * Z, cy + p.y * Z, 11, p.m ? '#e53935' : '#43a047', p.ok ? '#ffeb3b' : '#000', 4); }
        const a = acc(S); fit(ctx, 'Ton réseau', 458, 22, 16, '#4527a0', '900', 180); for (let i = 0; i < MAX; i++) { const y = 52 + i * 25, on = i < L.length; if (on) { line(ctx, 392, 95, 458, y, '#b39ddb', 3); line(ctx, 392, 160, 458, y, '#b39ddb', 3); line(ctx, 458, y, 524, 127, '#b39ddb', 3); } circle(ctx, 458, y, 10, on ? '#7e57c2' : '#e0e0e0', '#fff', 2); } circle(ctx, 392, 95, 12, '#ffd54f'); circle(ctx, 392, 160, 12, '#ffd54f'); circle(ctx, 524, 127, 15, a >= 0.95 ? '#43a047' : '#ff8a65');
        txt(ctx, `${Math.round(a * 100)} %`, 458, 246, 26, a >= 0.95 ? '#1b5e20' : '#bf360c', 'center', '900'); rr(ctx, 372, 266, 172, 12, 6, '#cfd8dc'); rr(ctx, 372, 266, 172 * Math.max(0.07, a), 12, 6, a >= 0.95 ? '#43a047' : '#ff8a65'); rr(ctx, 372 + 172 * 0.95 - 2, 260, 4, 24, 2, '#b71c1c'); txt(ctx, st === 'examen' ? `Examen : ${bonnes} / ${N.length}` : 'rouge = pneumonie', 458, 296, 14, '#444', 'center', '800'); bouton(ctx, B, '↺ Effacer', sur(hh, B), st === 'trace' && L.length > 0);
      } };
  });
}

// ── Les dés : verser une pluie de dés et regarder les colonnes monter ──
export function des(cfg) {
  return jeu(cfg, { tech: 'Probabilités', goal: () => 'Verse beaucoup de dés des deux couleurs, regarde les colonnes monter, puis démasque le dé truqué avant la fin du spectacle !',
    how: () => 'Garde appuyé au-dessus d’un gobelet pour verser ses dés. Chaque dé tombe dans la colonne de son chiffre. Avec peu de dés, le hasard fait n’importe quoi ; avec beaucoup, la vérité apparaît. Il faut 80 dés de chaque couleur avant d’accuser.',
    start: () => 'Garde appuyé sur un gobelet pour verser les dés.' }, (K) => {
    const COL = ['#e53935', '#1e88e5'], B = [0, 1].map((d) => ({ x: 143 + d * 274, y: 335, w: 236, h: 36 })), GOB = [143, 417], MIN = 80; let r, truc, n, vol, tps, nt = 0, u = 0, hh = { x: 0, y: 0 }, graine = Math.floor(Math.random() * 1e6);
    const tot = (d) => n[d].reduce((a, b) => a + b, 0), raz = () => { r = rng(graine++); r(); truc = r() < 0.5 ? 0 : 1; n = [Array(6).fill(0), Array(6).fill(0)]; vol = []; tps = 45; }; raz(); const pret = () => tot(0) >= MIN && tot(1) >= MIN, XC = (d, f) => 40 + d * 274 + f * 41;
    return {
      icone: '🫳',
      update(dt, h) {
        u += dt; hh = h; tps -= dt; nt -= dt; const d = h.x < 280 ? 0 : 1;
        if (h.act && sur(h, B[d])) { if (!pret()) { K.non(`Pas encore de preuve : il faut ${MIN} dés de chaque couleur. Avec peu de dés, le hasard peut tromper.`); return; } const p6 = Math.round(n[truc][5] / tot(truc) * 100); if (d === truc) K.gagne(`Démasqué ! Le dé ${truc ? 'bleu' : 'rouge'} a fait 6 dans ${p6} % des lancers, au lieu d’environ 17 %.`); else { K.non('Mauvais dé ! Le magicien en prépare deux nouveaux. Regarde bien quelle colonne du 6 dépasse la ligne.'); raz(); } return; }
        if (h.hold && h.y < 300 && nt <= 0) { nt = 0.07; for (let k = 0; k < (tot(d) > 40 ? 2 : 1); k++) { const f = d === truc && r() < 0.4 ? 5 : Math.floor(r() * 6); vol.push({ d, f, t: 0, x: GOB[d] + (r() - 0.5) * 30, a: r() * 6 }); } K.api.sfx.move(); }
        for (const v of vol) { v.t += dt * 1.7; if (v.t >= 1) { n[v.d][v.f]++; const T = tot(v.d); if (T === 12) K.dit('12 dés seulement : les colonnes font n’importe quoi, c’est le hasard. Verse encore !'); if (T === MIN && pret()) K.ok('Assez de dés ! Quelle colonne du 6 dépasse beaucoup la ligne ? Accuse ce dé.'); } } vol = vol.filter((v) => v.t < 1);
        if (tps <= 0) { K.non('Le spectacle est fini et le tricheur s’est enfui ! Nouveau spectacle : verse plus vite.'); raz(); }
      },
      bot() { const d = tot(0) < MIN + 20 ? 0 : 1; if (tot(1) > MIN + 20) return { x: B[truc].x, y: B[truc].y, act: true }; return { x: GOB[d], y: 60, hold: true }; },
      draw(ctx) {
        for (let d = 0; d < 2; d++) { const T = Math.max(1, tot(d)); rr(ctx, 12 + d * 274, 8, 262, 304, 16, '#ffffffc8', '#0002', 1); for (let f = 0; f < 6; f++) { const p = n[d][f] / T, h = clamp(p / 0.5, 0, 1) * 170; rr(ctx, XC(d, f) - 15, 286 - Math.max(5, h), 30, Math.max(5, h), 7, f === 5 ? COL[d] : d ? '#90caf9' : '#ef9a9a'); txt(ctx, String(f + 1), XC(d, f), 300, 16, '#333', 'center', '900'); } const y = 286 - 170 / 3; line(ctx, 22 + d * 274, y, 264 + d * 274, y, '#212121', 2, [6, 5]); const hot = hh.hold && (hh.x < 280 ? 0 : 1) === d && hh.y < 300; ctx.save(); ctx.translate(GOB[d], 44); ctx.rotate(hot ? Math.sin(u * 40) * 0.16 : 0); rr(ctx, -40, -28, 80, 44, 14, COL[d], '#fff', 3); txt(ctx, `${tot(d)}`, 0, -5, 20, '#fff', 'center', '900'); ctx.restore(); bouton(ctx, B[d], `C’est le ${d ? 'bleu' : 'rouge'} !`, sur(hh, B[d]), pret()); }
        for (const v of vol) { const X = v.x + (XC(v.d, v.f) - v.x) * v.t, Y = 66 + (v.t * v.t) * 214 - Math.abs(Math.sin(v.t * 9)) * 16 * (1 - v.t); rr(ctx, X - 9, Y - 9, 18, 18, 5, '#fff', COL[v.d], 3); txt(ctx, String(v.f + 1), X, Y + 1, 12, COL[v.d], 'center', '900'); }
        rr(ctx, 254, 14, 52, 28, 12, tps < 10 ? '#e53935' : '#37474f'); txt(ctx, `${Math.ceil(tps)} s`, 280, 28, 14, '#fff', 'center', '900');
      } };
  });
}

// ── La météo : huit semaines de pique-niques, avec deux grandes tentes en réserve ──
export function meteo(cfg) {
  return jeu(cfg, { tech: 'Probabilités', goal: () => 'Pose le panier sur le jour le moins risqué, chaque semaine. Réussis 6 pique-niques sur 8, et garde tes 2 tentes pour les semaines dangereuses !',
    how: () => 'Va sur un jour et appuie pour y poser le pique-nique : la pluie se décide pour de vrai. « 20 % » veut dire : sur 100 jours pareils, il pleut environ 20 fois. Donc même un bon choix peut rater ! Appuie sur la tente avant une semaine très risquée.',
    start: () => 'Lis les pourcentages et pose le panier sur le jour le moins risqué.' }, (K) => {
    const J = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven'], SEM = [[60, 80, 20, 40, 70], [30, 50, 10, 60, 90], [70, 60, 80, 90, 50], [20, 40, 70, 30, 60], [90, 60, 30, 10, 50], [80, 70, 90, 60, 70], [40, 10, 50, 80, 20], [50, 70, 40, 20, 30]], B = { x: 440, y: 334, w: 216, h: 38 }; let essai = 0, r, s, bon, tentes, tente, st, t, j, pleut, u = 0, hh = { x: 0, y: 0 }, fait, gouttes = [];
    // une météo tirée au hasard, mais où le bon raisonnement suffit
    const graine = (() => { let g = 11; return () => { for (;; g++) { const q = rng(g * 53); q(); let b = 0; SEM.forEach((w) => { const m = Math.min(...w), p = q() * 100 < m; if (!p || m >= 50) b++; }); if (b >= 6 && b <= 7) return g++; } }; })();
    const raz = () => { r = rng(graine() * 53); r(); s = 0; bon = 0; tentes = 2; tente = false; st = 'choix'; t = 0; fait = []; essai++; }; raz(); const cw = 108, X = (i) => 64 + i * cw;
    return {
      icone: '🧺',
      update(dt, h) {
        u += dt; hh = h; for (const g of gouttes) { g.y += 340 * dt; } gouttes = gouttes.filter((g) => g.y < 276);
        if (st === 'choix') { if (!h.act) return; if (sur(h, B)) { if (tente) { tente = false; tentes++; } else if (tentes > 0) { tente = true; tentes--; } K.api.sfx.move(); K.dit(tente ? 'La tente est prête pour cette semaine : même s’il pleut, on est à l’abri.' : 'Tente rangée.'); return; } if (h.y > 300) return; j = clamp(Math.floor((h.x - 10) / cw), 0, 4); st = 'jour'; t = 0; pleut = r() * 100 < SEM[s][j]; K.api.sfx.click(); return; }
        t += dt; if (pleut && t > 0.5 && t < 1.9) for (let k = 0; k < 2; k++) gouttes.push({ x: X(j) - 40 + Math.random() * 80, y: 96 });
        if (t < 2.1) return; const p = SEM[s][j], ok = !pleut || tente; fait.push(ok); if (ok) { bon++; K.fx.eclat(X(j), 210, '#ffd54f', 14); K.ok(pleut ? 'Il pleut… mais la tente nous protège !' : `Beau temps ! ${p} % de pluie, ça veut dire ${100 - p} chances sur 100 de rester au sec.`); } else { const m = Math.min(...SEM[s]); K.non(p > m ? `Plouf ! ${p} % c’était risqué : il y avait un jour à ${m} %.` : `Plouf ! Pas de chance : ${p} %, ce n’est pas zéro. Ça arrive ${p} fois sur 100.`); }
        tente = false; s++; st = 'choix'; if (bon >= 6) { K.gagne(cfg.ok); s = Math.min(7, s); } else if (s >= 8 || s - bon > 2) { K.non(`${bon} pique-niques réussis : il en fallait 6. On recommence avec une nouvelle météo !`); raz(); }
      },
      bot() { const m = Math.min(...SEM[s]); if (st !== 'choix') return {}; if (m >= 50 && !tente && tentes) return { x: B.x, y: B.y, act: true }; const i = SEM[s].indexOf(m); return { x: X(i), y: 170, act: true }; },
      draw(ctx) {
        const w = SEM[Math.min(7, s)]; w.forEach((p, i) => { const x = X(i), on = st === 'jour' && i === j, ht = st === 'choix' && hh.y < 300 && Math.floor((hh.x - 10) / cw) === i; rr(ctx, x - 50, 8, 100, 280, 16, on ? (pleut && t > 0.5 ? '#b0bec5' : '#fff8d6') : '#ffffffd8', on || ht ? '#ff9f1a' : '#0002', on || ht ? 4 : 1); txt(ctx, J[i], x, 28, 17, '#234', 'center', '900'); const secs = on && t > 0.5; emoji(ctx, secs ? (pleut ? '🌧️' : '☀️') : p >= 60 ? '🌧️' : p >= 35 ? '🌦️' : '⛅', x + (secs ? 0 : Math.sin(u + i) * 4), 74, 46); if (!on) { rr(ctx, x - 16, 118, 32, 118, 10, '#e3f2fd'); rr(ctx, x - 16, 236 - Math.max(10, 118 * p / 100), 32, Math.max(10, 118 * p / 100), 10, '#42a5f5'); } else { emoji(ctx, tente ? '⛺' : '🧺', x, 200 - Math.max(0, 0.4 - t) * 120, 54); emoji(ctx, '🐥', x - 26, 244, 26); emoji(ctx, '🐥', x + 26, 244, 26); } txt(ctx, `${p} %`, x, 266, 19, '#0d47a1', 'center', '900'); });
        for (const g of gouttes) line(ctx, g.x, g.y, g.x - 2, g.y + 12, '#1e88e5', 3); rr(ctx, 8, 314, 312, 40, 12, '#ffffffe8'); txt(ctx, `Semaine ${Math.min(8, s + 1)}`, 20, 334, 15, '#333', 'left', '900'); for (let i = 0; i < 8; i++) circle(ctx, 134 + i * 23, 334, 9, i < fait.length ? (fait[i] ? '#43a047' : '#e53935') : '#cfd8dc', '#0002', 1); bouton(ctx, B, tente ? '⛺ Tente prête !' : `⛺ Prendre une tente (${tentes})`, sur(hh, B), st === 'choix' && (tentes > 0 || tente));
      } };
  });
}
