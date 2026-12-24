// 问题面板：在 3D 世界上方弹出的小互动（世界不切换，后面继续动）
// 两位玩家各有一个光标（蓝框 / 黄框），可以同时操作不同的控件。
import { players } from './input.js';
import { sfx, say, stopSay } from './audio.js';
import { TXT_MIN, H } from './dessin.js';
import { Table3D, loadJouets } from './table3d.js';
// typographie française : espace insécable avant ! ? : ; » et après «
const fr = (t) => String(t).replace(/ ([!?:;»])/g, '\u202f$1').replace(/« /g, '«\u202f');

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// le panneau est le même dans tous les jeux
const PANNEAU = `
  <div class="ph"><span id="picon"></span><span id="ptitle"></span><span id="ptech"></span><span class="sp"></span>
    <button class="pbtn" id="pexpBtn" title="Comprendre">📖<span class="lb"> Comprendre</span></button><button class="pbtn" id="psay" title="Écouter">🗣<span class="lb"> Écouter</span></button><button class="pbtn" id="pclose" title="Partir">✕<span class="lb"> Partir</span></button></div>
  <div id="pnpc"></div>
  <div id="pgoal"></div>
  <div class="pbody">
    <canvas id="pcanvas" width="560" height="360"></canvas>
    <div id="pcontrols"></div>
  </div>
  <div id="pstatus"></div>
  <div class="phint" id="phint">↑↓ choisir · ←→ régler · A / Espace / Entrée valider · la souris marche aussi</div>
  <div id="pexp"><div class="exk">📖 Comprendre · <span id="pexpN"></span></div><div class="exe" id="pexpE"></div><div class="ext" id="pexpT"></div><div class="exd" id="pexpD"></div>
    <div class="exb"><button class="go alt" id="pexpPrev">◀ Retour</button><button class="go" id="pexpNext">Suivant ▶ <span class="kh">(A)</span></button></div>
    <div class="exh">←→ pour naviguer · A / Espace / Entrée pour continuer · B pour passer</div></div>
  <div id="pwin"><h3>🎉 Réussi !</h3><div id="pwintext"></div><div id="pwinnote"></div><button class="go" id="pwinbtn">Continuer l’aventure <span class="kh">(A / Espace)</span></button></div>
`;
function poser() { const d = document.createElement('div'); d.id = 'panel'; d.innerHTML = PANNEAU; document.body.append(d); }

export class Panel {
  constructor() {
    if (!$('panel')) poser();
    this.el = $('panel');
    this.canvas = $('pcanvas');
    this.ctx = this.canvas.getContext('2d');
    this.table = null; // la table 3D, créée à la première énigme
    this.ctrlEl = $('pcontrols');
    this.open = false;
    this.inst = null;
    this.def = null;
    this.cursor = [0, 0];
    this.twoPlayer = false;
    this.t = 0;
    this.onClose = null;
    this.onSolved = null;
    this.won = false;
    $('pclose').addEventListener('click', () => this.close());
    $('psay').addEventListener('click', () => this.def && say(this.def.npc + ' dit : ' + this.def.intro));
    $('pwinbtn').addEventListener('click', () => this.finishWin());
    this.main();
    this.exp = -1;
    $('pexpBtn').addEventListener('click', () => this.showExplain(0));
    $('pexpNext').addEventListener('click', () => this.expStep(1));
    $('pexpPrev').addEventListener('click', () => this.expStep(-1));
  }

  // la main du joueur dans les défis d’action : souris, doigt, flèches ou manette
  main() {
    const M = this.hand = { x: 280, y: 180, act: false, hold: false, down: false, doigt: false, libre: true, tap: null, prev: {} }, cv = this.canvas;
    const at = (e) => { const b = cv.getBoundingClientRect(), k = Math.min(b.width / 560, b.height / 360); return [(e.clientX - b.left - (b.width - 560 * k) / 2) / k, (e.clientY - b.top - (b.height - 360 * k) / 2) / k]; };
    const va = (x, y) => { M.x = Math.max(0, Math.min(560, x)); M.y = Math.max(0, Math.min(360, y)); };
    const rel = () => this.inst && this.inst.relatif && this.inst.relatif();
    cv.addEventListener('pointerdown', (e) => {
      if (!this.inst || !this.inst.action || (e.pointerType === 'mouse' && e.button)) return; const [x, y] = at(e); M.libre = false; M.down = true; M.doigt = e.pointerType !== 'mouse'; try { cv.setPointerCapture(e.pointerId); } catch { /* doigt déjà levé */ }
      if (!M.doigt) { va(x, y); M.act = true; } else { M.tap = { x, y, t: performance.now(), mx: M.x, my: M.y, bouge: false }; if (!rel()) va(x, y); }
    });
    cv.addEventListener('pointermove', (e) => {
      if (!this.inst || !this.inst.action) return; const [x, y] = at(e); if (e.pointerType === 'mouse') { M.libre = false; va(x, y); return; }
      const T = M.tap; if (!T) return; if (Math.hypot(x - T.x, y - T.y) > 7) T.bouge = true; if (T.bouge) rel() ? va(T.mx + (x - T.x) * 1.25, T.my + (y - T.y) * 1.25) : va(x, y);
    });
    const fin = (e) => { M.down = false; const T = M.tap; M.tap = null; if (T && e.type === 'pointerup' && !T.bouge && performance.now() - T.t < 450) M.act = true; };
    cv.addEventListener('pointerup', fin); cv.addEventListener('pointercancel', fin);
  }

  bougeMain(dt) {
    const M = this.hand, h = {}; let ax = 0, ay = 0, act = M.act, hold = M.down;
    for (const p of [0, 1]) { const st = players[p]; ax += (st.held.right ? 1 : 0) - (st.held.left ? 1 : 0) || st.x; ay += (st.held.down ? 1 : 0) - (st.held.up ? 1 : 0) || st.y; if (st.pressed.confirm || st.pressed.jump) act = true; if (st.held.confirm || st.held.jump) hold = true; for (const k of ['left', 'right', 'up', 'down']) { if (st.held[k] && !M.prev[p + k]) h[k] = true; M.prev[p + k] = st.held[k]; } }
    if (ax || ay) { M.libre = true; const v = M.v = Math.min(430, (M.v || 150) + dt * 900); M.x = Math.max(4, Math.min(556, M.x + Math.max(-1, Math.min(1, ax)) * v * dt)); M.y = Math.max(4, Math.min(356, M.y + Math.max(-1, Math.min(1, ay)) * v * dt)); } else M.v = 150;
    M.act = false; h.x = M.x; h.y = M.y; h.act = act; h.hold = hold; return h;
  }

  show(def, { twoPlayer, replay }) {
    this.def = def; this.twoPlayer = twoPlayer; this.replay = replay;
    this.won = false; this.t = 0; this.cursor = [0, 0];
    $('picon').textContent = def.icon;
    $('ptitle').textContent = def.title;
    $('ptech').textContent = def.level ? 'Niveau ' + '⭐'.repeat(def.level) : ''; $('ptech').title = def.tech || ''; $('ptech').hidden = !def.level;
    $('pnpc').innerHTML = `<b>${esc(def.npc)}\u00a0: </b>${esc(fr(def.intro))}`;
    $('pgoal').innerHTML = '🎯 ' + esc(fr(def.goal));
    $('pwin').classList.remove('show');
    const api = {
      sfx, say,
      twoPlayer,
      status: (text, kind = '') => { const s = $('pstatus'); s.textContent = fr(text); s.className = kind; if (this.inst && this.inst.action) { s.style.animation = 'none'; void s.offsetWidth; s.style.animation = ''; } },
      rebuild: () => this.render(),
      win: (msg) => this.win(msg),
    };
    this.inst = def.create(api); const A = !!this.inst.action; this.el.classList.toggle('action', A); Object.assign(this.hand, { x: 280, y: 180, act: false, down: false, tap: null });
    $('phint').textContent = A ? 'Bouge avec la souris ou les flèches · clic ou Espace pour agir' : '↑↓ choisir · ←→ régler · A / Espace / Entrée valider · la souris marche aussi';
    api.status(this.inst.startStatus || '↑↓ pour choisir, ←→ pour régler, A / Espace pour valider', 'start');
    this.render();
    this.el.classList.add('show');
    this.open = true;
    sfx.open();
    say(def.npc + ' dit : ' + def.intro);
    // première visite : on explique d’abord avec des mots simples
    this.exp = -1; $('pexp').classList.remove('show');
    if (!replay && this.steps()) setTimeout(() => { if (this.open && this.def === def) this.showExplain(0, true); }, 50);
  }

  // sur téléphone, l’histoire et le but passent dans l’explication qui s’ouvre avec ❓
  steps() {
    const d = this.def, st = d && d.explain; if (!d || !document.body.classList.contains('clean')) return st;
    return [[d.icon, `${d.npc} : ${d.intro}`], ...(st || []), ['🎯', d.goal]];
  }

  showExplain(i, quiet) {
    const st = this.steps(); if (!st) return;
    this.exp = Math.max(0, Math.min(st.length - 1, i));
    const [e, t] = st[this.exp];
    $('pexpN').textContent = `étape ${this.exp + 1} / ${st.length}`;
    $('pexpE').textContent = e; $('pexpT').textContent = fr(t);
    // relancer l’animation
    for (const id of ['pexpE', 'pexpT']) { const el = $(id); el.style.animation = 'none'; void el.offsetWidth; el.style.animation = ''; }
    $('pexpD').innerHTML = st.map((_, k) => `<i class="${k === this.exp ? 'on' : ''}"></i>`).join('');
    $('pexpPrev').style.visibility = this.exp ? 'visible' : 'hidden';
    $('pexpNext').innerHTML = (this.exp === st.length - 1 ? 'J’ai compris, à moi de jouer ! ' : 'Suivant ▶ ') + '<span class="kh">(A)</span>';
    $('pexp').classList.add('show');
    if (!quiet) sfx.click();
    say(t);
  }

  expStep(d) {
    const st = this.steps(); if (!st || this.exp < 0) return;
    if (this.exp + d >= st.length) { this.hideExplain(); return; }
    if (this.exp + d < 0) return;
    this.showExplain(this.exp + d);
  }

  hideExplain() {
    this.exp = -1; $('pexp').classList.remove('show'); sfx.click(); stopSay();
    say('À toi : ' + this.def.goal);
  }

  close() {
    if (!this.open) return;
    this.exp = -1; $('pexp').classList.remove('show');
    this.open = false;
    this.el.classList.remove('show');
    stopSay();
    sfx.close();
    if (this.inst && this.inst.dispose) this.inst.dispose();
    const solved = this.won;
    this.inst = null;
    if (this.onClose) this.onClose(solved);
  }

  win(msg) {
    if (this.won) return;
    this.won = true;
    sfx.win();
    const n = this.def.note;
    $('pwintext').textContent = msg || '';
    $('pwinnote').innerHTML = `<div class="nt">📒 ${esc(n.title)}</div><div>${esc(n.text)}</div><div class="real">🌍 Dans la vraie vie : ${esc(n.real)}</div>`;
    setTimeout(() => { if (this.open && this.won) { $('pwin').classList.add('show'); say((msg || '') + '. ' + n.text); } }, 900);
    if (this.onSolved) this.onSolved(this.def);
  }

  finishWin() { this.close(); }

  visibleControls() { return (this.inst && this.inst.controls || []).filter((c) => !c.hidden || !c.hidden()); }

  canUse(c, p) { return !this.twoPlayer || !c.owner || c.owner === p + 1; }

  render() {
    const cs = this.visibleControls();
    this.cursor = this.cursor.map((i) => Math.min(i, Math.max(0, cs.length - 1)));
    this.ctrlEl.innerHTML = cs.map((c, i) => {
      const own = this.twoPlayer && c.owner ? `<span class="own o${c.owner}">${c.owner === 1 ? 'Bleuet' : 'Citron'}</span>` : '';
      const dis = c.disabled && c.disabled() ? ' disabled' : '';
      if (c.type === 'slider') {
        const v = c.get();
        return `<div class="ctl slider${dis}" data-i="${i}"><div class="lab">${own}${esc(c.label)} <b>${esc(c.fmt ? c.fmt(v) : v)}</b></div>
          <input type="range" min="${c.min}" max="${c.max}" step="${c.step}" value="${v}" data-i="${i}"></div>`;
      }
      if (c.type === 'choice') {
        const opts = c.options();
        const idx = c.get();
        return `<div class="ctl choice${dis}" data-i="${i}"><div class="lab">${own}${esc(c.label)}</div>
          <div class="crow"><button class="arr" data-i="${i}" data-d="-1">◀</button><span class="cval">${esc(opts[idx])}</span><button class="arr" data-i="${i}" data-d="1">▶</button></div></div>`;
      }
      return `<div class="ctl btn${dis}${c.primary ? ' primary' : ''}" data-i="${i}" data-press="1">${own}${esc(typeof c.label === 'function' ? c.label() : c.label)}</div>`;
    }).join('');
    this.ctrlEl.querySelectorAll('input[type=range]').forEach((inp) => {
      inp.addEventListener('input', () => { const c = cs[+inp.dataset.i]; this.setSlider(c, +inp.value, true); });
    });
    this.ctrlEl.querySelectorAll('.arr').forEach((b) => b.addEventListener('click', (e) => { e.stopPropagation(); this.cycle(cs[+b.dataset.i], +b.dataset.d); }));
    this.ctrlEl.querySelectorAll('[data-press]').forEach((b) => b.addEventListener('click', () => this.press(cs[+b.dataset.i])));
    this.ctrlEl.querySelectorAll('.ctl').forEach((el) => el.addEventListener('pointerenter', (e) => { if (e.pointerType !== 'mouse') return; this.cursor[0] = +el.dataset.i; this.markCursor(); }));
    this.markCursor();
  }

  markCursor() {
    const els = this.ctrlEl.querySelectorAll('.ctl');
    els.forEach((el, i) => {
      el.classList.toggle('c1', this.cursor[0] === i);
      el.classList.toggle('c2', this.twoPlayer && this.cursor[1] === i);
    });
  }

  updateLabels() {
    // 只更新数字，避免整个重画打断鼠标拖动
    const cs = this.visibleControls();
    const els = this.ctrlEl.querySelectorAll('.ctl');
    if (els.length !== cs.length) { this.render(); return; }
    cs.forEach((c, i) => {
      const el = els[i];
      el.classList.toggle('disabled', !!(c.disabled && c.disabled()));
      if (c.type === 'slider') {
        const v = c.get();
        const b = el.querySelector('b'); const txt = c.fmt ? c.fmt(v) : String(v);
        if (b.textContent !== txt) b.textContent = txt;
        const inp = el.querySelector('input');
        if (document.activeElement !== inp && +inp.value !== v) inp.value = v;
      } else if (c.type === 'choice') {
        const s = el.querySelector('.cval'); const txt = c.options()[c.get()];
        if (s.textContent !== txt) s.textContent = txt;
      } else {
        const txt = typeof c.label === 'function' ? c.label() : c.label;
        const own = el.querySelector('.own');
        const want = (own ? own.outerHTML : '') + esc(txt);
        if (el.dataset.txt !== txt) { el.innerHTML = want; el.dataset.txt = txt; }
      }
    });
  }

  setSlider(c, v, fromMouse) {
    if (c.disabled && c.disabled()) return;
    v = Math.min(c.max, Math.max(c.min, Math.round(v / c.step) * c.step));
    v = +v.toFixed(4);
    if (v === c.get()) return;
    c.set(v);
    if (!fromMouse) sfx.move();
  }

  cycle(c, d) {
    if (c.disabled && c.disabled()) { sfx.bad(); return; }
    const n = c.options().length;
    c.set((c.get() + d + n) % n);
    sfx.move();
  }

  press(c) {
    if (c.disabled && c.disabled()) { sfx.bad(); return; }
    sfx.click();
    c.press();
    this.updateLabels();
  }

  update(dt) {
    if (!this.open) return;
    this.t += dt;
    if (this.won) {
      if (players[0].pressed.confirm || players[1].pressed.confirm || players[0].pressed.back || players[1].pressed.back) {
        if ($('pwin').classList.contains('show')) this.finishWin();
      }
    } else if (this.exp >= 0) {
      const pr = (k) => players[0].pressed[k] || players[1].pressed[k];
      if (pr('confirm') || pr('right') || pr('start')) this.expStep(1);
      else if (pr('left')) this.expStep(-1);
      else if (pr('back')) this.hideExplain();
    } else {
      if (this.inst.action) {
        if (players[0].pressed.back || players[1].pressed.back) { this.close(); return; }
        this.inst.update(dt, this.bougeMain(dt)); if (!this.inst) return;
      }
      const cs = this.visibleControls();
      const nP = this.twoPlayer ? 2 : 2; // 单人模式也允许键盘2/手柄2操作光标1
      for (let p = 0; p < nP; p++) {
        const st = players[p];
        const cp = this.twoPlayer ? p : 0;
        if (!cs.length) break;
        if (st.pressed.up) { this.cursor[cp] = (this.cursor[cp] - 1 + cs.length) % cs.length; sfx.move(); this.markCursor(); }
        if (st.pressed.down) { this.cursor[cp] = (this.cursor[cp] + 1) % cs.length; sfx.move(); this.markCursor(); }
        const c = cs[this.cursor[cp]];
        if (!c) continue;
        const usable = this.canUse(c, p);
        const dir = (st.pressed.right ? 1 : 0) - (st.pressed.left ? 1 : 0);
        if (dir) {
          if (!usable) { sfx.bad(); this.ownerHint(c); }
          else if (c.type === 'slider') this.setSlider(c, c.get() + dir * c.step);
          else if (c.type === 'choice') this.cycle(c, dir);
        }
        if (st.pressed.confirm) {
          if (!usable) { sfx.bad(); this.ownerHint(c); }
          else if (c.type === 'button') this.press(c);
          else if (c.type === 'choice') this.cycle(c, 1);
        }
        if (st.pressed.back) { this.close(); return; }
      }
      if (this.inst.update && !this.inst.action) this.inst.update(dt);
    }
    if (!this.open) return;
    this.updateLabels();
    const ctx = this.ctx;
    if (this.table === null) { loadJouets().then(() => { if (this.table) this.table.key = ''; }); try { this.table = new Table3D(); } catch (e) { console.warn('table 3D', e); this.table = false; } }
    // taille réelle à l’écran : dessin net, et au moins ~12 px CSS pour tout texte
    const cw = this.canvas.clientWidth, ch = this.canvas.clientHeight;
    if (cw && ch) {
      const sc = Math.min(cw / 560, ch / 360), px = Math.round(560 * Math.min(2.6, Math.max(1, Math.ceil(sc * Math.min(2, devicePixelRatio || 1) * 4) / 4)));
      TXT_MIN.v = Math.min(19, Math.max(11.5, 12 / sc)); if (this.canvas.width !== px) { this.canvas.width = px; this.canvas.height = Math.round(px * 360 / 560); }
    }
    const T = this.table && !this.table.lost ? this.table : null;
    if (!this.inst || !this.inst.draw) return;
    const main = (c) => { const M = this.hand; if (this.inst.action && M.libre && !this.inst.over && !this.inst.viseur) H.emoji(c, this.inst.icone || '👆', M.x, M.y + 6, 30); };
    if (T) { T.begin(); this.inst.draw(T.ctx, 560, 360, this.t); main(T.ctx); T.end(ctx, dt); }
    else { const k = this.canvas.width / 560; ctx.setTransform(k, 0, 0, k, 0, 0); ctx.clearRect(0, 0, 560, 360); this.inst.draw(ctx, 560, 360, this.t); main(ctx); ctx.setTransform(1, 0, 0, 1, 0, 0); }
  }

  ownerHint(c) {
    const s = document.getElementById('pstatus');
    s.textContent = `Ce réglage est pour ${c.owner === 1 ? 'Bleuet (joueur 1)' : 'Citron (joueur 2)'} : les deux canards doivent coopérer !`;
    s.className = 'warn';
  }
}
