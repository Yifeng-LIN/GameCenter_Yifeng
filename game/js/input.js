// 输入系统：键盘 + 蓝牙手柄（Gamepad API）。
// 玩家1：WASD 移动，空格 跳/确认，E 互动/确认，Q/R 转镜头，Z/X 缩放，N 笔记本，H 操作说明，Esc 返回
// 玩家2：方向键 移动，Enter 互动/确认，右Shift 跳，逗号/句号 转镜头，/ 笔记本，Backspace 返回
// 手柄：第1个手柄 = 玩家1，第2个手柄 = 玩家2。左摇杆/十字键 移动，右摇杆或 LB/RB 转镜头，A 确认/互动，B 返回，X 跳，Y 笔记本，Select 操作说明
import { touchState } from './touch.js';
export function padSnapshot() { return (navigator.getGamepads ? Array.from(navigator.getGamepads()) : []).filter((g) => g && g.connected); }

const keys = new Set();
const pressedKeys = new Set();
addEventListener('keydown', (e) => {
  if (!keys.has(e.code)) pressedKeys.add(e.code);
  keys.add(e.code);
  if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab', 'Backspace'].includes(e.code) && !/INPUT|TEXTAREA|SELECT/.test(e.target.tagName || '')) e.preventDefault();
});
addEventListener('keyup', (e) => keys.delete(e.code));
addEventListener('blur', () => keys.clear());

const KEYMAP = [
  { up: ['KeyW'], down: ['KeyS'], left: ['KeyA'], right: ['KeyD'], confirm: ['KeyE', 'Space'], jump: ['Space'], back: ['Escape'], book: ['KeyN', 'Tab'], rotL: ['KeyQ'], rotR: ['KeyR'], zin: ['KeyZ'], zout: ['KeyX'], help: ['KeyH'] },
  { up: ['ArrowUp'], down: ['ArrowDown'], left: ['ArrowLeft'], right: ['ArrowRight'], confirm: ['Enter', 'NumpadEnter'], jump: ['ShiftRight', 'Numpad0'], back: ['Backspace'], book: ['Slash'], rotL: ['Comma'], rotR: ['Period'], zin: ['BracketRight'], zout: ['BracketLeft'], help: ['Quote'] },
];

function makeState() {
  return {
    x: 0, y: 0, // 连续移动量 -1..1
    rot: 0, zoom: 0, // 镜头旋转 / 缩放
    held: {}, pressed: {}, // up/down/left/right/confirm/jump/back/book
    repeatTimer: {},
    padIndex: null, usingPad: false,
  };
}

export const players = [makeState(), makeState()];
export let padCount = 0;
const prevPad = [{}, {}];

export function padButtons(gp) {
  const b = (i) => !!(gp.buttons[i] && (gp.buttons[i].pressed || gp.buttons[i].value > 0.5));
  let ax = gp.axes[0] || 0, ay = gp.axes[1] || 0;
  // 一些小手柄把十字键做成“帽子开关”轴（通常是第9个轴）
  let hatU = false, hatD = false, hatL = false, hatR = false;
  if (gp.mapping !== 'standard' && gp.axes.length >= 10) {
    const h = gp.axes[9];
    if (h >= -1.05 && h <= 1.05) {
      const pos = Math.round((h + 1) / (2 / 7));
      hatU = [0, 1, 7].includes(pos); hatR = [1, 2, 3].includes(pos);
      hatD = [3, 4, 5].includes(pos); hatL = [5, 6, 7].includes(pos);
    }
  }
  const up = b(12) || hatU, down = b(13) || hatD, left = b(14) || hatL, right = b(15) || hatR;
  if (up) ay = -1; if (down) ay = 1; if (left) ax = -1; if (right) ax = 1;
  const dz = 0.25;
  if (Math.abs(ax) < dz) ax = 0; if (Math.abs(ay) < dz) ay = 0;
  return {
    x: ax, y: ay,
    up: ay < -0.5, down: ay > 0.5, left: ax < -0.5, right: ax > 0.5,
    confirm: b(0), back: b(1), jump: b(2), book: b(3), help: b(8),
    start: b(9), lb: b(4), rb: b(5), lt: b(6), rt: b(7),
    rx: gp.mapping === 'standard' ? (gp.axes[2] || 0) : 0, ry: gp.mapping === 'standard' ? (gp.axes[3] || 0) : 0,
  };
}

export function pollInput(dt) {
  const pads = (navigator.getGamepads ? Array.from(navigator.getGamepads()) : []).filter((g) => g && g.connected);
  padCount = pads.length;
  for (let p = 0; p < 2; p++) {
    const st = players[p];
    const km = KEYMAP[p];
    const k = (names) => names.some((n) => keys.has(n));
    const kp = (names) => names.some((n) => pressedKeys.has(n));
    let x = (k(km.right) ? 1 : 0) - (k(km.left) ? 1 : 0);
    let y = (k(km.down) ? 1 : 0) - (k(km.up) ? 1 : 0);
    const held = { up: k(km.up), down: k(km.down), left: k(km.left), right: k(km.right), confirm: k(km.confirm), jump: k(km.jump), back: k(km.back), book: k(km.book) };
    const pressed = { confirm: kp(km.confirm), jump: kp(km.jump), back: kp(km.back), book: kp(km.book), help: kp(km.help) };
    let rot = (k(km.rotR) ? 1 : 0) - (k(km.rotL) ? 1 : 0);
    let zoom = (k(km.zout) ? 1 : 0) - (k(km.zin) ? 1 : 0);
    const gp = pads[p];
    st.usingPad = false;
    if (gp) {
      const pb = padButtons(gp);
      const prev = prevPad[p];
      if (pb.x || pb.y) { x = pb.x; y = pb.y; st.usingPad = true; }
      for (const n of ['up', 'down', 'left', 'right', 'confirm', 'jump', 'back', 'book']) held[n] = held[n] || pb[n];
      for (const n of ['confirm', 'jump', 'back', 'book']) if (pb[n] && !prev[n]) { pressed[n] = true; st.usingPad = true; }
      if (pb.start && !prev.start) pressed.start = true;
      if (pb.help && !prev.help) pressed.help = true;
      if (Math.abs(pb.rx) > 0.25) rot = pb.rx; else rot = rot || ((pb.rb ? 1 : 0) - (pb.lb ? 1 : 0));
      if (Math.abs(pb.ry) > 0.35) zoom = pb.ry; else zoom = zoom || ((pb.lt ? 1 : 0) - (pb.rt ? 1 : 0));
      prevPad[p] = pb;
      st.padIndex = gp.index;
    } else st.padIndex = null;
    // téléphone : joystick et boutons tactiles (joueur 1)
    if (p === 0) {
      if (touchState.x || touchState.y) { x = touchState.x; y = touchState.y; }
      for (const n of ['confirm', 'jump', 'back', 'book']) if (touchState.pressed[n]) pressed[n] = true;
      if (touchState.zoom) { zoom = Math.max(-3, Math.min(3, touchState.zoom * 20)); touchState.zoom = 0; }
      touchState.pressed = {};
    }
    // 方向“按一下”+长按重复（用于菜单）
    for (const n of ['up', 'down', 'left', 'right']) {
      if (held[n]) {
        if (st.repeatTimer[n] === undefined) { pressed[n] = true; st.repeatTimer[n] = 0.38; }
        else { st.repeatTimer[n] -= dt; if (st.repeatTimer[n] <= 0) { pressed[n] = true; st.repeatTimer[n] = 0.09; } }
      } else st.repeatTimer[n] = undefined;
    }
    // deux pouces : tourner à fond ne ralentit pas la marche
    const len = Math.hypot(x, y), pouces = p === 0 && touchState.duo && (touchState.x || touchState.y);
    if (len > 1 && !pouces) { x /= len; y /= len; }
    st.x = x; st.y = y; st.held = held; st.pressed = pressed; st.rot = rot; st.zoom = zoom;
  }
  pressedKeys.clear();
}

export function anyPressed(name) {
  return players[0].pressed[name] || players[1].pressed[name];
}

// ---------- Noms des touches selon le clavier (AZERTY / QWERTY) ----------
// Le jeu lit la position physique des touches (event.code) : sur un clavier AZERTY,
// « W A S D » se trouvent sur Z Q S D. On affiche donc le vrai nom de la touche.
const AZERTY = { KeyW: 'Z', KeyA: 'Q', KeyQ: 'A', KeyZ: 'W', KeyM: ',', Semicolon: 'M', Comma: ';', Period: ':', Slash: '!', BracketLeft: '^', BracketRight: '$', Quote: 'Ù' };
const lab = {};
let layoutName = '';
export function keyLabel(code) { return lab[code] || code.replace(/^Key/, '').replace('Comma', ',').replace('Period', '.').replace('Slash', '/').replace('BracketLeft', '[').replace('BracketRight', ']'); }
export function applyKeyLabels() {
  document.querySelectorAll('kbd[data-k]').forEach((el) => { el.textContent = keyLabel(el.dataset.k); });
  const n = document.getElementById('kbNote');
  if (n) n.textContent = layoutName ? `Touches affichées pour un clavier ${layoutName}.` : '';
}
export async function initKeyLabels() {
  let done = false;
  try {
    if (navigator.keyboard && navigator.keyboard.getLayoutMap) {
      const m = await navigator.keyboard.getLayoutMap();
      for (const c of ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyQ', 'KeyR', 'KeyZ', 'KeyX', 'KeyN', 'KeyM', 'Comma', 'Period', 'Slash', 'BracketLeft', 'BracketRight', 'Quote']) {
        const v = m.get(c); if (v) lab[c] = v.toUpperCase();
      }
      layoutName = lab.KeyW === 'Z' ? 'AZERTY' : lab.KeyW === 'W' ? 'QWERTY' : '';
      done = !!lab.KeyW;
    }
  } catch (e) { /* ignore */ }
  if (!done) {
    // Pas d’accès au clavier (Firefox, Safari) : en France / Belgique, on suppose un AZERTY
    const l = (navigator.language || '').toLowerCase();
    if (/^fr(-fr|-be)?$/.test(l) || l === 'fr') { Object.assign(lab, AZERTY); layoutName = 'AZERTY'; }
  }
  applyKeyLabels();
}
