// Le Campus en vrai : une visite à pied avec Bleuet et Citron.
import * as THREE from 'three';
import { ouvre } from './coffre.js';
import { monde } from './monde.js';
import { marche } from './marche.js';
import { Duck, loadDuck } from '../js/duck.js';
import { players, pollInput, padSnapshot, keyLabel, initKeyLabels } from '../js/input.js';
import { IS_TOUCH } from '../js/touch.js';
import { settings, saveSettings, sfx, unlockAudio } from '../js/audio.js';

const $ = (i) => document.getElementById(i), clamp = (v, a, b) => Math.min(b, Math.max(a, v)), doux = (k, dt) => 1 - Math.exp(-k * dt), ecart = (a) => { a %= 2 * Math.PI; return a > Math.PI ? a - 2 * Math.PI : a < -Math.PI ? a + 2 * Math.PI : a; };
const barre = (v) => { document.querySelector('#voile u').style.width = v * 100 + '%'; }, CLE = 'campus.save'; let sv = {}; try { sv = JSON.parse(localStorage.getItem(CLE) || '{}') || {}; } catch (e) { /* rien */ } sv.et ||= [];
if (IS_TOUCH) document.body.classList.add('tactile');
const canardPret = loadDuck(), buf = await ouvre((v) => barre(v * 0.7)); barre(0.75);
const nM = new DataView(buf).getUint32(0, true), M = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, nM)));

// ---------- image ----------
// rendu « photo » : épaule douce dans les clairs, noirs francs, couleurs un peu plus vives que la lumière grise
THREE.ShaderChunk.tonemapping_pars_fragment = THREE.ShaderChunk.tonemapping_pars_fragment.replace('vec3 CustomToneMapping( vec3 color ) { return color; }', `vec3 CustomToneMapping( vec3 color ) { color *= toneMappingExposure * vec3(1.03, 1., .955); float l = dot(color, vec3(.2126, .7152, .0722)); color = max(vec3(0.), mix(vec3(l), color, 1.1)); return clamp((color * (2.05 * color + .06)) / (color * (1.9 * color + .82) + .2), 0., 1.); }`);
const R = new THREE.WebGLRenderer({ canvas: $('view'), antialias: true, powerPreference: 'high-performance' }); R.toneMapping = THREE.CustomToneMapping; R.toneMappingExposure = 1.5; R.info.autoReset = true;
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(58, 1, 0.15, 2600), W = await monde(M, buf, scene, barre), S = marche({ ...M, marche: { ...M.marche, m: [M.marche.m[0] + 4 + nM, M.marche.m[1]] } }, buf); await canardPret;
scene.add(new THREE.HemisphereLight(0xf2f6ff, 0x9a9282, 2.4)); { const d = new THREE.DirectionalLight(0xffffff, 0.8); d.position.set(-0.4, 1, 0.5); scene.add(d); const c = document.createElement('canvas'); c.width = 64; c.height = 32; const g = c.getContext('2d'), k = g.createLinearGradient(0, 0, 0, 32); k.addColorStop(0, '#f4f6f8'); k.addColorStop(0.5, '#c8ccd0'); k.addColorStop(0.54, '#6d6a62'); k.addColorStop(1, '#4b4942'); g.fillStyle = k; g.fillRect(0, 0, 64, 32); const t = new THREE.CanvasTexture(c); t.mapping = THREE.EquirectangularReflectionMapping; t.colorSpace = THREE.SRGBColorSpace; const P = new THREE.PMREMGenerator(R); scene.environment = P.fromEquirectangular(t).texture; scene.environmentIntensity = 0.55; P.dispose(); }
let ech = 1, tAv = 0, nAv = 0; const taille = () => { const r = Math.min(devicePixelRatio || 1, IS_TOUCH ? 1.75 : 1.5) * ech; R.setPixelRatio(r); R.setSize(innerWidth, innerHeight, false); cam.aspect = innerWidth / innerHeight; cam.fov = cam.aspect < 1 ? 72 : 56; cam.updateProjectionMatrix(); }; addEventListener('resize', taille); taille();

// ---------- canetons ----------
const ECH = 0.29, VIT = 0.62, canard = (o) => { const d = new Duck(o); d.root.scale.setScalar(ECH); d.ring.visible = false; scene.add(d.root); d.p = { x: 0, z: 0, y: 0, n: 0 }; return d; };
const B = canard({ shell: 0x4fa9ea, beak: 0xffb21a, eye: 0xff7d1a, feet: 0xffb21a, sole: 0x2456c9, name: 'Bleuet' }), C = canard({ shell: 0xffc92e, beak: 0xf2571d, eye: 0x2f9e5b, feet: 0xf2571d, sole: 0x2456c9, name: 'Citron' });
const ombres = [B, C].map(() => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.5).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, uniforms: { a: { value: 0.5 } }, vertexShader: 'varying vec2 v; void main() { v = uv - .5; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'varying vec2 v; uniform float a; void main() { float r = length(v) * 2.; gl_FragColor = vec4(0., 0., 0., a * pow(max(0., 1. - r), 1.5)); }' })); m.renderOrder = 5; scene.add(m); return m; });
let piste = [];
function pose(x, z, n = 0, a = null) { const p = S.place(x, z, n); if (!p) return; Object.assign(B.p, p); B.vel.set(0, 0, 0); if (a !== null) { B.facing = a; K.yaw = a; } const q = S.place(p.x - Math.sin(B.facing) * 0.9 + 0.6, p.z - Math.cos(B.facing) * 0.9, n) || p; Object.assign(C.p, q); C.facing = B.facing; piste = [{ ...q }, { ...p }]; K.saute = true; sols = [B.p.y, C.p.y]; }

// ---------- caméra ----------
const K = { yaw: 2.6, pitch: 0.2, dist: 4.6, d: 4.6, main: 9, saute: true, cote: 0, dev: 0 }, vise = new THREE.Vector3();
function camera(dt, bouge) {
  K.main += dt; if (bouge && K.main > 1.6) K.yaw += ecart(B.facing - K.yaw) * doux(1.1 * clamp(1.25 - Math.abs(ecart(B.facing - K.yaw)) / 2.6, 0, 1), dt);
  const p = B.p, y = sols[0] + 1.05; if (K.saute) { vise.set(p.x, y, p.z); K.saute = false; K.d = K.dist; } else { const k = doux(14, dt); vise.x += (p.x - vise.x) * k; vise.z += (p.z - vise.z) * k; vise.y += (y - vise.y) * doux(9, dt); }
  const c = Math.cos(K.pitch), dy = Math.sin(K.pitch), libre = (a) => { const dx = -Math.sin(a) * c, dz = -Math.cos(a) * c; for (let s = 0.5; s <= K.dist + 0.35; s += 0.18) if (!S.vide(vise.x + dx * s, vise.y + dy * s, vise.z + dz * s)) return Math.max(0.7, s - 0.45); return K.dist; };
  // coincée contre un mur ou une marche, la caméra fait un pas de côté pour garder les canetons à l’image, puis revient
  if (libre(K.yaw) > 2.2) K.cote = 0; else if (libre(K.yaw + K.cote) < 1.8) { let m = 0; K.cote = 0; for (const o of [0, 0.45, -0.45, 0.9, -0.9, 1.35, -1.35, 1.8, -1.8, 2.4, -2.4, 3.1]) { const q = Math.min(2.6, libre(K.yaw + o)) - Math.abs(o) * 0.05; if (q > m + 0.15) { m = q; K.cote = o; } } }
  K.dev += (K.cote - K.dev) * doux(K.cote ? 6 : 2.5, dt); const a = K.yaw + K.dev, l = libre(a), dx = -Math.sin(a) * c, dz = -Math.cos(a) * c;
  K.d += (l - K.d) * (l < K.d ? doux(22, dt) : doux(3, dt)); cam.position.set(vise.x + dx * K.d, vise.y + dy * K.d, vise.z + dz * K.d); cam.lookAt(vise.x, vise.y + 0.25, vise.z); const pres = K.d < 1; B.root.visible = !pres; C.root.visible = Math.hypot(cam.position.x - C.p.x, cam.position.z - C.p.z) > 1.15 || Math.abs(cam.position.y - sols[1] - 0.6) > 1.3;
}
const V = $('view'), doigts = new Map(); let pince = 0; const tourneCam = (x, y) => { K.yaw -= x; K.pitch = clamp(K.pitch + y, -0.42, 1.25); K.main = 0; };
V.addEventListener('pointerdown', (e) => { doigts.set(e.pointerId, [e.clientX, e.clientY]); try { V.setPointerCapture(e.pointerId); } catch (x) { /* rien */ } });
V.addEventListener('pointermove', (e) => { const q = doigts.get(e.pointerId); if (!q) return; const dx = e.clientX - q[0], dy = e.clientY - q[1]; doigts.set(e.pointerId, [e.clientX, e.clientY]); if (doigts.size === 1) tourneCam(dx * 0.0055, dy * 0.004); else { const [a, b] = [...doigts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pince) K.dist = clamp(K.dist * pince / d, 1.6, 11); pince = d; } });
for (const n of ['pointerup', 'pointercancel']) V.addEventListener(n, (e) => { doigts.delete(e.pointerId); pince = 0; });
V.addEventListener('wheel', (e) => { e.preventDefault(); K.dist = clamp(K.dist * (1 + Math.sign(e.deltaY) * 0.1), 1.6, 11); }, { passive: false }); V.addEventListener('contextmenu', (e) => e.preventDefault());

// ---------- pouce et bouton ----------
const T = { x: 0, y: 0, a: false }; { const j = $('joy'), b = $('bouton'); let id = null, cx = 0, cy = 0; const bouge = (e) => { let x = (e.clientX - cx) / 52, y = (e.clientY - cy) / 52; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } T.x = l < 0.15 ? 0 : x; T.y = l < 0.15 ? 0 : y; b.style.transform = `translate(${x * 40}px,${y * 40}px)`; }; j.addEventListener('pointerdown', (e) => { e.preventDefault(); id = e.pointerId; j.setPointerCapture(id); const r = j.getBoundingClientRect(); cx = clamp(e.clientX, 62, 9e9); cy = Math.min(e.clientY, r.bottom - 62); j.style.setProperty('--jx', cx - r.left - 58 + 'px'); j.style.setProperty('--jy', cy - r.top - 58 + 'px'); bouge(e); }); j.addEventListener('pointermove', (e) => { if (e.pointerId === id) bouge(e); }); for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) j.addEventListener(n, (e) => { if (e.pointerId === id) { id = null; T.x = T.y = 0; b.style.transform = ''; } }); $('tA').addEventListener('pointerdown', (e) => { e.preventDefault(); T.a = true; }); }
const touches = new Set(); addEventListener('keydown', (e) => { touches.add(e.code); if (!e.repeat && etat === 'jeu') { if (e.code === 'KeyF') plein(); else if (e.code === 'KeyV') { K.main = 9; K.yaw = B.facing; } } }); addEventListener('keyup', (e) => touches.delete(e.code)); addEventListener('blur', () => touches.clear());

// ---------- étoiles, portes ----------
const pt = ([x, y, n = 0]) => ({ x, z: -y, n, y: n ? S.bas : S.pente(x, -y) }), geoE = (() => { const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 0.17 : 0.38, a = i * Math.PI / 5; s[i ? 'lineTo' : 'moveTo'](Math.sin(a) * r, Math.cos(a) * r); } return new THREE.ExtrudeGeometry(s, { depth: 0.09, bevelSize: 0.03, bevelThickness: 0.04, bevelSegments: 3 }).translate(0, 0, -0.045); })(), or = new THREE.MeshStandardMaterial({ color: 0xffb800, metalness: 0.35, roughness: 0.25, emissive: 0xff9500, emissiveIntensity: 0.55 });
const ETO = M.etoiles.map((e, i) => { const p = pt(e), m = new THREE.Mesh(geoE, or); m.position.set(p.x, p.y + 0.95, p.z); m.visible = !sv.et.includes(i); scene.add(m); return { ...p, m, i }; });
const PORTES = [
  { id: 'bureau', p: pt(M.lieux.bureau), t: 'Une journée au bureau', s: '9 missions', h: '<h2>Une journée au bureau</h2><p>Neuf missions t’attendent dans ce jeu, du matin à la nuit.</p>', url: '../bureau/' },
  { id: 'drone', p: pt(M.lieux.drone), t: 'Le Jeu du 95', s: 'Retour en ville', h: '<h2>Le Jeu du 95</h2><p>Le drone te ramène en ville, à l’autre bout de la route du ciel.</p>', url: '../jeu95/' },
];
for (const d of PORTES) { // un totem gravé, comme à l’entrée d’un vrai site
  const c = document.createElement('canvas'); c.width = 512; c.height = 768; const g = c.getContext('2d'); g.fillStyle = '#23303f'; g.fillRect(0, 0, 512, 768); g.fillStyle = '#ffd23f'; g.fillRect(0, 0, 512, 22); g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = '900 74px Nunito,"Segoe UI",sans-serif'; const L = ['']; for (const m of d.t.split(' ')) { if (g.measureText(L[L.length - 1] + ' ' + m).width > 440 && L[L.length - 1]) L.push(''); L[L.length - 1] = (L[L.length - 1] + ' ' + m).trim(); } L.forEach((l, i) => g.fillText(l, 256, 250 + i * 92)); g.font = '700 44px Nunito,"Segoe UI",sans-serif'; g.fillStyle = '#cfe0f2'; g.fillText(d.s, 256, 660); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const m = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.65, 0.14), [0, 1, 2, 3, 4, 5].map((i) => new THREE.MeshStandardMaterial(i > 3 ? { map: t, roughness: 0.6 } : { color: 0x2c3a4a, roughness: 0.6 }))); d.m = m; d.x = d.p.x; d.z = d.p.z; m.position.set(d.x, 0.83, d.z); m.rotation.y = d.id === 'drone' ? 0.6 : -2.3; scene.add(m); }
const garde = () => { sv.p = { x: +B.p.x.toFixed(2), z: +B.p.z.toFixed(2), n: B.p.n, a: +B.facing.toFixed(2) }; if (B.p.n === 2) { const b = B.p.y < S.bas / 2; sv.p.n = b ? 1 : 0; } sv.max = sv.et.length; sv.total = ETO.length; try { localStorage.setItem(CLE, JSON.stringify(sv)); } catch (e) { /* rien */ } };
setInterval(() => { if (etat === 'jeu') garde(); }, 3000); addEventListener('pagehide', () => { if (etat !== 'titre') garde(); }); document.addEventListener('visibilitychange', () => { if (document.hidden && etat !== 'titre') garde(); });
let tM = 0, tS = 0; const msg = (t, s = 3.5) => { $('msg').textContent = t; $('msg').classList.add('on'); tM = s; }, score = (s = 4) => { $('score').textContent = `⭐ ${sv.et.length} / ${ETO.length}`; $('score').classList.add('on'); tS = s; };
let proche = null, sonne = 0;
function lieux(dt, t) {
  for (const e of ETO) if (e.m.visible) { e.m.rotation.y = t * 1.8 + e.i; e.m.position.y = e.y + 0.95 + Math.sin(t * 2 + e.i) * 0.08; if ([B, C].some((d) => Math.hypot(d.p.x - e.x, d.p.z - e.z) < 0.95 && Math.abs(d.p.y - e.y) < 1.5)) { e.m.visible = false; sv.et.push(e.i); sfx.good(); B.quack(); score(); garde(); if (sv.et.length === ETO.length) { sfx.win(); msg('Bravo ! Tu as trouvé toutes les étoiles du campus.', 6); } else if (sv.et.length === 1) msg('Une étoile ! Il y en a aussi en bas des escaliers tournants.', 4.5); } }
  proche = null; for (const d of PORTES) if (B.p.n === 0 && Math.hypot(B.p.x - d.x, B.p.z - d.z) < 2.3) proche = d; const b = $('bulle'); b.classList.toggle('on', !!proche); if (proche && b.dataset.d !== proche.id) { b.dataset.d = proche.id; b.innerHTML = (IS_TOUCH ? '' : padSnapshot().length ? '<kbd>A</kbd> ' : `<kbd>${keyLabel('KeyE')}</kbd> `) + proche.t; } $('tA').textContent = proche ? '🚪' : '⤴'; sonne = Math.max(0, sonne - dt);
}

// ---------- menus ----------
let etat = 'titre'; const FAIS = {
  jouer() { ferme(); if (!sv.vu) { sv.vu = 1; msg(IS_TOUCH ? 'Pouce gauche : marcher. Glisse à droite : regarder.' : `Trouve les ${ETO.length} étoiles cachées dans le campus.`, 5); } score(5); }, reprend() { ferme(); },
  debut() { const d = pt(M.lieux.depart); pose(d.x, d.z, 0, 2.45); garde(); FAIS.jouer(); }, encore() { sv.et = []; ETO.forEach((e) => { e.m.visible = true; }); FAIS.debut(); },
  son() { settings.sound = !settings.sound; saveSettings(); menu(); }, accueil() { va('../'); }, aide, menu, entre() { va(choix.url); },
}; let choix = null;
const va = (u) => { garde(); $('voile').classList.remove('non'); setTimeout(() => { location.href = u; }, 350); };
function carte(h) { etat = etat === 'titre' ? 'titre' : 'menu'; document.body.classList.add('ecran'); const c = $('carte'); c.className = 'on'; c.innerHTML = `<div class="c">${h}</div>`; c.querySelector('button.p')?.focus({ preventScroll: true }); }
function ferme() { etat = 'jeu'; document.body.classList.remove('ecran'); $('carte').className = ''; document.activeElement?.blur(); anciens = null; }
function menu() { carte(`<h2>⭐ ${sv.et.length} / ${ETO.length}</h2><div class="b"><button class="p" data-f="reprend">Continuer</button><button data-f="debut">Revenir à l’entrée</button><button data-f="encore">Cacher les étoiles de nouveau</button><button data-f="aide">Commandes</button><button data-f="son">${settings.sound ? '🔊 Son' : '🔇 Son coupé'}</button><button data-f="accueil">Tous les jeux</button></div>`); }
function aide() { const k = (c) => `<kbd>${keyLabel(c)}</kbd>`; carte(`<h2>Commandes</h2><div class="cmd">${IS_TOUCH ? '<b>Pouce gauche</b><span>marcher</span><b>Glisser à droite</b><span>regarder autour</span><b>Deux doigts</b><span>zoomer</span><b>Bouton rond</b><span>sauter, entrer</span>' : `<span>${k('KeyW')} ${k('KeyA')} ${k('KeyS')} ${k('KeyD')} ou flèches</span><span>marcher</span><span><kbd>Maj</kbd></span><span>courir</span><span><kbd>Espace</kbd></span><span>sauter</span><span>${k('KeyE')}</span><span>entrer</span><span>Souris</span><span>glisser pour regarder, molette pour zoomer</span><span>${k('KeyV')}</span><span>remettre la vue derrière</span><span>🎮 Manette</span><span>sticks pour marcher et regarder, A sauter ou entrer. Une 2<sup>e</sup> manette guide Citron.</span>`}</div><div class="b"><button class="p" data-f="${etat === 'titre' ? 'titre' : 'menu'}">Retour</button></div><small>Données : IGN (BD TOPO, LiDAR HD). Matières et ciel : Poly Haven, CC0.</small>`); }
const titre = FAIS.titre = () => { etat = 'titre'; carte(`<h1>Le Campus en vrai</h1><p>Un vrai site, reconstruit mur par mur. Promène-toi dans le jardin, descends dans les patios et trouve les étoiles.</p><div class="b"><button class="p" data-f="jouer">${sv.p ? 'Continuer' : 'Entrer'}</button>${sv.p ? '<button data-f="debut">Revenir à l’entrée</button>' : ''}<button data-f="aide">Commandes</button><button data-f="accueil">Tous les jeux</button></div>`); };
$('carte').addEventListener('click', (e) => { const b = e.target.closest('button[data-f]'); if (b) { unlockAudio(); FAIS[b.dataset.f](); } });
const plein = () => { if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen?.().catch(() => {}); }; $('bPlein').onclick = () => { plein(); $('bPlein').blur(); }; $('bMenu').onclick = menu; if (!document.documentElement.requestFullscreen) $('bPlein').hidden = true;
const entre = () => { if (!proche) return; choix = proche; sfx.open?.(); carte(`${choix.h}<div class="b"><button class="p" data-f="entre">Entrer</button><button data-f="reprend">Rester ici</button></div>`); }; $('bulle').onclick = entre;
let anciens = null; function menuClavier() { const L = [...document.querySelectorAll('#carte button')]; if (!L.length) return; const p = players[0].pressed, q = players[1].pressed, d = (p.right || p.down || q.right || q.down ? 1 : 0) - (p.left || p.up || q.left || q.up ? 1 : 0), i = L.indexOf(document.activeElement); if (d) L[(i + d + L.length) % L.length].focus(); if (players[0].usingPad && p.confirm) (L[i] || L[0]).click(); else if (etat === 'menu' && (p.back || p.start || p.help)) FAIS.reprend(); }

// ---------- une image ----------
let t = 0, sols = [0, 0], robot = null, deux = 0;
function image(dt) {
  t += dt; pollInput(dt); const a = players[0], b = players[1]; let bouge = false;
  if (etat === 'jeu') {
    let x = a.x + T.x, y = a.y + T.y; const flech = !b.usingPad; if (flech) { x += b.x; y += b.y; } let I = { x, y, saut: a.pressed.jump || (a.usingPad && a.pressed.confirm) || T.a, agir: touches.has('KeyE') && a.pressed.confirm || (a.usingPad && a.pressed.confirm) || T.a || (flech && b.pressed.confirm) }; T.a = false; if (robot) I = { ...I, ...robot(B.p, S) }; const l = Math.hypot(I.x, I.y); if (l > 1) { I.x /= l; I.y /= l; }
    if (a.rot) tourneCam(a.rot * dt * 2.4, 0); const gp = padSnapshot()[0]; if (gp?.mapping === 'standard') { const ry = gp.axes[3] || 0; if (Math.abs(ry) > 0.25) tourneCam(0, ry * dt * 1.6); } else if (a.zoom) K.dist = clamp(K.dist * (1 + a.zoom * dt), 1.6, 11);
    if (a.pressed.back || a.pressed.start) menu(); else if (a.pressed.help) { menu(); aide(); } else if (proche && I.agir) entre(); else if (I.saut) { if (B.jump()) sfx.jump(); }
    const s = Math.sin(K.yaw + K.dev), c = Math.cos(K.yaw + K.dev), monde2 = (X, Y) => (robot && I.monde ? [X, Y] : [-c * X - s * Y, s * X - c * Y]), v = touches.has('ShiftLeft') || touches.has('ShiftRight') || I.vite ? 1.5 : 1, [mx, mz] = monde2(I.x, I.y); bouge = l > 0.1;
    const pas = (d, k) => (_, dx, dz) => { const L = Math.hypot(dx, dz) * k, f = d.p.n === 2 ? 0.62 : 1, r = S.avance(d.p, dx * k * f, dz * k * f); if (r < L * f * 0.3) d.vel.multiplyScalar(0.8); };
    B.update(dt, mx, mz, t, pas(B, VIT * v));
    // Citron suit la trace de Bleuet, ou obéit à la deuxième manette
    if (b.usingPad) deux = 12; deux = Math.max(0, deux - dt); const D = piste[piste.length - 1]; if (Math.hypot(B.p.x - D.x, B.p.z - D.z) > 0.25) piste.push({ ...B.p }); if (piste.length > 400) piste.shift();
    if (deux > 0) { const [X, Z] = monde2(b.x, b.y); if (b.pressed.confirm || b.pressed.jump) C.jump(); C.update(dt, X, Z, t, pas(C, VIT * v)); if (Math.hypot(C.p.x - B.p.x, C.p.z - B.p.z) > 22 || Math.abs(C.p.y - B.p.y) > 5 && Math.hypot(C.p.x - B.p.x, C.p.z - B.p.z) > 14) Object.assign(C.p, piste[Math.max(0, piste.length - 6)]); piste = piste.slice(-5); } else {
      const rest = piste.length - 5; if (rest > 0) { let k = 0, bd = 1e9; for (let i = 0; i < Math.min(piste.length, 14); i++) { const q = piste[i], d = Math.hypot(q.x - C.p.x, q.z - C.p.z) + Math.abs(q.y - C.p.y); if (d < bd) { bd = d; k = i; } } const j = Math.min(piste.length - 5, k + 1), q = piste[Math.max(0, j)], dx = q.x - C.p.x, dz = q.z - C.p.z, d = Math.hypot(dx, dz) || 1, vv = clamp(0.35 + rest * 0.11, 0, 1.7), g = Math.min(1, vv); C.update(dt, dx / d * g, dz / d * g, t, (_, ex, ez) => { const pasC = Math.min(d, Math.hypot(ex, ez) * VIT * Math.max(1, vv)); C.p.x += dx / d * pasC; C.p.z += dz / d * pasC; C.p.y += (q.y - C.p.y) * Math.min(1, pasC / d); C.p.n = q.n; }); if (k > 0) piste.splice(0, k); if (!B.onGround && C.onGround && Math.random() < dt * 3) C.jump(); } else C.update(dt, 0, 0, t, () => {}); }
    lieux(dt, t);
  } else { B.update(dt, 0, 0, t, () => {}); C.update(dt, 0, 0, t, () => {}); menuClavier(); if (etat === 'titre') K.yaw += dt * 0.03; }
  [B, C].forEach((d, i) => { sols[i] += (d.p.y - sols[i]) * doux(16, dt); d.root.position.set(d.p.x, sols[i], d.p.z); ombres[i].position.set(d.p.x, sols[i] + 0.03, d.p.z); ombres[i].material.uniforms.a.value = 0.55 / (1 + d.y * 0.5); ombres[i].visible = d.root.visible; });
  if (tM > 0 && (tM -= dt) <= 0) $('msg').classList.remove('on'); if (tS > 0 && (tS -= dt) <= 0) $('score').classList.remove('on');
  camera(dt, bouge); W.maj(t, cam.position); R.render(scene, cam);
}
// l’image s’allège toute seule si l’ordinateur peine
let sagesse = 0; function rythme(ms) { if (ms > 200 || document.hidden) return; tAv += ms; if (++nAv < 45) return; const m = tAv / nAv; tAv = nAv = 0; if (m > 27 && ech > 0.55) { ech = Math.max(0.55, ech * (m > 40 ? 0.8 : 0.9)); W.U.uH.value = 16 + 10 * ech; sagesse = 0; taille(); } else if (m < 17.5 && ech < 1 && ++sagesse > 5) { ech = Math.min(1, ech * 1.08); sagesse = -6; taille(); } }

{ const d = pt(M.lieux.depart); if (sv.p && S.place(sv.p.x, sv.p.z, sv.p.n)) pose(sv.p.x, sv.p.z, sv.p.n, sv.p.a); else pose(d.x, d.z, 0, 2.45); }
initKeyLabels(); titre(); barre(1); image(0.016); setTimeout(() => $('voile').classList.add('non'), 60);
addEventListener('pageshow', (e) => { if (e.persisted) $('voile').classList.add('non'); });
const X = window.__campus = { arret: false, image, pose, S, M, K, B, C, W, R, cam, scene, sv, FAIS, ETO, get etat() { return etat; }, set robot(f) { robot = f; }, ech: (v) => { ech = v; taille(); } };
let t0 = performance.now(); (function boucle(n) { requestAnimationFrame(boucle); const ms = n - t0; t0 = n; if (X.arret) return; image(clamp(ms / 1000, 0.001, 0.05)); rythme(ms); })(t0);
