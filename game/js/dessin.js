// Outils de dessin et de calcul communs à tous les défis.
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
export const BASE_COL = { A: '#ff6b6b', T: '#ffc93c', C: '#4d96ff', G: '#5cc96b' };
export const PAIR = { A: 'T', T: 'A', C: 'G', G: 'C' };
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
export function drawGrid(ctx, grid, ox, oy, cs, theme) {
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
export function drawArrows(ctx, res, grid, ox, oy, cs) {
  const ar = ['↑', '→', '↓', '←'];
  for (let y = 0; y < res.H; y++) for (let x = 0; x < res.W; x++) {
    const c = grid[y][x]; if (c === '#' || c === 'G') continue;
    const a = res.best(y * res.W + x);
    txt(ctx, ar[a], ox + x * cs + cs / 2, oy + y * cs + 12, 13, '#0005', 'center', '800');
  }
}

// ---------- 问题列表 ----------
export const H = { bg, txt, rr, circle, line, bar, rng, gauss, emoji, plotter, baseTile };
