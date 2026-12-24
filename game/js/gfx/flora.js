// Végétation et décor répétés : chargés du kit Blender, instanciés par cellules (on ne dessine que ce qu’on voit,
// et les objets lointains utilisent leur version légère).
import * as THREE from 'three';
import { GLTFLoader } from '../../lib/addons/loaders/GLTFLoader.js';
import { BASE, U, share, ombreSommet, tex, matTex } from './shared.js';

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
    m.onBeforeCompile = (sh) => { share(sh); wind(sh, 1); ombreSommet(sh);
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
// ajoute au kit une forme fabriquée ici, pour la semer avec scatter
export function forme(name, geo, mat) { const g = new THREE.Group(); g.name = name; g.add(new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ name: mat }))); KIT[name] = g; PC.delete(name); return g; }
// version légère d’un objet du kit : les points voisins sont réunis dans une grille de n cases (n : finesse)
export function leger(name, n = 10, nom = name + '_l') {
  const g = new THREE.Group(), v = new THREE.Vector3(), nm = new THREE.Matrix3(); g.name = nom;
  for (const o of pieces(name)) {
    const A = o.geo.attributes, P = A.position, ix = o.geo.index, N = ix ? ix.count : P.count, box = new THREE.Box3(), pts = [];
    for (let i = 0; i < P.count; i++) { pts.push(v.fromBufferAttribute(P, i).applyMatrix4(o.matrix).clone()); box.expandByPoint(v); }
    const d = box.getSize(new THREE.Vector3()), c = Math.max(d.x, d.y, d.z) / n, M = new Map(), de = [], S = []; nm.getNormalMatrix(o.matrix);
    pts.forEach((p, i) => { const k = [p.x, p.y, p.z].map((q) => Math.floor(q / c + 0.5)).join(); let j = M.get(k); if (j === undefined) { M.set(k, j = S.length); S.push({ p: new THREE.Vector3(), n: new THREE.Vector3(), c: [0, 0, 0], uv: A.uv ? [A.uv.getX(i), A.uv.getY(i)] : null, q: 0 }); } const s = S[j]; s.p.add(p); s.n.add(v.fromBufferAttribute(A.normal, i).applyMatrix3(nm)); if (A.color) { s.c[0] += A.color.getX(i); s.c[1] += A.color.getY(i); s.c[2] += A.color.getZ(i); } s.q++; de.push(j); });
    const idx = [], vus = new Set(); for (let i = 0; i < N; i += 3) { const [a, b, e] = [0, 1, 2].map((k) => de[ix ? ix.getX(i + k) : i + k]); if (a === b || b === e || a === e) continue; const k = [a, b, e].sort((x, y) => x - y).join(); if (vus.has(k)) continue; vus.add(k); idx.push(a, b, e); }
    const G = new THREE.BufferGeometry(), F = (f, s) => new THREE.Float32BufferAttribute(S.flatMap(f), s); G.setAttribute('position', F((s) => s.p.divideScalar(s.q).toArray(), 3)); G.setAttribute('normal', F((s) => s.n.normalize().toArray(), 3)); if (A.color) G.setAttribute('color', F((s) => s.c.map((x) => x / s.q), 3)); if (A.uv) G.setAttribute('uv', F((s) => s.uv, 2)); G.setIndex(idx);
    g.add(new THREE.Mesh(G, new THREE.MeshBasicMaterial({ name: o.mat })));
  }
  KIT[nom] = g; PC.delete(nom); return g;
}
// un exemplaire normal (non répété)
export function place(name, parent, x = 0, y = 0, z = 0, { s = 1, ry = 0, mats = {} } = {}) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; g.scale.setScalar(s);
  const src = KIT[name]; if (!src) { console.error('kit : objet inconnu', name); parent.add(g); return g; }
  const c = src.clone(true); c.position.set(0, 0, 0); c.traverse((o) => { if (o.isMesh) { const n = o.material.name; o.material = mats[n] || material(n); o.castShadow = n !== 'verre' && n !== 'vitre'; o.receiveShadow = true; } });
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

// Objets répétés sur toute la carte : rangés par carrés de 36 m. À chaque image, seuls les carrés visibles sont recopiés
// dans UNE liste par forme : une seule commande de dessin par forme au lieu d’une par carré.
const CELL = 36, nappes = new Map();
// items : [{ x, y, z, s, ry, c (THREE.Color), sy }]
export function scatter(parent, name, items, { near = 62, far = 420, cast = true, tint = true } = {}) {
  if (!items.length) return;
  const key = [parent.uuid, name, near, far, cast].join(); let N = nappes.get(key);
  if (!N) nappes.set(key, N = { parent, near, far, cast, cells: new Map(), hi: pieces(name), lo: KIT[name + '_l'] ? pieces(name + '_l') : null, H: null, sig: '', total: 0 });
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), s = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), M = new THREE.Matrix4(), blanc = new THREE.Color(1, 1, 1);
  const news = new Map(); for (const it of items) { const k = Math.floor(it.x / CELL) + ',' + Math.floor(it.z / CELL); if (!news.has(k)) news.set(k, []); news.get(k).push(it); }
  N.total += items.length; N.H = null;
  for (const [k, list] of news) {
    const c = N.cells.get(k) || { n: 0, c: new THREE.Vector3(), r: 0, items: [] }; N.cells.set(k, c); c.items.push(...list); c.n = c.items.length;
    c.c.set(0, 0, 0); c.items.forEach((i) => c.c.add(p.set(i.x, i.y || 0, i.z))); c.c.divideScalar(c.n);
    const all = N.lo ? [...N.hi, ...N.lo] : N.hi; c.r = 0;
    c.data = all.map(({ geo, mat, matrix }) => {
      const A = new Float32Array(c.n * 16); let C = null; if (!geo.boundingSphere) geo.computeBoundingSphere();
      c.items.forEach((it, i) => { q.setFromAxisAngle(up, it.ry || 0); m.compose(p.set(it.x, it.y || 0, it.z), q, s.set(it.s, it.s * (it.sy || 1), it.s)); M.multiplyMatrices(m, matrix).toArray(A, i * 16);
        p.copy(geo.boundingSphere.center).applyMatrix4(M); c.r = Math.max(c.r, p.distanceTo(c.c) + geo.boundingSphere.radius * M.getMaxScaleOnAxis());
        const tc = it.cols ? it.cols[mat] : tint && TINTED.has(mat) ? it.c : null; if (tc || C) { if (!C) C = new Float32Array(c.n * 3).fill(1); (tc || blanc).toArray(C, i * 3); } });
      return { A, C };
    });
  }
}
function dresse(N) { // crée les listes de dessin
  const cells = [...N.cells.values()], mk = (o, k, cs) => { const im = new THREE.InstancedMesh(o.geo, material(o.mat), N.total); if (cells.some((c) => c.data[k].C)) im.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(N.total * 3).fill(1), 3); im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); if (im.instanceColor) im.instanceColor.setUsage(THREE.DynamicDrawUsage); im.castShadow = cs; im.receiveShadow = true; im.frustumCulled = false; im.matrixAutoUpdate = false; im.count = 0; im.visible = false; N.parent.add(im);
    if (cs) { im.onBeforeShadow = () => { im.count = N.nS; }; im.onBeforeRender = () => { im.count = N.nV; }; } return im; };
  if (N.M) N.M.forEach((m) => m.removeFromParent());
  N.M = [...N.hi.map((o, k) => mk(o, k, N.cast)), ...(N.lo || []).map((o, k) => mk(o, N.hi.length + k, false))]; N.H = true; N.sig = '';
}
let K = 1; const fr = new THREE.Frustum(), pm = new THREE.Matrix4(), sph = new THREE.Sphere();
export function setFloraQuality(q) { K = { high: 1, medium: 0.72, low: 0.45 }[q]; }
const SHADOW = 58; // demi-diagonale de la zone d’ombre autour du héros
export function updateFlora(cam) {
  cam.updateMatrixWorld(); fr.setFromProjectionMatrix(pm.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); const hero = U.uHero.value;
  for (const N of nappes.values()) {
    if (!N.parent.visible) continue; if (!N.H) dresse(N);
    const A = [], S = [], B = []; let sig = '', id = 0;
    for (const c of N.cells.values()) {
      id++; const d = Math.hypot(c.c.x - cam.position.x, c.c.z - cam.position.z) - CELL * 0.5; if (d > N.far) continue;
      const n = N.near * K, low = N.lo && d > n + (c.st === 0 ? 5 : 0); c.st = low ? 1 : 0;
      const vue = fr.intersectsSphere(sph.set(c.c, c.r));
      if (vue) { (low ? B : A).push(c); sig += (low ? 'b' : 'a') + id; } else if (!low && N.cast && Math.hypot(c.c.x - hero.x, c.c.z - hero.z) < SHADOW + c.r) { S.push(c); sig += 's' + id; }
    }
    if (sig === N.sig) continue; N.sig = sig;
    N.nV = A.reduce((s, c) => s + c.n, 0); const hi = A.concat(S); N.nS = hi.reduce((s, c) => s + c.n, 0); const nB = B.reduce((s, c) => s + c.n, 0);
    N.M.forEach((im, k) => { const L = k < N.hi.length ? hi : B, n = k < N.hi.length ? N.nS : nB; im.visible = n > 0; if (!n) return; let o = 0; const a = im.instanceMatrix, q = im.instanceColor;
      for (const c of L) { a.array.set(c.data[k].A, o * 16); if (q) { if (c.data[k].C) q.array.set(c.data[k].C, o * 3); else q.array.fill(1, o * 3, (o + c.n) * 3); } o += c.n; }
      im.count = k < N.hi.length && !N.cast ? N.nV : n; a.clearUpdateRanges(); a.addUpdateRange(0, n * 16); a.needsUpdate = true; if (q) { q.clearUpdateRanges(); q.addUpdateRange(0, n * 3); q.needsUpdate = true; } });
  }
}
