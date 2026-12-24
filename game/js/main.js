// 《小鸭未来城》主程序
import * as THREE from '../lib/three.module.js';
import { pollInput, players, padCount, initKeyLabels, keyLabel } from './input.js';
import { sfx, say, stopSay, settings, saveSettings, unlockAudio } from './audio.js';
import { Panel } from './panel.js';
import { ENCOUNTERS } from './encounters.js';
const NE = ENCOUNTERS.length;
import { buildWorld, updateZones, zones, isWater } from './world.js';
import { buildStations } from './stations.js';
import { Duck, loadDuck } from './duck.js';
import { createPadGuide } from './padguide.js';
import { IS_TOUCH, initTouch, touchFrame, touchState } from './touch.js';
import { loadCreatures, addWildlife } from './creatures.js';
import { Renderer } from './render.js';
import { U } from './gfx/shared.js';
import { Grass } from './gfx/land.js';
import { loadHabitants, setHabitantsQuality } from './npc.js';
import { loadKit, updateFlora, setFloraQuality, leger } from './gfx/flora.js';
import { WORLDS, worldAt } from './worlds.js';
import { cleanScreen } from '../demo/camctl.js';
import { repere, pleinEcran, photoCiel } from './repere.js';
import { conduis, vaVers } from './derriere.js';
import { coupe } from './coupe.js';
import { balade } from './balade.js';

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// ---------- 渲染器 / 场景 ----------
const scene = new THREE.Scene();
scene.fog = new THREE.Fog(0xc9dbe6, 140, 520);
const camera = new THREE.PerspectiveCamera(50, innerWidth / innerHeight, 0.3, 2600);
const R = new Renderer($('view'), scene, camera);
const renderer = R.r;
// en mode portrait, on élargit la vue pour garder les canetons et le chemin à l’image
const fit = () => { camera.aspect = innerWidth / innerHeight; camera.fov = camera.aspect < 1 ? 66 : 50; camera.updateProjectionMatrix(); }; addEventListener('resize', fit); fit();
if (settings.quality) R.setQuality(settings.quality);

const hemi = new THREE.HemisphereLight(0xdff3ff, 0x6f9a52, 0.15); scene.add(hemi);
const sun = new THREE.DirectionalLight(0xfff0d8, 3.1);
sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
const SHW = 44;
Object.assign(sun.shadow.camera, { left: -SHW, right: SHW, top: SHW, bottom: -SHW, near: 1, far: 260 });
sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.06; sun.shadow.radius = 2.2;
scene.add(sun, sun.target);
const SUN_OFF = R.sunDir.clone().multiplyScalar(120);

await Promise.all([loadKit('nature', 'ville', 'lieux', 'faune'), loadHabitants(), loadDuck()]);
// versions légères pour le lointain (ce jeu seulement), et petites pierres du bord des chemins
for (const [n, k] of [['roche1', 9], ['roche2', 9], ['roche3', 9], ['champi1', 11], ['champi2', 10], ['corail1', 15], ['corail2', 9], ['corail3', 10], ['corail4', 12], ['anemone', 10], ['roseau', 16], ['tortue', 16]]) leger(n, k);
leger('roche1', 5, 'caillou');
const W = buildWorld(scene, R);
const grass = new Grass(scene); { const q = (v) => { grass.setQuality(v); setFloraQuality(v); setHabitantsQuality(v); }; q(R.quality); R.onQuality = q; }
const CR = await loadCreatures();
const S = buildStations(scene, W, CR);
W.townRows(); W.plant(); W.plantForest();
addWildlife(scene, W, CR);

// ---------- 主角 ----------
const ducks = [
  new Duck({ shell: 0x4fa9ea, beak: 0xffb21a, eye: 0xff7d1a, feet: 0xffb21a, sole: 0x2456c9, name: 'Bleuet' }),
  new Duck({ shell: 0xffc92e, beak: 0xf2571d, eye: 0x7a5cff, feet: 0xf2571d, sole: 0x6a4be0, name: 'Citron' }),
];
ducks.forEach((d) => { scene.add(d.root); d.ground = 0; });

// ---------- 游戏状态 ----------
const game = {
  state: 'menu', // menu | intro | play | panel | book | ending
  twoP: false,
  solved: 0,
  t: 0,
  menuSel: 0,
};
window.__duck = game; // 方便测试

function loadSave() { try { return JSON.parse(localStorage.getItem('duckcity.save') || 'null'); } catch (e) { return null; } }
// progression de chaque monde, pour la page d’accueil : { city, forest, ocean }
const WL = ['city', 'forest', 'ocean'], WN = { city: 19, forest: 20, ocean: 20 };
function loadWorlds() { try { return JSON.parse(localStorage.getItem('duckcity.mondes') || '{}') || {}; } catch (e) { return {}; } }
// Sauvegarde automatique : la dernière partie (duckcity.save) et, séparément, la partie en cours de chaque monde (duckcity.partie).
const debutDe = (w) => S.findIndex((s) => s.st.world === w);
function loadPartie() { try { return JSON.parse(localStorage.getItem('duckcity.partie') || '{}') || {}; } catch (e) { return {}; } }
function writeSave(gagne = false) {
  try {
    const d = ducks[0], ici = worldAt(d.pos.x), w = S[Math.min(game.solved, NE - 1)].st.world, dans = (k) => Math.max(0, Math.min(WN[k], game.solved - debutDe(k)));
    const p = [d.pos.x, d.pos.z, d.facing].map((v) => Math.round(v * 100) / 100);
    localStorage.setItem('duckcity.save', JSON.stringify({ solved: game.solved, twoP: game.twoP, p }));
    const parts = loadPartie(); parts[w] = { n: dans(w), p: ici === w ? p : null };
    const m = loadWorlds(); m[w] = Math.max(m[w] || 0, dans(w));
    if (gagne) { const k = S[game.solved - 1].st.world; m[k] = Math.max(m[k] || 0, dans(k)); if (k !== w) parts[k] = { n: dans(k), p: null }; } // le dernier défi d’un monde
    localStorage.setItem('duckcity.partie', JSON.stringify(parts)); localStorage.setItem('duckcity.mondes', JSON.stringify(m));
  } catch (e) { /* sans mémoire */ }
}
const enJeu = () => ['play', 'panel', 'book', 'ending'].includes(game.state) || (game.state === 'pads' && game.prevPadState !== 'menu');
setInterval(() => { if (enJeu()) writeSave(); }, 3000);
addEventListener('pagehide', () => { if (enJeu()) writeSave(); });
document.addEventListener('visibilitychange', () => { if (document.hidden && enJeu()) writeSave(); });
// remet les canetons là où la partie s’était arrêtée ; faux si l’endroit n’est plus libre
function replace(p) {
  if (!Array.isArray(p) || !p.every(Number.isFinite) || blocked(p[0], p[1])) return false;
  const [x, z, f] = p, a = ducks[0], b = ducks[1]; a.pos.set(x, 0, z); b.pos.set(x, 0, z);
  for (let k = 0; k < 8; k++) { const t = f + Math.PI + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 0.7, bx = x + Math.sin(t) * 3, bz = z + Math.cos(t) * 3; if (!blocked(bx, bz)) { b.pos.set(bx, 0, bz); break; } }
  ducks.forEach((d) => { d.facing = f; d.vel.set(0, 0, 0); d.ground = d.pos.y = W.heightAt(d.pos.x, d.pos.z); });
  game.camYaw = f + Math.PI; setEnv(worldAt(x), true); return true;
}

function placeDucksAt(i) {
  // i = 下一个问题的序号；站到上一个地点附近（第一个从起点开始）。换了世界就从车站/潜水艇出发
  let p, q;
  const cur = S[Math.min(i, NE - 1)].st, prev = i > 0 ? S[i - 1].st : null;
  if (!prev) { p = W.roadPts[2]; q = W.roadPts[5]; }
  else if (prev.world !== cur.world) {
    const R = cur.road, k = Math.max(0, cur.sampleIdx - 14); // sur le chemin, le premier habitant droit devant
    p = R[k]; q = R[k + 3];
  } else {
    const R = prev.road, k = Math.min(R.length - 4, prev.sampleIdx + 12);
    p = R[k]; q = R[k + 3];
  }
  const dir = new THREE.Vector3().subVectors(q, p).normalize();
  ducks[0].pos.set(p.x - dir.z * 1.6, 0, p.z + dir.x * 1.6);
  ducks[1].pos.set(p.x + dir.z * 1.6 - dir.x * 2, 0, p.z - dir.x * 1.6 - dir.z * 2);
  ducks.forEach((d) => { d.facing = Math.atan2(dir.x, dir.z); d.vel.set(0, 0, 0); });
  game.camYaw = Math.atan2(dir.x, dir.z) + Math.PI;
  ducks.forEach((d) => { d.ground = d.pos.y = W.heightAt(d.pos.x, d.pos.z); });
  setEnv(worldAt(ducks[0].pos.x), true);
}

// ---------- 三个世界的光线和雾 ----------
const ENV = {
  city: { fog: 0x9cc6ea, fogSun: 0xffdfa8, fogP: [0.00125, 0.006, 40, 0.93], hemi: [0xdff3ff, 0x6f9a52, 0.12], sun: [0xffe9c4, 3.7], env: 0.95, exp: 0.92, ground: 0x7f9a4c, rays: 0.4, sky: 1 },
  forest: { fog: 0x4f8478, fogSun: 0xf2c46a, fogP: [0.0052, 0.02, 26, 0.9], hemi: [0xd8f0d8, 0x3d5c2a, 0.12], sun: [0xffdf9c, 4.6], env: 0.62, exp: 1.02, ground: 0x4a6a2c, rays: 0.55, sky: 0.8 },
  ocean: { fog: 0x0f7fae, fogSun: 0x4fd0e0, fogP: [0.0135, 0.004, 17, 1], hemi: [0xbfeaff, 0x9a7a5a, 0.95], sun: [0xfff2d6, 3.0], env: 0.4, exp: 1.0, ground: 0x2a6a7a, rays: 0, sky: 0, bg: 0x0f7fae, caust: 0.6 },
};
game.world = 'city';
function setEnv(w, instant) {
  if (game.world === w && !instant) return;
  game.world = w; const e = ENV[w];
  U.uFogCol.value.set(e.fog); U.uFogSun.value.set(e.fogSun); U.uFogP.value.fromArray(e.fogP); U.uCaust.value = e.caust || 0;
  R.sky.visible = !!e.sky; R.skyU.uGain.value = e.sky || 1; R.rays = e.rays; scene.background = e.bg ? new THREE.Color(e.bg) : null;
  hemi.color.set(e.hemi[0]); hemi.groundColor.set(e.hemi[1]); hemi.intensity = e.hemi[2];
  sun.color.set(e.sun[0]); sun.intensity = e.sun[1]; renderer.toneMappingExposure = e.exp;
  R.envGround.material.color.set(e.ground); R.envI = e.env; scene.environmentIntensity = e.env;
  W.show(w); grass.use(W.lands[w]); U.uWind.value = w === 'ocean' ? 2.2 : 1;
  ducks.forEach((d) => { d.setUnderwater(w === 'ocean'); if (d.helmet && !d.helmet.material.defines.NO_FADE) { d.helmet.material.defines.NO_FADE = 1; d.helmet.material.needsUpdate = true; } });
}

// ---------- 坐火车 / 潜水艇 / 气泡电梯 去别的世界 ----------
let travelling = false;
function travel(portal) {
  if (travelling) return;
  travelling = true; game.state = 'travel';
  const f = $('fade'); f.querySelector('.ft').textContent = { forest: '🚂 Tchou-tchou ! En route pour la Grande Forêt…', ocean: portal.world === 'forest' ? '🚤 Plongée ! Le sous-marin descend vers la mer…' : '🫧 La bulle-ascenseur descend au fond de la mer…', city: portal.world === 'forest' ? '🚂 Retour en ville…' : '🫧 La bulle remonte vers la ville…' }[portal.to];
  f.classList.add('show'); sfx.open();
  setTimeout(() => {
    const fx = Math.sin(portal.face), fz = Math.cos(portal.face);
    const p = portal.dest.clone(); p.x += fx * 8; p.z += fz * 8; // un peu à l’écart, pour ne pas repartir tout de suite
    ducks[0].pos.set(p.x + fz * 1.6, 0, p.z - fx * 1.6); ducks[1].pos.set(p.x - fz * 1.6 - fx * 2, 0, p.z + fx * 1.6 - fz * 2);
    game.camYaw = portal.face + Math.PI;
    ducks.forEach((d) => { d.facing = portal.face; d.vel.set(0, 0, 0); d.vy = 0; d.y = 0; });
    setEnv(portal.to, true); RP.refait(); RP.oublie(); updateCamera(0, true);
  }, 900);
  setTimeout(() => {
    f.classList.remove('show'); travelling = false; game.state = 'play';
    toast(`Bienvenue dans ${WORLDS[portal.to].name} !`, 3500);
    say(`Bienvenue dans ${WORLDS[portal.to].name} ! Suivez la flèche jaune.`);
  }, 2300);
}
game.travel = travel;
function nearestPortal(duck) {
  let best = null, bd = 1e9;
  for (const o of W.portals) { if (o.world !== game.world) continue; const d = Math.hypot(duck.pos.x - o.pos.x, duck.pos.z - o.pos.z); if (d < bd) { bd = d; best = o; } }
  return [best, bd];
}
// 下一个目标在别的世界时，箭头指向哪一个车站
function guideTarget(next) {
  if (next >= NE) return null;
  const tw = S[next].st.world;
  if (tw === game.world) return S[next].anchor;
  const ok = W.portals.filter((o) => o.world === game.world && game.solved >= o.unlock);
  const o = ok.find((x) => x.to === tw) || ok[0];
  return o ? o.pos : S[next].anchor;
}

function applySolvedVisuals(n, instant) {
  S.forEach((s, i) => {
    const z = zones[ENCOUNTERS[i].zone];
    if (i < n) { if (z) { z.target = 1; if (instant) z.amt = 0.999; } if (!s.solvedApplied && s.solve) s.solve(); s.solvedApplied = true; }
  });
}

// ---------- 碰撞 ----------
const RD = 1.72; // du centre au bout du bec : rien du caneton n’entre dans un mur, même en tournant
function dehors(x, z) { // hors du monde, dans l’eau ou sur une pente trop raide
  const wn = worldAt(x), w = WORLDS[wn];
  return Math.abs(x - w.cx) > w.half || Math.abs(z - w.cz) > w.half || (wn === 'city' && isWater(x, z)) || W.lands[wn].at(x, z) > 9;
}
const blocked = (x, z) => dehors(x, z) || W.colliders.some((c) => (x - c.x) ** 2 + (z - c.z) ** 2 < (c.r + RD) ** 2);
const serre = (x, z) => { let m = 0; for (const c of W.colliders) { const a = Math.abs(x - c.x), r = c.r + RD; if (a < r) m = Math.max(m, r - Math.hypot(a, z - c.z)); } return m; };
function tryMove(duck, dx, dz) {
  const x = duck.pos.x, z = duck.pos.z;
  // 双人时不能离得太远
  if (game.twoP) {
    const other = ducks[duck === ducks[0] ? 1 : 0];
    const nd = Math.hypot(x + dx - other.pos.x, z + dz - other.pos.z), od = Math.hypot(x - other.pos.x, z - other.pos.z);
    if (nd > 30 && nd > od) { $('leash').classList.add('show'); clearTimeout(tryMove.t); tryMove.t = setTimeout(() => $('leash').classList.remove('show'), 1200); return; }
  }
  const mur = dehors(x, z); let X = x + dx, Z = z + dz; if (!mur && dehors(X, Z)) { if (!dehors(X, z)) Z = z; else if (!dehors(x, Z)) X = x; else return; }
  for (let k = 0; k < 2; k++) for (const c of W.colliders) { const a = X - c.x, b = Z - c.z, m = c.r + RD; if (a > m || a < -m || b > m || b < -m) continue; const l = Math.hypot(a, b); if (l < m && l > 1e-5) { X = c.x + a / l * m; Z = c.z + b / l * m; } } // on glisse autour des obstacles
  if (!mur && dehors(X, Z) || (serre(X, Z) > 0.03 && serre(X, Z) > serre(x, z))) return; duck.pos.x = X; duck.pos.z = Z; // coincé entre deux obstacles : on s’arrête
}

// ---------- la balade : canards à trouver, trampolines, petits animaux, fête des quartiers réparés ----------
const BA = game.BA = balade({ scene, W, S, ducks, camera, dehors, sfx, toast: (a, b) => toast(a, b), change: (w, n, tot, o) => { const c = $('tres'); c.classList.remove('hop'); void c.offsetWidth; c.classList.add('hop'); burst(v3.set(o.x, o.y + o.haut, o.z), 26, 8); updateHUD(); coiffe(); } });
// ce que Bleuet a gagné en cherchant bien : un chapeau (5 canards), une couronne (tous ceux d’un monde)
const chapeau = new THREE.Group(), couronne = new THREE.Group(); {
  const M = (c, o = {}) => { const m = new THREE.MeshStandardMaterial({ color: c, roughness: 0.4, ...o }); m.defines = { ...m.defines, NO_FADE: 1 }; return m; }, A = (g, m, p, x, y, z, s = 1) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.scale.setScalar(s); o.castShadow = true; p.add(o); return o; };
  A(new THREE.ConeGeometry(0.3, 0.72, 18), M(0xff4b7d), chapeau, 0, 0.36, 0); A(new THREE.TorusGeometry(0.29, 0.05, 8, 20).rotateX(Math.PI / 2), M(0xffd23f), chapeau, 0, 0.03, 0); A(new THREE.TorusGeometry(0.16, 0.035, 8, 16).rotateX(Math.PI / 2), M(0xffd23f), chapeau, 0, 0.36, 0); A(new THREE.SphereGeometry(0.11, 10, 8), M(0xfff4c0), chapeau, 0, 0.76, 0);
  const or = M(0xffc62e, { metalness: 0.75, roughness: 0.25, side: THREE.DoubleSide }); A(new THREE.CylinderGeometry(0.36, 0.33, 0.2, 20, 1, true), or, couronne, 0, 0.1, 0); for (let k = 0; k < 6; k++) { const a = k / 6 * 6.283; A(new THREE.ConeGeometry(0.1, 0.24, 5), or, couronne, Math.sin(a) * 0.35, 0.3, Math.cos(a) * 0.35); A(new THREE.SphereGeometry(0.05, 8, 6), M([0xff3b5c, 0x36b7ff, 0x4fe08a][k % 3]), couronne, Math.sin(a) * 0.37, 0.45, Math.cos(a) * 0.37); }
  for (const g of [chapeau, couronne]) { g.position.set(0, 0.95, -0.1); g.visible = false; ducks[0].head.add(g); }
}
const coiffe = () => { const n = WL.map((w) => BA.combien(w)), roi = n.some(([a, b]) => a >= b); couronne.visible = roi; chapeau.visible = !roi && n.some(([a]) => a >= 5); };

// ---------- 镜头 ----------
const camTarget = new THREE.Vector3(), vue = { tour: 0, get yaw() { return game.camYaw; }, set yaw(v) { game.camYaw = v; } };
let camDist = 26;
game.camYaw = 0; game.zoom = 1;
// 鼠标拖动转镜头、滚轮缩放
{
  let drag = null;
  const cv = $('view');
  cv.addEventListener('pointerdown', (e) => { if (drag) { drag.multi = true; drag = null; return; } drag = { x: e.clientX, x0: e.clientX, y0: e.clientY, t0: performance.now(), id: e.pointerId }; cv.setPointerCapture(e.pointerId); });
  cv.addEventListener('pointermove', (e) => { if (drag && e.pointerId === drag.id && game.state !== 'menu') { game.camYaw -= (e.clientX - drag.x) * 0.006; game.pitch = Math.min(1.25, Math.max(0.06, game.pitch + (e.clientY - (drag.y ?? drag.y0)) * 0.004)); drag.x = e.clientX; drag.y = e.clientY; } });
  // un clic (ou une petite touche) sur le sol = marcher jusque-là ; sur un habitant ou un train = y aller et lui parler
  cv.addEventListener('pointerup', (e) => {
    const d = drag; drag = null;
    if (!d || e.pointerId !== d.id || d.multi) return;
    if (Math.hypot(e.clientX - d.x0, e.clientY - d.y0) > 10 || performance.now() - d.t0 > 600) return;
    clickWalk(e.clientX, e.clientY);
  });
  cv.addEventListener('pointercancel', () => { drag = null; });
  cv.addEventListener('wheel', (e) => { game.zoom = Math.min(1.7, Math.max(0.45, game.zoom * (1 + Math.sign(e.deltaY) * 0.1))); e.preventDefault(); }, { passive: false });
}
const _ray = new THREE.Raycaster(), _ndc = new THREE.Vector2(), _gp = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), _hit = new THREE.Vector3();
const walkRing = new THREE.Mesh(new THREE.RingGeometry(0.7, 1.05, 32), new THREE.MeshBasicMaterial({ color: 0xffd23f, transparent: true, opacity: 0.9, depthWrite: false }));
walkRing.rotation.x = -Math.PI / 2; walkRing.visible = false; scene.add(walkRing);
game.walkTo = null;
function clickWalk(cx, cy) {
  if (game.state !== 'play') return;
  _ndc.set(cx / innerWidth * 2 - 1, -(cy / innerHeight) * 2 + 1);
  _ray.setFromCamera(_ndc, camera);
  if (!_ray.ray.intersectPlane(_gp, _hit)) return;
  const tgt = { x: _hit.x, z: _hit.z, t: 0, best: 1e9, stuck: 0 };
  // habitant cliqué ? (on regarde aussi près de sa tête, car on clique souvent sur le personnage)
  let bs = -1, bd = 6;
  S.forEach((st, i) => { const a = st.anchor; v3.set(a.x, 2, a.z).project(camera); const px = (v3.x + 1) / 2 * innerWidth, py = (1 - v3.y) / 2 * innerHeight; const dg = Math.hypot(_hit.x - a.x, _hit.z - a.z); const ds = Math.hypot(px - cx, py - cy) / 40; const dd = Math.min(dg, ds); if (v3.z < 1 && dd < bd) { bd = dd; bs = i; } });
  if (bs >= 0) { tgt.si = bs; tgt.x = S[bs].anchor.x; tgt.z = S[bs].anchor.z; }
  else for (const o of W.portals) { if (o.world === game.world && Math.hypot(_hit.x - o.pos.x, _hit.z - o.pos.z) < 6) { tgt.portal = o; tgt.x = o.pos.x; tgt.z = o.pos.z; break; } }
  game.walkTo = tgt;
  walkRing.position.set(tgt.x, 0.08, tgt.z); walkRing.visible = true; walkRing.scale.setScalar(1);
  sfx.click();
}
game.clickWalk = clickWalk;
const _want = new THREE.Vector3(), maison = (x, z, q) => W.colliders.some((c) => c.r > 2 && (x - c.x) ** 2 + (z - c.z) ** 2 < (c.r + q) ** 2);
game.pitch = 0.25; // angle de la caméra au-dessus de l’horizon (glisser la souris vers le haut / le bas)
function updateCamera(dt, instant) {
  const a = ducks[0].pos, k = instant ? 1 : 1 - Math.exp(-dt * 7);
  camTarget.x += (a.x - camTarget.x) * k; camTarget.z += (a.z - camTarget.z) * k;
  camTarget.y += (ducks[0].ground + 3.7 + ducks[0].y * 0.35 - camTarget.y) * (instant ? 1 : 1 - Math.exp(-dt * 5));
  const want = (game.state === 'panel' ? 12 : 14) * game.zoom;
  camDist += (want - camDist) * (instant ? 1 : 1 - Math.exp(-dt * 4));
  const cy = game.camYaw, p = game.pitch, c = Math.cos(p) * camDist;
  _want.set(camTarget.x + Math.sin(cy) * c, camTarget.y + Math.sin(p) * camDist, camTarget.z + Math.cos(cy) * c);
  _want.y = Math.max(_want.y, W.heightAt(_want.x, _want.z) + 1.1, W.lands[game.world].at(_want.x, _want.z) + 1.1);
  camera.position.copy(_want); camera.lookAt(camTarget);
  U.uHero.value.set(a.x, a.y + 2.4, a.z); coupe(camera, U.uHero.value, maison, dt, 1, 2.25); // un mur ne déplace pas la caméra : il s’efface
}
// la carte d’ombres suit le joueur, calée sur ses propres pixels pour que les ombres ne tremblent pas
const _sx = new THREE.Vector3(), _sy = new THREE.Vector3(), _sc = new THREE.Vector3(), _sd = new THREE.Vector3();
_sx.crossVectors(new THREE.Vector3(0, 1, 0), R.sunDir).normalize(); _sy.crossVectors(R.sunDir, _sx).normalize();
function updateSun(focus) {
  camera.getWorldDirection(_sd); _sd.y = 0; _sd.normalize(); _sc.copy(focus).addScaledVector(_sd, SHW * 0.45);
  const px = SHW * 2 / sun.shadow.mapSize.x, u = _sc.dot(_sx), v = _sc.dot(_sy);
  _sc.addScaledVector(_sx, Math.round(u / px) * px - u).addScaledVector(_sy, Math.round(v / px) * px - v);
  sun.target.position.copy(_sc); sun.position.copy(_sc).add(SUN_OFF);
}

// ---------- 标记：下一个目标的光柱、“！”与箭头 ----------
function makeLabelTexture(text, bgc, fg) {
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d');
  x.fillStyle = bgc; x.beginPath(); x.arc(64, 64, 56, 0, Math.PI * 2); x.fill();
  x.lineWidth = 8; x.strokeStyle = '#ffffff'; x.stroke();
  x.fillStyle = fg; x.font = 'bold 80px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(text, 64, 70);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
const texBang = makeLabelTexture('!', '#ff6b3d', '#fff'), texDone = makeLabelTexture('✓', '#36b37e', '#fff');
S.forEach((s) => {
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: texBang, depthTest: false }));
  sp.scale.set(2.2, 2.2, 1); sp.renderOrder = 10; scene.add(sp); s.marker = sp;
});
const beam = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.5, 60, 24, 1, true), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { opacity: { value: 0.2 } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
  fragmentShader: 'varying vec2 vUv; uniform float opacity; void main(){ gl_FragColor = vec4(vec3(1., .78, .3) * opacity * pow(1. - vUv.y, 2.5) * .8, 1.); }' }));
Object.defineProperty(beam.material, 'opacity', { set(v) { if (this.uniforms) this.uniforms.opacity.value = v; }, get() { return this.uniforms ? this.uniforms.opacity.value : 1; } });
scene.add(beam);
// ---------- repères : flèches, boussole, touches, GPS ----------
const RP = game.RP = repere({
  THREE, scene, camera, k: 1, sol: (x, z) => W.heightAt(x, z), libre: (x, z) => !blocked(x, z), pas: 2, metre: 0.3, touches: ['avancer', 'tourner', 'regarder', 'sauter', 'agir', 'carte', 'plein', 'aide'],
  aide: { titre: 'La Cité des Canetons', montre: () => game.state === 'play' || game.state === 'panel', retour: './', perso: {}, lignes: [IS_TOUCH ? ['☝️☝️', 'écarter deux doigts : zoomer'] : ['🖱️', 'un clic sur le sol ou sur un habitant : le caneton y va ; molette : zoomer'], ['📒', 'le carnet garde tout ce que tu as appris']] },
  gps: {
    vue: 90, lieux: () => [...S.map((s, i) => ({ x: s.anchor.x, z: s.anchor.z, w: s.st.world, ic: i > game.solved ? '🔒' : ENCOUNTERS[i].icon, nom: i > game.solved ? ENCOUNTERS[i].npc : ENCOUNTERS[i].title, fait: i < game.solved, muet: i > game.solved })), ...W.portals.map((o) => ({ x: o.pos.x, z: o.pos.z, w: o.world, ic: '🌀', nom: o.label })), ...BA.lieux(game.world)].filter((l) => l.w === game.world),
    fond: () => {
      const w = WORLDS[game.world], b = [w.cx - w.half, w.cz - w.half, w.cx + w.half, w.cz + w.half], f = U.uFogP.value.w, L = [beam, ...ducks.map((d) => d.root), ...S.map((s) => s.marker)], av = L.map((o) => o.visible);
      return photoCiel(THREE, renderer, scene, b, { haut: 160, avant: () => { L.forEach((o) => { o.visible = false; }); RP.voir(false); U.uFogP.value.w = 0; U.uHero.value.y = -999; U.uCoupe.value = 0; }, apres: () => { L.forEach((o, i) => { o.visible = av[i]; }); RP.voir(true); U.uFogP.value.w = f; } });
    },
  },
});

// ---------- 庆祝的彩纸 ----------
const CONF = 320, confetti = [], confM = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.35, 0.22), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), CONF), _co = new THREE.Object3D(), _cc = new THREE.Color(); confM.setColorAt(0, _cc); confM.count = 0; confM.visible = false; confM.frustumCulled = false; scene.add(confM);
function burst(pos, n = 90, up = 14) {
  const cols = [0xff6b6b, 0xffd23f, 0x4d96ff, 0x5cc96b, 0xb36bff, 0xffffff];
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2, s = 3 + Math.random() * 6; if (confetti.length >= CONF) confetti.shift();
    confetti.push({ p: new THREE.Vector3(pos.x, pos.y + 2, pos.z), r: new THREE.Vector3(Math.random() * 6, Math.random() * 6, 0), c: cols[i % cols.length], v: new THREE.Vector3(Math.cos(a) * s, up * (0.6 + Math.random() * 0.6), Math.sin(a) * s), life: 2.5 + Math.random(), sol: W.heightAt(pos.x, pos.z) - 1, spin: new THREE.Vector3(Math.random() * 8, Math.random() * 8, 0) });
  }
}
function updateConfetti(dt) {
  if (!confetti.length && !confM.visible) return; let n = 0;
  for (let i = confetti.length - 1; i >= 0; i--) {
    const u = confetti[i]; u.v.y -= 14 * dt; u.v.multiplyScalar(1 - dt * 0.8); u.p.addScaledVector(u.v, dt); u.r.addScaledVector(u.spin, dt); u.life -= dt;
    if (u.life <= 0 || u.p.y < u.sol) { confetti.splice(i, 1); continue; }
    _co.position.copy(u.p); _co.rotation.set(u.r.x, u.r.y, 0); _co.scale.setScalar(Math.min(1, u.life * 1.6)); _co.updateMatrix(); confM.setMatrixAt(n, _co.matrix); confM.setColorAt(n++, _cc.set(u.c));
  }
  confM.count = n; confM.visible = n > 0; confM.instanceMatrix.needsUpdate = confM.instanceColor.needsUpdate = true;
}

// ---------- 界面 ----------
const panel = new Panel();
let panelIdx = -1;
panel.onSolved = () => {};
panel.onClose = (won) => {
  const i = panelIdx; panelIdx = -1;
  game.state = 'play';
  if (won && i === game.solved) {
    game.solved++;
    writeSave(true);
    const z = zones[ENCOUNTERS[i].zone]; if (z) z.target = 1;
    if (S[i].solve && !S[i].solvedApplied) S[i].solve();
    S[i].solvedApplied = true;
    burst(S[i].anchor, 140, 16); BA.repare(i);
    toast(`⭐ Énergie de la ville +1 ! (${game.solved}/${NE})  ${game.solved < NE ? 'Va aider le prochain habitant !' : ''}`);
    updateHUD();
    if (game.solved >= NE) setTimeout(startEnding, 800);
    else setTimeout(() => say('La ville est encore plus belle ! Suivez la flèche jaune jusqu’au prochain endroit !'), 400);
  }
};

function toast(text, ms = 3200) {
  const t = $('toast'); t.textContent = text; t.classList.add('show');
  clearTimeout(toast.h); toast.h = setTimeout(() => t.classList.remove('show'), ms);
}

function updateHUD() {
  $('stars').textContent = `⭐ ${game.solved} / ${NE}`;
  { const [a, b] = BA.combien(game.world); $('tres').textContent = a >= b ? `🦆 ${a} / ${b} 👑` : `🦆 ${a} / ${b}`; }
  $('pbar').style.width = (game.solved / NE * 100) + '%';
  $('btnSound').textContent = settings.sound ? '🔊' : '🔈';
  $('btnVoice').innerHTML = `🗣<span> Voix ${settings.voice ? '✓' : '✗'}</span>`; $('btnVoice').style.opacity = settings.voice ? 1 : 0.55;
  { const q = { high: 'Haute', medium: 'Moyenne', low: 'Basse' }[R.quality]; $('btnQ').innerHTML = `✨<span> ${q}</span>`; $('btnQ').title = `Qualité de l’image : ${q}`; }
}

function openBook() {
  game.prevState = game.state; game.state = 'book';
  const html = ENCOUNTERS.map((e, i) => i < game.solved
    ? `<div class="entry"><div class="eh">${e.icon} ${esc(e.note.title)}</div><div class="et">${esc(e.tech)} · ${esc(e.title)}</div><p>${esc(e.note.text)}</p><p class="real">🌍 Dans la vraie vie : ${esc(e.note.real)}</p></div>`
    : `<div class="entry locked"><div class="eh">🔒 Page ${i + 1}</div><div class="et">${i === game.solved ? 'Prochain : ' + esc(e.tech) : 'Continue l’aventure pour la débloquer'}</div></div>`).join('');
  $('bookList').innerHTML = html;
  $('book').classList.add('show');
  sfx.open();
}
function closeBook() { $('book').classList.remove('show'); game.state = game.prevState === 'book' ? 'play' : (game.prevState || 'play'); sfx.close(); }

// 菜单
const save = loadSave();
function menuItems() {
  const items = IS_TOUCH && !padCount ? [['1p', '🐤 Jouer']] : [['1p', '🐤 Jouer'], ['pads', '🎮 Connecter / tester une manette Bluetooth']];
  if (save && (save.solved > 0 || save.p) && save.solved < NE) { items[0][1] = '🔄 Recommencer au début'; items.unshift(['cont', `▶ Continuer l’aventure (${save.solved}/${NE} terminés)`]); }
  items.push(['home', '🏠 Choisir un autre jeu']);
  return items;
}
function renderMenu() {
  $('menuList').innerHTML = menuItems().map(([id, label], i) => `<button class="mi${i === game.menuSel ? ' sel' : ''}" data-id="${id}">${label}</button>`).join('');
  $('menuList').querySelectorAll('.mi').forEach((b, i) => {
    b.addEventListener('click', () => chooseMenu(b.dataset.id));
    b.addEventListener('pointerenter', (e) => { if (e.pointerType !== 'mouse' || game.menuSel === i) return; game.menuSel = i; $('menuList').querySelectorAll('.mi').forEach((x, j) => x.classList.toggle('sel', j === i)); });
  });
}
function chooseMenu(id) {
  unlockAudio(); sfx.click();
  if (id === 'pads') { openPadGuide(); return; }
  if (id === 'home') { location.href = './'; return; }
  game.twoP = false; game.solved = 0; let p = null; // jeu toujours en solo : Citron suit
  if (id === 'cont') { game.solved = save.solved; p = save.p; }
  const qs = new URLSearchParams(location.search); // 测试用：?stage=5 直接从第5个问题开始
  // ?world=city|forest|ocean&go : depuis la page d’accueil, on reprend la partie de ce monde là où elle s’est arrêtée
  const wq = qs.get('world');
  if (qs.has('stage')) { game.solved = Math.max(0, Math.min(NE - 1, +qs.get('stage') - 1)); p = null; }
  else if (WL.includes(wq) && id !== 'cont') {
    const part = loadPartie()[wq], max = loadWorlds()[wq] || 0; let n = 0;
    if (qs.has('go')) {
      if (save && save.p && save.solved < NE && worldAt(save.p[0]) === wq) { n = save.solved - debutDe(wq); p = save.p; } // la toute dernière partie
      else if (part && part.n < WN[wq]) { n = part.n; p = part.p; }
      else if (!part && max < WN[wq]) n = max;
    }
    game.solved = Math.max(0, debutDe(wq) + n);
  }
  applySolvedVisuals(game.solved, true); BA.charge(game.solved); coiffe();
  const repris = !!p && replace(p); if (!repris) placeDucksAt(game.solved);
  writeSave();
  updateCamera(0, true);
  $('menu').classList.remove('show');
  document.body.classList.toggle('two', game.twoP);
  $('tag1').style.display = ''; $('tag2').style.display = ''; document.body.classList.remove('inmenu');
  if (game.solved === 0 && !repris) { game.state = 'intro'; $('intro').classList.add('show'); say($('introText').textContent); }
  else { game.state = 'play'; toast(repris ? '💾 Partie retrouvée ! Tout s’enregistre tout seul.' : 'Suis la flèche jaune pour trouver l’habitant à aider.'); }
  updateHUD();
}
$('introGo').addEventListener('click', () => startPlay());
function startPlay() { $('intro').classList.remove('show'); stopSay(); game.state = 'play'; sfx.quack(); toast('Suis la flèche jaune et trouve l’habitant avec un « ! » au-dessus de la tête'); }

// ⚙️ sur les écrans moyens : ouvre et ferme la petite liste des réglages
const outils = (v) => { $('outils').classList.toggle('on', v); $('btnOutils').setAttribute('aria-expanded', $('outils').classList.contains('on')); };
$('btnOutils').addEventListener('click', () => { $('btnOutils').blur(); outils(); }); addEventListener('pointerdown', (e) => { if (!e.target.closest?.('#outils, #btnOutils')) outils(false); });
for (const b of ['btnHome', 'btnPad', 'btnBook']) $(b).addEventListener('click', () => outils(false));
$('btnBook').addEventListener('click', () => (game.state === 'book' ? closeBook() : game.state === 'play' && openBook()));
$('bookClose').addEventListener('click', closeBook);
$('btnSound').addEventListener('click', () => { settings.sound = !settings.sound; saveSettings(); updateHUD(); });
$('btnVoice').addEventListener('click', () => { settings.voice = !settings.voice; saveSettings(); if (!settings.voice) stopSay(); updateHUD(); });
$('btnQ').addEventListener('click', () => { const order = ['high', 'medium', 'low']; const q = order[(order.indexOf(R.quality) + 1) % 3]; R.setQuality(q); settings.quality = q; saveSettings(); updateHUD(); });
// 手柄连接向导
const padGuide = createPadGuide({ sfx, onClose: () => { game.state = game.prevPadState || 'menu'; settings.padGuideSeen = true; saveSettings(); } });
function openPadGuide() { if (game.state === 'pads' || game.state === 'panel') return; game.prevPadState = game.state === 'panel' ? 'play' : game.state; game.state = 'pads'; padGuide.show(); }
game.openPadGuide = openPadGuide;
$('btnPad').addEventListener('click', openPadGuide);
$('endGo').addEventListener('click', () => { $('ending').classList.remove('show'); game.state = 'play'; });
addEventListener('pointerdown', unlockAudio, { once: true });
addEventListener('keydown', unlockAudio, { once: true });

// ---------- 结局 ----------
let fireworkT = 0;
function startEnding() {
  game.state = 'ending';
  $('ending').classList.add('show');
  say('Bravo ! Grâce à l’intelligence artificielle et aux biotechnologies, Bleuet et Citron ont aidé tous les habitants. La ville, la grande forêt et le monde sous-marin sont sauvés !');
  fireworkT = 12;
}

// ---------- 互动 ----------
function nearestStation(duck) {
  let best = -1, bd = 1e9;
  S.forEach((s, i) => { const d = Math.hypot(duck.pos.x - s.anchor.x, duck.pos.z - s.anchor.z); if (d < bd) { bd = d; best = i; } });
  return [best, bd];
}
function openEncounter(i) {
  panelIdx = i; game.state = 'panel';
  ducks.forEach((d) => { d.vel.set(0, 0, 0); d.facing = Math.atan2(S[i].anchor.x - d.pos.x, S[i].anchor.z - d.pos.z); });
  panel.show(ENCOUNTERS[i], { twoPlayer: game.twoP, replay: i < game.solved });
}
game.openEncounter = openEncounter;
game.camera = camera; game.panel = panel; game.ducks = ducks; game.S = S; game.R = R; game.W = W; game.scene = scene;

// ---------- 主循环 ----------
const timer = new THREE.Timer();
const v3 = new THREE.Vector3();
let hudT = 0;
R.fusion.prepare();
function frame() {
  requestAnimationFrame(frame); if (game.arret) return; // arret : le robot de test avance lui-même avec game.pas
  timer.update(); game.pas(Math.min(0.05, timer.getDelta()));
}
game.ducks = ducks; game.S = S; game.W = W; game.bloque = blocked; game.cam = camera; game.U = U; game.cible = () => guideTarget(game.solved); game.monde = setEnv;
game.pas = (dt, muet) => {
  if (RP.pause(dt)) return;
  game.t += dt;
  const t = game.t;
  pollInput(dt);
  touchFrame(game.state);

  // 世界里的动画
  W.anim.forEach((f) => f(dt));
  S.forEach((s, i) => { if (s.update) s.update(dt, t, i < game.solved); });
  updateZones(dt);
  // plus la ville est aidée, plus ses couleurs sont vives
  const prog = game.solved / NE;
  // un quartier qui attend de l’aide est un peu terne ; réparé, ses couleurs éclatent
  const att = S[game.solved], terne = att && att.st.world === game.world ? Math.max(0, 1 - Math.max(0, Math.hypot(att.anchor.x - ducks[0].pos.x, att.anchor.z - ducks[0].pos.z) - 8) / 16) * 0.2 : 0, eclat = BA.fete ? Math.min(1, BA.fete.t / 4) * 0.3 : 0;
  R.saturation += ((1.06 + prog * 0.12 + (eclat || -terne)) - R.saturation) * Math.min(1, dt * (eclat ? 3 : 1.2));
  W.lampM.emissiveIntensity = 0.6 + prog * 1.2;
  U.uTime.value = t;
  if (game.state !== 'panel') R.rythme(timer.getDelta());

  const st = game.state;
  const menuBg = st === 'menu' || (st === 'pads' && game.prevPadState === 'menu');
  if (st === 'pads' && menuBg) { padGuide.update(); if (players.some((p) => p.pressed.back)) padGuide.hide(); }
  if (menuBg) {
    const items = menuItems();
    if (st === 'menu') for (const p of players) {
      if (p.pressed.up) { game.menuSel = (game.menuSel - 1 + items.length) % items.length; sfx.move(); renderMenu(); }
      if (p.pressed.down) { game.menuSel = (game.menuSel + 1) % items.length; sfx.move(); renderMenu(); }
      if (p.pressed.confirm || p.pressed.start) { chooseMenu(items[game.menuSel][0]); break; }
    }
    // 菜单时镜头慢慢环绕城市
    const a = t * 0.03 + 2.2;
    camera.position.set(16 + Math.cos(a) * 74, 25, 20 + Math.sin(a) * 74); camera.position.y += Math.max(0, W.land.at(camera.position.x, camera.position.z)); camera.lookAt(10, 14, 14);
    updateSun(v3.copy(camera.position).setY(0)); U.uHero.value.set(0, -999, 0);
    if ((hudT += dt) > 0.5) { hudT = 0; $('menuPad').textContent = padCount ? `🎮 ${padCount} manette(s) connectée(s) : choisis avec le stick, appuie sur A pour commencer` : `⌨ Clavier : ${keyLabel('KeyW')}/${keyLabel('KeyS')} pour choisir, Espace pour commencer  ·  🎮 Manette Bluetooth : connecte-la puis appuie sur un bouton`; }
  } else {
    if (st === 'pads') { padGuide.update(); if (players.some((p) => p.pressed.back)) padGuide.hide(); }
    else if (st === 'intro') { if (players.some((p) => p.pressed.confirm || p.pressed.start)) startPlay(); }
    else if (st === 'book') { if (players.some((p) => p.pressed.back || p.pressed.book || p.pressed.confirm)) closeBook(); }
    else if (st === 'ending') { if (fireworkT < 9 && players.some((p) => p.pressed.confirm)) { $('ending').classList.remove('show'); game.state = 'play'; } }
    else if (st === 'panel') panel.update(dt);

    // 镜头旋转 / 缩放（任何玩家都可以转）
    if (st === 'play' || st === 'ending') {
      const rot = players[0].rot + players[1].rot, zm = players[0].zoom + players[1].zoom;
      game.camYaw -= rot * dt * 1.8;
      if (zm) game.zoom = Math.min(1.7, Math.max(0.45, game.zoom * (1 + zm * dt * 0.9)));
    }
    // 鸭子移动
    const canMove = st === 'play' || st === 'ending';
    const leader = ducks[0];
    for (let i = 0; i < 2; i++) {
      const d = ducks[i];
      let mx = 0, mz = 0; d.cap = null;
      if (canMove && (i === 0 || game.twoP)) {
        const p = players[i];
        mx = p.x; mz = p.y;
        if (p.pressed.jump && d.jump()) { sfx.jump(); RP.sait('sauter'); }
        if (!game.twoP && i === 0) { const p2 = players[1]; if (!mx && !mz) { mx = p2.x; mz = p2.y; } if (p2.pressed.jump && d.jump()) sfx.jump(); }
      } else if (canMove && i === 1 && !game.twoP) {
        // en solo, Citron marche tout seul à côté de Bleuet, un peu devant : jamais entre la caméra et lui
        const vx = Math.sin(game.camYaw), vz = Math.cos(game.camYaw), rx = vz, rz = -vx, ex = d.pos.x - leader.pos.x, ez = d.pos.z - leader.pos.z, lat = ex * rx + ez * rz, prof = ex * vx + ez * vz; // lat : à droite de l’image ; prof : vers la caméra
        const place2 = (c) => [leader.pos.x + rx * c * 4.5 - vx * 1.4, leader.pos.z + rz * c * 4.5 - vz * 1.4];
        d.cote ||= lat < 0 ? -1 : 1; d.gene = blocked(...place2(d.cote)) ? (d.gene || 0) + dt : 0; if (d.gene > 0.5 && !blocked(...place2(-d.cote))) { d.cote = -d.cote; d.gene = 0; }
        let [gx, gz] = place2(d.cote); const cache = prof > -1 && Math.abs(lat) < 3.2, passe = lat * d.cote < 2.2; // il gêne la vue ; il doit changer de côté
        if (passe && !cache) { const u = prof > -3 ? lat : d.cote * 4.5; gx = leader.pos.x + rx * u - vx * 4.6; gz = leader.pos.z + rz * u - vz * 4.6; } // il passe par devant
        else if (cache) { const c = Math.abs(lat) > 0.4 ? Math.sign(lat) : d.cote; gx = d.pos.x + rx * c * 5 - vx * 0.6; gz = d.pos.z + rz * c * 5 - vz * 0.6; }
        const dx = gx - d.pos.x, dz = gz - d.pos.z, dist = Math.hypot(dx, dz);
        if (Math.hypot(ex, ez) > 17) { const q = [d.cote, -d.cote].map(place2).find(([x, z]) => !blocked(x, z)) || [leader.pos.x - vx * 3, leader.pos.z - vz * 3]; d.pos.set(q[0], 0, q[1]); d.ground = W.heightAt(...q); }
        else if (dist > 0.7) { const s = Math.min(1.45, dist / 2.4); mx = dx / dist * s; mz = dz / dist * s; }
        else if (leader.speed < 1) d.cap = leader.facing;
        if (leader.vy > 5 && d.onGround && Math.random() < 0.05) d.jump();
      }
      if (i === 1 && game.twoP) { const cy = game.camYaw, c = Math.cos(cy), sn = Math.sin(cy); const wx = mx * c + mz * sn, wz = -mx * sn + mz * c; mx = wx; mz = wz; }
      if (i === 0) {
        const wt = game.walkTo;
        const main = mx || mz || vue.tour; if (wt && (main || !canMove)) { game.walkTo = null; walkRing.visible = false; }
        else if (wt) {
          const dx = wt.x - d.pos.x, dz = wt.z - d.pos.z, dist = Math.hypot(dx, dz), P = wt.R ||= RP.chemin.cherche(d.pos.x, d.pos.z, wt.x, wt.z) || [[0, 0], [wt.x, wt.z]];
          const stop = wt.si !== undefined ? 6.5 : wt.portal ? 5 : 0.8;
          while (P.length > 2 && Math.hypot(P[1][0] - d.pos.x, P[1][1] - d.pos.z) < 1.5) P.splice(1, 1);
          wt.t += dt; if (Math.hypot(d.pos.x - (wt.px ?? 1e9), d.pos.z - (wt.pz ?? 1e9)) > 0.5) { wt.px = d.pos.x; wt.pz = d.pos.z; wt.stuck = 0; } else wt.stuck += dt;
          if (dist < stop) { if (wt.si !== undefined || wt.portal) game.autoTalk = wt; game.walkTo = null; walkRing.visible = false; }
          else if (wt.stuck > 2 || wt.t > 60) { game.walkTo = null; walkRing.visible = false; }
          else { const m = vaVers(vue, P[1][0] - d.pos.x, P[1][1] - d.pos.z, dt, Math.min(1, dist / 2 + 0.35)); mx = m.x; mz = m.z; d.cap = m.cap; walkRing.scale.setScalar(1 + Math.sin(t * 6) * 0.12); }
        }
        if (canMove && main) { const m = conduis(vue, { x: mx, y: mz }, dt); mx = m.x; mz = m.z; d.cap = m.cap; }
      }
      d.update(dt, mx, mz, t, tryMove);
      d.ground += (W.heightAt(d.pos.x, d.pos.z) - d.ground) * Math.min(1, dt * 14); d.pos.y = d.ground;
    }

    if (st === 'play') setEnv(worldAt(ducks[0].pos.x));
    // 互动
    const next = game.solved;
    let prompt = null;
    if (st === 'play') {
      for (let i = 0; i < (game.twoP ? 2 : 1); i++) {
        const [si, dist] = nearestStation(ducks[i]);
        if (dist < 7.5 && si >= 0) {
          prompt = { si, i };
          const at = game.autoTalk && i === 0 && game.autoTalk.si === si;
          const pressed = players[i].pressed.confirm || (!game.twoP && players[1].pressed.confirm) || at;
          if (at) game.autoTalk = null;
          if (pressed) {
            if (si <= next) { openEncounter(si); prompt = null; break; }
            else { sfx.bad(); toast(`${ENCOUNTERS[si].npc} : mon problème est un peu difficile, aide d’abord les habitants d’avant !`); }
          }
        }
      }
      // 车站 / 潜水艇 / 电梯
      if (!prompt) for (let i = 0; i < (game.twoP ? 2 : 1); i++) {
        const [o, dist] = nearestPortal(ducks[i]);
        if (o && dist < 6) {
          prompt = { portal: o, i };
          const at = game.autoTalk && i === 0 && game.autoTalk.portal === o;
          const pressed = players[i].pressed.confirm || (!game.twoP && players[1].pressed.confirm) || at;
          if (at) game.autoTalk = null;
          if (pressed) {
            if (game.solved >= o.unlock) { travel(o); prompt = null; }
            else { sfx.bad(); toast(o.to === 'forest' ? 'Le train partira quand tu auras aidé tous les habitants de la ville !' : o.to === 'ocean' ? 'Le sous-marin attend : aide d’abord tous les habitants de la forêt !' : 'La bulle-ascenseur s’ouvrira quand tu auras aidé tous les habitants de la mer !'); }
          }
          break;
        }
      }
      if (players.some((p) => p.pressed.book)) openBook();
    }
    if (game.autoTalk && (game.autoTalk.age = (game.autoTalk.age || 0) + dt) > 0.5) game.autoTalk = null;
    const parle = () => { touchState.pressed.confirm = true; };
    if (prompt && prompt.portal) { const o = prompt.portal, ok = game.solved >= o.unlock; RP.action({ touche: ok ? 'agir' : null, txt: ok ? `${esc(o.label)} : partir` : `🔒 ${esc(o.label)} : aide d’abord les habitants d’ici`, fait: parle }); }
    else if (prompt) { const e = ENCOUNTERS[prompt.si]; RP.action({ touche: prompt.si > next ? null : 'agir', txt: prompt.si < next ? `Rejouer avec ${esc(e.npc)}` : prompt.si === next ? `Aider ${esc(e.npc)}` : `${esc(e.npc)} : reviens me voir plus tard !`, fait: parle }); }
    else RP.action(null);

    // 标记
    const nearDuck = (a) => (!game.twoP || ducks[0].pos.distanceToSquared(a) < ducks[1].pos.distanceToSquared(a) ? ducks[0].pos : ducks[1].pos);
    S.forEach((s, i) => {
      s.marker.visible = i === next || (i < next && s.st.world === game.world && s.anchor.distanceTo(ducks[0].pos) < 45);
      s.marker.material.map = i < next ? texDone : texBang;
      s.marker.position.set(s.anchor.x, 5.6 + Math.sin(t * 3 + i) * 0.3, s.anchor.z);
      if (s.npc.userData.tick) s.npc.userData.tick(dt, t + i, i === next, { duck: nearDuck(s.anchor), cam: camera.position.distanceTo(s.npc.position), solved: (i < next && t % 20 < 4 + (i % 3)) || BA.joie(s.anchor) });
    });
    const gt = guideTarget(next); let cible = null;
    if (gt) {
      const a = gt;
      beam.visible = true; beam.position.set(a.x, 30, a.z); beam.material.opacity = 0.13 + Math.sin(t * 3) * 0.06;
      const e = ENCOUNTERS[next], portal = a !== S[next].anchor; cible = portal ? { x: a.x, z: a.z, ic: '🌀', nom: `Portail vers ${WORLDS[S[next].st.world].name}` } : { x: a.x, z: a.z, ic: e.icon, nom: e.title, r: 7 };
    } else beam.visible = false;
    RP.maj(dt, { de: ducks[0].pos, cap: ducks[0].facing, but: cible, joue: st === 'play' });

    // 名字标签
    for (let i = 0; i < 2; i++) {
      v3.copy(ducks[i].pos); v3.y += 5.7 + ducks[i].y; v3.project(camera);
      const el = $('tag' + (i + 1));
      el.style.left = ((v3.x + 1) / 2 * innerWidth) + 'px'; el.style.top = ((1 - v3.y) / 2 * innerHeight) + 'px';
      el.textContent = i === 0 ? (game.twoP ? 'J1 Bleuet' : 'Bleuet') : (game.twoP ? 'J2 Citron' : 'Citron 🤖');
    }

    if (st === 'ending' || fireworkT > 0) {
      fireworkT -= dt;
      if (Math.random() < dt * 3) { const p = S[NE - 1].anchor.clone(); p.x += (Math.random() - 0.5) * 30; p.z += (Math.random() - 0.5) * 20; p.y = 10 + Math.random() * 10; burst(p, 60, 10); if (Math.random() < 0.5) sfx.good(); }
    }
    BA.maj(dt, game.world, st === 'play' || st === 'ending');
    // 走路的小脚步声
    ducks.forEach((d, i) => { if (d.speed > 3 && d.onGround && Math.sin(d.walk) * Math.sin(d.walk - dt * 8) < 0) sfx.step(); });
    if (game.camShot) { camera.position.copy(game.camShot.p); camera.lookAt(game.camShot.l); } else updateCamera(dt);
    updateSun(ducks[0].pos); if (game.camShot) U.uHero.value.y = -999;
    if ((hudT += dt) > 0.25) { hudT = 0; updateHUD(); }
  }
  updateConfetti(dt);
  S.forEach((s) => { const d = Math.hypot(s.anchor.x - camera.position.x, s.anchor.z - camera.position.z); s.npc.visible = d < 85; s.props.visible = d < 125; });
  updateFlora(camera); grass.update(camera, ducks);
  if (muet) return;
  if (game.state !== 'panel') { R.render(); frameN = 0; } else if (++frameN < 3 || !(frameN % 90)) R.render(); // pendant un défi, toute la puissance va à la table 3D
};

let frameN = 0;
// 开始
Promise.resolve(initKeyLabels()).catch(() => {});
renderMenu();
$('menu').classList.add('show');
// 第一次打开游戏：先显示手柄连接向导（?nopads 跳过，测试用）
initTouch();
if (!IS_TOUCH && !settings.padGuideSeen && !new URLSearchParams(location.search).has('nopads')) openPadGuide();
if (IS_TOUCH) {
  const go = (id) => () => $(id).click(), next = () => ENCOUNTERS[game.solved];
  cleanScreen({
    title: () => `⭐ ${game.solved} / ${NE} · 🦆 ${BA.combien(game.world).join(' / ')}${next() ? ' · Prochain : ' + next().icon + ' ' + next().title : ''}`,
    items: () => [['🧭 GPS', () => RP.carte(true)], ['📒 Carnet', go('btnBook')], [$('btnQ').textContent.replace('✨', '✨ Image :'), go('btnQ'), true], [$('btnVoice').textContent, go('btnVoice'), true], [settings.sound ? '🔊 Son ✓' : '🔈 Son ✗', go('btnSound'), true], ['❓ Commandes', () => RP.aide(true)], ...(document.fullscreenEnabled ? [['⛶ Plein écran', pleinEcran]] : []), ['🏠 Choisir un autre jeu', () => { location.href = './'; }]],
    map: () => null,
  });
}
updateHUD();
$('loading').remove();
if (new URLSearchParams(location.search).has('go')) chooseMenu('1p'); // venu de la page d’accueil : on joue tout de suite
frame();
