// 输入系统：键盘 + 蓝牙手柄（Gamepad API）。
// 玩家1：WASD 移动，空格 跳/确认，E 互动/确认，Q 笔记本，Esc 返回
// 玩家2：方向键 移动，Enter 互动/确认，右Shift 跳，/ 笔记本，Backspace 返回
// 手柄：第1个手柄 = 玩家1，第2个手柄 = 玩家2。左摇杆/十字键 移动，A 确认/互动，B 返回，X 跳，Y 笔记本

const keys = new Set();
const pressedKeys = new Set();
addEventListener('keydown', (e) => {
  if (!keys.has(e.code)) pressedKeys.add(e.code);
  keys.add(e.code);
  if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab', 'Backspace'].includes(e.code)) e.preventDefault();
});
addEventListener('keyup', (e) => keys.delete(e.code));
addEventListener('blur', () => keys.clear());

const KEYMAP = [
  { up: ['KeyW'], down: ['KeyS'], left: ['KeyA'], right: ['KeyD'], confirm: ['KeyE', 'Space'], jump: ['Space'], back: ['Escape'], book: ['KeyQ', 'Tab'] },
  { up: ['ArrowUp'], down: ['ArrowDown'], left: ['ArrowLeft'], right: ['ArrowRight'], confirm: ['Enter', 'NumpadEnter'], jump: ['ShiftRight', 'Numpad0'], back: ['Backspace'], book: ['Slash'] },
];

function makeState() {
  return {
    x: 0, y: 0, // 连续移动量 -1..1
    held: {}, pressed: {}, // up/down/left/right/confirm/jump/back/book
    repeatTimer: {},
    padIndex: null, usingPad: false,
  };
}

export const players = [makeState(), makeState()];
export let padCount = 0;
const prevPad = [{}, {}];

function padButtons(gp) {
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
    confirm: b(0), back: b(1), jump: b(2), book: b(3) || b(8),
    start: b(9),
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
    const pressed = { confirm: kp(km.confirm), jump: kp(km.jump), back: kp(km.back), book: kp(km.book) };
    const gp = pads[p];
    st.usingPad = false;
    if (gp) {
      const pb = padButtons(gp);
      const prev = prevPad[p];
      if (pb.x || pb.y) { x = pb.x; y = pb.y; st.usingPad = true; }
      for (const n of ['up', 'down', 'left', 'right', 'confirm', 'jump', 'back', 'book']) held[n] = held[n] || pb[n];
      for (const n of ['confirm', 'jump', 'back', 'book']) if (pb[n] && !prev[n]) { pressed[n] = true; st.usingPad = true; }
      if (pb.start && !prev.start) pressed.start = true;
      prevPad[p] = pb;
      st.padIndex = gp.index;
    } else st.padIndex = null;
    // 方向“按一下”+长按重复（用于菜单）
    for (const n of ['up', 'down', 'left', 'right']) {
      if (held[n]) {
        if (st.repeatTimer[n] === undefined) { pressed[n] = true; st.repeatTimer[n] = 0.38; }
        else { st.repeatTimer[n] -= dt; if (st.repeatTimer[n] <= 0) { pressed[n] = true; st.repeatTimer[n] = 0.09; } }
      } else st.repeatTimer[n] = undefined;
    }
    const len = Math.hypot(x, y);
    if (len > 1) { x /= len; y /= len; }
    st.x = x; st.y = y; st.held = held; st.pressed = pressed;
  }
  pressedKeys.clear();
}

export function anyPressed(name) {
  return players[0].pressed[name] || players[1].pressed[name];
}
