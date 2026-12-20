// Caméra réglable à la souris / au doigt / au clavier / à la manette + guide des commandes.
// Glisser = tourner la vue · molette (ou boutons 🔍) = zoom · clic court = marcher jusque-là.
export function cameraControls(canvas, { onClick, yaw = 0, keysHtml = '' } = {}) {
  const cam = { yaw, pitch: 0, zoom: 1, fp: false };
  const ZMIN = 0.18;
  const clampP = () => { cam.pitch = Math.max(-0.5, Math.min(0.6, cam.pitch)); };
  const clampZ = () => { cam.zoom = Math.max(ZMIN, Math.min(2.4, cam.zoom)); };
  const setFP = (v) => { cam.fp = v; const b = document.getElementById('camEye'); if (b) b.classList.toggle('on', v); };
  cam.toggleFP = () => setFP(!cam.fp);
  let drag = null;
  canvas.addEventListener('pointerdown', (e) => {
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, moved: false, btn: e.button };
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    if (Math.hypot(e.clientX - drag.x0, e.clientY - drag.y0) > 8) drag.moved = true;
    if (drag.moved) {
      cam.yaw -= (e.clientX - drag.x) * 0.006;
      cam.pitch += (e.clientY - drag.y) * 0.004; clampP();
      document.body.style.cursor = 'grabbing';
    }
    drag.x = e.clientX; drag.y = e.clientY;
  });
  const end = (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    if (!drag.moved && drag.btn === 0 && e.pointerType !== 'touch' && onClick) onClick(e);
    drag = null; document.body.style.cursor = '';
  };
  canvas.addEventListener('pointerup', end); canvas.addEventListener('pointercancel', end);
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  canvas.addEventListener('wheel', (e) => {
    e.preventDefault();
    if (cam.fp) { if (e.deltaY > 0) setFP(false); return; }
    if (e.deltaY < 0 && cam.zoom <= ZMIN + 1e-3) { setFP(true); return; } // tout près → vue du caneton
    cam.zoom *= 1 + Math.sign(e.deltaY) * 0.12; clampZ();
  }, { passive: false });
  // clavier : J / L tourner, I / K pencher, + / − zoom
  const held = new Set();
  addEventListener('keydown', (e) => { held.add(e.code); if (e.code === 'KeyH') toggleHelp(); if (e.code === 'KeyV') cam.toggleFP(); });
  addEventListener('keyup', (e) => held.delete(e.code));
  addEventListener('blur', () => held.clear());
  cam.update = (dt) => {
    if (held.has('KeyJ')) cam.yaw += dt * 1.8;
    if (held.has('KeyL')) cam.yaw -= dt * 1.8;
    if (held.has('KeyI')) { cam.pitch -= dt * 0.8; clampP(); }
    if (held.has('KeyK')) { cam.pitch += dt * 0.8; clampP(); }
    if (held.has('Equal') || held.has('NumpadAdd')) { cam.zoom *= 1 - dt * 0.9; clampZ(); }
    if (held.has('Minus') || held.has('Digit6') || held.has('NumpadSubtract')) { cam.zoom *= 1 + dt * 0.9; clampZ(); }
    // manette : stick droit = tourner / zoom, gâchettes LB/RB = tourner
    const pads = navigator.getGamepads ? [...navigator.getGamepads()].filter((g) => g && g.connected) : [];
    for (const gp of pads) {
      const rx = gp.axes[2] || 0, ry = gp.axes[3] || 0;
      if (Math.abs(rx) > 0.3) cam.yaw -= rx * dt * 2;
      if (Math.abs(ry) > 0.3) { cam.zoom *= 1 + ry * dt; clampZ(); }
      if (gp.buttons[4]?.pressed) cam.yaw += dt * 1.8;
      if (gp.buttons[5]?.pressed) cam.yaw -= dt * 1.8;
    }
  };
  // boutons à l'écran + aide
  const css = document.createElement('style');
  css.textContent = `#camBtns{position:fixed;right:12px;bottom:70px;z-index:11;display:flex;flex-direction:column;gap:8px}
#camBtns button.on{background:#ffd23f}
#camBtns button{width:54px;height:54px;border-radius:50%;border:3px solid #fff;background:#ffffffd9;font-size:24px;font-weight:900;box-shadow:0 4px 12px #0003;color:#1f2a44}
#helpOv{position:fixed;inset:0;z-index:40;display:none;align-items:center;justify-content:center;background:#0004}
#helpOv.show{display:flex}
#helpOv .hc{background:#fffdf7;border-radius:24px;border:5px solid #fff;box-shadow:0 20px 60px #0005;padding:20px 28px;max-width:min(720px,94vw);max-height:92vh;overflow:auto;font-size:19px;line-height:1.55}
#helpOv h2{margin:0 0 8px}
#helpOv table{border-collapse:collapse;width:100%}
#helpOv td{padding:6px 8px;border-bottom:2px solid #eef1f5;vertical-align:top}
#helpOv td:first-child{font-weight:800;white-space:nowrap}
#helpOv kbd{display:inline-block;min-width:1.6em;padding:1px 7px;border-radius:7px;background:#eef1f5;border:2px solid #cfd8e3;font:inherit;font-weight:800;text-align:center}
body.touch #camBtns{bottom:200px}
#keys{right:200px}`;
  document.head.append(css);
  const box = document.createElement('div'); box.id = 'camBtns';
  box.innerHTML = '<button id="camEye" title="Vue du caneton (V)">👁</button><button id="camHelp" title="Commandes (H)">?</button><button id="camIn" title="Zoomer">＋</button><button id="camOut" title="Dézoomer">−</button><button id="camRot" title="Tourner la vue">⟲</button>';
  document.body.append(box);
  const stopEv = (el, fn) => el.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); fn(); });
  stopEv(box.querySelector('#camIn'), () => { if (cam.zoom <= ZMIN + 1e-3) setFP(true); cam.zoom *= 0.8; clampZ(); });
  stopEv(box.querySelector('#camOut'), () => { if (cam.fp) { setFP(false); return; } cam.zoom *= 1.2; clampZ(); });
  stopEv(box.querySelector('#camRot'), () => { cam.yaw += Math.PI / 4; });
  stopEv(box.querySelector('#camHelp'), () => toggleHelp());
  stopEv(box.querySelector('#camEye'), () => cam.toggleFP());
  const ov = document.createElement('div'); ov.id = 'helpOv';
  ov.innerHTML = `<div class="hc"><h2>🎮 Commandes</h2><table>
<tr><td>Bleuet (toi)</td><td><kbd>Z</kbd><kbd>Q</kbd><kbd>S</kbd><kbd>D</kbd> (ou <kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd>) pour marcher · <kbd>E</kbd> ou <kbd>Espace</kbd> pour agir</td></tr>
<tr><td>Citron</td><td>Citron te suit tout seul (jeu en solo). Les flèches et <kbd>Entrée</kbd> pilotent aussi Bleuet.</td></tr>
<tr><td>Souris</td><td>Clic sur le sol : marcher jusque-là · <b>glisser</b> : tourner et pencher la vue · <b>molette</b> : zoom · clic sur la bulle jaune : agir</td></tr>
<tr><td>Vue au clavier</td><td><kbd>J</kbd> <kbd>L</kbd> tourner · <kbd>I</kbd> <kbd>K</kbd> pencher · <kbd>+</kbd> <kbd>−</kbd> zoom</td></tr>
<tr><td>Vue du caneton 👁</td><td><kbd>V</kbd> ou le bouton 👁 : voir avec les yeux de Bleuet (zoomer à fond fait pareil) · glisser la souris pour regarder autour · molette arrière pour ressortir</td></tr>
<tr><td>Manettes</td><td>Stick gauche : marcher · <kbd>A</kbd> : agir · stick droit ou <kbd>LB</kbd>/<kbd>RB</kbd> : tourner la vue</td></tr>
<tr><td>Tablette / téléphone</td><td>Joystick en bas à gauche · bouton <kbd>A</kbd> · glisser un doigt sur la vue pour la tourner · boutons ＋ / − pour le zoom</td></tr>
<tr><td>Dans une énigme</td><td>Haut / bas : choisir une ligne · gauche / droite : changer la valeur · <kbd>E</kbd> / <kbd>Entrée</kbd> / <kbd>A</kbd> : valider (ou clique sur les boutons)</td></tr>
${keysHtml}
</table><button class="go sel" id="helpClose" style="margin-top:12px">Compris !</button></div>`;
  document.body.append(ov);
  function toggleHelp() { ov.classList.toggle('show'); }
  ov.querySelector('#helpClose').addEventListener('click', () => ov.classList.remove('show'));
  ov.addEventListener('pointerdown', (e) => { if (e.target === ov) ov.classList.remove('show'); });
  // vue subjective : yeux du caneton ; renvoie true si elle a placé la caméra
  cam.applyFP = (camera, root, eyeH = 0.72) => {
    if (!cam.fp) { root.visible = true; return false; }
    root.visible = false;
    const fx = -Math.sin(cam.yaw), fz = -Math.cos(cam.yaw);
    camera.position.set(root.position.x + fx * 0.2, root.position.y + eyeH, root.position.z + fz * 0.2);
    camera.lookAt(camera.position.x + fx, camera.position.y - cam.pitch * 0.9 - 0.08, camera.position.z + fz);
    return true;
  };
  cam.helpOpen = () => ov.classList.contains('show');
  cam.closeHelp = () => ov.classList.remove('show');
  return cam;
}
