// Petites formes et effets des trois mondes de la Cité, fabriqués ici sans fichier : poissons, lapins, crabes, poussins,
// canards en plastique, trampolines, papillons, méduses, rayons de lumière, arches de pierre.
// Chaque famille est dessinée en une seule commande.
import * as THREE from 'three';
import { mergeGeometries } from '../../lib/addons/utils/BufferGeometryUtils.js';
import { U, share, noise } from './shared.js';

const m4 = new THREE.Matrix4(), qt = new THREE.Quaternion(), eu = new THREE.Euler(), v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), col = new THREE.Color();
const SPH = (a = 10, b = 7) => new THREE.SphereGeometry(1, a, b), DOM = (a, b) => new THREE.SphereGeometry(1, a, b, 0, Math.PI * 2, 0, Math.PI / 2), CON = (n = 6) => new THREE.ConeGeometry(1, 1, n), CYL = (n = 8, h = 0.9) => new THREE.CylinderGeometry(h, 1, 1, n), BOX = () => new THREE.BoxGeometry(1, 1, 1);
// un morceau coloré, prêt à être soudé aux autres ; teinte : couleur, ou fonction (x, y, z) => couleur
export function bout(g, teinte, [x, y, z] = [0, 0, 0], [sx, sy, sz] = [1, 1, 1], [rx, ry, rz] = [0, 0, 0]) {
  g.deleteAttribute('uv'); g.applyMatrix4(m4.compose(v1.set(x, y, z), qt.setFromEuler(eu.set(rx, ry, rz)), v2.set(sx, sy, sz)));
  const P = g.attributes.position, c = new Float32Array(P.count * 3); for (let i = 0; i < P.count; i++) col.set(typeof teinte === 'function' ? teinte(P.getX(i), P.getY(i), P.getZ(i)) : teinte).toArray(c, i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(c, 3)); return g;
}
export const soude = (...L) => mergeGeometries(L.flat(Infinity));

// ---------- animaux et objets (tous regardent vers +z, posés sur y = 0) ----------
export const FORMES = {
  // blanc = prend la couleur de l’exemplaire ; bandes sombres
  poisson: () => { const b = SPH(6, 9); b.rotateX(Math.PI / 2); return soude(
    bout(b, (x, y, z) => (z > 0.34 ? 0xffffff : z > 0.2 ? 0x30343c : z > -0.12 ? 0xffffff : z > -0.26 ? 0x30343c : 0xffffff), [0, 0, 0], [0.15, 0.33, 0.56]),
    bout(CON(4), 0xffffff, [0, 0, -0.68], [0.04, 0.42, 0.36], [Math.PI / 2, 0, 0]), bout(CON(4), 0xd8d8d8, [0, 0.36, -0.05], [0.03, 0.26, 0.26]),
    [-1, 1].map((s) => bout(SPH(5, 4), 0x0b0d12, [s * 0.115, 0.07, 0.36], [0.05, 0.06, 0.06]))); },
  lapin: () => soude(bout(SPH(10, 7), 0xb98d68, [0, 0.42, -0.1], [0.36, 0.38, 0.5]), bout(SPH(8, 6), 0xf3e2cf, [0, 0.36, 0.12], [0.28, 0.3, 0.34]), bout(SPH(10, 7), 0xc79a74, [0, 0.86, 0.34], [0.29, 0.28, 0.3]), bout(SPH(6, 5), 0xf7ebdd, [0, 0.78, 0.56], [0.15, 0.12, 0.12]), bout(SPH(5, 4), 0xe88a94, [0, 0.83, 0.67], [0.045, 0.035, 0.035]),
    [-1, 1].map((s) => [bout(SPH(6, 6), 0xb98d68, [s * 0.13, 1.36, 0.26], [0.085, 0.36, 0.06], [-0.15, 0, -s * 0.18]), bout(SPH(5, 5), 0xf0b7b0, [s * 0.135, 1.36, 0.3], [0.045, 0.27, 0.04], [-0.15, 0, -s * 0.18]), bout(SPH(6, 5), 0x14100e, [s * 0.17, 0.92, 0.56], [0.055, 0.075, 0.05]), bout(SPH(4, 3), 0xffffff, [s * 0.16, 0.95, 0.605], [0.02, 0.02, 0.015]), bout(SPH(6, 4), 0xa87c58, [s * 0.24, 0.1, 0.08], [0.13, 0.1, 0.3])]), bout(SPH(7, 5), 0xffffff, [0, 0.44, -0.62], [0.17, 0.17, 0.16])),
  crabe: () => soude(bout(SPH(10, 6), 0xf0502e, [0, 0.42, 0], [0.56, 0.3, 0.42]), bout(SPH(8, 5), 0xffc79a, [0, 0.32, 0.08], [0.46, 0.22, 0.36]),
    [-1, 1].map((s) => [bout(CYL(5), 0xf0502e, [s * 0.17, 0.75, 0.26], [0.035, 0.22, 0.035]), bout(SPH(7, 5), 0xffffff, [s * 0.17, 0.9, 0.27], [0.11, 0.11, 0.11]), bout(SPH(5, 4), 0x101014, [s * 0.17, 0.91, 0.355], [0.055, 0.06, 0.04]), bout(CYL(5), 0xd9401f, [s * 0.62, 0.5, 0.3], [0.07, 0.42, 0.07], [0.5, 0, -s * 1]), bout(SPH(8, 6), 0xff6a3c, [s * 0.82, 0.74, 0.46], [0.2, 0.26, 0.15], [0.3, 0, s * 0.3]), bout(CON(5), 0xffd9b8, [s * 0.76, 0.99, 0.5], [0.08, 0.24, 0.07], [0.2, 0, s * 0.5]), [-0.22, 0, 0.2].map((z) => bout(BOX(), 0xd9401f, [s * 0.68, 0.18, z - 0.05], [0.46, 0.07, 0.07], [0, 0, -s * 0.65]))])),
  poussin: () => soude(bout(SPH(10, 7), 0xffd84a, [0, 0.4, 0], [0.36, 0.33, 0.42]), bout(CON(5), 0xffc928, [0, 0.52, -0.42], [0.14, 0.26, 0.1], [-1.1, 0, 0]), bout(SPH(10, 7), 0xffe066, [0, 0.82, 0.2], [0.27, 0.26, 0.26]), bout(SPH(6, 4), 0xff8a1f, [0, 0.77, 0.47], [0.12, 0.045, 0.14]),
    [-1, 1].map((s) => [bout(SPH(5, 4), 0x141210, [s * 0.14, 0.89, 0.41], [0.04, 0.055, 0.035]), bout(SPH(6, 5), 0xf5bf2a, [s * 0.34, 0.42, -0.02], [0.07, 0.19, 0.26]), bout(BOX(), 0xff8a1f, [s * 0.14, 0.04, 0.08], [0.15, 0.06, 0.24])])),
  // le canard de bain, à trouver
  canardbain: () => soude(bout(SPH(12, 8), 0xffc51c, [0, 0.5, 0], [0.56, 0.46, 0.72]), bout(CON(7), 0xffc51c, [0, 0.82, -0.66], [0.24, 0.5, 0.16], [-0.75, 0, 0]), bout(SPH(12, 8), 0xffd02e, [0, 1.16, 0.3], [0.4, 0.4, 0.4]), bout(SPH(8, 5), 0xff5a1f, [0, 1.08, 0.72], [0.2, 0.08, 0.2]),
    [-1, 1].map((s) => [bout(SPH(6, 5), 0x15131a, [s * 0.2, 1.28, 0.61], [0.07, 0.09, 0.05]), bout(SPH(4, 3), 0xffffff, [s * 0.185, 1.32, 0.655], [0.026, 0.026, 0.016]), bout(SPH(7, 5), 0xffb800, [s * 0.52, 0.58, -0.08], [0.1, 0.24, 0.4])])),
  // les trois trampolines
  champipad: () => { const pt = []; for (let k = 0; k < 9; k++) { const a = k * 2.4, r = k ? 0.42 + (k % 3) * 0.2 : 0, y = Math.sqrt(Math.max(0, 1 - r * r)); pt.push(bout(SPH(6, 4), 0xfff3e0, [Math.cos(a) * r * 1.95, 0.72 + y * 0.92, Math.sin(a) * r * 1.95], [0.26 - r * 0.1, 0.07, 0.26 - r * 0.1], [Math.sin(a) * r, 0, -Math.cos(a) * r])); } return soude(bout(CYL(10, 0.75), 0xf3e3c8, [0, 0.4, 0], [0.7, 0.85, 0.7]), bout(DOM(18, 6), 0xe8372c, [0, 0.7, 0], [2, 0.95, 2]), bout(CYL(18, 1), 0xf6d9b8, [0, 0.68, 0], [1.97, 0.08, 1.97]), pt); },
  toilepad: () => { const L = []; for (let k = 0; k < 8; k++) { const a = k / 8 * 6.283; L.push(bout(BOX(), k % 2 ? 0xff5d8f : 0xffd23f, [Math.cos(a) * 1.72, 0.78, Math.sin(a) * 1.72], [0.3, 0.2, 1.36], [0, -a, 0])); if (k % 2) L.push(bout(CYL(6, 1), 0x3d5a80, [Math.cos(a) * 1.7, 0.36, Math.sin(a) * 1.7], [0.08, 0.72, 0.08])); } return soude(bout(CYL(20, 1), 0x2f6fd0, [0, 0.76, 0], [1.62, 0.05, 1.62]), bout(CYL(16, 1), 0xffffff, [0, 0.79, 0], [0.75, 0.03, 0.75]), bout(CYL(14, 1), 0xff6b3d, [0, 0.81, 0], [0.42, 0.03, 0.42]), L); },
  anempad: () => { const L = []; for (let k = 0; k < 13; k++) { const a = k / 13 * 6.283; L.push(bout(CON(5), (x, y) => (y > 1.2 ? 0xfff2a8 : 0xff6fae), [Math.cos(a) * 1.75, 0.85, Math.sin(a) * 1.75], [0.2, 1.1, 0.2], [Math.sin(a) * 0.55, 0, -Math.cos(a) * 0.55])); } return soude(bout(DOM(16, 5), 0xc74bd6, [0, 0.25, 0], [1.7, 0.72, 1.7]), bout(CYL(16, 0.92), 0x7a3bb8, [0, 0.16, 0], [1.75, 0.4, 1.75]), L); },
  // la grande fleur (ville, forêt) et le bouquet de corail (mer) qui poussent quand un quartier est réparé
  fleurfete: () => { const L = []; for (let k = 0; k < 6; k++) { const a = k / 6 * 6.283; L.push(bout(SPH(5, 4), 0xffffff, [Math.cos(a) * 0.26, 1.22, Math.sin(a) * 0.26], [0.24, 0.05, 0.15], [0, -a, 0.35])); } return soude(bout(CYL(5, 0.8), 0x4c9a3a, [0, 0.6, 0], [0.045, 1.25, 0.045]), [0, 1].map((k) => bout(SPH(5, 3), 0x59ad42, [k ? 0.2 : -0.2, 0.42, 0], [0.24, 0.04, 0.1], [0, 0, k ? 0.5 : -0.5])), L, bout(SPH(6, 4), 0x5c3b12, [0, 1.26, 0], [0.14, 0.09, 0.14])); },
  corailfete: () => { const L = []; for (let k = 0; k < 7; k++) { const a = k * 2.4, r = 0.12 + k * 0.05, h = 1.15 - k * 0.09; L.push(bout(CYL(6, 1.25), (x, y) => (y > h * 0.8 ? 0xffffff : 0xd4d4d4), [Math.cos(a) * r * 1.6, h * 0.5, Math.sin(a) * r * 1.6], [0.12, h, 0.12], [Math.sin(a) * 0.3, 0, -Math.cos(a) * 0.3]), bout(SPH(6, 3), 0x3a2050, [Math.cos(a) * (r * 1.6 + h * 0.15), h * 0.985, Math.sin(a) * (r * 1.6 + h * 0.15)], [0.1, 0.03, 0.1])); } return soude(L); },
  coquillage: () => { const g = DOM(9, 3), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const a = Math.atan2(P.getZ(i), P.getX(i)), r = 1 + Math.cos(a * 4.5) * 0.16; P.setX(i, P.getX(i) * r); P.setZ(i, P.getZ(i) * r); } g.computeVertexNormals(); return bout(g, (x, y) => (y > 0.16 ? 0xffffff : 0xe9c9b2), [0, 0, 0], [0.42, 0.24, 0.36]); },
  meduse: () => { const L = []; for (let k = 0; k < 7; k++) { const a = k / 7 * 6.283; L.push(bout(CON(3), 0xffffff, [Math.cos(a) * 0.5, -1.1, Math.sin(a) * 0.5], [0.06, 2.2, 0.06], [Math.PI, 0, 0])); } return soude(bout(DOM(14, 6), (x, y) => (y > 0.5 ? 0xffffff : 0xd9c8ff), [0, 0, 0], [1, 0.85, 1]), bout(DOM(10, 4), 0xffe9a8, [0, 0.05, 0], [0.5, 0.5, 0.5]), L); },
  papillon: () => { const g = new THREE.BufferGeometry(), p = [], c = [], n = [], idx = []; for (const s of [-1, 1]) for (const [a, b, d, k] of [[[0.02, 0.05], [0.42, 0.34], [0.38, -0.04], 1], [[0.02, 0.02], [0.34, -0.06], [0.22, -0.32], 0.8]]) { const o = p.length / 3; for (const [x, z] of [a, b, d]) { p.push(x * s, 0, z); n.push(0, 1, 0); const q = x > 0.05 ? k : 0.15; c.push(q, q, q); } idx.push(o, o + 1, o + 2); } g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setIndex(idx); return g; },
};
export const matiere = (o = {}) => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, ...o });
const edite = (m, nom, avant, apres) => { m.onBeforeCompile = (sh) => { share(sh); sh.vertexShader = 'uniform float uTime;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n' + avant); if (apres) sh.fragmentShader = apres(sh.fragmentShader); }; m.customProgramCacheKey = () => 'decor-' + nom; return m; };

// ---------- rayons de lumière : de grands voiles doux, inclinés comme le soleil ----------
// liste : [[x, y, z, largeur, longueur]]
export function rayons(parent, liste, couleur, force) {
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-0.5, 0, 0, 0.5, 0, 0, 0.5, 1, 0, -0.5, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
  g.setAttribute('aP', new THREE.InstancedBufferAttribute(new Float32Array(liste.flatMap((l) => l.slice(0, 4))), 4)); g.setAttribute('aL', new THREE.InstancedBufferAttribute(new Float32Array(liste.map((l) => l[4])), 1)); g.instanceCount = liste.length;
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false, uniforms: { uTime: U.uTime, uSunDir: U.uSunDir, uC: { value: new THREE.Color(couleur) }, uF: { value: force } },
    vertexShader: `attribute vec4 aP; attribute float aL; uniform float uTime; uniform vec3 uSunDir; varying vec2 vU; varying float vA;
     void main(){ vec3 ax = normalize(vec3(uSunDir.x * .55, uSunDir.y, uSunDir.z * .55)); vec3 p = aP.xyz + ax * aL * position.y; vec3 V = aP.xyz + ax * aL * .4 - cameraPosition; float d = length(V.xz);
      p += normalize(cross(ax, V)) * position.x * aP.w * (1.3 - position.y * .5); vU = vec2(position.x + .5, position.y);
      vA = smoothstep(7., 20., d) * smoothstep(125., 60., d) * (.7 + .3 * sin(uTime * .5 + aP.x * 1.7 + aP.z)); gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }`,
    fragmentShader: `varying vec2 vU; varying float vA; uniform vec3 uC; uniform float uF, uTime;
     void main(){ float e = sin(vU.x * 3.1416); float r = .65 + .35 * sin(vU.x * 23. + sin(uTime * .4) * 2.) * sin(vU.x * 11. + 1.); gl_FragColor = vec4(uC * e * e * r * smoothstep(0., .28, vU.y) * smoothstep(1., .55, vU.y) * vA * uF, 1.); }` });
  const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.castShadow = false; o.renderOrder = 4; parent.add(o); return o;
}

// ---------- points ronds : lucioles, bulles ----------
function rond(f) { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'); f(x); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
export const lueur = () => rond((x) => { const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, '#fff'); g.addColorStop(0.25, 'rgba(255,255,255,.75)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); });
export const bulle = () => rond((x) => { x.beginPath(); x.arc(32, 32, 27, 0, 7); x.fillStyle = 'rgba(200,240,255,.16)'; x.fill(); x.lineWidth = 4; x.strokeStyle = 'rgba(235,252,255,.85)'; x.stroke(); x.beginPath(); x.arc(22, 21, 6, 0, 7); x.fillStyle = '#fff'; x.fill(); });
// points = [x, y0, z] ; ils montent jusqu’à haut mètres puis recommencent (calculé par la carte graphique)
export function bulles(parent, points, { haut = 45, taille = 0.3, vite = 1 } = {}) {
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(points.flat(), 3));
  const m = new THREE.PointsMaterial({ map: bulle(), color: 0xe6fbff, size: taille, transparent: true, opacity: 0.85, depthWrite: false });
  edite(m, 'bulle', `{ float k = fract(position.x * 7.31 + position.z * 3.17); transformed.y = mod(position.y + uTime * (1.2 + k * 1.6) * ${vite.toFixed(2)}, ${haut.toFixed(1)}); transformed.x += sin(transformed.y * .9 + k * 40.) * .25; transformed.z += cos(transformed.y * .8 + k * 30.) * .2; }`);
  const p = new THREE.Points(g, m); p.frustumCulled = false; parent.add(p); return p;
}

// ---------- papillons et méduses : tout le mouvement est fait par la carte graphique ----------
const seme = (parent, geo, mat, items) => { const im = new THREE.InstancedMesh(geo, mat, items.length); items.forEach((it, i) => { im.setMatrixAt(i, m4.compose(v1.set(it.x, it.y, it.z), qt.setFromAxisAngle(v2.set(0, 1, 0), it.ry || 0), new THREE.Vector3().setScalar(it.s || 1))); im.setColorAt(i, col.set(it.c)); }); im.frustumCulled = false; parent.add(im); return im; };
export function papillons(parent, items) {
  const m = edite(new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }), 'papillon', `{ vec3 ip = instanceMatrix[3].xyz; float k = ip.x * 1.3 + ip.z * .7, a = sin(uTime * 13. + k * 5.) * 1.05 + .25; transformed = vec3(position.x * cos(a), abs(position.x) * sin(a), position.z);
   float h = sin(uTime * .31 + k) * 3. + uTime * .5; mat2 R = mat2(cos(h), sin(h), -sin(h), cos(h)); transformed.xz = R * transformed.xz; transformed += vec3(sin(uTime * .53 + k) * 2.6, sin(uTime * 1.7 + k) * .5 + sin(uTime * 5. + k) * .12, cos(uTime * .47 + k * 1.7) * 2.6) ; }`);
  return seme(parent, FORMES.papillon(), m, items);
}
export function meduses(parent, items) {
  const m = edite(new THREE.MeshLambertMaterial({ vertexColors: true, transparent: true, opacity: 0.66, depthWrite: false, side: THREE.DoubleSide, emissive: 0x6a5a90, emissiveIntensity: 0.5 }), 'meduse', `{ vec3 ip = instanceMatrix[3].xyz; float k = ip.x * .9 + ip.z, b = sin(uTime * 1.7 + k); float q = position.y < 0. ? 1. + b * .12 : 1. + b * .16 * (1. - position.y); transformed.xz *= q; transformed.y *= 1. - b * .1;
   if (position.y < -.05) transformed.xz += vec2(sin(position.y * 2.2 + uTime * 2. + k), cos(position.y * 1.9 + uTime * 1.6 + k)) * .16 * -position.y; transformed += vec3(sin(uTime * .2 + k) * 1.6, sin(uTime * .33 + k) * 1.2 + b * .15, cos(uTime * .17 + k) * 1.6); }`);
  const im = seme(parent, FORMES.meduse(), m, items); im.renderOrder = 3; return im;
}

// ---------- bancs de poissons : ils tournent, et s’écartent quand on approche ----------
// bancs : [{ x, y, z, R, n, c, s, v }]
export function poissons(parent, bancs, anim, visible, cam) {
  let N = 0; bancs.forEach((b) => { b.o = []; for (let i = 0; i < b.n; i++) b.o.push([(Math.random() - 0.5) * 4.6, (Math.random() - 0.5) * 2.6, (Math.random() - 0.5) * 4.6, Math.random() * 6.3, 0, 0, 0, b.s * (0.8 + Math.random() * 0.45)]); b.col = new THREE.Color(b.c); });
  bancs.forEach((b) => { N += b.n; }); const MAX = Math.min(N, 420);
  const mat = edite(matiere({ roughness: 0.42 }), 'poisson', 'transformed.x += sin(uTime * 9. + instanceMatrix[3].x * 2. + instanceMatrix[3].y * 5. + position.z * 3.) * .16 * (.55 - position.z);');
  const im = new THREE.InstancedMesh(FORMES.poisson(), mat, MAX); im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); im.setColorAt(0, col.set(0xffffff)); im.frustumCulled = false; im.castShadow = false; parent.add(im);
  const p = new THREE.Vector3(), q = new THREE.Quaternion(), s = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0); let t = 0, sig = '';
  anim.push((dt) => {
    if (!visible()) return; t += dt; const h = U.uHero.value, prs = [[h.x, h.y, h.z, 4.2], [cam.x, cam.y, cam.z, 6.5]]; let n = 0, sg = '';
    bancs.forEach((b, bi) => {
      if (Math.hypot(b.x - h.x, b.z - h.z) > 78 || n + b.n > MAX) return; sg += bi + ',';
      const a = t * b.v + bi * 1.7, bx = b.x + Math.cos(a) * b.R, bz = b.z + Math.sin(a) * b.R, by = b.y + Math.sin(a * 2) * 0.8, dir = Math.sign(b.v), ry = Math.atan2(-Math.sin(a) * dir, Math.cos(a) * dir);
      for (const o of b.o) {
        p.set(bx + o[0] + Math.sin(t * 0.7 + o[3]) * 0.4 + o[4], by + o[1] + o[5], bz + o[2] + o[6]);
        for (const [cx, cy, cz, r] of prs) { const dx = p.x - cx, dy = p.y - cy, dz = p.z - cz, l = Math.hypot(dx, dy, dz); if (l < r) { const k = (r - l) / Math.max(0.3, l) * Math.min(1, dt * 7); o[4] += dx * k; o[5] += Math.abs(dy) * k * 0.4; o[6] += dz * k; } }
        const f = 1 - Math.min(1, dt * 0.9), av = Math.hypot(o[4], o[6]); o[4] *= f; o[5] *= f; o[6] *= f;
        im.setMatrixAt(n, m4.compose(p, q.setFromAxisAngle(up, av > 0.7 ? Math.atan2(o[4], o[6]) * 0.6 + ry * 0.4 : ry + Math.sin(t * 2 + o[3]) * 0.15), s.setScalar(o[7])));
        im.instanceColor.array[n * 3] = b.col.r; im.instanceColor.array[n * 3 + 1] = b.col.g; im.instanceColor.array[n * 3 + 2] = b.col.b; n++;
      }
    });
    im.count = n; im.instanceMatrix.needsUpdate = true; if (sg !== sig) { sig = sg; im.instanceColor.needsUpdate = true; }
  });
  return im;
}

// ---------- une arche de pierre au-dessus du chemin (avec uv, pour la matière « roche ») ----------
export function arche(R = 11, r = 2.4, graine = 1) {
  const g = new THREE.TorusGeometry(R, r, 9, 26, Math.PI), P = g.attributes.position, V = g.attributes.uv;
  for (let i = 0; i < P.count; i++) { const u = V.getX(i), a = u * Math.PI, w = V.getY(i) * Math.PI * 2, cx = Math.cos(a) * R, cy = Math.sin(a) * R; // plus épaisse aux pieds, bosselée partout
    const k = (1.5 - Math.sin(a) * 0.75) * (0.72 + noise(u * 9 + graine * 7, Math.cos(w) * 1.3 + graine) * 0.62); P.setXYZ(i, cx + (P.getX(i) - cx) * k, (cy + (P.getY(i) - cy) * k) * 1.06 - 1.2, P.getZ(i) * k * 1.15); V.setXY(i, u * 7, V.getY(i) * 3); }
  g.computeVertexNormals(); return g;
}
