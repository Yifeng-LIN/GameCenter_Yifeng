// Huit problèmes de maths de la compagnie d’énergie. On manipule, on ne coche pas de réponse.
// Trois niveaux (cfg.niv) : 1 = CP-CE1, 2 = CE2-CM1, 3 = CM2 et plus. Les nombres changent à chaque partie.
import { H, TXT_MIN } from '../js/dessin.js';
import { jeu, bouton, sur, near, nb, shuffle, fit, clamp } from '../js/action.js';
const { txt, rr, circle, line, emoji } = H, hasard = Math.random;
const ent = (a, b) => a + Math.floor(hasard() * (b - a + 1)), un = (L) => L[Math.floor(hasard() * L.length)], arr = (v) => Math.round(v * 100) / 100, n2 = (v) => arr(v).toString().replace('.', ',');
const consigne = (ctx, s, y = 27) => { rr(ctx, 10, y - 20, 540, 40, 14, '#fffffff0', '#0002', 1); fit(ctx, s, 280, y + 1, 18, '#1f2a44', '900', 520); };
const manches = (ctx, k, n, y = 60) => { for (let i = 0; i < n; i++) circle(ctx, 280 + (i - (n - 1) / 2) * 20, y, 6.5, i < k ? '#43a047' : '#ffffffb0', '#0003', 1); };

// ── Le toit solaire : un rectangle de panneaux (multiplication, aire) ──
export function toit(cfg) {
  const n = cfg.niv, NM = 3;
  return jeu(cfg, { tech: 'Multiplication', goal: () => 'Pose un rectangle de panneaux qui donne exactement l’énergie demandée, sans toucher les cheminées.',
    how: () => 'Appuie sur une case du toit : c’est le premier coin. Appuie sur une autre case : c’est le coin d’en face. Le rectangle se remplit de panneaux ! Compte les rangées et les colonnes, puis multiplie.',
    start: () => 'Appuie sur la case du premier coin.' }, (K) => {
    const C = 10, L = 6, S = 38, X0 = 90, Y0 = 82; let k = 0, q, a = null, hh = { x: 0, y: 0 }, pose = null, u = 0;
    const neuf = () => {
      const w = n === 1 ? ent(2, 5) : n === 2 ? ent(3, 8) : ent(4, 9), h = n === 1 ? ent(2, 4) : ent(3, 6), x = ent(0, C - w), y = ent(0, L - h), p = n === 1 ? 1 : n === 2 ? un([2, 3, 4, 5]) : un([0.5, 1.5, 2.5]), ch = new Set();
      for (let i = 0; i < 40 && ch.size < 4; i++) { const cx = ent(0, C - 1), cy = ent(0, L - 1); if (cx < x || cx >= x + w || cy < y || cy >= y + h) ch.add(cy * C + cx); }
      q = { w, h, x, y, p, but: arr(w * h * p), ch }; a = null; pose = null;
    }; neuf();
    const cs = (h) => { const x = Math.floor((h.x - X0) / S), y = Math.floor((h.y - Y0) / S); return x < 0 || y < 0 || x >= C || y >= L ? null : { x, y }; };
    const rect = (b) => ({ x: Math.min(a.x, b.x), y: Math.min(a.y, b.y), w: Math.abs(a.x - b.x) + 1, h: Math.abs(a.y - b.y) + 1 });
    return {
      icone: '☀️',
      update(dt, h) {
        u += dt; hh = h; if (pose) { pose.t += dt; if (pose.t > (pose.ok ? 1.5 : 2)) { if (pose.ok) { if (++k >= NM) { K.gagne(cfg.ok); return; } neuf(); K.dit('Bravo ! Un autre toit t’attend.'); } else { pose = null; a = null; } } return; }
        if (!h.act) return; const c = cs(h); if (!c) return; if (!a) { a = c; K.api.sfx.click(); K.dit('Maintenant, appuie sur le coin d’en face.'); return; }
        const r = rect(c), m = r.w * r.h; let bute = false; for (const i of q.ch) { const x = i % C, y = Math.floor(i / C); if (x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h) bute = true; }
        const ok = !bute && arr(m * q.p) === q.but; pose = { ...r, ok, t: 0 }; const s = `${r.h} rangée${r.h > 1 ? 's' : ''} de ${r.w} = ${m} panneau${m > 1 ? 'x' : ''}` + (q.p === 1 ? '' : `, et ${m} × ${n2(q.p)} = ${n2(m * q.p)} kWh`);
        if (ok) { K.ok(`${s}. Exact !`); K.fx.eclat(X0 + (r.x + r.w / 2) * S, Y0 + (r.y + r.h / 2) * S, '#ffd54f', 16); } else K.non(bute ? 'Une cheminée fait de l’ombre : choisis une place libre.' : `${s}. Il ${q.p === 1 ? 'en ' : ''}faut ${n2(q.but)}${q.p === 1 ? '' : ' kWh'}.`);
      },
      bot() { if (pose) return {}; const c = a ? { x: q.x + q.w - 1, y: q.y + q.h - 1 } : q; return { x: X0 + (c.x + 0.5) * S, y: Y0 + (c.y + 0.5) * S, act: true }; },
      draw(ctx) {
        consigne(ctx, q.p === 1 ? `Il faut ${q.but} panneaux.` : `Il faut ${n2(q.but)} kWh par jour. Un panneau en donne ${n2(q.p)}.`); manches(ctx, k, NM);
        rr(ctx, X0 - 12, Y0 - 12, C * S + 24, L * S + 24, 10, '#8d5a45', '#5d3527', 3); for (let y = 0; y < L; y++) for (let x = 0; x < C; x++) rr(ctx, X0 + x * S + 1, Y0 + y * S + 1, S - 2, S - 2, 4, (x + y) % 2 ? '#c9836a' : '#bf7860');
        for (const i of q.ch) { const x = X0 + (i % C) * S, y = Y0 + Math.floor(i / C) * S; rr(ctx, x + 6, y + 5, S - 12, S - 10, 3, '#6d4c41', '#3e2723', 2); circle(ctx, x + S / 2, y + S / 2, 6, '#212121'); }
        const c = cs(hh), r = pose || (a && c ? rect(c) : a ? { ...a, w: 1, h: 1 } : c ? { ...c, w: 1, h: 1 } : null);
        if (r) { for (let y = r.y; y < r.y + r.h; y++) for (let x = r.x; x < r.x + r.w; x++) { const px = X0 + x * S + 2, py = Y0 + y * S + 2; rr(ctx, px, py, S - 4, S - 4, 3, pose ? (pose.ok ? '#1e4fa3' : '#8e3b46') : '#2a62bfcc', '#cfe0ff', 1.5); line(ctx, px + S / 2 - 2, py, px + S / 2 - 2, py + S - 4, '#8fb4ff88', 1); line(ctx, px, py + S / 2 - 2, px + S - 4, py + S / 2 - 2, '#8fb4ff88', 1); }
          if (a) { txt(ctx, r.h, X0 + r.x * S - (r.x ? 16 : -14), Y0 + (r.y + r.h / 2) * S, 24, '#ffeb3b', 'center', '900'); txt(ctx, r.w, X0 + (r.x + r.w / 2) * S, Y0 + (r.y ? r.y * S - 14 : 16), 24, '#ffeb3b', 'center', '900'); } }
      } };
  });
}

// ── Le camion-batterie : une somme exacte ──
export function batteries(cfg) {
  const n = cfg.niv, NM = 3;
  return jeu(cfg, { tech: 'Additions', goal: () => 'Charge le camion avec des batteries : leur total doit être exactement le nombre demandé.',
    how: () => 'Les batteries passent sur le tapis roulant. Appuie sur une batterie pour la charger, et sur une batterie du camion pour la reposer. Quand le compte est bon, appuie sur « Partir ! ».',
    start: () => 'Attrape les batteries qui passent.' }, (K) => {
    const B = { x: 478, y: 332, w: 134, h: 44 }, PAS = 82; let k = 0, q, tapis, camion, dx = 0, part = 0, hh = { x: 0, y: 0 };
    const val = () => (n === 1 ? ent(1, 9) : n === 2 ? un([ent(2, 9) * 5, ent(11, 48)]) : ent(3, 19) * 0.25);
    const neuf = () => { const m = n === 1 ? ent(2, 3) : ent(3, 4); let s; do { s = Array.from({ length: m }, val); } while (n === 2 && s.reduce((a, b) => a + b) % 10); q = { but: arr(s.reduce((a, b) => a + b)), s }; const L = [...s]; while (L.length < 8) L.push(val()); tapis = shuffle(L, hasard).map((v) => ({ v })); camion = []; part = 0; }; neuf();
    const xt = (i) => ((i * PAS + dx) % (8 * PAS)) - 50, xc = (i) => 50 + i * 70, tot = () => arr(camion.reduce((a, b) => a + b.v, 0));
    return {
      icone: '✋',
      update(dt, h) {
        hh = h; if (part) { part += dt; if (part > 1.5) { if (++k >= NM) { K.gagne(cfg.ok); part = 0; return; } neuf(); K.dit('Un autre camion arrive !'); } return; } dx += dt * (n === 1 ? 11 : 30);
        if (!h.act) return;
        for (let i = 0; i < tapis.length; i++) if (tapis[i] && near(h, xt(i), 128, 38)) { if (camion.length >= 5) { K.non('Le camion est plein : repose une batterie.'); return; } camion.push(tapis[i]); tapis[i] = null; K.api.sfx.click(); return; }
        for (let i = 0; i < camion.length; i++) if (near(h, xc(i), 262, 36)) { const b = camion.splice(i, 1)[0]; tapis[tapis.indexOf(null)] = b; K.api.sfx.click(); return; }
        if (sur(h, B)) { if (!camion.length) { K.dit('Le camion est vide !'); return; } const t = tot(), s = camion.map((b) => n2(b.v)).join(' + '); if (t === q.but) { part = 0.01; K.ok(`${s} = ${n2(t)}. En route !`); K.fx.eclat(230, 250, '#66bb6a', 16); } else K.non(`${s} = ${n2(t)}. ${t > q.but ? `C’est ${n2(t - q.but)} de trop.` : `Il manque encore ${n2(q.but - t)}.`}`); }
      },
      bot() { if (part) return {}; const r = [...q.s]; for (const b of camion) { const i = r.indexOf(b.v); if (i < 0) return { x: xc(camion.indexOf(b)), y: 262, act: true, rep: 1 }; r.splice(i, 1); } if (!r.length) return { x: B.x, y: B.y, act: true, rep: 1 }; for (let i = 0; i < 8; i++) if (tapis[i] && r.includes(tapis[i].v) && xt(i) > 10 && xt(i) < 530) return { x: xt(i), y: 128, act: true, rep: 1 }; return {}; },
      draw(ctx) {
        consigne(ctx, `Le camion doit partir avec ${n2(q.but)} kWh.`); manches(ctx, k, NM); rr(ctx, -10, 164, 580, 20, 6, '#455a64'); for (let i = 0; i < 15; i++) circle(ctx, ((i * 42 + dx) % 600) - 15, 174, 6, '#90a4ae');
        const bat = (v, x, y, chaud) => { rr(ctx, x - 13, y - 38, 26, 10, 3, '#546e7a'); rr(ctx, x - 29, y - 30, 58, 62, 9, chaud ? '#81c784' : '#43a047', chaud ? '#fff' : '#1b5e20', 3); rr(ctx, x - 24, y - 14, 48, 30, 6, '#fff'); txt(ctx, n2(v), x, y + 2, 20, '#1b5e20', 'center', '900'); };
        tapis.forEach((b, i) => { if (b) bat(b.v, xt(i), 128, near(hh, xt(i), 128, 38)); });
        const g = part * part * 260; rr(ctx, 6 + g, 214, 380, 92, 10, '#eceff1', '#78909c', 3); rr(ctx, 390 + g, 232, 0.1 + 50, 74, 10, '#1e88e5', '#0d47a1', 3); rr(ctx, 412 + g, 242, 24, 26, 5, '#bbdefb'); for (const x of [60, 320, 412]) { circle(ctx, x + g, 312, 18, '#263238'); circle(ctx, x + g, 312, 8, '#b0bec5'); } camion.forEach((b, i) => bat(b.v, xc(i) + g, 262, !part && near(hh, xc(i), 262, 36)));
        if (n === 1) txt(ctx, `Total : ${tot()}`, 200, 343, 19, '#1f2a44', 'center', '900'); if (!part) bouton(ctx, B, 'Partir !', sur(hh, B));
      } };
  });
}

// ── Le câble : fractions et pourcentages d’une longueur ──
export function cable(cfg) {
  const n = cfg.niv, NM = 4;
  return jeu(cfg, { tech: n === 3 ? 'Pourcentages' : 'Fractions', goal: () => 'Coupe le câble à la bonne longueur : une partie seulement, et pas un mètre de plus.',
    how: () => 'Déplace la scie au-dessus du câble. Le mètre te dit combien tu vas couper. Calcule la longueur demandée, puis appuie pour couper.',
    start: () => 'Place la scie, puis appuie pour couper.' }, (K) => {
    const X0 = 40, W = 480, Y = 200; let k = 0, q, hx = 280, coupe = null, u = 0;
    const NOM = { '1/2': 'la moitié', '1/4': 'le quart', '1/3': 'le tiers', '3/4': 'les trois quarts', '2/3': 'les deux tiers', '2/5': 'les 2/5', '3/5': 'les 3/5', '4/5': 'les 4/5', '1/5': 'un cinquième', '5/6': 'les 5/6', '3/8': 'les 3/8' };
    const neuf = () => {
      if (n === 3 && k % 2 === 0) { const p = un([10, 20, 25, 30, 40, 60, 70, 75, 80, 90]), L = p % 10 ? un([20, 40, 60]) : un([20, 30, 40, 50, 60]); q = { L, r: L * p / 100, t: `${p} % de ${L} m`, aide: p % 10 ? `25 %, c’est le quart : ${L} ÷ 4 = ${L / 4}.` : `10 % de ${L}, c’est ${L} ÷ 10 = ${L / 10}.` }; }
      else { const [a, b] = n === 1 ? un([[1, 2], [1, 2], [1, 4], [1, 3]]) : n === 2 ? un([[3, 4], [2, 3], [1, 5], [2, 5], [3, 5], [1, 4]]) : un([[5, 6], [3, 8], [4, 5], [2, 3], [3, 5]]), m = n === 1 ? ent(2, Math.floor(20 / b)) : ent(4, Math.floor((n === 2 ? 40 : 60) / b)), L = b * m; q = { L, r: a * m, t: `${NOM[`${a}/${b}`]} de ${L} m`, aide: `Partage ${L} en ${b} : ${L} ÷ ${b} = ${m}.${a > 1 ? ` Prends ${a} parts : ${a} × ${m}.` : ''}` }; }
      coupe = null;
    }; neuf();
    const v = () => clamp(Math.round((hx - X0) / W * q.L), 1, q.L - 1), xv = (m) => X0 + m / q.L * W;
    return {
      icone: '🪚',
      update(dt, h) {
        u += dt; if (coupe) { coupe.t += dt; if (coupe.t > (coupe.ok ? 1.5 : 2.6)) { if (coupe.ok) { if (++k >= NM) { K.gagne(cfg.ok); return; } neuf(); K.dit('Câble suivant !'); } else coupe = null; } return; }
        hx = h.x; if (!h.act) return; const m = v(), ok = m === q.r; coupe = { m, ok, t: 0 }; if (ok) { K.ok(`${q.t} = ${m} m. Coupe parfaite !`); K.fx.eclat(xv(m), Y, '#ffd54f', 14); } else K.non(`${m} m, c’est trop ${m > q.r ? 'long' : 'court'}. ${q.aide}`);
      },
      bot() { return coupe ? {} : { x: xv(q.r), y: 150, act: true }; },
      draw(ctx) {
        consigne(ctx, `Coupe ${q.t}.`); manches(ctx, k, NM); const m = coupe ? coupe.m : v(), x = xv(m), e = coupe && coupe.ok ? Math.min(46, coupe.t * 80) : 0;
        rr(ctx, 14, Y + 26, 532, 60, 8, '#ffe082', '#ff8f00', 2); const g = q.L <= 20 ? (n === 1 ? 1 : 5) : 10; for (let i = 0; i <= q.L; i++) { const X = xv(i), gr = i % 5 === 0; line(ctx, X, Y + 26, X, Y + (gr ? 44 : 36), '#5d4037', gr ? 2.5 : 1.2); if (i % g === 0 && (n < 3 || i === 0 || i === q.L)) txt(ctx, i, X, Y + 62, 16, '#5d4037', 'center', '900'); else if (i === q.L) txt(ctx, i, X, Y + 62, 16, '#5d4037', 'center', '900'); }
        const cab = (a, b, dy, c) => { line(ctx, a, Y + dy, b, Y + dy, c, 24); for (const X of [a, b]) circle(ctx, X, Y + dy, 9, '#e08b3a', '#212121', 3); }; cab(X0, x - (coupe ? 2 : 0), -e, '#ff7043'); cab(x + (coupe ? 2 : 0), X0 + W, 0, '#455a64');
        if (!coupe) { line(ctx, x, 92, x, Y + 26, '#c62828', 2, [5, 4]); rr(ctx, x - 7, 118 + Math.sin(u * 5) * 4, 14, 62, 4, '#cfd8dc', '#546e7a', 2); } rr(ctx, clamp(x - 42, 6, 470), 78, 84, 32, 10, '#1f2a44'); txt(ctx, `${m} m`, clamp(x, 48, 512), 95, 20, '#fff', 'center', '900');
        if (n < 3) for (const b of [0]) txt(ctx, 'Le morceau orange part au chantier.', 280, 322, 16, '#37474f', 'center', '700');
      } };
  });
}

// ── La vanne : débit × temps ──
export function vanne(cfg) {
  const n = cfg.niv, NM = 4;
  return jeu(cfg, { tech: 'Tables et durées', goal: () => (n === 1 ? 'Remplis chaque cuve avec la bonne quantité d’eau chaude, coup de pompe après coup de pompe.' : 'Remplis chaque cuve avec la bonne quantité d’eau chaude : ouvre la vanne juste le temps qu’il faut.'),
    how: () => (n === 1 ? 'Chaque coup de pompe verse la même quantité d’eau. Combien de coups faut-il ? Appuie sur la pompe autant de fois qu’il faut, puis appuie sur « C’est bon ! ». Prends tout ton temps.' : 'Combien d’eau coule en une seconde ? Combien en faut-il ? Trouve le nombre de secondes. Garde le bouton appuyé pour ouvrir la vanne, compte les secondes, et lâche au bon moment !'),
    start: () => (n === 1 ? 'Combien de coups de pompe faut-il ?' : 'Calcule d’abord les secondes, puis garde appuyé pour ouvrir.') }, (K) => {
    const PO = { x: 474, y: 196, w: 140, h: 120 }, OK = { x: 474, y: 306, w: 140, h: 50 }; let hh = { x: 0, y: 0 }, coup = 0, k = 0, q, t = 0, ouvert = false, fini = null, pret = false, bip = 0, u = 0;
    const neuf = () => { const s = n === 1 ? ent(2, 6) : ent(3, 9); if (n === 3) { if (k % 2) { const d = un([1.5, 2.5, 3.5, 0.5]); q = { d, f: 0, s, but: arr(d * s) }; } else { const d = ent(6, 12), f = ent(2, 4); q = { d, f, s, but: (d - f) * s }; } } else { const d = n === 1 ? un([2, 5, 10]) : ent(3, 9); q = { d, f: 0, s, but: d * s }; } t = 0; fini = null; ouvert = false; pret = false; bip = 0; }; neuf();
    return {
      icone: '🖐️', relatif: () => n > 1,
      update(dt, h) {
        u += dt; hh = h; coup = Math.max(0, coup - dt); if (fini) { fini.t += dt; if (fini.t > (fini.ok ? 1.7 : 3)) { if (fini.ok) { if (++k >= NM) { K.gagne(cfg.ok); return; } neuf(); K.dit('Cuve suivante !'); } else { t = 0; fini = null; pret = false; bip = 0; } } return; }
        if (n === 1) {
          if (!h.act) return; if (sur(h, PO)) { if (t < 12) { t++; coup = 0.35; K.api.sfx.move(); K.fx.mot(`+ ${q.d} L`, 300, 140, '#0277bd'); } return; } if (!sur(h, OK)) return; if (!t) { K.dit('Appuie d’abord sur la pompe.'); return; }
          const e = t * q.d, ok = t === q.s, l = Array(t).fill(q.d).join(' + '); fini = { ok, s: t, e, t: 0 }; if (ok) { K.ok(`${t > 1 ? l + ' = ' : ''}${e} litres. Pile !`); K.fx.eclat(300, 160, '#4fc3f7', 16); } else K.non(`${t > 1 ? l + ' = ' : ''}${e} litres. Il en faut ${q.but}. On recommence.`); return;
        }
        if (!pret) { pret = !h.hold; return; }
        if (h.hold) { ouvert = true; t += dt; if (Math.floor(t) > bip) { bip = Math.floor(t); K.api.sfx.click(); } if (t < 14) return; } else if (!ouvert) return;
        ouvert = false; if (t < 0.45) { t = 0; bip = 0; K.dit('Garde appuyé : l’eau coule tant que tu ne lâches pas.'); return; }
        const s = Math.max(1, Math.round(t)), e = arr((q.d - q.f) * s), ok = s === q.s; t = s; fini = { ok, s, e, t: 0 }; const c = q.f ? `${s} × (${q.d} − ${q.f})` : `${s} × ${n2(q.d)}`; if (ok) { K.ok(`${c} = ${n2(e)} litres. Pile !`); K.fx.eclat(300, 160, '#4fc3f7', 16); } else K.non(`${s} secondes : ${c} = ${n2(e)} litres. Il en faut ${n2(q.but)}.`);
      },
      bot() { return fini ? {} : n === 1 ? { ...(t < q.s ? PO : OK), act: true, rep: 1 } : { hold: pret && t < q.s - 0.02 }; },
      draw(ctx) {
        consigne(ctx, `Il faut ${n2(q.but)} litres.`); manches(ctx, k, NM);
        rr(ctx, 20, 84, 176, q.f ? 92 : 62, 14, '#fff', '#29b6f6', 3); txt(ctx, `${n === 1 ? 'La pompe' : 'Le robinet'} : ${n2(q.d)} L`, 108, 104, 18, '#0277bd', 'center', '900'); txt(ctx, n === 1 ? 'à chaque coup' : 'par seconde', 108, 128, 15, '#0277bd', 'center', '700'); if (q.f) fit(ctx, `Fuite : ${q.f} L par seconde`, 108, 158, 14, '#c62828', '900', 164);
        line(ctx, 196, 110, 300, 110, '#78909c', 20); line(ctx, 300, 102, 300, 130, '#78909c', 20); if (n > 1) emoji(ctx, ouvert ? '🔓' : '🔒', 246, 84, 26); if (ouvert || coup) line(ctx, 300, 130, 300, 300, '#4fc3f7', 13 + Math.sin(u * 30) * 2);
        // la cuve est opaque : on ne voit le niveau qu’à la fin
        const niv = fini ? clamp(fini.e / q.but, 0, 1.25) : 0, hc = 150; rr(ctx, 224, 150, 152, 176, 12, '#90a4ae', '#455a64', 4); if (fini) { rr(ctx, 232, 158, 136, 160, 8, '#e1f5fe'); const m = Math.min(1, fini.t * 2) * niv * 120; rr(ctx, 232, 318 - Math.min(158, m), 136, Math.min(158, m), 8, '#29b6f6'); line(ctx, 228, 198, 372, 198, '#e53935', 4, [8, 5]); txt(ctx, `${n2(fini.e)} L`, 300, 236, 28, '#01579b', 'center', '900'); } else { txt(ctx, '?', 300, 240, 64, '#cfd8dc', 'center', '900'); } if (q.f) { circle(ctx, 384, 300, 5, '#29b6f6'); if (ouvert) circle(ctx, 392, 300 + (u * 60) % 40, 5, '#29b6f6'); }
        if (n === 1) { const a = sur(hh, PO), y = coup * 60; rr(ctx, 404, 136, 140, 120, 18, a ? '#4fc3f7' : '#81d4fa', a ? '#ff8f00' : '#0277bd', 4); rr(ctx, 456, 186, 36, 52, 6, '#546e7a'); line(ctx, 474, 186, 474, 158 + y, '#cfd8dc', 8); line(ctx, 450, 158 + y, 498, 158 + y, '#c62828', 11); rr(ctx, 416, 92, 116, 36, 12, '#fff'); txt(ctx, `${t} coup${t > 1 ? 's' : ''}`, 474, 111, 22, '#1f2a44', 'center', '900'); bouton(ctx, OK, 'C’est bon !', sur(hh, OK)); return; }
        // le chronomètre
        circle(ctx, 474, 176, 62, '#fff', '#455a64', 5); for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283 - 1.571; line(ctx, 474 + Math.cos(a) * 52, 176 + Math.sin(a) * 52, 474 + Math.cos(a) * 58, 176 + Math.sin(a) * 58, '#90a4ae', 3); } const a = t / 10 * 6.283 - 1.571; line(ctx, 474, 176, 474 + Math.cos(a) * 46, 176 + Math.sin(a) * 46, '#e53935', 5); txt(ctx, Math.floor(t + (fini ? 0.01 : 0)), 474, 206, 32, '#1f2a44', 'center', '900'); txt(ctx, 'secondes', 474, 254, 16, '#37474f', 'center', '800');
        rr(ctx, 402, 282, 144, 50, 16, ouvert ? '#0288d1' : '#ffb300', '#fff', 3); fit(ctx, ouvert ? 'L’eau coule…' : 'Garde appuyé', 474, 308, 17, ouvert ? '#fff' : '#3e2700', '900', 132);
      } };
  });
}

// ── Les éoliennes et les maisons : partager sans dépasser ──
export function quartier(cfg) {
  const n = cfg.niv, NM = 2, COL = ['#1e88e5', '#ef6c00', '#8e24aa'];
  return jeu(cfg, { tech: 'Sommes et limites', goal: () => 'Branche toutes les maisons, sans demander à une éolienne plus qu’elle ne peut donner.',
    how: () => 'Appuie sur une éolienne, puis sur les maisons qu’elle doit éclairer. Additionne les besoins : le total ne doit pas dépasser le nombre de l’éolienne. Quand tout est branché, appuie sur « Allumer ! ».',
    start: () => 'Choisis une éolienne, puis ses maisons.' }, (K) => {
    const B = { x: 480, y: 330, w: 134, h: 44 }; let k = 0, q, sel = 0, fin = null, hh = { x: 0, y: 0 }, u = 0;
    const neuf = () => {
      const E = n === 1 ? 2 : 3, N = n === 1 ? 4 + k : n === 2 ? 6 : 7, val = () => (n === 1 ? ent(2, 8) : n === 2 ? un([ent(2, 9) * 5, ent(11, 39)]) : ent(5, 39) * 0.5), g = Array.from({ length: E }, () => []); for (let i = 0; i < N; i++) g[i < E * 2 && N >= E * 2 ? i % E : ent(0, E - 1)].push(val());
      const M = shuffle(g.flatMap((L, e) => L.map((v) => ({ v, s: e, e: -1 }))), hasard); M.forEach((m, i) => { const c = Math.ceil(N / 2); m.x = i < c ? 330 : 470; m.y = 98 + (i % c) * (c > 3 ? 56 : 70) + (i < c ? 0 : 14); });
      q = { E: g.map((L, i) => ({ cap: arr(L.reduce((a, b) => a + b, 0) + (n === 1 ? ent(0, 1) : n === 2 ? ent(0, 3) : 0)), x: 84, y: 106 + i * (E > 2 ? 88 : 124) })), M }; sel = 0; fin = null;
    }; neuf();
    const tot = (e) => arr(q.M.filter((m) => m.e === e).reduce((a, m) => a + m.v, 0));
    return {
      icone: '🔌',
      update(dt, h) {
        u += dt; hh = h; if (fin) { fin.t += dt; if (fin.t > (fin.ok ? 1.8 : 2.4)) { if (fin.ok) { if (++k >= NM) { K.gagne(cfg.ok); return; } neuf(); K.dit('Un autre quartier !'); } else fin = null; } return; }
        if (!h.act) return; for (let i = 0; i < q.E.length; i++) if (near(h, q.E[i].x, q.E[i].y, 44)) { sel = i; K.api.sfx.click(); return; }
        for (const m of q.M) if (near(h, m.x, m.y, 34)) { m.e = m.e === sel ? -1 : sel; K.api.sfx.click(); return; }
        if (sur(h, B)) { if (q.M.some((m) => m.e < 0)) { K.non('Il reste une maison dans le noir !'); return; } const p = q.E.findIndex((e, i) => tot(i) > e.cap); if (p < 0) { fin = { ok: true, t: 0 }; K.ok('Tout le quartier est allumé, et rien ne saute !'); K.fx.eclat(400, 170, '#fff176', 20); } else { const L = q.M.filter((m) => m.e === p).map((m) => n2(m.v)); fin = { ok: false, p, t: 0 }; K.non(`${L.join(' + ')} = ${n2(tot(p))} : trop pour cette éolienne, qui donne ${n2(q.E[p].cap)}.`); } }
      },
      bot() { if (fin) return {}; for (const m of q.M) if (m.e !== m.s) return sel === m.s ? { x: m.x, y: m.y, act: true, rep: 1 } : { x: q.E[m.s].x, y: q.E[m.s].y, act: true, rep: 1 }; return { x: B.x, y: B.y, act: true, rep: 1 }; },
      draw(ctx) {
        consigne(ctx, 'Éclaire toutes les maisons (en kW).'); manches(ctx, k, NM);
        for (const m of q.M) if (m.e >= 0) { const e = q.E[m.e], x = fin && !fin.ok && fin.p === m.e; ctx.beginPath(); ctx.moveTo(e.x + 40, e.y); const cx = (e.x + m.x + 12) / 2, cy = (e.y + m.y) / 2; ctx.quadraticCurveTo((e.x + 40 + cx) / 2, e.y, cx, cy); ctx.quadraticCurveTo((cx + m.x - 28) / 2, m.y, m.x - 28, m.y); ctx.strokeStyle = x && Math.sin(u * 30) > 0 ? '#e53935' : COL[m.e]; ctx.lineWidth = 6; ctx.stroke(); }
        q.E.forEach((e, i) => { rr(ctx, e.x - 72, e.y - 38, 122, 76, 14, sel === i ? '#fff' : '#ffffffb0', COL[i], sel === i ? 5 : 2); const a = u * 2 + i; line(ctx, e.x - 44, e.y + 28, e.x - 44, e.y - 8, '#90a4ae', 5); for (let j = 0; j < 3; j++) line(ctx, e.x - 44, e.y - 8, e.x - 44 + Math.cos(a + j * 2.094) * 21, e.y - 8 + Math.sin(a + j * 2.094) * 21, '#546e7a', 5); txt(ctx, n2(e.cap), e.x + 12, e.y - 6, 27, COL[i], 'center', '900'); if (n === 1) txt(ctx, `pris : ${tot(i)}`, e.x + 12, e.y + 21, 15, '#37474f', 'center', '800'); else txt(ctx, 'au plus', e.x + 12, e.y + 21, 14, '#37474f', 'center', '700'); });
        for (const m of q.M) { const al = fin && fin.ok, c = near(hh, m.x, m.y, 34); ctx.beginPath(); ctx.moveTo(m.x - 36, m.y - 8); ctx.lineTo(m.x, m.y - 32); ctx.lineTo(m.x + 36, m.y - 8); ctx.closePath(); ctx.fillStyle = m.e >= 0 ? COL[m.e] : '#8d6e63'; ctx.fill(); rr(ctx, m.x - 28, m.y - 10, 56, 34, 4, al ? '#fff59d' : '#eceff1', c ? '#ff8f00' : '#0003', c ? 4 : 1); txt(ctx, n2(m.v), m.x, m.y + 8, 21, '#1f2a44', 'center', '900'); }
        if (!fin) bouton(ctx, B, 'Allumer !', sur(hh, B));
      } };
  });
}

// ── La tournée : additionner des distances, trouver le chemin le plus court ──
export function tournee(cfg) {
  const n = cfg.niv, NM = 2;
  return jeu(cfg, { tech: 'Distances', goal: () => 'Répare toutes les bornes, puis reviens au garage avant que la batterie du camion soit vide.',
    how: () => 'Appuie sur un endroit relié par une route pour y aller. Chaque route a sa longueur. Additionne les kilomètres et cherche le tour le plus court : le chemin le plus joli n’est pas toujours le bon !',
    start: () => 'Compare les routes avant de partir.' }, (K) => {
    const P = [[80, 200], [214, 112], [440, 106], [476, 268], [262, 296]], RAZ = { x: 76, y: 326, w: 136, h: 38 }; let k = 0, q, ici = 0, vu, km, va = null, fin = 0, hh = { x: 0, y: 0 }, u = 0;
    const neuf = () => {
      const N = n === 1 ? [0, 1, 3, 4] : [0, 1, 2, 3, 4], R = n === 1 ? [[0, 1], [1, 3], [3, 4], [4, 0], [1, 4]] : [[0, 1], [1, 2], [2, 3], [3, 4], [4, 0], [1, 4], [2, 4]], but = N.reduce((a, i) => a | 1 << i, 0); let r, best, d2;
      for (let essai = 0; essai < 60; essai++) { // on veut un vrai choix : le premier tour qui vient n’est pas le meilleur
        r = R.map(([a, b]) => ({ a, b, d: n === 1 ? ent(2, 9) : n === 2 ? ent(4, 19) : ent(7, 39) * 0.5 })); best = court(r, but); const tour = r.filter((e) => !(e.a === 1 && e.b === 4) && !(e.a === 2 && e.b === 4)).reduce((s, e) => s + e.d, 0); d2 = tour - best.d; if (d2 >= (n === 1 ? 2 : 3) || essai > 50) break; }
      q = { N, r, but, ch: best.ch, max: arr(best.d + (n === 1 ? 1 : 0)) }; raz();
    };
    const raz = () => { ici = 0; vu = 1; km = []; va = null; fin = 0; };
    function court(r, but) { const D = new Map([['0,1', 0]]), av = new Map(), F = [[0, 0, 1]]; while (F.length) { F.sort((x, y) => x[0] - y[0]); const [d, i, m] = F.shift(), c = `${i},${m}`; if (d > D.get(c)) continue; if (!i && m === but) { const ch = []; let z = c; while (av.has(z)) { ch.unshift(+z.split(',')[0]); z = av.get(z); } return { d, ch }; } for (const e of r) { const j = e.a === i ? e.b : e.b === i ? e.a : -1; if (j < 0) continue; const m2 = m | 1 << j, c2 = `${j},${m2}`, nd = d + e.d; if (nd < (D.get(c2) ?? 1e9)) { D.set(c2, nd); av.set(c2, c); F.push([nd, j, m2]); } } } return { d: 1e9, ch: [] }; }
    const somme = () => arr(km.reduce((a, b) => a + b, 0)); neuf();
    return {
      icone: '👆',
      update(dt, h) {
        u += dt; hh = h; if (fin) { fin += dt; if (fin > 1.8) { if (++k >= NM) { K.gagne(cfg.ok); return; } neuf(); K.dit('Une autre tournée !'); } return; }
        if (va) { va.t += dt / 0.7; if (va.t < 1) return; ici = va.j; km.push(va.d); va = null; const s = somme(), l = km.map(n2).join(' + '); if (s > q.max) { K.non(`${l} = ${n2(s)} km : la batterie ne tient que ${n2(q.max)} km. Essaie un autre chemin.`); raz(); return; } if (!(vu & 1 << ici)) { vu |= 1 << ici; K.api.sfx.good(); K.fx.mot('Réparé !', P[ici][0], P[ici][1] - 30); } if (!ici && vu === q.but) { fin = 0.01; K.ok(`${l} = ${n2(s)} km. Tout est réparé !`); K.fx.eclat(...P[0], '#66bb6a', 18); } return; }
        if (!h.act) return; if (sur(h, RAZ)) { raz(); K.dit('Retour au garage, batterie pleine.'); return; }
        for (const j of q.N) if (j !== ici && near(h, ...P[j], 32)) { const e = q.r.find((e) => (e.a === ici && e.b === j) || (e.b === ici && e.a === j)); if (!e) { K.non('Aucune route directe : passe par un autre endroit.'); return; } va = { i: ici, j, d: e.d, t: 0 }; K.api.sfx.click(); return; }
      },
      bot() { if (va || fin) return {}; const j = q.ch[km.length]; return j === undefined ? {} : { x: P[j][0], y: P[j][1], act: true, rep: 1 }; },
      draw(ctx) {
        consigne(ctx, `Batterie : ${n2(q.max)} km. Répare tout, puis rentre.`); manches(ctx, k, NM);
        for (const e of q.r) { const [ax, ay] = P[e.a], [bx, by] = P[e.b], L = Math.hypot(bx - ax, by - ay); ctx.save(); ctx.translate((ax + bx) / 2, (ay + by) / 2); ctx.rotate(Math.atan2(by - ay, bx - ax)); ctx.relief = 1; rr(ctx, -L / 2, -8, L, 16, 4, '#607d8b'); ctx.restore(); } for (const e of q.r) { const x = (P[e.a][0] + P[e.b][0]) / 2, y = (P[e.a][1] + P[e.b][1]) / 2; rr(ctx, x - 27, y - 15, 54, 30, 10, '#fff', '#607d8b', 2); txt(ctx, n2(e.d), x, y + 1, 20, '#1f2a44', 'center', '900'); }
        for (const j of q.N) { const [x, y] = P[j], c = near(hh, x, y, 32), ok = vu & 1 << j; circle(ctx, x, y, 28, j ? (ok ? '#a5d6a7' : '#ffcc80') : '#90caf9', c ? '#ff8f00' : '#455a64', c ? 5 : 2); emoji(ctx, j ? (ok ? '✅' : '🔧') : '🏠', x, y + 1, 26); }
        const p = va ? [P[va.i][0] + (P[va.j][0] - P[va.i][0]) * va.t, P[va.i][1] + (P[va.j][1] - P[va.i][1]) * va.t] : [P[ici][0], P[ici][1] - 30]; emoji(ctx, '🚚', p[0], p[1], 34);
        bouton(ctx, RAZ, 'Recommencer', sur(hh, RAZ)); const l = km.map(n2).join(' + '); if (l) { rr(ctx, 300, 330, 252, 28, 10, '#ffffffe0'); fit(ctx, n === 1 ? `${l} = ${somme()} km` : `${l} km`, 426, 345, 17, '#1f2a44', '900', 244); }
      } };
  });
}

// ── La salle de pilotage : produire exactement ce que la ville demande ──
export function pilotage(cfg) {
  const n = cfg.niv, NM = 5, C = n === 1 ? [10, 1] : [100, 10, 1], TEMPS = 50;
  return jeu(cfg, { tech: 'Unités, dizaines, centaines', goal: () => 'À chaque heure, produis exactement ce que la ville demande.',
    how: () => (n === 1 ? 'Appuie sur les flèches pour ajouter ou enlever une dizaine ou une unité. Quand la production est égale à la demande, la ville s’allume !' : 'Appuie sur les flèches pour ajouter ou enlever des centaines, des dizaines ou des unités. Lis bien le message : c’est à toi de calculer la nouvelle demande !'),
    start: () => 'Règle la production avec les flèches.' }, (K) => {
    let k = 0, q, D = C.map(() => 0), temps = TEMPS, tenu = 0, noir = 0, base = 0, hh = { x: 0, y: 0 }, u = 0, aide = false; const F = Array.from({ length: 40 }, hasard), X = (i) => 330 + (i - (C.length - 1) / 2) * 74, prod = () => D.reduce((s, d, i) => s + d * C[i], 0);
    const EV = [['Les fours s’allument', 1], ['Le métro arrive', 1], ['Les bureaux ferment', -1], ['Le concert commence', 1], ['Les enfants dorment', -1]];
    const neuf = () => {
      aide = false; if (n === 1) { let b; do { b = ent(12, 59); } while (b === base); base = b; q = { but: b, t: `La ville demande ${b} MW.` }; }
      else if (n === 3 && k % 2 === 0) { const d = ent(310, 890), v = ent(45, 290); base = d - v; q = { but: base, t: `La ville demande ${d} MW. Le vent donne déjà ${v}.`, a: `${d} − ${v} = ${base}` }; }
      else if (!k) { base = ent(120, 480); q = { but: base, t: `La ville demande ${base} MW.` }; }
      else { const [e, s] = un(EV), v = n === 2 ? ent(2, 9) * 10 + un([0, 5]) : ent(26, 190), x = base, b = s < 0 && x - v < 40 ? x + v : x + s * v; q = { but: b, t: `${b > x ? (s > 0 ? e : 'Le concert commence') : e} : ${b > x ? '+' : '−'} ${v} MW.`, a: `${x} ${b > x ? '+' : '−'} ${v} = ${b}` }; base = b; }
      temps = TEMPS; tenu = 0;
    }; neuf();
    const fl = (h) => { for (let i = 0; i < C.length; i++) for (const s of [1, -1]) if (Math.abs(h.x - X(i)) < 32 && Math.abs(h.y - (s > 0 ? 142 : 268)) < 24) return [i, s]; return null; };
    return {
      icone: '👆',
      update(dt, h) {
        u += dt; hh = h; noir = Math.max(0, noir - dt); if (prod() === q.but) { tenu += dt; if (tenu > 0.9) { K.api.sfx.good(); K.fx.eclat(110, 220, '#fff176', 16); if (++k >= NM) { K.gagne(cfg.ok); return; } K.ok(`${q.a || prod() + ' MW'}. La ville brille !`); neuf(); } return; } tenu = 0;
        if (n > 1) temps -= dt; if (temps <= 0) { temps = TEMPS; noir = 1.4; aide = true; K.non(q.a ? `Coup de main : ${q.a}.` : `Regarde chaque chiffre de ${q.but}, un par un.`); }
        if (!h.act) return; const f = fl(h); if (!f) return; const [i, s] = f, v = prod() + s * C[i]; if (v < 0 || v > (n === 1 ? 99 : 999)) return; D = C.map((c, j) => Math.floor(v / c) % 10); K.api.sfx.move();
      },
      bot() { const e = q.but - prod(); if (!e) return {}; for (let i = 0; i < C.length; i++) { const a = Math.floor(q.but / C[i]) % 10, d = a - D[i]; if (d) return { x: X(i), y: d > 0 ? 142 : 268, act: true, rep: 1 }; } return {}; },
      draw(ctx) {
        ctx.fillStyle = '#1a2350'; ctx.fillRect(0, 0, 560, 360); consigne(ctx, aide && q.a ? q.a : q.t); manches(ctx, k, NM); const ok = prod() === q.but, on = noir > 0 ? 0 : ok ? 1 : 0.25 + 0.55 * Math.max(0, 1 - Math.abs(q.but - prod()) / Math.max(20, q.but));
        for (let i = 0; i < 6; i++) { const x = 16 + i * 32, h = 90 + F[i] * 100; rr(ctx, x, 330 - h, 28, h, 4, '#37447a'); for (let j = 0; j < Math.floor(h / 18) - 1; j++) for (let s = 0; s < 2; s++) rr(ctx, x + 4 + s * 12, 338 - h + j * 18, 8, 10, 1, F[(i * 7 + j * 3 + s * 11) % 40] < on ? '#fff176' : '#222b52'); }
        const f = fl(hh); C.forEach((c, i) => { const x = X(i); for (const s of [1, -1]) { const y = s > 0 ? 142 : 268, a = f && f[0] === i && f[1] === s; rr(ctx, x - 32, y - 22, 64, 44, 12, a ? '#ff8f00' : '#ffb300', a ? '#fff' : '#0003', a ? 3 : 1); txt(ctx, `${s > 0 ? '+' : '−'} ${c}`, x, y + 1, 19, '#3e2700', 'center', '900'); } rr(ctx, x - 32, 172, 64, 66, 10, '#0d1b2e', '#3fe08a', 3); txt(ctx, D[i], x, 207, 46, ok ? '#3fe08a' : '#fff', 'center', '900'); });
        txt(ctx, 'MW produits', 330, 312, 17, '#cfd8ff', 'center', '800'); // balance : trop ou pas assez
        const e = clamp((prod() - q.but) / Math.max(30, q.but * 0.5), -1, 1), bx = 506; rr(ctx, bx - 20, 104, 40, 200, 12, '#0d1b2e', '#fff', 2); rr(ctx, bx - 16, 192, 32, 24, 4, '#43a047'); emoji(ctx, ok ? '💡' : '⚡', bx, 204 - e * 82, 28); txt(ctx, 'trop', bx, 90, 14, '#fff', 'center', '800'); txt(ctx, 'pas assez', bx, 320, 14, '#fff', 'center', '800');
        if (n > 1) rr(ctx, 230, 336, 200, 10, 5, '#ffffff30'); if (n > 1) rr(ctx, 230, 336, Math.max(10, 200 * temps / TEMPS), 10, 5, temps < 10 ? '#e53935' : '#ffca28');
      } };
  });
}

// ── Les compteurs : plus grand, plus petit ──
export function compteurs(cfg) {
  const n = cfg.niv, NM = 6;
  return jeu(cfg, { tech: 'Comparer', goal: () => 'Tourne chaque prise du bon côté : elle s’ouvre toujours vers le nombre le plus grand.',
    how: () => 'La prise ressemble à une bouche : elle s’ouvre vers le plus grand nombre, car il a plus d’énergie à donner. Appuie sur la prise pour la tourner, puis sur « Brancher ! ». Rien ne presse.',
    start: () => 'Où est le plus grand nombre ?' }, (K) => {
    const B = { x: 280, y: 326, w: 150, h: 46 }; let k = 0, q, s = [0, 0], i = 0, fin = null, hh = { x: 0, y: 0 }, u = 0;
    const paire = () => { // des nombres qui obligent à regarder le bon chiffre
      if (n === 1) { const a = ent(3, k < 3 ? 80 : 99), c = a % 10 * 10 + Math.floor(a / 10); return [a, k % 2 && c !== a && c > 2 ? c : ent(3, k < 3 ? 80 : 99)]; }
      if (n === 2) { const a = ent(120, 9800); return [a, k % 2 ? a + un([-1, 1]) * un([10, 90, 100, 9]) : ent(120, 9800)]; }
      const a = ent(11, 98) / 10; return [a, arr(k % 2 ? Math.floor(a) + ent(1, 99) / 100 : a + un([-1, 1]) * ent(1, 9) / 100)];
    };
    const neuf = () => { let p; do { p = paire(); if (k >= NM - 2) p.push(paire()[0]); } while (new Set(p).size < p.length); q = p; s = [0, 0]; i = 0; fin = null; }; neuf();
    const NX = () => (q.length === 2 ? [130, 430] : [84, 280, 476]), PX = (j) => (NX()[j] + NX()[j + 1]) / 2, juste = (j) => (q[j] > q[j + 1] ? 1 : -1);
    const phrase = (j) => `${n2(q[j])} est plus ${q[j] > q[j + 1] ? 'grand' : 'petit'} que ${n2(q[j + 1])}`;
    return {
      icone: '👆',
      update(dt, h) {
        u += dt; hh = h; if (fin) { fin.t += dt; if (fin.t > (fin.ok ? 1.5 : 2.8)) { if (!fin.ok) { fin = null; return; } fin = null; if (++i < q.length - 1) { K.dit('Et maintenant, la prise suivante.'); return; } if (++k >= NM) { K.gagne(cfg.ok); return; } neuf(); K.dit('Deux autres compteurs !'); } return; }
        if (!h.act) return; if (Math.abs(h.x - PX(i)) < 48 && Math.abs(h.y - 196) < 52) { s[i] = s[i] === 1 ? -1 : 1; K.api.sfx.move(); return; }
        if (sur(h, B)) { if (!s[i]) { K.dit('Appuie d’abord sur la prise pour la tourner.'); return; } const ok = s[i] === juste(i); fin = { ok, t: 0 }; if (ok) { K.ok(`${phrase(i)}. Le courant passe !`); K.fx.eclat(PX(i), 196, '#fff176', 14); } else K.non(`${phrase(i)}. Ouvre la prise vers ${n2(Math.max(q[i], q[i + 1]))}.`); }
      },
      bot() { return fin ? {} : s[i] === juste(i) ? { x: B.x, y: B.y, act: true, rep: 1 } : { x: PX(i), y: 196, act: true, rep: 1 }; },
      draw(ctx) {
        consigne(ctx, 'La prise s’ouvre vers le plus grand.'); manches(ctx, k, NM); const X = NX(), g = q.length === 2 ? 1 : 0.8;
        X.forEach((x, j) => { const w = 136 * g, a = !fin && (j === i || j === i + 1); rr(ctx, x - w / 2, 132, w, 128, 18, '#eceff1', a ? '#ff8f00' : '#78909c', a ? 5 : 3); rr(ctx, x - w / 2 + 10, 152, w - 20, 62, 8, '#0d1b2e'); fit(ctx, n2(q[j]), x, 184, 38 * g, '#7dffb0', '900', w - 26); emoji(ctx, '⚡', x, 238, 22); });
        for (let j = 0; j < q.length - 1; j++) { const x = PX(j), on = j === i, d = s[j], c = Math.abs(hh.x - x) < 48 && Math.abs(hh.y - 196) < 52 && on; circle(ctx, x, 196, 44 * g, j < i ? '#a5d6a7' : on ? (c ? '#ffe082' : '#fff') : '#ffffff70', on ? '#ff8f00' : '#90a4ae', on ? 4 : 2); if (d) { const m = 19 * g + (on && !fin ? Math.sin(u * 4) * 1.5 : 0); ctx.beginPath(); ctx.moveTo(x - d * m, 196 - 22 * g); ctx.lineTo(x + d * m, 196); ctx.lineTo(x - d * m, 196 + 22 * g); ctx.strokeStyle = fin && !fin.ok && on ? '#e53935' : '#1f2a44'; ctx.lineWidth = 9 * g; ctx.lineCap = ctx.lineJoin = 'round'; ctx.stroke(); ctx.lineCap = 'butt'; ctx.lineJoin = 'miter'; } else txt(ctx, '?', x, 198, 40 * g, on ? '#ff8f00' : '#90a4ae', 'center', '900'); }
        if (!fin) bouton(ctx, B, 'Brancher !', sur(hh, B));
      } };
  });
}
