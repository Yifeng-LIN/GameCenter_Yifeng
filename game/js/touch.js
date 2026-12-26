// Commandes tactiles pour jouer sur téléphone ou tablette, sans clavier ni manette.
// Deux pouces : le gauche tourne (gauche / droite), le droit avance et recule. Boutons à côté du pouce droit.
// Glisser un doigt sur l’écran fait tourner la caméra ; pincer avec deux doigts fait zoomer.
// Dans les énigmes, on touche directement les boutons du panneau.

const q = new URLSearchParams(location.search);
export const IS_TOUCH = q.has('touch') || (!q.has('notouch') && (matchMedia('(pointer: coarse)').matches || navigator.maxTouchPoints > 0 && !matchMedia('(pointer: fine)').matches));

// lu par input.js (joueur 1)
export const touchState = { x: 0, y: 0, pressed: {}, zoom: 0 };

// ---------- les deux pouces, les mêmes dans tous les jeux ----------
// À gauche, une glissière couchée (gauche / droite) ; à droite, une glissière debout (avancer / reculer).
// Chacune suit son propre doigt et vient se placer dessous ; les deux marchent en même temps.
// hote : l’élément qui les contient et qui les montre ou les cache. sortie : reçoit x et y, de −1 à 1.
// boutons : ceux que le pouce droit va toucher (sauter, turbo…). Il doit lâcher la glissière pour y aller :
// on continue alors d’avancer tant qu’il appuie, et un court instant après, le temps qu’il revienne.
// hote.fond : vrai quand le pouce droit pousse au-delà du bord vers l’avant (courir).
const CSS_POUCES = `.deux{position:fixed!important;inset:0!important;width:auto!important;height:auto!important;border:0!important;border-radius:0!important;background:none!important;box-shadow:none!important;opacity:1!important;pointer-events:none;touch-action:none}
.deux::before,.deux>:not(.pz){display:none!important}
.pz{position:absolute;bottom:0;height:62vh;pointer-events:auto;touch-action:none;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}
.pz.g{left:0;width:42vw}.pz.d{right:0;width:calc(max(20px,env(safe-area-inset-right)) + 72px)}
.pz i{position:absolute;box-sizing:border-box;border-radius:36px;background:#14243d38!important;border:3px solid #fffa;opacity:.8;pointer-events:none}
.pz.g i{width:156px;height:68px;left:var(--x,max(20px,env(safe-area-inset-left)));top:var(--y,calc(100% - 98px))}
.pz.d i{width:68px;height:156px;right:max(20px,env(safe-area-inset-right));top:var(--y,calc(100% - 180px))}
.pz i::before,.pz i::after{position:absolute;color:#fff;font:900 17px/20px sans-serif;width:20px;text-align:center;text-shadow:0 1px 3px #0009}
.pz.g i::before{content:"◀\uFE0E";left:7px;top:21px}.pz.g i::after{content:"▶\uFE0E";right:7px;top:21px}
.pz.d i::before{content:"▲\uFE0E";left:21px;top:7px}.pz.d i::after{content:"▼\uFE0E";left:21px;bottom:7px}
.pz b{position:absolute;left:50%;top:50%;width:54px;height:54px;margin:-27px 0 0 -27px;border-radius:50%;background:#fffd;box-shadow:0 3px 10px #0005;z-index:1}
.pz.on i{background:#14243d5c!important;border-color:#fff;opacity:1}`;
export function deuxPouces(hote, { sortie = touchState, boutons = [] } = {}) {
  if (!document.getElementById('cssPouces')) { const c = document.createElement('style'); c.id = 'cssPouces'; c.textContent = CSS_POUCES; document.head.append(c); }
  hote.classList.add('deux'); hote.fond = false; sortie.duo = true;
  const COURSE = 44, MORT = 0.14, SUITE = 450; let lache = -1e9, dernier = 0, fondAv = false, relais = null, fin = 0;
  const stop = () => { clearTimeout(fin); relais = null; };
  const glissiere = (cote, axe, donne) => {
    const z = document.createElement('div'); z.className = 'pz ' + cote; z.innerHTML = '<i><b></b></i>'; hote.append(z);
    const rail = z.firstChild, rond = rail.firstChild; let id = null, c0 = 0;
    const bouge = (e) => { const brut = ((axe === 'x' ? e.clientX : e.clientY) - c0) / COURSE, v = Math.max(-1, Math.min(1, brut)); rond.style.transform = axe === 'x' ? `translateX(${v * COURSE}px)` : `translateY(${v * COURSE}px)`; donne(Math.abs(v) < MORT ? 0 : v, brut); };
    z.addEventListener('pointerdown', (e) => {
      e.preventDefault(); if (id !== null) return; id = e.pointerId; try { z.setPointerCapture(id); } catch (x) { /* doigt déjà levé */ } z.classList.add('on');
      const r = z.getBoundingClientRect(), y = Math.max(r.top + (axe === 'x' ? 36 : 80), Math.min(r.bottom - (axe === 'x' ? 36 : 84), e.clientY)); z.style.setProperty('--y', y - r.top - (axe === 'x' ? 34 : 78) + 'px');
      if (axe === 'x') { c0 = Math.max(r.left + 82, Math.min(r.right - 78, e.clientX)); z.style.setProperty('--x', c0 - r.left - 78 + 'px'); } else c0 = y;
      bouge(e);
    });
    z.addEventListener('pointermove', (e) => { if (e.pointerId === id) bouge(e); });
    const leve = (e) => { if (id === null || (e && e.pointerId !== id)) return; id = null; z.classList.remove('on'); rond.style.transform = ''; z.style.removeProperty('--x'); z.style.removeProperty('--y'); donne(0, 0, !!e && e.type === 'pointerup'); };
    for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) z.addEventListener(n, leve);
    return () => leve();
  };
  const g = glissiere('g', 'x', (v) => { sortie.x = v; });
  const d = glissiere('d', 'y', (v, brut, leve) => { if (leve) { lache = performance.now(); dernier = sortie.y; fondAv = hote.fond; } else stop(); sortie.y = v; hote.fond = brut < -1.25; });
  for (const b of boutons) if (b) b.addEventListener('pointerdown', (e) => { if (relais !== null || sortie.y || !dernier || performance.now() - lache > SUITE) { if (relais !== null) { clearTimeout(fin); relais = e.pointerId; } return; } relais = e.pointerId; sortie.y = dernier; hote.fond = fondAv; });
  const rend = (e) => { if (relais === null || e.pointerId !== relais) return; clearTimeout(fin); fin = setTimeout(() => { relais = null; sortie.y = 0; hote.fond = false; }, SUITE); };
  addEventListener('pointerup', rend, true); addEventListener('pointercancel', rend, true);
  const tout = () => { g(); d(); stop(); dernier = 0; sortie.x = sortie.y = 0; hote.fond = false; };
  addEventListener('blur', tout); document.addEventListener('visibilitychange', () => { if (document.hidden) tout(); });
}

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
  const joy = document.getElementById('tjoy'), knob = document.getElementById('tknob');
  if (IS_TOUCH) deuxPouces(joy, { boutons: [document.getElementById('tA'), document.getElementById('tJump')] });
  else { // à la souris, une seule main : un rond qui fait tout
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
  }

  const bind = (id, name) => {
    const el = document.getElementById(id);
    el.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); touchState.pressed[name] = true; el.classList.add('down'); });
    const up = () => el.classList.remove('down');
    el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up); el.addEventListener('pointerleave', up);
  };
  bind('tA', 'confirm'); bind('tJump', 'jump'); bind('tBook', 'book'); bind('tBack', 'back');

  if (!IS_TOUCH) return;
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


// appelé à chaque image : n’affiche les commandes que pendant qu’on marche
export function touchFrame(state) {
  document.body.classList.toggle('walking', state === 'play');
}
