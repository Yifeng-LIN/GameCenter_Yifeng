// 15 个路上遇到的问题。每个问题是一个小互动：
//  controls：右侧可操作的控件（滑块 / 选项 / 按钮），手柄、键盘、鼠标都能用
//  update(dt) / draw(ctx, w, h, t)：左侧画板的动画
// 技术从“Hello World”开始，每项技术出现 2~3 次，一次比一次难。

// ---------- 画图小工具 ----------
const FONT = '"PingFang SC","Microsoft YaHei","Noto Sans SC",sans-serif';
function bg(ctx, w, h, c1, c2) {
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, c1); g.addColorStop(1, c2);
  ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
}
function txt(ctx, s, x, y, size = 16, color = '#223', align = 'center', weight = '600') {
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.fillStyle = color; ctx.textAlign = align; ctx.textBaseline = 'middle';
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
      ctx.save(); ctx.translate(box.x - 30, box.y + box.h / 2); ctx.rotate(-Math.PI / 2); txt(ctx, yl, 0, 0, 12, '#334'); ctx.restore();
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
    rr(ctx, px + 2, py + 2, cs - 4, cs - 4, 8, c === '#' ? theme.wall : c === 'R' ? '#c9a27e' : theme.floor, '#0001', 1);
    if (c === 'G') emoji(ctx, theme.goal, px + cs / 2, py + cs / 2, cs * 0.6);
    if (c === 'R') emoji(ctx, '🪨', px + cs / 2, py + cs / 2, cs * 0.5);
    if (c === '#') emoji(ctx, theme.wallE, px + cs / 2, py + cs / 2, cs * 0.5);
    if (c === 'S') txt(ctx, '起点', px + cs / 2, py + cs - 10, 10, '#667');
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

// ---------- 15 个问题 ----------
export const ENCOUNTERS = [
  // 1 ─ 强化学习①
  {
    id: 'rl1', icon: '🐕', title: '学走路的机器狗', tech: '强化学习', level: 1, zone: 'farm',
    npc: '牛伯伯', intro: '我的机器狗总是乱动，不会走路！你们能教教它吗？它做对了就夸它，做错了就提醒它。',
    goal: '机器狗做“迈腿向前”就给 👍，做别的就给 👎。让它向前走的概率超过 80%。',
    note: { title: '强化学习 = 做对了有奖励', text: '机器狗一开始乱试。每次得到奖励，它就更喜欢那个动作。试得越多，学得越好。', real: '机器人学走路、自动驾驶、下围棋的 AI 都用强化学习。' },
    create(api) {
      const acts = ['迈腿向前', '原地跳跳', '躺下睡觉', '转个圈圈'];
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
        api.status(right ? (rew > 0 ? '对！向前走就该奖励。' : '对！这个动作不是走路，提醒它一下。') : (rew > 0 ? '咦？这个动作不是向前走哦，奖励它会学歪的。' : '它刚才在向前走呀，应该给 👍！'), right ? 'ok' : 'warn');
        if (probs()[0] >= 0.8) { done = true; phase = 'walk'; setTimeout(() => api.win('机器狗学会走路啦！'), 600); }
      };
      return {
        startStatus: '机器狗马上要试一个动作，看清楚再给反馈！',
        _dbg: () => ({ cur, phase }),
        controls: [
          { type: 'button', label: '👍 奖励（做得好）', press: () => feedback(1), primary: true },
          { type: 'button', label: '👎 惩罚（不对哦）', press: () => feedback(-1) },
        ],
        update(dt) {
          timer += dt;
          if (phase === 'idle' && timer > 0.6) pick();
          else if (phase === 'act' && timer > 4.5) { phase = 'idle'; timer = 0; api.status('太慢啦，它换了一个动作。', ''); }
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
          if (cur >= 0 && phase !== 'walk') { rr(ctx, w / 2 - 110, 16, 220, 34, 17, '#ffffffdd'); txt(ctx, '它在尝试：' + acts[cur], w / 2, 33, 16, '#334'); }
          if (phase === 'walk') { rr(ctx, w / 2 - 110, 16, 220, 34, 17, '#ffffffdd'); txt(ctx, '🎉 会走路了！', w / 2, 33, 18, '#2a8a3a'); }
          // 概率条
          rr(ctx, 10, 252, w - 20, 100, 10, '#ffffffcc');
          txt(ctx, '它有多想做每个动作（第 ' + trials + ' 次尝试）', 20, 266, 12, '#445', 'left');
          acts.forEach((n, i) => {
            const yy = 284 + i * 17;
            txt(ctx, n, 20, yy, 12, '#334', 'left');
            bar(ctx, 100, yy - 6, w - 180, 12, p[i], i === 0 ? '#36b37e' : '#8aa1c1');
            txt(ctx, Math.round(p[i] * 100) + '%', w - 40, yy, 12, '#334');
          });
          line(ctx, 100 + (w - 180) * 0.8, 278, 100 + (w - 180) * 0.8, 290, '#e55', 2);
        },
      };
    },
  },

  // 2 ─ 线性回归①
  {
    id: 'lr1', icon: '🍎', title: '猜猜明天摘几筐', tech: '线性回归', level: 1, zone: 'orchard',
    npc: '果园兔奶奶', intro: '第一天我摘了 2 筐苹果，第二天摘了 4 筐。能帮我画一条线，猜猜以后每天能摘多少吗？',
    goal: '调“斜率”和“起点”，让直线同时穿过两个点。',
    note: { title: '线性回归 = 用一条直线做预测', text: '把已经知道的数据画成点，找一条最贴近它们的直线，顺着直线就能猜出未来。', real: '预测天气温度、商店明天卖多少东西、身高增长。' },
    create(api) {
      let k = 0.5, b = 3, solved = false;
      const pts = [[1, 2], [2, 4]];
      const P = plotter({ x: 60, y: 20, w: 470, h: 280 }, 0, 6, 0, 14);
      const check = () => {
        const err = pts.map(([x, y]) => Math.abs(k * x + b - y));
        if (!solved && err.every((e) => e < 0.26)) { solved = true; api.status('完美！两个点都在线上啦！', 'ok'); setTimeout(() => api.win('第 5 天大约能摘 ' + Math.round(k * 5 + b) + ' 筐！'), 500); }
        else if (!solved) api.status(err.every((e) => e < 1) ? '很接近了！再微调一下～' : '红色的虚线是“误差”，让它们变短！', '');
      };
      return {
        controls: [
          { type: 'slider', label: '斜率（每天多几筐）', min: 0, max: 4, step: 0.1, get: () => k, set: (v) => { k = v; check(); }, fmt: (v) => v.toFixed(1) },
          { type: 'slider', label: '起点（第0天）', min: -4, max: 6, step: 0.5, get: () => b, set: (v) => { b = v; check(); }, fmt: (v) => v.toFixed(1) },
        ],
        draw(ctx, w, h, t) {
          bg(ctx, w, h, '#fff6e6', '#ffe9d1');
          P.axes(ctx, '第几天', '苹果（筐）', 1, 2);
          line(ctx, P.X(0), P.Y(b), P.X(6), P.Y(k * 6 + b), '#4d96ff', 4);
          pts.forEach(([x, y]) => {
            const e = Math.abs(k * x + b - y);
            line(ctx, P.X(x), P.Y(y), P.X(x), P.Y(k * x + b), e < 0.26 ? '#36b37e' : '#ff5d5d', 2, [4, 4]);
            emoji(ctx, '🍎', P.X(x), P.Y(y), 26);
          });
          const pv = k * 5 + b;
          circle(ctx, P.X(5), P.Y(Math.max(0, Math.min(14, pv))), 8, '#ffffff', '#4d96ff', 3);
          txt(ctx, '第5天预测：' + pv.toFixed(1) + ' 筐', P.X(5), P.Y(Math.max(0, Math.min(14, pv))) - 18, 13, '#2456b8');
        },
      };
    },
  },

  // 3 ─ DNA①
  {
    id: 'dna1', icon: '🌸', title: '花朵的颜色密码', tech: 'DNA', level: 1, zone: 'flower',
    npc: '花店猫小姐', intro: '花的颜色是写在 DNA 里的！这段 DNA 断掉了一半，帮我把另一半配对补上吧！',
    goal: '记住口诀：A 配 T，C 配 G。给每个字母找到它的好朋友。',
    note: { title: 'DNA = 生命的说明书', text: 'DNA 由 A、T、C、G 四种“字母”组成，两条链像拉链一样配对：A 配 T，C 配 G。', real: '科学家读 DNA 来了解生物，比如找出花为什么是红色、人为什么有不同的眼睛颜色。' },
    create(api) {
      const top = 'ATGCCGTA'.split('');
      const bot = top.map(() => null);
      let cur = 0, shake = 0, done = false;
      const put = (bse) => {
        if (done) return;
        if (PAIR[top[cur]] === bse) {
          bot[cur] = bse; cur++; api.sfx.good();
          api.status(cur < top.length ? '配对成功！下一个～' : '全部配好了！', 'ok');
          if (cur >= top.length) { done = true; setTimeout(() => api.win('花朵变成了漂亮的粉红色！'), 700); }
        } else { shake = 0.4; api.sfx.bad(); api.status(`${top[cur]} 的好朋友不是 ${bse} 哦。口诀：A 配 T，C 配 G`, 'warn'); }
      };
      return {
        startStatus: '看闪烁的位置，选出它的配对字母。',
        controls: ['A', 'T', 'C', 'G'].map((b2) => ({ type: 'button', label: `放入 ${b2}`, press: () => put(b2) })),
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
          txt(ctx, 'A 配 T     C 配 G', w / 2, 40, 22, '#a0559b', 'center', '800');
          const prog = bot.filter(Boolean).length / n;
          // 花朵
          const fc = `hsl(${330 - (1 - prog) * 0}, ${prog * 80}%, ${80 - prog * 15}%)`;
          for (let i = 0; i < 6; i++) { const an = i / 6 * Math.PI * 2 + t * 0.3; circle(ctx, w / 2 + Math.cos(an) * 22, 300 + Math.sin(an) * 22, 16, fc); }
          circle(ctx, w / 2, 300, 12, '#ffd23f');
          txt(ctx, prog < 1 ? '花朵还没有颜色…' : '颜色出现啦！', w / 2, 345, 13, '#7a4a7a');
        },
      };
    },
  },

  // 4 ─ 决策树①
  {
    id: 'dt1', icon: '♻️', title: '街道垃圾分类', tech: '决策树', level: 1, zone: 'street',
    npc: '清洁工熊大叔', intro: '街上垃圾太多了！我想做一个分类机器：它只能问一个问题，就把塑料挑出来。该问什么问题呢？',
    goal: '选一个最好的问题，让所有塑料都进“塑料回收”桶，分类正确率 100%。',
    note: { title: '决策树 = 一连串“是不是”的问题', text: '就像玩猜谜游戏：问一个好问题，就能把东西分成两堆。问题选得好，分得就准。', real: '医生诊断、银行判断风险、垃圾分类机器都用决策树。' },
    create(api) {
      const items = [
        { e: '🧴', n: '塑料瓶', plastic: 1, red: 0, round: 0 }, { e: '🛍️', n: '塑料袋', plastic: 1, red: 0, round: 0 },
        { e: '🍎', n: '苹果核', plastic: 0, red: 1, round: 1 }, { e: '📰', n: '旧报纸', plastic: 0, red: 0, round: 0 },
        { e: '🔴', n: '塑料球', plastic: 1, red: 1, round: 1 }, { e: '🥫', n: '易拉罐', plastic: 0, red: 1, round: 1 },
        { e: '🍌', n: '香蕉皮', plastic: 0, red: 0, round: 0 }, { e: '🪀', n: '塑料玩具', plastic: 1, red: 0, round: 1 },
      ];
      const qs = [['是红色的吗？', 'red'], ['是圆的吗？', 'round'], ['是塑料做的吗？', 'plastic']];
      let qi = 0, anim = -1, acc = null;
      return {
        controls: [
          { type: 'choice', label: '分类机器问的问题', options: () => qs.map((q) => q[0]), get: () => qi, set: (v) => { qi = v; anim = -1; acc = null; }, disabled: () => anim >= 0 && anim < 1.5 },
          { type: 'button', label: '▶ 开始分类', primary: true, press: () => { anim = 0; acc = null; }, disabled: () => anim >= 0 && anim < 1.5 },
        ],
        update(dt) {
          if (anim >= 0 && anim < 1.5) {
            anim += dt;
            if (anim >= 1.5) {
              const k = qs[qi][1];
              const right = items.filter((it) => (it[k] === 1) === (it.plastic === 1)).length;
              acc = right / items.length;
              if (acc === 1) { api.status('全部分对了！“是塑料做的吗？”是最好的问题。', 'ok'); setTimeout(() => api.win('街道变干净啦！'), 600); }
              else { api.sfx.bad(); api.status(`正确率 ${Math.round(acc * 100)}%。有东西分错了，换个问题试试？`, 'warn'); }
            }
          }
        },
        draw(ctx, w, h, t) {
          bg(ctx, w, h, '#eef7ff', '#e3f1e8');
          const k = qs[qi][1];
          rr(ctx, w / 2 - 120, 18, 240, 46, 14, '#ffd23f', '#c99a00');
          txt(ctx, qs[qi][0], w / 2, 41, 18, '#4a3500', 'center', '800');
          line(ctx, w / 2, 64, 130, 120, '#888', 3); line(ctx, w / 2, 64, w - 130, 120, '#888', 3);
          txt(ctx, '是 ✔', 170, 90, 14, '#2a8a3a'); txt(ctx, '不是 ✘', w - 170, 90, 14, '#b33');
          rr(ctx, 50, 250, 160, 90, 12, '#4d96ff', '#2456b8', 3); txt(ctx, '塑料回收桶', 130, 325, 14, '#fff');
          rr(ctx, w - 210, 250, 160, 90, 12, '#9aa3ad', '#5f6873', 3); txt(ctx, '其他垃圾桶', w - 130, 325, 14, '#fff');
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
          if (acc !== null) txt(ctx, '正确率 ' + Math.round(acc * 100) + '%', w / 2, 230, 18, acc === 1 ? '#2a8a3a' : '#c33', 'center', '800');
        },
      };
    },
  },

  // 5 ─ 线性回归②
  {
    id: 'lr2', icon: '🌊', title: '河水在上涨', tech: '线性回归', level: 2, zone: 'river',
    npc: '河边鹅村长', intro: '这十天河水一直在涨，每天量的数字有点乱。如果水位超过 9 米就危险了！帮我预测哪天会超过，好提前让大家搬走。',
    goal: '调整直线，让“误差”尽量小（绿灯），预测河水哪天超过 9 米警戒线。',
    note: { title: '数据有噪声也能找到规律', text: '真实数据总是乱乱的。线性回归会找“总误差最小”的那条线。电脑可以一步步自己调，这叫梯度下降。', real: '洪水预警、预测气温上升、估算房价。' },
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
        if (solved) return;
        if (goodEnough() && !auto) {
          solved = true;
          const day = (9 - b) / k;
          api.status('误差很小了！', 'ok');
          setTimeout(() => api.win(`预测第 ${Math.ceil(day)} 天水位会超过 9 米，大家提前搬家，河堤也加高啦！`), 600);
        }
      };
      return {
        controls: [
          { type: 'slider', label: '斜率', min: 0, max: 2, step: 0.02, get: () => k, set: (v) => { k = v; auto = false; check(); }, fmt: (v) => v.toFixed(2) },
          { type: 'slider', label: '起点', min: -2, max: 6, step: 0.1, get: () => b, set: (v) => { b = v; auto = false; check(); }, fmt: (v) => v.toFixed(1) },
          { type: 'button', label: () => auto ? '⏸ 电脑学习中…' : '🤖 让电脑自动学习（梯度下降）', press: () => { auto = !auto; } },
        ],
        update(dt) {
          if (auto) {
            for (let i = 0; i < 3; i++) {
              let gk = 0, gb = 0;
              pts.forEach(([x, y]) => { const e = k * x + b - y; gk += 2 * e * x / n; gb += 2 * e / n; });
              k -= 0.004 * gk; b -= 0.06 * gb;
            }
            k = Math.max(0, Math.min(2, k)); b = Math.max(-2, Math.min(6, b));
            if (goodEnough()) { auto = false; k = +k.toFixed(2); b = +b.toFixed(1); if (!goodEnough()) { k = +kb.toFixed(2); b = +bb0.toFixed(1); } api.status('电脑一步一步把误差变小了！', 'ok'); check(); }
          }
        },
        draw(ctx, w, h, t) {
          bg(ctx, w, h, '#e6f6ff', '#d3ecff');
          P.axes(ctx, '第几天', '水位（米）', 2, 2);
          ctx.fillStyle = '#ff5d5d22'; ctx.fillRect(P.X(0), P.Y(12), P.X(16) - P.X(0), P.Y(9) - P.Y(12));
          line(ctx, P.X(0), P.Y(9), P.X(16), P.Y(9), '#ff5d5d', 2, [6, 4]); txt(ctx, '⚠ 警戒线 9 米', P.X(15.8), P.Y(9) - 10, 12, '#d33', 'right');
          line(ctx, P.X(0), P.Y(b), P.X(16), P.Y(k * 16 + b), '#2d6cdf', 4);
          pts.forEach(([x, y]) => { line(ctx, P.X(x), P.Y(y), P.X(x), P.Y(k * x + b), '#ff8a3d88', 2); circle(ctx, P.X(x), P.Y(y), 6, '#1aa0d8', '#fff'); });
          if (k > 0.05) { const d = (9 - b) / k; if (d > 0 && d < 16) { circle(ctx, P.X(d), P.Y(9), 8, '#fff', '#d33', 3); txt(ctx, `约第 ${d.toFixed(1)} 天`, P.X(d), P.Y(9) + 20, 13, '#d33'); } }
          const m = mse(k, b);
          const good = goodEnough();
          rr(ctx, 70, 30, 190, 40, 10, '#ffffffee', '#0002');
          txt(ctx, '误差', 96, 50, 13, '#334'); bar(ctx, 120, 44, 100, 12, Math.min(1, m / 4), good ? '#36b37e' : '#ff8a3d');
          circle(ctx, 240, 50, 8, good ? '#36d36e' : '#ff5d5d');
        },
      };
    },
  },

  // 6 ─ 强化学习②
  {
    id: 'rl2', icon: '📦', title: '送货机器人爬楼梯', tech: '强化学习', level: 2, zone: 'delivery',
    npc: '快递站狐狸姐姐', intro: '我的送货机器人要穿过楼梯把包裹送到门口。可它学了半天，只会在原地转圈刷分！是不是奖励规则写错了？',
    goal: '修改奖励规则，然后训练机器人，让它真正把包裹送到 🚪。',
    note: { title: '奖励规则要设计好', text: '机器只会追求分数。如果“走一步”也给分，它就会一直转圈刷分，不去终点。好的奖励让它学会我们真正想要的事。', real: '工程师设计游戏 AI 和机器人时，最重要的工作之一就是设计奖励。' },
    create(api) {
      const grid = ['....#..', '.#..#.G', '.#.....', 'S..#...'];
      const rw = { goal: 5, step: 1, wall: 0 };
      let res = null, anim = 0, state = 'idle';
      const train = () => {
        res = qlearn(grid, rw, { episodes: 500, eps: 0.25, seed: 5 });
        anim = 0; state = 'run';
        api.status('训练了 500 次，看看它学会了什么…', '');
      };
      return {
        startStatus: '现在“每走一步”给 +1 分。先按训练看看会发生什么？',
        controls: [
          { type: 'slider', label: '🚪 送到门口奖励', min: 0, max: 20, step: 1, get: () => rw.goal, set: (v) => { rw.goal = v; } },
          { type: 'slider', label: '👣 每走一步奖励', min: -2, max: 2, step: 0.5, get: () => rw.step, set: (v) => { rw.step = v; }, fmt: (v) => (v > 0 ? '+' : '') + v },
          { type: 'slider', label: '🧱 撞墙惩罚', min: -5, max: 0, step: 1, get: () => rw.wall, set: (v) => { rw.wall = v; } },
          { type: 'button', label: '🏋 训练 500 次', primary: true, press: train, disabled: () => state === 'run' },
        ],
        update(dt) {
          if (state === 'run') {
            anim += dt * 4;
            if (anim >= res.path.length - 1) {
              anim = res.path.length - 1; state = 'done';
              if (res.reached) { api.status('送到啦！奖励规则改对了！', 'ok'); setTimeout(() => api.win('送货机器人学会爬楼梯送包裹了！'), 600); }
              else { api.sfx.bad(); api.status(rw.step > 0 ? '它在转圈“刷分”！因为每走一步都加分，永远不到终点更划算。把“每走一步”改成负数试试。' : '还没学会，再调整一下奖励试试？', 'warn'); }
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
          txt(ctx, `奖励规则：到门口 +${rw.goal}   每一步 ${rw.step > 0 ? '+' : ''}${rw.step}   撞墙 ${rw.wall}`, w / 2, 308, 14, '#553');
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
    id: 'ge1', icon: '🌾', title: '不怕干旱的水稻', tech: '基因工程', level: 1, zone: 'field',
    npc: '农民羊阿姨', intro: '好久不下雨，水稻都快干死了。听说仙人掌有“抗旱基因”，能把它放进水稻里吗？',
    goal: '① 从仙人掌 DNA 里剪下正确的基因；② 把它贴进水稻 DNA 的空白处。',
    note: { title: '基因工程 = 剪切和粘贴基因', text: '基因是 DNA 上的一小段“指令”。科学家可以把一种生物的有用基因，剪下来放进另一种生物里。', real: '抗虫棉花、黄金大米（富含维生素A）、能产胰岛素的细菌。' },
    create(api) {
      const cactus = [['🌵', '长刺基因', '#8bc34a'], ['💧', '抗旱基因', '#29b6f6'], ['🌸', '开花基因', '#f48fb1'], ['🟢', '绿色基因', '#66bb6a']];
      const spots = ['生长基因的中间', '空白处 ①', '米粒基因的中间', '空白处 ②'];
      let step = 0, gi = 0, si = 0, anim = 0;
      const cut = () => {
        if (gi !== 1) { api.sfx.bad(); api.status(['长刺基因会让水稻长满刺，农民伯伯会被扎到！', '', '开花基因不能帮水稻抗旱哦。', '绿色基因只管颜色，不管喝水。'][gi], 'warn'); return; }
        step = 1; anim = 0; api.sfx.good(); api.status('剪下来了！现在找个地方贴进水稻 DNA。', 'ok'); api.rebuild();
      };
      const paste = () => {
        if (si === 0 || si === 2) { api.sfx.bad(); api.status('贴在别的基因中间，会把那个基因弄坏！要贴在空白处。', 'warn'); return; }
        step = 2; anim = 0; api.status('成功！', 'ok'); api.rebuild();
        setTimeout(() => api.win('新水稻不怕干旱，田里又绿起来了！'), 1200);
      };
      return {
        controls: [
          { type: 'choice', label: '选择仙人掌的基因', options: () => cactus.map((c) => c[0] + ' ' + c[1]), get: () => gi, set: (v) => { gi = v; }, hidden: () => step !== 0 },
          { type: 'button', label: '✂ 剪下这个基因', primary: true, press: cut, hidden: () => step !== 0 },
          { type: 'choice', label: '贴到水稻 DNA 的哪里？', options: () => spots, get: () => si, set: (v) => { si = v; }, hidden: () => step !== 1 },
          { type: 'button', label: '📌 粘贴进去', primary: true, press: paste, hidden: () => step !== 1 },
        ],
        update(dt) { anim += dt; },
        draw(ctx, w, h, t) {
          bg(ctx, w, h, step === 2 ? '#e8ffe0' : '#fff3d6', step === 2 ? '#c9f2b0' : '#f2dcae');
          // 仙人掌 DNA
          txt(ctx, '🌵 仙人掌的 DNA', 20, 24, 14, '#553', 'left');
          cactus.forEach((c, i) => {
            const x = 30 + i * 125, y = 40;
            const hide = step > 0 && i === 1;
            const lift = step === 0 && i === gi ? -6 : 0;
            if (!hide) { rr(ctx, x, y + lift, 115, 40, 8, c[2], i === gi && step === 0 ? '#ff3d7f' : '#0002', i === gi && step === 0 ? 4 : 2); txt(ctx, c[0] + c[1], x + 57, y + 20 + lift, 13, '#fff', 'center', '800'); }
            else rr(ctx, x, y, 115, 40, 8, null, '#0003', 2);
          });
          // 水稻 DNA
          txt(ctx, '🌾 水稻的 DNA', 20, 130, 14, '#553', 'left');
          const segs = [['生长基因', 30, 150], ['', 180, 60], ['米粒基因', 240, 150], ['', 390, 60], ['根基因', 450, 90]];
          const map = { 0: 0, 1: 1, 2: 2, 3: 3 };
          segs.forEach(([n, x, ww], i) => {
            rr(ctx, x, 150, ww, 40, 8, n ? '#c8a165' : '#f6ecd8', '#0002');
            if (n) txt(ctx, n, x + ww / 2, 170, 13, '#fff', 'center', '800');
          });
          if (step === 1) {
            const pos = [105, 210, 315, 420][si];
            const bob = Math.sin(t * 5) * 4;
            rr(ctx, pos - 55, 205 + bob, 110, 36, 8, '#29b6f6', '#ff3d7f', 3); txt(ctx, '💧抗旱基因', pos, 223 + bob, 13, '#fff', 'center', '800');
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
          if (step !== 2) txt(ctx, '☀ 好干呀…', w - 60, 280, 14, '#a65');
        },
      };
    },
  },

  // 8 ─ 神经网络①
  {
    id: 'nn1', icon: '🌳', title: '找出生病的树', tech: '神经网络', level: 1, zone: 'park',
    npc: '公园松鼠管理员', intro: '公园里有些树生病了，叶子会变黄。我们来做一个最简单的“人工神经元”，让它看叶子的颜色，判断树有没有生病。',
    goal: '调整“权重”和“偏置”，让神经元把 6 片叶子全部判断正确。',
    note: { title: '神经元 = 加权打分再判断', text: '神经元把输入乘以“权重”，再加上“偏置”，分数够高就说“是”。调整权重，就是让它学习。', real: '手机识别人脸、相机认出猫狗，都是由很多很多神经元组成的。' },
    create(api) {
      const leaves = [[0.1, 0], [0.22, 0], [0.38, 0], [0.62, 1], [0.78, 1], [0.92, 1]];
      let wgt = 1, bias = 0, solved = false;
      const sig = (z) => 1 / (1 + Math.exp(-z));
      const out = (x) => sig(wgt * x + bias);
      const check = () => {
        if (solved) return;
        const ok = leaves.filter(([x, y]) => (out(x) > 0.5 ? 1 : 0) === y).length;
        if (ok === 6) { solved = true; api.status('6 片叶子全部判断正确！', 'ok'); setTimeout(() => api.win('生病的树被找到了，及时治疗，公园重新变绿！'), 600); }
        else api.status(`判断对了 ${ok} / 6。黄叶子要说“生病”，绿叶子要说“健康”。`, '');
      };
      return {
        controls: [
          { type: 'slider', label: '权重（黄色有多重要）', min: -10, max: 15, step: 0.5, get: () => wgt, set: (v) => { wgt = v; check(); } },
          { type: 'slider', label: '偏置（门槛）', min: -12, max: 6, step: 0.5, get: () => bias, set: (v) => { bias = v; check(); } },
        ],
        draw(ctx, w, h, t) {
          bg(ctx, w, h, '#effbea', '#dff3d8');
          // 神经元示意图
          circle(ctx, 90, 90, 32, '#ffd23f', '#b88b00', 3); txt(ctx, '黄色', 90, 84, 14, '#553'); txt(ctx, '程度', 90, 100, 12, '#553');
          line(ctx, 122, 90, 238, 90, wgt >= 0 ? '#4d96ff' : '#ff5d5d', 2 + Math.min(12, Math.abs(wgt)));
          txt(ctx, '× 权重 ' + wgt, 180, 70, 13, '#334');
          circle(ctx, 280, 90, 40, '#fff', '#7a5cff', 4); txt(ctx, '神经元', 280, 82, 14, '#5a3fd1'); txt(ctx, '+ 偏置 ' + bias, 280, 102, 11, '#5a3fd1');
          line(ctx, 320, 90, 400, 90, '#7a5cff', 4); txt(ctx, '生病？', 450, 90, 16, '#5a3fd1');
          // 叶子
          leaves.forEach(([x, y], i) => {
            const cx = 60 + i * 88, cy = 210;
            const col = `hsl(${110 - x * 65}, 70%, ${42 + x * 10}%)`;
            ctx.save(); ctx.translate(cx, cy); ctx.rotate(-0.5 + Math.sin(t * 2 + i) * 0.08);
            ctx.beginPath(); ctx.ellipse(0, 0, 18, 30, 0, 0, Math.PI * 2); ctx.fillStyle = col; ctx.fill();
            line(ctx, 0, -26, 0, 30, '#0003', 2); ctx.restore();
            const o = out(x); const pred = o > 0.5 ? 1 : 0;
            bar(ctx, cx - 30, 255, 60, 10, o, pred ? '#ff8a3d' : '#36b37e');
            txt(ctx, pred ? '生病' : '健康', cx, 280, 13, pred ? '#d2691e' : '#2a8a3a');
            txt(ctx, pred === y ? '✔' : '✘', cx, 304, 18, pred === y ? '#2a8a3a' : '#e33', 'center', '800');
          });
          txt(ctx, '分数 = 黄色程度 × 权重 + 偏置，分数大于 0 就判断为“生病”', w / 2, 338, 12, '#445');
        },
      };
    },
  },

  // 9 ─ 决策树②
  {
    id: 'dt2', icon: '🏭', title: '回收中心的分类树', tech: '决策树', level: 2, zone: 'recycle',
    npc: '回收站浣熊站长', intro: '回收中心的垃圾更多更复杂：有塑料、纸、金属，还有脏东西！一个问题不够用了，帮我搭一棵有好几层问题的决策树吧。',
    goal: '给树上的每个节点选问题，把 12 样东西分进 4 个桶，正确率 100%。',
    note: { title: '多层决策树', text: '一个问题分不清，就接着问下一个问题。问题的顺序很重要：先问最能分开大家的问题。', real: '电脑通过数据自动“长”出决策树，用来判断邮件是不是垃圾邮件、贷款有没有风险。' },
    create(api) {
      const L = { p: '塑料', z: '纸类', m: '金属', o: '其他' };
      const items = [
        ['🧴', 'plastic', 0, 0, 'p'], ['🍱', 'plastic', 1, 0, 'o'], ['📰', 'paper', 0, 0, 'z'], ['🧻', 'paper', 1, 0, 'o'],
        ['🥫', 'metal', 0, 0, 'm'], ['🍳', 'metal', 0, 1, 'm'], ['📦', 'paper', 0, 1, 'z'], ['🪑', 'plastic', 0, 1, 'p'],
        ['🧽', 'plastic', 1, 0, 'o'], ['🥛', 'paper', 0, 0, 'z'], ['🛍️', 'plastic', 0, 0, 'p'], ['🔩', 'metal', 0, 0, 'm'],
      ].map(([e, mat, dirty, big, lab]) => ({ e, mat, dirty, big, lab }));
      const Q = [['（不问了，变成桶）', null], ['脏了吗？', (it) => it.dirty], ['是塑料吗？', (it) => it.mat === 'plastic'], ['是纸吗？', (it) => it.mat === 'paper'], ['是金属吗？', (it) => it.mat === 'metal'], ['是大件吗？', (it) => it.big]];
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
      const nodeName = (id) => { const path = []; let c = id; while (c > 0) { const p = Math.floor((c - 1) / 2); path.unshift(c === 2 * p + 1 ? '是' : '否'); c = p; } return '第' + (path.length + 1) + '层' + (path.length ? '·' + path.join('→') : '（树根）'); };
      return {
        startStatus: '先选一个节点，再选这个节点要问的问题。',
        controls: [
          { type: 'choice', label: '选择节点', options: () => active().map(nodeName), get: () => Math.max(0, active().indexOf(sel)), set: (v) => { sel = active()[v]; } },
          { type: 'choice', label: '这个节点问什么？', options: () => Q.map((x) => x[0]), get: () => q[sel] || 0, set: (v) => { q[sel] = v; for (let id = 0; id < 7; id++) if (!active().includes(id)) delete q[id]; tested = null; } },
          { type: 'button', label: '▶ 测试分类', primary: true, press: () => {
            tested = accuracy();
            if (tested === 1) { api.status('100% 正确！你的决策树太棒了！', 'ok'); setTimeout(() => api.win('回收中心的机器全部正常工作了！'), 600); }
            else { api.sfx.bad(); api.status(`正确率 ${Math.round(tested * 100)}%。提示：先把“脏的”挑出来，再分材料。`, 'warn'); }
          } },
        ],
        draw(ctx, w, h, t) {
          bg(ctx, w, h, '#eef3ff', '#e6f7f1');
          const { m, lab } = leafLabel();
          const pos = (id) => { const d = Math.floor(Math.log2(id + 1)); const idx = id - (2 ** d - 1); return [(idx + 0.5) / 2 ** d * w, 30 + d * 72]; };
          const draw = (id) => {
            const [x, y] = pos(id);
            if (isQ(id)) {
              for (const c of [2 * id + 1, 2 * id + 2]) { const [cx, cy] = pos(c); line(ctx, x, y, cx, cy, '#99a', 2); txt(ctx, c === 2 * id + 1 ? '是' : '否', (x + cx) / 2 - 8, (y + cy) / 2, 11, c === 2 * id + 1 ? '#2a8a3a' : '#b33'); draw(c); }
              rr(ctx, x - 52, y - 15, 104, 30, 10, '#ffd23f', id === sel ? '#ff3d7f' : '#b88b00', id === sel ? 4 : 2);
              txt(ctx, Q[q[id]][0], x, y, 13, '#4a3500', 'center', '800');
            } else {
              const l = lab[id]; const cnt = m[id] ? Object.values(m[id]).reduce((a, b) => a + b, 0) : 0;
              const col = { p: '#4d96ff', z: '#c8a165', m: '#9aa3ad', o: '#7d6b5d' }[l] || '#ddd';
              rr(ctx, x - 30, y - 14, 60, 28, 8, col, id === sel ? '#ff3d7f' : '#0002', id === sel ? 4 : 2);
              txt(ctx, l ? '🗑' + L[l] : '空', x, y, 12, '#fff', 'center', '800');
              if (m[id]) {
                const its = items.filter((it) => leafOf(it) === id);
                its.forEach((it, j) => { emoji(ctx, it.e, x - (its.length - 1) * 7 + j * 14, y + 26, 13); if (tested !== null && lab[id] !== it.lab) txt(ctx, '✘', x - (its.length - 1) * 7 + j * 14, y + 40, 10, '#e33'); });
                txt(ctx, cnt + '件', x, y - 22, 10, '#556');
              }
            }
          };
          draw(0);
          const acc = accuracy();
          rr(ctx, w - 150, h - 40, 140, 30, 10, '#fff', '#0002'); txt(ctx, '正确率 ' + Math.round(acc * 100) + '%', w - 80, h - 25, 14, acc === 1 ? '#2a8a3a' : '#c33', 'center', '800');
          txt(ctx, '要分的东西：' + items.map((i) => i.e).join(''), 12, h - 25, 13, '#334', 'left');
        },
      };
    },
  },

  // 10 ─ 合成生物学①
  {
    id: 'sb1', icon: '🦠', title: '吃塑料的小细菌', tech: '合成生物学', level: 1, zone: 'harbor',
    npc: '港口海豹船长', intro: '海里漂着好多塑料垃圾，小鱼都生病了！我们能不能像搭积木一样，设计一种会“吃”塑料的细菌？',
    goal: '把三块“基因积木”按顺序放好：启动子（开关）→ 吃塑料基因 → 终止子（句号）。',
    note: { title: '合成生物学 = 用基因积木搭建新功能', text: '启动子像开关，基因是要做的事，终止子像句号。按顺序拼起来，细胞就会按我们的设计工作。', real: '科学家真的找到了能分解塑料的酶（PETase），还用细菌生产药物和环保材料。' },
    create(api) {
      const parts = [['❓ 空', '#ddd'], ['▶ 启动子（开关）', '#7ac74f'], ['🍽 吃塑料基因', '#4d96ff'], ['💡 发光基因', '#ffd23f'], ['🦨 臭臭基因', '#a1887f'], ['⏹ 终止子（句号）', '#ff6b6b']];
      const slot = [0, 0, 0];
      let ok = false, anim = 0;
      const test = () => {
        const s = slot;
        if (s.includes(0)) { api.sfx.bad(); api.status('还有空的位置，三块积木都要放好。', 'warn'); return; }
        if (s[0] !== 1) { api.sfx.bad(); api.status('第一块要放“启动子”，它是打开基因的开关！', 'warn'); return; }
        if (s[2] !== 5) { api.sfx.bad(); api.status('最后一块要放“终止子”，告诉细胞到这里结束。', 'warn'); return; }
        if (s[1] === 3) { api.sfx.bad(); api.status('细菌会发光了，很好看……可是塑料还在！换成吃塑料的基因。', 'warn'); return; }
        if (s[1] === 4) { api.sfx.bad(); api.status('哎呀好臭！这个基因可不能用。', 'warn'); return; }
        if (s[1] !== 2) { api.sfx.bad(); api.status('中间要放真正“干活”的基因。', 'warn'); return; }
        ok = true; anim = 0; api.status('设计成功！细菌开始吃塑料了！', 'ok');
        setTimeout(() => api.win('港口的海水变干净了，小鱼回来了！'), 1800);
      };
      return {
        controls: [
          ...[0, 1, 2].map((i) => ({ type: 'choice', label: `第 ${i + 1} 块积木`, options: () => parts.map((p) => p[0]), get: () => slot[i], set: (v) => { slot[i] = v; ok = false; } })),
          { type: 'button', label: '🧪 放进细菌里测试', primary: true, press: test },
        ],
        update(dt) { anim += dt; },
        draw(ctx, w, h, t) {
          bg(ctx, w, h, '#dff4ff', '#a9dcf5');
          // 质粒（DNA 环）
          txt(ctx, '细菌的基因积木', w / 2, 22, 15, '#235');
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
    id: 'nn2', icon: '🏥', title: '看懂 X 光片', tech: '神经网络', level: 2, zone: 'hospital',
    npc: '医院长颈鹿医生', intro: '每天有好多 X 光片要看，医生们忙不过来。病人的阴影大小和亮度混在一起，一条直线分不开。试试多层神经网络吧！',
    goal: '加一些“隐藏神经元”，开始训练，让判断正确率达到 95%。',
    note: { title: '多层神经网络', text: '一个神经元只会画直线。很多神经元一层层连起来，就能学会弯弯曲曲的复杂规律。训练就是不断减小错误。', real: 'AI 帮医生看 X 光片、CT，发现肺炎和早期癌症。' },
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
        startStatus: '现在没有隐藏神经元，只能画一条直线。先训练试试？',
        controls: [
          { type: 'slider', label: '隐藏神经元个数', min: 0, max: 8, step: 1, get: () => H, set: (v) => { H = v; training = false; init(); } },
          { type: 'button', label: () => training ? '⏸ 暂停训练' : '▶ 开始训练', primary: true, press: () => { training = !training; } },
          { type: 'button', label: '🔄 重新随机开始', press: () => { training = false; init(); } },
        ],
        update(dt) {
          if (!training || solved) return;
          let l = 0;
          for (let i = 0; i < 25; i++) { l = trainStep(H === 0 ? 0.8 : 1.2); epochs++; }
          losses.push(l); if (losses.length > 200) losses.shift();
          acc = evalAcc();
          if (acc >= 0.95) { solved = true; training = false; api.status(`正确率 ${Math.round(acc * 100)}%！网络学会了！`, 'ok'); setTimeout(() => api.win('AI 帮医生看 X 光片，病人更快得到治疗！'), 700); }
          else if (H === 0 && epochs > 1500) api.status('一条直线最多只能分对一部分……加几个隐藏神经元试试！', 'warn');
          else if (H > 0 && epochs > 6000) api.status('有点卡住了，试试“重新随机开始”或者多加几个神经元。', 'warn');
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
          txt(ctx, '阴影大小 →', box.x + box.s / 2, box.y + box.s + 14, 11, '#556');
          // 网络结构
          const nx = 350;
          txt(ctx, '网络结构', nx + 90, 30, 13, '#334');
          const inY = [90, 150], hy = (j) => 50 + (j + 0.5) * (180 / Math.max(1, H));
          inY.forEach((y) => circle(ctx, nx + 10, y, 10, '#ffd23f'));
          for (let j = 0; j < H; j++) { inY.forEach((y) => line(ctx, nx + 10, y, nx + 90, hy(j), '#7a5cff66', 1.5)); line(ctx, nx + 90, hy(j), nx + 170, 120, '#7a5cff66', 1.5); circle(ctx, nx + 90, hy(j), 9, '#b9a8ff'); }
          if (H === 0) inY.forEach((y) => line(ctx, nx + 10, y, nx + 170, 120, '#7a5cff66', 2));
          circle(ctx, nx + 170, 120, 12, '#ff8a3d');
          txt(ctx, '输入', nx + 10, 175, 11, '#556'); txt(ctx, '隐藏层 ' + H, nx + 90, 245, 11, '#556'); txt(ctx, '肺炎?', nx + 170, 145, 11, '#556');
          // 指标
          txt(ctx, '正确率 ' + Math.round(acc * 100) + '%', nx + 90, 272, 18, acc >= 0.95 ? '#2a8a3a' : '#334', 'center', '800');
          bar(ctx, nx, 288, 180, 10, acc, acc >= 0.95 ? '#36b37e' : '#7a5cff');
          line(ctx, nx + 180 * 0.95, 284, nx + 180 * 0.95, 302, '#e55', 2);
          if (losses.length > 1) { const mx = Math.max(...losses); ctx.strokeStyle = '#ff5d5d'; ctx.lineWidth = 2; ctx.beginPath(); losses.forEach((v, i) => { const x = nx + i / 200 * 180, y = 345 - v / mx * 30; i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }); ctx.stroke(); txt(ctx, '错误（越低越好）', nx + 90, 352, 10, '#a55'); }
          circle(ctx, 30, 340, 5, '#e53935'); txt(ctx, '肺炎', 40, 340, 11, '#334', 'left'); circle(ctx, 90, 340, 5, '#2e7d32'); txt(ctx, '健康', 100, 340, 11, '#334', 'left');
        },
      };
    },
  },

  // 12 ─ 数字生物学①
  {
    id: 'db1', icon: '💻', title: '电脑里的药物实验', tech: '数字生物学', level: 1, zone: 'lab',
    npc: '实验室猫头鹰博士', intro: '我们有一种新药能杀死坏细菌，可是药太多会伤害好细胞，太少又杀不死细菌。先在电脑里做“虚拟实验”，找到最合适的用法！',
    goal: '选择药量和吃药天数，在电脑里模拟：细菌清零，同时好细胞保持在 70% 以上。',
    note: { title: '数字生物学 = 在电脑里做生物实验', text: '把细胞和药物写成数学模型，电脑一秒钟就能试几千次，再把最好的方案拿去真实实验。', real: '药厂用电脑模拟筛选新药、预测药物剂量，节省很多时间和动物实验。' },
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
        if (res.ok) { api.status(`细菌清零，好细胞最低 ${Math.round(res.minH)}%。找到好方案了！`, 'ok'); setTimeout(() => api.win('新药的用法找到了，可以安全地帮助病人！'), 2200); }
        else if (!res.cured) api.status(`细菌没杀完，又长回来了！药量太少或天数太短。`, 'warn');
        else api.status(`细菌杀死了，可好细胞只剩 ${Math.round(res.minH)}%，药太猛了！`, 'warn');
      };
      return {
        controls: [
          { type: 'slider', label: '💊 每天药量（毫克）', min: 0, max: 10, step: 1, get: () => dose, set: (v) => { dose = v; } },
          { type: 'choice', label: '📅 吃药天数', options: () => daysOpt.map((d) => d + ' 天'), get: () => di, set: (v) => { di = v; } },
          { type: 'button', label: '💻 电脑模拟', primary: true, press: run },
          { type: 'button', label: '🔍 一次模拟所有药量', press: () => { scan = Array.from({ length: 11 }, (_, d) => sim(d, daysOpt[di])); api.status('电脑一下子试了 11 种药量！看看哪个是绿色的 ✔，再选它去模拟。', ''); } },
        ],
        update(dt) { anim += dt; },
        draw(ctx, w, h, t) {
          bg(ctx, w, h, '#f3f0ff', '#e7f6ff');
          const P = plotter({ x: 50, y: 20, w: 300, h: 220 }, 0, 14, 0, 100);
          P.axes(ctx, '天', '数量', 2, 25);
          line(ctx, P.X(0), P.Y(70), P.X(14), P.Y(70), '#36b37e', 1.5, [5, 4]); txt(ctx, '70%', P.X(14) + 4, P.Y(70), 10, '#2a8a3a', 'left');
          if (res) {
            const n = Math.min(14, Math.floor(anim * 8) + 1);
            for (const [idx, col] of [[0, '#e53935'], [1, '#2e7d32']]) {
              ctx.strokeStyle = col; ctx.lineWidth = 3; ctx.beginPath();
              res.tr.slice(0, n).forEach((v, i) => { const x = P.X(i + 1), y = P.Y(Math.min(100, v[idx])); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }); ctx.stroke();
            }
            ctx.fillStyle = '#7a5cff22'; ctx.fillRect(P.X(0), P.Y(100), P.X(daysOpt[di]) - P.X(0), P.Y(0) - P.Y(100));
          }
          txt(ctx, '🦠 坏细菌', 380, 40, 13, '#e53935', 'left'); txt(ctx, '💚 好细胞', 380, 62, 13, '#2e7d32', 'left'); txt(ctx, '紫色 = 吃药的日子', 380, 84, 12, '#7a5cff', 'left');
          // 细胞小动画
          for (let i = 0; i < 12; i++) {
            const bad = res ? (res.tr[Math.min(13, Math.floor(anim * 8))][0] > i * 6) : i < 6;
            const x = 390 + (i % 4) * 36, y = 130 + Math.floor(i / 4) * 34 + Math.sin(t * 3 + i) * 3;
            emoji(ctx, bad ? '🦠' : '🟢', x, y, 22);
          }
          if (scan) {
            txt(ctx, `${daysOpt[di]} 天，不同药量的模拟结果：`, 20, 275, 12, '#334', 'left');
            scan.forEach((s, d) => {
              const x = 30 + d * 47;
              rr(ctx, x, 290, 40, 40, 8, s.ok ? '#c8f7c5' : '#ffd6d6', d === dose ? '#7a5cff' : '#0002', d === dose ? 3 : 1);
              txt(ctx, d + 'mg', x + 20, 302, 11, '#334'); txt(ctx, s.ok ? '✔' : (s.cured ? '伤' : '✘'), x + 20, 320, 13, s.ok ? '#2a8a3a' : '#c33', 'center', '800');
            });
          }
        },
      };
    },
  },

  // 13 ─ DNA② / 基因工程②
  {
    id: 'dna2', icon: '🧬', title: '修好出错的基因', tech: 'DNA · 基因编辑', level: 2, zone: 'clinic',
    npc: '基因诊所熊猫医生', intro: '小兔子乐乐生病了，因为它的一个基因里有两个“字母”写错了。我们用基因剪刀（CRISPR）找到错的地方，把它改正确！',
    goal: '对比健康的基因和乐乐的基因，找到 2 个不一样的字母，改成正确的。',
    note: { title: '基因编辑 = 修改 DNA 上的字母', text: '一个字母写错，就可能让身体生病。CRISPR 像一把精确的剪刀，能找到那个位置，剪开并换上正确的字母。', real: '科学家已经用基因编辑治疗镰刀型贫血症等遗传病。' },
    create(api) {
      const good = 'ATGGCTTACGATCGTA'.split('');
      const pat = good.slice(); pat[4] = 'A'; pat[11] = 'G';
      let pos = 0, mag = false, fixed = 0, done = false, cut = -1, cutT = 0;
      const put = (b) => {
        if (done) return;
        if (pat[pos] === good[pos]) { api.sfx.bad(); api.status(`第 ${pos + 1} 个字母本来就是对的，不用改哦。`, 'warn'); return; }
        if (b !== good[pos]) { api.sfx.bad(); api.status(`改成 ${b} 不对，看看上面健康基因这个位置是什么？`, 'warn'); return; }
        cut = pos; cutT = 0; pat[pos] = b; fixed++; api.sfx.good();
        if (fixed >= 2) { done = true; api.status('两个错误都修好了！', 'ok'); setTimeout(() => api.win('乐乐的病好了，蹦蹦跳跳地回家了！'), 1200); }
        else api.status('修好一个！还有一个错误。', 'ok');
      };
      return {
        startStatus: '移动基因剪刀到写错的位置。看不出来？试试放大镜！',
        controls: [
          { type: 'slider', label: '✂ 基因剪刀的位置', min: 1, max: 16, step: 1, get: () => pos + 1, set: (v) => { pos = v - 1; } },
          ...['A', 'T', 'C', 'G'].map((b) => ({ type: 'button', label: `改成 ${b}`, press: () => put(b) })),
          { type: 'button', label: '🔍 放大镜（标出不同）', press: () => { mag = true; api.status('红框就是和健康基因不一样的地方！', ''); } },
        ],
        update(dt) { cutT += dt; },
        draw(ctx, w, h, t) {
          bg(ctx, w, h, '#f0fff8', '#e5f3ff');
          const gap = 32, x0 = w / 2 - 7.5 * gap;
          txt(ctx, '健康的基因', 20, 50, 13, '#2a8a3a', 'left');
          txt(ctx, '乐乐的基因', 20, 150, 13, '#b33', 'left');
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
          txt(ctx, done ? '乐乐恢复健康啦！' : `已修好 ${fixed} / 2`, 120, 305, 16, done ? '#2a8a3a' : '#445', 'left');
        },
      };
    },
  },

  // 14 ─ 强化学习③（双人合作）
  {
    id: 'rl3', icon: '⛰️', title: '山里的救援机器人', tech: '强化学习', level: 3, zone: 'mountain',
    npc: '登山队鹿队长', intro: '山上有小动物受伤了！救援机器人要找到路，还要躲开落石区。小蓝负责设计奖励，小黄负责安排训练，你们一起把它训练好！',
    goal: '让机器人到达伤员 🆘，而且一次都不经过落石区 🪨。（双人时：小蓝调奖励，小黄调训练）',
    note: { title: '团队合作训练 AI', text: '奖励告诉 AI 什么是好、什么是危险；“探索”让它敢去试新路；训练次数够多它才学得会。三样都要调好。', real: '救援机器人、火星车、无人机送药，都要在危险环境中学会安全地找路。' },
    create(api) {
      const grid = ['S....#...', '.RRR.#.#.', '.R.R...#.', '...RRR.#.', '.#.....RG', '.#.#####.'];
      const rw = { goal: 10, step: -0.2, wall: -1, rock: 0 };
      let eps = 0.1, eps2 = 20, res = null, anim = 0, state = 'idle';
      return {
        startStatus: '现在落石区不扣分，训练次数也很少。先试试看？',
        controls: [
          { type: 'slider', label: '🆘 找到伤员奖励', min: 0, max: 20, step: 1, owner: 1, get: () => rw.goal, set: (v) => { rw.goal = v; } },
          { type: 'slider', label: '🪨 落石区惩罚', min: -10, max: 0, step: 1, owner: 1, get: () => rw.rock, set: (v) => { rw.rock = v; } },
          { type: 'slider', label: '🧭 探索程度', min: 0, max: 0.6, step: 0.05, owner: 2, get: () => eps, set: (v) => { eps = v; }, fmt: (v) => Math.round(v * 100) + '%' },
          { type: 'slider', label: '🏋 训练次数', min: 20, max: 1500, step: 20, owner: 2, get: () => eps2, set: (v) => { eps2 = v; } },
          { type: 'button', label: '🚁 开始训练并出发', primary: true, disabled: () => state === 'run', press: () => {
            res = qlearn(grid, rw, { episodes: eps2, eps, maxSteps: 60, alpha: 0.5, gamma: 0.95, seed: 13 });
            anim = 0; state = 'run'; api.status(`训练了 ${eps2} 次，出发！`, '');
          } },
        ],
        update(dt) {
          if (state !== 'run') return;
          anim += dt * 5;
          if (anim >= res.path.length - 1) {
            anim = res.path.length - 1; state = 'done';
            if (res.reached && res.rocks === 0) { api.status('安全到达！你们配合得太好了！', 'ok'); setTimeout(() => api.win('受伤的小动物得救了！'), 700); }
            else if (res.reached) { api.sfx.bad(); api.status(`找到伤员了，可是经过了 ${res.rocks} 次落石区，太危险！给落石区加点惩罚。`, 'warn'); }
            else { api.sfx.bad(); api.status(eps2 < 100 ? '训练次数太少，它还没学会。小黄，多训练几次！' : '还没找到伤员，调一调奖励和探索程度试试。', 'warn'); }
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
          txt(ctx, `小蓝：伤员 +${rw.goal}  落石 ${rw.rock}    小黄：探索 ${Math.round(eps * 100)}%  训练 ${eps2} 次    每一步 -0.2`, w / 2, 343, 12, '#334');
        },
      };
    },
  },

  // 15 ─ 最终挑战：综合
  {
    id: 'final', icon: '🌍', title: '打败新病毒', tech: 'AI + 数字生物学 + 合成生物学', level: 3, zone: 'plaza',
    npc: '市长大象爷爷', intro: '不好了！城里出现了一种新病毒。我们要用学过的所有本领：AI 预测传播，电脑设计疫苗，再让细胞工厂大量生产！',
    goal: '完成三步：① 预测并控制传播 ② 设计能抓住病毒的抗体 ③ 搭建疫苗工厂。',
    note: { title: '科技一起合作，保护所有人', text: 'AI 帮我们看见未来，数字生物学帮我们在电脑里设计，合成生物学帮我们制造。科学让世界更美好！', real: '新冠疫苗的研发就用到了传播预测模型、电脑设计蛋白质和细胞大规模生产。' },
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
      const proms = ['弱启动子（慢慢做）', '强启动子（快快做）'], genes = ['💡 发光基因', '💉 疫苗蛋白基因'];
      const doses = () => (gene === 1 ? (prom ? 12 : 3) : 0) * tanks;
      let anim = 0;
      const next = () => { stage++; anim = 0; api.sfx.good(); api.rebuild(); };
      return {
        startStatus: '第一步：调整防护措施，让生病的人数不超过医院床位。',
        controls: [
          { type: 'slider', label: '😷 戴口罩·勤洗手（%）', min: 0, max: 100, step: 5, owner: 1, get: () => mask, set: (v) => { mask = v; }, hidden: () => stage !== 0 },
          { type: 'button', label: '✅ 确认防护方案', primary: true, hidden: () => stage !== 0, press: () => {
            const peak = Math.max(...sir(mask));
            if (mask > 85) { api.sfx.bad(); api.status('要求太严格了，大家没法上学上班，坚持不下去。找一个刚刚好的数字！', 'warn'); }
            else if (peak > 120) { api.sfx.bad(); api.status(`AI 预测最多会有 ${Math.round(peak)} 人同时生病，医院只有 120 张床，不够！`, 'warn'); }
            else { api.status(`AI 预测最多 ${Math.round(peak)} 人同时生病，医院忙得过来！第二步：设计抗体。`, 'ok'); next(); }
          } },
          ...[0, 1, 2, 3].map((i) => ({ type: 'choice', label: `抗体第 ${i + 1} 个凹槽`, owner: i < 2 ? 1 : 2, options: () => SH.map((s) => '凹 ' + s), get: () => ab[i], set: (v) => { ab[i] = v; }, hidden: () => stage !== 1 })),
          { type: 'button', label: '💻 电脑模拟结合', primary: true, hidden: () => stage !== 1, press: () => {
            const m = ab.filter((v, i) => v === virus[i]).length;
            if (m === 4) { api.status('结合度 100%！抗体牢牢抓住了病毒！第三步：建疫苗工厂。', 'ok'); next(); }
            else { api.sfx.bad(); api.status(`结合度 ${m * 25}%。凹槽形状要和病毒的凸起一模一样。`, 'warn'); }
          } },
          { type: 'choice', label: '启动子', owner: 1, options: () => proms, get: () => prom, set: (v) => { prom = v; }, hidden: () => stage !== 2 },
          { type: 'choice', label: '基因', owner: 1, options: () => genes, get: () => gene, set: (v) => { gene = v; }, hidden: () => stage !== 2 },
          { type: 'slider', label: '🏭 发酵罐数量', min: 1, max: 10, step: 1, owner: 2, get: () => tanks, set: (v) => { tanks = v; }, hidden: () => stage !== 2 },
          { type: 'button', label: '🏭 开始生产疫苗', primary: true, hidden: () => stage !== 2, press: () => {
            if (gene !== 1) { api.sfx.bad(); api.status('工厂做出了一堆会发光的东西……要放“疫苗蛋白基因”！', 'warn'); return; }
            if (doses() < 100) { api.sfx.bad(); api.status(`只能做 ${doses()} 万份，全城需要 100 万份。换强启动子或者多建几个发酵罐！`, 'warn'); return; }
            stage = 3; anim = 0; api.rebuild(); api.status(`每天生产 ${doses()} 万份疫苗，全城的人都能打上！`, 'ok');
            setTimeout(() => api.win('病毒被打败了！小鸭未来城成为了最健康、最美丽的城市！'), 1600);
          } },
        ],
        update(dt) { anim += dt; },
        draw(ctx, w, h, t) {
          bg(ctx, w, h, '#fff7e6', '#e8f4ff');
          ['① 预测传播', '② 设计抗体', '③ 疫苗工厂'].forEach((s, i) => { rr(ctx, 20 + i * 178, 10, 168, 28, 14, i < stage ? '#36b37e' : i === stage ? '#ffd23f' : '#0001'); txt(ctx, (i < stage ? '✔ ' : '') + s, 104 + i * 178, 24, 13, i <= stage ? '#223' : '#889'); });
          if (stage === 0) {
            const P = plotter({ x: 60, y: 55, w: 470, h: 250 }, 0, 120, 0, 400);
            P.axes(ctx, '天', '同时生病的人', 20, 100);
            line(ctx, P.X(0), P.Y(120), P.X(120), P.Y(120), '#e53935', 2, [6, 4]); txt(ctx, '🏥 医院床位 120', P.X(118), P.Y(120) - 10, 12, '#e53935', 'right');
            const base = sir(0), cur = sir(mask);
            ctx.strokeStyle = '#aaa'; ctx.lineWidth = 2; ctx.beginPath(); base.forEach((v, i) => { i ? ctx.lineTo(P.X(i), P.Y(v)) : ctx.moveTo(P.X(i), P.Y(v)); }); ctx.stroke();
            ctx.strokeStyle = '#7a5cff'; ctx.lineWidth = 4; ctx.beginPath(); cur.forEach((v, i) => { i ? ctx.lineTo(P.X(i), P.Y(v)) : ctx.moveTo(P.X(i), P.Y(v)); }); ctx.stroke();
            txt(ctx, '灰线：什么都不做    紫线：AI 预测你的方案', w / 2, 345, 12, '#556');
          } else if (stage === 1) {
            // 病毒
            const cx = 150, cy = 200;
            circle(ctx, cx, cy, 60 + Math.sin(t * 2) * 2, '#c2185b');
            virus.forEach((s, i) => { const an = -Math.PI / 2 + i * Math.PI / 2; txt(ctx, SH[s], cx + Math.cos(an) * 78, cy + Math.sin(an) * 78, 30, '#c2185b', 'center', '800'); });
            emoji(ctx, '😈', cx, cy, 44);
            txt(ctx, '病毒表面的凸起', cx, 315, 13, '#7a1040');
            // 抗体
            const ax = 420;
            rr(ctx, ax - 70, 100, 140, 200, 20, '#e3f2fd', '#1e88e5', 3);
            ab.forEach((s, i) => { const y = 130 + i * 46; const ok = s === virus[i]; rr(ctx, ax - 50, y - 18, 100, 36, 8, ok ? '#c8f7c5' : '#fff', '#1e88e5'); txt(ctx, '凹 ' + SH[s], ax, y, 18, '#1565c0', 'center', '800'); txt(ctx, ['上', '右', '下', '左'][i], ax - 62, y, 11, '#556'); });
            txt(ctx, '抗体的凹槽', ax, 315, 13, '#1565c0');
          } else {
            const d = doses();
            for (let i = 0; i < tanks; i++) {
              const x = 40 + (i % 5) * 100, y = 70 + Math.floor(i / 5) * 120;
              rr(ctx, x, y, 70, 90, 16, '#cfd8dc', '#607d8b', 3);
              const fill = 0.3 + 0.6 * (0.5 + 0.5 * Math.sin(t * (prom ? 4 : 1.5) + i));
              rr(ctx, x + 8, y + 82 - 70 * fill, 54, 70 * fill, 10, gene ? '#81d4fa' : '#fff59d');
              emoji(ctx, gene ? '💉' : '💡', x + 35, y + 45, 22);
            }
            txt(ctx, `每天产量：${d} 万份 / 需要 100 万份`, w / 2, 330, 16, d >= 100 && gene ? '#2a8a3a' : '#c33', 'center', '800');
            if (stage === 3) for (let i = 0; i < 20; i++) emoji(ctx, ['🎉', '✨', '💉', '🎊'][i % 4], (i * 97 + t * 80) % w, (i * 53 + t * 120) % h, 20);
          }
        },
      };
    },
  },
];
