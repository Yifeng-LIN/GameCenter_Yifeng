// Le Campus de l’énergie : une visite à pied avec Bleuet et Citron.
import * as THREE from 'three';
import { ouvre } from './coffre.js';
import { monde } from './monde.js';
import { marche, KE } from './marche.js';
import { Duck, loadDuck } from '../js/duck.js';
import { players, pollInput, padSnapshot, keyLabel, initKeyLabels } from '../js/input.js';
import { IS_TOUCH } from '../js/touch.js';
import { repere, pleinEcran, photoCiel } from '../js/repere.js';
import { conduis } from '../js/derriere.js';
import { settings, saveSettings, sfx, unlockAudio, say, stopSay } from '../js/audio.js';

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
const K = { yaw: 2.6, pitch: 0.2, dist: 4.6, d: 4.6, saute: true }, vise = new THREE.Vector3(), vue = { tour: 0, get yaw() { return K.yaw + Math.PI; }, set yaw(v) { K.yaw = v - Math.PI; } }; let coupeT = 0;
function camera(dt) { // toujours derrière Bleuet : ni les murs ni les marches ne la font tourner, seule la main du joueur
  const p = B.p, y = sols[0] + 1.05; if (K.saute) { vise.set(p.x, y, p.z); K.saute = false; K.d = K.dist; } else { const k = doux(14, dt); vise.x += (p.x - vise.x) * k; vise.z += (p.z - vise.z) * k; vise.y += (y - vise.y) * doux(9, dt); }
  K.d += (K.dist - K.d) * doux(6, dt); const c = Math.cos(K.pitch), dx = -Math.sin(K.yaw) * c, dz = -Math.cos(K.yaw) * c; let cy = vise.y + Math.sin(K.pitch) * K.d; const cx = vise.x + dx * K.d, cz = vise.z + dz * K.d;
  if (p.n === 0) cy = Math.max(cy, S.pente(cx, cz) + 0.4); else if (p.n === 1) cy = clamp(cy, S.bas + 0.4, -0.6); cam.position.set(cx, cy, cz); cam.lookAt(vise.x, vise.y + 0.25, vise.z);
  // un mur entre elle et Bleuet : tout ce qui est devant lui est coupé net
  let mur = false; for (let s = 0.6; s <= K.d + 0.3 && !mur; s += 0.18) { const f = s / K.d; mur = !S.vide(vise.x + (cx - vise.x) * f, vise.y + (cy - vise.y) * f, vise.z + (cz - vise.z) * f); }
  coupeT = mur ? 0.35 : coupeT - dt; const u = W.U.uMur.value; u.x = clamp(u.x + (coupeT > 0 ? 9 : -9) * dt, 0, 1); u.y = sols[0]; W.U.uHero.value.set(p.x, y, p.z);
  C.root.visible = Math.hypot(cam.position.x - C.p.x, cam.position.z - C.p.z) > 1.3 || Math.abs(cam.position.y - sols[1] - 0.6) > 1.3;
}
const V = $('view'), doigts = new Map(); let pince = 0; const tourneCam = (x, y) => { K.yaw -= x; K.pitch = clamp(K.pitch + y, -0.42, 1.25); };
V.addEventListener('pointerdown', (e) => { doigts.set(e.pointerId, [e.clientX, e.clientY]); try { V.setPointerCapture(e.pointerId); } catch (x) { /* rien */ } });
V.addEventListener('pointermove', (e) => { const q = doigts.get(e.pointerId); if (!q) return; const dx = e.clientX - q[0], dy = e.clientY - q[1]; doigts.set(e.pointerId, [e.clientX, e.clientY]); if (doigts.size === 1) tourneCam(dx * 0.0055, dy * 0.004); else { const [a, b] = [...doigts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pince) K.dist = clamp(K.dist * pince / d, 1.6, 11); pince = d; } });
for (const n of ['pointerup', 'pointercancel']) V.addEventListener(n, (e) => { doigts.delete(e.pointerId); pince = 0; });
V.addEventListener('wheel', (e) => { e.preventDefault(); K.dist = clamp(K.dist * (1 + Math.sign(e.deltaY) * 0.1), 1.6, 11); }, { passive: false }); V.addEventListener('contextmenu', (e) => e.preventDefault());

// ---------- pouce et bouton ----------
const T = { x: 0, y: 0, a: false }; { const j = $('joy'), b = $('bouton'); let id = null, cx = 0, cy = 0; const bouge = (e) => { let x = (e.clientX - cx) / 52, y = (e.clientY - cy) / 52; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } T.x = l < 0.15 ? 0 : x; T.y = l < 0.15 ? 0 : y; b.style.transform = `translate(${x * 40}px,${y * 40}px)`; }; j.addEventListener('pointerdown', (e) => { e.preventDefault(); id = e.pointerId; j.setPointerCapture(id); const r = j.getBoundingClientRect(); cx = clamp(e.clientX, 62, 9e9); cy = Math.min(e.clientY, r.bottom - 62); j.style.setProperty('--jx', cx - r.left - 58 + 'px'); j.style.setProperty('--jy', cy - r.top - 58 + 'px'); bouge(e); }); j.addEventListener('pointermove', (e) => { if (e.pointerId === id) bouge(e); }); for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) j.addEventListener(n, (e) => { if (e.pointerId === id) { id = null; T.x = T.y = 0; b.style.transform = ''; } }); $('tA').addEventListener('pointerdown', (e) => { e.preventDefault(); T.a = true; }); }
const touches = new Set(); addEventListener('keydown', (e) => { touches.add(e.code); if (!e.repeat && etat === 'jeu') { if (e.code === 'KeyV') K.yaw = B.facing; } }); addEventListener('keyup', (e) => touches.delete(e.code)); addEventListener('blur', () => touches.clear());

// ---------- étoiles, portes ----------
const pt = ([x, y, n = 0]) => ({ x, z: -y, n, y: n ? S.bas : S.pente(x, -y) }), geoE = (() => { const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 0.17 : 0.38, a = i * Math.PI / 5; s[i ? 'lineTo' : 'moveTo'](Math.sin(a) * r, Math.cos(a) * r); } return new THREE.ExtrudeGeometry(s, { depth: 0.09, bevelSize: 0.03, bevelThickness: 0.04, bevelSegments: 3 }).translate(0, 0, -0.045); })(), or = new THREE.MeshStandardMaterial({ color: 0xffb800, metalness: 0.35, roughness: 0.25, emissive: 0xff9500, emissiveIntensity: 0.55 });
const ETO = M.etoiles.map((e, i) => { const p = pt(e), m = new THREE.Mesh(geoE, or); m.position.set(p.x, p.y + 0.95, p.z); m.visible = !sv.et.includes(i); scene.add(m); return { ...p, m, i }; });
const PORTES = [
{ id: 'porte', p: { x: M.porte.x + M.porte.nx * 1.5, z: -(M.porte.y + M.porte.ny * 1.5), n: 0, y: 0 }, t: 'Entrer' },
  { id: 'drone', p: pt(M.lieux.drone), t: 'Le Jeu du 95', s: 'Retour en ville', h: '<h2>Le Jeu du 95</h2><p>Le drone te ramène en ville, à l’autre bout de la route du ciel.</p>', url: '../jeu95/' },
];
// la porte : un sas vitré et lumineux, avec son allée
const SAS = new THREE.Group(); let ouvert = 0; { const D = M.porte, G = SAS, mt = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.55, ...o }), bx = (w, h, d, m, x, y, z) => { const q = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); q.position.set(x, y, z); G.add(q); return q; }; G.position.set(D.x, 0, -D.y); G.rotation.y = Math.atan2(D.nx, -D.ny); scene.add(G);
  const acier = mt(0x39434e), clair = new THREE.MeshBasicMaterial({ color: 0xffe2b0 }); bx(3, 0.08, 4.4, mt(0x8f8b83), 0, 0.02, 1.9); bx(2.6, 2.7, 0.05, clair, 0, 1.4, 0.12); for (const x of [-1.42, 1.42]) bx(0.16, 2.9, 1, acier, x, 1.45, 0.55); bx(3.3, 0.2, 1.7, acier, 0, 2.95, 0.85); bx(0.9, 0.7, 0.3, mt(0xc08a55), -0.55, 0.42, 0.35); bx(0.5, 0.36, 0.05, mt(0x1b2230, { emissive: 0x3a78c8, emissiveIntensity: 0.7 }), -0.55, 1, 0.35); const pl = new THREE.Mesh(new THREE.IcosahedronGeometry(0.32, 1), mt(0x4f8f3e)); pl.position.set(0.8, 0.8, 0.35); G.add(pl); bx(0.3, 0.5, 0.3, mt(0xf3efe6), 0.8, 0.3, 0.35);
  const v = new THREE.MeshStandardMaterial({ color: 0xbfe0f5, transparent: true, opacity: 0.32, roughness: 0.05 }); G.userData.v = [-1, 1].map((s) => { const q = bx(1.3, 2.6, 0.05, v, s * 0.66, 1.36, 0.95); q.renderOrder = 8; for (const y of [-1.28, 1.28]) { const b = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.07, 0.08), acier); b.position.y = y; q.add(b); } return [q, s]; });
  const c = document.createElement('canvas'); c.width = 768; c.height = 128; const g = c.getContext('2d'); g.fillStyle = '#17345a'; g.fillRect(0, 0, 768, 128); g.fillStyle = '#ffd23f'; g.fillRect(0, 116, 768, 12); g.fillStyle = '#fff'; g.font = '900 62px Nunito,"Segoe UI",sans-serif'; g.textAlign = 'center'; g.fillText('CAMPUS DE L’ÉNERGIE', 384, 80, 720); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; const e = new THREE.Mesh(new THREE.PlaneGeometry(3.3, 0.55), new THREE.MeshBasicMaterial({ map: t })); e.position.set(0, 3.34, 1.66); G.add(e); bx(3.3, 0.55, 0.06, acier, 0, 3.34, 1.62); }
for (const d of PORTES) { d.x = d.p.x; d.z = d.p.z; if (d.id === 'porte') continue; // un totem gravé, comme à l’entrée d’un vrai site
  const c = document.createElement('canvas'); c.width = 512; c.height = 768; const g = c.getContext('2d'); g.fillStyle = '#23303f'; g.fillRect(0, 0, 512, 768); g.fillStyle = '#ffd23f'; g.fillRect(0, 0, 512, 22); g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = '900 74px Nunito,"Segoe UI",sans-serif'; const L = ['']; for (const m of d.t.split(' ')) { if (g.measureText(L[L.length - 1] + ' ' + m).width > 440 && L[L.length - 1]) L.push(''); L[L.length - 1] = (L[L.length - 1] + ' ' + m).trim(); } L.forEach((l, i) => g.fillText(l, 256, 250 + i * 92)); g.font = '700 44px Nunito,"Segoe UI",sans-serif'; g.fillStyle = '#cfe0f2'; g.fillText(d.s, 256, 660); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const m = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.65, 0.14), [0, 1, 2, 3, 4, 5].map((i) => new THREE.MeshStandardMaterial(i > 3 ? { map: t, roughness: 0.6 } : { color: 0x2c3a4a, roughness: 0.6 }))); d.m = m; m.position.set(d.x, 0.83, d.z); m.rotation.y = 0.6; scene.add(m); }
const garde = () => { sv.p = { x: +B.p.x.toFixed(2), z: +B.p.z.toFixed(2), n: B.p.n, a: +B.facing.toFixed(2) }; if (B.p.n === 2) { const b = B.p.y < S.bas / 2; sv.p.n = b ? 1 : 0; } sv.max = sv.et.length; sv.total = ETO.length; try { localStorage.setItem(CLE, JSON.stringify(sv)); } catch (e) { /* rien */ } };
setInterval(() => { if (etat === 'jeu') garde(); }, 3000); addEventListener('pagehide', () => { if (etat !== 'titre') garde(); }); document.addEventListener('visibilitychange', () => { if (document.hidden && etat !== 'titre') garde(); });
let tM = 0, tS = 0; const msg = (t, s = 3.5) => { $('msg').textContent = t; $('msg').classList.add('on'); tM = s; }, score = (s = 4) => { $('score').textContent = `⭐ ${sv.et.length} / ${ETO.length}`; $('score').classList.add('on'); tS = s; };
let proche = null, sonne = 0;
function lieux(dt, t) {
  for (const e of ETO) if (e.m.visible) { e.m.rotation.y = t * 1.8 + e.i; e.m.position.y = e.y + 0.95 + Math.sin(t * 2 + e.i) * 0.08; if ([B, C].some((d) => Math.hypot(d.p.x - e.x, d.p.z - e.z) < 0.95 && Math.abs(d.p.y - e.y) < 1.5)) { e.m.visible = false; sv.et.push(e.i); sfx.good(); B.quack(); score(); garde(); if (sv.et.length === ETO.length) { sfx.win(); msg('Bravo ! Tu as trouvé toutes les étoiles du campus.', 6); } else if (sv.et.length === 1) msg('Une étoile ! Il y en a aussi en bas des escaliers tournants.', 4.5); } }
  { const o = Math.hypot(B.p.x - M.porte.x, B.p.z + M.porte.y) < 4 ? 1 : 0; ouvert += (o - ouvert) * doux(4, dt); for (const [q, c] of SAS.userData.v) q.position.x = c * (0.66 + ouvert * 0.72); }
  proche = null; for (const d of PORTES) if (B.p.n === 0 && Math.hypot(B.p.x - d.x, B.p.z - d.z) < 2.3) proche = d; RP.action(proche ? { touche: 'agir', txt: proche.t, fait: entre } : null); $('tA').textContent = proche ? '🚪' : '⤴'; sonne = Math.max(0, sonne - dt);
}

// ---------- repères : flèches, boussole, touches, GPS ----------
const RP = repere({
  THREE, scene, camera: cam, k: ECH, metre: 1, pas: 0.5, touches: ['avancer', 'tourner', 'regarder', 'sauter', 'courir', 'agir', 'carte', 'plein', 'aide'],
  aide: { titre: 'Le Campus de l’énergie', montre: () => etat === 'jeu', perso: {}, lignes: IS_TOUCH ? [['☝️☝️', 'écarter deux doigts : zoomer']] : [['🖱️', 'molette : zoomer'], [`<kbd>${keyLabel('KeyV')}</kbd>`, 'remettre la vue droit derrière']] },
  sol: (x, z) => (B.p.n === 0 ? S.pente(x, z) : B.p.n === 1 ? S.bas : B.p.y), libre: (x, z) => S.libre(B.p.n === 1 || (B.p.n === 2 && B.p.y < S.bas / 2) ? 1 : 0, x, z),
  gps: {
    vue: 60, lieux: () => [...PORTES.map((d) => ({ x: d.x, z: d.z, n: 0, ic: d.id === 'porte' ? '🚪' : '🚁', nom: d.id === 'porte' ? 'La porte du campus' : d.s })), ...ETO.map((e, i) => ({ x: e.x, z: e.z, n: e.n, ic: '⭐', nom: `Étoile ${i + 1}`, fait: !e.m.visible, muet: !e.m.visible }))].filter((l) => l.n === (B.p.n === 2 ? 0 : B.p.n)),
    fond: () => {
      const g = M.marche, m = 6, b = [g.x0 - m, -(g.y0 + g.h * g.cs) - m, g.x0 + g.w * g.cs + m, -g.y0 + m], L = [B.root, C.root, ...ombres, ...ETO.map((e) => e.m)], av = L.map((o) => o.visible);
      return photoCiel(THREE, R, scene, b, { haut: 160, gain: 1.6, avant: () => { L.forEach((o) => { o.visible = false; }); RP.voir(false); W.U.uMur.value.y = 1e6; }, apres: () => { L.forEach((o, i) => { o.visible = av[i]; }); RP.voir(true); W.U.uMur.value.y = sols[0]; } });
    },
  },
});
const surMarche = (e, k, r) => { const a = e.a + e.s * k; return { x: e.c[0] + Math.cos(a) * r, z: -(e.c[1] + Math.sin(a) * r) }; };
let nAvant = 0, entree = false;
function but() { // la porte d’abord ; ensuite, l’étoile la plus proche. D’un étage à l’autre, on passe par l’escalier.
  const p = B.p, n = p.n === 2 ? (p.y < S.bas / 2 ? 1 : 0) : p.n; if (n !== nAvant) { nAvant = n; RP.oublie(); }
  const d = PORTES[0]; let q = { x: d.x, z: d.z, n: 0, ic: '🚪', nom: 'Passe la porte', r: 7 };
  if (sv.visite || p.n) { let m = 1e9; for (const e of ETO) if (e.m.visible) { const l = Math.hypot(e.x - p.x, e.z - p.z) + (e.n !== n ? 60 : 0); if (l < m) { m = l; q = { x: e.x, z: e.z, n: e.n, ic: '⭐', nom: 'Va chercher l’étoile', r: 3 }; } } }
  if (p.n !== 2 && q.n === n) return { but: q };
  const bas = q.n === 1, nom = bas ? 'Descends l’escalier' : 'Monte l’escalier', ic = bas ? '⬇️' : '⬆️';
  if (p.n === 2) { const e = M.esc[p.e], s = bas ? 1 : -1, f = surMarche(e, bas ? KE + 0.5 : -0.5, 2.6); return { but: { ...f, y: bas ? S.bas : 0, ic, nom, r: 1 }, via: [0.55, 1.1].map((u) => surMarche(e, p.k + s * u, 1.7)) }; }
  let e = M.esc[0], m = 1e9; for (const c of M.esc) { const l = Math.hypot(c.c[0] - p.x, -c.c[1] - p.z); if (l < m) { m = l; e = c; } }
  const dev = surMarche(e, bas ? -0.45 : KE + 0.45, 3.1), ent = surMarche(e, bas ? 0.4 : KE - 0.4, 1.7), D = (q) => Math.hypot(q.x - p.x, q.z - p.z); entree = D(dev) < 1.1 || (entree && D(ent) < 3.4); return entree ? { but: { ...ent, ic, nom, r: 1 }, via: [] } : { but: { ...dev, ic, nom, r: 1 } };
}

// ---------- menus ----------
let etat = 'titre'; const FAIS = {
  jouer() { ferme(); if (!sv.vu) { sv.vu = 1; msg(IS_TOUCH ? 'Pouce gauche : marcher. Glisse à droite : regarder.' : `Suis l’allée jusqu’à la porte éclairée.`, 5); } score(5); }, reprend() { ferme(); }, gps() { ferme(); setTimeout(() => RP.carte(true), 60); }, plein() { pleinEcran(); ferme(); },
  debut() { const d = pt(M.lieux.depart); pose(d.x, d.z, 0, 2.45); garde(); FAIS.jouer(); }, encore() { sv.et = []; ETO.forEach((e) => { e.m.visible = true; }); FAIS.debut(); },
  son() { settings.sound = !settings.sound; saveSettings(); menu(); }, accueil() { va('../'); }, menu, entre() { va(choix.url); },
  non() { stopSay(); ferme(); }, qui, moi(i) { const c = classeDe(+i); if (c) dedans(+i, c); else classe(+i); }, classe(i) { classe(+i); }, change() { classe(null); }, fixe(v) { const [i, c] = v.split('|'); sv.cl ||= {}; sv.cl[i] = CLASSES[c][0]; garde(); dedans(+i, CLASSES[c][0]); },
}; let choix = null;
// ---------- « Qui es-tu ? » : la réponse règle la difficulté des problèmes ----------
const CLASSES = [['CP', 1], ['CE1', 1], ['CE2', 2], ['CM1', 2], ['CM2', 3], ['6e et plus', 3]], JOUEURS = [...M.joueurs, { nom: 'Invité', classe: null }], classeDe = (i) => sv.cl?.[i] || JOUEURS[i].classe;
function qui() { carte(`<h2>👋 Bonjour ! Qui es-tu ?</h2><div class="b">${JOUEURS.map((j, i) => `<button class="${i ? '' : 'p'}" data-f="moi" data-v="${i}">${j.nom === 'Invité' ? 'Quelqu’un d’autre' : j.nom}</button>`).join('')}</div><div class="b petit"><button data-f="change">Changer de classe</button><button data-f="non">Rester dehors</button></div>`); say('Bonjour ! Qui es-tu ?'); }
function classe(i) { if (i === null) { carte(`<h2>Changer la classe de qui ?</h2><div class="b">${JOUEURS.map((j, k) => `<button class="${k ? '' : 'p'}" data-f="classe" data-v="${k}">${j.nom === 'Invité' ? 'Quelqu’un d’autre' : j.nom}${classeDe(k) ? ` (${classeDe(k)})` : ''}</button>`).join('')}</div>`); return; } const n = JOUEURS[i].nom; carte(`<h2>${n === 'Invité' ? 'Bienvenue !' : `Bonjour ${n} !`} Tu es en quelle classe ?</h2><div class="b">${CLASSES.map(([c], k) => `<button class="${k ? '' : 'p'}" data-f="fixe" data-v="${i}|${k}">${c}</button>`).join('')}</div>`); say('Tu es en quelle classe ?'); }
function dedans(i, c) { const niv = CLASSES.find((q) => q[0] === c)?.[1] || 1; if (i === JOUEURS.length - 1 && sv.cl) delete sv.cl[i]; sessionStorage.setItem('campus.entre', JSON.stringify({ i, nom: JOUEURS[i].nom === 'Invité' ? 'toi' : JOUEURS[i].nom, niv })); sfx.good(); va('../bureau/'); }
const va = (u) => { garde(); $('voile').classList.remove('non'); setTimeout(() => { location.href = u; }, 350); };
function carte(h) { etat = etat === 'titre' ? 'titre' : 'menu'; document.body.classList.add('ecran'); const c = $('carte'); c.className = 'on'; c.innerHTML = `<div class="c">${h}</div>`; c.querySelector('button.p')?.focus({ preventScroll: true }); }
function ferme() { etat = 'jeu'; document.body.classList.remove('ecran'); $('carte').className = ''; document.activeElement?.blur(); anciens = null; }
function menu() { carte(`<h2>⭐ ${sv.et.length} / ${ETO.length}</h2><div class="b"><button class="p" data-f="reprend">Continuer</button><button data-f="debut">Revenir à l’entrée</button><button data-f="encore">Cacher les étoiles de nouveau</button><button data-f="gps">🧭 GPS</button><button data-f="plein">⛶ Plein écran</button><button data-f="son">${settings.sound ? '🔊 Son' : '🔇 Son coupé'}</button><button data-f="accueil">Carrefour des jeux</button></div>`); }
const titre = FAIS.titre = () => { etat = 'titre'; carte(`<h1>Le Campus de l’énergie</h1><p>Un vrai site, reconstruit mur par mur. Promène-toi dans les jardins, trouve les étoiles, puis passe la porte : la compagnie d’énergie a besoin de tes calculs !</p><div class="b"><button class="p" data-f="jouer">${sv.p ? 'Continuer' : 'Entrer'}</button>${sv.p ? '<button data-f="debut">Revenir à l’entrée</button>' : ''}<button data-f="accueil">Carrefour des jeux</button></div>`); };
$('carte').addEventListener('click', (e) => { const b = e.target.closest('button[data-f]'); if (b) { unlockAudio(); FAIS[b.dataset.f](b.dataset.v); } });
$('bMenu').onclick = menu;
const entre = () => { if (!proche) return; choix = proche; if (choix.id === 'porte') { sfx.open?.(); qui(); return; } sfx.open?.(); carte(`${choix.h}<div class="b"><button class="p" data-f="entre">Entrer</button><button data-f="reprend">Rester ici</button></div>`); };
let anciens = null; function menuClavier() { const L = [...document.querySelectorAll('#carte button')]; if (!L.length) return; const p = players[0].pressed, q = players[1].pressed, d = (p.right || p.down || q.right || q.down ? 1 : 0) - (p.left || p.up || q.left || q.up ? 1 : 0), i = L.indexOf(document.activeElement); if (d) L[(i + d + L.length) % L.length].focus(); if (players[0].usingPad && p.confirm) (L[i] || L[0]).click(); else if (etat === 'menu' && (p.back || p.start || p.help)) FAIS.reprend(); }

// ---------- une image ----------
let t = 0, sols = [0, 0], robot = null, deux = 0;
function image(dt) {
  if (RP.pause(dt)) { R.render(scene, cam); return; }
  t += dt; pollInput(dt); const a = players[0], b = players[1];
  if (etat === 'jeu') {
    let x = a.x + T.x, y = a.y + T.y; const flech = !b.usingPad; if (flech) { x += b.x; y += b.y; } let I = { x, y, saut: a.pressed.jump || (a.usingPad && a.pressed.confirm) || T.a, agir: touches.has('KeyE') && a.pressed.confirm || (a.usingPad && a.pressed.confirm) || T.a || (flech && b.pressed.confirm) }; T.a = false; if (robot) I = { ...I, ...robot(B.p, S) }; const l = Math.hypot(I.x, I.y); if (l > 1) { I.x /= l; I.y /= l; }
    if (a.rot) tourneCam(a.rot * dt * 2.4, 0); const gp = padSnapshot()[0]; if (gp?.mapping === 'standard') { const ry = gp.axes[3] || 0; if (Math.abs(ry) > 0.25) tourneCam(0, ry * dt * 1.6); } else if (a.zoom) K.dist = clamp(K.dist * (1 + a.zoom * dt), 1.6, 11);
    if (a.pressed.back || a.pressed.start) menu(); else if (proche && I.agir) entre(); else if (I.saut) { if (B.jump()) { sfx.jump(); RP.sait('sauter'); } }
    const s = Math.sin(K.yaw), c = Math.cos(K.yaw), monde2 = (X, Y) => [-c * X - s * Y, s * X - c * Y], v = touches.has('ShiftLeft') || touches.has('ShiftRight') || I.vite ? 1.5 : 1, [mx, mz] = robot && I.monde ? (B.cap = null, [I.x, I.y]) : ((m) => { B.cap = m.cap; return [m.x, m.z]; })(conduis(vue, I, dt));
    const pas = (d, k) => (_, dx, dz) => { const L = Math.hypot(dx, dz) * k, f = d.p.n === 2 ? 0.62 : 1, r = S.avance(d.p, dx * k * f, dz * k * f); if (r < L * f * 0.3) d.vel.multiplyScalar(0.8); };
    B.update(dt, mx, mz, t, pas(B, VIT * v));
    // Citron suit la trace de Bleuet, ou obéit à la deuxième manette
    if (b.usingPad) deux = 12; deux = Math.max(0, deux - dt); const D = piste[piste.length - 1]; if (Math.hypot(B.p.x - D.x, B.p.z - D.z) > 0.25) piste.push({ ...B.p }); if (piste.length > 400) piste.shift();
    if (deux > 0) { const [X, Z] = monde2(b.x, b.y); if (b.pressed.confirm || b.pressed.jump) C.jump(); C.update(dt, X, Z, t, pas(C, VIT * v)); if (Math.hypot(C.p.x - B.p.x, C.p.z - B.p.z) > 22 || Math.abs(C.p.y - B.p.y) > 5 && Math.hypot(C.p.x - B.p.x, C.p.z - B.p.z) > 14) Object.assign(C.p, piste[Math.max(0, piste.length - 6)]); piste = piste.slice(-5); } else {
      const rest = piste.length - 5; if (rest > 0) { let k = 0, bd = 1e9; for (let i = 0; i < Math.min(piste.length, 14); i++) { const q = piste[i], d = Math.hypot(q.x - C.p.x, q.z - C.p.z) + Math.abs(q.y - C.p.y); if (d < bd) { bd = d; k = i; } } const j = Math.min(piste.length - 5, k + 1), q = piste[Math.max(0, j)], dx = q.x - C.p.x, dz = q.z - C.p.z, d = Math.hypot(dx, dz) || 1, vv = clamp(0.35 + rest * 0.11, 0, 1.7), g = Math.min(1, vv); C.update(dt, dx / d * g, dz / d * g, t, (_, ex, ez) => { const pasC = Math.min(d, Math.hypot(ex, ez) * VIT * Math.max(1, vv)); C.p.x += dx / d * pasC; C.p.z += dz / d * pasC; C.p.y += (q.y - C.p.y) * Math.min(1, pasC / d); C.p.n = q.n; }); if (k > 0) piste.splice(0, k); if (!B.onGround && C.onGround && Math.random() < dt * 3) C.jump(); } else C.update(dt, 0, 0, t, () => {}); }
    lieux(dt, t);
  } else { B.update(dt, 0, 0, t, () => {}); C.update(dt, 0, 0, t, () => {}); menuClavier(); }
  [B, C].forEach((d, i) => { sols[i] += (d.p.y - sols[i]) * doux(16, dt); d.root.position.set(d.p.x, sols[i], d.p.z); ombres[i].position.set(d.p.x, sols[i] + 0.03, d.p.z); ombres[i].material.uniforms.a.value = 0.55 / (1 + d.y * 0.5); ombres[i].visible = d.root.visible; });
  if (tM > 0 && (tM -= dt) <= 0) $('msg').classList.remove('on'); if (tS > 0 && (tS -= dt) <= 0) $('score').classList.remove('on');
  camera(dt); { const b = etat === 'jeu' ? but() : {}; RP.maj(dt, { de: { x: B.p.x, y: sols[0], z: B.p.z }, cap: B.facing, but: b.but, via: b.via, joue: etat === 'jeu' }); } W.maj(t, cam.position); R.render(scene, cam);
}
// l’image s’allège toute seule si l’ordinateur peine
let sagesse = 0; function rythme(ms) { if (ms > 200 || document.hidden) return; tAv += ms; if (++nAv < 45) return; const m = tAv / nAv; tAv = nAv = 0; if (m > 27 && ech > 0.55) { ech = Math.max(0.55, ech * (m > 40 ? 0.8 : 0.9)); W.U.uH.value = 16 + 10 * ech; sagesse = 0; taille(); } else if (m < 17.5 && ech < 1 && ++sagesse > 5) { ech = Math.min(1, ech * 1.08); sagesse = -6; taille(); } }

{ const d = pt(M.lieux.depart); if (sv.p && S.place(sv.p.x, sv.p.z, sv.p.n)) pose(sv.p.x, sv.p.z, sv.p.n, sv.p.a); else pose(d.x, d.z, 0, 2.45); }
initKeyLabels(); titre(); barre(1); try { if (sessionStorage.getItem('campus.sort')) { sessionStorage.removeItem('campus.sort'); sv.visite = 1; FAIS.reprend(); const D = M.porte; pose(D.x + D.nx * 3, -(D.y + D.ny * 3), 0, Math.atan2(D.nx, -D.ny)); } } catch (e) { /* rien */ } image(0.016); setTimeout(() => $('voile').classList.add('non'), 60);
addEventListener('pageshow', (e) => { if (e.persisted) { $('voile').classList.add('non'); if (etat === 'menu') FAIS.reprend(); } });
const X = window.__campus = { arret: false, RP, but, PORTES, image, pose, S, M, K, B, C, W, R, cam, scene, sv, FAIS, ETO, get etat() { return etat; }, set robot(f) { robot = f; }, ech: (v) => { ech = v; taille(); } };
let t0 = performance.now(); (function boucle(n) { requestAnimationFrame(boucle); const ms = n - t0; t0 = n; if (X.arret) return; image(clamp(ms / 1000, 0.001, 0.05)); rythme(ms); })(t0);
