// Les habitants : sculptés par tools/monde/animaux.py (un fichier par monde), animés ici.
// Chaque animal : corps, tête (+ paupières), deux bras (le même morceau en miroir), queue.
import * as THREE from 'three';
import { GLTFLoader } from '../lib/addons/loaders/GLTFLoader.js';
import { addMats } from './gfx/flora.js';
import { BASE, share } from './gfx/shared.js';

const KIT = {}, waiting = {};
const FILES = ['ville', 'foret', 'mer'];
// la ville d’abord ; la forêt et la mer arrivent pendant qu’on joue
export async function loadHabitants() {
  const L = new GLTFLoader();
  const one = async (f) => { const g = await L.loadAsync(`${BASE}habitants_${f}.glb`); for (const n of g.scene.children) { const k = n.userData.name || n.name; KIT[k] = n; (waiting[k] || []).forEach((fn) => fn(n)); delete waiting[k]; } };
  await one(FILES[0]);
  FILES.slice(1).reduce((p, f) => p.then(() => one(f)), Promise.resolve()).catch((e) => console.error('habitants', e));
}

// ---------- matières ----------
const local = (sh, extra = '') => { // position dans l’animal, en unités du jeu, pour les motifs de poil et de tissu
  share(sh);
  sh.vertexShader = 'varying vec3 vObj;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\n 
#ifdef USE_BATCHING
 float objS = length(batchingMatrix[0].xyz);
#else
 float objS = length(modelMatrix[0].xyz);
#endif
 vObj = position * objS;\n${extra}`);
  sh.fragmentShader = 'varying vec3 vObj;\nfloat h31(vec3 p){ p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }\n' + sh.fragmentShader;
};
const halo = (k) => `#include <opaque_fragment>\n{ float rim = pow(1. - max(dot(normalize(vViewPosition), normal), 0.), 2.6); gl_FragColor.rgb *= 1. + rim * ${k}; }`;
const std = (o, edit) => { const m = new THREE.MeshStandardMaterial({ vertexColors: true, ...o }); m.onBeforeCompile = edit; m.customProgramCacheKey = () => edit.name; return m; };
function poil(sh) { local(sh); sh.fragmentShader = sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
  { vec3 q = vObj * vec3(46., 15., 46.); q.xz += sin(vObj.y * 9. + vObj.zx * 7.) * 1.2; float a = h31(floor(q)), b = h31(floor(q * 2.1 + 7.)); float d = smoothstep(26., 7., length(vViewPosition)); diffuseColor.rgb *= 1. + ((a - .5) * .16 + (b - .5) * .14) * d; }`).replace('#include <opaque_fragment>', halo('1.1')); }
function tissu(sh) { local(sh); sh.fragmentShader = sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
  { float d = smoothstep(22., 6., length(vViewPosition)); vec2 w = vec2(sin((vObj.x + vObj.z) * 190.), sin(vObj.y * 190.)); diffuseColor.rgb *= 1. + w.x * w.y * .1 * d; }`).replace('#include <opaque_fragment>', halo('.45')); }
function lisse(sh) { share(sh); }
poil.fusion = tissu.fusion = lisse.fusion = true; // peuvent être dessinés ensemble (gfx/fusion.js)
const COUCHES = 8, LONG = 0.075;
function duvet(sh) { // poils courts : des couches fines de plus en plus trouées
  local(sh, ` float lay = (float(gl_InstanceID) + 1.) / ${COUCHES}.; vLay = lay; transformed += (normal * lay + vec3(0., -.55, 0.) * lay * lay) * ${LONG} / objS;`);
  sh.vertexShader = 'varying float vLay;\n' + sh.vertexShader;
  sh.fragmentShader = 'varying float vLay;\n' + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
  { vec3 q = vObj * 30.; vec3 c = floor(q), f = fract(q) - .5; float r = h31(c); vec3 o = vec3(r, h31(c + 5.), h31(c + 9.)) - .5; float l = .35 + .65 * h31(c + 3.);
    if (vLay > l || length(f - o * .45) > .52 * (1.08 - vLay / l)) discard; diffuseColor.rgb *= .8 + .42 * vLay; }`);
}
const M = {
  poil: std({ roughness: 0.92 }, poil), tissu: std({ roughness: 0.88 }, tissu), peau: std({ roughness: 0.46 }, lisse), verni: std({ roughness: 0.16 }, lisse),
  eclat: new THREE.MeshBasicMaterial({ color: 0xffffff }), aile: std({ roughness: 0.2, transparent: true, opacity: 0.5, depthWrite: false, side: THREE.DoubleSide }, lisse),
};
const DUVET = new THREE.MeshLambertMaterial({ vertexColors: true }); DUVET.onBeforeCompile = duvet; DUVET.customProgramCacheKey = () => 'duvet';
addMats({ poil: () => M.poil, tissu: () => M.tissu, peau: () => M.peau, verni: () => M.verni }); // aussi pour les animaux du décor (faune.py)
let furOn = true;
export const setHabitantsQuality = (q) => { furOn = q === 'high'; };
const ID = new THREE.Matrix4();

function dress(node, P) {
  const c = node.clone(true), list = []; c.traverse((o) => { if (o.isMesh) list.push(o); });
  const habit = list.some((o) => o.material.name === 'tissu') && (node.userData.name || node.name) !== 'tete'; // sous les habits, pas de duvet
  for (const o of list) {
    const n = o.material.name; o.material = M[n] || M.peau; o.castShadow = n !== 'eclat' && n !== 'aile'; o.receiveShadow = true;
    if (n !== 'poil' || habit || o.geometry.index.count < 900) continue;
    const f = new THREE.InstancedMesh(o.geometry, DUVET, COUCHES); for (let i = 0; i < COUCHES; i++) f.setMatrixAt(i, ID);
    f.receiveShadow = true; f.visible = false; f.frustumCulled = false; o.add(f); P.fur.push(f);
  }
  return c;
}
const TAILLE = { squirrel: 0.92, squirrel2: 0.92, hedgehog: 0.92, mole: 0.9, elephant: 1.1, whale: 1.08, shrimp: 0.95, bee: 0.88 };

export function makeNPC(kind) {
  const g = new THREE.Group(), root = new THREE.Group(), body = new THREE.Group(); g.add(root); root.add(body); body.scale.setScalar(TAILLE[kind] || 1);
  const P = { root, head: new THREE.Group(), arms: [new THREE.Group(), new THREE.Group()], lids: null, tail: null, fur: [] };
  body.add(P.head, ...P.arms);
  const fill = (src) => {
    for (const n of src.children) {
      const k = (n.userData.name || n.name), c = dress(n, P);
      if (k === 'tete') { P.head.position.copy(c.position); c.position.set(0, 0, 0); P.head.add(c); c.children.forEach((o) => { if ((o.userData.name || o.name) === 'paup') P.lids = o; }); }
      else if (k === 'bras') for (const s of [-1, 1]) { const a = P.arms[s < 0 ? 0 : 1], q = s < 0 ? dress(n, P) : c; a.position.copy(n.position); a.position.x *= s; q.position.set(0, 0, 0); if (s < 0) { const m = new THREE.Group(); m.scale.x = -1; m.add(q); a.add(m); } else a.add(q); }
      else { body.add(c); if (k === 'queue') P.tail = c; }
    }
  };
  if (KIT[kind]) fill(KIT[kind]); else (waiting[kind] ||= []).push(fill);
  g.userData.head = P.head;
  // 居民动画：呼吸、看向小鸭、轮流做小动作（挥手、挠头、伸懒腰、跳一跳），解决后欢呼
  const { head, arms } = P; let lookY = 0, act = 0, actT = 3 + Math.random() * 4, actKind = 0, furry = false; const seed = Math.random() * 4;
  const wp = new THREE.Vector3();
  g.userData.tick = (dt, t, isNext, ctx = {}) => {
    const breathe = Math.sin(t * 2.2);
    root.scale.set(1 + breathe * 0.008, 1 + breathe * 0.018, 1 + breathe * 0.008);
    // 看向最近的小鸭
    let want = Math.sin(t * 0.5) * 0.35;
    if (ctx.duck) {
      g.getWorldPosition(wp);
      const dx = ctx.duck.x - wp.x, dz = ctx.duck.z - wp.z;
      if (dx * dx + dz * dz < 144) {
        let d = Math.atan2(dx, dz) - g.rotation.y;
        while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2;
        want = Math.max(-1.1, Math.min(1.1, d));
      }
    }
    lookY += (want - lookY) * Math.min(1, dt * 4);
    head.rotation.y = lookY * 0.75; root.rotation.y = lookY * 0.2;
    head.rotation.z = Math.sin(t * 1.3) * 0.05;
    head.rotation.x = 0;
    // 小动作
    actT -= dt;
    if (actT <= 0) { act = 1.6; actKind = (actKind + 1 + Math.floor(Math.random() * 3)) % 4; actT = 5 + Math.random() * 6; }
    act = Math.max(0, act - dt);
    const e = act > 0 ? Math.sin((1.6 - act) / 1.6 * Math.PI) : 0;
    let rA = -0.35 + Math.sin(t * 2) * 0.05, lA = 0.35 + Math.sin(t * 2 + 1) * 0.05, hop = 0;
    if (ctx.solved) {
      // 解决后：双手举高庆祝
      const c = Math.sin(t * 6 + 1);
      rA = -2.5 + c * 0.25; lA = 2.5 - c * 0.25; hop = Math.max(0, Math.sin(t * 6)) * 0.12;
    } else if (isNext) {
      rA = -2.4 + Math.sin(t * 9) * 0.35; hop = Math.abs(Math.sin(t * 4)) * 0.18;
    } else if (actKind === 0) { rA = -0.35 - e * 2.0 + Math.sin(t * 10) * 0.3 * e; }
    else if (actKind === 1) { rA = -0.35 - e * 2.6; head.rotation.z += e * 0.25; }
    else if (actKind === 2) { rA = -0.35 - e * 2.3; lA = 0.35 + e * 2.3; root.scale.y += e * 0.05; head.rotation.x = -e * 0.25; }
    else { hop = e * 0.35; }
    arms[1].rotation.z = -rA; arms[0].rotation.z = -lA;
    if (P.tail) P.tail.rotation.y = Math.sin(t * (ctx.solved ? 8 : 3)) * 0.3;
    // 眨眼：眼皮绕眼睛的轴往下转
    const bt = (t + seed) % 4.2, blink = bt < 0.16 ? Math.sin((bt / 0.16) * Math.PI) : 0;
    if (P.lids) P.lids.rotation.x = blink * 1.25 - (ctx.solved ? 0.12 : 0);
    // 近处的居民显示毛发
    const near = furOn && ctx.cam !== undefined && ctx.cam < 17;
    if (near !== furry) { furry = near; for (const f of P.fur) f.visible = near; }
    root.position.y = hop;
  };
  g.scale.setScalar(1.18);
  return g;
}
