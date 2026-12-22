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
import { IS_TOUCH, initTouch, touchFrame } from './touch.js';
import { loadCreatures, addWildlife } from './creatures.js';
import { Renderer } from './render.js';
import { U } from './gfx/shared.js';
import { Grass } from './gfx/land.js';
import { loadHabitants, setHabitantsQuality } from './npc.js';
import { loadKit, updateFlora, setFloraQuality } from './gfx/flora.js';
import { WORLDS, worldAt } from './worlds.js';
import { keyBar, guideArrow, cleanScreen } from '../demo/camctl.js';

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// ---------- 渲染器 / 场景 ----------
const scene = new THREE.Scene();
scene.fog = new THREE.Fog(0xc9dbe6, 140, 520);
const camera = new THREE.PerspectiveCamera(50, innerWidth / innerHeight, 0.3, 2600);
let guide = null; // flèche-guide (étiquette + distance + flèche au bord de l'écran)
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
  forest: { fog: 0x9cc0a8, fogSun: 0xffe9a8, fogP: [0.0075, 0.02, 14, 0.94], hemi: [0xe0f2d8, 0x3d5c2a, 0.2], sun: [0xffe2a6, 4.0], env: 0.72, exp: 0.98, ground: 0x4a6a2c, rays: 0.75, sky: 0.9 },
  ocean: { fog: 0x0f6f9c, fogSun: 0x38b6cf, fogP: [0.021, 0.004, 5, 1], hemi: [0x7fdcff, 0x1d5566, 1.35], sun: [0xb8f0ff, 2.3], env: 0.35, exp: 1.0, ground: 0x2a6a7a, rays: 0, sky: 0, bg: 0x0f6f9c, caust: 0.55 },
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
  ducks.forEach((d) => d.setUnderwater && d.setUnderwater(w === 'ocean'));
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
    setEnv(portal.to, true); updateCamera(0, true);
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
function blocked(x, z) {
  const wn = worldAt(x), w = WORLDS[wn];
  if (Math.abs(x - w.cx) > w.half || Math.abs(z - w.cz) > w.half) return true;
  if (wn === 'city' && isWater(x, z)) return true;
  if (W.lands[wn].at(x, z) > 9) return true; // trop raide : la montagne
  for (const c of W.colliders) { const dx = x - c.x, dz = z - c.z; if (dx * dx + dz * dz < (c.r + 0.8) ** 2) return true; }
  return false;
}
function tryMove(duck, dx, dz) {
  const x = duck.pos.x, z = duck.pos.z;
  // 双人时不能离得太远
  if (game.twoP) {
    const other = ducks[duck === ducks[0] ? 1 : 0];
    const nd = Math.hypot(x + dx - other.pos.x, z + dz - other.pos.z), od = Math.hypot(x - other.pos.x, z - other.pos.z);
    if (nd > 30 && nd > od) { $('leash').classList.add('show'); clearTimeout(tryMove.t); tryMove.t = setTimeout(() => $('leash').classList.remove('show'), 1200); return; }
  }
  if (!blocked(x + dx, z + dz)) { duck.pos.x += dx; duck.pos.z += dz; return; }
  if (!blocked(x + dx, z)) { duck.pos.x += dx; return; }
  if (!blocked(x, z + dz)) { duck.pos.z += dz; }
}

// ---------- 镜头 ----------
const camTarget = new THREE.Vector3();
let camDist = 26;
game.camYaw = 0; game.zoom = 1;
// 鼠标拖动转镜头、滚轮缩放
{
  let drag = null;
  const cv = $('view');
  cv.addEventListener('pointerdown', (e) => { if (drag) { drag.multi = true; drag = null; return; } drag = { x: e.clientX, x0: e.clientX, y0: e.clientY, t0: performance.now(), id: e.pointerId }; cv.setPointerCapture(e.pointerId); });
  cv.addEventListener('pointermove', (e) => { if (drag && e.pointerId === drag.id && game.state !== 'menu') { game.camYaw -= (e.clientX - drag.x) * 0.006; game.camHold = 2.5; game.pitch = Math.min(1.25, Math.max(0.06, game.pitch + (e.clientY - (drag.y ?? drag.y0)) * 0.004)); drag.x = e.clientX; drag.y = e.clientY; } });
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
const _want = new THREE.Vector3();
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
const arrow = new THREE.Group();
{
  const shape = new THREE.Shape(); shape.moveTo(0, 1.6); shape.lineTo(1.1, 0); shape.lineTo(0.4, 0); shape.lineTo(0.4, -1.2); shape.lineTo(-0.4, -1.2); shape.lineTo(-0.4, 0); shape.lineTo(-1.1, 0); shape.closePath();
  const am = new THREE.Mesh(new THREE.ShapeGeometry(shape), new THREE.MeshBasicMaterial({ color: 0xffd23f, transparent: true, opacity: 0.9, side: THREE.DoubleSide, depthWrite: false }));
  am.rotation.x = -Math.PI / 2; am.position.y = 0.15; arrow.add(am); scene.add(arrow);
}

// ---------- 庆祝的彩纸 ----------
const confetti = [];
const confGeo = new THREE.PlaneGeometry(0.35, 0.22);
function burst(pos, n = 90, up = 14) {
  const cols = [0xff6b6b, 0xffd23f, 0x4d96ff, 0x5cc96b, 0xb36bff, 0xffffff];
  for (let i = 0; i < n; i++) {
    const m = new THREE.Mesh(confGeo, new THREE.MeshBasicMaterial({ color: cols[i % cols.length], side: THREE.DoubleSide, transparent: true }));
    m.position.copy(pos); m.position.y += 2;
    const a = Math.random() * Math.PI * 2, s = 3 + Math.random() * 6;
    m.userData = { v: new THREE.Vector3(Math.cos(a) * s, up * (0.6 + Math.random() * 0.6), Math.sin(a) * s), life: 2.5 + Math.random(), spin: new THREE.Vector3(Math.random() * 8, Math.random() * 8, 0) };
    scene.add(m); confetti.push(m);
  }
}
function updateConfetti(dt) {
  for (let i = confetti.length - 1; i >= 0; i--) {
    const m = confetti[i], u = m.userData;
    u.v.y -= 14 * dt; u.v.multiplyScalar(1 - dt * 0.8);
    m.position.addScaledVector(u.v, dt); m.rotation.x += u.spin.x * dt; m.rotation.y += u.spin.y * dt;
    u.life -= dt; m.material.opacity = Math.min(1, u.life);
    if (u.life <= 0 || m.position.y < 0) { scene.remove(m); m.material.dispose(); confetti.splice(i, 1); }
  }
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
    burst(S[i].anchor);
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
  $('pbar').style.width = (game.solved / NE * 100) + '%';
  const next = ENCOUNTERS[game.solved];
  $('quest').title = next ? next.tech : '';
  $('quest').innerHTML = next ? `<span class="qi">${next.icon}</span> Prochaine étape : <b>${esc(next.title)}</b>` : '🎉 Vous avez sauvé toute la ville !';
  $('padinfo').textContent = padCount ? `🎮 ${padCount} manette(s) connectée(s)` : IS_TOUCH ? '👆 Mode tactile' : '🖱 Souris ou ⌨ clavier (une manette ? branche-la et appuie sur un bouton)';
  $('btnSound').textContent = settings.sound ? '🔊' : '🔈';
  $('btnVoice').textContent = settings.voice ? '🗣 Voix ✓' : '🗣 Voix ✗';
  $('btnQ').textContent = '✨ ' + { high: 'Haute', medium: 'Moyenne', low: 'Basse' }[R.quality];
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
  applySolvedVisuals(game.solved, true);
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

$('btnBook').addEventListener('click', () => (game.state === 'book' ? closeBook() : game.state === 'play' && openBook()));
$('bookClose').addEventListener('click', closeBook);
$('btnSound').addEventListener('click', () => { settings.sound = !settings.sound; saveSettings(); updateHUD(); });
$('btnVoice').addEventListener('click', () => { settings.voice = !settings.voice; saveSettings(); if (!settings.voice) stopSay(); updateHUD(); });
$('btnQ').addEventListener('click', () => { const order = ['high', 'medium', 'low']; const q = order[(order.indexOf(R.quality) + 1) % 3]; R.setQuality(q); settings.quality = q; saveSettings(); updateHUD(); });
function toggleHelp(force) {
  const d = $('helpDrawer'); const open = force === undefined ? !d.classList.contains('open') : force;
  d.classList.toggle('open', open); $('helpTab').style.display = open ? 'none' : '';
  sfx[open ? 'open' : 'close']();
}
$('btnHelp').addEventListener('click', () => toggleHelp());
$('helpTab').addEventListener('click', () => toggleHelp());
$('helpClose').addEventListener('click', () => toggleHelp(false));
// 手柄连接向导
const padGuide = createPadGuide({ sfx, onClose: () => { game.state = game.prevPadState || 'menu'; settings.padGuideSeen = true; saveSettings(); } });
function openPadGuide() { if (game.state === 'pads' || game.state === 'panel') return; game.prevPadState = game.state === 'panel' ? 'play' : game.state; game.state = 'pads'; padGuide.show(); }
game.openPadGuide = openPadGuide; game.toggleHelp = toggleHelp;
$('btnPad').addEventListener('click', openPadGuide);
$('btnFull').addEventListener('click', () => { try { document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen().catch(() => {}); } catch (e) { /* ignore */ } });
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
  requestAnimationFrame(frame);
  timer.update(); const dt = Math.min(0.05, timer.getDelta());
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
  R.saturation += ((1.06 + prog * 0.12) - R.saturation) * Math.min(1, dt);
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
      game.camYaw -= rot * dt * 1.8; if (rot) game.camHold = 1.5;
      if (zm) game.zoom = Math.min(1.7, Math.max(0.45, game.zoom * (1 + zm * dt * 0.9)));
    }
    if (players.some((p) => p.pressed.help) && st !== 'panel' && st !== 'pads') toggleHelp();
    if (st === 'play' && $('helpDrawer').classList.contains('open') && players.some((p) => p.pressed.back)) toggleHelp(false);
    // 鸭子移动
    const canMove = st === 'play' || st === 'ending';
    const leader = ducks[0];
    for (let i = 0; i < 2; i++) {
      const d = ducks[i];
      let mx = 0, mz = 0;
      if (canMove && (i === 0 || game.twoP)) {
        const p = players[i];
        mx = p.x; mz = p.y;
        if (p.pressed.jump && d.jump()) sfx.jump();
        if (!game.twoP && i === 0) { const p2 = players[1]; if (!mx && !mz) { mx = p2.x; mz = p2.y; } if (p2.pressed.jump && d.jump()) sfx.jump(); }
      } else if (canMove && i === 1 && !game.twoP) {
        // 单人模式：小黄由电脑控制，跟在小蓝身后
        const fx = Math.sin(leader.facing), fz = Math.cos(leader.facing);
        const gx = leader.pos.x - fx * 3 + fz * 2.2, gz = leader.pos.z - fz * 3 - fx * 2.2;
        const dx = gx - d.pos.x, dz = gz - d.pos.z, dist = Math.hypot(dx, dz);
        if (dist > 35) { d.pos.set(leader.pos.x - fx * 2, 0, leader.pos.z - fz * 2); }
        else if (dist > 1.2) { const s = Math.min(1, (dist - 1) / 3); mx = dx / dist * s; mz = dz / dist * s; }
        if (leader.vy > 5 && d.onGround && Math.random() < 0.05) d.jump();
      }
      if (i === 0 || game.twoP) { const cy = game.camYaw, c = Math.cos(cy), sn = Math.sin(cy); const wx = mx * c + mz * sn, wz = -mx * sn + mz * c; mx = wx; mz = wz; }
      if (i === 0) {
        const wt = game.walkTo;
        if (wt && (mx || mz || !canMove)) { game.walkTo = null; walkRing.visible = false; }
        else if (wt) {
          const dx = wt.x - d.pos.x, dz = wt.z - d.pos.z, dist = Math.hypot(dx, dz);
          const stop = wt.si !== undefined ? 6.5 : wt.portal ? 5 : 0.8;
          wt.t += dt; if (dist < wt.best - 0.3) { wt.best = dist; wt.stuck = 0; } else wt.stuck += dt;
          if (dist < stop) { if (wt.si !== undefined || wt.portal) game.autoTalk = wt; game.walkTo = null; walkRing.visible = false; }
          else if (wt.stuck > 1.2 || wt.t > 40) { game.walkTo = null; walkRing.visible = false; }
          else { const sp = Math.min(1, dist / 2 + 0.35); mx = dx / dist * sp; mz = dz / dist * sp; walkRing.scale.setScalar(1 + Math.sin(t * 6) * 0.12); }
        }
      }
      d.update(dt, mx, mz, t, tryMove);
      d.ground += (W.heightAt(d.pos.x, d.pos.z) - d.ground) * Math.min(1, dt * 14); d.pos.y = d.ground;
    }

    // la caméra se replace doucement derrière le caneton quand il marche (sauf si on vient de la tourner)
    game.camHold = Math.max(0, (game.camHold || 0) - dt);
    if (st === 'play' && !game.camHold && ducks[0].speed > 2) { const df = ducks[0].facing + Math.PI - game.camYaw; game.camYaw += Math.sin(df) * Math.min(1, ducks[0].speed / 9) * dt * 1.15; }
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
    const pe = $('prompt');
    if (prompt && prompt.portal) {
      const o = prompt.portal; v3.copy(o.pos); v3.y = 4; v3.project(camera);
      const key = players[prompt.i].usingPad ? 'Ⓐ' : (prompt.i === 0 ? (IS_TOUCH ? '💬' : 'E') : 'Enter');
      pe.style.left = Math.max(150, Math.min(innerWidth - 150, (v3.x + 1) / 2 * innerWidth)) + 'px'; pe.style.top = Math.max(IS_TOUCH ? 150 : 120, (1 - v3.y) / 2 * innerHeight) + 'px';
      pe.innerHTML = game.solved >= o.unlock ? `${esc(o.label)}<br><small>${prompt.i === 0 && !players[0].usingPad ? (IS_TOUCH ? 'Touche ici ou 💬 pour partir' : `Clique ici ou appuie sur <kbd>${key}</kbd> pour partir`) : `Appuie sur <kbd>${key}</kbd> pour partir`}</small>` : `${esc(o.label)}<br><small>🔒 Pas encore : aide d’abord les habitants d’ici</small>`;
      pe.classList.add('show'); pe.style.top = Math.max(pe.offsetHeight * 1.1 + (innerWidth <= 600 ? 105 : IS_TOUCH ? 50 : 70), parseFloat(pe.style.top)) + 'px';
    } else if (prompt) {
      const s = S[prompt.si], e = ENCOUNTERS[prompt.si];
      v3.copy(s.anchor); v3.y = 4.5; v3.project(camera);
      pe.style.left = Math.max(150, Math.min(innerWidth - 150, (v3.x + 1) / 2 * innerWidth)) + 'px'; pe.style.top = Math.max(IS_TOUCH ? 150 : 120, (1 - v3.y) / 2 * innerHeight) + 'px';
      const key = players[prompt.i].usingPad ? 'Ⓐ' : (prompt.i === 0 ? (IS_TOUCH ? '💬' : 'E') : 'Enter');
      pe.innerHTML = prompt.si < next ? `${esc(e.npc)} : merci beaucoup !<br><small>${prompt.i === 0 && !players[0].usingPad ? (IS_TOUCH ? 'Touche ici pour rejouer' : `Clique ici ou appuie sur ${key} pour rejouer`) : `Appuie sur ${key} pour rejouer`}</small>` : prompt.si === next ? `${e.icon} <b>${esc(e.npc)}</b> : ${esc(e.title)}${/[?!]$/.test(e.title) ? '' : ' ?'}<br><small>${prompt.i === 0 && !players[0].usingPad ? (IS_TOUCH ? 'Touche ici ou 💬 pour aider' : `Clique ici ou appuie sur <kbd>${key}</kbd> pour aider`) : `Appuie sur <kbd>${key}</kbd> pour aider`}</small>` : `${esc(e.npc)} : reviens me voir plus tard !`;
      pe.classList.add('show'); pe.style.top = Math.max(pe.offsetHeight * 1.1 + (innerWidth <= 600 ? 105 : IS_TOUCH ? 50 : 70), parseFloat(pe.style.top)) + 'px';
    } else pe.classList.remove('show');

    // 标记
    const nearDuck = (a) => (!game.twoP || ducks[0].pos.distanceToSquared(a) < ducks[1].pos.distanceToSquared(a) ? ducks[0].pos : ducks[1].pos);
    S.forEach((s, i) => {
      s.marker.visible = i <= next;
      s.marker.material.map = i < next ? texDone : texBang;
      s.marker.position.set(s.anchor.x, 5.6 + Math.sin(t * 3 + i) * 0.3, s.anchor.z);
      if (s.npc.userData.tick) s.npc.userData.tick(dt, t + i, i === next, { duck: nearDuck(s.anchor), cam: camera.position.distanceTo(s.npc.position), solved: i < next && t % 20 < 4 + (i % 3) });
    });
    const gt = guideTarget(next);
    if (gt) {
      const a = gt;
      beam.visible = true; beam.position.set(a.x, 30, a.z); beam.material.opacity = 0.13 + Math.sin(t * 3) * 0.06;
      const ref = game.twoP ? { x: (ducks[0].pos.x + ducks[1].pos.x) / 2, z: (ducks[0].pos.z + ducks[1].pos.z) / 2 } : ducks[0].pos;
      const dx = a.x - ref.x, dz = a.z - ref.z, dist = Math.hypot(dx, dz);
      arrow.visible = dist > 12 && st === 'play';
      beam.visible = true;
      arrow.position.set(ref.x + dx / dist * 4, 0, ref.z + dz / dist * 4);
      arrow.rotation.y = Math.atan2(dx, dz);
      arrow.children[0].material.opacity = 0.6 + Math.sin(t * 5) * 0.3;
      if (guide) {
        const e = ENCOUNTERS[next], portal = a !== S[next].anchor;
        guide.update(ref, { pos: a, label: portal ? `🌀 Portail vers ${WORLDS[S[next].st.world].name}` : `${e.icon} ${e.title}` }, dt, { hidden: st !== 'play' });
      }
    } else { beam.visible = false; arrow.visible = false; if (guide) guide.update(ducks[0].pos, null, dt); }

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
    // 走路的小脚步声
    ducks.forEach((d, i) => { if (d.speed > 3 && d.onGround && Math.sin(d.walk) * Math.sin(d.walk - dt * 8) < 0) sfx.step(); });
    if (game.camShot) { camera.position.copy(game.camShot.p); camera.lookAt(game.camShot.l); } else updateCamera(dt);
    updateSun(ducks[0].pos); U.uHero.value.set(ducks[0].pos.x, ducks[0].pos.y + 2.4, ducks[0].pos.z); if (game.camShot) U.uHero.value.y = -999;
    if ((hudT += dt) > 0.25) { hudT = 0; drawMinimap(); updateHUD(); }
  }
  updateConfetti(dt);
  S.forEach((s) => { const d = Math.hypot(s.anchor.x - camera.position.x, s.anchor.z - camera.position.z); s.npc.visible = d < 85; s.props.visible = d < 125; });
  updateFlora(camera); grass.update(camera, ducks);
  if (game.state !== 'panel') { R.render(); frameN = 0; } else if (++frameN < 3 || !(frameN % 90)) R.render(); // pendant un défi, toute la puissance va à la table 3D
}

let frameN = 0;
// ---------- 小地图 ----------
const mm = $('minimap'), mctx = mm.getContext('2d');
function drawMinimap() {
  const wn = game.world, Wd = WORLDS[wn];
  const w = mm.width, h = mm.height, s = w / (Wd.half * 2 - 25);
  const X = (x) => (x - Wd.cx + Wd.half - 15) * s, Y = (z) => (z - Wd.cz + Wd.half - 5) * s;
  mctx.clearRect(0, 0, w, h);
  mctx.fillStyle = { city: '#9fd77ccc', forest: '#5f9e4acc', ocean: '#3a8fc0cc' }[wn]; mctx.beginPath(); mctx.roundRect(0, 0, w, h, 14); mctx.fill();
  if (wn === 'city') {
    mctx.fillStyle = '#4fb8ee'; mctx.fillRect(X(-12), Y(-180), X(175) - X(-12), Y(-62) - Y(-180));
    mctx.strokeStyle = '#4fb8ee'; mctx.lineWidth = 12 * s; mctx.beginPath();
    for (let z = 150; z >= -64; z -= 4) { const x = 5 + 6 * Math.sin(z / 28); z === 150 ? mctx.moveTo(X(x), Y(z)) : mctx.lineTo(X(x), Y(z)); } mctx.stroke();
  } else if (wn === 'forest') { mctx.fillStyle = '#4fb8ee'; mctx.beginPath(); mctx.arc(X(Wd.cx + 88), Y(Wd.cz - 110), 19 * s, 0, 7); mctx.fill(); }
  const road = wn === 'city' ? W.roadPts : W[wn].samples;
  mctx.strokeStyle = '#fff3d6'; mctx.lineWidth = 3; mctx.beginPath();
  road.forEach((p, i) => (i ? mctx.lineTo(X(p.x), Y(p.z)) : mctx.moveTo(X(p.x), Y(p.z)))); mctx.stroke();
  S.forEach((st, i) => {
    if (st.st.world !== wn) return;
    const x = X(st.anchor.x), y = Y(st.anchor.z);
    mctx.beginPath(); mctx.arc(x, y, i === game.solved ? 5 + Math.sin(game.t * 6) * 1.5 : 3.5, 0, Math.PI * 2);
    mctx.fillStyle = i < game.solved ? '#36b37e' : i === game.solved ? '#ff6b3d' : '#8a8a8a'; mctx.fill();
    mctx.strokeStyle = '#fff'; mctx.lineWidth = 1.5; mctx.stroke();
  });
  mctx.font = '13px sans-serif'; mctx.textAlign = 'center'; mctx.textBaseline = 'middle';
  W.portals.forEach((o) => { if (o.world === wn) mctx.fillText({ forest: '🚂', city: o.world === 'forest' ? '🚂' : '🫧', ocean: o.world === 'forest' ? '🚤' : '🫧' }[o.to], X(o.pos.x), Y(o.pos.z)); });
  ducks.forEach((d, i) => { mctx.beginPath(); mctx.arc(X(d.pos.x), Y(d.pos.z), 4.5, 0, Math.PI * 2); mctx.fillStyle = i ? '#ffd23f' : '#2f8cff'; mctx.fill(); mctx.strokeStyle = '#223'; mctx.lineWidth = 1.5; mctx.stroke(); });
  mctx.fillStyle = '#fff'; mctx.font = 'bold 11px sans-serif'; mctx.fillText(Wd.name, w / 2, h - 9);
}

// 开始
Promise.resolve(initKeyLabels()).catch(() => {}).then(() => {
  const k = (c) => `<kbd>${keyLabel(c)}</kbd>`;
  keyBar(IS_TOUCH
    ? '<span>🕹️ joystick : marcher</span><span>☝️ glisser : regarder autour</span><span>🤏 pincer : zoom</span><span>💬 parler</span><span>⛶ plein écran</span>'
    : `<span>${k('KeyW')}${k('KeyS')} avancer / reculer</span><span>${k('KeyA')}${k('KeyD')} gauche / droite</span><span>${k('KeyQ')}${k('KeyR')} ou 🖱️ glisser : regarder à gauche / droite</span><span>${k('KeyZ')}${k('KeyX')} ou molette : zoom</span><span><kbd>Espace</kbd> sauter</span><span><kbd>E</kbd> agir</span><span><kbd>F</kbd> plein écran</span><span><kbd>H</kbd> aide</span>`,
    { parent: $('hud'), btnClass: 'hb' });
  const kt = $('keyToggle'); if (!kt) return; $('hud').insertBefore(kt, $('btnFull')); kt.textContent = '⌨ Touches';
});
guide = guideArrow(THREE, scene, camera, { meshes: false });
addEventListener('keydown', (e) => { if (e.code === 'KeyF' && !e.repeat && !/INPUT|TEXTAREA/.test(document.activeElement?.tagName || '')) $('btnFull').click(); });
renderMenu();
$('menu').classList.add('show');
// 第一次打开游戏：先显示手柄连接向导（?nopads 跳过，测试用）
initTouch();
if (!document.fullscreenEnabled) $('btnFull').style.display = 'none';
if (!IS_TOUCH && !settings.padGuideSeen && !new URLSearchParams(location.search).has('nopads')) openPadGuide();
if (IS_TOUCH) {
  const go = (id) => () => $(id).click(), next = () => ENCOUNTERS[game.solved];
  cleanScreen({
    title: () => `⭐ ${game.solved} / ${NE}${next() ? ' · Prochain : ' + next().icon + ' ' + next().title : ''}`,
    items: () => [['📒 Carnet', go('btnBook')], [$('btnQ').textContent.replace('✨', '✨ Image :'), go('btnQ'), true], [$('btnVoice').textContent, go('btnVoice'), true], [settings.sound ? '🔊 Son ✓' : '🔈 Son ✗', go('btnSound'), true], ['❓ Commandes', go('btnHelp')], ...(document.fullscreenEnabled ? [['⛶ Plein écran', go('btnFull')]] : []), ['🏠 Choisir un autre jeu', () => { location.href = './'; }]],
    map: () => $('minimap'),
  });
}
updateHUD();
$('loading').remove();
if (new URLSearchParams(location.search).has('go')) chooseMenu('1p'); // venu de la page d’accueil : on joue tout de suite
frame();
