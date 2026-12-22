// Défis d’action : au lieu de répondre à une question, on fait. On vise, on attrape, on pilote, on protège, en temps réel.
// Chaque jeu se joue avec UNE main : souris, doigt, flèches ou manette la déplacent ; clic, toucher, Espace ou A agit.
// Les données et l’histoire de chaque défi viennent de encounters*.js. `_auto()` fait jouer un robot pour vérifier
// que le défi se gagne vraiment avec les règles du jeu.
import { H, TXT_MIN } from './dessin.js';
const { bg, txt, rr, circle, line, emoji, rng, gauss, plotter } = H;

export const W = 560, HT = 360;
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), near = (a, x, y, r) => Math.hypot(a.x - x, a.y - y) < r;
export const nb = (v) => (Math.round(v * 10) / 10).toString().replace('.', ',');
export function shuffle(a, r) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

// texte qui tient dans une largeur (réduit un peu, puis deux lignes)
export function fit(ctx, s, x, y, size, color, weight, maxW, align = 'center') {
  const f = (z) => `${weight} ${z}px Inter, system-ui, sans-serif`; let z = size; ctx.font = f(z);
  while (ctx.measureText(s).width > maxW && z > Math.max(TXT_MIN.v, size - 3)) { z--; ctx.font = f(z); }
  if (ctx.measureText(s).width <= maxW || !s.includes(' ')) { txt(ctx, s, x, y, z, color, align, weight); return; }
  const w = s.split(' '); let k = 1, bd = 1e9; for (let i = 1; i < w.length; i++) { const d = Math.max(ctx.measureText(w.slice(0, i).join(' ')).width, ctx.measureText(w.slice(i).join(' ')).width); if (d < bd) { bd = d; k = i; } }
  txt(ctx, w.slice(0, k).join(' '), x, y - z * 0.56, z, color, align, weight); txt(ctx, w.slice(k).join(' '), x, y + z * 0.6, z, color, align, weight);
}
export function bouton(ctx, b, label, hot, on = true) { rr(ctx, b.x - b.w / 2, b.y - b.h / 2, b.w, b.h, 12, on ? (hot ? '#ff8f00' : '#ffb300') : '#b0bec5', hot && on ? '#fff' : '#0003', hot && on ? 3 : 1); fit(ctx, label, b.x, b.y, 15, on ? '#3e2700' : '#fff', '900', b.w - 12); }
export const sur = (h, b) => Math.abs(h.x - b.x) <= b.w / 2 + 4 && Math.abs(h.y - b.y) <= b.h / 2 + 4;
export function coeurs(ctx, n, max, x, y) { for (let i = 0; i < max; i++) circle(ctx, x + i * 17, y, 6.5, i < n ? '#e53935' : '#cfd8dc', '#0002', 1); }

// petits effets : éclats et mots qui s’envolent
export function effets() {
  const L = [], T = [];
  return {
    eclat(x, y, c = '#ffca28', n = 9) { for (let i = 0; i < n; i++) { const a = i / n * 6.283 + Math.random(), v = 60 + Math.random() * 90; L.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 40, t: 0.55, c, r: 2.5 + Math.random() * 2.5 }); } },
    mot(s, x, y, c = '#2e7d32') { T.push({ s, x, y, c, t: 1 }); if (T.length > 6) T.shift(); },
    update(dt) { for (const p of L) { p.t -= dt; p.vy += 260 * dt; p.x += p.vx * dt; p.y += p.vy * dt; } for (const p of T) { p.t -= dt; p.y -= 26 * dt; } for (const A of [L, T]) for (let i = A.length - 1; i >= 0; i--) if (A[i].t <= 0) A.splice(i, 1); },
    draw(ctx) { for (const p of L) circle(ctx, p.x, p.y, p.r * Math.min(1, p.t * 3), p.c); for (const p of T) txt(ctx, p.s, clamp(p.x, 50, W - 50), Math.max(12, p.y), 15, p.c, 'center', '900'); },
  };
}

// enveloppe commune : but, mode d’emploi, robot testeur, fin de partie
export function jeu(cfg, o, make) {
  const m = cfg.meta, ex = m.explain || [];
  return { tech: o.tech, ...m, goal: o.goal(cfg), explain: [...ex.slice(0, -1), ['🎮', o.how(cfg)]], action: true, create(api) {
    const fx = effets(); let end = 0, over = false;
    const K = { api, fx, get over() { return over; },
      ok: (s) => { api.sfx.good(); api.status(s, 'ok'); }, non: (s) => { api.sfx.bad(); api.status(s, 'warn'); }, dit: (s) => api.status(s, ''),
      gagne: (s) => { if (over) return; over = true; end = 1.5; api.sfx.good(); api.status(s || cfg.ok, 'ok'); } };
    const g = make(K);
    const inst = { action: true, controls: [], startStatus: o.start(cfg), icone: g.icone, viseur: g.viseur, relatif: g.relatif,
      update(dt, h) { fx.update(dt); if (over) { if (end > 0 && (end -= dt) <= 0) api.win(cfg.win); return; } g.update(dt, h); },
      draw(ctx, w, hh, t) { bg(ctx, w, hh, (cfg.bg || ['#e8f5e9', '#c8e6c9'])[0], (cfg.bg || ['#e8f5e9', '#c8e6c9'])[1]); g.draw(ctx, t); fx.draw(ctx); },
      get over() { return over; },
      _joue(max) { // un robot joue avec les mêmes règles que le joueur, pendant `max` secondes
        const h = inst.robot ||= { x: 280, y: 180, act: false, hold: false }; let T = 0;
        for (; T < max && !over; T += 1 / 30) { const b = g.bot(h) || {}; const dx = (b.x ?? h.x) - h.x, dy = (b.y ?? h.y) - h.y, d = Math.hypot(dx, dy), s = Math.min(1, 520 / 30 / (d || 1)); h.x += dx * s; h.y += dy * s; const go = !!b.act && d * (1 - s) < 6; h.act = go && !h.was; h.was = go && !b.rep; h.hold = !!b.hold; for (const k of ['left', 'right', 'up', 'down']) h[k] = b.key === k; g.update(1 / 30, h); fx.update(1 / 30); }
        inst.duree = (inst.duree || 0) + T; return over;
      },
      _auto() { inst._joue(300); if (over) { end = 0; api.win(cfg.win); } return over; } };
    return inst;
  } };
}

// ── 1 · La glissade : la droite de prévision devient un toboggan ──
export function regression(cfg) {
  return jeu(cfg, { tech: 'Régression linéaire',
    goal: (c) => `Penche le toboggan pour frôler tous les points, lance le caneton, puis attrape-le avec le filet à ${c.pxlab}.`,
    how: (c) => `Monte ou descends la main pour pencher le toboggan : il doit passer tout près des points. Appuie pour lancer le caneton. Ensuite le toboggan devient invisible : devine où il continue et place le filet à la bonne hauteur, à ${c.pxlab} !`,
    start: () => 'Monte ou descends pour pencher le toboggan, puis appuie pour lancer le caneton.' }, (K) => {
    const D = cfg.data, n = D.length, mx = D.reduce((s, d) => s + d[0], 0) / n, my = D.reduce((s, d) => s + d[1], 0) / n;
    const best = D.reduce((s, [x, v]) => s + (x - mx) * (v - my), 0) / D.reduce((s, [x]) => s + (x - mx) ** 2, 0), y0 = (k, x) => my + k * (x - mx), errOf = (k) => D.reduce((s, [x, v]) => s + Math.abs(y0(k, x) - v), 0) / n;
    const eb = errOf(best), tol = Math.max(cfg.tol ?? 0, eb * 1.6, eb + (cfg.ymax - cfg.ymin) * 0.016), P = plotter({ x: 60, y: 24, w: 470, h: 278 }, cfg.xmin, cfg.xmax, cfg.ymin, cfg.ymax);
    const xs = D.map((d) => d[0]), xa = Math.min(...xs), xb = Math.max(...xs), pas = (xb - xa) * 0.12, fin = cfg.px > mx ? 1 : -1, x0 = fin > 0 ? Math.max(cfg.xmin, xa - pas) : Math.min(cfg.xmax, xb + pas), vis = fin > 0 ? xb + pas * 0.6 : xa - pas * 0.6;
    let k = cfg.k0, st = 'pente', t = 0, net = my, pris = [], u = 0;
    const T1 = 4.2, xr = () => x0 + (cfg.px - x0) * Math.min(1, t / T1), yc = (v) => clamp(v, cfg.ymin, cfg.ymax);
    return {
      icone: '✋', relatif: () => true,
      update(dt, h) {
        u += dt;
        if (st === 'pente') {
          const dx = h.x - P.X(mx), s = Math.abs(dx) < 70 ? 70 * (dx < 0 ? -1 : 1) : dx, want = -((h.y - P.Y(my)) / 278 * (cfg.ymax - cfg.ymin)) / (s / 470 * (cfg.xmax - cfg.xmin));
          k += (clamp(want, cfg.kmin, cfg.kmax) - k) * Math.min(1, dt * 7);
          if (h.act) { st = 'glisse'; t = 0; pris = []; K.api.sfx.click(); K.dit('Et c’est parti ! Prépare le filet : jusqu’où ira le caneton ?'); }
        } else {
          const a = xr(); t += dt; const b = xr();
          D.forEach(([x, v], i) => { if (pris[i] === undefined && (x - a) * (x - b) <= 0) { const good = Math.abs(v - y0(k, x)) <= Math.max(tol * 2.1, (cfg.ymax - cfg.ymin) * 0.035); pris[i] = good; K.api.sfx.move(); K.fx.eclat(P.X(x), P.Y(v), good ? '#ffca28' : '#90a4ae', good ? 10 : 4); } });
          net += ((cfg.ymin + (302 - h.y) / 278 * (cfg.ymax - cfg.ymin)) - net) * Math.min(1, dt * 9); net = yc(net);
          if ((b - vis) * fin > 0 && errOf(k) > tol) { K.non(`Raté : le toboggan passe trop loin des points (écart moyen ${nb(errOf(k))} ${cfg.unit}). Penche-le mieux !`); st = 'pente'; return; }
          if (t >= T1) {
            const Y = P.Y(yc(y0(k, cfg.px)));
            if (Math.abs(P.Y(net) - Y) < 27) { K.fx.eclat(P.X(cfg.px), Y, '#66bb6a', 16); K.gagne(cfg.ok); }
            else { K.non(`Plouf ! Il est arrivé vers ${Math.round(y0(k, cfg.px))} ${cfg.unit}. Prolonge la droite dans ta tête et recommence.`); K.fx.eclat(P.X(cfg.px), Y, '#4fc3f7', 14); st = 'pente'; }
          }
        }
      },
      bot() { if (st === 'pente') { const X = 500, dx = X - P.X(mx), Y = P.Y(my) - best * (dx / 470 * (cfg.xmax - cfg.xmin)) / (cfg.ymax - cfg.ymin) * 278; return { x: X, y: Y, act: Math.abs(k - best) < (cfg.kmax - cfg.kmin) * 0.015 && u > 1 }; } return { x: 500, y: P.Y(yc(y0(k, cfg.px))) }; },
      draw(ctx) {
        const ys = (cfg.ymax - cfg.ymin) / 5; for (let v = cfg.ymin; v <= cfg.ymax + 1e-6; v += ys) { line(ctx, 60, P.Y(v), 530, P.Y(v), '#0001', 1); txt(ctx, String(Math.round(v)), 38, P.Y(v), 12, '#456'); }
        for (let x = cfg.xmin; x <= cfg.xmax + 1e-6; x += cfg.xstep || 1) txt(ctx, String(x), P.X(x), 316, 12, '#456');
        txt(ctx, cfg.xlab, 300, 342, 13, '#345', 'center', '700'); txt(ctx, cfg.ylab, 60, 11, 12, '#345', 'left', '800');
        line(ctx, P.X(x0), P.Y(y0(k, x0)), P.X(vis), P.Y(y0(k, vis)), '#0288d1', 8); circle(ctx, P.X(mx), P.Y(my), 6, '#01579b');
        D.forEach(([x, v], i) => { const Y = P.Y(y0(k, x)), d = Math.abs(v - y0(k, x)); if (d > tol * 0.5) line(ctx, P.X(x), P.Y(v), P.X(x), Y, '#e53935', 2, [4, 3]); circle(ctx, P.X(x), P.Y(v), 8, pris[i] ? '#66bb6a' : pris[i] === false ? '#b0bec5' : '#ffb300', '#fff', 3); });
        const e = errOf(k); if (st === 'pente') { rr(ctx, 74, 30, 150, 26, 12, e <= tol ? '#c8e6c9' : '#ffe0b2'); txt(ctx, e <= tol ? 'Bien réglé !' : `écart ${nb(e)} ${cfg.unit}`, 149, 43, 14, e <= tol ? '#1b5e20' : '#bf360c', 'center', '900'); }
        rr(ctx, P.X(cfg.px) - 3, 24, 6, 278, 3, '#ffab91'); txt(ctx, cfg.pxlab, P.X(cfg.px), 14, 12, '#bf360c', 'center', '900');
        if (st === 'glisse') { const Y = P.Y(net); rr(ctx, P.X(cfg.px) - 24, Y + 8, 48, 9, 4, '#8d6e63'); line(ctx, P.X(cfg.px) - 24, Y - 14, P.X(cfg.px) - 24, Y + 12, '#8d6e63', 4); line(ctx, P.X(cfg.px) + 24, Y - 14, P.X(cfg.px) + 24, Y + 12, '#8d6e63', 4); txt(ctx, `${Math.round(net)} ${cfg.unit}`, P.X(cfg.px), Y + 30, 14, '#5d4037', 'center', '900'); }
        const r = st === 'pente' ? x0 : xr(), Y = P.Y(yc(y0(k, r))) - 14 - (st === 'pente' ? Math.abs(Math.sin(u * 4)) * 3 : 0); emoji(ctx, '🐥', P.X(r), Y, 26);
      } };
  });
}

// ── 2 · Le drone photographe : estimer avec un échantillon pris un peu partout ──
export function sample(cfg) {
  return jeu(cfg, { tech: 'Probabilités', goal: (c) => `Photographie des ${c.items} un peu partout avec le drone (au moins ${c.min}), puis règle le compteur : combien sont ${c.yesName} en tout ?`,
    how: (c) => `Déplace le drone et appuie pour photographier. Ta batterie est limitée ! Vole dans des coins différents : les ${c.yesName} se regroupent, un seul coin te tromperait. Ensuite, règle le compteur et valide.`,
    start: (c) => `Survole les ${c.items} et appuie pour photographier.` }, (K) => {
    const r = rng(cfg.seed), N = cfg.N, col = Math.round(Math.sqrt(N * 1.9)), rows = Math.ceil(N / col), I = [], R = 46;
    for (let i = 0; i < N; i++) I.push({ x: 24 + (i % col + 0.2 + r() * 0.6) * (512 / col), y: 26 + (Math.floor(i / col) + 0.2 + r() * 0.6) * (262 / rows), yes: false, seen: false, f: r() * 6 });
    const c0 = { x: r() < 0.5 ? 130 : 430, y: r() < 0.5 ? 90 : 220 }; [...I].sort((a, b) => Math.hypot(a.x - c0.x, a.y - c0.y) + a.f * 62 - Math.hypot(b.x - c0.x, b.y - c0.y) - b.f * 62).slice(0, cfg.K).forEach((q) => { q.yes = true; });
    const BAT = Math.ceil(cfg.min / 7) + 3, B = { x: 470, y: 335, w: 150, h: 36 }; let bat = BAT, st = 'vol', flash = 0, val = 0, hx = 280, hy = 150, u = 0; const zones = new Set(), pas = [];
    const seen = () => I.filter((q) => q.seen), part = () => { const s = seen(); return s.length ? s.filter((q) => q.yes).length / s.length : 0; }, pret = () => seen().length >= cfg.min && zones.size >= 3;
    return {
      icone: '📷', viseur: true, relatif: () => st === 'compte',
      update(dt, h) {
        u += dt; flash = Math.max(0, flash - dt * 3); hx = h.x; hy = h.y;
        if (st === 'vol') {
          if (pret() && h.act && sur(h, B)) { st = 'compte'; K.dit(`${Math.round(part() * 100)} % de tes photos montrent des ${cfg.yesName}. Et sur ${N} ?`); return; }
          if (h.act && h.y < 306) {
            const L = I.filter((q) => !q.seen && near(q, h.x, h.y, R)); if (!L.length) { K.dit('Ici, tout est déjà photographié. Va voir ailleurs !'); return; }
            bat--; flash = 1; L.forEach((q) => { q.seen = true; }); zones.add((h.x > 280 ? 1 : 0) + (h.y > 157 ? 2 : 0)); K.api.sfx.click(); const y = L.filter((q) => q.yes).length; K.fx.mot(`${y} sur ${L.length}`, h.x, h.y - 40, '#bf360c');
            if (pret()) K.ok('Assez de photos ! Tu peux continuer, ou appuyer sur « J’estime ».');
            else if (bat <= 0) { bat = 3; K.non(zones.size < 3 ? 'Tu n’as visité qu’un côté ! Change de coin : voici une batterie de secours.' : 'Batterie vide ! En voici une de secours : encore quelques photos.'); }
            else K.dit(zones.size < 3 && seen().length > cfg.min * 0.6 ? 'Va aussi dans les autres coins : ici, ce n’est peut-être pas pareil qu’ailleurs.' : `${seen().length} photographiés sur ${cfg.min} au moins.`);
          }
        } else {
          val = Math.round(clamp((h.x - 40) / 480, 0, 1) * N / 5) * 5;
          if (h.act) { const est = part() * N, d = Math.min(Math.abs(val - cfg.K), Math.abs(val - est)); if (d <= N * 0.07) K.gagne(`${cfg.ok} Tes photos disaient environ ${Math.round(est)}.`); else K.non(`Hmm… tes photos montrent ${Math.round(part() * 100)} % de ${cfg.yesName}. Combien font ${Math.round(part() * 100)} % de ${N} ?`); }
        }
      },
      bot() { if (st === 'compte') return { x: 40 + part() * 480, y: 335, act: true }; if (pret()) return { x: B.x, y: B.y, act: true }; const z = [[120, 90], [440, 220], [440, 90], [120, 220], [280, 150], [220, 70], [340, 240], [60, 160], [500, 150], [280, 60], [180, 160], [380, 150]][pas.length % 12]; const L = I.filter((q) => !q.seen && near(q, z[0], z[1], R)); if (L.length < 3) { pas.push(1); return {}; } return { x: z[0], y: z[1], act: true }; },
      draw(ctx) {
        const sz = clamp(270 / Math.sqrt(N), 13, 22);
        for (const q of I) { const x = q.x + Math.sin(u * 1.3 + q.f) * 2.5, y = q.y + Math.cos(u * 1.1 + q.f * 2) * 2.5; if (q.seen) { if (q.yes) circle(ctx, x, y, sz * 0.62, '#ff8a65'); emoji(ctx, q.yes ? cfg.yes : cfg.no, x, y, sz); } else { ctx.globalAlpha = 0.45; emoji(ctx, cfg.item, x, y, sz * 0.9); ctx.globalAlpha = 1; } }
        rr(ctx, 6, 312, 548, 44, 12, '#ffffffe6');
        if (st === 'vol') {
          ctx.strokeStyle = flash > 0 ? '#ffffff' : '#ff6f00'; ctx.lineWidth = 4 + flash * 8; if (hy < 306) { ctx.beginPath(); ctx.arc(hx, hy, R, 0, 7); ctx.stroke(); }
          for (let i = 0; i < BAT; i++) rr(ctx, 16 + i * 15, 324, 11, 20, 3, i < bat ? '#43a047' : '#cfd8dc'); const s = seen(); txt(ctx, `${s.length} photos · ${s.filter((q) => q.yes).length} ${cfg.yesName}`, 24 + BAT * 15, 334, 14, '#333', 'left', '800'); if (pret()) bouton(ctx, B, '🧮 J’estime', sur({ x: hx, y: hy }, B));
        } else { rr(ctx, 40, 330, 480, 8, 4, '#cfd8dc'); rr(ctx, 40, 330, Math.max(8, 480 * val / N), 8, 4, '#ff8a65'); circle(ctx, 40 + 480 * val / N, 334, 11, '#e64a19', '#fff', 3); rr(ctx, 190, 128, 180, 62, 16, '#fffffff0', '#0002', 1); txt(ctx, `${val} sur ${N}`, 280, 149, 24, '#bf360c', 'center', '900'); txt(ctx, `${cfg.yesName} · tes photos : ${Math.round(part() * 100)} %`, 280, 175, 13, '#444', 'center', '700'); }
      } };
  });
}

// ── 3 · Alerte ! : placer ses protections là où probabilité × gravité est la plus forte ──
export function risk(cfg) {
  return jeu(cfg, { tech: 'Risque et sécurité', goal: (c) => `Place tes ${c.pick} ${c.tool.name}, lance la journée, et cours aider là où ce n’est pas protégé. Garde des cœurs jusqu’au bout !`,
    how: (c) => `Appuie sur un endroit pour y mettre ${c.tool.e}. Puis lance la journée : les accidents arrivent pour de vrai. Un endroit protégé se défend tout seul ; ailleurs, cours et appuie vite ! Regarde combien de fois ça arrive ET combien de cœurs ça coûte : risque = probabilité × gravité.`,
    start: (c) => `Place tes ${c.pick} ${c.tool.name} : appuie sur un endroit.` }, (K) => {
    const Z = cfg.zones, n = Z.length, cols = n > 6 ? 4 : 3, cw = 548 / cols, ch = 146, C = Z.map((z, i) => ({ x: 6 + (i % cols + 0.5) * cw, y: 8 + (Math.floor(i / cols) + 0.5) * (ch + 5) })), FOIS = [0, 1, 3, 5], cout = (z) => FOIS[z.p] * z.g, Rk = (z) => z.p * z.g;
    const ord = Z.map((_, i) => i).sort((a, b) => Rk(Z[b]) - Rk(Z[a])), thr = Rk(Z[ord[cfg.pick - 1]]), tot = Z.reduce((s, z) => s + cout(z), 0);
    // cœurs : assez pour gagner avec tout bon placement, même sans courir
    const bons = ord.filter((i) => Rk(Z[i]) >= thr).map((i) => cout(Z[i])).sort((a, b) => a - b).slice(0, cfg.pick).reduce((a, b) => a + b, 0), MAX = tot - bons + 1, B = { x: 280, y: 334, w: 220, h: 38 };
    const pose = new Set(); let st = 'place', t = 0, ev = [], vie = MAX, hero = { x: 280, y: 160 }, bilan = null, u = 0, hh = { x: 0, y: 0 }; const DUR = 15;
    return {
      icone: '🦆',
      update(dt, h) {
        u += dt; hh = h;
        if (st === 'place') {
          hero.x = h.x; hero.y = h.y; if (!h.act) return;
          if (pose.size === cfg.pick && sur(h, B)) { st = 'jour'; t = 0; vie = MAX; bilan = Z.map(() => 0); ev = []; const r = rng(77 + pose.size); Z.forEach((z, i) => { const m = FOIS[z.p]; for (let k = 0; k < m; k++) ev.push({ i, t: 0.8 + (k + 0.15 + r() * 0.7) * (DUR - 3) / m, s: 0 }); }); K.api.sfx.click(); K.dit('La journée commence ! Cours là où ce n’est pas protégé.'); return; }
          const i = C.findIndex((c) => Math.abs(h.x - c.x) < cw / 2 && Math.abs(h.y - c.y) < ch / 2); if (i < 0) return;
          if (pose.has(i)) pose.delete(i); else if (pose.size >= cfg.pick) { K.non(`Tu n’as que ${cfg.pick} ${cfg.tool.name} : enlèves-en un d’abord.`); return; } else { pose.add(i); K.fx.eclat(C[i].x, C[i].y, '#ffca28', 8); }
          K.api.sfx.click(); K.dit(pose.size === cfg.pick ? 'Prêt ? Lance la journée !' : `Encore ${cfg.pick - pose.size} à placer.`); return;
        }
        const d = Math.hypot(h.x - hero.x, h.y - hero.y), s = Math.min(1, 330 * dt / (d || 1)); hero.x += (h.x - hero.x) * s; hero.y += (h.y - hero.y) * s; t += dt;
        for (const e of ev) {
          if (e.s === 0 && t >= e.t) { e.s = 1; if (pose.has(e.i)) { e.s = 2; bilan[e.i]++; K.fx.eclat(C[e.i].x, C[e.i].y, '#66bb6a', 7); K.fx.mot('protégé !', C[e.i].x, C[e.i].y, '#2e7d32'); } else K.api.sfx.move(); }
          if (e.s !== 1) continue; const c = C[e.i];
          if (h.act && near(hero, c.x, c.y, 74)) { e.s = 2; bilan[e.i]++; K.api.sfx.good(); K.fx.eclat(c.x, c.y, '#ffd54f'); K.fx.mot('sauvé !', c.x, c.y - 10, '#2e7d32'); }
          else if (t > e.t + 1.7) { e.s = 3; bilan[e.i]++; vie -= Z[e.i].g; K.api.sfx.bad(); K.fx.eclat(c.x, c.y, '#e53935', 12); K.fx.mot(`− ${Z[e.i].g} ❤`, c.x, c.y, '#c62828'); }
        }
        if (vie <= 0) { st = 'place'; const w = ord.find((i) => !pose.has(i)); K.non(`Plus de cœurs ! ${Z[w].n} : ${FOIS[Z[w].p]} fois × ${Z[w].g} cœur(s). Change tes protections.`); } else if (t > DUR) K.gagne(cfg.ok);
      },
      bot() { if (st === 'place') { const want = ord.slice(0, cfg.pick), i = want.find((k) => !pose.has(k)); return i === undefined ? { x: B.x, y: B.y, act: true } : { x: C[i].x, y: C[i].y, act: true }; } return {}; },
      draw(ctx) {
        Z.forEach((z, i) => {
          const c = C[i], x = c.x - cw / 2 + 4, y = c.y - ch / 2, e = st === 'jour' && ev.find((q) => q.i === i && q.s === 1), a = e ? 1 - (t - e.t) / 1.7 : 0;
          rr(ctx, x, y, cw - 8, ch, 14, e ? '#ffcdd2' : pose.has(i) ? '#fff3c4' : '#ffffffe0', e ? '#e53935' : pose.has(i) ? '#ffa000' : '#0002', e || pose.has(i) ? 3 : 1);
          emoji(ctx, z.e, c.x - 40, y + 30, 32 + (e ? Math.sin(u * 30) * 4 : 0)); if (pose.has(i)) emoji(ctx, cfg.tool.e, c.x + 42, y + 30, 30); if (e) { emoji(ctx, '🚨', c.x + 42, y + 30, 26); rr(ctx, x + 10, y + ch - 12, Math.max(6, (cw - 28) * a), 7, 3, '#e53935'); }
          const gros = TXT_MIN.v > 15.5; fit(ctx, z.n, c.x, y + (gros ? 72 : 62), 14, '#222', '900', cw - 20); if (!gros) fit(ctx, z.why, c.x, y + 90, 12, '#555', '600', cw - 18);
          txt(ctx, ['', 'rare', 'parfois', 'souvent'][z.p], c.x - 38, y + 118, 13, '#bf360c', 'center', '800'); for (let k = 0; k < 3; k++) circle(ctx, c.x + 22 + k * 17, y + 118, 6, k < z.g ? '#e53935' : '#cfd8dc');
          if (bilan && st === 'place') txt(ctx, `${FOIS[z.p]} × ${z.g} = ${cout(z)}`, c.x, y + ch - 12, 13, '#6a1b9a', 'center', '900');
        });
        if (st === 'place') bouton(ctx, B, pose.size === cfg.pick ? '▶ Lancer la journée' : `${cfg.tool.e} ${pose.size} / ${cfg.pick} placés`, sur(hh, B), pose.size === cfg.pick);
        else { rr(ctx, 8, 316, 544, 36, 12, '#ffffffe6'); txt(ctx, `❤ ${Math.max(0, vie)}`, 48, 334, 18, '#c62828', 'center', '900'); rr(ctx, 100, 330, 430, 9, 4, '#cfd8dc'); rr(ctx, 100, 330, Math.max(9, 430 * Math.min(1, t / DUR)), 9, 4, '#ffb300'); circle(ctx, hero.x, hero.y, 26, '#ffd54f', '#fff', 4); emoji(ctx, '🐥', hero.x, hero.y, 30); }
      } };
  });
}

// ── 4 · Le portique : entraîner puis tester le seuil d’une IA ──
export function threshold(cfg) {
  return jeu(cfg, { tech: 'Réseau de neurones', goal: (c) => `Règle la hauteur du laser pendant l’entraînement, puis passe l’examen : aucun(e) ${c.posName.replace(/\(.\)$/, '')} raté(e), ${c.maxFA} fausse alerte au maximum.`,
    how: () => 'Chaque image flotte à la hauteur de son score. Monte ou descends le laser : ce qui le touche déclenche l’alerte. Pendant l’entraînement, tu vois les vraies images. Quand tu es prêt, appuie : le laser se bloque et l’examen commence avec des images cachées !',
    start: () => 'Entraînement : monte ou descends le laser. Appuie quand tu es prêt pour l’examen.' }, (K) => {
    const Y = (s) => 292 - s * 2.55, GX = 350, r = rng(5 + cfg.items.length); let th = 90, st = 'train', u = 0, L = [], q = [], nt = 0, ra = 0, fa = 0, hist = [], u0 = 0;
    const remplir = () => shuffle([...cfg.items], r); q = remplir();
    const best = (() => { for (let v = 100; v >= 0; v--) { const m = cfg.items.filter((p) => p.pos && p.s < v).length, f = cfg.items.filter((p) => !p.pos && p.s >= v).length; if (!m && f <= cfg.maxFA) return v - 0.5; } return 50; })();
    return {
      viseur: true, relatif: () => true,
      update(dt, h) {
        u += dt; nt -= dt; const ex = st === 'exam';
        if (!ex) { th += (clamp((292 - h.y) / 2.55, 0, 100) - th) * Math.min(1, dt * 8); if (h.act && u - u0 > 0.4) { st = 'exam'; L = []; q = remplir(); ra = fa = 0; hist = []; K.api.sfx.click(); K.dit('Examen ! Le laser est bloqué. Voyons ce qu’il attrape…'); return; } }
        if (nt <= 0 && q.length) { L.push({ p: q.pop(), x: -20, d: 0 }); nt = ex ? 0.62 : 0.95; if (!ex && !q.length) q = remplir(); }
        for (const o of L) { o.x += dt * (ex ? 190 : 125); if (!o.d && o.x >= GX) { const al = o.p.s >= th; o.d = al ? 1 : 2; o.bad = al !== o.p.pos; if (ex) { hist.push(!o.bad); if (o.bad) { if (al) fa++; else ra++; } } K.fx.eclat(GX, Y(o.p.s), o.bad ? '#e53935' : al ? '#ffca28' : '#81c784', 6); if (o.bad) { K.fx.mot(al ? 'fausse alerte' : 'raté !', GX, Y(o.p.s) - 14, '#c62828'); if (ex) K.api.sfx.bad(); } else if (ex) K.api.sfx.move(); } }
        L = L.filter((o) => o.x < 600);
        if (ex && !q.length && !L.length) { if (!ra && fa <= cfg.maxFA) K.gagne(cfg.ok); else { K.non(ra ? `${ra} ${cfg.posName} sans alerte ! ${cfg.missMsg} Descends le laser.` : `${fa} fausses alertes : ${cfg.faMsg} Monte un peu le laser.`); st = 'train'; u0 = u; q = remplir(); } }
      },
      bot() { return { x: 280, y: Y(best), act: st === 'train' && Math.abs(th - best) < 0.6 && u - u0 > 1.5 }; },
      draw(ctx) {
        for (let v = 0; v <= 100; v += 20) { line(ctx, 40, Y(v), 548, Y(v), '#0001', 1); txt(ctx, String(v), 22, Y(v), 13, '#567', 'center', '800'); }
        line(ctx, GX, 22, GX, Y(th), '#ff1744', 7); line(ctx, GX, Y(th), GX, 296, '#b0bec5', 3, [5, 5]); rr(ctx, GX - 34, Y(th) - 9, 68, 18, 9, '#c62828', '#fff', 2); txt(ctx, String(Math.round(th)), GX, Y(th), 14, '#fff', 'center', '900');
        for (const o of L) { const y = Y(o.p.s) + Math.sin(u * 3 + o.p.s) * 2, cache = st === 'exam' && !o.d; circle(ctx, o.x, y, 17, cache ? '#5c6bc0' : o.d ? (o.bad ? '#ffcdd2' : '#dcedc8') : '#ffffff', o.d && o.bad ? '#e53935' : '#0003', o.d && o.bad ? 3 : 1); if (cache) txt(ctx, '?', o.x, y, 19, '#fff', 'center', '900'); else emoji(ctx, o.p.e, o.x, y, 24); if (o.d === 1) emoji(ctx, '🚨', o.x + 18, y - 17, 16); }
        rr(ctx, 6, 304, 548, 50, 12, '#ffffffe6');
        if (st === 'train') { fit(ctx, `Entraînement · au-dessus de ${Math.round(th)} : ${cfg.alertName}`, 280, 319, 14, '#333', '800', 530); fit(ctx, 'Prêt ? Appuie pour passer l’examen.', 280, 341, 14, '#bf360c', '900', 530); }
        else { cfg.items.forEach((_, i) => circle(ctx, 30 + i * 21, 329, 7, hist[i] === undefined ? '#cfd8dc' : hist[i] ? '#43a047' : '#e53935')); txt(ctx, `ratés ${ra} · fausses alertes ${fa} / ${cfg.maxFA}`, 540, 329, 14, '#333', 'right', '900'); }
      } };
  });
}

// ── 5 · La machine à trier : construire un arbre de décision puis lâcher les animaux dedans ──
export function tree2(cfg) {
  return jeu(cfg, { tech: 'Arbre de décision', goal: (c) => `Pose deux questions dans la machine, ouvre la trappe, et regarde : chaque panier doit recevoir un seul ${c.thing}.`,
    how: (c) => `Appuie sur une carte question pour la poser dans la machine. Appuie sur « Ouvrir la trappe » : chacun descend selon ses réponses. S’ils se retrouvent à plusieurs dans un panier, ta question ne les sépare pas : change-la ! Un seul ${c.thing} par panier.`,
    start: () => 'Appuie sur une carte question pour la poser dans la machine.' }, (K) => {
    const A = cfg.things, Q = cfg.Q, S = [null, null], CARD = Q.map((_, i) => ({ x: 143, y: 232 + i * 42, w: 268, h: 36 })), SL = [{ x: 424, y: 26, w: 250, h: 36 }], B = { x: 424, y: 336, w: 210, h: 34 };
    let st = 'pose', t = 0, u = 0, balls = [], hh = { x: 0, y: 0 }, tour = 0; const essais = []; for (let a = 0; a < Q.length; a++) for (let b = 0; b < Q.length; b++) if (a !== b) essais.push([a, b]);
    const feuilles = () => { const o = []; if (S[0] === null) return [{ grp: A, x: 424 }]; for (const v of Q[S[0]].vals) { const g = A.filter((a) => a[Q[S[0]].k] === v); if (!g.length) continue; if (S[1] === null || g.length === 1) { o.push({ v, grp: g }); continue; } for (const w of Q[S[1]].vals) { const g2 = g.filter((a) => a[Q[S[1]].k] === w); if (g2.length) o.push({ v, w, grp: g2 }); } } const sp = 262 / o.length; o.forEach((l, i) => { l.x = 293 + (i + 0.5) * sp; l.bw = Math.min(58, sp - 5); }); return o; };
    let L = feuilles(); const mid = (v) => { const m = L.filter((l) => l.v === v); return m.reduce((s, l) => s + l.x, 0) / m.length; };
    return {
      icone: '👆',
      update(dt, h) {
        u += dt; hh = h;
        if (st === 'pose') {
          if (!h.act) return; const i = CARD.findIndex((c) => sur(h, c));
          if (i >= 0) { const at = S.indexOf(i); if (at >= 0) S[at] = null; else if (S[0] === null) S[0] = i; else S[1] = i; L = feuilles(); K.api.sfx.click(); K.dit(S.includes(null) ? 'Pose encore une question.' : 'La machine est prête : ouvre la trappe !'); return; }
          if (sur(h, SL[0]) && S[0] !== null) { S[0] = S[1]; S[1] = null; L = feuilles(); K.api.sfx.move(); return; }
          if (sur(h, B)) { if (S.includes(null)) { K.non('Il faut deux questions dans la machine.'); return; } st = 'tombe'; t = 0; tour++; balls = A.map((a, k) => { const l = L.find((q) => q.grp.includes(a)); return { a, l, k, j: l.grp.indexOf(a), d: k * 0.55 }; }); K.api.sfx.click(); K.dit('Ça descend…'); }
          return;
        }
        t += dt; for (const b of balls) if (!b.fin && t - b.d > 1.7) { b.fin = true; K.api.sfx.move(); K.fx.eclat(b.l.x, 270, b.l.grp.length > 1 ? '#ef9a9a' : '#a5d6a7', 6); }
        if (t > A.length * 0.55 + 2.2) { const m = L.filter((l) => l.grp.length > 1); if (!m.length) { K.gagne(`« ${Q[S[0]].q} » puis « ${Q[S[1]].q} » : un seul ${cfg.thing} par panier ! ${cfg.ok}`); return; } st = 'pose'; K.non(`${m[0].grp.map((a) => a.n).join(' et ')} sont tombés dans le même panier. Regarde le tableau : qu’est-ce qui est différent entre eux ?`); }
      },
      bot() { if (st !== 'pose') return {}; const w = essais[tour % essais.length]; if (S[0] === w[0] && S[1] === w[1]) return { x: B.x, y: B.y, act: true, rep: 0 }; if (S[0] !== null && S[0] !== w[0]) return { x: CARD[S[0]].x, y: CARD[S[0]].y, act: true, rep: 1 }; if (S[0] === null && S[1] !== null) return { x: CARD[S[1]].x, y: CARD[S[1]].y, act: true, rep: 1 }; const i = S[0] === null ? w[0] : w[1]; return { x: CARD[i].x, y: CARD[i].y, act: true, rep: 1 }; },
      draw(ctx) {
        const rh = Math.min(32, 168 / A.length); rr(ctx, 8, 6, 270, 30 + A.length * rh, 12, '#ffffffe6', '#0002', 1); Q.forEach((q, k) => fit(ctx, q.short, 138 + k * 52, 20, 12, '#444', '900', 52));
        A.forEach((a, i) => { const y = 44 + i * rh; emoji(ctx, a.e, 24, y, 22); fit(ctx, a.n.replace('Poisson-', 'P.-'), 40, y, 12, '#222', '800', 74, 'left'); Q.forEach((q, k) => fit(ctx, String(q.lab(a[q.k])), 138 + k * 52, y, 12, '#333', '700', 50)); });
        Q.forEach((q, i) => { const c = CARD[i], on = S.indexOf(i); rr(ctx, c.x - c.w / 2, c.y - c.h / 2, c.w, c.h, 10, on >= 0 ? '#d7ccc8' : '#fff8e1', sur(hh, c) && st === 'pose' ? '#ff6f00' : '#8d6e6355', sur(hh, c) && st === 'pose' ? 3 : 1); fit(ctx, (on >= 0 ? `${on + 1} · ` : '') + q.q, c.x, c.y, 14, '#4e342e', '900', c.w - 16); });
        const s0 = SL[0]; rr(ctx, s0.x - 125, s0.y - 18, 250, 36, 12, S[0] === null ? '#ffffff90' : '#5d4037', '#5d4037', 2); fit(ctx, S[0] === null ? '1re question ?' : Q[S[0]].q, s0.x, s0.y, 14, S[0] === null ? '#5d4037' : '#fff', '900', 236);
        if (S[0] !== null) for (const v of Q[S[0]].vals) { const m = L.filter((l) => l.v === v); if (!m.length) continue; const x = mid(v); line(ctx, 424, 46, x, 112, '#8d6e63', 7); fit(ctx, String(Q[S[0]].lab(v)), (424 + x) / 2 + (x < 424 ? -20 : 20), 78, 13, '#4e342e', '900', 90); if (m[0].w !== undefined) { rr(ctx, x - 42, 112, 84, 24, 10, '#795548'); fit(ctx, Q[S[1]].short, x, 124, 13, '#fff', '900', 78); } else line(ctx, x, 112, x, 240, '#a1887f', 5); for (const l of m) if (l.w !== undefined) { line(ctx, x, 138, l.x, 240, '#a1887f', 5); fit(ctx, String(Q[S[1]].lab(l.w)), x + (l.x - x) * 0.86, 222, 12, '#5d4037', '800', (l.bw || 60) + 4); } }
        const fini = balls.length && st === 'pose' || t > A.length * 0.55 + 1.8; L.forEach((l) => { const w = l.bw || 120, bad = fini && balls.length && l.grp.length > 1; rr(ctx, l.x - w / 2, 246, w, 58, 12, bad ? '#ffcdd2' : '#efebe9', bad ? '#e53935' : '#8d6e63', bad ? 3 : 2); });
        const pos = (b) => { const p = clamp((t - b.d) / 1.7, 0, 1), X = b.l.v === undefined ? 424 : mid(b.l.v), ex = b.l.x + (b.j - (b.l.grp.length - 1) / 2) * 16; if (p < 0.4) { const q = p / 0.4; return [424 + (X - 424) * q, 46 + 66 * q]; } const q = (p - 0.4) / 0.6; return [X + (ex - X) * q, 112 + (272 - 112) * q * q]; };
        if (st === 'tombe') for (const b of balls) { if (t < b.d) continue; const [x, y] = pos(b); emoji(ctx, b.a.e, x, y, 26); } else if (balls.length && S[0] !== null && S[1] !== null && L.includes(balls[0].l)) for (const b of balls) { emoji(ctx, b.a.e, b.l.x + (b.j - (b.l.grp.length - 1) / 2) * 16, 272, 24); } else A.forEach((a, i) => { if (S[0] === null) emoji(ctx, a.e, 424 + (i - (A.length - 1) / 2) * 20, 274, 22); });
        bouton(ctx, B, '🚪 Ouvrir la trappe', sur(hh, B), !S.includes(null) && st === 'pose');
      } };
  });
}

// ── 6 · Le robot explorateur : explorer puis exploiter, avec une énergie limitée ──
export function bandit(cfg) {
  const TRY = cfg.min + 8, top = Math.max(...cfg.arms.map((a) => a.mean)), cible = Math.round(top * TRY * 0.76);
  return jeu(cfg, { tech: 'Apprentissage par renforcement', goal: (c) => `Ton robot a de l’énergie pour ${TRY} essais. Essaie chaque choix, puis profite du meilleur : rapporte ${cible} ${c.unit} !`,
    how: () => 'Place le robot devant un choix et appuie : il y va et rapporte quelque chose. Le résultat change à chaque fois ! Essaie tout plusieurs fois (explorer), regarde les moyennes, puis retourne surtout au meilleur (exploiter).',
    start: () => 'Déplace le robot devant un choix et appuie.' }, (K) => {
    const A = cfg.arms, n = A.length, r = rng(cfg.seed), cw = 548 / n, X = (i) => 6 + (i + 0.5) * cw; let got = A.map(() => []), reste = TRY, tot = 0, busy = 0, sel = 0, rx = 280, u = 0, gems = [], cour = null;
    const avg = (i) => (got[i].length ? got[i].reduce((a, b) => a + b, 0) / got[i].length : 0), mx = top * 1.7;
    return {
      viseur: true,
      update(dt, h) {
        u += dt; const i = clamp(Math.floor((h.x - 6) / cw), 0, n - 1);
        for (const g of gems) { g.t += dt; } gems = gems.filter((g) => g.t < 0.8);
        if (busy > 0) { busy -= dt; if (cour && busy < 0.45) { const v = Math.max(0, Math.round(A[sel].mean + gauss(r) * cfg.sd)); got[sel].push(v); tot += v; cour = null; for (let k = 0; k < Math.min(12, v); k++) gems.push({ x: X(sel) + (k % 4 - 1.5) * 16, y: 150 + Math.floor(k / 4) * 14, t: -k * 0.03 }); K.fx.mot(`+ ${v}`, X(sel), 120, '#fff59d'); K.api.sfx[v >= top * 0.8 ? 'good' : 'move'](); K.dit(`${A[sel].n} : ${v} ${cfg.unit}. Moyenne ici : ${nb(avg(sel))}.`); }
          if (busy <= 0 && reste <= 0) { if (tot >= cible) K.gagne(`${tot} ${cfg.unit} rapportés ! Le meilleur choix était « ${A[A.findIndex((a) => a.mean === top)].n} ». ${cfg.ok}`); else { K.non(`${tot} sur ${cible} : pas assez. Tu es allé trop souvent aux mauvais endroits. On recommence, avec ce que tu sais déjà !`); got = A.map(() => []); reste = TRY; tot = 0; } } return; }
        sel = i; rx += (X(sel) - rx) * Math.min(1, dt * 12); if (h.act && reste > 0) { reste--; busy = 0.85; cour = true; K.api.sfx.click(); }
      },
      bot() { if (busy > 0) return {}; let i = got.findIndex((g) => g.length < 2); if (i < 0) i = A.map((_, k) => k).sort((a, b) => avg(b) - avg(a))[0]; return { x: X(i), y: 200, act: true, rep: 1 }; },
      draw(ctx) {
        A.forEach((a, i) => {
          const x = 6 + i * cw + 4, w = cw - 8, m = avg(i); rr(ctx, x, 8, w, 240, 16, i === sel ? '#ffffff55' : '#ffffff26', i === sel ? '#ffeb3b' : '#ffffff60', i === sel ? 4 : 1); fit(ctx, a.n, x + w / 2, 28, 16, '#fff', '900', w - 12);
          rr(ctx, x + 12, 46, 22, 188, 8, '#00000038'); if (m) { const q = Math.max(8, 184 * Math.min(1, m / mx)); rr(ctx, x + 12, 234 - q, 22, q, 8, '#4dd0e1'); } txt(ctx, got[i].length ? nb(m) : '?', x + w / 2 + 14, 58, 24, '#fff', 'center', '900'); txt(ctx, got[i].length ? 'en moyenne' : 'inconnu', x + w / 2 + 14, 80, 12, '#e1f5fe', 'center', '700');
          got[i].slice(-10).forEach((v, j) => { circle(ctx, x + 56 + (j % 5) * Math.min(22, (w - 70) / 5), 204 + Math.floor(j / 5) * 22, 9, '#80deea'); txt(ctx, String(v), x + 56 + (j % 5) * Math.min(22, (w - 70) / 5), 204 + Math.floor(j / 5) * 22, 12, '#004d5a', 'center', '900'); });
        });
        for (const g of gems) { if (g.t < 0) continue; const p = g.t / 0.8; circle(ctx, g.x + (280 - g.x) * p * p, g.y + (320 - g.y) * p * p, 6, '#ffd54f'); }
        const go = busy > 0.45 ? (0.85 - busy) / 0.4 : busy > 0 ? busy / 0.45 : 0; emoji(ctx, cfg.robot || '🤖', rx, 262 - go * 110, 40);
        rr(ctx, 6, 296, 548, 58, 14, '#00000055'); for (let i = 0; i < TRY; i++) rr(ctx, 18 + i * Math.min(17, 330 / TRY), 304, Math.min(12, 330 / TRY - 4), 14, 4, i < reste ? '#aeea00' : '#ffffff30'); txt(ctx, `énergie : ${reste}`, 18, 336, 14, '#fff', 'left', '800');
        rr(ctx, 170, 330, 370, 12, 6, '#ffffff30'); rr(ctx, 170, 330, Math.max(12, 370 * Math.min(1, tot / cible)), 12, 6, '#ffd54f'); txt(ctx, `${tot} / ${cible} ${cfg.unit}`, 540, 312, 15, '#fff', 'right', '900');
      } };
  });
}

// ── 7 · Le laser à ADN : trouver les lettres différentes, contre la montre ──
export function dnaMatch(cfg) {
  return jeu(cfg, { tech: 'ADN', goal: () => 'Passe chaque ADN au scanner : touche au laser toutes les lettres différentes, puis désigne le plus ressemblant.',
    how: () => 'Deux brins d’ADN sont l’un sous l’autre. Déplace le laser et appuie sur chaque lettre du bas qui est DIFFÉRENTE de celle du haut. Vite, la barre de temps descend ! À la fin, choisis celui qui a le moins de différences.',
    start: () => 'Appuie sur les lettres du bas qui sont différentes de celles du haut.' }, (K) => {
    const S = cfg.sample, LIB = cfg.lib, n = S.length, cs = Math.min(42, 530 / n), x0 = (W - n * cs) / 2, COL = { A: '#ef5350', T: '#42a5f5', C: '#66bb6a', G: '#ffb300' }, dif = LIB.map((a) => [...a.s].map((c, k) => c !== S[k])), nd = dif.map((d) => d.filter(Boolean).length), best = nd.indexOf(Math.min(...nd)), TM = 9 + n * 0.5;
    let i = 0, vu = new Set(), t = TM, st = 'scan', u = 0, c = 0, sel = 0, arr = 0, flash = 0; const X = (k) => x0 + (k + 0.5) * cs, h1 = 62 / LIB.length > 60 ? 60 : Math.min(62, 250 / LIB.length);
    return {
      viseur: true,
      update(dt, h) {
        u += dt; flash = Math.max(0, flash - dt * 4);
        if (st === 'scan') {
          arr = Math.max(0, arr - dt * 2.2); c = clamp(Math.floor((h.x - x0) / cs), 0, n - 1); if (arr > 0) return; t -= dt;
          if (h.act) { flash = 1; if (vu.has(c)) return; if (dif[i][c]) { vu.add(c); K.api.sfx.good(); K.fx.eclat(X(c), 176, '#e53935', 9); } else { t -= 1.5; K.api.sfx.bad(); K.fx.mot('identique ! − 1,5 s', X(c), 150, '#c62828'); } }
          if (vu.size === nd[i]) { K.ok(`${LIB[i].n} : ${nd[i]} différence${nd[i] > 1 ? 's' : ''}, donc ${n - nd[i]} lettres identiques sur ${n}.`); i++; vu = new Set(); t = TM; arr = 1; if (i === LIB.length) { st = 'choix'; K.dit('Tout est scanné. Lequel ressemble le plus à l’échantillon ?'); } }
          else if (t <= 0) { K.non('Trop lent ! On rescanne ce brin.'); vu = new Set(); t = TM; }
        } else { sel = clamp(Math.floor((h.y - 88) / h1), 0, LIB.length - 1); if (h.act) { if (sel === best) K.gagne(`C’est ${LIB[best].n} : ${n - nd[best]} lettres identiques sur ${n} ! ${cfg.ok}`); else K.non(`${LIB[sel].n} a ${nd[sel]} différences. Un autre en a moins !`); } }
      },
      bot() { if (st === 'scan') { if (arr > 0) return {}; const k = dif[i].findIndex((d, q) => d && !vu.has(q)); return { x: X(k), y: 180, act: true, rep: 1 }; } return { x: 280, y: 88 + (best + 0.5) * h1, act: true }; },
      draw(ctx) {
        const row = (s, y, d, v, z) => [...s].forEach((q, k) => { const m = d && v && (v === true ? d[k] : v.has(k)); rr(ctx, X(k) - cs / 2 + 2, y - z / 2, cs - 4, z, 7, m ? '#90a4ae' : COL[q], m ? '#c62828' : '#0002', m ? 3 : 1); txt(ctx, q, X(k), y, Math.min(20, z * 0.6), '#fff', 'center', '900'); });
        if (st === 'scan') {
          emoji(ctx, cfg.sampleIcon, 26, 24, 28); fit(ctx, cfg.sampleName, 48, 24, 15, '#222', '900', 220, 'left'); row(S, 76, null, null, 44); for (let k = 0; k < n; k++) line(ctx, X(k), 100, X(k), 152, '#0002', 1);
          const L = LIB[i], sx = arr * 560; ctx.save(); ctx.translate(sx, 0); row(L.s, 176, dif[i], vu, 46); ctx.restore(); emoji(ctx, L.e, 26, 232, 28); fit(ctx, L.n, 48, 232, 15, '#222', '900', 300, 'left'); txt(ctx, `${i + 1} / ${LIB.length}`, 540, 232, 15, '#222', 'right', '900');
          rr(ctx, X(c) - cs / 2 - 1, 48, cs + 2, 156, 9, null, flash > 0 ? '#ff1744' : '#ff6f00', 4); rr(ctx, 20, 262, 520, 14, 7, '#cfd8dc'); rr(ctx, 20, 262, Math.max(14, 520 * clamp(t / TM, 0, 1)), 14, 7, t < 4 ? '#e53935' : '#43a047'); txt(ctx, `différences trouvées : ${vu.size}`, 280, 302, 18, '#333', 'center', '900'); fit(ctx, 'Appuie sur les lettres du bas différentes du haut', 280, 332, 14, '#555', '700', 520);
        } else { row(S, 40, null, null, 36); LIB.forEach((a, k) => { const y = 88 + (k + 0.5) * h1; rr(ctx, 8, y - h1 / 2 + 3, 544, h1 - 6, 12, k === sel ? '#fff59d' : '#ffffffd0', k === sel ? '#f9a825' : '#0002', k === sel ? 4 : 1); emoji(ctx, a.e, 34, y, 28); fit(ctx, a.n, 60, y, 15, '#222', '900', 220, 'left'); for (let q = 0; q < n; q++) rr(ctx, 292 + q * (150 / n), y - 9, 150 / n - 2, 18, 3, dif[k][q] ? '#b0bec5' : '#43a047'); txt(ctx, `${n - nd[k]} / ${n}`, 540, y, 17, '#1b5e20', 'right', '900'); }); }
      } };
  });
}

// ── 8 · La récolte : attraper chaque année ce qu’il faut, sans vider la réserve ──
export function quota(cfg) {
  const u0 = cfg.start / 40, nd = Math.max(1, Math.round(cfg.need / u0)), dan = cfg.danger / u0, AN = 12;
  // une suite d’années (bonnes ou mauvaises) où la prudence suffit
  let mauv = []; for (let s = cfg.seed; s < cfg.seed + 400; s++) { const r = rng(s * 31 + 7), m = Array.from({ length: AN }, () => r() < cfg.badP); let p = 40, lo = 40; for (const b of m) { p -= nd; lo = Math.min(lo, p); if (!b) p = Math.min(64, p + p * cfg.growth); } if (lo > dan * 1.12 && m.filter(Boolean).length >= Math.round(cfg.badP * AN) && !m[0]) { mauv = m; break; } }
  return jeu(cfg, { tech: 'Risque et sécurité', goal: (c) => `Pendant ${AN} ans, récolte ce qu’il faut chaque année (${nd} prises = ${Math.round(nd * u0)} ${c.unit}), sans que la réserve tombe dans le rouge.`,
    how: (c) => `Garde le bouton appuyé (ou le doigt posé) et passe sur les ${c.nom || 'prises'} pour les récolter. Il en faut ${nd} par an. À la fin de l’année, ce qui reste se multiplie… sauf les mauvaises années ! Si tu en prends trop, la réserve ne se remplit plus.`,
    start: () => 'Garde appuyé et passe sur les prises. Pas trop !' }, (K) => {
    const r = rng(cfg.seed + 3), ic = cfg.icone || (/algue/i.test(cfg.meta.title) ? '🌿' : /champ/i.test(cfg.meta.title) ? '🍄' : /miel/i.test(cfg.meta.title) ? '🍯' : /bois|arbre/i.test(cfg.meta.title) ? '🌲' : '🐟'), fixe = !/🐟|🐠/.test(ic);
    const neuf = () => ({ x: 30 + r() * 500, y: 56 + r() * 226, a: r() * 6.28, g: 0 }), TA = 2.9; let P, an, t, pris, coeur, u = 0, stock, H0 = { x: 0, y: 0, hold: false }; const raz = () => { P = Array.from({ length: 40 }, neuf); P.forEach((p) => { p.g = 1; }); an = 0; t = 0; pris = 0; coeur = 3; stock = 0; }; raz();
    return {
      icone: '🥅',
      update(dt, h) {
        u += dt; t += dt; H0 = { x: h.x, y: h.y, hold: h.hold };
        for (const p of P) { p.g = Math.min(1, p.g + dt * 2); if (!fixe) { p.a += Math.sin(u + p.x) * dt; p.x += Math.cos(p.a) * 34 * dt; p.y += Math.sin(p.a) * 22 * dt; if (p.x < 22 || p.x > 538) p.a = Math.PI - p.a; if (p.y < 50 || p.y > 288) p.a = -p.a; p.x = clamp(p.x, 22, 538); p.y = clamp(p.y, 50, 288); } }
        if (h.hold) for (let i = P.length - 1; i >= 0; i--) if (near(P[i], h.x, h.y, 24)) { K.fx.eclat(P[i].x, P[i].y, '#ffd54f', 5); P.splice(i, 1); pris++; K.api.sfx.move(); if (pris === nd) K.fx.mot('assez pour cette année !', h.x, h.y - 26, '#1b5e20'); }
        if (P.length < dan) { K.non(`La réserve est tombée sous ${cfg.danger} ${cfg.unit} ! Prends juste ce qu’il faut. On recommence.`); raz(); return; }
        if (t < TA) return; t = 0; const eu = pris + stock, b = mauv[an]; stock = 0;
        if (eu < nd) { coeur--; K.non(`Année ${an + 1} : seulement ${eu} sur ${nd}. ${cfg.needMsg}.`); if (!coeur) { K.non(`Trois années sans assez de récolte : ${cfg.needMsg}. On recommence.`); raz(); return; } } else { stock = Math.min(nd, eu - nd); }
        pris = 0; an++; if (!b) { const m = Math.min(64 - P.length, Math.round(P.length * cfg.growth)); for (let i = 0; i < m; i++) P.push(neuf()); if (eu >= nd) K.dit(`Bonne année : + ${Math.round(m * u0)} ${cfg.unit} !`); } else K.non('Mauvaise année : rien n’a repoussé. Heureusement qu’il en restait !');
        if (an >= AN) K.gagne(`${AN} ans plus tard, il reste ${Math.round(P.length * u0)} ${cfg.unit}. ${cfg.ok}`);
      },
      bot(h) { if (pris + stock >= nd || !P.length) return { hold: false }; const p = P.reduce((a, b) => (Math.hypot(b.x - h.x, b.y - h.y) < Math.hypot(a.x - h.x, a.y - h.y) ? b : a)); return { x: p.x, y: p.y, hold: true }; },
      draw(ctx) {
        for (const p of P) emoji(ctx, ic, p.x, p.y + (fixe ? Math.sin(u * 2 + p.x) * 1.5 : 0), 24 * (0.3 + 0.7 * p.g)); circle(ctx, H0.x, H0.y, H0.hold ? 20 : 15, null, H0.hold ? '#ff6f00' : '#ffffff', 5);
        rr(ctx, 6, 5, 548, 34, 12, '#ffffffe8'); txt(ctx, `An ${Math.min(AN, an + 1)} / ${AN}`, 16, 22, 15, '#333', 'left', '900'); rr(ctx, 100, 17, 120, 10, 5, '#cfd8dc'); rr(ctx, 100, 17, Math.max(10, 120 * t / TA), 10, 5, mauv[an] ? '#ef6c00' : '#42a5f5'); emoji(ctx, mauv[an] ? '🔥' : '☀️', 236, 22, 20); for (let i = 0; i < nd; i++) circle(ctx, 268 + i * Math.min(16, 170 / nd), 22, 6, i < pris + stock ? '#43a047' : '#cfd8dc'); coeurs(ctx, coeur, 3, 500, 22);
        rr(ctx, 6, 312, 548, 42, 12, '#ffffffe8'); rr(ctx, 16, 334, 528, 13, 6, '#cfd8dc'); const q = P.length / 64; rr(ctx, 16, 334, Math.max(13, 528 * q), 13, 6, P.length < dan * 1.25 ? '#e53935' : '#43a047'); rr(ctx, 16 + 528 * dan / 64 - 2, 328, 4, 25, 2, '#b71c1c'); txt(ctx, `réserve : ${Math.round(P.length * u0)} ${cfg.unit}`, 540, 322, 14, '#1b5e20', 'right', '900');
      } };
  });
}

// ── 9 · La machine à chance : choisir la plus grande part, puis attraper ──
export function bags(cfg) {
  return jeu(cfg, { tech: 'Probabilités', goal: (c) => `Place ton chariot sous le bon distributeur, appuie et attrape ce qui tombe. Il faut assez de ${c.goodName} à chaque manche !`,
    how: (c) => `Mets le chariot sous un distributeur et appuie : quelque chose tombe au hasard, à toi de l’attraper ! Pour gagner, choisis celui où la PART de ${c.goodName} est la plus grande, pas seulement le nombre. 3 manches.`,
    start: () => 'Regarde bien le contenu, place le chariot et appuie.' }, (K) => {
    const r = rng(cfg.seed || 5), CX = [95, 280, 465], RD = cfg.rounds.map((b) => { let D = 6; const f = b.map(([g, n]) => g / n), s = [...f].sort((a, c) => c - a); while (D < 12 && Math.round(D * s[0]) <= Math.round(D * s[1])) D++; return { D, T: Math.max(1, Math.round(D * s[0])), best: f.indexOf(s[0]) }; });
    const mel = cfg.rounds.map((b) => b.map(([g, n]) => shuffle(Array.from({ length: n }, (_, i) => i < g), r))); let m = 0, bon = 0, reste = RD[0].D, tirs = [0, 0, 0], deck = [], ball = null, cx = 280, u = 0, pause = 0, pris = [];
    const paquet = () => { deck = cfg.rounds[m].map(([g, n]) => { const D = RD[m].D, k = Math.round(D * g / n); return shuffle(Array.from({ length: D }, (_, i) => i < k), r); }); bon = 0; reste = RD[m].D; tirs = [0, 0, 0]; pris = []; }; paquet();
    return {
      viseur: true, relatif: () => true,
      update(dt, h) {
        u += dt; cx += (clamp(h.x, 40, 520) - cx) * Math.min(1, dt * 14); if (pause > 0) { pause -= dt; if (pause <= 0) { m++; paquet(); K.dit('Nouvelle manche : attention au piège !'); } return; }
        if (ball) { ball.v += 420 * dt; ball.y += ball.v * dt; ball.x += ball.vx * dt; if (ball.y >= 296) { const ok = Math.abs(ball.x - cx) < 42; if (ok) { pris.push(ball.g); if (ball.g) { bon++; K.fx.eclat(ball.x, 290, '#ffd54f', 12); K.api.sfx.good(); } else K.api.sfx.move(); } else { K.fx.mot('à côté !', ball.x, 290, '#c62828'); K.api.sfx.bad(); } ball = null;
          if (bon >= RD[m].T) { if (m === cfg.rounds.length - 1) K.gagne(cfg.ok); else { pause = 1.4; K.ok('Manche gagnée !'); } } else if (bon + reste < RD[m].T) { const [g, n] = cfg.rounds[m][RD[m].best]; K.non(`Pas assez… Compare les parts : ${cfg.names[RD[m].best]}, c’est ${g} sur ${n}. On rejoue la manche !`); paquet(); } } return; }
        if (h.act && reste > 0) { const i = CX.findIndex((x) => Math.abs(cx - x) < 72); if (i < 0) { K.dit('Mets le chariot sous un distributeur.'); return; } reste--; ball = { i, g: deck[i][tirs[i]++ % deck[i].length], x: CX[i], y: 214, v: 30, vx: (r() - 0.5) * 150 }; K.api.sfx.click(); }
      },
      bot() { return { x: ball ? ball.x + ball.vx * 0.2 : CX[RD[m].best], y: 300, act: !ball, rep: 1 }; },
      draw(ctx) {
        cfg.rounds[m].forEach(([g, n], i) => { const x = CX[i], arr = mel[m][i], cols = n > 12 ? 5 : 4, sz = n > 16 ? 11 : 13.5, hot = Math.abs(cx - x) < 72; rr(ctx, x - 84, 40, 168, 158, 18, '#ffffffd8', hot ? '#ff6f00' : '#0002', hot ? 4 : 1); txt(ctx, cfg.names[i], x, 24, 16, '#333', 'center', '900'); arr.forEach((ok, j) => emoji(ctx, ok ? cfg.good : cfg.bad, x - (cols - 1) * sz + (j % cols) * sz * 2, 182 - Math.floor(j / cols) * sz * 2 + Math.sin(u * 2 + j) * 0.8, sz * 1.75)); rr(ctx, x - 22, 198, 44, 16, 6, '#78909c'); void g; });
        if (ball) emoji(ctx, ball.g ? cfg.good : cfg.bad, ball.x, ball.y, 30); rr(ctx, cx - 38, 290, 76, 22, 8, '#6d4c41'); rr(ctx, cx - 42, 284, 84, 9, 4, '#8d6e63'); circle(ctx, cx - 24, 316, 7, '#37474f'); circle(ctx, cx + 24, 316, 7, '#37474f'); pris.slice(-5).forEach((q, j) => emoji(ctx, q ? cfg.good : cfg.bad, cx - 28 + j * 14, 281, 17));
        rr(ctx, 6, 328, 548, 28, 10, '#ffffffe8'); txt(ctx, `Manche ${m + 1} / ${cfg.rounds.length}`, 16, 342, 14, '#333', 'left', '900'); for (let i = 0; i < RD[m].T; i++) circle(ctx, 236 + i * 18, 342, 7, i < bon ? '#ffb300' : '#cfd8dc', '#0002', 1); txt(ctx, `encore ${reste} essais`, 544, 342, 14, '#333', 'right', '900');
      } };
  });
}

// ── 10 · Le rythme de l’ADN : accrocher la bonne partenaire à chaque lettre ──
export function dnaPair(cfg) {
  return jeu(cfg, { tech: 'ADN', goal: () => 'Les lettres défilent : accroche à chacune sa partenaire avant qu’elle ne s’échappe (A avec T, C avec G). Deux tours, le second plus rapide !',
    how: () => 'Les lettres arrivent de la droite. Pour chacune, appuie sur sa partenaire : A ↔ T et C ↔ G. Touche la lettre à l’écran, ou utilise les flèches : gauche = A, haut = T, bas = C, droite = G. Tu as 4 vies.',
    start: () => 'Appuie sur la partenaire de la lettre entourée : A ↔ T, C ↔ G.' }, (K) => {
    const PAIR = { A: 'T', T: 'A', C: 'G', G: 'C' }, L = ['A', 'T', 'C', 'G'], FL = ['←', '↑', '↓', '→'], KEY = ['left', 'up', 'down', 'right'], COL = { A: '#ef5350', T: '#42a5f5', C: '#66bb6a', G: '#ffb300' }, S = [...cfg.top], n = S.length, PX = [95, 218, 342, 465], SP = 84; let tour = 0, i = 0, off = 0, vie = 4, u = 0, sec = 0, fini = [], hot = -1, serie = 0;
    const X = (k) => 560 + k * SP - off, raz = () => { i = 0; off = 0; fini = []; };
    const joue = (k) => { if (X(i) > 548) return; const l = L[k]; if (l === PAIR[S[i]]) { fini.push(l); serie++; K.api.sfx.good(); K.fx.eclat(X(i), 150, COL[l], 11); if (serie % 5 === 0) K.fx.mot(`${serie} d’affilée !`, 280, 210, '#6a1b9a'); i++; if (i >= n) { tour++; if (tour >= 2) { K.gagne(cfg.ok); return; } K.ok('Premier brin terminé ! Encore un, plus vite.'); raz(); } } else { vie--; serie = 0; sec = 0.4; K.non(`${S[i]} ne s’accroche pas à ${l}. Avec ${S[i]}, c’est ${PAIR[S[i]]} !`); perdu(); } };
    const perdu = () => { if (vie > 0) return; vie = 4; tour = 0; raz(); K.non('Le brin s’est défait ! On recommence tranquillement : A ↔ T, C ↔ G.'); };
    return {
      icone: '👆',
      update(dt, h) {
        u += dt; sec = Math.max(0, sec - dt); off += dt * (tour ? 104 : 72) * (X(i) > 420 ? 2.2 : 1); hot = PX.findIndex((x) => Math.abs(h.x - x) < 56 && h.y > 228); KEY.forEach((k, j) => { if (h[k] && !h.hold) joue(j); }); if (h.act && hot >= 0) joue(hot);
        if (X(i) < 40) { vie--; serie = 0; off -= 330; K.non(`${S[i]} s’est échappée ! Elle revient : accroche-lui ${PAIR[S[i]]}.`); perdu(); }
      },
      bot() { return X(i) < 380 ? { key: KEY[L.indexOf(PAIR[S[i]])], x: 280, y: 180 } : { x: 280, y: 180 }; },
      draw(ctx) {
        fit(ctx, cfg.topName, 16, 20, 15, '#4a148c', '900', 380, 'left'); coeurs(ctx, vie, 4, 480, 20); const dx = sec > 0 ? Math.sin(u * 60) * 4 : 0; rr(ctx, -10, 58, 580, 12, 6, '#7e57c2');
        for (let k = 0; k < n; k++) { const x = X(k) + dx, y = 96 + Math.sin(u * 2 + k * 0.7) * 5; if (x < -40 || x > 600) continue; const b = fini[k]; rr(ctx, x - 25, y - 25, 50, 50, 12, COL[S[k]], k === i ? '#fff' : '#0002', k === i ? 5 : 1); txt(ctx, S[k], x, y, 26, '#fff', 'center', '900'); line(ctx, x, y + 26, x, y + 40, '#90a4ae', 5); if (b) { rr(ctx, x - 25, y + 41, 50, 50, 12, COL[b]); txt(ctx, b, x, y + 66, 26, '#fff', 'center', '900'); } else rr(ctx, x - 25, y + 41, 50, 50, 12, '#ffffffb0', k === i ? '#6a1b9a' : '#0002', k === i ? 4 : 1); if (!b && k === i) txt(ctx, '?', x, y + 66, 26, '#6a1b9a', 'center', '900'); }
        PX.forEach((x, j) => { rr(ctx, x - 54, 236, 108, 78, 18, COL[L[j]], hot === j ? '#fff' : '#0003', hot === j ? 6 : 1); txt(ctx, L[j], x - 14, 275, 36, '#fff', 'center', '900'); txt(ctx, FL[j], x + 28, 275, 22, '#ffffffd0', 'center', '900'); }); txt(ctx, `Brin ${tour + 1} / 2 · ${i} / ${n}`, 280, 340, 15, '#4a148c', 'center', '900');
      } };
  });
}

// ── 11 · Le banc d’essai : construire assez solide, sans dépasser le budget ──
export function safety(cfg) {
  return jeu(cfg, { tech: 'Risque et sécurité', goal: (c) => `Empile des blocs pour rendre chaque objet assez solide, puis lance la tempête. Rien ne doit casser, et tu as ${c.budget} pièces.`,
    how: () => 'Appuie sur + pour ajouter un bloc de solidité, sur − pour en enlever. Chaque bloc coûte des pièces ! Puis lance la tempête : la charge monte, avec parfois un jour exceptionnel. Garde les grosses marges pour ce qui serait très grave.',
    start: () => 'Ajoute des blocs avec +, puis lance la tempête.' }, (K) => {
    const O = cfg.objs, n = O.length, cw = 548 / n, X = (i) => 6 + (i + 0.5) * cw, f = O.map(() => 1), B = { x: 430, y: 334, w: 230, h: 36 }, cost = () => O.reduce((s, o, i) => s + o.base * f[i], 0), bt = (i, s) => ({ x: X(i) + s * (cw / 2 - 34), y: 262, w: 46, h: 34 }), need = (o) => Math.ceil(((o.peak + (o.marge || 0)) - 1e-6) * 2) / 2; let st = 'monte', t = 0, u = 0, hh = { x: 0, y: 0 }, m = O.map(() => 0), pic = [], cas = [], pmax = null;
    // solidité vraiment nécessaire : celle de la version d’origine (1000 jours simulés)
    const juge = () => { const r = rng(2024 + (cfg.seed || 0)); return O.map((o, i) => { let b = 0; for (let d = 0; d < 1000; d++) { let q = 1 + Math.abs(gauss(r)) * 0.12; if (r() < o.rare) q = o.peak; if (q > f[i]) b++; } return b; }); };
    const TT = 6.5;
    return {
      icone: '👆',
      update(dt, h) {
        u += dt; hh = h;
        if (st === 'monte') {
          if (!h.act) return; for (let i = 0; i < n; i++) for (const s of [-1, 1]) if (sur(h, bt(i, s))) { const v = f[i] + s * 0.5; if (v < 1 || v > 5) return; if (s > 0 && cost() + O[i].base * 0.5 > cfg.budget) { K.non('Plus assez de pièces ! Enlève des blocs là où une casse serait moins grave.'); return; } f[i] = v; K.api.sfx.move(); K.fx.eclat(X(i), 244 - (v * 2) * 13, s > 0 ? '#ffb300' : '#90a4ae', 4); return; }
          if (sur(h, B)) { st = 'test'; t = 0; cas = O.map(() => false); pic = O.map((_, i) => 1.6 + i * 1.5); pmax = O.map((o) => o.peak); K.api.sfx.click(); K.dit('La tempête arrive… 1000 jours en accéléré !'); } return;
        }
        t += dt; O.forEach((o, i) => { const p = t > pic[i] && t < pic[i] + 0.7; const w = p ? o.peak : 1 + Math.abs(Math.sin(t * 7 + i * 2)) * 0.22; m[i] += (w - m[i]) * Math.min(1, dt * 14); if (p && !cas[i] && o.peak > f[i] && t > pic[i] + 0.35) { cas[i] = true; K.api.sfx.bad(); K.fx.eclat(X(i), 180, '#e53935', 18); K.fx.mot('cassé !', X(i), 150, '#c62828'); } else if (p && !o.v && t > pic[i] + 0.35) { o.v = 1; K.fx.mot('ça tient !', X(i), 150, '#2e7d32'); K.api.sfx.good(); } });
        if (t < TT) return; O.forEach((o) => { o.v = 0; }); m = O.map(() => 0); st = 'monte'; const j = juge(), b = O.findIndex((_, i) => cas[i] || j[i] > 0), th = O.findIndex((o, i) => o.marge && f[i] < o.peak + o.marge - 1e-6);
        if (b >= 0) K.non(`${O[b].name} a cassé le jour exceptionnel. ${O[b].cons} Ajoute des blocs !`); else if (th >= 0) K.non(`${O[th].name} tient… de justesse ! ${O[th].cons} Ici, garde un bloc de marge en plus.`); else K.gagne(`Rien ne casse, pour ${Math.round(cost())} pièces sur ${cfg.budget}. ${cfg.ok}`);
      },
      bot() { if (st !== 'monte') return {}; const w = O.map((o) => Math.max(1.5, need(o))); let i = w.findIndex((v, k) => f[k] < v - 1e-6); if (i < 0) return { x: B.x, y: B.y, act: true }; const b = bt(i, 1); return { x: b.x, y: b.y, act: true, rep: 1 }; },
      draw(ctx) {
        O.forEach((o, i) => { const x = X(i), nb2 = Math.round(f[i] * 2), sh = m[i] > 1.3 ? Math.sin(u * 50) * 3 : 0; rr(ctx, x - cw / 2 + 4, 6, cw - 8, 280, 16, '#ffffffb8', '#0002', 1); fit(ctx, o.name, x, 22, 14, '#222', '900', cw - 18); fit(ctx, o.load, x, 44, 12, '#546e7a', '700', cw - 18);
          for (let k = 0; k < nb2; k++) rr(ctx, x - 26, 230 - k * 13, 52, 12, 4, cas[i] && st === 'test' ? '#bdbdbd' : k < 2 ? '#8d6e63' : '#ffb300', '#0002', 1); emoji(ctx, cas[i] && st === 'test' ? '💥' : o.e, x + sh, 222 - nb2 * 13, 32); const ym = 243 - m[i] * 26; if (m[i] > 0.05) { line(ctx, x - cw / 2 + 14, ym, x + cw / 2 - 14, ym, '#e53935', 5); txt(ctx, 'charge', x + cw / 2 - 16, ym - 11, 12, '#c62828', 'right', '900'); }
          if (pmax && st === 'monte') { const y = 243 - o.peak * 26; line(ctx, x - cw / 2 + 14, y, x + cw / 2 - 14, y, '#e53935', 2, [5, 4]); }
          for (const s of [-1, 1]) { const b = bt(i, s), hot = st === 'monte' && sur(hh, b); rr(ctx, b.x - 23, b.y - 17, 46, 34, 10, s > 0 ? '#66bb6a' : '#ef9a9a', hot ? '#fff' : '#0002', hot ? 4 : 1); txt(ctx, s > 0 ? '+' : '−', b.x, b.y, 24, '#fff', 'center', '900'); } txt(ctx, `× ${nb(f[i])}`, x, 262, 14, '#333', 'center', '900'); });
        const c = cost(); rr(ctx, 8, 316, 290, 36, 12, '#ffffffe8'); rr(ctx, 20, 338, 266, 8, 4, '#cfd8dc'); rr(ctx, 20, 338, 266 * clamp(c / cfg.budget, 0.03, 1), 8, 4, '#ffb300'); txt(ctx, `${Math.round(c)} / ${cfg.budget} pièces`, 153, 326, 14, '#5d4037', 'center', '900'); bouton(ctx, B, st === 'test' ? '🌪️ …' : '🌪️ Lancer la tempête', sur(hh, B), st === 'monte');
      } };
  });
}
