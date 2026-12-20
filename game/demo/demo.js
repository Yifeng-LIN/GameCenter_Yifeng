// Démo « Le Potager de Bleuet » : une petite tranche jouable construite avec la chaîne d'outils 3D
// (décor composé dans Blender à partir de modèles CC0 Poly Haven, caneton animé dans Blender, ciel HDRI Poly Haven).
// Énigme : régression linéaire « Hello World » — eau (seaux) → taille de la plante (cm).
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js';
import { cameraControls, guideArrow } from './camctl.js';
import { addBackpack } from './sac.js';

const $ = (id) => document.getElementById(id);
const canvas = $('view');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
renderer.setSize(innerWidth, innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.95;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
scene.fog = new THREE.Fog(0xc9dbe6, 24, 58);
const camera = new THREE.PerspectiveCamera(50, innerWidth / innerHeight, 0.1, 200);
camera.position.set(0, 5, 10);

const sun = new THREE.DirectionalLight(0xfff1d6, 2.6);
sun.position.set(9, 16, 7);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -16, right: 16, top: 16, bottom: -16, near: 1, far: 50 });
sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03;
scene.add(sun, sun.target);
scene.add(new THREE.HemisphereLight(0xdff1ff, 0x5a6a3a, 0.35));

addEventListener('resize', () => {
  renderer.setSize(innerWidth, innerHeight);
  camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
});

// ---------------- Chargement ----------------
const manager = new THREE.LoadingManager();
manager.onProgress = (_u, done, total) => { $('loadbar').style.width = (100 * done / total) + '%'; };
const gltf = new GLTFLoader(manager);
const loadG = (u) => new Promise((res, rej) => gltf.load(u, res, undefined, rej));
const loadHDR = (u) => new Promise((res, rej) => new HDRLoader(manager).load(u, res, undefined, rej));

const [hdr, garden, duckG, getupG] = await Promise.all([loadHDR('assets/ciel.hdr'), loadG('assets/jardin.glb'), loadG('assets/caneton.glb'), loadG('assets/caneton_releve.glb')]);
const GETUP = getupG.animations.find((c) => c.name === 'GetUp');
hdr.mapping = THREE.EquirectangularReflectionMapping;
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromEquirectangular(hdr).texture;
scene.background = hdr;
scene.backgroundIntensity = 0.9;
scene.environmentIntensity = 0.75;

// ---------------- Décor ----------------
const world = garden.scene;
scene.add(world);
const colliders = []; // { x, z, r }
const byName = {};
world.traverse((o) => {
  byName[o.name] = o;
  if (o.isMesh) {
    o.castShadow = !/^(Sol|Allee|Place)/.test(o.name);
    o.receiveShadow = true;
    if (o.material && /Deco_|Plante/.test(o.name)) o.material.side = THREE.DoubleSide;
    if (o.name === 'Sol') o.material.color.setRGB(0.78, 0.98, 0.62); // herbe un peu plus verte
  }
});
world.updateMatrixWorld(true);
const box = new THREE.Box3(), size = new THREE.Vector3(), ctr = new THREE.Vector3();
for (const o of world.children) {
  if (!/^(Bac_|Caisse|Banc|Tonneau|Souche|Lampadaire|Pot|Deco_shrub_03|Deco_rock)/.test(o.name)) continue;
  box.setFromObject(o); box.getSize(size); box.getCenter(ctr);
  const r = o.name.startsWith('Lampadaire') ? 0.25 : Math.max(size.x, size.z) * 0.45;
  if (o.name.startsWith('Bac_')) { // bac = rectangle → 2 cercles
    colliders.push({ x: ctr.x - size.x * 0.25, z: ctr.z, r: size.z * 0.55 }, { x: ctr.x + size.x * 0.25, z: ctr.z, r: size.z * 0.55 });
  } else colliders.push({ x: ctr.x, z: ctr.z, r });
}

// ---------------- Les deux canetons ----------------
const DUCK_H = 0.8;
box.setFromObject(duckG.scene); box.getSize(size);
const DUCK_S = DUCK_H / size.y;
function makeDuck(color, name) {
  const root = new THREE.Group();
  const model = duckG.scene.clone(true);
  model.scale.setScalar(DUCK_S);
  model.traverse((o) => {
    if (o.isMesh) {
      o.castShadow = true; o.receiveShadow = true;
      if (o.material.name === 'MD_Shell') { o.material = o.material.clone(); o.material.color.set(color); }
    }
  });
  addBackpack(model, color === 0x2f8cff ? 0xe8553d : 0x2bb39a); // sac à dos : les distingue du robot d'origine
  root.add(model);
  scene.add(root);
  const mixer = new THREE.AnimationMixer(model);
  const act = {};
  for (const c of duckG.animations) act[c.name] = mixer.clipAction(c);
  act.Repos.play(); act.Marche.play(); act.Marche.setEffectiveWeight(0);
  act.Joie.setLoop(THREE.LoopRepeat, 3);
  // se relever (animation faite dans Blender sur le PC) : couché au départ, se relève quand on lance la partie
  act.GetUp = mixer.clipAction(GETUP);
  act.GetUp.setLoop(THREE.LoopOnce, 1); act.GetUp.clampWhenFinished = true;
  act.GetUp.play(); act.GetUp.paused = true;
  return { name, root, mixer, act, vel: new THREE.Vector3(), heading: Math.PI, walkW: 0, target: null, joyT: 0, manual: false, getT: -1 };
}
const ducks = [makeDuck(0x2f8cff, 'Bleuet'), makeDuck(0xffc61a, 'Citron')];
ducks.forEach((d) => { d.root.rotation.y = d.heading; });
function getUp() { ducks.forEach((d, i) => setTimeout(() => { d.act.GetUp.paused = false; d.getT = GETUP.duration + 0.2; }, i * 450)); }
ducks[0].root.position.set(-0.7, 0, 9);
ducks[1].root.position.set(0.7, 0, 9.6);
ducks[0].manual = true;

// ---------------- Modèle IA privé (Hunyuan3D + squelette) ----------------
// Fichier chiffré (AES-GCM) : sans le mot de passe, il est illisible. Entrée : prive/ (page non listée, noindex).
const extraMixers = [];
async function decrypt(buf, pw) {
  const u = new Uint8Array(buf);
  if (String.fromCharCode(...u.slice(0, 4)) !== 'LYF1') throw new Error('format');
  const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(pw), 'PBKDF2', false, ['deriveKey']);
  const key = await crypto.subtle.deriveKey({ name: 'PBKDF2', salt: u.slice(4, 20), iterations: 300000, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
  return crypto.subtle.decrypt({ name: 'AES-GCM', iv: u.slice(20, 32) }, key, u.slice(32));
}
async function loadPrivate() {
  let pw = localStorage.getItem('lyf_pw');
  if (!pw) return;
  try {
    const buf = await (await fetch('prive/caneton_ia.bin')).arrayBuffer();
    const g = await gltf.parseAsync(await decrypt(buf, pw), '');
    const m = g.scene;
    m.position.set(2.2, 0, 7.5);
    m.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    scene.add(m);
    colliders.push({ x: 2.2, z: 7.5, r: 0.45 });
    if (g.animations.length) { const mx = new THREE.AnimationMixer(m); mx.clipAction(g.animations[0]).play(); extraMixers.push(mx); }
  } catch (e) { localStorage.removeItem('lyf_pw'); console.info('Modèle privé non chargé'); }
}
if (new URLSearchParams(location.search).has('ia')) loadPrivate();

function joy(d) {
  d.joyT = 2.4;
  d.act.Joie.reset().setEffectiveWeight(1).play();
}

// ---------------- Entrées : clavier, manettes, souris, tactile ----------------
const keys = new Set(), pressed = new Set();
addEventListener('keydown', (e) => {
  if (!keys.has(e.code)) pressed.add(e.code);
  keys.add(e.code);
  if (e.code.startsWith('Arrow') || e.code === 'Space') e.preventDefault();
});
addEventListener('keyup', (e) => keys.delete(e.code));
addEventListener('blur', () => keys.clear());
const KM = [
  { u: 'KeyW', d: 'KeyS', l: 'KeyA', r: 'KeyD', ok: ['KeyE', 'Space'] },
  { u: 'ArrowUp', d: 'ArrowDown', l: 'ArrowLeft', r: 'ArrowRight', ok: ['Enter', 'NumpadEnter'] },
];
const prevPad = [{}, {}];
const touch = { x: 0, y: 0, a: false };
function readInput() {
  const pads = (navigator.getGamepads ? [...navigator.getGamepads()] : []).filter((g) => g && g.connected);
  const out = [];
  for (let p = 0; p < 2; p++) {
    const km = KM[p];
    let x = (keys.has(km.r) ? 1 : 0) - (keys.has(km.l) ? 1 : 0);
    let y = (keys.has(km.d) ? 1 : 0) - (keys.has(km.u) ? 1 : 0);
    let ok = km.ok.some((k) => pressed.has(k));
    let up = pressed.has(km.u), down = pressed.has(km.d), left = pressed.has(km.l), right = pressed.has(km.r);
    const gp = pads[p];
    if (gp) {
      const b = (i) => !!(gp.buttons[i] && gp.buttons[i].pressed);
      let ax = gp.axes[0] || 0, ay = gp.axes[1] || 0;
      if (b(12)) ay = -1; if (b(13)) ay = 1; if (b(14)) ax = -1; if (b(15)) ax = 1;
      if (Math.abs(ax) > 0.25) x = ax; if (Math.abs(ay) > 0.25) y = ay;
      const now = { a: b(0), u: ay < -0.5, d: ay > 0.5, l: ax < -0.5, r: ax > 0.5 };
      const pv = prevPad[p];
      if (now.a && !pv.a) ok = true;
      if (now.u && !pv.u) up = true; if (now.d && !pv.d) down = true;
      if (now.l && !pv.l) left = true; if (now.r && !pv.r) right = true;
      prevPad[p] = now;
    }
    if (p === 0) {
      if (touch.x || touch.y) { x = touch.x; y = touch.y; }
      if (touch.a) { ok = true; }
    }
    out.push({ x, y, ok, up, down, left, right });
  }
  touch.a = false;
  pressed.clear();
  return out;
}

// souris : clic au sol = Bleuet marche jusque-là
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
const guide = guideArrow(THREE, scene, camera);
const cam = cameraControls(canvas, { yaw: 0, onClick: (e) => {
  ndc.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
  ray.setFromCamera(ndc, camera);
  const p = new THREE.Vector3();
  if (ray.ray.intersectPlane(groundPlane, p)) ducks[0].target = p;
} });

// tactile : joystick virtuel + bouton A
if (matchMedia('(pointer: coarse)').matches || location.search.includes('touch')) document.body.classList.add('touch');
const joyEl = $('tjoy'), knob = joyEl.querySelector('i');
let joyId = null;
joyEl.addEventListener('pointerdown', (e) => { joyId = e.pointerId; joyEl.setPointerCapture(joyId); moveJoy(e); });
joyEl.addEventListener('pointermove', (e) => { if (e.pointerId === joyId) moveJoy(e); });
const endJoy = () => { joyId = null; touch.x = touch.y = 0; knob.style.transform = ''; };
joyEl.addEventListener('pointerup', endJoy); joyEl.addEventListener('pointercancel', endJoy);
function moveJoy(e) {
  const r = joyEl.getBoundingClientRect();
  let dx = (e.clientX - r.left - r.width / 2) / (r.width / 2), dy = (e.clientY - r.top - r.height / 2) / (r.height / 2);
  const l = Math.hypot(dx, dy); if (l > 1) { dx /= l; dy /= l; }
  touch.x = dx; touch.y = dy;
  knob.style.transform = `translate(${dx * 45}px,${dy * 45}px)`;
}
$('tA').addEventListener('pointerdown', (e) => { e.preventDefault(); touch.a = true; });

// ---------------- Énigme : données ----------------
const DATA = [[1, 31], [2, 52], [3, 69]]; // seaux → cm (mesures un peu « bruitées », comme dans la vraie vie)
const NEW_X = 5;
const plants = [1, 2, 3, 4].map((i) => byName['Plante_' + i]);
box.setFromObject(plants[0]); box.getSize(size);
const PLANT_BASE_H = size.y / plants[0].scale.y;
const VIS = 1.4; // taille visuelle un peu exagérée pour bien voir la différence
function setPlantCm(p, cm) { const k = (cm / 100) * VIS / PLANT_BASE_H; p.scale.set(Math.min(k, 1.5), k, Math.min(k, 1.1)); }
DATA.forEach(([, cm], i) => setPlantCm(plants[i], cm));
setPlantCm(plants[3], 8);
const S = { phase: 'measure', measured: [false, false, false], a: 5, b: 30, row: 0, grow: null, done: false };

function labelSprite(text, color = '#1f2a44') {
  const c = document.createElement('canvas'); c.width = 512; c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = '#ffffffee'; g.strokeStyle = '#ffd23f'; g.lineWidth = 10;
  g.beginPath(); g.roundRect(8, 8, 496, 112, 56); g.fill(); g.stroke();
  g.fillStyle = color; g.font = '800 54px Nunito, Segoe UI, Arial'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(text, 256, 66);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false }));
  s.scale.set(2.2, 0.55, 1); s.renderOrder = 10;
  return s;
}
function bacPos(i) { box.setFromObject(byName['Bac_' + (i + 1)]); return box.getCenter(new THREE.Vector3()); }

// petit graphique du HUD
function drawChart(cv, opts = {}) {
  const g = cv.getContext('2d'), W = cv.width, H = cv.height;
  const pad = { l: W * 0.14, r: W * 0.05, t: H * 0.08, b: H * 0.18 };
  const X = (x) => pad.l + (x / 6) * (W - pad.l - pad.r), Y = (y) => H - pad.b - (y / 130) * (H - pad.t - pad.b);
  g.clearRect(0, 0, W, H);
  g.fillStyle = '#fff'; g.fillRect(0, 0, W, H);
  g.strokeStyle = '#e3e8ef'; g.lineWidth = Math.max(1, W / 400);
  g.font = `700 ${Math.round(H * 0.065)}px Nunito, Segoe UI, Arial`; g.fillStyle = '#56617a';
  for (let y = 0; y <= 120; y += 20) { g.beginPath(); g.moveTo(X(0), Y(y)); g.lineTo(X(6), Y(y)); g.stroke(); g.textAlign = 'right'; g.fillText(y, X(0) - 6, Y(y) + H * 0.02); }
  for (let x = 0; x <= 6; x++) { g.textAlign = 'center'; g.fillText(x, X(x), H - pad.b + H * 0.08); }
  g.textAlign = 'left'; g.fillText('cm', 4, pad.t + H * 0.02);
  g.textAlign = 'right'; g.fillText('seaux d’eau', W - 4, H - 6);
  if (opts.line) {
    const [a, b] = opts.line;
    // écarts (résidus) en pointillés
    g.setLineDash([6, 6]); g.strokeStyle = '#ff6b3d'; g.lineWidth = W / 300;
    DATA.forEach(([x, y], i) => { if (!S.measured[i]) return; g.beginPath(); g.moveTo(X(x), Y(y)); g.lineTo(X(x), Y(a * x + b)); g.stroke(); });
    g.setLineDash([]);
    g.strokeStyle = '#2f8cff'; g.lineWidth = W / 140;
    g.beginPath(); g.moveTo(X(0), Y(b)); g.lineTo(X(6), Y(a * 6 + b)); g.stroke();
  }
  DATA.forEach(([x, y], i) => {
    if (!S.measured[i]) return;
    g.fillStyle = '#2fae55'; g.beginPath(); g.arc(X(x), Y(y), W / 45, 0, 7); g.fill();
    g.strokeStyle = '#fff'; g.lineWidth = W / 220; g.stroke();
  });
  if (opts.pred != null) {
    g.fillStyle = '#ffd23f'; g.strokeStyle = '#c99a00'; g.lineWidth = W / 200;
    g.beginPath(); g.arc(X(NEW_X), Y(opts.pred), W / 38, 0, 7); g.fill(); g.stroke();
  } else if (opts.line) {
    g.strokeStyle = '#c99a00'; g.setLineDash([4, 6]); g.lineWidth = W / 300;
    g.beginPath(); g.moveTo(X(NEW_X), Y(0)); g.lineTo(X(NEW_X), Y(125)); g.stroke(); g.setLineDash([]);
    g.fillStyle = '#8a6a00'; g.textAlign = 'center'; g.fillText('5 seaux ?', X(NEW_X), pad.t + H * 0.03);
  }
}
drawChart($('chart'));

// ---------------- Interactions ----------------
function goal(t) { $('goal').innerHTML = t; }
let toastT = 0;
function toast(t) { const el = $('toast'); el.innerHTML = t; el.style.opacity = 1; toastT = 2.2; }
function say(t) {
  try { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(t.replace(/<[^>]+>/g, '')); u.lang = 'fr-FR'; u.rate = 1.02; speechSynthesis.speak(u); } catch { /* pas de voix */ }
}
function currentTargets() {
  const t = [];
  if (S.phase === 'measure') {
    S.measured.forEach((m, i) => { if (!m) t.push({ pos: bacPos(i), label: `📏 Mesurer la plante n° ${i + 1}`, act: () => measure(i) }); });
  } else if (S.phase === 'fit') {
    t.push({ pos: bacPos(3), label: '📈 Prédire la taille de la plante n° 4', act: openPanel });
  }
  return t;
}
function measure(i) {
  S.measured[i] = true;
  const [x, cm] = DATA[i];
  const s = labelSprite(`${x} seau${x > 1 ? 'x' : ''} → ${cm} cm`);
  const p = bacPos(i); s.position.set(p.x, 0.75 + cm / 100 * VIS + 0.35, p.z); scene.add(s);
  drawChart($('chart'));
  ducks.forEach(joy);
  const n = S.measured.filter(Boolean).length;
  toast(`📏 ${cm} cm !`);
  if (n < 3) {
    goal(`🌱 Mesure les autres plantes (${n}/3). Plus d'eau → plus grande ?`);
    say(`Avec ${x} seau${x > 1 ? 'x' : ''}, la plante mesure ${cm} centimètres.`);
  } else {
    S.phase = 'fit';
    goal('🌱 La plante n° 4 va recevoir <b>5 seaux</b>. Va devant elle pour prédire sa taille !');
    say('Trois mesures ! La plante numéro quatre va recevoir cinq seaux. Combien va-t-elle grandir ?');
  }
}

// ---------------- Panneau de l'énigme ----------------
const rows = [...document.querySelectorAll('#panel .row'), $('predict')];
const meanErr = () => DATA.reduce((s, [x, y]) => s + Math.abs(S.a * x + S.b - y), 0) / DATA.length;
const GOOD = 2.5;
function renderPanel() {
  $('va').textContent = S.a; $('vb').textContent = S.b + ' cm';
  rows.forEach((r, i) => r.classList.toggle('sel', i === S.row));
  const e = meanErr();
  $('err').innerHTML = e <= GOOD ? '✅ Super ! La droite passe tout près des points.' : `Écart moyen : <b>${e.toFixed(1)} cm</b> (les pointillés rouges)`;
  $('meter').style.width = Math.max(4, 100 - e * 3.3) + '%';
  $('predict').disabled = e > GOOD; $('predict').style.opacity = e > GOOD ? 0.45 : 1;
  drawChart($('plot'), { line: [S.a, S.b] });
}
function openPanel() { S.phase = 'panel'; $('panel').classList.add('show'); renderPanel(); say('Bouge la droite pour qu’elle passe au plus près des trois points.'); }
function adjust(k, d) {
  if (k === 'a') S.a = THREE.MathUtils.clamp(S.a + d, 0, 40);
  if (k === 'b') S.b = THREE.MathUtils.clamp(S.b + d, 0, 60);
  renderPanel();
}
document.querySelectorAll('#panel .row').forEach((r, i) => r.querySelectorAll('button').forEach((b) => {
  b.addEventListener('click', () => { S.row = i; adjust(r.dataset.k, +b.dataset.d); });
}));
$('predict').addEventListener('click', predict);
function predict() {
  if (meanErr() > GOOD) { toast('Rapproche encore la droite des points !'); return; }
  const cm = Math.round(S.a * NEW_X + S.b);
  drawChart($('plot'), { line: [S.a, S.b], pred: cm });
  $('panel').classList.remove('show');
  S.phase = 'grow';
  // 5 seaux apparaissent devant le bac 4, puis la plante pousse
  const seau = byName['Seau_1_1'], p = bacPos(3);
  for (let k = 0; k < NEW_X; k++) { const c = seau.clone(); c.position.set(p.x - 0.72 + k * 0.36, 0, p.z + 0.75); world.add(c); }
  S.grow = { t: 0, from: 8, to: cm };
  goal(`💧 5 seaux… la droite prédit <b>${cm} cm</b>. Regarde !`);
  say(`La droite prédit ${cm} centimètres. Regardons la plante pousser !`);
  S.pred = cm;
}
function finish() {
  S.phase = 'win';
  const real = 110; // « vraie » taille dans le jeu
  ducks.forEach(joy);
  $('winText').innerHTML = `La plante mesure <b>${real} cm</b>, et ta droite avait prédit <b>${S.pred} cm</b>. Presque pareil !<br><br>
  C'est la <b>régression linéaire</b> : on trace la droite qui passe au plus près des mesures, puis on la prolonge pour <b>deviner</b> une valeur qu'on n'a pas encore mesurée.<br>
  Les agriculteurs font pareil pour prévoir leurs récoltes, et les météorologues pour prévoir la pluie.`;
  setTimeout(() => $('win').classList.add('show'), 1200);
  say('Bravo ! Tu as utilisé la régression linéaire pour prédire la taille de la plante.');
}
$('start').addEventListener('click', () => { $('intro').classList.remove('show'); say('Mesure les trois plantes du potager.'); goal('🌱 Va mesurer la plante n° 1 (1 seau d’eau).'); S.started = true; getUp(); });
$('again').addEventListener('click', () => location.reload());
$('prompt').addEventListener('click', () => { if (S.near) S.near.act(); });

// ---------------- Boucle ----------------
const clock = new THREE.Clock();
const camFocus = new THREE.Vector3(0, 0, 9);
const tmp = new THREE.Vector3();
function moveDuck(d, ix, iy, dt) {
  const speed = d.getT !== 0 ? 0 : 2.4;
  let vx = 0, vz = 0;
  if (ix || iy) {
    // relatif à la caméra
    const fwd = new THREE.Vector3(Math.sin(cam.yaw), 0, Math.cos(cam.yaw)).negate();
    const right = new THREE.Vector3(-fwd.z, 0, fwd.x);
    vx = (right.x * ix - fwd.x * iy) * speed; vz = (right.z * ix - fwd.z * iy) * speed;
    d.target = null;
  } else if (d.target) {
    tmp.subVectors(d.target, d.root.position); tmp.y = 0;
    const l = tmp.length();
    if (l < 0.15) d.target = null; else { vx = tmp.x / l * speed; vz = tmp.z / l * speed; }
  }
  const p = d.root.position;
  p.x += vx * dt; p.z += vz * dt;
  for (const c of colliders) {
    const dx = p.x - c.x, dz = p.z - c.z, l = Math.hypot(dx, dz), m = c.r + 0.28;
    if (l < m && l > 1e-4) { p.x = c.x + dx / l * m; p.z = c.z + dz / l * m; }
  }
  const o = ducks[0] === d ? ducks[1] : ducks[0];
  const dx = p.x - o.root.position.x, dz = p.z - o.root.position.z, l = Math.hypot(dx, dz);
  if (l < 0.6 && l > 1e-4) { p.x = o.root.position.x + dx / l * 0.6; p.z = o.root.position.z + dz / l * 0.6; }
  const R = Math.hypot(p.x, p.z); if (R > 19) { p.x *= 19 / R; p.z *= 19 / R; }
  const moving = Math.hypot(vx, vz) > 0.1;
  if (moving) {
    const h = Math.atan2(vx, vz); // le modèle regarde vers +Z
    let dh = ((h - d.heading + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI;
    d.heading += dh * Math.min(1, dt * 10);
    d.root.rotation.y = d.heading;
  }
  d.walkW += ((moving ? 1 : 0) - d.walkW) * Math.min(1, dt * 8);
  const joyW = d.joyT > 0 ? 1 : 0;
  const upW = d.getT !== 0 ? (d.getT < 0 ? 1 : Math.min(1, d.getT / 0.25)) : 0;
  if (d.getT > 0) { d.getT = Math.max(0, d.getT - dt); if (d.getT === 0) d.act.GetUp.stop(); }
  const rest = 1 - upW;
  d.act.GetUp.setEffectiveWeight(upW);
  d.act.Marche.setEffectiveWeight(d.walkW * (1 - joyW) * rest);
  d.act.Repos.setEffectiveWeight((1 - d.walkW) * (1 - joyW) * rest);
  d.act.Joie.setEffectiveWeight(joyW * rest);
  if (d.joyT > 0) d.joyT -= dt;
}

function tick() {
  const dt = Math.min(0.05, clock.getDelta());
  const inp = readInput();
  if (cam.helpOpen()) { if (inp.some((k) => k.ok)) cam.closeHelp(); inp.forEach((k) => { k.x = k.y = 0; k.ok = k.up = k.down = k.left = k.right = false; }); }
  if (S.phase === 'panel') {
    for (const k of inp) {
      if (k.up) S.row = (S.row + rows.length - 1) % rows.length;
      if (k.down) S.row = (S.row + 1) % rows.length;
      const row = rows[S.row];
      if ((k.left || k.right) && row.dataset.k !== 'p') adjust(row.dataset.k, k.right ? 1 : -1);
      if (k.ok && row.dataset.k === 'p') predict();
      if (k.up || k.down) renderPanel();
    }
  } else if (S.phase === 'win' || !S.started) {
    if (inp.some((k) => k.ok)) (S.phase === 'win' ? $('again') : $('start')).click();
    for (const d of ducks) moveDuck(d, 0, 0, dt);
  } else {
    // Mode solo : toutes les commandes pilotent Bleuet, Citron suit toujours
    const mx = Math.max(-1, Math.min(1, inp[0].x + inp[1].x)), my = Math.max(-1, Math.min(1, inp[0].y + inp[1].y));
    moveDuck(ducks[0], mx, my, dt);
    { // Citron suit Bleuet
      const a = ducks[0].root.position, b = ducks[1].root.position;
      if (a.distanceTo(b) > 1.6) ducks[1].target = a.clone().add(tmp.subVectors(b, a).setLength(1.1)); else ducks[1].target = null;
      moveDuck(ducks[1], 0, 0, dt);
    }
    // cible la plus proche
    let best = null, bd = 1.9;
    for (const t of currentTargets()) for (const d of ducks) {
      const dd = Math.hypot(d.root.position.x - t.pos.x, d.root.position.z - t.pos.z);
      if (dd < bd) { bd = dd; best = t; }
    }
    S.near = best;
    const pr = $('prompt');
    if (best) { pr.textContent = best.label + (document.body.classList.contains('touch') ? '  (A)' : '  (E / Entrée / A)'); pr.classList.add('show'); }
    else pr.classList.remove('show');
    if (best && inp.some((k) => k.ok)) best.act();
  }
  if (S.grow) {
    S.grow.t += dt / 2.5;
    const k = Math.min(1, S.grow.t), e = 1 - Math.pow(1 - k, 3);
    setPlantCm(plants[3], S.grow.from + (110 - S.grow.from) * e);
    if (k >= 1) { S.grow = null; const p = bacPos(3); const s = labelSprite('5 seaux → 110 cm', '#1d7a3a'); s.position.set(p.x, 0.75 + 1.1 * VIS + 0.35, p.z); scene.add(s); finish(); }
  }
  if (S.phase === 'panel' || S.phase === 'grow' || S.phase === 'win') $('prompt').classList.remove('show');
  for (const d of ducks) d.mixer.update(dt);
  for (const mx of extraMixers) mx.update(dt);
  if (toastT > 0) { toastT -= dt; if (toastT <= 0) $('toast').style.opacity = 0; }

  // caméra : suit les deux canetons
  tmp.addVectors(ducks[0].root.position, ducks[1].root.position).multiplyScalar(0.5);
  const spread = ducks[0].root.position.distanceTo(ducks[1].root.position);
  camFocus.lerp(tmp, Math.min(1, dt * 4));
  cam.update(dt);
  const dist = (5.5 + Math.min(8, spread * 0.6)) * cam.zoom, hk = Math.max(0.12, 0.62 + cam.pitch);
  camera.position.lerp(tmp.set(camFocus.x + Math.sin(cam.yaw) * dist, camFocus.y + dist * hk, camFocus.z + Math.cos(cam.yaw) * dist), Math.min(1, dt * 3));
  camera.lookAt(camFocus.x, camFocus.y + 0.6, camFocus.z);
  if (cam.fp) camera.near = 0.05; else camera.near = 0.1;
  camera.updateProjectionMatrix();
  cam.applyFP(camera, ducks[0].root);
  { // flèche-guide vers le prochain objectif
    const me = ducks[0].root.position; let goalT = null;
    if (S.started && (S.phase === 'measure' || S.phase === 'fit')) goalT = currentTargets()[0] || null; // dans l'ordre, comme l'objectif affiché
    guide.update(me, goalT, dt, { fp: cam.fp, beaconH: 2.0 });
  }
  sun.position.set(camFocus.x + 9, 16, camFocus.z + 7); sun.target.position.copy(camFocus);
  renderer.render(scene, camera);
  requestAnimationFrame(tick);
}
$('loading').style.display = 'none';
requestAnimationFrame(tick);

// crochets de test
window.__demo = { S, ducks, scene, camera, measure, openPanel, predict, adjust, renderPanel };
