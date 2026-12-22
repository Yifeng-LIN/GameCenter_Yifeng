// 15 个路上遇到的问题。每个问题是一个小互动：
//  controls：右侧可操作的控件（滑块 / 选项 / 按钮），手柄、键盘、鼠标都能用
//  update(dt) / draw(ctx, w, h, t)：左侧画板的动画
// 技术从“Hello World”开始，每项技术出现 2~3 次，一次比一次难。

// ---------- 画图小工具 ----------
import { NEW_ENCOUNTERS } from './encounters2.js';
import { FOREST_ENCOUNTERS, OCEAN_ENCOUNTERS } from './encounters3.js';
import { FOREST2, OCEAN2 } from './encounters4.js';
const FONT = '"Nunito","Segoe UI","Helvetica Neue",Arial,sans-serif';
function bg(ctx, w, h, c1, c2) {
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, c1); g.addColorStop(1, c2);
  ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
}
export const TXT_MIN = { v: 11.5 };
function txt(ctx, s, x, y, size = 16, color = '#223', align = 'center', weight = '600') {
  size = Math.max(TXT_MIN.v, size); // jamais de texte minuscule illisible (le minimum grandit quand le dessin est affiché petit)
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.fillStyle = color; ctx.textAlign = align; ctx.textBaseline = 'middle';
  // ne jamais déborder du dessin : si le texte est trop long, on le resserre un peu
  const m = ctx.getTransform(), W = ctx.canvas.width;
  if (m.b === 0 && m.c === 0) {
    const X = x * m.a + m.e, maxW = (align === 'center' ? 2 * Math.min(X, W - X) : align === 'right' || align === 'end' ? X : W - X) / m.a - 6;
    if (maxW > 20 && ctx.measureText(s).width > maxW) { ctx.fillText(s, x, y, maxW); return; }
  }
  ctx.fillText(s, x, y);
}
function rr(ctx, x, y, w, h, r, fill, stroke, lw = 2) {
  ctx.beginPath(); ctx.roundRect(x, y, w, h, r);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke(); }
}
function circle(ctx, x, y, r, fill, stroke, lw = 2) {
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke(); }
}
function line(ctx, x1, y1, x2, y2, color, lw = 2, dash) {
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2);
  ctx.strokeStyle = color; ctx.lineWidth = lw; ctx.setLineDash(dash || []); ctx.stroke(); ctx.setLineDash([]);
}
function bar(ctx, x, y, w, h, frac, color, back = '#0001') {
  rr(ctx, x, y, w, h, h / 2, back);
  if (frac > 0) rr(ctx, x, y, Math.max(h, w * Math.min(1, frac)), h, h / 2, color);
}
function rng(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
function gauss(r) { return Math.sqrt(-2 * Math.log(r() + 1e-9)) * Math.cos(2 * Math.PI * r()); }
// 坐标系：box={x,y,w,h}，数据范围
function plotter(box, xmin, xmax, ymin, ymax) {
  return {
    X: (v) => box.x + (v - xmin) / (xmax - xmin) * box.w,
    Y: (v) => box.y + box.h - (v - ymin) / (ymax - ymin) * box.h,
    axes(ctx, xl, yl, xstep = 1, ystep = 1) {
      rr(ctx, box.x, box.y, box.w, box.h, 6, '#ffffffcc', '#0002', 1);
      ctx.strokeStyle = '#0001'; ctx.lineWidth = 1;
      for (let v = xmin; v <= xmax + 1e-6; v += xstep) { line(ctx, this.X(v), box.y, this.X(v), box.y + box.h, '#00000012', 1); txt(ctx, String(+v.toFixed(1)), this.X(v), box.y + box.h + 11, 11, '#556', 'center', '400'); }
      for (let v = ymin; v <= ymax + 1e-6; v += ystep) { line(ctx, box.x, this.Y(v), box.x + box.w, this.Y(v), '#00000012', 1); txt(ctx, String(+v.toFixed(1)), box.x - 6, this.Y(v), 11, '#556', 'right', '400'); }
      txt(ctx, xl, box.x + box.w / 2, box.y + box.h + 27, 12, '#334');
      let tw = 0; ctx.font = `400 ${Math.max(TXT_MIN.v, 11)}px ${FONT}`; for (let v = ymin; v <= ymax + 1e-6; v += ystep) tw = Math.max(tw, ctx.measureText(String(+v.toFixed(1))).width);
      ctx.save(); ctx.translate(Math.max(Math.max(TXT_MIN.v, 12) * 0.6, box.x - 10 - tw - Math.max(TXT_MIN.v, 12) * 0.6), box.y + box.h / 2); ctx.rotate(-Math.PI / 2); txt(ctx, yl, 0, 0, 12, '#334'); ctx.restore();
    },
  };
}
const BASE_COL = { A: '#ff6b6b', T: '#ffc93c', C: '#4d96ff', G: '#5cc96b' };
const PAIR = { A: 'T', T: 'A', C: 'G', G: 'C' };
function baseTile(ctx, b, x, y, s = 34, ghost = false, hl = false) {
  rr(ctx, x - s / 2, y - s / 2, s, s, 8, ghost ? '#ffffff88' : BASE_COL[b] || '#fff', hl ? '#ff3d7f' : '#0003', hl ? 4 : 2);
  if (b) txt(ctx, b, x, y + 1, s * 0.55, '#fff', 'center', '800');
}
function emoji(ctx, e, x, y, size) { ctx.font = `${size}px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(e, x, y); }

// ---------- 强化学习：网格世界（第②③次用） ----------
export function qlearn(grid, rewards, { episodes, eps, alpha = 0.5, gamma = 0.9, maxSteps = 40, seed = 7 }) {
  const r = rng(seed);
  const H = grid.length, W = grid[0].length;
  const Q = new Float32Array(W * H * 4);
  const D = [[0, -1], [1, 0], [0, 1], [-1, 0]];
  let start, goal;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { if (grid[y][x] === 'S') start = [x, y]; if (grid[y][x] === 'G') goal = [x, y]; }
  const step = (x, y, a) => {
    const nx = x + D[a][0], ny = y + D[a][1];
    if (nx < 0 || ny < 0 || nx >= W || ny >= H || grid[ny][nx] === '#') return { x, y, rew: rewards.wall + rewards.step, done: false, hit: 'wall' };
    const c = grid[ny][nx];
    if (c === 'G') return { x: nx, y: ny, rew: rewards.goal, done: true };
    if (c === 'R') return { x: nx, y: ny, rew: rewards.step + (rewards.rock || 0), done: false, hit: 'rock' };
    return { x: nx, y: ny, rew: rewards.step, done: false };
  };
  const best = (s) => { let b = 0, bv = -Infinity; for (let a = 0; a < 4; a++) { const v = Q[s * 4 + a] + r() * 1e-6; if (v > bv) { bv = v; b = a; } } return b; };
  const curve = [];
  for (let ep = 0; ep < episodes; ep++) {
    let [x, y] = start; let total = 0;
    for (let t = 0; t < maxSteps; t++) {
      const s = y * W + x;
      const a = r() < eps ? Math.floor(r() * 4) : best(s);
      const o = step(x, y, a);
      const s2 = o.y * W + o.x;
      let mx = -Infinity; for (let b = 0; b < 4; b++) mx = Math.max(mx, Q[s2 * 4 + b]);
      const target = o.rew + (o.done ? 0 : gamma * mx);
      Q[s * 4 + a] += alpha * (target - Q[s * 4 + a]);
      total += o.rew; x = o.x; y = o.y;
      if (o.done) break;
    }
    curve.push(total);
  }
  // 学好以后按“最好的动作”走一遍
  const path = [[...start]]; let [x, y] = start; let reached = false; let rocks = 0; const seen = new Map();
  for (let t = 0; t < 30; t++) {
    const a = best(y * W + x); const o = step(x, y, a);
    x = o.x; y = o.y; path.push([x, y]);
    if (o.hit === 'rock') rocks++;
    const key = x + ',' + y; seen.set(key, (seen.get(key) || 0) + 1);
    if (o.done) { reached = true; break; }
  }
  const loops = [...seen.values()].some((v) => v > 2);
  return { Q, W, H, path, reached, rocks, loops, curve, best };
}
function drawGrid(ctx, grid, ox, oy, cs, theme) {
  const H = grid.length, W = grid[0].length;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const c = grid[y][x];
    const px = ox + x * cs, py = oy + y * cs;
    ctx.relief = c === '#' && theme.wallE === '🧱' ? 20 : c === '#' ? 9 : 0; // sur la table 3D, les murs sont hauts
    rr(ctx, px + 2, py + 2, cs - 4, cs - 4, 8, c === '#' ? theme.wall : c === 'R' ? '#c9a27e' : theme.floor, '#0001', 1); ctx.relief = 0;
    if (c === 'G') emoji(ctx, theme.goal, px + cs / 2, py + cs / 2, cs * 0.6);
    if (c === 'R') emoji(ctx, '🪨', px + cs / 2, py + cs / 2, cs * 0.6);
    if (c === '#') emoji(ctx, theme.wallE, px + cs / 2, py + cs / 2 - (theme.wallE === '🌲' ? cs * 0.14 : 0), cs * (theme.wallE === '🌲' ? 0.86 : 0.6));
    if (c === 'S') txt(ctx, 'Départ', px + cs / 2, py + cs - 10, 10, '#667');
  }
}
function drawArrows(ctx, res, grid, ox, oy, cs) {
  const ar = ['↑', '→', '↓', '←'];
  for (let y = 0; y < res.H; y++) for (let x = 0; x < res.W; x++) {
    const c = grid[y][x]; if (c === '#' || c === 'G') continue;
    const a = res.best(y * res.W + x);
    txt(ctx, ar[a], ox + x * cs + cs / 2, oy + y * cs + 12, 13, '#0005', 'center', '800');
  }
}

// ---------- 问题列表 ----------
export const H = { bg, txt, rr, circle, line, bar, rng, gauss, emoji, plotter, baseTile };
export const ENCOUNTERS = [
  // 1 ─ 强化学习①
  {
    id: 'rl1', icon: '🐕', title: 'Le chien-robot qui apprend à marcher', tech: 'Apprentissage par renforcement', level: 1, zone: 'farm',
    npc: 'Papi Meuh', intro: 'Mon chien-robot bouge dans tous les sens, il ne sait pas marcher ! Vous pouvez lui apprendre ? Quand il fait bien, félicitez-le ; quand il se trompe, corrigez-le.',
    goal: 'Quand le chien-robot « avance une patte », donne 👍 ; pour les autres gestes, donne 👎. Fais monter sa probabilité d’avancer au-dessus de 80 %.',
    note: { title: 'Apprentissage par renforcement = une récompense quand on réussit', text: 'Au début, le chien-robot essaie au hasard. À chaque récompense, il aime un peu plus ce geste. Plus il essaie, mieux il apprend.', real: 'Les robots qui apprennent à marcher, les voitures autonomes et l’IA qui joue au go utilisent l’apprentissage par renforcement.' },
    create(api) {
      const acts = ['Avancer une patte', 'Sauter sur place', 'Se coucher', 'Tourner en rond'];
      const h = [0, 0, 0, 0];
      const probs = () => { const e = h.map(Math.exp); const s = e.reduce((a, b) => a + b, 0); return e.map((v) => v / s); };
      const r = rng(3);
      let cur = -1, timer = 0, phase = 'idle', fb = null, fbT = 0, dogX = 0, done = false, trials = 0;
      const pick = () => { const p = probs(); let u = r(), a = 0; while (a < 3 && u > p[a]) { u -= p[a]; a++; } cur = a; phase = 'act'; timer = 0; trials++; };
      const feedback = (rew) => {
        if (cur < 0 || phase === 'fb' || done) return;
        const p = probs();
        for (let a = 0; a < 4; a++) h[a] += 1.1 * rew * ((a === cur ? 1 : 0) - p[a]);
        fb = rew > 0 ? '👍' : '👎'; fbT = 0.8; phase = 'fb';
        const right = (cur === 0) === (rew > 0);
        api.sfx[right ? 'good' : 'bad']();
        api.status(right ? (rew > 0 ? 'Oui ! Avancer mérite une récompense.' : 'Oui ! Ce geste n’est pas marcher, il faut le lui dire.') : (rew > 0 ? 'Oh ? Ce geste n’est pas avancer : si tu le récompenses, il va mal apprendre.' : 'Il vient d’avancer, il fallait lui donner 👍 !'), right ? 'ok' : 'warn');
        if (probs()[0] >= 0.8) { done = true; phase = 'walk'; setTimeout(() => api.win('Le chien-robot sait marcher !'), 600); }
      };
      return {
        startStatus: 'Le chien-robot va essayer un geste : regarde bien avant de répondre !',
        _dbg: () => ({ cur, phase }),
        controls: [
          { type: 'button', label: '👍 Récompense (bravo)', press: () => feedback(1), primary: true },
          { type: 'button', label: '👎 Punition (non)', press: () => feedback(-1) },
        ],
        update(dt) {
          timer += dt;
          if (phase === 'idle' && timer > 0.6) pick();
          else if (phase === 'act' && timer > 4.5) { phase = 'idle'; timer = 0; api.status('Trop lent ! Il a changé de geste.', ''); }
          else if (phase === 'fb') { fbT -= dt; if (fbT <= 0) { phase = 'idle'; timer = 0; } }
          if ((phase === 'act' && cur === 0) || phase === 'walk') dogX += dt * 60;
          if (dogX > 200) dogX = -200;
        },
        draw(ctx, w, hgt, t) {
          bg(ctx, w, hgt, '#bfe8ff', '#e9fbe9');
          rr(ctx, 0, 230, w, hgt - 230, 0, '#9ed36a');
          const p = probs();
          // 机器狗
          const a = phase === 'walk' ? 0 : cur;
          const tt = timer * 6;
          let x = w / 2 + (a === 0 || phase === 'walk' ? dogX * 0.6 : 0), y = 200, rot = 0, sx = 1;
          if (a === 1 && phase === 'act') y -= Math.abs(Math.sin(tt)) * 40;
          if (a === 2 && phase === 'act') rot = Math.min(1, timer) * Math.PI / 2.2;
          if (a === 3 && phase === 'act') sx = Math.cos(tt * 0.8);
          ctx.save(); ctx.translate(x, y); ctx.scale(sx, 1); ctx.rotate(rot);
          const leg = (dx, ph) => { const sw = (a === 0 || phase === 'walk') && phase !== 'fb' ? Math.sin(tt + ph) * 0.5 : 0; ctx.save(); ctx.translate(dx, 12); ctx.rotate(sw); rr(ctx, -5, 0, 10, 32, 4, '#7d8aa3'); circle(ctx, 0, 33, 6, '#495468'); ctx.restore(); };
          leg(-30, 0); leg(26, Math.PI); leg(-20, Math.PI); leg(36, 0);
          rr(ctx, -45, -18, 90, 36, 14, '#aab8d0', '#5d6b85', 3);
          rr(ctx, 30, -48, 44, 34, 10, '#c5d2e8', '#5d6b85', 3);
          circle(ctx, 60, -34, 6, '#2b2f3a'); circle(ctx, 62, -36, 2, '#fff');
          line(ctx, -45, -10, -62, -30, '#5d6b85', 5);
          circle(ctx, 40, -52, 4, '#ff5d73');
          ctx.restore();
          if (phase === 'fb' && fb) emoji(ctx, fb, x, 110, 44);
          if (cur >= 0 && phase !== 'walk') { rr(ctx, w / 2 - 110, 16, 220, 34, 17, '#ffffffdd'); txt(ctx, 'Il essaie :' + acts[cur], w / 2, 33, 16, '#334'); }
          if (phase === 'walk') { rr(ctx, w / 2 - 110, 16, 220, 34, 17, '#ffffffdd'); txt(ctx, '🎉 Il marche !', w / 2, 33, 18, '#2a8a3a'); }
          // 概率条
          rr(ctx, 10, 252, w - 20, 100, 10, '#ffffffcc');
          txt(ctx, 'Son envie de faire chaque geste (essai n°' + trials + ')', 20, 266, 12, '#445', 'left');
          acts.forEach((n, i) => {
            const yy = 284 + i * 17;
            txt(ctx, n, 20, yy, 12, '#334', 'left');
            bar(ctx, 200, yy - 6, w - 260, 12, p[i], i === 0 ? '#36b37e' : '#8aa1c1');
            txt(ctx, Math.round(p[i] * 100) + '%', w - 40, yy, 12, '#334');
          });
          line(ctx, 100 + (w - 180) * 0.8, 278, 100 + (w - 180) * 0.8, 290, '#e55', 2);
        },
      };
    },
  },

  // 2 ─ 线性回归①
  {
    id: 'lr1', icon: '🍎', title: 'Combien de paniers demain ?', tech: 'Régression linéaire', level: 1, zone: 'orchard',
    npc: 'Mamie Lapin du verger', intro: 'Le premier jour, j’ai cueilli 2 paniers de pommes, le deuxième jour 4 paniers. Tu peux tracer une droite pour deviner combien j’en cueillerai les jours suivants ?',
    goal: 'Règle la « pente » et le « point de départ » pour que la droite passe par les deux points.',
    note: { title: 'Régression linéaire = prédire avec une droite', text: 'On place les données connues comme des points, on cherche la droite qui passe au plus près, et on la prolonge pour deviner l’avenir.', real: 'Prévoir la température, ce qu’un magasin vendra demain, la croissance d’un enfant.' },
    create(api) {
      let k = 0.5, b = 3, solved = false;
      const pts = [[1, 2], [2, 4]];
      const P = plotter({ x: 60, y: 20, w: 470, h: 280 }, 0, 6, 0, 14);
      const check = () => {
        const err = pts.map(([x, y]) => Math.abs(k * x + b - y));
        if (solved) return;
        if (err.every((e) => e < 0.26)) api.status('On dirait que la droite touche les deux pommes ! Appuie sur « ✅ Vérifier » pour confirmer.', '');
        else api.status(err.every((e) => e < 1) ? 'Presque ! Encore un petit réglage !' : 'Les pointillés rouges sont les « erreurs » : rends-les plus courts !', '');
      };
      const verify = () => {
        if (solved) return;
        const err = pts.map(([x, y]) => Math.abs(k * x + b - y));
        if (err.every((e) => e < 0.26)) { solved = true; api.sfx.good(); api.status('Parfait ! Les deux points sont sur la droite !', 'ok'); setTimeout(() => api.win('Le 5e jour, environ ' + Math.round(k * 5 + b) + ' paniers !'), 500); }
        else { api.sfx.bad(); api.status('Pas encore : regarde les pointillés rouges. Quand ils disparaissent, la droite passe pile sur la pomme.', 'warn'); }
      };
      return {
        controls: [
          { type: 'slider', label: 'Pente (paniers en plus par jour)', min: 0, max: 4, step: 0.1, get: () => k, set: (v) => { k = v; check(); }, fmt: (v) => v.toFixed(1) },
          { type: 'slider', label: 'Départ (jour 0)', min: -4, max: 6, step: 0.5, get: () => b, set: (v) => { b = v; check(); }, fmt: (v) => v.toFixed(1) },
          { type: 'button', primary: true, label: '✅ Vérifier ma droite', press: verify },
        ],
        draw(ctx, w, h, t) {
          bg(ctx, w, h, '#fff6e6', '#ffe9d1');
          P.axes(ctx, 'Jour', 'Pommes (paniers)', 1, 2);
          line(ctx, P.X(0), P.Y(b), P.X(6), P.Y(k * 6 + b), '#4d96ff', 4);
          pts.forEach(([x, y]) => {
            const e = Math.abs(k * x + b - y);
            line(ctx, P.X(x), P.Y(y), P.X(x), P.Y(k * x + b), e < 0.26 ? '#36b37e' : '#ff5d5d', 2, [4, 4]);
            emoji(ctx, '🍎', P.X(x), P.Y(y), 26);
          });
          const pv = k * 5 + b;
          circle(ctx, P.X(5), P.Y(Math.max(0, Math.min(14, pv))), 8, '#ffffff', '#4d96ff', 3);
          txt(ctx, 'Jour 5 : ' + pv.toFixed(1).replace('.', ',') + ' paniers', P.X(5) - 14, P.Y(Math.max(0, Math.min(14, pv))) - 18, 13, '#2456b8');
        },
      };
    },
  },

  // 3 ─ DNA①
  {
    id: 'dna1', icon: '🌸', title: 'Le code couleur des fleurs', tech: 'ADN', level: 1, zone: 'flower',
    npc: 'Mlle Chat la fleuriste', intro: 'La couleur des fleurs est écrite dans l’ADN ! Ce morceau d’ADN a perdu une moitié : aide-moi à reconstituer l’autre brin !',
    goal: 'Retiens la règle : A avec T, C avec G. Trouve l’ami de chaque lettre.',
    note: { title: 'ADN = le mode d’emploi du vivant', text: 'L’ADN est écrit avec quatre « lettres » A, T, C, G. Deux brins s’assemblent comme une fermeture éclair : A avec T, C avec G.', real: 'Les scientifiques lisent l’ADN pour comprendre le vivant, par exemple pourquoi une fleur est rouge ou pourquoi les yeux ont des couleurs différentes.' },
    create(api) {
      const top = 'ATGCCGTA'.split('');
      const bot = top.map(() => null);
      let cur = 0, shake = 0, done = false;
      const put = (bse) => {
        if (done) return;
        if (PAIR[top[cur]] === bse) {
          bot[cur] = bse; cur++; api.sfx.good();
          api.status(cur < top.length ? 'Bonne paire ! À la suivante !' : 'Tout est assemblé !', 'ok');
          if (cur >= top.length) { done = true; setTimeout(() => api.win('Les fleurs sont devenues d’un joli rose !'), 700); }
        } else { shake = 0.4; api.sfx.bad(); api.status(`L’ami de ${top[cur]} n’est pas ${bse}. Règle : A avec T, C avec G`, 'warn'); }
      };
      return {
        startStatus: 'Regarde la case qui clignote et choisis la lettre qui va avec.',
        controls: ['A', 'T', 'C', 'G'].map((b2) => ({ type: 'button', label: `Placer ${b2}`, press: () => put(b2) })),
        update(dt) { shake = Math.max(0, shake - dt); },
        draw(ctx, w, h, t) {
          bg(ctx, w, h, '#fff0f6', '#f4e8ff');
          const n = top.length, gap = 58, x0 = w / 2 - (n - 1) * gap / 2;
          for (let i = 0; i < n; i++) {
            const x = x0 + i * gap + (i === cur ? Math.sin(t * 60) * shake * 12 : 0);
            const wav = Math.sin(t * 2 + i * 0.7) * 6;
            line(ctx, x, 120 + wav, x, 200 + wav, '#0002', 6);
            baseTile(ctx, top[i], x, 110 + wav, 40);
            if (bot[i]) baseTile(ctx, bot[i], x, 210 + wav, 40);
            else baseTile(ctx, '', x, 210 + wav, 40, true, i === cur && Math.sin(t * 8) > 0);
          }
          txt(ctx, 'A avec T     C avec G', w / 2, 40, 22, '#a0559b', 'center', '800');
          const prog = bot.filter(Boolean).length / n;
          // 花朵
          const fc = `hsl(${330 - (1 - prog) * 0}, ${prog * 80}%, ${80 - prog * 15}%)`;
          for (let i = 0; i < 6; i++) { const an = i / 6 * Math.PI * 2 + t * 0.3; circle(ctx, w / 2 + Math.cos(an) * 22, 300 + Math.sin(an) * 22, 16, fc); }
          circle(ctx, w / 2, 300, 12, '#ffd23f');
          txt(ctx, prog < 1 ? 'Les fleurs n’ont pas encore de couleur…' : 'La couleur apparaît !', w / 2, 345, 13, '#7a4a7a');
        },
      };
    },
  },

  // 4 ─ 决策树①
  {
    id: 'dt1', icon: '♻️', title: 'Trier les déchets de la rue', tech: 'Arbre de décision', level: 1, zone: 'street',
    npc: 'Tonton Ours le balayeur', intro: 'Il y a trop de déchets dans la rue ! Je veux une machine de tri qui pose une seule question pour sortir le plastique. Quelle question doit-elle poser ?',
    goal: 'Choisis la meilleure question pour que tout le plastique aille dans le bac « plastique » : 100 % de bonnes réponses.',
    note: { title: 'Arbre de décision = une suite de questions « oui ou non »', text: 'C’est comme un jeu de devinettes : une bonne question coupe les objets en deux tas. Plus la question est bien choisie, plus le tri est juste.', real: 'Les médecins pour un diagnostic, les banques pour évaluer un risque, les machines de tri des déchets utilisent des arbres de décision.' },
    create(api) {
      const items = [
        { e: '🧴', n: 'Bouteille en plastique', plastic: 1, red: 0, round: 0 }, { e: '🛍️', n: 'Sac plastique', plastic: 1, red: 0, round: 0 },
        { e: '🍎', n: 'Trognon de pomme', plastic: 0, red: 1, round: 1 }, { e: '📰', n: 'Vieux journal', plastic: 0, red: 0, round: 0 },
        { e: '🔴', n: 'Balle en plastique', plastic: 1, red: 1, round: 1 }, { e: '🥫', n: 'Canette', plastic: 0, red: 1, round: 1 },
        { e: '🍌', n: 'Peau de banane', plastic: 0, red: 0, round: 0 }, { e: '🪀', n: 'Jouet en plastique', plastic: 1, red: 0, round: 1 },
      ];
      const qs = [['Est-ce que c’est rouge ?', 'red'], ['Est-ce que c’est rond ?', 'round'], ['Est-ce que c’est en plastique ?', 'plastic']];
      let qi = 0, anim = -1, acc = null;
      return {
        controls: [
          { type: 'choice', label: 'La question de la machine de tri', options: () => qs.map((q) => q[0]), get: () => qi, set: (v) => { qi = v; anim = -1; acc = null; }, disabled: () => anim >= 0 && anim < 1.5 },
          { type: 'button', label: '▶ Lancer le tri', primary: true, press: () => { anim = 0; acc = null; }, disabled: () => anim >= 0 && anim < 1.5 },
        ],
        update(dt) {
          if (anim >= 0 && anim < 1.5) {
            anim += dt;
            if (anim >= 1.5) {
              const k = qs[qi][1];
              const right = items.filter((it) => (it[k] === 1) === (it.plastic === 1)).length;
              acc = right / items.length;
              if (acc === 1) { api.status('Tout est bien trié ! « Est-ce que c’est en plastique ? » était la meilleure question.', 'ok'); setTimeout(() => api.win('La rue est propre !'), 600); }
              else { api.sfx.bad(); api.status(`${Math.round(acc * 100)} % de bonnes réponses. Des objets sont mal triés : essaie une autre question ?`, 'warn'); }
            }
          }
        },
        draw(ctx, w, h, t) {
          bg(ctx, w, h, '#eef7ff', '#e3f1e8');
          const k = qs[qi][1];
          rr(ctx, w / 2 - 120, 18, 240, 46, 14, '#ffd23f', '#c99a00');
          txt(ctx, qs[qi][0], w / 2, 41, 18, '#4a3500', 'center', '800');
          line(ctx, w / 2, 64, 130, 120, '#888', 3); line(ctx, w / 2, 64, w - 130, 120, '#888', 3);
          txt(ctx, 'Oui ✔', 170, 90, 14, '#2a8a3a'); txt(ctx, 'Non ✘', w - 170, 90, 14, '#b33');
          rr(ctx, 50, 250, 160, 90, 12, '#4d96ff', '#2456b8', 3); txt(ctx, 'Bac plastique', 130, 325, 14, '#fff');
          rr(ctx, w - 210, 250, 160, 90, 12, '#9aa3ad', '#5f6873', 3); txt(ctx, 'Autres déchets', w - 130, 325, 14, '#fff');
          items.forEach((it, i) => {
            const yes = it[k] === 1;
            const sx = 60 + i * 62, sy = 170;
            const tx = (yes ? 70 : w - 190) + (i % 4) * 32, ty = 275 + Math.floor(i / 4) * 0 + (i % 2) * 10;
            const p = anim < 0 ? 0 : Math.min(1, Math.max(0, (anim - i * 0.08) / 0.7));
            const x = sx + (tx - sx) * p, y = sy + (ty - sy) * p - Math.sin(p * Math.PI) * 40;
            emoji(ctx, it.e, x, y, 30);
            if (anim < 0) txt(ctx, it.n, sx, sy + 26, 11, '#445');
            if (acc !== null) txt(ctx, (yes === (it.plastic === 1)) ? '✔' : '✘', x + 14, y - 14, 14, (yes === (it.plastic === 1)) ? '#2a8a3a' : '#e33', 'center', '800');
          });
          if (acc !== null) txt(ctx, 'Bonnes réponses ' + Math.round(acc * 100) + '%', w / 2, 230, 18, acc === 1 ? '#2a8a3a' : '#c33', 'center', '800');
        },
      };
    },
  },

  // 5 ─ 线性回归②
  {
    id: 'lr2', icon: '🌊', title: 'La rivière monte', tech: 'Régression linéaire', level: 2, zone: 'river',
    npc: 'Maire Oie du bord de l’eau', intro: 'Depuis dix jours, la rivière monte et les mesures sont un peu en désordre. Au-dessus de 9 mètres, c’est dangereux ! Aide-moi à prévoir le jour où ça arrivera pour faire partir tout le monde à temps.',
    goal: 'Ajuste la droite pour que l’« erreur » soit la plus petite possible (voyant vert), et prévois quand la rivière dépassera l’alerte de 9 mètres.',
    note: { title: 'Même avec du bruit, on trouve la tendance', text: 'Les vraies données sont toujours un peu désordonnées. La régression linéaire cherche la droite avec la plus petite erreur totale. L’ordinateur peut l’ajuster pas à pas tout seul : c’est la descente de gradient.', real: 'Alertes inondation, prévision du réchauffement, estimation du prix des maisons.' },
    create(api) {
      const r = rng(11);
      const pts = Array.from({ length: 10 }, (_, i) => [i + 1, 0.62 * (i + 1) + 1.1 + gauss(r) * 0.45]);
      let k = 0.2, b = 3.5, auto = false, solved = false;
      const mse = (kk, bb) => pts.reduce((s, [x, y]) => s + (kk * x + bb - y) ** 2, 0) / pts.length;
      // 最小二乘最优解
      const n = pts.length, sx = pts.reduce((s, p) => s + p[0], 0), sy = pts.reduce((s, p) => s + p[1], 0);
      const sxx = pts.reduce((s, p) => s + p[0] * p[0], 0), sxy = pts.reduce((s, p) => s + p[0] * p[1], 0);
      const kb = (n * sxy - sx * sy) / (n * sxx - sx * sx), bb0 = (sy - kb * sx) / n;
      const best = mse(kb, bb0);
      const P = plotter({ x: 60, y: 20, w: 470, h: 270 }, 0, 16, 0, 12);
      const goodEnough = () => mse(k, b) < best * 1.35 + 0.03;
      const check = () => {
        if (solved || auto) return;
        api.status(goodEnough() ? 'L’erreur a l’air toute petite ! Appuie sur « ✅ Vérifier » pour confirmer.' : 'Bouge la droite pour que les traits orange (les erreurs) deviennent les plus courts possible.', '');
      };
      const verify = () => {
        if (solved) return;
        if (!goodEnough()) { api.sfx.bad(); api.status('L’erreur est encore trop grande (voyant pas vert). Continue à régler, ou laisse l’ordinateur apprendre.', 'warn'); return; }
        {
          solved = true; auto = false;
          const day = (9 - b) / k;
          api.status('L’erreur est toute petite !', 'ok');
          setTimeout(() => api.win(`Prévision : la rivière dépassera 9 mètres vers le jour ${Math.ceil(day)}. Tout le monde déménage à temps et la digue est rehaussée !`), 600);
        }
      };
      return {
        controls: [
          { type: 'slider', label: 'Pente', min: 0, max: 2, step: 0.02, get: () => k, set: (v) => { k = v; auto = false; check(); }, fmt: (v) => v.toFixed(2) },
          { type: 'slider', label: 'Point de départ', min: -2, max: 6, step: 0.1, get: () => b, set: (v) => { b = v; auto = false; check(); }, fmt: (v) => v.toFixed(1) },
          { type: 'button', label: () => auto ? '⏸ L’ordinateur apprend…' : '🤖 Laisser l’ordinateur apprendre (descente de gradient)', press: () => { auto = !auto; } },
          { type: 'button', primary: true, label: '✅ Vérifier ma prévision', press: verify },
        ],
        update(dt) {
          if (auto) {
            for (let i = 0; i < 3; i++) {
              let gk = 0, gb = 0;
              pts.forEach(([x, y]) => { const e = k * x + b - y; gk += 2 * e * x / n; gb += 2 * e / n; });
              k -= 0.004 * gk; b -= 0.06 * gb;
            }
            k = Math.max(0, Math.min(2, k)); b = Math.max(-2, Math.min(6, b));
            if (goodEnough()) { auto = false; k = +k.toFixed(2); b = +b.toFixed(1); if (!goodEnough()) { k = +kb.toFixed(2); b = +bb0.toFixed(1); } api.status('L’ordinateur a réduit l’erreur pas à pas ! Appuie sur « ✅ Vérifier » pour confirmer.', 'ok'); }
          }
        },
        draw(ctx, w, h, t) {
          bg(ctx, w, h, '#e6f6ff', '#d3ecff');
          P.axes(ctx, 'Jour', 'Niveau de l’eau (m)', 2, 2);
          ctx.fillStyle = '#ff5d5d22'; ctx.fillRect(P.X(0), P.Y(12), P.X(16) - P.X(0), P.Y(9) - P.Y(12));
          line(ctx, P.X(0), P.Y(9), P.X(16), P.Y(9), '#ff5d5d', 2, [6, 4]); txt(ctx, '⚠ Alerte 9 mètres', P.X(15.8), P.Y(9) - 10, 12, '#d33', 'right');
          line(ctx, P.X(0), P.Y(b), P.X(16), P.Y(k * 16 + b), '#2d6cdf', 4);
          pts.forEach(([x, y]) => { line(ctx, P.X(x), P.Y(y), P.X(x), P.Y(k * x + b), '#ff8a3d88', 2); circle(ctx, P.X(x), P.Y(y), 6, '#1aa0d8', '#fff'); });
          if (k > 0.05) { const d = (9 - b) / k; if (d > 0 && d < 16) { circle(ctx, P.X(d), P.Y(9), 8, '#fff', '#d33', 3); txt(ctx, `vers le jour ${d.toFixed(1)}`, P.X(d), P.Y(9) + 20, 13, '#d33'); } }
          const m = mse(k, b);
          const good = goodEnough();
          rr(ctx, 70, 30, 190, 40, 10, '#ffffffee', '#0002');
          txt(ctx, 'Erreur', 96, 50, 13, '#334'); bar(ctx, 120, 44, 100, 12, Math.min(1, m / 4), good ? '#36b37e' : '#ff8a3d');
          circle(ctx, 240, 50, 8, good ? '#36d36e' : '#ff5d5d');
        },
      };
    },
  },

  // 6 ─ 强化学习②
  {
    id: 'rl2', icon: '📦', title: 'Le robot livreur et l’escalier', tech: 'Apprentissage par renforcement', level: 2, zone: 'delivery',
    npc: 'Renarde du relais colis', intro: 'Mon robot livreur doit traverser l’escalier pour apporter le colis à la porte. Mais après tout cet entraînement, il tourne en rond pour gagner des points ! La règle des récompenses serait-elle mal écrite ?',
    goal: 'Modifie les règles de récompense, puis entraîne le robot pour qu’il apporte vraiment le colis à la 🚪.',
    note: { title: 'Bien choisir les récompenses', text: 'Une machine ne cherche que les points. Si chaque pas rapporte un point, elle tourne en rond pour en gagner sans jamais arriver. De bonnes récompenses lui font apprendre ce qu’on veut vraiment.', real: 'Pour créer l’IA des jeux vidéo et des robots, bien concevoir les récompenses est l’un des travaux les plus importants des ingénieurs.' },
    create(api) {
      const grid = ['....#..', '.#..#.G', '.#.....', 'S..#...'];
      const rw = { goal: 5, step: 1, wall: 0 };
      let res = null, anim = 0, state = 'idle';
      const train = () => {
        res = qlearn(grid, rw, { episodes: 500, eps: 0.25, seed: 5 });
        anim = 0; state = 'run';
        api.status('Entraîné 500 fois, voyons ce qu’il a appris…', '');
      };
      return {
        startStatus: 'Pour l’instant, chaque pas rapporte +1 point. Lance l’entraînement pour voir ce qui se passe ?',
        controls: [
          { type: 'slider', label: '🚪 Récompense : arriver à la porte', min: 0, max: 20, step: 1, get: () => rw.goal, set: (v) => { rw.goal = v; } },
          { type: 'slider', label: '👣 Récompense : chaque pas', min: -2, max: 2, step: 0.5, get: () => rw.step, set: (v) => { rw.step = v; }, fmt: (v) => (v > 0 ? '+' : '') + v },
          { type: 'slider', label: '🧱 Punition : se cogner au mur', min: -5, max: 0, step: 1, get: () => rw.wall, set: (v) => { rw.wall = v; } },
          { type: 'button', label: '🏋 S’entraîner 500 fois', primary: true, press: train, disabled: () => state === 'run' },
        ],
        update(dt) {
          if (state === 'run') {
            anim += dt * 4;
            if (anim >= res.path.length - 1) {
              anim = res.path.length - 1; state = 'done';
              if (res.reached) { api.status('Livré ! La règle des récompenses est corrigée !', 'ok'); setTimeout(() => api.win('Le robot livreur sait monter l’escalier avec le colis !'), 600); }
              else { api.sfx.bad(); api.status(rw.step > 0 ? 'Il tourne en rond pour « gagner des points » ! Comme chaque pas rapporte, ne jamais arriver est plus rentable. Mets « chaque pas » en négatif.' : 'Il n’a pas encore appris : change encore les récompenses ?', 'warn'); }
            }
          }
        },
        draw(ctx, w, h, t) {
          bg(ctx, w, h, '#fff4e0', '#ffe6c7');
          const cs = 64, ox = (w - 7 * cs) / 2, oy = 20;
          drawGrid(ctx, grid, ox, oy, cs, { floor: '#fffaf0', wall: '#d8b48a', wallE: '🧱', goal: '🚪' });
          if (res) {
            drawArrows(ctx, res, grid, ox, oy, cs);
            const i = Math.floor(anim), f = anim - i;
            const a = res.path[i], bq = res.path[Math.min(i + 1, res.path.length - 1)];
            ctx.strokeStyle = '#ff8a3d88'; ctx.lineWidth = 4; ctx.beginPath();
            res.path.slice(0, i + 1).forEach(([x, y], j) => { const px = ox + x * cs + cs / 2, py = oy + y * cs + cs / 2; j ? ctx.lineTo(px, py) : ctx.moveTo(px, py); }); ctx.stroke();
            emoji(ctx, '🤖', ox + (a[0] + (bq[0] - a[0]) * f) * cs + cs / 2, oy + (a[1] + (bq[1] - a[1]) * f) * cs + cs / 2, 38);
          } else emoji(ctx, '🤖', ox + cs / 2, oy + 3 * cs + cs / 2, 38);
          rr(ctx, 20, 290, w - 40, 58, 10, '#ffffffcc');
          txt(ctx, `Règles : porte +${rw.goal}   chaque pas ${rw.step > 0 ? '+' : ''}${rw.step}   mur ${rw.wall}`, w / 2, 308, 14, '#553');
          if (res) {
            const c = res.curve; const mx = Math.max(1, ...c.map(Math.abs));
            ctx.strokeStyle = '#4d96ff'; ctx.lineWidth = 1.5; ctx.beginPath();
            c.forEach((v, j) => { const x = 40 + j / c.length * (w - 80), y = 338 - v / mx * 10; j ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }); ctx.stroke();
          }
        },
      };
    },
  },

  // 7 ─ 基因工程①
  {
    id: 'ge1', icon: '🌾', title: 'Le riz qui résiste à la sécheresse', tech: 'Génie génétique', level: 1, zone: 'field',
    npc: 'Tata Chèvre la fermière', intro: 'Il n’a pas plu depuis longtemps, le riz est presque sec. Il paraît que le cactus a un « gène anti-sécheresse ». On peut le mettre dans le riz ?',
    goal: '① Découpe le bon gène dans l’ADN du cactus ; ② colle-le dans l’espace libre de l’ADN du riz.',
    note: { title: 'Génie génétique = couper et coller des gènes', text: 'Un gène est une petite « instruction » sur l’ADN. Les scientifiques peuvent découper un gène utile d’un être vivant et le mettre dans un autre.', real: 'Coton résistant aux insectes, riz doré (riche en vitamine A), bactéries qui fabriquent de l’insuline.' },
    create(api) {
      const cactus = [['🌵', 'Gène des épines', '#8bc34a'], ['💧', 'Gène anti-sécheresse', '#29b6f6'], ['🌸', 'Gène des fleurs', '#f48fb1'], ['🟢', 'Gène du vert', '#66bb6a']];
      const spots = ['Au milieu du gène de croissance', 'Espace libre ①', 'Au milieu du gène du grain', 'Espace libre ②'];
      let step = 0, gi = 0, si = 0, anim = 0;
      const cut = () => {
        if (gi !== 1) { api.sfx.bad(); api.status(['Le gène des épines couvrirait le riz d’épines : le fermier se piquerait !', '', 'Le gène des fleurs n’aide pas le riz contre la sécheresse.', 'Le gène du vert ne s’occupe que de la couleur, pas de l’eau.'][gi], 'warn'); return; }
        step = 1; anim = 0; api.sfx.good(); api.status('Découpé ! Maintenant, trouve où le coller dans l’ADN du riz.', 'ok'); api.rebuild();
      };
      const paste = () => {
        if (si === 0 || si === 2) { api.sfx.bad(); api.status('Coller au milieu d’un autre gène le casserait ! Il faut le coller dans un espace libre.', 'warn'); return; }
        step = 2; anim = 0; api.status('Réussi !', 'ok'); api.rebuild();
        setTimeout(() => api.win('Le nouveau riz résiste à la sécheresse : les champs redeviennent verts !'), 1200);
      };
      return {
        controls: [
          { type: 'choice', label: 'Choisis un gène du cactus', options: () => cactus.map((c) => c[0] + ' ' + c[1]), get: () => gi, set: (v) => { gi = v; }, hidden: () => step !== 0 },
          { type: 'button', label: '✂ Découper ce gène', primary: true, press: cut, hidden: () => step !== 0 },
          { type: 'choice', label: 'Où le coller dans l’ADN du riz ?', options: () => spots, get: () => si, set: (v) => { si = v; }, hidden: () => step !== 1 },
          { type: 'button', label: '📌 Coller', primary: true, press: paste, hidden: () => step !== 1 },
        ],
        update(dt) { anim += dt; },
        draw(ctx, w, h, t) {
          bg(ctx, w, h, step === 2 ? '#e8ffe0' : '#fff3d6', step === 2 ? '#c9f2b0' : '#f2dcae');
          // 仙人掌 DNA
          txt(ctx, '🌵 ADN du cactus', 20, 15, 14, '#553', 'left');
          cactus.forEach((c, i) => {
            const x = 30 + i * 125, y = 40;
            const hide = step > 0 && i === 1;
            const lift = step === 0 && i === gi ? -6 : 0;
            if (!hide) { rr(ctx, x, y + lift, 115, 40, 8, c[2], i === gi && step === 0 ? '#ff3d7f' : '#0002', i === gi && step === 0 ? 4 : 2); txt(ctx, c[0] + ' ' + c[1], x + 57, y + 20 + lift, 13, '#fff', 'center', '800'); }
            else rr(ctx, x, y, 115, 40, 8, null, '#0003', 2);
          });
          // 水稻 DNA
          txt(ctx, '🌾 ADN du riz', 20, 130, 14, '#553', 'left');
          const segs = [['Croissance', 30, 150], ['', 180, 60], ['Grain', 240, 150], ['', 390, 60], ['Racine', 450, 90]];
          const map = { 0: 0, 1: 1, 2: 2, 3: 3 };
          segs.forEach(([n, x, ww], i) => {
            rr(ctx, x, 150, ww, 40, 8, n ? '#c8a165' : '#f6ecd8', '#0002');
            if (n) txt(ctx, n, x + ww / 2, 170, 13, '#fff', 'center', '800');
          });
          if (step === 1) {
            const pos = [105, 210, 315, 420][si];
            const bob = Math.sin(t * 5) * 4;
            rr(ctx, pos - 55, 205 + bob, 110, 36, 8, '#29b6f6', '#ff3d7f', 3); txt(ctx, '💧Anti-sécheresse', pos, 223 + bob, 13, '#fff', 'center', '800');
            txt(ctx, '▲', pos, 198 + bob, 14, '#ff3d7f');
          }
          if (step === 2) { const pos = si === 1 ? 210 : 420; rr(ctx, pos - 30, 150, 60, 40, 8, '#29b6f6', '#fff', 3); txt(ctx, '💧', pos, 170, 18, '#fff'); }
          // 稻田
          for (let i = 0; i < 9; i++) {
            const x = 40 + i * 60, gro = step === 2 ? Math.min(1, anim / 1.2) : 0;
            const col = step === 2 ? `hsl(${50 + gro * 60}, 70%, ${45 - gro * 5}%)` : '#b59a5b';
            const hh = 30 + gro * 30;
            for (let j = -1; j <= 1; j++) { line(ctx, x, 345, x + j * 8, 345 - hh + Math.abs(j) * 8, col, 4); }
          }
          if (step !== 2) txt(ctx, '☀ Quelle sécheresse…', w - 60, 280, 14, '#a65');
        },
      };
    },
  },

  // 8 ─ 神经网络①
  {
    id: 'nn1', icon: '🌳', title: 'Trouver les arbres malades', tech: 'Réseau de neurones', level: 1, zone: 'park',
    npc: 'Gardien Écureuil du parc', intro: 'Certains arbres du parc sont malades : leurs feuilles jaunissent. Fabriquons le plus simple des « neurones artificiels » : il regarde la couleur d’une feuille et dit si l’arbre est malade.',
    goal: 'Règle le « poids » et le « biais » pour que le neurone juge correctement les 6 feuilles.',
    note: { title: 'Neurone = une note pondérée, puis une décision', text: 'Le neurone multiplie l’entrée par un « poids », ajoute un « biais », et répond « oui » si la note est assez haute. Ajuster les poids, c’est apprendre.', real: 'La reconnaissance des visages sur un téléphone ou des chats et des chiens par un appareil photo utilise énormément de neurones.' },
    create(api) {
      const leaves = [[0.1, 0], [0.22, 0], [0.38, 0], [0.62, 1], [0.78, 1], [0.92, 1]];
      let wgt = 1, bias = 0, solved = false;
      const sig = (z) => 1 / (1 + Math.exp(-z));
      const out = (x) => sig(wgt * x + bias);
      const check = () => {
        if (solved) return;
        const ok = leaves.filter(([x, y]) => (out(x) > 0.5 ? 1 : 0) === y).length;
        api.status(ok === 6 ? '6 / 6 ! On dirait que c’est bon : appuie sur « ✅ Vérifier ».' : `${ok} / 6 bonnes réponses. Une feuille jaune = « malade », une feuille verte = « en bonne santé ».`, '');
      };
      const verify = () => {
        if (solved) return;
        const ok = leaves.filter(([x, y]) => (out(x) > 0.5 ? 1 : 0) === y).length;
        if (ok === 6) { solved = true; api.sfx.good(); api.status('Les 6 feuilles sont bien jugées !', 'ok'); setTimeout(() => api.win('Les arbres malades sont trouvés et soignés à temps : le parc redevient vert !'), 600); }
        else { api.sfx.bad(); api.status(`Seulement ${ok} / 6. Astuce : un grand poids rend le neurone sensible au jaune, le biais déplace la limite.`, 'warn'); }
      };
      return {
        controls: [
          { type: 'slider', label: 'Poids (importance du jaune)', min: -10, max: 15, step: 0.5, get: () => wgt, set: (v) => { wgt = v; check(); } },
          { type: 'slider', label: 'Biais (seuil)', min: -12, max: 6, step: 0.5, get: () => bias, set: (v) => { bias = v; check(); } },
          { type: 'button', primary: true, label: '✅ Vérifier mon neurone', press: verify },
        ],
        draw(ctx, w, h, t) {
          bg(ctx, w, h, '#effbea', '#dff3d8');
          // 神经元示意图
          circle(ctx, 90, 90, 44, '#ffd23f', '#b88b00', 3); txt(ctx, 'Jaune', 90, 90, 15, '#553');
          line(ctx, 122, 90, 238, 90, wgt >= 0 ? '#4d96ff' : '#ff5d5d', 2 + Math.min(12, Math.abs(wgt)));
          txt(ctx, '× poids ' + wgt, 180, 70, 13, '#334');
          circle(ctx, 280, 90, 50, '#fff', '#7a5cff', 4); txt(ctx, 'Neurone', 280, 78, 14, '#5a3fd1'); txt(ctx, 'biais ' + bias, 280, 104, 12, '#5a3fd1');
          line(ctx, 320, 90, 400, 90, '#7a5cff', 4); txt(ctx, 'Malade ?', 450, 90, 16, '#5a3fd1');
          // 叶子
          leaves.forEach(([x, y], i) => {
            const cx = 60 + i * 88, cy = 210;
            const col = `hsl(${110 - x * 65}, 70%, ${42 + x * 10}%)`;
            ctx.save(); ctx.translate(cx, cy); ctx.rotate(-0.5 + Math.sin(t * 2 + i) * 0.08);
            ctx.beginPath(); ctx.ellipse(0, 0, 18, 30, 0, 0, Math.PI * 2); ctx.fillStyle = col; ctx.fill();
            line(ctx, 0, -26, 0, 30, '#0003', 2); ctx.restore();
            const o = out(x); const pred = o > 0.5 ? 1 : 0;
            bar(ctx, cx - 30, 255, 60, 10, o, pred ? '#ff8a3d' : '#36b37e');
            txt(ctx, pred ? 'Malade' : 'En forme', cx, 280, 13, pred ? '#d2691e' : '#2a8a3a');
            txt(ctx, pred === y ? '✔' : '✘', cx, 304, 18, pred === y ? '#2a8a3a' : '#e33', 'center', '800');
          });
          txt(ctx, 'Note = niveau de jaune × poids + biais', w / 2, 325, 12, '#445'); txt(ctx, 'si la note est plus grande que 0, l’arbre est « malade »', w / 2, 346, 12, '#445');
        },
      };
    },
  },

  // 9 ─ 决策树②
  {
    id: 'dt2', icon: '🏭', title: 'L’arbre de tri du centre de recyclage', tech: 'Arbre de décision', level: 2, zone: 'recycle',
    npc: 'Chef Raton du centre de tri', intro: 'Au centre de recyclage, c’est plus compliqué : plastique, papier, métal, et même des choses sales ! Une seule question ne suffit plus : aide-moi à construire un arbre de décision à plusieurs étages.',
    goal: 'Choisis une question pour chaque nœud de l’arbre, pour ranger les 12 objets dans les 4 bacs avec 100 % de réussite.',
    note: { title: 'Arbre de décision à plusieurs étages', text: 'Si une question ne suffit pas, on en pose une autre. L’ordre compte : on pose d’abord la question qui sépare le mieux.', real: 'Les ordinateurs font « pousser » des arbres de décision à partir des données, pour repérer les spams ou évaluer le risque d’un prêt.' },
    create(api) {
      const L = { p: 'Plastique', z: 'Papier', m: 'Métal', o: 'Autres' };
      const items = [
        ['🧴', 'plastic', 0, 0, 'p'], ['🍱', 'plastic', 1, 0, 'o'], ['📰', 'paper', 0, 0, 'z'], ['🧻', 'paper', 1, 0, 'o'],
        ['🥫', 'metal', 0, 0, 'm'], ['🍳', 'metal', 0, 1, 'm'], ['📦', 'paper', 0, 1, 'z'], ['🪑', 'plastic', 0, 1, 'p'],
        ['🧽', 'plastic', 1, 0, 'o'], ['🥛', 'paper', 0, 0, 'z'], ['🛍️', 'plastic', 0, 0, 'p'], ['🔩', 'metal', 0, 0, 'm'],
      ].map(([e, mat, dirty, big, lab]) => ({ e, mat, dirty, big, lab }));
      const Q = [['(plus de question : c’est un bac)', null], ['C’est sale ?', (it) => it.dirty], ['C’est du plastique ?', (it) => it.mat === 'plastic'], ['C’est du papier ?', (it) => it.mat === 'paper'], ['C’est du métal ?', (it) => it.mat === 'metal'], ['C’est gros ?', (it) => it.big]];
      const q = {}; q[0] = 0;
      let sel = 0, tested = null;
      const isQ = (id) => id < 7 && q[id] > 0;
      const active = () => { const out = []; const walk = (id) => { out.push(id); if (isQ(id)) { walk(2 * id + 1); walk(2 * id + 2); } }; walk(0); return out.filter((id) => id < 7); };
      const leafOf = (it) => { let id = 0; while (isQ(id)) id = Q[q[id]][1](it) ? 2 * id + 1 : 2 * id + 2; return id; };
      const leafLabel = () => {
        const m = {};
        items.forEach((it) => { const l = leafOf(it); (m[l] = m[l] || {})[it.lab] = (m[l][it.lab] || 0) + 1; });
        const lab = {}; for (const l in m) lab[l] = Object.entries(m[l]).sort((a, b) => b[1] - a[1])[0][0];
        return { m, lab };
      };
      const accuracy = () => { const { lab } = leafLabel(); return items.filter((it) => lab[leafOf(it)] === it.lab).length / items.length; };
      const nodeName = (id) => { const path = []; let c = id; while (c > 0) { const p = Math.floor((c - 1) / 2); path.unshift(c === 2 * p + 1 ? 'oui' : 'non'); c = p; } return 'Étage ' + (path.length + 1) + '' + (path.length ? '·' + path.join('→') : ' (racine)'); };
      return {
        startStatus: 'Choisis d’abord un nœud, puis la question qu’il doit poser.',
        controls: [
          { type: 'choice', label: 'Choisir un nœud', options: () => active().map(nodeName), get: () => Math.max(0, active().indexOf(sel)), set: (v) => { sel = active()[v]; } },
          { type: 'choice', label: 'Quelle question pour ce nœud ?', options: () => Q.map((x) => x[0]), get: () => q[sel] || 0, set: (v) => { q[sel] = v; for (let id = 0; id < 7; id++) if (!active().includes(id)) delete q[id]; tested = null; } },
          { type: 'button', label: '▶ Tester le tri', primary: true, press: () => {
            tested = accuracy();
            if (tested === 1) { api.status('100 % juste ! Ton arbre de décision est génial !', 'ok'); setTimeout(() => api.win('Toutes les machines du centre de recyclage fonctionnent !'), 600); }
            else { api.sfx.bad(); api.status(`${Math.round(tested * 100)} % de réussite. Astuce : sors d’abord les objets « sales », puis trie par matière.`, 'warn'); }
          } },
        ],
        draw(ctx, w, h, t) {
          bg(ctx, w, h, '#eef3ff', '#e6f7f1');
          const { m, lab } = leafLabel();
          const pos = (id) => { const d = Math.floor(Math.log2(id + 1)); const idx = id - (2 ** d - 1); return [(idx + 0.5) / 2 ** d * w, 30 + d * 72]; };
          const draw = (id) => {
            const [x, y] = pos(id);
            if (isQ(id)) {
              for (const c of [2 * id + 1, 2 * id + 2]) { const [cx, cy] = pos(c); line(ctx, x, y, cx, cy, '#99a', 2); txt(ctx, c === 2 * id + 1 ? 'oui' : 'non', (x + cx) / 2 - 8, (y + cy) / 2, 11, c === 2 * id + 1 ? '#2a8a3a' : '#b33'); draw(c); }
              rr(ctx, x - 52, y - 15, 104, 30, 10, '#ffd23f', id === sel ? '#ff3d7f' : '#b88b00', id === sel ? 4 : 2);
              txt(ctx, Q[q[id]][0], x, y, 13, '#4a3500', 'center', '800');
            } else {
              const l = lab[id]; const cnt = m[id] ? Object.values(m[id]).reduce((a, b) => a + b, 0) : 0;
              const col = { p: '#4d96ff', z: '#c8a165', m: '#9aa3ad', o: '#7d6b5d' }[l] || '#ddd';
              rr(ctx, x - 30, y - 14, 60, 28, 8, col, id === sel ? '#ff3d7f' : '#0002', id === sel ? 4 : 2);
              txt(ctx, l ? '🗑' + L[l] : 'vide', x, y, 12, '#fff', 'center', '800');
              if (m[id]) {
                const its = items.filter((it) => leafOf(it) === id);
                its.forEach((it, j) => { emoji(ctx, it.e, x - (its.length - 1) * 7 + j * 14, y + 26, 13); if (tested !== null && lab[id] !== it.lab) txt(ctx, '✘', x - (its.length - 1) * 7 + j * 14, y + 40, 10, '#e33'); });
                txt(ctx, cnt + ' obj.', x, y - 22, 10, '#556');
              }
            }
          };
          draw(0);
          const acc = accuracy();
          rr(ctx, w - 150, h - 40, 140, 30, 10, '#fff', '#0002'); txt(ctx, 'Réussite ' + Math.round(acc * 100) + '%', w - 80, h - 25, 14, acc === 1 ? '#2a8a3a' : '#c33', 'center', '800');
          txt(ctx, 'Objets à trier :' + items.map((i) => i.e).join(''), 12, h - 25, 13, '#334', 'left');
        },
      };
    },
  },

  // 10 ─ 合成生物学①
  {
    id: 'sb1', icon: '🦠', title: 'La petite bactérie qui mange le plastique', tech: 'Biologie synthétique', level: 1, zone: 'harbor',
    npc: 'Capitaine Phoque du port', intro: 'La mer est pleine de déchets plastiques et les petits poissons tombent malades ! Peut-on assembler, comme des briques, une bactérie qui « mange » le plastique ?',
    goal: 'Place les trois « briques de gènes » dans l’ordre : promoteur (interrupteur) → gène mange-plastique → terminateur (point final).',
    note: { title: 'Biologie synthétique = construire avec des briques de gènes', text: 'Le promoteur est l’interrupteur, le gène est la tâche à faire, le terminateur est le point final. Assemblées dans l’ordre, la cellule fait ce qu’on a conçu.', real: 'Les scientifiques ont vraiment trouvé une enzyme qui décompose le plastique (PETase), et utilisent des bactéries pour fabriquer des médicaments et des matériaux écologiques.' },
    create(api) {
      const parts = [['❓ Vide', '#ddd'], ['▶ Promoteur (interrupteur)', '#7ac74f'], ['🍽 Gène mange-plastique', '#4d96ff'], ['💡 Gène lumineux', '#ffd23f'], ['🦨 Gène qui pue', '#a1887f'], ['⏹ Terminateur (point final)', '#ff6b6b']];
      const slot = [0, 0, 0];
      let ok = false, anim = 0;
      const test = () => {
        const s = slot;
        if (s.includes(0)) { api.sfx.bad(); api.status('Il reste une place vide : les trois briques doivent être placées.', 'warn'); return; }
        if (s[0] !== 1) { api.sfx.bad(); api.status('La première brique doit être le « promoteur » : c’est l’interrupteur qui allume le gène !', 'warn'); return; }
        if (s[2] !== 5) { api.sfx.bad(); api.status('La dernière brique doit être le « terminateur » : il dit à la cellule que c’est fini.', 'warn'); return; }
        if (s[1] === 3) { api.sfx.bad(); api.status('La bactérie brille, c’est joli… mais le plastique est toujours là ! Prends le gène mange-plastique.', 'warn'); return; }
        if (s[1] === 4) { api.sfx.bad(); api.status('Pouah, ça pue ! Ce gène-là, on ne peut pas l’utiliser.', 'warn'); return; }
        if (s[1] !== 2) { api.sfx.bad(); api.status('Au milieu, il faut le gène qui fait vraiment le travail.', 'warn'); return; }
        ok = true; anim = 0; api.status('Conception réussie ! La bactérie mange le plastique !', 'ok');
        setTimeout(() => api.win('L’eau du port est propre, les petits poissons sont revenus !'), 1800);
      };
      return {
        controls: [
          ...[0, 1, 2].map((i) => ({ type: 'choice', label: `Brique ${i + 1}`, options: () => parts.map((p) => p[0]), get: () => slot[i], set: (v) => { slot[i] = v; ok = false; } })),
          { type: 'button', label: '🧪 Tester dans la bactérie', primary: true, press: test },
        ],
        update(dt) { anim += dt; },
        draw(ctx, w, h, t) {
          bg(ctx, w, h, '#dff4ff', '#a9dcf5');
          // 质粒（DNA 环）
          txt(ctx, 'Les briques de gènes de la bactérie', w / 2, 22, 15, '#235');
          line(ctx, 40, 90, w - 40, 90, '#335', 4);
          slot.forEach((p, i) => {
            const x = 60 + i * 160, y = 60;
            const [name, col] = parts[p];
            rr(ctx, x, y, 140, 60, 10, col, '#0003', 2);
            txt(ctx, name, x + 70, y + 30, 13, p === 0 ? '#888' : '#fff', 'center', '800');
            if (i < 2) txt(ctx, '→', x + 150, y + 30, 18, '#335');
          });
          // 海水和塑料
          const clean = ok ? Math.min(1, anim / 1.6) : 0;
          for (let i = 0; i < 7; i++) {
            const x = 50 + i * 72 + Math.sin(t + i) * 6, y = 220 + (i % 3) * 30 + Math.cos(t * 1.3 + i) * 4;
            ctx.globalAlpha = 1 - clean;
            emoji(ctx, ['🧴', '🛍️', '🥤'][i % 3], x, y, 28);
            ctx.globalAlpha = 1;
          }
          if (ok) for (let i = 0; i < 12; i++) { const a = t * 1.5 + i; const x = w / 2 + Math.cos(a) * (120 + i * 8), y = 250 + Math.sin(a * 1.3) * 50; circle(ctx, x, y, 7, '#8be28b', '#2a8a3a'); circle(ctx, x + 2, y - 2, 1.5, '#000'); }
          if (clean >= 1) { emoji(ctx, '🐟', 120 + Math.sin(t) * 40, 300, 30); emoji(ctx, '🐠', 400 - Math.sin(t) * 40, 230, 30); }
        },
      };
    },
  },

  // 11 ─ 神经网络②
  {
    id: 'nn2', icon: '🏥', title: 'Lire les radios', tech: 'Réseau de neurones', level: 2, zone: 'hospital',
    npc: 'Docteur Girafe de l’hôpital', intro: 'Il y a tant de radios à lire chaque jour que les médecins sont débordés. La taille et la luminosité des ombres sont mélangées : une seule droite ne peut pas les séparer. Essayons un réseau de neurones à plusieurs couches !',
    goal: 'Ajoute des « neurones cachés », lance l’entraînement et atteins 95 % de bonnes réponses.',
    note: { title: 'Réseau de neurones à plusieurs couches', text: 'Un seul neurone ne trace qu’une droite. Beaucoup de neurones reliés en couches apprennent des règles toutes tordues. S’entraîner, c’est réduire les erreurs encore et encore.', real: 'L’IA aide les médecins à lire les radios et les scanners, et à repérer les pneumonies et les cancers débutants.' },
    create(api) {
      const r = rng(21);
      const data = [];
      while (data.length < 90) { const x = r() * 2 - 1, y = r() * 2 - 1; const d = Math.hypot(x * 1.1, y); if (Math.abs(d - 0.6) < 0.08) continue; data.push([x, y, d < 0.6 ? 1 : 0]); }
      let H = 0, net = null, training = false, losses = [], acc = 0, solved = false, epochs = 0;
      const init = () => {
        const rr2 = rng(99 + H);
        const g = () => gauss(rr2) * 1.2;
        net = { W1: Array.from({ length: H }, () => [g(), g()]), b1: Array.from({ length: H }, () => g() * 0.5), W2: Array.from({ length: H }, () => g()), w0: [g() * 0.3, g() * 0.3], b2: 0 };
        losses = []; epochs = 0; acc = evalAcc();
      };
      const fwd = (x, y) => {
        const hdn = net.W1.map((wv, j) => Math.tanh(wv[0] * x + wv[1] * y + net.b1[j]));
        let z = net.b2 + (H === 0 ? net.w0[0] * x + net.w0[1] * y : 0);
        for (let j = 0; j < H; j++) z += net.W2[j] * hdn[j];
        return { hdn, o: 1 / (1 + Math.exp(-z)) };
      };
      const evalAcc = () => data.filter(([x, y, l]) => (fwd(x, y).o > 0.5 ? 1 : 0) === l).length / data.length;
      const trainStep = (lr) => {
        const gW1 = net.W1.map(() => [0, 0]), gb1 = net.b1.map(() => 0), gW2 = net.W2.map(() => 0), gw0 = [0, 0]; let gb2 = 0, loss = 0;
        for (const [x, y, l] of data) {
          const { hdn, o } = fwd(x, y);
          loss += -(l * Math.log(o + 1e-9) + (1 - l) * Math.log(1 - o + 1e-9));
          const dz = o - l; gb2 += dz;
          if (H === 0) { gw0[0] += dz * x; gw0[1] += dz * y; }
          for (let j = 0; j < H; j++) { gW2[j] += dz * hdn[j]; const dh = dz * net.W2[j] * (1 - hdn[j] ** 2); gW1[j][0] += dh * x; gW1[j][1] += dh * y; gb1[j] += dh; }
        }
        const n = data.length;
        net.b2 -= lr * gb2 / n; net.w0[0] -= lr * gw0[0] / n; net.w0[1] -= lr * gw0[1] / n;
        for (let j = 0; j < H; j++) { net.W2[j] -= lr * gW2[j] / n; net.W1[j][0] -= lr * gW1[j][0] / n; net.W1[j][1] -= lr * gW1[j][1] / n; net.b1[j] -= lr * gb1[j] / n; }
        return loss / n;
      };
      init();
      const heat = document.createElement('canvas'); heat.width = 48; heat.height = 48; const hctx = heat.getContext('2d');
      const img = hctx.createImageData(48, 48);
      let lastHeat = -1;
      return {
        startStatus: 'Pas encore de neurone caché : on ne peut tracer qu’une droite. Essaie d’entraîner ?',
        controls: [
          { type: 'slider', label: 'Nombre de neurones cachés', min: 0, max: 8, step: 1, get: () => H, set: (v) => { H = v; training = false; init(); } },
          { type: 'button', label: () => training ? '⏸ Pause' : '▶ Lancer l’entraînement', primary: true, press: () => { training = !training; } },
          { type: 'button', label: '🔄 Recommencer au hasard', press: () => { training = false; init(); } },
        ],
        update(dt) {
          if (!training || solved) return;
          let l = 0;
          for (let i = 0; i < 25; i++) { l = trainStep(H === 0 ? 0.8 : 1.2); epochs++; }
          losses.push(l); if (losses.length > 200) losses.shift();
          acc = evalAcc();
          if (acc >= 0.95) { solved = true; training = false; api.status(`${Math.round(acc * 100)} % de bonnes réponses ! Le réseau a appris !`, 'ok'); setTimeout(() => api.win('L’IA aide les médecins à lire les radios : les patients sont soignés plus vite !'), 700); }
          else if (H === 0 && epochs > 1500) api.status('Une droite ne peut en séparer qu’une partie… ajoute quelques neurones cachés !', 'warn');
          else if (H > 0 && epochs > 6000) api.status('Ça bloque un peu : essaie « Recommencer au hasard » ou ajoute des neurones.', 'warn');
        },
        draw(ctx, w, h, t) {
          bg(ctx, w, h, '#f1f4ff', '#e6ecff');
          const box = { x: 20, y: 20, s: 300 };
          if (epochs !== lastHeat) {
            lastHeat = epochs;
            for (let j = 0; j < 48; j++) for (let i = 0; i < 48; i++) {
              const o = fwd(i / 47 * 2 - 1, 1 - j / 47 * 2).o; const k = (j * 48 + i) * 4;
              img.data[k] = 120 + 135 * o; img.data[k + 1] = 200 - 80 * o; img.data[k + 2] = 140 - 40 * o; img.data[k + 3] = 255;
            }
            hctx.putImageData(img, 0, 0);
          }
          ctx.imageSmoothingEnabled = true; ctx.drawImage(heat, box.x, box.y, box.s, box.s);
          rr(ctx, box.x, box.y, box.s, box.s, 4, null, '#0003', 2);
          data.forEach(([x, y, l]) => {
            const px = box.x + (x + 1) / 2 * box.s, py = box.y + (1 - (y + 1) / 2) * box.s;
            const right = (fwd(x, y).o > 0.5 ? 1 : 0) === l;
            circle(ctx, px, py, 5, l ? '#e53935' : '#2e7d32', right ? '#fff' : '#000', right ? 1.5 : 3);
          });
          txt(ctx, 'Taille de l’ombre →', box.x + box.s / 2, box.y + box.s + 11, 11, '#556');
          // 网络结构
          const nx = 350;
          txt(ctx, 'Structure du réseau', nx + 90, 30, 13, '#334');
          const inY = [90, 150], hy = (j) => 50 + (j + 0.5) * (180 / Math.max(1, H));
          inY.forEach((y) => circle(ctx, nx + 10, y, 10, '#ffd23f'));
          for (let j = 0; j < H; j++) { inY.forEach((y) => line(ctx, nx + 10, y, nx + 90, hy(j), '#7a5cff66', 1.5)); line(ctx, nx + 90, hy(j), nx + 170, 120, '#7a5cff66', 1.5); circle(ctx, nx + 90, hy(j), 9, '#b9a8ff'); }
          if (H === 0) inY.forEach((y) => line(ctx, nx + 10, y, nx + 170, 120, '#7a5cff66', 2));
          circle(ctx, nx + 170, 120, 12, '#ff8a3d');
          txt(ctx, 'Entrées', nx + 10, 175, 11, '#556'); txt(ctx, 'Couche cachée ' + H, nx + 90, 245, 11, '#556'); txt(ctx, 'Pneumonie ?', nx + 170, 145, 11, '#556');
          // 指标
          txt(ctx, 'Réussite ' + Math.round(acc * 100) + '%', nx + 90, 272, 18, acc >= 0.95 ? '#2a8a3a' : '#334', 'center', '800');
          bar(ctx, nx, 288, 180, 10, acc, acc >= 0.95 ? '#36b37e' : '#7a5cff');
          line(ctx, nx + 180 * 0.95, 284, nx + 180 * 0.95, 302, '#e55', 2);
          if (losses.length > 1) { const mx = Math.max(...losses); ctx.strokeStyle = '#ff5d5d'; ctx.lineWidth = 2; ctx.beginPath(); losses.forEach((v, i) => { const x = nx + i / 200 * 180, y = 345 - v / mx * 30; i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }); ctx.stroke(); txt(ctx, 'Erreur (plus c’est bas, mieux c’est)', nx + 90, 352, 10, '#a55'); }
          circle(ctx, 30, 344, 5, '#e53935'); txt(ctx, 'Pneumonie', 40, 344, 11, '#334', 'left'); circle(ctx, 120, 344, 5, '#2e7d32'); txt(ctx, 'En forme', 130, 344, 11, '#334', 'left');
        },
      };
    },
  },

  // 12 ─ 数字生物学①
  {
    id: 'db1', icon: '💻', title: 'Le test de médicament dans l’ordinateur', tech: 'Biologie numérique', level: 1, zone: 'lab',
    npc: 'Professeur Hibou du labo', intro: 'Nous avons un nouveau médicament qui tue les mauvaises bactéries. Mais trop de médicament abîme les bonnes cellules, et pas assez ne tue pas les bactéries. Faisons d’abord une « expérience virtuelle » dans l’ordinateur pour trouver le bon dosage !',
    goal: 'Choisis la dose et le nombre de jours, puis simule : zéro bactérie, et les bonnes cellules restent au-dessus de 70 %.',
    note: { title: 'Biologie numérique = faire des expériences de biologie dans l’ordinateur', text: 'On décrit les cellules et le médicament avec un modèle mathématique : l’ordinateur fait des milliers d’essais en une seconde, puis on teste la meilleure idée pour de vrai.', real: 'Les laboratoires pharmaceutiques simulent sur ordinateur pour trier de nouveaux médicaments et prévoir les doses, ce qui économise du temps et des expériences sur les animaux.' },
    create(api) {
      let dose = 2, di = 0, res = null, scan = null, anim = 0;
      const daysOpt = [3, 5, 7];
      const sim = (d, days) => {
        let B = 40, Hh = 100, minH = 100; const tr = [];
        for (let t = 0; t < 14; t++) {
          const on = t < days; B = B * 1.5 * Math.exp(on ? -0.3 * d : 0); if (B < 0.5) B = 0;
          if (on) Hh -= 0.3 * d * d; Hh -= Math.min(B, 300) * 0.04; Hh += (100 - Hh) * 0.2; Hh = Math.max(0, Math.min(100, Hh));
          minH = Math.min(minH, Hh); tr.push([B, Hh]);
        }
        return { tr, cured: B === 0, minH, ok: B === 0 && minH >= 70 };
      };
      const run = () => {
        res = sim(dose, daysOpt[di]); anim = 0;
        if (res.ok) { api.status(`Zéro bactérie, bonnes cellules au minimum à ${Math.round(res.minH)} %. Bon traitement trouvé !`, 'ok'); setTimeout(() => api.win('Le bon usage du médicament est trouvé : il peut aider les malades sans danger !'), 2200); }
        else if (!res.cured) api.status(`Les bactéries ne sont pas toutes mortes et elles repoussent ! Dose trop faible ou pas assez de jours.`, 'warn');
        else api.status(`Les bactéries sont mortes, mais il ne reste que ${Math.round(res.minH)} % de bonnes cellules : le médicament est trop fort !`, 'warn');
      };
      return {
        controls: [
          { type: 'slider', label: '💊 Dose par jour (mg)', min: 0, max: 10, step: 1, get: () => dose, set: (v) => { dose = v; } },
          { type: 'choice', label: '📅 Nombre de jours', options: () => daysOpt.map((d) => d + ' j'), get: () => di, set: (v) => { di = v; } },
          { type: 'button', label: '💻 Simuler', primary: true, press: run },
          { type: 'button', label: '🔍 Simuler toutes les doses d’un coup', press: () => { scan = Array.from({ length: 11 }, (_, d) => sim(d, daysOpt[di])); api.status('L’ordinateur a essayé 11 doses d’un coup ! Regarde laquelle est verte ✔, puis choisis-la pour la simuler.', ''); } },
        ],
        update(dt) { anim += dt; },
        draw(ctx, w, h, t) {
          bg(ctx, w, h, '#f3f0ff', '#e7f6ff');
          const P = plotter({ x: 50, y: 20, w: 300, h: 220 }, 0, 14, 0, 100);
          P.axes(ctx, 'Jours', 'Quantité', 2, 25);
          line(ctx, P.X(0), P.Y(70), P.X(14), P.Y(70), '#36b37e', 1.5, [5, 4]); txt(ctx, '70%', P.X(14) + 4, P.Y(70), 10, '#2a8a3a', 'left');
          if (res) {
            const n = Math.min(14, Math.floor(anim * 8) + 1);
            for (const [idx, col] of [[0, '#e53935'], [1, '#2e7d32']]) {
              ctx.strokeStyle = col; ctx.lineWidth = 3; ctx.beginPath();
              res.tr.slice(0, n).forEach((v, i) => { const x = P.X(i + 1), y = P.Y(Math.min(100, v[idx])); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }); ctx.stroke();
            }
            ctx.fillStyle = '#7a5cff22'; ctx.fillRect(P.X(0), P.Y(100), P.X(daysOpt[di]) - P.X(0), P.Y(0) - P.Y(100));
          }
          txt(ctx, '🦠 Mauvaises bactéries', 380, 40, 13, '#e53935', 'left'); txt(ctx, '💚 Bonnes cellules', 380, 62, 13, '#2e7d32', 'left'); txt(ctx, 'Violet = traitement', 392, 84, 12, '#7a5cff', 'left');
          // 细胞小动画
          for (let i = 0; i < 12; i++) {
            const bad = res ? (res.tr[Math.min(13, Math.floor(anim * 8))][0] > i * 6) : i < 6;
            const x = 390 + (i % 4) * 36, y = 130 + Math.floor(i / 4) * 34 + Math.sin(t * 3 + i) * 3;
            emoji(ctx, bad ? '🦠' : '🟢', x, y, 22);
          }
          if (scan) {
            txt(ctx, `${daysOpt[di]} jours, résultats pour chaque dose :`, 20, 275, 12, '#334', 'left');
            scan.forEach((s, d) => {
              const x = 30 + d * 47;
              rr(ctx, x, 290, 40, 40, 8, s.ok ? '#c8f7c5' : '#ffd6d6', d === dose ? '#7a5cff' : '#0002', d === dose ? 3 : 1);
              txt(ctx, d + 'mg', x + 20, 302, 11, '#334'); txt(ctx, s.ok ? '✔' : (s.cured ? '!' : '✘'), x + 20, 320, 13, s.ok ? '#2a8a3a' : '#c33', 'center', '800');
            });
          }
        },
      };
    },
  },

  // 13 ─ DNA② / 基因工程②
  {
    id: 'dna2', icon: '🧬', title: 'Réparer un gène abîmé', tech: 'ADN · Édition génétique', level: 2, zone: 'clinic',
    npc: 'Docteur Panda de la clinique génétique', intro: 'Le petit lapin Lulu est malade, parce que deux « lettres » d’un de ses gènes sont mal écrites. Avec les ciseaux génétiques (CRISPR), trouvons les erreurs et corrigeons-les !',
    goal: 'Compare le gène sain et le gène de Lulu, trouve les 2 lettres différentes et remplace-les par les bonnes.',
    note: { title: 'Édition génétique = corriger des lettres de l’ADN', text: 'Une seule lettre fausse peut rendre malade. CRISPR est comme une paire de ciseaux très précise : elle trouve l’endroit, coupe et remplace par la bonne lettre.', real: 'Les scientifiques utilisent déjà l’édition génétique pour soigner des maladies héréditaires comme la drépanocytose.' },
    create(api) {
      const good = 'ATGGCTTACGATCGTA'.split('');
      const pat = good.slice(); pat[4] = 'A'; pat[11] = 'G';
      let pos = 0, mag = false, fixed = 0, done = false, cut = -1, cutT = 0;
      const put = (b) => {
        if (done) return;
        if (pat[pos] === good[pos]) { api.sfx.bad(); api.status(`La lettre n°${pos + 1} était déjà correcte, pas besoin de la changer.`, 'warn'); return; }
        if (b !== good[pos]) { api.sfx.bad(); api.status(`${b} n’est pas la bonne lettre : regarde ce qu’il y a à cet endroit dans le gène sain, en haut.`, 'warn'); return; }
        cut = pos; cutT = 0; pat[pos] = b; fixed++; api.sfx.good();
        if (fixed >= 2) { done = true; api.status('Les deux erreurs sont réparées !', 'ok'); setTimeout(() => api.win('Lulu est guéri et rentre chez lui en sautillant !'), 1200); }
        else api.status('Une de réparée ! Il reste une erreur.', 'ok');
      };
      return {
        startStatus: 'Déplace les ciseaux génétiques sur la lettre fausse. Tu ne vois pas ? Essaie la loupe !',
        controls: [
          { type: 'slider', label: '✂ Position des ciseaux', min: 1, max: 16, step: 1, get: () => pos + 1, set: (v) => { pos = v - 1; } },
          ...['A', 'T', 'C', 'G'].map((b) => ({ type: 'button', label: `Remplacer par ${b}`, press: () => put(b) })),
          { type: 'button', label: '🔍 Loupe (montrer les différences)', press: () => { mag = true; api.status('Les cadres rouges montrent où le gène est différent du gène sain !', ''); } },
        ],
        update(dt) { cutT += dt; },
        draw(ctx, w, h, t) {
          bg(ctx, w, h, '#f0fff8', '#e5f3ff');
          const gap = 32, x0 = w / 2 - 7.5 * gap;
          txt(ctx, 'Gène sain', 20, 50, 13, '#2a8a3a', 'left');
          txt(ctx, 'Gène de Lulu', 20, 150, 13, '#b33', 'left');
          for (let i = 0; i < 16; i++) {
            const x = x0 + i * gap;
            baseTile(ctx, good[i], x, 80, 28);
            const diff = pat[i] !== good[i];
            const jump = cut === i ? Math.max(0, 1 - cutT * 2) * -14 : 0;
            baseTile(ctx, pat[i], x, 180 + jump, 28, false, mag && diff);
            txt(ctx, String(i + 1), x, 205, 9, '#889');
          }
          const sx = x0 + pos * gap;
          emoji(ctx, '✂️', sx, 230 + Math.sin(t * 6) * 3, 26);
          line(ctx, sx, 160, sx, 215, '#ff3d7f88', 2, [3, 3]);
          rr(ctx, 30, 270, w - 60, 70, 12, '#ffffffcc');
          emoji(ctx, done ? '🐰' : '🤒', 80, 305, 40);
          txt(ctx, done ? 'Lulu est guéri !' : `Réparées : ${fixed} / 2`, 120, 305, 16, done ? '#2a8a3a' : '#445', 'left');
        },
      };
    },
  },

  // 14 ─ 强化学习③（双人合作）
  {
    id: 'rl3', icon: '⛰️', title: 'Le robot sauveteur de la montagne', tech: 'Apprentissage par renforcement', level: 3, zone: 'mountain',
    npc: 'Capitaine Cerf de l’équipe de montagne', intro: 'Un petit animal est blessé dans la montagne ! Le robot sauveteur doit trouver le chemin en évitant les chutes de pierres. Bleuet s’occupe des récompenses, Citron de l’entraînement : entraînez-le ensemble !',
    goal: 'Le robot doit atteindre le blessé 🆘 sans jamais passer par les chutes de pierres 🪨. (À deux : Bleuet règle les récompenses, Citron l’entraînement.)',
    note: { title: 'Entraîner une IA en équipe', text: 'La récompense dit à l’IA ce qui est bien et ce qui est dangereux ; l’« exploration » lui donne le courage d’essayer de nouveaux chemins ; et il faut assez d’entraînement pour qu’elle apprenne. Il faut bien régler les trois.', real: 'Robots sauveteurs, rovers sur Mars, drones qui livrent des médicaments : tous doivent apprendre à trouver un chemin sûr dans des endroits dangereux.' },
    create(api) {
      const grid = ['S....#...', '.RRR.#.#.', '.R.R...#.', '...RRR.#.', '.#.....RG', '.#.#####.'];
      const rw = { goal: 10, step: -0.2, wall: -1, rock: 0 };
      let eps = 0.1, eps2 = 20, res = null, anim = 0, state = 'idle';
      return {
        startStatus: 'Pour l’instant, les pierres ne coûtent aucun point et il y a très peu d’entraînement. Essaie pour voir ?',
        controls: [
          { type: 'slider', label: '🆘 Récompense : trouver le blessé', min: 0, max: 20, step: 1, owner: 1, get: () => rw.goal, set: (v) => { rw.goal = v; } },
          { type: 'slider', label: '🪨 Punition : chute de pierres', min: -10, max: 0, step: 1, owner: 1, get: () => rw.rock, set: (v) => { rw.rock = v; } },
          { type: 'slider', label: '🧭 Exploration', min: 0, max: 0.6, step: 0.05, owner: 2, get: () => eps, set: (v) => { eps = v; }, fmt: (v) => Math.round(v * 100) + '%' },
          { type: 'slider', label: '🏋 Nombre d’entraînements', min: 20, max: 1500, step: 20, owner: 2, get: () => eps2, set: (v) => { eps2 = v; } },
          { type: 'button', label: '🚁 S’entraîner et partir', primary: true, disabled: () => state === 'run', press: () => {
            res = qlearn(grid, rw, { episodes: eps2, eps, maxSteps: 60, alpha: 0.5, gamma: 0.95, seed: 13 });
            anim = 0; state = 'run'; api.status(`Entraîné ${eps2} fois, c’est parti !`, '');
          } },
        ],
        update(dt) {
          if (state !== 'run') return;
          anim += dt * 5;
          if (anim >= res.path.length - 1) {
            anim = res.path.length - 1; state = 'done';
            if (res.reached && res.rocks === 0) { api.status('Arrivé sain et sauf ! Quelle belle équipe !', 'ok'); setTimeout(() => api.win('Le petit animal blessé est sauvé !'), 700); }
            else if (res.reached) { api.sfx.bad(); api.status(`Il a trouvé le blessé, mais il est passé ${res.rocks} fois par les chutes de pierres : trop dangereux ! Ajoute une punition pour les pierres.`, 'warn'); }
            else { api.sfx.bad(); api.status(eps2 < 100 ? 'Pas assez d’entraînement, il n’a pas encore appris. Citron, entraîne-le plus !' : 'Il n’a pas encore trouvé le blessé : règle les récompenses et l’exploration.', 'warn'); }
          }
        },
        draw(ctx, w, h, t) {
          bg(ctx, w, h, '#e9f1ff', '#d7e8d0');
          const cs = 52, ox = (w - 9 * cs) / 2, oy = 14;
          drawGrid(ctx, grid, ox, oy, cs, { floor: '#f4fbef', wall: '#9aa6b2', wallE: '🌲', goal: '🆘' });
          const p = res ? res.path : [[0, 0]];
          const i = Math.floor(anim), f = anim - i;
          const a = p[Math.min(i, p.length - 1)], b = p[Math.min(i + 1, p.length - 1)];
          if (res) { ctx.strokeStyle = '#ff8a3d99'; ctx.lineWidth = 4; ctx.beginPath(); p.slice(0, i + 1).forEach(([x, y], j) => { const px = ox + x * cs + cs / 2, py = oy + y * cs + cs / 2; j ? ctx.lineTo(px, py) : ctx.moveTo(px, py); }); ctx.stroke(); }
          emoji(ctx, '🤖', ox + (a[0] + (b[0] - a[0]) * f) * cs + cs / 2, oy + (a[1] + (b[1] - a[1]) * f) * cs + cs / 2, 32);
          rr(ctx, 14, 330, w - 28, 26, 8, '#ffffffcc');
          txt(ctx, `Bleuet : blessé +${rw.goal}  pierres ${rw.rock}    Citron : exploration ${Math.round(eps * 100)} %  entraînement ${eps2} fois    chaque pas -0,2`, w / 2, 343, 12, '#334');
        },
      };
    },
  },

  // 15 ─ 最终挑战：综合
  ...NEW_ENCOUNTERS,
  ...FOREST_ENCOUNTERS,
  ...FOREST2,
  ...OCEAN_ENCOUNTERS,
  ...OCEAN2,
  {
    id: 'final', icon: '🌍', title: 'Vaincre le nouveau virus', tech: 'IA + biologie numérique + biologie synthétique', level: 3, zone: 'plaza',
    npc: 'Papi Éléphant le maire', intro: 'Catastrophe ! Un nouveau virus est apparu en ville. Utilisons tout ce que nous avons appris : l’IA prévoit la contagion, l’ordinateur conçoit le vaccin, et une usine de cellules le fabrique en grande quantité !',
    goal: 'Trois étapes : ① prévoir et freiner la contagion ② concevoir un anticorps qui attrape le virus ③ construire l’usine de vaccins.',
    note: { title: 'Les sciences s’unissent pour protéger tout le monde', text: 'L’IA nous aide à voir l’avenir, la biologie numérique à concevoir dans l’ordinateur, la biologie synthétique à fabriquer. La science rend le monde meilleur !', real: 'Pour les vaccins contre la Covid, on a utilisé des modèles de contagion, la conception de protéines sur ordinateur et la production en masse par des cellules.' },
    create(api) {
      let stage = 0;
      // ① 传播预测（SIR 模型）
      let mask = 0;
      const sir = (m) => { let S = 995, I = 5; const out = []; const b = 0.5 * (1 - 0.7 * m / 100); for (let t = 0; t < 120; t++) { const n = b * S * I / 1000, rcv = 0.15 * I; S -= n; I += n - rcv; out.push(I); } return out; };
      // ② 抗体设计：病毒表面形状
      const SH = ['▲', '●', '■', '◆'];
      const virus = [2, 0, 3, 1];
      const ab = [0, 0, 0, 0];
      // ③ 工厂
      let prom = 0, gene = 0, tanks = 2;
      const proms = ['Promoteur faible (lentement)', 'Promoteur fort (rapidement)'], genes = ['💡 Gène lumineux', '💉 Gène de la protéine vaccinale'];
      const doses = () => (gene === 1 ? (prom ? 12 : 3) : 0) * tanks;
      let anim = 0;
      const next = () => { stage++; anim = 0; api.sfx.good(); api.rebuild(); };
      return {
        startStatus: 'Étape 1 : règle les mesures de protection pour que le nombre de malades ne dépasse pas les lits de l’hôpital.',
        controls: [
          { type: 'slider', label: '😷 Masque et lavage des mains (%)', min: 0, max: 100, step: 5, owner: 1, get: () => mask, set: (v) => { mask = v; }, hidden: () => stage !== 0 },
          { type: 'button', label: '✅ Valider les mesures', primary: true, hidden: () => stage !== 0, press: () => {
            const peak = Math.max(...sir(mask));
            if (mask > 85) { api.sfx.bad(); api.status('C’est trop strict : plus personne ne peut aller à l’école ou au travail, on ne tiendra pas. Trouve le bon niveau !', 'warn'); }
            else if (peak > 120) { api.sfx.bad(); api.status(`L’IA prévoit jusqu’à ${Math.round(peak)} malades en même temps, mais l’hôpital n’a que 120 lits : pas assez !`, 'warn'); }
            else { api.status(`L’IA prévoit au maximum ${Math.round(peak)} malades en même temps : l’hôpital peut suivre ! Étape 2 : concevoir l’anticorps.`, 'ok'); next(); }
          } },
          ...[0, 1, 2, 3].map((i) => ({ type: 'choice', label: `Creux n°${i + 1} de l’anticorps`, owner: i < 2 ? 1 : 2, options: () => SH.map((s) => 'Creux ' + s), get: () => ab[i], set: (v) => { ab[i] = v; }, hidden: () => stage !== 1 })),
          { type: 'button', label: '💻 Simuler l’accrochage', primary: true, hidden: () => stage !== 1, press: () => {
            const m = ab.filter((v, i) => v === virus[i]).length;
            if (m === 4) { api.status('Accrochage 100 % ! L’anticorps tient le virus bien serré ! Étape 3 : l’usine de vaccins.', 'ok'); next(); }
            else { api.sfx.bad(); api.status(`Accrochage ${m * 25} %. Chaque creux doit avoir exactement la forme de la bosse du virus.`, 'warn'); }
          } },
          { type: 'choice', label: 'Promoteur', owner: 1, options: () => proms, get: () => prom, set: (v) => { prom = v; }, hidden: () => stage !== 2 },
          { type: 'choice', label: 'Gène', owner: 1, options: () => genes, get: () => gene, set: (v) => { gene = v; }, hidden: () => stage !== 2 },
          { type: 'slider', label: '🏭 Nombre de cuves', min: 1, max: 10, step: 1, owner: 2, get: () => tanks, set: (v) => { tanks = v; }, hidden: () => stage !== 2 },
          { type: 'button', label: '🏭 Lancer la production', primary: true, hidden: () => stage !== 2, press: () => {
            if (gene !== 1) { api.sfx.bad(); api.status('L’usine a fabriqué plein de trucs lumineux… il faut le « gène de la protéine vaccinale » !', 'warn'); return; }
            if (doses() < 100) { api.sfx.bad(); api.status(`Seulement ${(doses() / 100).toFixed(2).replace('.', ',')} million de doses par jour, il en faut 1 million pour la ville. Prends le promoteur fort ou construis plus de cuves !`, 'warn'); return; }
            stage = 3; anim = 0; api.rebuild(); api.status(`${(doses() / 100).toFixed(2).replace('.', ',')} million de doses par jour : tout le monde en ville peut être vacciné !`, 'ok');
            setTimeout(() => api.win('Le virus est vaincu ! La Cité des Canetons est devenue la ville la plus saine et la plus belle !'), 1600);
          } },
        ],
        update(dt) { anim += dt; },
        draw(ctx, w, h, t) {
          bg(ctx, w, h, '#fff7e6', '#e8f4ff');
          ['① Prévoir', '② Anticorps', '③ Usine'].forEach((s, i) => { rr(ctx, 20 + i * 178, 10, 168, 28, 14, i < stage ? '#36b37e' : i === stage ? '#ffd23f' : '#0001'); txt(ctx, (i < stage ? '✔ ' : '') + s, 104 + i * 178, 24, 13, i <= stage ? '#223' : '#889'); });
          if (stage === 0) {
            const P = plotter({ x: 60, y: 55, w: 470, h: 250 }, 0, 120, 0, 400);
            P.axes(ctx, 'Jours', 'Malades en même temps', 20, 100);
            line(ctx, P.X(0), P.Y(120), P.X(120), P.Y(120), '#e53935', 2, [6, 4]); txt(ctx, '🏥 120 lits d’hôpital', P.X(118), P.Y(120) - 10, 12, '#e53935', 'right');
            const base = sir(0), cur = sir(mask);
            ctx.strokeStyle = '#aaa'; ctx.lineWidth = 2; ctx.beginPath(); base.forEach((v, i) => { i ? ctx.lineTo(P.X(i), P.Y(v)) : ctx.moveTo(P.X(i), P.Y(v)); }); ctx.stroke();
            ctx.strokeStyle = '#7a5cff'; ctx.lineWidth = 4; ctx.beginPath(); cur.forEach((v, i) => { i ? ctx.lineTo(P.X(i), P.Y(v)) : ctx.moveTo(P.X(i), P.Y(v)); }); ctx.stroke();
            txt(ctx, 'Gris : sans rien faire · Violet : ton plan', w / 2, 351, 12, '#556');
          } else if (stage === 1) {
            // 病毒
            const cx = 150, cy = 200;
            circle(ctx, cx, cy, 60 + Math.sin(t * 2) * 2, '#c2185b');
            virus.forEach((s, i) => { const an = -Math.PI / 2 + i * Math.PI / 2; txt(ctx, SH[s], cx + Math.cos(an) * 78, cy + Math.sin(an) * 78, 30, '#c2185b', 'center', '800'); });
            emoji(ctx, '😈', cx, cy, 44);
            txt(ctx, 'Les bosses du virus', cx, 315, 13, '#7a1040');
            // 抗体
            const ax = 420;
            rr(ctx, ax - 70, 100, 140, 200, 20, '#e3f2fd', '#1e88e5', 3);
            ab.forEach((s, i) => { const y = 130 + i * 46; const ok = s === virus[i]; rr(ctx, ax - 50, y - 18, 100, 36, 8, ok ? '#c8f7c5' : '#fff', '#1e88e5'); txt(ctx, 'Creux ' + SH[s], ax, y, 18, '#1565c0', 'center', '800'); txt(ctx, ['haut', 'droite', 'bas', 'gauche'][i], ax - 62, y, 11, '#556'); });
            txt(ctx, 'Les creux de l’anticorps', ax, 315, 13, '#1565c0');
          } else {
            const d = doses();
            for (let i = 0; i < tanks; i++) {
              const x = 40 + (i % 5) * 100, y = 70 + Math.floor(i / 5) * 120;
              rr(ctx, x, y, 70, 90, 16, '#cfd8dc', '#607d8b', 3);
              const fill = 0.3 + 0.6 * (0.5 + 0.5 * Math.sin(t * (prom ? 4 : 1.5) + i));
              rr(ctx, x + 8, y + 82 - 70 * fill, 54, 70 * fill, 10, gene ? '#81d4fa' : '#fff59d');
              emoji(ctx, gene ? '💉' : '💡', x + 35, y + 45, 22);
            }
            txt(ctx, `Production par jour : ${(d / 100).toFixed(2).replace('.', ',')} million / il faut 1 million`, w / 2, 330, 16, d >= 100 && gene ? '#2a8a3a' : '#c33', 'center', '800');
            if (stage === 3) for (let i = 0; i < 20; i++) emoji(ctx, ['🎉', '✨', '💉', '🎊'][i % 4], (i * 97 + t * 80) % w, (i * 53 + t * 120) % h, 20);
          }
        },
      };
    },
  },
];
