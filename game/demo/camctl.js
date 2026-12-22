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
  // deux doigts : zoomer
  const pts = new Map(); let pd = 0;
  canvas.addEventListener('pointerdown', (e) => { if (e.pointerType === 'touch') pts.set(e.pointerId, [e.clientX, e.clientY]); }, true);
  canvas.addEventListener('pointermove', (e) => {
    if (!pts.has(e.pointerId)) return; pts.set(e.pointerId, [e.clientX, e.clientY]);
    if (pts.size !== 2) return; drag = null;
    const [a, b] = [...pts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pd) { cam.zoom *= 1 + (pd - d) * 0.005; clampZ(); } pd = d;
  }, true);
  for (const n of ['pointerup', 'pointercancel']) canvas.addEventListener(n, (e) => { pts.delete(e.pointerId); pd = 0; }, true);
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
  addEventListener('keydown', (e) => { held.add(e.code); if (e.code === 'KeyH') toggleHelp(); if (e.code === 'KeyV') cam.toggleFP(); if (e.code === 'KeyF' && !e.repeat) toggleFull(); });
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
#keys{display:none!important}
@media (max-height:560px){#camBtns{gap:5px;bottom:60px}#camBtns button{width:42px;height:42px;font-size:19px;border-width:2px}body.touch #camBtns{top:8px;bottom:auto}}
`;
  document.head.append(css);
  const box = document.createElement('div'); box.id = 'camBtns';
  box.innerHTML = '<button id="camFull" title="Plein écran (F)">⛶</button><button id="camEye" title="Vue du caneton (V)">👁</button><button id="camHelp" title="Commandes (H)">?</button><button id="camIn" title="Zoomer">＋</button><button id="camOut" title="Dézoomer">−</button><button id="camRot" title="Tourner la vue">⟲</button>';
  document.body.append(box);
  const stopEv = (el, fn) => el.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); fn(); });
  stopEv(box.querySelector('#camIn'), () => { if (cam.zoom <= ZMIN + 1e-3) setFP(true); cam.zoom *= 0.8; clampZ(); });
  stopEv(box.querySelector('#camOut'), () => { if (cam.fp) { setFP(false); return; } cam.zoom *= 1.2; clampZ(); });
  stopEv(box.querySelector('#camRot'), () => { cam.yaw += Math.PI / 4; });
  stopEv(box.querySelector('#camHelp'), () => toggleHelp());
  stopEv(box.querySelector('#camEye'), () => cam.toggleFP());
  stopEv(box.querySelector('#camFull'), () => toggleFull());
  // bandeau des touches, toujours visible (cachable)
  const touch = isTouch();
  keyBar(touch
    ? '<span>🕹️ joystick : marcher</span><span>☝️ glisser : regarder autour</span><span>🤏 ＋ − : zoom</span><span>👁 yeux du caneton</span><span>⛶ plein écran</span>'
    : '<span><kbd>Z</kbd><kbd>S</kbd> avancer / reculer</span><span><kbd>Q</kbd><kbd>D</kbd> gauche / droite</span><span><kbd>J</kbd><kbd>L</kbd> ou 🖱️ glisser : regarder à gauche / droite</span><span>🖱️ molette : zoom</span><span><kbd>E</kbd> agir</span><span><kbd>V</kbd> yeux du caneton</span><span><kbd>F</kbd> plein écran</span><span><kbd>H</kbd> aide</span>',
    { parent: box, prepend: true });
  const ov = document.createElement('div'); ov.id = 'helpOv';
  ov.innerHTML = `<div class="hc"><h2>🎮 Commandes</h2><table>
<tr><td>Bleuet (toi)</td><td><kbd>Z</kbd><kbd>Q</kbd><kbd>S</kbd><kbd>D</kbd> (ou <kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd>) pour marcher · <kbd>E</kbd> ou <kbd>Espace</kbd> pour agir</td></tr>
<tr><td>Citron</td><td>Citron te suit tout seul (jeu en solo). Les flèches et <kbd>Entrée</kbd> pilotent aussi Bleuet.</td></tr>
<tr><td>Souris</td><td>Clic sur le sol : marcher jusque-là · <b>glisser</b> : tourner et pencher la vue · <b>molette</b> : zoom · clic sur la bulle jaune : agir</td></tr>
<tr><td>Vue au clavier</td><td><kbd>J</kbd> <kbd>L</kbd> tourner · <kbd>I</kbd> <kbd>K</kbd> pencher · <kbd>+</kbd> <kbd>−</kbd> zoom</td></tr>
<tr><td>Vue du caneton 👁</td><td><kbd>V</kbd> ou le bouton 👁 : voir avec les yeux de Bleuet (zoomer à fond fait pareil) · glisser la souris pour regarder autour · molette arrière pour ressortir</td></tr>
<tr><td>Plein écran</td><td><kbd>F</kbd> ou le bouton ⛶ (<kbd>Échap</kbd> pour sortir)</td></tr>
<tr><td>Où aller ?</td><td>Suis la <b>flèche jaune</b> près de Bleuet : l’étiquette en haut dit où aller et à combien de mètres. Si le but est hors de l’écran, une flèche sur le bord le montre.</td></tr>
<tr><td>Manettes</td><td>Stick gauche : marcher · <kbd>A</kbd> : agir · stick droit ou <kbd>LB</kbd>/<kbd>RB</kbd> : tourner la vue</td></tr>
<tr><td>Tablette / téléphone</td><td>Joystick en bas à gauche · bouton <kbd>A</kbd> · glisser un doigt sur la vue pour la tourner · boutons ＋ / − pour le zoom</td></tr>
<tr><td>Dans une énigme</td><td>Haut / bas : choisir une ligne · gauche / droite : changer la valeur · <kbd>E</kbd> / <kbd>Entrée</kbd> / <kbd>A</kbd> : valider (ou clique sur les boutons)</td></tr>
${keysHtml}
</table><button class="go sel" id="helpClose" style="margin-top:12px">Compris !</button></div>`;
  document.body.append(ov);
  function toggleHelp() { ov.classList.toggle('show'); }
  function toggleFull() {
    try { document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen().catch(() => {}); } catch (e) { /* pas de plein écran */ }
  }
  addEventListener('fullscreenchange', () => { const b = document.getElementById('camFull'); if (b) b.classList.toggle('on', !!document.fullscreenElement); });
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

// Flèche-guide vers le prochain objectif : flèche 3D au sol près du caneton,
// balise au-dessus du but, étiquette avec la distance, flèche au bord si le but est hors écran.
export function guideArrow(THREE, scene, camera, { meshes = true } = {}) {
  guideCss();
  const yellow = new THREE.MeshBasicMaterial({ color: 0xffd23f, transparent: true, opacity: 0.92, depthWrite: false });
  const edge = new THREE.MeshBasicMaterial({ color: 0x1f2a44, transparent: true, opacity: 0.55, depthWrite: false });
  const arrow = new THREE.Group();
  const shape = new THREE.Shape();
  shape.moveTo(0, 0.62); shape.lineTo(0.34, 0.18); shape.lineTo(0.13, 0.18); shape.lineTo(0.13, -0.32);
  shape.lineTo(-0.13, -0.32); shape.lineTo(-0.13, 0.18); shape.lineTo(-0.34, 0.18); shape.closePath();
  const g = new THREE.ShapeGeometry(shape); g.rotateX(-Math.PI / 2); g.rotateY(Math.PI);
  const a1 = new THREE.Mesh(g, yellow); a1.renderOrder = 5;
  const a0 = new THREE.Mesh(g, edge); a0.scale.setScalar(1.18); a0.position.y = -0.005; a0.renderOrder = 4;
  arrow.add(a0, a1); scene.add(arrow);
  const beacon = new THREE.Group();
  const cone = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.55, 4), yellow); cone.rotation.x = Math.PI; beacon.add(cone);
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.55, 0.75, 32), yellow); ring.rotation.x = -Math.PI / 2; ring.position.y = -1.7; ring.renderOrder = 5; beacon.add(ring);
  scene.add(beacon);
  const tag = document.createElement('div'); tag.id = 'guideTag'; document.body.append(tag);
  const ed = document.createElement('div'); ed.id = 'guideEdge'; ed.innerHTML = '<div>➤</div>'; document.body.append(ed);
  const v = new THREE.Vector3();
  let t = 0, lastTxt = '';
  return {
    update(from, target, dt = 0.016, opt = {}) {
      t += dt;
      const show = !!target && !opt.hidden;
      arrow.visible = beacon.visible = meshes && show && !opt.fp;
      if (!show) { tag.style.display = ed.style.display = 'none'; return; }
      const dx = target.pos.x - from.x, dz = target.pos.z - from.z, dist = Math.hypot(dx, dz);
      const near = dist < 2.2;
      const ang = Math.atan2(dx, dz);
      arrow.visible = arrow.visible && !near;
      const r = 1.15 + Math.sin(t * 5) * 0.12;
      arrow.position.set(from.x + Math.sin(ang) * r, (from.y || 0) + 0.06, from.z + Math.cos(ang) * r);
      arrow.rotation.y = ang;
      const by = (target.pos.y || 0) + (opt.beaconH || 2.3);
      beacon.position.set(target.pos.x, by + Math.sin(t * 3) * 0.15, target.pos.z);
      ring.position.y = -(by - (target.pos.y || 0)) + 0.05 - Math.sin(t * 3) * 0.15;
      beacon.rotation.y = t * 1.5;
      const txt = `➜ ${target.label} · ${near ? 'ici !' : Math.round(dist) + ' m'}`;
      if (txt !== lastTxt) { tag.textContent = txt; lastTxt = txt; }
      tag.style.display = 'block';
      // hors écran ?
      v.set(target.pos.x, by - 1, target.pos.z).project(camera);
      const behind = v.z > 1;
      let x = v.x, y = v.y;
      if (behind) { x = -x; y = -y; }
      const off = behind || Math.abs(x) > 0.92 || Math.abs(y) > 0.88;
      if (!off) { ed.style.display = 'none'; return; }
      if (behind && Math.abs(x) < 1e-3 && Math.abs(y) < 1e-3) y = -1;
      const k = 1 / Math.max(Math.abs(x) / 0.9, Math.abs(y) / 0.82);
      x *= k; y *= k;
      ed.style.display = 'block';
      ed.style.left = ((x + 1) / 2 * innerWidth) + 'px';
      ed.style.top = ((1 - y) / 2 * innerHeight) + 'px';
      ed.firstChild.style.transform = `rotate(${Math.atan2(-y, x)}rad)`;
    },
  };
}

const GUIDE_CSS = `#keyBar{position:fixed;left:50%;transform:translateX(-50%);bottom:8px;z-index:10;display:flex;flex-wrap:wrap;justify-content:center;gap:6px 14px;max-width:min(1100px,calc(100vw - 150px));padding:7px 14px;border-radius:16px;background:#1f2a44c7;color:#fff;font-size:15px;font-weight:700;pointer-events:none;line-height:1.5}
#keyBarX{pointer-events:auto;border:0;background:#fff3;color:#fff;border-radius:50%;width:26px;height:26px;font-size:14px;font-weight:900;cursor:pointer}
#keyBar kbd{display:inline-block;min-width:1.4em;padding:0 5px;margin-right:2px;border-radius:6px;background:#fff;color:#1f2a44;font:inherit;font-weight:900;text-align:center}
body.touch #keyBar{bottom:auto;top:8px;font-size:14px}
#guideTag{position:fixed;left:50%;transform:translateX(-50%);top:62px;z-index:10;padding:6px 16px;border-radius:999px;background:#ffd23f;color:#1f2a44;font-size:17px;font-weight:900;box-shadow:0 4px 14px #0003;pointer-events:none;display:none;white-space:nowrap}
body.touch #guideTag{top:auto;bottom:150px}
#guideEdge{position:fixed;z-index:10;width:64px;height:64px;margin:-32px 0 0 -32px;display:none;pointer-events:none;filter:drop-shadow(0 3px 6px #0006)}
#guideEdge div{width:100%;height:100%;display:flex;align-items:center;justify-content:center;font-size:44px;color:#ffd23f;-webkit-text-stroke:2px #1f2a44}
@media (max-width:700px){#keyBar{font-size:13px;gap:4px 10px}}
#keyToggle.on{background:#ffd23f}`;
function guideCss() { if (document.getElementById('guideCss')) return; const c = document.createElement('style'); c.id = 'guideCss'; c.textContent = GUIDE_CSS; document.head.append(c); }

// Bandeau de touches toujours visible, avec un ✕ pour le cacher et un bouton ⌨ pour le remettre (choix mémorisé).
export function keyBar(html, { parent = null, prepend = false, btnClass = '' } = {}) {
  guideCss();
  // téléphone, tablette : aucun texte permanent ; les commandes sont dans le menu ☰ (cleanScreen)
  if (isTouch()) { cleanScreen(); return { set() {}, el: null }; }
  const bar = document.createElement('div'); bar.id = 'keyBar';
  bar.innerHTML = html + '<button id="keyBarX" title="Cacher les touches">✕</button>';
  document.body.append(bar);
  const btn = document.createElement('button'); btn.id = 'keyToggle'; btn.title = 'Afficher / cacher les touches'; btn.textContent = '⌨';
  if (btnClass) btn.className = btnClass;
  if (parent) (prepend ? parent.prepend(btn) : parent.append(btn));
  else { btn.style.cssText = 'position:fixed;right:12px;bottom:12px;z-index:11;width:46px;height:46px;border-radius:50%;border:3px solid #fff;background:#ffffffd9;font-size:22px'; document.body.append(btn); }
  const set = (on) => { bar.style.display = on ? '' : 'none'; btn.classList.toggle('on', on); try { localStorage.setItem('keybar_off', on ? '0' : '1'); } catch (e) { /* ignore */ } };
  let on = true; try { on = localStorage.getItem('keybar_off') !== '1'; } catch (e) { /* ignore */ }
  if (on) set(true); else { bar.style.display = 'none'; }
  const tap = (el, fn) => el.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); fn(); });
  tap(bar.querySelector('#keyBarX'), () => set(false));
  tap(btn, () => set(bar.style.display === 'none'));
  return { set, el: bar };
}

export const isTouch = () => document.body.classList.contains('touch') || matchMedia('(pointer: coarse)').matches;

// ── Écran propre sur téléphone et tablette ──
// Pendant le jeu on ne voit que l’image, le rond pour marcher et un petit ☰.
// Le bouton 💬 n’apparaît qu’à côté de quelqu’un ; tout le reste s’ouvre en touchant ☰.
const CLEAN_CSS = `
body.clean #turnPhone,body.clean #toast,body.clean #leash,body.clean .tag,body.clean #prompt,body.clean #guideTag,body.clean #keyBar,body.clean #camBtns,body.clean #back,body.clean #keys,body.clean #hud,body.clean #minimap,body.clean #mapBox,body.clean #chartBox,body.clean #helpTab,body.clean #padinfo,body.clean #tJump,body.clean #tBook,body.clean #tBack{display:none!important}
body.clean #guideEdge{width:40px;height:40px;margin:-20px 0 0 -20px;opacity:.75}body.clean #guideEdge div{font-size:28px;-webkit-text-stroke:1px #1f2a44}
body.clean #tjoy{background:#ffffff1f;border:2px solid #ffffff66;box-shadow:none;opacity:.75}
body.clean #tjoy.on{opacity:1}
body.clean #tknob,body.clean #tjoy i{background:#ffffffb8;box-shadow:none}
body.clean #tA{opacity:0;pointer-events:none;transform:scale(.6);transition:opacity .2s,transform .2s;bottom:24px;font-size:34px}
body.clean.canact #tA{opacity:1;pointer-events:auto;transform:none}
#mnuBtn{position:fixed;right:max(12px,env(safe-area-inset-right));top:max(12px,env(safe-area-inset-top));z-index:25;width:44px;height:44px;border-radius:50%;border:0;background:#1f2a4466;color:#fff;font-size:22px;line-height:1;font-weight:900;padding:0}
body.inmenu #mnuBtn,body.inmenu #mnu,body:has(#panel.show) #mnuBtn,body:has(.ov.show) #mnuBtn{display:none}
#mnu{position:fixed;inset:0;z-index:26;display:none;background:#0b1530a6;-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px);color:#fff;overflow-y:auto;padding:max(14px,env(safe-area-inset-top)) max(18px,env(safe-area-inset-right)) 14px max(18px,env(safe-area-inset-left))}
#mnu.show{display:block}
#mnu .mt{font-size:18px;font-weight:800;margin:4px 60px 12px 2px;line-height:1.35}
#mnu .mg{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px}
#mnu .mg button{font:inherit;font-size:17px;font-weight:800;color:#1f2a44;background:#fffdf7;border:0;border-radius:16px;min-height:54px;padding:8px 12px;text-align:left}
#mnu .mh{margin-top:14px;font-size:16px;line-height:1.6;opacity:.95}
#mnu canvas{display:block;margin-top:12px;border-radius:12px;max-width:100%}
#mnu .mx{position:fixed;right:max(12px,env(safe-area-inset-right));top:max(12px,env(safe-area-inset-top));width:44px;height:44px;border-radius:50%;border:0;background:#ffd23f;color:#1f2a44;font-size:20px;font-weight:900}`;
let clean = null;
export function cleanScreen({ title, items, map } = {}) {
  if (clean) { if (title) clean.title = title; if (items) clean.items = items; if (map) clean.map = map; return clean; }
  const $ = (id) => document.getElementById(id), tap = (id) => () => $(id).dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true }));
  clean = {
    title: title || (() => $('goal')?.textContent || ''),
    items: items || (() => [['👁 Yeux du caneton', tap('camEye')], ['⬅ Quitter le jeu', () => { location.href = $('back')?.href || '../'; }]]),
    map: map || (() => $('minimap') || $('chart')),
  };
  const st = document.createElement('style'); st.textContent = CLEAN_CSS; document.head.append(st);
  document.body.classList.add('clean');
  const btn = document.createElement('button'); btn.id = 'mnuBtn'; btn.textContent = '☰'; btn.setAttribute('aria-label', 'Menu');
  const m = document.createElement('div'); m.id = 'mnu'; m.className = 'scroll'; document.body.append(btn, m);
  const close = () => m.classList.remove('show');
  const open = () => {
    m.innerHTML = '<div class="mt"></div><div class="mg"></div><div class="mh">Rond à gauche : marcher · glisser un doigt : tourner la vue · deux doigts : zoomer · 💬 : parler, quand il apparaît</div><button class="mx" aria-label="Fermer">✕</button>';
    m.querySelector('.mt').textContent = clean.title();
    for (const [label, fn, stay] of clean.items()) { const b = document.createElement('button'); b.textContent = label; b.addEventListener('click', () => { fn(); if (stay) open(); else close(); }); m.querySelector('.mg').append(b); }
    const src = clean.map(); if (src && src.width) { const c = document.createElement('canvas'); c.width = src.width; c.height = src.height; c.style.width = '220px'; c.getContext('2d').drawImage(src, 0, 0); m.append(c); }
    m.querySelector('.mx').addEventListener('click', close); m.classList.add('show');
  };
  btn.addEventListener('click', open);
  m.addEventListener('click', (e) => { if (e.target === m) close(); });
  // 💬 seulement quand il y a quelque chose à faire ici
  const pr = $('prompt'); if (pr) { const f = () => document.body.classList.toggle('canact', pr.classList.contains('show')); new MutationObserver(f).observe(pr, { attributes: true, attributeFilter: ['class'] }); f(); }
  const a = $('tA'); if (a && a.textContent.trim() === 'A') a.textContent = '💬';
  return clean;
}
