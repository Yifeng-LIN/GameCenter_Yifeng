// « Moteurs » d’énigmes réutilisables : chaque moteur est un type de jeu (droite de prévision, échantillon,
// risque, seuil d’IA, arbre de décision, robot qui apprend, ADN, quota, sacs de probabilité, brin d’ADN,
// coefficient de sécurité). Chaque énigme les utilise avec SA propre histoire, ses données et ses réponses.
// Toutes les réponses se valident avec un bouton ✅ (jamais automatiquement).
import { H, TXT_MIN } from './encounters.js';


// texte qui tient dans une largeur : on réduit un peu la taille, sinon on coupe en deux lignes
function fitTxt(ctx, str, x, y, size, color, weight, maxW, align = 'center') {
  const font = (sz) => `${weight} ${sz}px Inter, system-ui, sans-serif`;
  let sz = size; ctx.font = font(sz);
  while (ctx.measureText(str).width > maxW && sz > Math.max(TXT_MIN.v, size - 2)) { sz--; ctx.font = font(sz); }
  if (ctx.measureText(str).width <= maxW || !str.includes(' ')) { H.txt(ctx, str, x, y, sz, color, align, weight); return; }
  const words = str.split(' '); let best = 1, bd = 1e9;
  for (let k = 1; k < words.length; k++) { const a = words.slice(0, k).join(' '), b = words.slice(k).join(' '); const d = Math.max(ctx.measureText(a).width, ctx.measureText(b).width); if (d < bd) { bd = d; best = k; } }
  H.txt(ctx, words.slice(0, best).join(' '), x, y - sz * 0.55, sz, color, align, weight); H.txt(ctx, words.slice(best).join(' '), x, y + sz * 0.6, sz, color, align, weight);
}

const fmt1 = (v) => (Math.round(v * 10) / 10).toString().replace('.', ',');

// ── E1 · Droite de prévision (régression linéaire) ──
// cfg: data [[x,y]], xmin,xmax,ymin,ymax, xlab, ylab, unit, kmin,kmax,kstep, px (x à prévoir), opts, answer, tol, ok, win, bg
export function regression(cfg) {
  return { tech: 'Régression linéaire', ...cfg.meta, create(api) {
    const { bg, txt, rr, circle, line, plotter } = H;
    const D = cfg.data, n = D.length;
    const mx = D.reduce((s, d) => s + d[0], 0) / n, my = D.reduce((s, d) => s + d[1], 0) / n;
    let k = cfg.k0, pred = 0, done = false;
    const fk = (v) => v.toFixed(cfg.kstep < 0.1 ? 2 : 1).replace('.', ',');
    const y = (x) => my + k * (x - mx);
    const err = () => D.reduce((s, [x, v]) => s + Math.abs(y(x) - v), 0) / n;
    const best = D.reduce((s, [x, v]) => s + (x - mx) * (v - my), 0) / D.reduce((s, [x]) => s + (x - mx) ** 2, 0);
    const errBest = D.reduce((s, [x, v]) => s + Math.abs(my + best * (x - mx) - v), 0) / n;
    const tol = cfg.tol ?? Math.max(errBest * 1.35, errBest + (cfg.ymax - cfg.ymin) * 0.012);
    return {
      startStatus: 'La droite tourne autour du point du milieu. Rends les pointillés rouges les plus petits possible.',
      _auto() { k = Math.round(best / cfg.kstep) * cfg.kstep; const want = my + best * (cfg.px - mx); pred = cfg.opts.reduce((b, o, i) => (Math.abs(o - want) < Math.abs(cfg.opts[b] - want) ? i : b), 0); this.controls[2].press(); },
      controls: [
        { type: 'slider', label: cfg.klabel, min: cfg.kmin, max: cfg.kmax, step: cfg.kstep, get: () => k, set: (v) => { k = v; api.status(`Erreur moyenne : ${fmt1(err())} ${cfg.unit}. ${err() <= tol ? 'Très bien ajusté ! 👍' : 'Continue à régler.'}`, err() <= tol ? 'ok' : ''); }, fmt: (v) => (v > 0 ? '+' : '') + fk(v) + ' ' + cfg.kunit, disabled: () => done },
        { type: 'choice', label: cfg.qlabel, options: () => cfg.opts.map((o) => o + ' ' + cfg.unit), get: () => pred, set: (v) => { pred = v; }, disabled: () => done },
        { type: 'button', primary: true, label: '✅ Valider', disabled: () => done, press: () => {
          if (err() > tol) { api.sfx.bad(); api.status(`Ta droite est encore loin des points (erreur ${fmt1(err())} ${cfg.unit}). Règle d’abord la pente.`, 'warn'); return; }
          const want = my + best * (cfg.px - mx);
          const near = cfg.opts.reduce((b, o, i) => (Math.abs(o - want) < Math.abs(cfg.opts[b] - want) ? i : b), 0);
          if (pred !== near) { api.sfx.bad(); api.status(`Suis ta droite jusqu’à ${cfg.pxlab} : elle arrive vers ${Math.round(y(cfg.px))} ${cfg.unit}. Choisis la réponse la plus proche.`, 'warn'); return; }
          done = true; api.sfx.good(); api.status(cfg.ok, 'ok'); setTimeout(() => api.win(cfg.win), 1200);
        } },
      ],
      draw(ctx, w, h) {
        bg(ctx, w, h, cfg.bg[0], cfg.bg[1]);
        const P = plotter({ x: 64, y: 20, w: 466, h: 286 }, cfg.xmin, cfg.xmax, cfg.ymin, cfg.ymax);
        const ys = (cfg.ymax - cfg.ymin) / 5;
        for (let v = cfg.ymin; v <= cfg.ymax + 1e-6; v += ys) { line(ctx, P.X(cfg.xmin), P.Y(v), P.X(cfg.xmax), P.Y(v), '#0001', 1); txt(ctx, String(Math.round(v)), 40, P.Y(v), 11, '#456'); }
        const xs = cfg.xstep || 1;
        for (let x = cfg.xmin; x <= cfg.xmax + 1e-6; x += xs) txt(ctx, String(x), P.X(x), 322, 11, '#456');
        txt(ctx, cfg.xlab, 300, 342, 11, '#456'); txt(ctx, cfg.ylab, 64, 10, 11, '#456', 'left', '800');
        rr(ctx, P.X(cfg.px) - 10, 20, 20, 286, 6, '#ffab9133');
        line(ctx, P.X(cfg.xmin), P.Y(y(cfg.xmin)), P.X(cfg.xmax), P.Y(y(cfg.xmax)), '#0277bd', 3);
        D.forEach(([x, v]) => { line(ctx, P.X(x), P.Y(v), P.X(x), P.Y(y(x)), '#e53935', 2, [4, 3]); circle(ctx, P.X(x), P.Y(v), 7, '#fff', '#ff7043', 3); });
        const py = Math.max(cfg.ymin, Math.min(cfg.ymax, y(cfg.px)));
        circle(ctx, P.X(cfg.px), P.Y(py), 7, '#0277bd');
        txt(ctx, `${cfg.pxlab} → ${Math.round(y(cfg.px))} ${cfg.unit}`, P.X(cfg.px) - 12, P.Y(py) - 14, 12, '#01579b', 'right', '900');
      },
    };
  } };
}

// ── E2 · Estimer avec un échantillon au hasard ──
// cfg: N, K (nombre de « oui »), seed, item (emoji), yes, no, yesName, noName, opts, min, ok, win, bg
export function sample(cfg) {
  return { tech: 'Probabilités', ...cfg.meta, create(api) {
    const { bg, txt, rr, emoji, rng } = H;
    const r = rng(cfg.seed); const N = cfg.N;
    const yes = []; for (let i = 0; i < N; i++) yes.push(i < cfg.K);
    for (let i = N - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [yes[i], yes[j]] = [yes[j], yes[i]]; }
    const seen = new Set(); let size = 1, ans = 0, done = false;
    const SIZES = [1, 5, 10];
    const nYes = () => [...seen].filter((i) => yes[i]).length;
    const truth = cfg.opts.reduce((b, o, i) => (Math.abs(o - cfg.K) < Math.abs(cfg.opts[b] - cfg.K) ? i : b), 0);
    return {
      startStatus: `Choisis combien de ${cfg.items} examiner d’un coup, puis appuie sur « 🔍 Examiner ».`,
      _auto() { size = 2; while (seen.size < cfg.min) this.controls[1].press(); ans = truth; this.controls[3].press(); },
      controls: [
        { type: 'choice', label: 'À examiner d’un coup', options: () => SIZES.map((s) => String(s)), get: () => size, set: (v) => { size = v; }, disabled: () => done },
        { type: 'button', label: '🔍 Examiner au hasard', disabled: () => done, press: () => {
          let k = SIZES[size]; while (k > 0 && seen.size < N) { const i = Math.floor(r() * N); if (!seen.has(i)) { seen.add(i); k--; } }
          api.sfx.click(); const s = nYes(), n = seen.size, pc = Math.round(s / n * 100);
          api.status(`${n} examinés : ${s} ${cfg.yesName}, c’est ${pc} %. ${n < cfg.min ? 'Encore un peu : avec peu d’exemples, le hasard peut te tromper.' : `Si c’est pareil partout : ${pc} % de ${N} ≈ ${Math.round(pc * N / 100)}.`}`, '');
        } },
        { type: 'choice', label: cfg.qlabel, options: () => cfg.opts.map((o) => o + ' ' + cfg.yesName), get: () => ans, set: (v) => { ans = v; }, disabled: () => done },
        { type: 'button', primary: true, label: '✅ Valider mon estimation', disabled: () => done, press: () => {
          if (seen.size < cfg.min) { api.sfx.bad(); api.status(`Tu n’en as examiné que ${seen.size}. Examines-en au moins ${cfg.min} pour une estimation sérieuse.`, 'warn'); return; }
          const est = nYes() / seen.size * N, nearEst = cfg.opts.reduce((b, o, i) => (Math.abs(o - est) < Math.abs(cfg.opts[b] - est) ? i : b), 0);
          if (ans === truth || ans === nearEst) { done = true; api.sfx.good(); api.status(`${ans === truth ? cfg.ok : 'Bonne estimation d’après ton échantillon ! En vérité : ' + cfg.ok.replace(/^Exact ! /, '')} Ton échantillon disait environ ${Math.round(nYes() / seen.size * N)} : une estimation n’est jamais pile juste, mais elle est proche.`, 'ok'); setTimeout(() => api.win(cfg.win), 1200); }
          else { api.sfx.bad(); const pc = Math.round(nYes() / seen.size * 100); api.status(`Dans ton échantillon : ${pc} %. Calcule ${pc} % de ${N} et choisis le nombre le plus proche.`, 'warn'); }
        } },
      ],
      draw(ctx, w, h) {
        bg(ctx, w, h, cfg.bg[0], cfg.bg[1]);
        const cols = 20, cs = 370 / cols;
        for (let i = 0; i < N; i++) {
          const x = 18 + (i % cols) * cs, y = 26 + Math.floor(i / cols) * cs * 1.05;
          if (seen.has(i)) emoji(ctx, yes[i] ? cfg.yes : cfg.no, x, y, cs * 0.8);
          else { ctx.globalAlpha = 0.35; emoji(ctx, cfg.item, x, y, cs * 0.7); ctx.globalAlpha = 1; }
        }
        const n = seen.size, sk = nYes();
        rr(ctx, 400, 20, 150, 300, 14, '#ffffffd8', '#0002', 1);
        txt(ctx, 'Ton échantillon', 475, 40, 14, '#335', 'center', '800');
        txt(ctx, `${n} examinés`, 475, 68, 14, '#333');
        txt(ctx, `${cfg.yes} ${sk} ${cfg.yesName}`, 475, 96, 13, '#a04000', 'center', '700');
        txt(ctx, `${cfg.no} ${n - sk} ${cfg.noName}`, 475, 120, 13, '#2e7d32', 'center', '700');
        if (n) {
          const p = sk / n;
          ctx.fillStyle = '#a5d6a7'; ctx.beginPath(); ctx.moveTo(475, 190); ctx.arc(475, 190, 40, 0, 7); ctx.fill();
          ctx.fillStyle = '#ff8a65'; ctx.beginPath(); ctx.moveTo(475, 190); ctx.arc(475, 190, 40, -Math.PI / 2, -Math.PI / 2 + p * Math.PI * 2); ctx.fill();
          txt(ctx, `${Math.round(p * 100)} %`, 475, 248, 16, '#7a2b00', 'center', '900');
          txt(ctx, `→ ${Math.round(p * 100)} % de ${N}`, 475, 274, 12, '#555');
          txt(ctx, `≈ ${Math.round(p * N)}`, 475, 298, 15, '#333', 'center', '800');
        }
        txt(ctx, `Pâles = pas encore examinés · il y en a ${N} en tout`, 200, 342, 11, '#556');
      },
    };
  } };
}

// ── E3 · Risque = probabilité × gravité : choisir où mettre ses moyens ──
// cfg: zones [{e,n,p,g,why}], pick (nb), tool {e, name, verb}, ok, win, bg
export function risk(cfg) {
  return { tech: 'Risque et sécurité', ...cfg.meta, create(api) {
    const { bg, txt, rr, emoji } = H;
    const Z = cfg.zones, R = (z) => z.p * z.g;
    const sorted = Z.map((z, i) => i).sort((a, b) => R(Z[b]) - R(Z[a]));
    const thr = R(Z[sorted[cfg.pick - 1]]);
    const PR = ['', 'rare (1)', 'parfois (2)', 'souvent (3)'], GR = ['', 'pas grave (1)', 'grave (2)', 'très grave (3)'];
    let sel = 0, done = false, show = false; const placed = new Set();
    return {
      startStatus: 'Lis la probabilité et la gravité de chaque endroit. Risque = probabilité × gravité.',
      _auto() { placed.clear(); sorted.slice(0, cfg.pick).forEach((i) => placed.add(i)); this.controls[3].press(); },
      controls: [
        { type: 'choice', label: 'Endroit', options: () => Z.map((z) => z.e + ' ' + z.n), get: () => sel, set: (v) => { sel = v; }, disabled: () => done },
        { type: 'button', label: `${cfg.tool.e} ${cfg.tool.verb}`, disabled: () => done, press: () => {
          if (placed.has(sel)) placed.delete(sel);
          else { if (placed.size >= cfg.pick) { api.sfx.bad(); api.status(`Tu n’as que ${cfg.pick} ${cfg.tool.name}. Enlèves-en un(e) d’abord.`, 'warn'); return; } placed.add(sel); }
          api.sfx.click(); api.status(`${cfg.tool.e} placés : ${[...placed].map((i) => Z[i].n).join(', ') || 'aucun'}.`, '');
        } },
        { type: 'button', label: '🧮 Montrer / cacher les calculs', disabled: () => done, press: () => { show = !show; } },
        { type: 'button', primary: true, label: '✅ Valider', disabled: () => done, press: () => {
          if (placed.size < cfg.pick) { api.sfx.bad(); api.status(`Place tes ${cfg.pick} ${cfg.tool.name} avant de valider.`, 'warn'); return; }
          show = true;
          const bad = [...placed].find((i) => R(Z[i]) < thr);
          if (bad === undefined) { done = true; api.sfx.good(); api.status(cfg.ok, 'ok'); setTimeout(() => api.win(cfg.win), 1200); }
          else { api.sfx.bad(); const b = Z[bad]; api.status(`${b.e} ${b.n} : ${b.p} × ${b.g} = ${R(b)}. Un autre endroit a un risque plus grand. Regarde les calculs !`, 'warn'); }
        } },
      ],
      draw(ctx, w, h) {
        bg(ctx, w, h, cfg.bg[0], cfg.bg[1]);
        const cols = Z.length > 6 ? 4 : 3, cw = 540 / cols, ch = Z.length > cols ? 165 : 300;
        Z.forEach((z, i) => {
          const x = 12 + (i % cols) * cw, y = 12 + Math.floor(i / cols) * (ch + 6);
          rr(ctx, x, y, cw - 8, ch, 14, placed.has(i) ? '#fff3c4' : '#ffffffd0', i === sel ? '#ff7043' : '#0002', i === sel ? 4 : 1);
          const c = x + (cw - 8) / 2;
          emoji(ctx, z.e, x + 26, y + 30, 26); if (placed.has(i)) emoji(ctx, cfg.tool.e, x + cw - 34, y + 28, 24);
          fitTxt(ctx, z.n, c, y + 64, 12, '#333', '900', cw - 18);
          txt(ctx, '🎲 ' + PR[z.p], c, y + 86, 10, '#bf360c', 'center', '700');
          txt(ctx, '💔 ' + GR[z.g], c, y + 104, 10, '#6a1b9a', 'center', '700');
          fitTxt(ctx, z.why, c, y + 124, 9, '#666', '600', cw - 18);
          if (show) { rr(ctx, c - 46, y + 134, 92, 20, 10, R(z) >= 6 ? '#e53935' : R(z) >= 3 ? '#ffa000' : '#66bb6a'); txt(ctx, `${z.p} × ${z.g} = ${R(z)}`, c, y + 144, 12, '#fff', 'center', '900'); }
        });
      },
    };
  } };
}

// ── E4 · Régler le seuil d’une IA (compromis ratés / fausses alertes) ──
// cfg: items [{e, pos(bool), s}], posName, negName, maxFA, ok, win, bg, alertName
export function threshold(cfg) {
  return { tech: 'Réseau de neurones', ...cfg.meta, create(api) {
    const { bg, txt, rr, emoji } = H;
    const P = cfg.items; let th = 96, done = false;
    const st = () => ({ missed: P.filter((p) => p.pos && p.s < th).length, fa: P.filter((p) => !p.pos && p.s >= th).length });
    return {
      startStatus: `Au-dessus du seuil = ${cfg.alertName} 🚨. En dessous = rien. Bouge le seuil.`,
      _auto() { for (let v = 100; v >= 0; v -= 2) { th = v; const s = st(); if (!s.missed && s.fa <= cfg.maxFA) break; } this.controls[1].press(); },
      controls: [
        { type: 'slider', label: `Seuil d’alerte (${cfg.scoreName})`, min: 0, max: 100, step: 2, get: () => th, set: (v) => { th = v; const s = st(); api.status(`Seuil ${th} : ${s.missed} ${cfg.posName} raté(s), ${s.fa} fausse(s) alerte(s).`, ''); }, fmt: (v) => String(v), disabled: () => done },
        { type: 'button', primary: true, label: '✅ Valider le seuil', disabled: () => done, press: () => {
          const s = st();
          if (s.missed) { api.sfx.bad(); api.status(`Attention : ${s.missed} ${cfg.posName} passent sans alerte ! ${cfg.missMsg} Baisse le seuil.`, 'warn'); return; }
          if (s.fa > cfg.maxFA) { api.sfx.bad(); api.status(`${s.fa} fausses alertes : ${cfg.faMsg} Monte un peu le seuil.`, 'warn'); return; }
          done = true; api.sfx.good(); api.status(cfg.ok, 'ok'); setTimeout(() => api.win(cfg.win), 1200);
        } },
      ],
      draw(ctx, w, h) {
        bg(ctx, w, h, cfg.bg[0], cfg.bg[1]);
        const X = (v) => 30 + v * 5;
        rr(ctx, X(0), 150, 500, 10, 5, '#cfd8dc'); rr(ctx, X(th), 150, X(100) - X(th), 10, 5, '#ef5350');
        for (let v = 0; v <= 100; v += 20) txt(ctx, String(v), X(v), 176, 11, '#667');
        ctx.fillStyle = '#c62828'; ctx.fillRect(X(th) - 1.5, 60, 3, 140); txt(ctx, `seuil ${th}`, X(th), 52, 12, '#c62828', 'center', '900');
        let a = 0, b = 0;
        P.forEach((p) => {
          const alert = p.s >= th, y = p.pos ? 100 + (a++ % 2) * 24 - 10 : 222 + (b++ % 3) * 26;
          const bad = (p.pos && !alert) || (!p.pos && alert);
          rr(ctx, X(p.s) - 15, y - 15, 30, 30, 8, bad ? '#ffcdd2' : '#ffffff', bad ? '#e53935' : '#0002', bad ? 2 : 1);
          emoji(ctx, p.e, X(p.s), y, 19); if (alert) emoji(ctx, '🚨', X(p.s) + 14, y - 14, 11);
        });
        txt(ctx, cfg.posTitle, 30, 78, 12, '#37474f', 'left', '800'); txt(ctx, cfg.negTitle.replace(/ \(.*/, ''), 530, 214, 12, '#37474f', 'right', '800');
        const s = st();
        rr(ctx, 30, 310, 500, 38, 12, '#ffffffd0', '#0002', 1);
        txt(ctx, `ratés : ${s.missed}`, 150, 329, 15, s.missed ? '#c62828' : '#2e7d32', 'center', '900');
        txt(ctx, `fausses alertes : ${s.fa} (max ${cfg.maxFA})`, 390, 329, 15, s.fa > cfg.maxFA ? '#c62828' : '#2e7d32', 'center', '900');
      },
    };
  } };
}

// ── E5 · Arbre de décision à 2 questions ──
// cfg: things [{e,n, ...features}], Q [{k,q,vals,lab}], ok, win, bg
export function tree2(cfg) {
  return { tech: 'Arbre de décision', ...cfg.meta, create(api) {
    const { bg, txt, rr, emoji } = H;
    const A = cfg.things, Q = cfg.Q;
    let q1 = 0, q2 = 1, done = false, tested = false, tt = null;
    const leaves = () => {
      const out = [];
      for (const v of Q[q1].vals) {
        const grp = A.filter((a) => a[Q[q1].k] === v); if (!grp.length) continue;
        if (grp.length === 1 || q2 === q1) { out.push({ v, grp }); continue; }
        for (const v2 of Q[q2].vals) { const g2 = grp.filter((a) => a[Q[q2].k] === v2); if (g2.length) out.push({ v, v2, grp: g2 }); }
      }
      return out;
    };
    return {
      startStatus: 'Regarde le tableau, choisis 2 questions, puis teste ton arbre.',
      _auto() { for (let a = 0; a < Q.length && !done; a++) for (let b = 0; b < Q.length && !done; b++) { q1 = a; q2 = b; this.controls[2].press(); } },
      controls: [
        { type: 'choice', label: '1re question', options: () => Q.map((x) => x.q), get: () => q1, set: (v) => { q1 = v; tested = false; }, disabled: () => done },
        { type: 'choice', label: '2e question (si besoin)', options: () => Q.map((x) => x.q), get: () => q2, set: (v) => { q2 = v; tested = false; }, disabled: () => done },
        { type: 'button', primary: true, label: '✅ Tester mon arbre', disabled: () => done, press: () => {
          tested = true; clearTimeout(tt); tt = setTimeout(() => { if (!done) tested = false; }, 6000);
          if (q1 === q2) { api.sfx.bad(); api.status('Tu as choisi deux fois la même question : la 2e ne sépare plus rien !', 'warn'); return; }
          const mixed = leaves().filter((l) => l.grp.length > 1);
          if (mixed.length) {
            api.sfx.bad();
            const g = mixed[0].grp; const fix2 = mixed.length === 1 && Q.some((qq, k) => k !== q1 && new Set(g.map((a) => a[qq.k])).size === g.length);
            api.status(`Raté : ${mixed.map((l) => l.grp.map((a) => a.n).join(' et ')).join(', puis ')} restent ensemble. ${fix2 ? 'Ta 1re question est bonne, change la 2e : qu’est-ce qui est différent entre eux dans le tableau ?' : 'Change la 1re question : il faut qu’UNE seule 2e question puisse finir le travail.'}`, 'warn');
            return;
          }
          done = true; api.sfx.good(); api.status(`Bravo ! « ${Q[q1].q} » puis « ${Q[q2].q} » : chaque feuille a un seul ${cfg.thing}. ${cfg.ok}`, 'ok'); setTimeout(() => api.win(cfg.win), 1200);
        } },
      ],
      draw(ctx, w, h) {
        bg(ctx, w, h, cfg.bg[0], cfg.bg[1]);
        rr(ctx, 8, 8, 272, 30 + A.length * 32, 12, '#ffffffd8', '#0002', 1);
        txt(ctx, cfg.thingTitle, 48, 24, 10, '#555', 'center', '800');
        Q.forEach((q, k) => txt(ctx, q.short, 134 + k * 54, 24, 10, '#555', 'center', '800'));
        A.forEach((a, i) => { const y = 52 + i * 32; emoji(ctx, a.e, 23, y, 20); fitTxt(ctx, a.n.replace('Poisson-', 'P.-'), 38, y, 10, '#333', '700', 72, 'left'); Q.forEach((q, k) => txt(ctx, String(q.lab(a[q.k])), 134 + k * 54, y, 11, '#333', 'center', '700')); });
        const L = leaves();
        rr(ctx, 296, 8, 256, 40, 12, '#5d4037'); txt(ctx, '❓ ' + Q[q1].q, 424, 28, 12, '#fff', 'center', '800');
        const top = Q[q1].vals.filter((v) => A.some((a) => a[Q[q1].k] === v));
        // toutes les feuilles sont réparties régulièrement sur la largeur : jamais de chevauchement
        const order = []; top.forEach((v) => L.filter((l) => l.v === v).forEach((l) => order.push(l)));
        const sp = 252 / Math.max(1, order.length), bw = Math.min(54, sp - 4), LX = (l) => 298 + (order.indexOf(l) + 0.5) * sp;
        top.forEach((v) => {
          const mine = L.filter((l) => l.v === v);
          const bx = mine.length ? mine.reduce((s2, l) => s2 + LX(l), 0) / mine.length : 424;
          ctx.strokeStyle = '#8d6e63'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(424, 48); ctx.lineTo(bx, 116); ctx.stroke();
          txt(ctx, String(Q[q1].lab(v)), bx, 104, 10, '#5d4037', 'center', '800');
          if (mine.length && mine[0].v2 !== undefined) { const w2 = Math.max(56, Math.min(120, sp * mine.length - 6)); rr(ctx, bx - w2 / 2, 118, w2, 22, 9, '#795548'); txt(ctx, '❓ ' + Q[q2].short, bx, 129, 10, '#fff', 'center', '800'); }
          mine.forEach((l) => {
            const lx = LX(l);
            const ok = l.grp.length === 1, ly = l.v2 !== undefined ? 250 : 180;
            if (l.v2 !== undefined) { ctx.strokeStyle = '#bcaaa4'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(bx, 140); ctx.lineTo(lx, ly - 28); ctx.stroke(); txt(ctx, String(Q[q2].lab(l.v2)), lx, ly - 38, 9, '#6d4c41', 'center', '700'); }
            rr(ctx, lx - bw / 2, ly - 24, bw, 52, 11, !tested ? '#f5f5f5' : ok ? '#e8f5e9' : '#ffebee', !tested ? '#9e9e9e' : ok ? '#43a047' : '#e53935', 2);
            txt(ctx, tested ? l.grp.map((a) => a.e).join('') : '❔', lx, ly - 4, tested && l.grp.length > 2 ? 12 : 17);
            txt(ctx, !tested ? 'à tester' : ok ? '✓ seul' : '✗ mêlés', lx, ly + 18, 9, !tested ? '#757575' : ok ? '#2e7d32' : '#c62828', 'center', '800');
          });
        });
        txt(ctx, 'Le bout d’une branche = une « feuille ».', 424, 330, 10, '#555', 'center', '700'); txt(ctx, 'Chaque feuille doit garder UN seul ' + cfg.thing + '.', 424, 346, 10, '#555', 'center', '700');
      },
    };
  } };
}

// ── E6 · Un robot apprend en essayant (explorer / exploiter) ──
// cfg: arms [{n, mean}], sd, seed, unit, verb, min, perArm, ok, win, bg, robot
export function bandit(cfg) {
  return { tech: 'Apprentissage par renforcement', ...cfg.meta, create(api) {
    const { bg, txt, rr, emoji, rng, gauss } = H;
    const r = rng(cfg.seed), A = cfg.arms, got = A.map(() => []);
    let sel = 0, ans = 0, done = false, last = -1;
    const avg = (i) => (got[i].length ? got[i].reduce((a, b) => a + b, 0) / got[i].length : null);
    const n = () => got.reduce((s, g) => s + g.length, 0);
    return {
      startStatus: `Le robot ne sait rien. Essaie chaque choix plusieurs fois !`,
      _auto() { for (let k = 0; k < 400; k++) { const order = A.map((a, i) => i).sort((a, b) => (avg(b) ?? 1e9) - (avg(a) ?? 1e9)); const lack = got.findIndex((g) => g.length < cfg.perArm); if (lack >= 0) sel = lack; else if (n() < cfg.min || avg(order[0]) - avg(order[1]) < cfg.gap) sel = order[k % 2]; else { ans = order[0]; break; } this.controls[1].press(); } this.controls[3].press(); },
      controls: [
        { type: 'choice', label: cfg.chooseLabel, options: () => A.map((a) => a.n), get: () => sel, set: (v) => { sel = v; }, disabled: () => done },
        { type: 'button', label: cfg.verb, disabled: () => done, press: () => {
          const v = Math.max(0, Math.round(A[sel].mean + gauss(r) * cfg.sd)); got[sel].push(v); last = sel; api.sfx.click();
          api.status(`${A[sel].n} : ${v} ${cfg.unit}. Moyenne ici : ${fmt1(avg(sel))} ${cfg.unit} (${got[sel].length} essai(s)).`, '');
        } },
        { type: 'choice', label: 'Le meilleur choix est…', options: () => A.map((a) => a.n), get: () => ans, set: (v) => { ans = v; }, disabled: () => done },
        { type: 'button', primary: true, label: '✅ C’est le meilleur', disabled: () => done, press: () => {
          if (n() < cfg.min) { api.sfx.bad(); api.status(`Seulement ${n()} essais : c’est trop peu. Fais-en au moins ${cfg.min}.`, 'warn'); return; }
          if (got.some((g) => g.length < cfg.perArm)) { api.sfx.bad(); api.status(`Essaie chaque choix au moins ${cfg.perArm} fois : un choix peu essayé peut cacher une surprise !`, 'warn'); return; }
          const order = A.map((a, i) => i).sort((a, b) => avg(b) - avg(a));
          if (avg(order[0]) - avg(order[1]) < cfg.gap) { api.sfx.bad(); api.status(`${A[order[0]].n} et ${A[order[1]].n} sont trop proches pour être sûr : essaie-les encore un peu.`, 'warn'); return; }
          if (ans !== order[0]) { api.sfx.bad(); api.status(`Regarde les moyennes : ${A[ans].n} fait ${fmt1(avg(ans))} ${cfg.unit} en moyenne. Un autre choix fait mieux.`, 'warn'); return; }
          done = true; api.sfx.good(); api.status(`Oui ! ${A[ans].n} donne environ ${Math.round(avg(ans))} ${cfg.unit}. ${cfg.ok}`, 'ok'); setTimeout(() => api.win(cfg.win), 1200);
        } },
      ],
      draw(ctx, w, h, t) {
        bg(ctx, w, h, cfg.bg[0], cfg.bg[1]);
        const cw = 540 / A.length;
        A.forEach((a, i) => {
          const x = 12 + i * cw;
          rr(ctx, x, 14, cw - 10, 240, 14, i === sel ? '#ffffff40' : '#ffffff1c', i === sel ? '#ffeb3b' : '#ffffff50', i === sel ? 3 : 1);
          txt(ctx, a.n, x + (cw - 10) / 2, 34, 13, '#fff', 'center', '900');
          got[i].slice(-12).forEach((v, j) => { rr(ctx, x + 8 + (j % 6) * ((cw - 26) / 6), 60 + Math.floor(j / 6) * 58, (cw - 40) / 6, Math.max(3, v * cfg.barK), 4, '#80deea'); txt(ctx, String(v), x + 8 + (j % 6) * ((cw - 26) / 6) + (cw - 40) / 12, 54 + Math.floor(j / 6) * 58, 9, '#e0f7fa'); });
          const m = avg(i); rr(ctx, x + 8, 196, cw - 26, 46, 10, '#00000040');
          txt(ctx, m === null ? 'pas essayé' : `moyenne ${fmt1(m)}`, x + (cw - 10) / 2, 211, 12, '#fff', 'center', '800');
          txt(ctx, `${got[i].length} essai(s)`, x + (cw - 10) / 2, 230, 10, '#b3e5fc');
          if (last === i) emoji(ctx, cfg.robot, x + cw - 30, 34 + Math.sin(t * 3) * 3, 18);
        });
        rr(ctx, 12, 268, 530, 70, 12, '#00000040');
        txt(ctx, `Essais : ${n()} (au moins ${cfg.min}, et ${cfg.perArm} par choix)`, 277, 290, 13, '#fff', 'center', '700');
        txt(ctx, 'Un seul essai peut être de la chance : fie-toi aux moyennes.', 277, 316, 12, '#b3e5fc');
      },
    };
  } };
}

// ── E7 · Comparer de l’ADN lettre par lettre ──
// cfg: sample, lib [{e,n,s}], answer, ok, win, bg, sampleName
export function dnaMatch(cfg) {
  return { tech: 'ADN', ...cfg.meta, create(api) {
    const { bg, txt, rr, emoji } = H;
    const S = cfg.sample, LIB = cfg.lib; let sel = 0, ans = 0, done = false; const cmp = new Set();
    const score = (i) => [...LIB[i].s].filter((c, k) => c === S[k]).length;
    const best = LIB.map((a, i) => i).sort((a, b) => score(b) - score(a))[0];
    return {
      startStatus: 'Choisis un candidat et compare son ADN, lettre par lettre.',
      _auto() { LIB.forEach((a, i) => { sel = i; this.controls[1].press(); }); ans = best; this.controls[3].press(); },
      controls: [
        { type: 'choice', label: 'Candidat', options: () => LIB.map((a) => a.e + ' ' + a.n), get: () => sel, set: (v) => { sel = v; }, disabled: () => done },
        { type: 'button', label: '🔬 Comparer', disabled: () => done, press: () => { cmp.add(sel); api.sfx.click(); api.status(`${LIB[sel].n} : ${score(sel)} lettres identiques sur ${S.length}.`, ''); } },
        { type: 'choice', label: cfg.qlabel, options: () => LIB.map((a) => a.e + ' ' + a.n), get: () => ans, set: (v) => { ans = v; }, disabled: () => done },
        { type: 'button', primary: true, label: '✅ C’est lui !', disabled: () => done, press: () => {
          if (cmp.size < LIB.length) { api.sfx.bad(); api.status(`Compare d’abord les ${LIB.length} candidats : un scientifique vérifie tout avant de conclure.`, 'warn'); return; }
          if (ans !== best) { api.sfx.bad(); api.status(`${LIB[ans].n} : ${score(ans)} lettres sur ${S.length}. Un autre ressemble encore plus !`, 'warn'); return; }
          done = true; api.sfx.good(); api.status(`Oui ! ${score(best)} lettres sur ${S.length} : c’est ${LIB[best].n}. ${cfg.ok}`, 'ok'); setTimeout(() => api.win(cfg.win), 1200);
        } },
      ],
      draw(ctx, w, h) {
        bg(ctx, w, h, cfg.bg[0], cfg.bg[1]);
        const COL = { A: '#ef5350', T: '#42a5f5', C: '#66bb6a', G: '#ffca28' }, cs = Math.min(32, 390 / S.length);
        const row = (s, y, ref) => [...s].forEach((c, k) => { const x = 150 + k * cs; const same = !ref || c === ref[k]; rr(ctx, x, y, cs - 4, 28, 6, same ? COL[c] : '#9e9e9e', ref && !same ? '#c62828' : '#0002', ref && !same ? 3 : 1); txt(ctx, c, x + (cs - 4) / 2, y + 15, 14, '#fff', 'center', '900'); });
        emoji(ctx, cfg.sampleIcon, 36, 38, 24); txt(ctx, cfg.sampleName, 96, 38, 11, '#333', 'center', '800');
        row(S, 24, null);
        LIB.forEach((a, i) => {
          const y = 86 + i * 62;
          rr(ctx, 8, y - 8, 548, 52, 10, i === sel ? '#fff9c4' : '#ffffffaa', i === sel ? '#f9a825' : '#0001', i === sel ? 2 : 1);
          emoji(ctx, a.e, 30, y + 18, 20); fitTxt(ctx, a.n, 46, y + 18, 11, '#333', '800', 104, 'left');
          if (cmp.has(i)) { row(a.s, y + 4, S); txt(ctx, `${score(i)}/${S.length}`, 548, y + 18, 12, '#333', 'right', '900'); }
          else txt(ctx, '… pas encore comparé', 320, y + 18, 12, '#888');
        });
        txt(ctx, 'Gris avec bord rouge = lettre différente', 282, 345, 11, '#555');
      },
    };
  } };
}

// ── E8 · Prélever sans épuiser (quota + hasard + marge) ──
// cfg: start, growth, badP, danger, need, min,max,step, q0, seed, unit, ok, win, bg
export function quota(cfg) {
  return { tech: 'Risque et sécurité', ...cfg.meta, create(api) {
    const { bg, txt, rr, line, rng, plotter } = H;
    let q = cfg.q0, res = null, done = false;
    const run = (seed) => { const r = rng(seed); let p = cfg.start; const path = [p]; let dead = false; for (let y = 0; y < 15; y++) { if (r() >= cfg.badP) p += p * cfg.growth; p -= q; if (p < cfg.danger) dead = true; p = Math.max(0, p); path.push(p); } return { path, dead }; };
    const sim = () => { const all = []; for (let s = 1; s <= 100; s++) all.push(run(s * 97 + cfg.seed)); return { all, risk: all.filter((x) => x.dead).length }; };
    const top = cfg.start * 3;
    return {
      startStatus: 'Simule pour voir 100 futurs possibles.',
      _auto() { for (let v = cfg.max; v >= cfg.min; v -= cfg.step) { q = v; if (q >= cfg.need && sim().risk <= 5) break; } this.controls[2].press(); },
      controls: [
        { type: 'slider', label: cfg.qlabel, min: cfg.min, max: cfg.max, step: cfg.step, get: () => q, set: (v) => { q = v; res = null; }, fmt: (v) => v + ' ' + cfg.unit, disabled: () => done },
        { type: 'button', label: '🎲 Simuler 100 futurs', disabled: () => done, press: () => { res = sim(); api.sfx.click(); api.status(`Avec ${q} ${cfg.unit} par an : on tombe sous ${cfg.danger} dans ${res.risk} futurs sur 100 (risque ${res.risk} %).`, res.risk > 5 ? 'warn' : 'ok'); } },
        { type: 'button', primary: true, label: '✅ Fixer le quota', disabled: () => done, press: () => {
          res = sim();
          if (q < cfg.need) { api.sfx.bad(); api.status(`${q} ${cfg.unit}, ce n’est pas assez : ${cfg.needMsg} (il en faut ${cfg.need}).`, 'warn'); return; }
          if (res.risk > 5) { api.sfx.bad(); api.status(`Risque ${res.risk} % : trop dangereux ! Baisse le quota pour garder une marge.`, 'warn'); return; }
          done = true; api.sfx.good(); api.status(`Parfait : ${q} ${cfg.unit} par an, et le risque n’est que de ${res.risk} %. ${cfg.ok}`, 'ok'); setTimeout(() => api.win(cfg.win), 1200);
        } },
      ],
      draw(ctx, w, h) {
        bg(ctx, w, h, cfg.bg[0], cfg.bg[1]);
        const P = plotter({ x: 60, y: 20, w: 480, h: 280 }, 0, 15, 0, top);
        for (let v = 0; v <= top; v += top / 6) { line(ctx, P.X(0), P.Y(v), P.X(15), P.Y(v), '#0001', 1); txt(ctx, String(Math.round(v)), 34, P.Y(v), 10, '#456'); }
        for (let y = 0; y <= 15; y += 5) txt(ctx, `${y} ans`, P.X(y), 316, 11, '#456');
        rr(ctx, P.X(0), P.Y(cfg.danger), 480, P.Y(0) - P.Y(cfg.danger), 0, '#ef535033');
        txt(ctx, `zone de danger (moins de ${cfg.danger})`, P.X(12), P.Y(cfg.danger / 2), 10, '#c62828');
        if (res) res.all.forEach((s) => { ctx.strokeStyle = s.dead ? '#e5393588' : '#1e88e540'; ctx.lineWidth = 1.5; ctx.beginPath(); s.path.forEach((p, i) => { const X = P.X(i), Y = P.Y(Math.min(top, p)); i ? ctx.lineTo(X, Y) : ctx.moveTo(X, Y); }); ctx.stroke(); });
        else txt(ctx, 'Appuie sur « 🎲 Simuler 100 futurs »', 300, 150, 14, '#678');
        rr(ctx, 60, 326, 480, 26, 12, '#ffffffcc');
        txt(ctx, `${res ? `Risque : ${res.risk} % · ` : ''}${q} ${cfg.unit} / an (minimum ${cfg.need})`, 300, 339, 13, res && res.risk > 5 ? '#c62828' : '#1a237e', 'center', '800');
      },
    };
  } };
}

// ── E9 · Quel choix donne la meilleure probabilité ? (3 manches) ──
// cfg: rounds [[ [good,total] ×3 ]], names[3], good, bad, goodName, ok, win, bg
export function bags(cfg) {
  return { tech: 'Probabilités', ...cfg.meta, create(api) {
    const { bg, txt, rr, emoji, rng } = H;
    const r = rng(cfg.seed || 5); let round = 0, sel = 0, done = false, reveal = false, busy = false;
    const R = () => cfg.rounds[round];
    const best = () => { const b = R(); let k = 0; b.forEach(([g, n], i) => { if (g / n > b[k][0] / b[k][1]) k = i; }); return k; };
    const layout = cfg.rounds.map((rd) => rd.map(([g, n]) => { const a = []; for (let i = 0; i < n; i++) a.push(i < g); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }));
    return {
      startStatus: `Compte les ${cfg.goodName} ET le total dans chaque choix.`,
      _auto() { if (busy || done) return; sel = best(); this.controls[1].press(); },
      controls: [
        { type: 'choice', label: 'Mon choix', options: () => cfg.names.map((n) => n), get: () => sel, set: (v) => { sel = v; }, disabled: () => done || busy },
        { type: 'button', primary: true, label: '✅ Je choisis celui-là', disabled: () => done || busy, press: () => {
          const b = R(), [g, n] = b[sel], k = best();
          reveal = true;
          if (sel === k) {
            api.sfx.good();
            if (round < cfg.rounds.length - 1) { busy = true; api.status(`Bravo ! ${g} sur ${n}, c’est la plus grande part. Manche suivante…`, 'ok'); setTimeout(() => { round++; sel = 0; reveal = false; busy = false; api.status('Nouvelle manche : attention au piège !', ''); api.rebuild(); }, 2200); }
            else { done = true; api.status(`${cfg.ok}`, 'ok'); setTimeout(() => api.win(cfg.win), 1200); }
          } else { api.sfx.bad(); api.status(`Pas tout à fait : ${cfg.names[sel]} = ${g} sur ${n}. ${cfg.names[k]} = ${b[k][0]} sur ${b[k][1]}, c’est une plus grande part. Regarde les parts colorées !`, 'warn'); setTimeout(() => { reveal = false; }, 3500); }
        } },
      ],
      draw(ctx, w, h) {
        bg(ctx, w, h, cfg.bg[0], cfg.bg[1]);
        txt(ctx, `Manche ${round + 1} / ${cfg.rounds.length}`, w / 2, 20, 15, '#333', 'center', '800');
        R().forEach(([g, n], i) => {
          const cx = 95 + i * 185, cy = 170, hl = i === sel;
          rr(ctx, cx - 80, 36, 160, 230, 20, hl ? '#fff8d6' : '#ffffffcc', hl ? '#ff9f1a' : '#0002', hl ? 4 : 2);
          txt(ctx, cfg.names[i], cx, 54, 13, '#333', 'center', '900');
          const arr = layout[round][i], cols = n > 12 ? 5 : 4, sz = n > 16 ? 10 : 13;
          arr.forEach((ok, j) => emoji(ctx, ok ? cfg.good : cfg.bad, cx - (cols - 1) * sz + (j % cols) * sz * 2, 240 - Math.floor(j / cols) * sz * 1.9, sz * 1.5));
          if (reveal || done) { const p = g / n; ctx.fillStyle = '#eee'; ctx.beginPath(); ctx.moveTo(cx, 300); ctx.arc(cx, 300, 18, 0, 7); ctx.fill(); ctx.fillStyle = '#ffb300'; ctx.beginPath(); ctx.moveTo(cx, 300); ctx.arc(cx, 300, 18, -Math.PI / 2, -Math.PI / 2 + p * Math.PI * 2); ctx.fill(); txt(ctx, `${g} sur ${n}`, cx + 52, 300, 13, '#7a5800', 'center', '800'); }
        });
        txt(ctx, `Astuce : compare la PART de ${cfg.goodName}, pas seulement leur nombre.`, w / 2, 340, 11, '#a3204a');
      },
    };
  } };
}

// ── E10 · Écrire le brin d’ADN partenaire (A↔T, C↔G) ──
// cfg: top (séquence), ok, win, bg
export function dnaPair(cfg) {
  return { tech: 'ADN', ...cfg.meta, create(api) {
    const { bg, txt, rr } = H;
    const TOP = cfg.top, PAIR = { A: 'T', T: 'A', C: 'G', G: 'C' }, L = ['A', 'T', 'C', 'G'];
    const bot = []; let done = false;
    const COL = { A: '#ef5350', T: '#42a5f5', C: '#66bb6a', G: '#ffca28' };
    return {
      startStatus: 'Pour chaque lettre du haut, ajoute sa partenaire en bas (A avec T, C avec G).',
      _auto() { bot.length = 0; for (const l of TOP) bot.push(PAIR[l]); this.controls[5].press(); },
      controls: [
        ...L.map((l) => ({ type: 'button', label: `Ajouter ${l}`, disabled: () => done || bot.length >= TOP.length, press: () => { bot.push(l); const i = bot.length - 1; api.status(bot[i] === PAIR[TOP[i]] ? `${TOP[i]} ↔ ${l} : bonne paire.` : `Oups : ${TOP[i]} ne va pas avec ${l}. Efface et réessaie.`, bot[i] === PAIR[TOP[i]] ? '' : 'warn'); } })),
        { type: 'button', label: '⌫ Effacer la dernière', disabled: () => done || !bot.length, press: () => { bot.pop(); } },
        { type: 'button', primary: true, label: '✅ Fabriquer le brin', disabled: () => done, press: () => {
          if (bot.length < TOP.length) { api.sfx.bad(); api.status(`Il manque ${TOP.length - bot.length} lettre(s).`, 'warn'); return; }
          const wrong = bot.findIndex((l, i) => l !== PAIR[TOP[i]]);
          if (wrong >= 0) { api.sfx.bad(); api.status(`La lettre n° ${wrong + 1} ne va pas : ${TOP[wrong]} doit aller avec ${PAIR[TOP[wrong]]}. Efface jusqu’à elle.`, 'warn'); return; }
          done = true; api.sfx.good(); api.status(cfg.ok, 'ok'); setTimeout(() => api.win(cfg.win), 1200);
        } },
      ],
      draw(ctx, w, h, t) {
        bg(ctx, w, h, cfg.bg[0], cfg.bg[1]);
        const n = TOP.length, cs = Math.min(44, 520 / n), x0 = (w - n * cs) / 2;
        txt(ctx, cfg.topName, w / 2, 40, 13, '#333', 'center', '800');
        for (let i = 0; i < n; i++) {
          const x = x0 + i * cs, wob = Math.sin(t * 2 + i * 0.6) * 4;
          rr(ctx, x + 3, 70 + wob, cs - 6, 40, 8, COL[TOP[i]]); txt(ctx, TOP[i], x + cs / 2, 90 + wob, 18, '#fff', 'center', '900');
          ctx.strokeStyle = '#90a4ae'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x + cs / 2, 112 + wob); ctx.lineTo(x + cs / 2, 160 + wob); ctx.stroke();
          const b = bot[i];
          if (b) { const ok = b === PAIR[TOP[i]]; rr(ctx, x + 3, 162 + wob, cs - 6, 40, 8, ok ? COL[b] : '#9e9e9e', ok ? '#0002' : '#c62828', ok ? 1 : 3); txt(ctx, b, x + cs / 2, 182 + wob, 18, '#fff', 'center', '900'); }
          else rr(ctx, x + 3, 162 + wob, cs - 6, 40, 8, '#ffffff80', '#0003', 1);
        }
        rr(ctx, 120, 250, 320, 70, 14, '#ffffffcc');
        txt(ctx, 'A 🤝 T     C 🤝 G', 280, 276, 18, '#333', 'center', '900');
        txt(ctx, `${bot.length} / ${n} lettres`, 280, 302, 12, '#555');
      },
    };
  } };
}

// ── E11 · Coefficients de sécurité ──
// cfg: objs [{e,name,load,cons,base,peak,serious(bool)}], budget, ok, win, bg
export function safety(cfg) {
  return { tech: 'Risque et sécurité', ...cfg.meta, create(api) {
    const { bg, txt, rr, emoji, rng, gauss } = H;
    const O = cfg.objs, f = O.map(() => 1); let res = null, done = false;
    const cost = () => O.reduce((s, o, i) => s + o.base * f[i], 0);
    const simulate = () => { const r = rng(2024 + (cfg.seed || 0)); return O.map((o, i) => { let br = 0; for (let d = 0; d < 1000; d++) { let m = 1 + Math.abs(gauss(r)) * 0.12; if (r() < o.rare) m = o.peak; if (m > f[i]) br++; } return br; }); };
    const fm = (v) => '× ' + fmt1(v);
    return {
      startStatus: 'Coefficient × 1 = juste assez pour la charge normale. Teste pour voir !',
      _auto() { const pk = O.map((o) => Math.min(5, Math.ceil((Math.max(o.peak, 1.5) + (o.marge || 0)) * 2) / 2)); pk.forEach((v, i) => (f[i] = v)); for (let it = 0; it < 20; it++) { const rr = simulate(); const b = rr.findIndex((x) => x > 0); if (b < 0) break; f[b] = Math.min(5, f[b] + 0.5); } this.controls[O.length + 1].press(); },
      controls: [
        ...O.map((o, i) => ({ type: 'slider', label: `${o.e} ${o.name} — coefficient`, min: 1, max: 5, step: 0.5, get: () => f[i], set: (v) => { f[i] = v; res = null; }, fmt: fm, disabled: () => done })),
        { type: 'button', label: '🧪 Simuler 1000 jours', disabled: () => done, press: () => { res = simulate(); api.status(`${O.map((o, i) => `${o.e} ${res[i] ? `cassé ${res[i]} fois` : 'jamais cassé'}`).join(' · ')}. Coût : ${cost()} / ${cfg.budget}.`, res.some((x) => x) ? 'warn' : 'ok'); } },
        { type: 'button', primary: true, label: '✅ Valider', disabled: () => done, press: () => {
          const rr2 = simulate();
          if (cost() > cfg.budget) { api.sfx.bad(); api.status(`Trop cher : ${cost()} pour un budget de ${cfg.budget}. Garde les gros coefficients pour ce qui est le plus grave si ça casse.`, 'warn'); return; }
          const bad = O.findIndex((o, i) => rr2[i] > 0);
          if (bad >= 0) { api.sfx.bad(); api.status(`${O[bad].e} ${O[bad].name} a cassé ${rr2[bad]} fois en 1000 jours. ${O[bad].cons} Prends un coefficient plus grand !`, 'warn'); return; }
          const thin = O.findIndex((o, i) => o.marge && f[i] < o.peak + o.marge);
          if (thin >= 0) { api.sfx.bad(); res = rr2; api.status(`${O[thin].e} ${O[thin].name} tient… mais de justesse ! ${O[thin].cons} Pour ce qui est très grave, on garde une marge en plus : + 0,5 au-dessus du jour exceptionnel.`, 'warn'); return; }
          done = true; api.sfx.good(); res = rr2; api.status(`Parfait ! Rien ne casse et ça coûte ${cost()} sur ${cfg.budget}. ${cfg.ok}`, 'ok'); setTimeout(() => api.win(cfg.win), 1200);
        } },
      ],
      draw(ctx, w, h) {
        bg(ctx, w, h, cfg.bg[0], cfg.bg[1]);
        O.forEach((o, i) => {
          const y = 20 + i * 100;
          rr(ctx, 10, y, 540, 90, 14, '#ffffffcc', '#0002', 1); emoji(ctx, o.e, 42, y + 45, 32);
          txt(ctx, `${o.name} · ${o.load}`, 72, y + 16, 13, '#333', 'left', '800'); txt(ctx, o.cons, 72, y + 78, 11, '#7a4b00', 'left');
          const X = (v) => 72 + v * 85;
          rr(ctx, X(0), y + 30, X(1) - X(0), 12, 6, '#90a4ae'); txt(ctx, 'charge normale', X(1) + 4, y + 36, 10, '#555', 'left');
          rr(ctx, X(0), y + 46, X(o.peak) - X(0), 8, 4, '#ff8a65'); txt(ctx, 'jour exceptionnel', X(o.peak) + 4, y + 50, 10, '#d84315', 'left');
          const ok = f[i] >= o.peak; rr(ctx, X(0), y + 58, X(f[i]) - X(0), 10, 5, ok ? '#43a047' : '#e53935');
          txt(ctx, `résistance ${fm(f[i])}`, X(f[i]) + 4, y + 63, 10, ok ? '#2e7d32' : '#c62828', 'left', '800');
          if (res) txt(ctx, res[i] ? `💥 ${res[i]}/1000` : '✅ 0/1000', 520, y + 20, 13, res[i] ? '#c62828' : '#2e7d32', 'right', '900');
        });
        const c = cost(), mx = cfg.budget * 1.6;
        rr(ctx, 10, 322, 540, 26, 13, '#0001'); rr(ctx, 10, 322, Math.min(540, 540 * c / mx), 26, 13, c > cfg.budget ? '#e53935' : '#ffb300');
        ctx.fillStyle = '#333'; ctx.fillRect(10 + 540 * cfg.budget / mx, 318, 3, 34);
        txt(ctx, `Coût ${c} · budget ${cfg.budget}`, 262, 335, 13, '#222', 'center', '800');
      },
    };
  } };
}
