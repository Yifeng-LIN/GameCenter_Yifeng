// 蓝牙手柄连接向导 + 实时测试
import { padSnapshot, padButtons } from './input.js';

const $ = (id) => document.getElementById(id);

const PADS = {
  xbox: {
    label: 'Manette Xbox',
    pair: ['Appuie sur le <b>bouton Xbox</b> au centre pour allumer la manette (le logo s’allume).', 'Maintiens le petit <b>bouton d’appairage</b> (sur le dessus, à côté du port USB) 3 secondes, jusqu’à ce que le logo <b>clignote vite</b> : la manette est en mode appairage.'],
    name: '« Xbox Wireless Controller »',
  },
  ps: {
    label: 'Manette PS4 / PS5',
    pair: ['Éteins d’abord la manette (la barre lumineuse est éteinte).', 'Maintiens en même temps le <b>bouton PS</b> et le bouton <b>Share</b> (sur PS5 : <b>Create</b>, en haut à gauche du pavé tactile) environ 3 secondes, jusqu’à ce que la barre <b>clignote deux fois de suite</b>.'],
    name: '« Wireless Controller » ou « DualSense Wireless Controller »',
  },
  switch: {
    label: 'Manette Switch Pro',
    pair: ['Maintiens le petit <b>bouton rond de synchronisation</b> (sur le dessus, à côté du port USB-C) environ 1 seconde, jusqu’à ce que les 4 voyants <b>défilent</b>.'],
    name: '« Pro Controller »',
  },
  other: {
    label: '8BitDo / autre manette',
    pair: ['8BitDo : allume avec <b>Start + X</b> (mode X-input, le plus fiable), puis maintiens le <b>bouton d’appairage</b> 3 secondes : le voyant clignote vite.', 'Autre manette : cherche « appairage Bluetooth / mode PC » dans la notice ; en général il faut maintenir Home ou le bouton d’appairage jusqu’à ce que le voyant clignote vite.'],
    name: 'le nom de la manette (par ex. « 8BitDo SN30 Pro »)',
  },
};
const OSES = {
  win: {
    label: 'Windows',
    steps: (n) => ['Ouvre <b>Démarrer → Paramètres → Bluetooth et appareils</b> et vérifie que le Bluetooth est <b>activé</b>.', 'Clique sur <b>« Ajouter un appareil » → « Bluetooth »</b>.', `Clique sur ${n} dans la liste et attends « <b>Connecté</b> ».`],
  },
  mac: {
    label: 'Mac',
    steps: (n) => ['Clique sur <b> (en haut à gauche) → Réglages Système → Bluetooth</b> et vérifie que le Bluetooth est <b>activé</b>.', `Dans « Appareils à proximité », trouve ${n} et clique sur <b>« Se connecter »</b>.`, 'Attends qu’elle apparaisse dans « Mes appareils » avec « <b>Connecté</b> ».'],
  },
};

const NEED = [['A', 'confirm'], ['B', 'back'], ['X', 'jump'], ['Y', 'book'], ['↑', 'su'], ['↓', 'sd'], ['←', 'sl'], ['→', 'sr'], ['Stick droit', 'rs']];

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
    $('pgSteps').innerHTML = `<h3>Mettre la manette en mode appairage</h3><ol>${P.pair.map((x) => `<li>${x}</li>`).join('')}</ol>
      <h3>Appairer sur ${O.label}</h3><ol>${O.steps(P.name).map((x) => `<li>${x}</li>`).join('')}</ol>
      <h3>Revenir ici pour tester</h3><ol><li>Clique une fois sur cette page (pour qu’elle soit au premier plan).</li><li><b>Appuie sur le bouton A de la manette</b> : son dessin apparaît à droite.</li><li>Essaie chaque bouton et les deux sticks : quand tout est vert, c’est gagné !</li><li>Pour jouer à deux, connecte une deuxième manette de la même façon.</li></ol>`;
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
            <div class="ph2">${i === 0 ? '🔵 Joueur 1 · Bleuet' : i === 1 ? '🟡 Joueur 2 · Citron' : '⚪ Manette en trop (non utilisée)'}<span class="sp" style="flex:1"></span>
              ${g.vibrationActuator ? '<button class="vib">📳 Test de vibration</button>' : ''}</div>
            <div class="pid">${g.id.replace(/[<>&]/g, '')} · ${g.mapping === 'standard' ? '✅ disposition standard' : '⚠️ disposition non standard (passe en mode X-input)'}</div>
            <canvas width="400" height="225"></canvas>
            <div class="chk"></div></div>`).join('')
          + (pads.length === 1 ? '<div class="pempty">Pour jouer à deux : connecte une deuxième manette et appuie sur son bouton A.</div>' : '')
        : `<div class="pempty"><div class="wave">🎮</div><b>Aucune manette détectée</b><br>Une fois appairée (étapes à gauche),<br><b>appuie sur le bouton A de la manette sur cette page</b>.<br><small style="color:#888">Pas de manette ? Pas grave, on peut jouer au clavier.</small></div>`;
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
      const html = NEED.map(([l, k]) => `<span class="${s.has(k) ? 'ok' : ''}">${s.has(k) ? '✓' : '○'} ${l}</span>`).join('') + (done ? ' <span class="ok-all">🎉 Tout fonctionne !</span>' : '');
      const chk = el.querySelector('.chk');
      if (chk.innerHTML !== html) chk.innerHTML = html;
    });
    $('pgState').textContent = !pads.length ? '⏳ En attente d’une manette…' : allOk ? `✅ ${pads.length} manette(s) testée(s) avec succès : on peut jouer !` : `🎮 ${pads.length} connectée(s) : appuie sur chaque bouton`;
  }

  function show() { open = true; lastSig = '#'; prevCount = -1; renderSteps(); $('padguide').classList.add('show'); update(); }
  function hide() { open = false; $('padguide').classList.remove('show'); onClose && onClose(); }
  $('pgDone').addEventListener('click', hide);
  $('pgKeys').addEventListener('click', hide);
  return { show, hide, update, get open() { return open; } };
}
