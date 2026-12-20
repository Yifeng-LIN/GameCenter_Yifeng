// Commandes tactiles pour jouer sur téléphone ou tablette, sans clavier ni manette.
// Joystick à gauche (marcher), boutons à droite (parler / valider, sauter, carnet, retour).
// Glisser un doigt sur l’écran fait tourner la caméra ; pincer avec deux doigts fait zoomer.
// Dans les énigmes, on touche directement les boutons du panneau.

const q = new URLSearchParams(location.search);
export const IS_TOUCH = q.has('touch') || (!q.has('notouch') && (matchMedia('(pointer: coarse)').matches || navigator.maxTouchPoints > 0 && !matchMedia('(pointer: fine)').matches));

// lu par input.js (joueur 1)
export const touchState = { x: 0, y: 0, pressed: {}, zoom: 0 };

export function initTouch() {
  if (!IS_TOUCH) {
    // Sur ordinateur : les mêmes boutons à l’écran, pour jouer seulement à la souris.
    // Ils se cachent quand on joue au clavier, et reviennent dès qu’on clique.
    document.body.classList.add('mouseui');
    addEventListener('keydown', (e) => { if (!e.repeat && /^(Key[WASDZQE]|Arrow|Space)/.test(e.code)) document.body.classList.remove('mouseui'); });
    addEventListener('pointerdown', (e) => { if (e.pointerType === 'mouse') document.body.classList.add('mouseui'); });
  } else document.body.classList.add('touch');
  const ui = document.createElement('div'); ui.id = 'touchui';
  ui.innerHTML = `
    <div id="tjoy"><div id="tknob"></div></div>
    <div id="tbtns">
      <button id="tA" class="tb big" aria-label="Parler ou valider">💬</button>
      <button id="tJump" class="tb" aria-label="Sauter">⤴️</button>
      <button id="tBook" class="tb sm" aria-label="Carnet">📒</button>
      <button id="tBack" class="tb sm" aria-label="Retour">✕</button>
    </div>`;
  document.body.appendChild(ui);
  if (!IS_TOUCH) { document.getElementById('tA').title = 'Parler / valider (E)'; document.getElementById('tJump').title = 'Sauter (Espace)'; document.getElementById('tBook').title = 'Carnet (Tab)'; document.getElementById('tBack').title = 'Retour (Échap)'; }
  const turn = document.createElement('div'); turn.id = 'turnPhone';
  turn.innerHTML = '<div>📱↻</div><p>Tourne ton téléphone en mode paysage pour mieux jouer !</p>';
  document.body.appendChild(turn);
  turn.addEventListener('click', () => document.body.classList.add('turnok'));
  turn.querySelector('p').insertAdjacentHTML('afterend', '<small style="opacity:.7;font-weight:600">(touche l’écran pour jouer quand même)</small>');

  // joystick : le doigt peut se poser n’importe où dans la zone, le bouton suit
  const joy = document.getElementById('tjoy'), knob = document.getElementById('tknob');
  let jid = null, cx = 0, cy = 0;
  const R = 52;
  const move = (x, y) => {
    let dx = x - cx, dy = y - cy; const l = Math.hypot(dx, dy);
    if (l > R) { dx *= R / l; dy *= R / l; }
    knob.style.transform = `translate(${dx}px, ${dy}px)`;
    const nx = dx / R, ny = dy / R, m = Math.hypot(nx, ny);
    touchState.x = m < 0.15 ? 0 : nx; touchState.y = m < 0.15 ? 0 : ny;
  };
  const end = (e) => { if (e && e.pointerId !== undefined && jid !== null && e.pointerId !== jid) return; jid = null; touchState.x = touchState.y = 0; knob.style.transform = ''; joy.classList.remove('on'); };
  joy.addEventListener('pointerdown', (e) => {
    e.preventDefault(); jid = e.pointerId; joy.setPointerCapture(e.pointerId); joy.classList.add('on');
    const r = joy.getBoundingClientRect(); cx = r.left + r.width / 2; cy = r.top + r.height / 2; move(e.clientX, e.clientY);
  });
  joy.addEventListener('pointermove', (e) => { if (e.pointerId === jid) move(e.clientX, e.clientY); });
  joy.addEventListener('pointerup', end); joy.addEventListener('pointercancel', end); joy.addEventListener('lostpointercapture', end);

  const bind = (id, name) => {
    const el = document.getElementById(id);
    el.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); touchState.pressed[name] = true; el.classList.add('down'); });
    const up = () => el.classList.remove('down');
    el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up); el.addEventListener('pointerleave', up);
  };
  bind('tA', 'confirm'); bind('tJump', 'jump'); bind('tBook', 'book'); bind('tBack', 'back');

  bindPrompt();

  if (!IS_TOUCH) { bindPrompt(); return; }
  // pincer pour zoomer (deux doigts sur la vue 3D)
  const cv = document.getElementById('view'); const pts = new Map(); let pd = 0;
  cv.addEventListener('pointerdown', (e) => { if (e.pointerType === 'touch') pts.set(e.pointerId, [e.clientX, e.clientY]); });
  cv.addEventListener('pointermove', (e) => {
    if (!pts.has(e.pointerId)) return; pts.set(e.pointerId, [e.clientX, e.clientY]);
    if (pts.size === 2) { const [a, b] = [...pts.values()]; const d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pd) touchState.zoom += (pd - d) * 0.004; pd = d; }
  });
  const rm = (e) => { pts.delete(e.pointerId); if (pts.size < 2) pd = 0; };
  cv.addEventListener('pointerup', rm); cv.addEventListener('pointercancel', rm);

  // empêcher le défilement / zoom de la page par erreur
  document.addEventListener('touchmove', (e) => { if (!e.target.closest('#pcontrols, .scroll, #help, #book, #panel, #padguide, #intro, #ending')) e.preventDefault(); }, { passive: false });
  document.addEventListener('gesturestart', (e) => e.preventDefault());
}

// toucher ou cliquer la bulle « Appuie pour aider » au-dessus d’un habitant = parler
let promptBound = false;
function bindPrompt() {
  if (promptBound) return; promptBound = true;
  const pr = document.getElementById('prompt');
  if (pr) pr.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); touchState.pressed.confirm = true; });
}

// appelé à chaque image : n’affiche les commandes que pendant qu’on marche
export function touchFrame(state) {
  document.body.classList.toggle('walking', state === 'play');
}
