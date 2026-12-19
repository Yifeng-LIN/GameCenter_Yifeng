// 蓝牙手柄连接向导 + 实时测试
import { padSnapshot, padButtons } from './input.js';

const $ = (id) => document.getElementById(id);

const PADS = {
  xbox: {
    label: 'Xbox 手柄',
    pair: ['按住手柄中间的 <b>Xbox 徽标键</b> 开机（徽标亮起）。', '按住手柄<b>顶部、USB 口旁边的小“配对键”</b> 3 秒，直到徽标<b>快速闪烁</b>，表示进入配对模式。'],
    name: '“Xbox Wireless Controller”',
  },
  ps: {
    label: 'PS4 / PS5 手柄',
    pair: ['手柄先关机（光条熄灭）。', '同时按住 <b>PS 键</b> 和 <b>Share 键</b>（PS5 叫 <b>Create 键</b>，在触摸板左上方）约 3 秒，直到光条<b>快速双闪</b>。'],
    name: '“Wireless Controller” 或 “DualSense Wireless Controller”',
  },
  switch: {
    label: 'Switch Pro 手柄',
    pair: ['按住手柄顶部、USB-C 口旁边的<b>小圆同步键</b>约 1 秒，直到底部 4 个灯<b>来回跑动</b>。'],
    name: '“Pro Controller”',
  },
  other: {
    label: '8BitDo / 其他手柄',
    pair: ['8BitDo：按 <b>Start + X</b> 开机（进入 X-input 模式，按键最准），再按住<b>配对键</b> 3 秒，灯快闪。', '其他手柄：看说明书里“蓝牙配对 / PC 模式”，一般是长按 Home 或配对键直到指示灯快闪。'],
    name: '手柄的名字（例如“8BitDo SN30 Pro”）',
  },
};
const OSES = {
  win: {
    label: 'Windows',
    steps: (n) => ['点<b>开始菜单 → 设置 → 蓝牙和其他设备</b>，确认蓝牙是<b>开</b>的。', '点<b>“添加设备” → “蓝牙”</b>。', `在列表里点 ${n}，等它显示“<b>已连接</b>”。`],
  },
  mac: {
    label: 'Mac',
    steps: (n) => ['点屏幕左上角 <b> → 系统设置 → 蓝牙</b>，确认蓝牙是<b>开</b>的。', `在“附近的设备”里找到 ${n}，点<b>“连接”</b>。`, '等它出现在“我的设备”里并显示“<b>已连接</b>”。'],
  },
};

const NEED = [['A', 'confirm'], ['B', 'back'], ['X', 'jump'], ['Y', 'book'], ['↑', 'su'], ['↓', 'sd'], ['←', 'sl'], ['→', 'sr'], ['右摇杆', 'rs']];

export function createPadGuide({ onClose, sfx }) {
  let padSel = 'xbox', osSel = /Mac/i.test(navigator.platform || navigator.userAgent) ? 'mac' : 'win';
  const tested = {}; // pad.id+index -> Set
  let open = false, lastSig = '', prevCount = -1;

  function renderSteps() {
    $('pgPad').innerHTML = Object.entries(PADS).map(([k, v]) => `<button data-k="${k}" class="${k === padSel ? 'on' : ''}">${v.label}</button>`).join('');
    $('pgOs').innerHTML = Object.entries(OSES).map(([k, v]) => `<button data-k="${k}" class="${k === osSel ? 'on' : ''}">${v.label}</button>`).join('');
    $('pgPad').querySelectorAll('button').forEach((b) => b.onclick = () => { padSel = b.dataset.k; sfx && sfx.click(); renderSteps(); });
    $('pgOs').querySelectorAll('button').forEach((b) => b.onclick = () => { osSel = b.dataset.k; sfx && sfx.click(); renderSteps(); });
    const P = PADS[padSel], O = OSES[osSel];
    $('pgSteps').innerHTML = `<h3>让手柄进入配对模式</h3><ol>${P.pair.map((x) => `<li>${x}</li>`).join('')}</ol>
      <h3>在${O.label}里配对</h3><ol>${O.steps(P.name).map((x) => `<li>${x}</li>`).join('')}</ol>
      <h3>回到这里测试</h3><ol><li>点一下这个网页（让它在最前面）。</li><li><b>按手柄上的 A 键</b>，右边会出现手柄图。</li><li>把每个按键和两个摇杆都试一下，全部变绿就成功啦！</li><li>两个人玩就再连第二个手柄，重复上面的步骤。</li></ol>`;
  }

  function drawPad(cv, gp) {
    const pb = padButtons(gp);
    const c = cv.getContext('2d'), w = cv.width, h = cv.height;
    c.clearRect(0, 0, w, h);
    // 机身
    c.fillStyle = '#2d3550';
    c.beginPath();
    c.moveTo(90, 40); c.lineTo(310, 40);
    c.bezierCurveTo(370, 40, 395, 120, 385, 175); c.bezierCurveTo(378, 215, 330, 222, 300, 180);
    c.lineTo(100, 180); c.bezierCurveTo(70, 222, 22, 215, 15, 175); c.bezierCurveTo(5, 120, 30, 40, 90, 40);
    c.fill();
    const on = (v, a = '#ffd23f', b = '#56607e') => (v ? a : b);
    const btn = (i) => !!(gp.buttons[i] && (gp.buttons[i].pressed || gp.buttons[i].value > 0.5));
    // 肩键
    const shoulder = (x, y, lab, v, val) => { c.fillStyle = on(v); c.fillRect(x, y, 70, 14); if (val > 0.05) { c.fillStyle = '#ff9f1a'; c.fillRect(x, y, 70 * val, 14); } c.fillStyle = '#fff'; c.font = 'bold 11px sans-serif'; c.fillText(lab, x + 28, y + 11); };
    const tv = (i) => (gp.buttons[i] ? gp.buttons[i].value : 0);
    shoulder(70, 8, 'LT', btn(6), tv(6)); shoulder(260, 8, 'RT', btn(7), tv(7));
    shoulder(70, 24, 'LB', btn(4), 0); shoulder(260, 24, 'RB', btn(5), 0);
    // 摇杆
    const stick = (cx, cy, x, y, pr) => {
      c.fillStyle = '#1a1f31'; c.beginPath(); c.arc(cx, cy, 26, 0, 7); c.fill();
      c.fillStyle = pr ? '#ffd23f' : '#8a94b5'; c.beginPath(); c.arc(cx + x * 16, cy + y * 16, 13, 0, 7); c.fill();
    };
    stick(110, 85, gp.axes[0] || 0, gp.axes[1] || 0, btn(10));
    stick(245, 140, gp.mapping === 'standard' ? gp.axes[2] || 0 : 0, gp.mapping === 'standard' ? gp.axes[3] || 0 : 0, btn(11));
    // 十字键
    const dp = [[155, 128, pb.up && btn(12)], [155, 160, pb.down && btn(13)], [139, 144, pb.left && btn(14)], [171, 144, pb.right && btn(15)]];
    dp.forEach(([x, y, v], i) => { c.fillStyle = on(btn(12 + i) || v); c.fillRect(x - 8, y - 8, 16, 16); });
    // ABXY
    const face = [[300, 112, 'A', 0, '#3ecf6a'], [324, 88, 'B', 1, '#ff5a5a'], [276, 88, 'X', 2, '#4aa3ff'], [300, 64, 'Y', 3, '#ffc400']];
    face.forEach(([x, y, l, i, col]) => {
      c.fillStyle = btn(i) ? col : '#56607e'; c.beginPath(); c.arc(x, y, 12, 0, 7); c.fill();
      c.fillStyle = '#fff'; c.font = 'bold 13px sans-serif'; c.fillText(l, x - 4.5, y + 4.5);
    });
    // Select / Start / Home
    c.fillStyle = on(btn(8)); c.fillRect(170, 80, 22, 10); c.fillStyle = on(btn(9)); c.fillRect(208, 80, 22, 10);
    c.fillStyle = on(btn(16)); c.beginPath(); c.arc(200, 112, 9, 0, 7); c.fill();
    c.fillStyle = '#c6cce0'; c.font = '10px sans-serif'; c.fillText('Select', 165, 76); c.fillText('Start', 206, 76);
  }

  function checkTests(key, gp) {
    const s = tested[key] || (tested[key] = new Set());
    const pb = padButtons(gp);
    for (const n of ['confirm', 'back', 'jump', 'book']) if (pb[n]) s.add(n);
    if (pb.up) s.add('su'); if (pb.down) s.add('sd'); if (pb.left) s.add('sl'); if (pb.right) s.add('sr');
    if (Math.abs(pb.rx) > 0.5 || Math.abs(pb.ry) > 0.5 || pb.lb || pb.rb) s.add('rs');
    return s;
  }

  function update() {
    if (!open) return;
    const pads = padSnapshot();
    const sig = pads.map((g) => g.index + g.id).join('|');
    if (sig !== lastSig) {
      lastSig = sig;
      if (prevCount >= 0 && pads.length > prevCount && sfx) sfx.good();
      prevCount = pads.length;
      $('padSlots').innerHTML = pads.length
        ? pads.map((g, i) => `<div class="pslot ${i === 0 ? 'p1' : i === 1 ? 'p2' : ''}" data-i="${g.index}">
            <div class="ph2">${i === 0 ? '🔵 玩家1 · 小蓝' : i === 1 ? '🟡 玩家2 · 小黄' : '⚪ 多出来的手柄（不用）'}<span class="sp" style="flex:1"></span>
              ${g.vibrationActuator ? '<button class="vib">📳 震动测试</button>' : ''}</div>
            <div class="pid">${g.id.replace(/[<>&]/g, '')} · ${g.mapping === 'standard' ? '✅ 标准布局' : '⚠️ 非标准布局（建议切 X-input 模式）'}</div>
            <canvas width="400" height="225"></canvas>
            <div class="chk"></div></div>`).join('')
          + (pads.length === 1 ? '<div class="pempty">想两个人玩？再连第二个手柄，然后按它的 A 键。</div>' : '')
        : `<div class="pempty"><div class="wave">🎮</div><b>还没有看到手柄</b><br>按左边的步骤配对好以后，<br><b>在这个页面里按一下手柄的 A 键</b>。<br><small style="color:#888">没有手柄也没关系，可以用键盘玩。</small></div>`;
      $('padSlots').querySelectorAll('.vib').forEach((b) => b.onclick = () => {
        const g = padSnapshot().find((x) => x.index === +b.closest('.pslot').dataset.i);
        try { g && g.vibrationActuator.playEffect('dual-rumble', { duration: 400, strongMagnitude: 0.8, weakMagnitude: 0.6 }); } catch (e) { /* 不支持就算了 */ }
      });
    }
    let allOk = pads.length > 0;
    pads.forEach((g) => {
      const el = $('padSlots').querySelector(`.pslot[data-i="${g.index}"]`);
      if (!el) return;
      drawPad(el.querySelector('canvas'), g);
      const s = checkTests(g.index + g.id, g);
      const done = NEED.every(([, k]) => s.has(k));
      if (!done) allOk = false;
      const html = NEED.map(([l, k]) => `<span class="${s.has(k) ? 'ok' : ''}">${s.has(k) ? '✓' : '○'} ${l}</span>`).join('') + (done ? ' <span class="ok-all">🎉 全部正常！</span>' : '');
      const chk = el.querySelector('.chk');
      if (chk.innerHTML !== html) chk.innerHTML = html;
    });
    $('pgState').textContent = !pads.length ? '⏳ 等待手柄…' : allOk ? `✅ ${pads.length} 个手柄都测试通过，可以开始玩了！` : `🎮 已连接 ${pads.length} 个，把每个按键都按一下吧`;
  }

  function show() { open = true; lastSig = '#'; prevCount = -1; renderSteps(); $('padguide').classList.add('show'); update(); }
  function hide() { open = false; $('padguide').classList.remove('show'); onClose && onClose(); }
  $('pgDone').addEventListener('click', hide);
  $('pgKeys').addEventListener('click', hide);
  return { show, hide, update, get open() { return open; } };
}
