// Végétation et décor répétés : chargés du kit Blender, instanciés par cellules (on ne dessine que ce qu’on voit,
// et les objets lointains utilisent leur version légère).
import * as THREE from 'three';
import { GLTFLoader } from '../../lib/addons/loaders/GLTFLoader.js';
import { BASE, U, share, tex, matTex } from './shared.js';

const KIT = {};
export async function loadKit(...files) {
  const L = new GLTFLoader();
  await Promise.all(files.map(async (f) => { const g = await L.loadAsync(`${BASE}${f}.glb`); for (const n of g.scene.children) KIT[n.name] = n; }));
}
export const kit = (name) => KIT[name];

// ---------- matières ----------
const wind = (sh, amp, inst = true) => {
  sh.vertexShader = 'uniform float uTime, uWind; uniform vec3 uSunDir;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
   {
 ${inst ? '#ifdef USE_INSTANCING\n vec2 ip = instanceMatrix[3].xz;\n#else\n vec2 ip = modelMatrix[3].xz;\n#endif' : 'vec2 ip = vec2(0.);'}
     float h = max(position.y, 0.), g = sin(uTime * 1.1 + ip.x * .09 + ip.y * .07) * .6 + sin(uTime * 2.3 + ip.x * .21) * .25;
     transformed.xz += vec2(g, g * .5) * h * h * ${(amp * 0.0022).toFixed(6)} * uWind;
     transformed += vec3(sin(uTime * 3.1 + position.y * 2.1 + position.x * 3. + ip.x), sin(uTime * 2.7 + position.x * 2.3 + ip.y), cos(uTime * 3.3 + position.z * 2.9)) * ${(amp * 0.03).toFixed(4)} * uWind; }`);
};
const MATS = {};
const make = {
  feuille() {
    const m = new THREE.MeshLambertMaterial({ map: tex('feuilles', { wrap: false }), alphaTest: 0.42, side: THREE.DoubleSide, vertexColors: true, alphaToCoverage: true });
    m.onBeforeCompile = (sh) => { share(sh); wind(sh, 1);
      sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>', 'float faceDirection = 1.; vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;')
        .replace('#include <emissivemap_fragment>', `{ float b = pow(max(dot(normalize(vFogW - cameraPosition), uSunDir) * .6 + .4, 0.), 3.); totalEmissiveRadiance += diffuseColor.rgb * vec3(1.15, 1.2, .5) * b * .85 * vColor.g; }`); };
    m.customProgramCacheKey = () => 'feuille'; return m;
  },
  ecorce: () => new THREE.MeshStandardMaterial({ color: 0x8a6c52, roughness: 0.95, vertexColors: true, ...matTex('ecorce', 1, 1.2) }),
  coupe: () => new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9, vertexColors: true }),
  roche: () => new THREE.MeshStandardMaterial({ color: 0xd8d6d0, roughness: 0.92, vertexColors: true, ...matTex('roche', 1, 1.1) }),
  tige: () => new THREE.MeshStandardMaterial({ color: 0x9fb35a, roughness: 0.9, vertexColors: true }),
  massette: () => new THREE.MeshStandardMaterial({ color: 0x5c3820, roughness: 1, vertexColors: true }),
  pied: () => new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.8, vertexColors: true }),
  chapeau: () => new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.45, clearcoat: 0.4, vertexColors: true }),
  corail: () => new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.75, vertexColors: true }),
};
export function addMats(o) { Object.assign(make, o); }
const nomme = (n) => { const m = (make[n] || make.pied)(); m.name = n; return m; };
export const material = (n) => (MATS[n] ||= nomme(n));
// matière d’un objet du kit avec une autre couleur
export function tinted(name, color) { const m = nomme(name); m.color.set(color); return m; }
const TINTED = new Set(['feuille', 'corail', 'chapeau', 'roche']);

// ---------- morceaux d’un objet du kit : [{ geo, mat, matrix }] ----------
const PC = new Map();
export function pieces(name) {
  if (PC.has(name)) return PC.get(name);
  const r = KIT[name], out = []; if (!r) { console.error('kit : objet inconnu', name); return out; }
  r.updateMatrixWorld(true); const inv = r.matrixWorld.clone().invert();
  r.traverse((o) => { if (o.isMesh) { const g = o.geometry, mw = inv.clone().multiply(o.matrixWorld); out.push({ geo: g, mat: o.material.name, matrix: mw }); } });
  PC.set(name, out); return out;
}
// forme d’un objet du kit en nombres simples, pour les décors qui ont leur propre animation
export function plain(name) {
  const o = pieces(name)[0], g = new THREE.BufferGeometry(), v = new THREE.Vector3(), nm = new THREE.Matrix3().getNormalMatrix(o.matrix);
  for (const k of ['position', 'normal', 'color']) { const a = o.geo.attributes[k], f = new Float32Array(a.count * 3); for (let i = 0; i < a.count; i++) { v.fromBufferAttribute(a, i); if (k === 'position') v.applyMatrix4(o.matrix); else if (k === 'normal') v.applyMatrix3(nm).normalize(); v.toArray(f, i * 3); } g.setAttribute(k, new THREE.BufferAttribute(f, 3)); }
  g.setIndex(o.geo.index); return g;
}
// un exemplaire normal (non répété)
export function place(name, parent, x = 0, y = 0, z = 0, { s = 1, ry = 0, mats = {} } = {}) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; g.scale.setScalar(s);
  const src = KIT[name]; if (!src) { console.error('kit : objet inconnu', name); parent.add(g); return g; }
  const c = src.clone(true); c.position.set(0, 0, 0); c.traverse((o) => { if (o.isMesh) { const n = o.material.name; o.material = mats[n] || material(n); o.castShadow = n !== 'verre'; o.receiveShadow = true; } });
  g.add(c); parent.add(g); return g;
}

// petits objets répétés d’un décor, dessinés ensemble : items [{x,y,z,s,sy,ry,c}] ; .set(i, it) déplace un exemplaire
export function batch(name, parent, items, { tint, mats = {}, cast = true } = {}) {
  const g = new THREE.Group(), m = new THREE.Matrix4(), M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), s = new THREE.Vector3(); parent.add(g);
  const L = pieces(name).map((o) => { const im = new THREE.InstancedMesh(o.geo, mats[o.mat] || material(o.mat), items.length); im.castShadow = cast; im.receiveShadow = true; im.userData.mx = o.matrix; if (tint === o.mat) items.forEach((it, i) => im.setColorAt(i, new THREE.Color(it.c))); g.add(im); return im; });
  g.set = (i, it) => { q.setFromEuler(e.set(it.rx || 0, it.ry || 0, it.rz || 0)); const k = it.s ?? 1; m.compose(p.set(it.x, it.y || 0, it.z), q, s.set(k, k * (it.sy ?? 1), k)); for (const im of L) { im.setMatrixAt(i, M.multiplyMatrices(m, im.userData.mx)); im.instanceMatrix.needsUpdate = true; } };
  items.forEach((it, i) => g.set(i, it)); L.forEach((im) => { im.computeBoundingSphere(); im.boundingSphere.radius += 4; });
  return g;
}

const CELL = 36, all = [];
// items : [{ x, y, z, s, ry, c (THREE.Color), sy }]
export function scatter(parent, name, items, { near = 62, far = 420, cast = true, tint = true } = {}) {
  if (!items.length) return;
  const low = KIT[name + '_l'] ? pieces(name + '_l') : null, high = pieces(name), cells = new Map(), m = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), s = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), M = new THREE.Matrix4();
  for (const it of items) { const k = Math.floor(it.x / CELL) + ',' + Math.floor(it.z / CELL); if (!cells.has(k)) cells.set(k, []); cells.get(k).push(it); }
  for (const list of cells.values()) {
    const c = new THREE.Vector3(); list.forEach((i) => c.add(p.set(i.x, i.y || 0, i.z))); c.divideScalar(list.length);
    const build = (pcs, cs) => pcs.map(({ geo, mat, matrix }) => {
      const im = new THREE.InstancedMesh(geo, material(mat), list.length);
      list.forEach((it, i) => { q.setFromAxisAngle(up, it.ry || 0); m.compose(p.set(it.x, it.y || 0, it.z), q, s.set(it.s, it.s * (it.sy || 1), it.s)); im.setMatrixAt(i, M.multiplyMatrices(m, matrix)); const tc = it.cols ? it.cols[mat] : tint && TINTED.has(mat) ? it.c : null; if (tc) im.setColorAt(i, tc); });
      im.castShadow = cs && cast; im.receiveShadow = true; im.computeBoundingSphere(); im.matrixAutoUpdate = false; parent.add(im); return im;
    });
    all.push({ c, hi: build(high, true), lo: low ? build(low, false) : null, near, far, st: -1, parent });
  }
}
let K = 1;
export function setFloraQuality(q) { K = { high: 1, medium: 0.72, low: 0.45 }[q]; }
export function updateFlora(cam) {
  for (const o of all) {
    if (!o.parent.visible) continue;
    const d = Math.hypot(o.c.x - cam.position.x, o.c.z - cam.position.z) - CELL * 0.5, n = o.near * K; const st = d > o.far ? 2 : o.lo && d > n + (o.st === 0 ? 5 : 0) ? 1 : 0;
    if (st === o.st) continue; o.st = st; o.hi.forEach((m) => { m.visible = st === 0; }); if (o.lo) o.lo.forEach((m) => { m.visible = st === 1; });
  }
}
void U;
