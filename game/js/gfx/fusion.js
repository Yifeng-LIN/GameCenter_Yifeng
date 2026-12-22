// Fusion : les centaines de petits objets du décor sont envoyés ensemble à la carte graphique, au lieu d’un par un.
// Les objets restent de vrais objets Three.js (on peut les animer, les cacher, les recolorer) : à chaque image on relève
// leur position et leur couleur, puis chaque famille de matière est dessinée en une seule commande.
import * as THREE from 'three';
import { share } from './shared.js';

const CACHE = 1 << 30, DEFAUT = THREE.Material.prototype.onBeforeCompile;
const T4 = 4;

// les réglages propres à chaque objet voyagent avec sa couleur : rugosité, métal et vernis dans le 4e nombre
const pack = (m) => Math.min(0.98, m.roughness) + Math.round(m.metalness * 63) + 64 * Math.round((m.clearcoat || 0) * 63);
function recette(src) {
  const o = { side: src.side, vertexColors: true, map: src.map, normalMap: src.normalMap, flatShading: src.flatShading, emissive: src.emissive, emissiveIntensity: src.emissiveIntensity };
  if (src.normalMap) o.normalScale = src.normalScale;
  const phys = src.isMeshPhysicalMaterial && src.clearcoat > 0, m = phys ? new THREE.MeshPhysicalMaterial({ ...o, clearcoat: 1, clearcoatRoughness: src.clearcoatRoughness }) : new THREE.MeshStandardMaterial(o);
  m.defines = { ...m.defines, ...(src.defines && src.defines.NO_FADE ? { NO_FADE: 1 } : {}) };
  const edit = src.onBeforeCompile;
  m.onBeforeCompile = (sh) => {
    if (edit === DEFAUT) share(sh); else edit(sh);
    sh.vertexShader = 'varying vec3 vRMC;\n' + sh.vertexShader.replace('#include <color_vertex>', `vColor = color; { vec4 bc = getBatchingColor(getIndirectIndex(gl_DrawID)); vColor.rgb *= bc.rgb; float k = floor(bc.a); vRMC = vec3(fract(bc.a), mod(k, 64.) / 63., floor(k / 64.) / 63.); }`);
    let f = sh.fragmentShader.replace('#include <roughnessmap_fragment>', 'float roughnessFactor = vRMC.x;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vRMC.y;');
    if (phys) f = f.replace('#include <lights_physical_fragment>', THREE.ShaderChunk.lights_physical_fragment.replace('material.clearcoat = clearcoat;', 'material.clearcoat = vRMC.z;'));
    sh.fragmentShader = 'varying vec3 vRMC;\n' + f;
  };
  const nom = edit === DEFAUT ? '' : edit.name; m.customProgramCacheKey = () => 'fusion' + nom; return m;
}
const nx = (g) => (g.index ? g.index.count : g.attributes.position.count);
const ids = new Map(), id = (o) => { if (!o) return 0; if (!ids.has(o)) ids.set(o, ids.size + 1); return ids.get(o); };
function famille(o) {
  const m = o.material, g = o.geometry;
  if (o.isInstancedMesh || o.isSkinnedMesh || o.isBatchedMesh || Array.isArray(m) || !m.isMeshStandardMaterial || g.isInstancedBufferGeometry || o.renderOrder || o.userData.seul) return null;
  if (m.transparent || m.alphaTest || !m.depthWrite || !m.depthTest || m.polygonOffset || m.roughnessMap || m.metalnessMap || m.emissiveMap || m.aoMap || m.alphaMap || m.bumpMap || m.envMap || m.wireframe) return null;
  if (m.onBeforeCompile !== DEFAUT && !m.onBeforeCompile.fusion) return null;
  const e = m.emissiveIntensity * (m.emissive.r + m.emissive.g + m.emissive.b); if (e > 0 && m.name !== 'verre') return null;
  if (nx(g) > 60000 || (m.map && !g.attributes.uv) || !g.attributes.normal) return null;
  return [id(m.map), id(m.normalMap), m.map ? m.normalScale.x : 0, m.side, m.flatShading, e > 0, m.isMeshPhysicalMaterial && m.clearcoat > 0 ? m.clearcoatRoughness : -1, m.defines && m.defines.NO_FADE ? 1 : 0, m.userData.loin ? 1 : 0, m.onBeforeCompile === DEFAUT ? '' : m.onBeforeCompile.name].join('|');
}

class Lot extends THREE.BatchedMesh {
  constructor(src, nI, nV, nX) {
    super(nI, nV, nX, recette(src)); this.uv = !!src.map; this.geos = new Map(); this.list = []; this.n = 0; this.sale = true;
    this._initColorsTexture(); this._colorsTexture.colorSpace = THREE.NoColorSpace; this.frustumCulled = false; this.castShadow = this.receiveShadow = true; this.matrixAutoUpdate = false; this.userData.lot = 1;
  }
  geo(g) {
    if (this.geos.has(g)) return this.geos.get(g);
    const nv = g.attributes.position.count, nI = nx(g);
    if (this.unusedVertexCount < nv || this.unusedIndexCount < nI) this.setGeometrySize(Math.ceil((this._maxVertexCount + nv) * 1.4), Math.ceil((this._maxIndexCount + nI) * 1.4));
    const b = new THREE.BufferGeometry(), P = g.attributes.position, N = g.attributes.normal, C = g.attributes.color, U = g.attributes.uv, p = new Float32Array(nv * 3), n = new Int8Array(nv * 4), c = new Uint16Array(nv * 4).fill(65535), t = new THREE.Vector3();
    for (let i = 0; i < nv; i++) {
      p[i * 3] = P.getX(i); p[i * 3 + 1] = P.getY(i); p[i * 3 + 2] = P.getZ(i);
      t.set(N.getX(i), N.getY(i), N.getZ(i)).normalize(); n[i * 4] = Math.round(t.x * 127); n[i * 4 + 1] = Math.round(t.y * 127); n[i * 4 + 2] = Math.round(t.z * 127);
      if (C) { c[i * 4] = Math.min(1, C.getX(i)) * 65535; c[i * 4 + 1] = Math.min(1, C.getY(i)) * 65535; c[i * 4 + 2] = Math.min(1, C.getZ(i)) * 65535; }
    }
    b.setAttribute('position', new THREE.BufferAttribute(p, 3)); b.setAttribute('normal', new THREE.BufferAttribute(n, 4, true)); b.setAttribute('color', new THREE.BufferAttribute(c, 4, true));
    if (this.uv) { const u = new Float32Array(nv * 2); for (let i = 0; i < nv; i++) { u[i * 2] = U.getX(i); u[i * 2 + 1] = U.getY(i); } b.setAttribute('uv', new THREE.BufferAttribute(u, 2)); }
    b.setIndex(new THREE.BufferAttribute(g.index ? g.index.array : Uint32Array.from({ length: nv }, (_, i) => i), 1)); if (!g.boundingSphere) g.computeBoundingSphere(); b.boundingSphere = g.boundingSphere; b.boundingBox = new THREE.Box3();
    const k = this.addGeometry(b); this.geos.set(g, k); return k;
  }
  add(o) {
    if (this.instanceCount >= this.maxInstanceCount) this.setInstanceCount(Math.ceil(this.maxInstanceCount * 1.5) + 16);
    const gid = this.geo(o.geometry), i = this.addInstance(gid), R = this._geometryInfo[gid];
    return { o, lot: this, i, start: R.start, count: R.count, s: o.geometry.boundingSphere, x: 0, y: 0, z: 0, r: 0, mat: o.material, g: o.geometry, c0: -1, c1: -1, c2: -1, c3: -1, neuf: true };
  }
  // relevé d’un objet visible
  see(f) {
    const o = f.o, e = o.matrixWorld.elements, A = this._matricesTexture.image.data, k = f.i * 16; this.list[this.n++] = f;
    let d = f.neuf; if (!d) for (let j = 0; j < 16; j++) if (A[k + j] !== Math.fround(e[j])) { d = true; break; }
    if (d) {
      for (let j = 0; j < 16; j++) A[k + j] = e[j]; this._matricesTexture.needsUpdate = true; f.neuf = false; const c = f.s.center;
      f.x = e[0] * c.x + e[4] * c.y + e[8] * c.z + e[12]; f.y = e[1] * c.x + e[5] * c.y + e[9] * c.z + e[13]; f.z = e[2] * c.x + e[6] * c.y + e[10] * c.z + e[14]; f.r = f.s.radius * o.matrixWorld.getMaxScaleOnAxis();
    }
    const m = o.material, q = m.color, a = pack(m);
    if (q.r !== f.c0 || q.g !== f.c1 || q.b !== f.c2 || a !== f.c3) { const C = this._colorsTexture.image.data, z = f.i * T4; C[z] = f.c0 = q.r; C[z + 1] = f.c1 = q.g; C[z + 2] = f.c2 = q.b; C[z + 3] = f.c3 = a; this._colorsTexture.needsUpdate = true; }
  }
  // choisit ce qui est dessiné pour cette caméra : dans le champ, et assez grand pour se voir
  trie(cam, ombre) {
    planes(cam); const L = this.list, S = this._multiDrawStarts, N = this._multiDrawCounts, I = this._indirectTexture.image.data, B = this.geometry.index.array.BYTES_PER_ELEMENT; let n = 0; const ex = cam.matrixWorld.elements[12], ey = cam.matrixWorld.elements[13], ez = cam.matrixWorld.elements[14];
    out: for (let j = 0; j < this.n; j++) {
      const f = L[j], r = f.r; if (ombre) { if (r < 0.1 || !f.o.castShadow) continue; } else { const dx = f.x - ex, dy = f.y - ey, dz = f.z - ez; if (r * r < (dx * dx + dy * dy + dz * dz) * 7e-6) continue; }
      for (let p = 0; p < 24; p += 4) if (PL[p] * f.x + PL[p + 1] * f.y + PL[p + 2] * f.z + PL[p + 3] < -r) continue out;
      S[n] = f.start * B; N[n] = f.count; I[n] = f.i; n++;
    }
    this._multiDrawCount = n; this._indirectTexture.needsUpdate = true;
  }
  onBeforeRender(r, s, cam) { this.trie(cam, false); }
  onBeforeShadow(r, o, c, cam) { this.trie(cam, true); }
}
const PL = new Float32Array(24), PM = new THREE.Matrix4(), FR = new THREE.Frustum(); let plC = null, plF = -1, image = 0;
function planes(cam) {
  if (plC === cam && plF === image) return; plC = cam; plF = image;
  FR.setFromProjectionMatrix(PM.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); FR.planes.forEach((p, i) => { PL[i * 4] = p.normal.x; PL[i * 4 + 1] = p.normal.y; PL[i * 4 + 2] = p.normal.z; PL[i * 4 + 3] = p.constant; });
}

export class Fusion {
  constructor(scene) { this.scene = scene; this.lots = new Map(); this.group = new THREE.Group(); this.group.matrixAutoUpdate = false; scene.add(this.group); }
  // compte tout le décor d’avance pour réserver la bonne place en mémoire
  prepare() {
    const need = new Map(); this.scene.traverse((o) => { if (!o.isMesh || o._f !== undefined) return; const k = famille(o); if (!k) return; let q = need.get(k); if (!q) need.set(k, q = { m: o.material, n: 0, v: 0, x: 0, g: new Set() }); q.n++; if (!q.g.has(o.geometry)) { q.g.add(o.geometry); q.v += o.geometry.attributes.position.count; q.x += nx(o.geometry); } });
    for (const [k, q] of need) if (!this.lots.has(k)) this.make(k, q.m, q.n + 32, Math.ceil(q.v * 1.05) + 500, Math.ceil(q.x * 1.05) + 1500);
  }
  make(k, m, n, v, x) { const L = new Lot(m, n, v, x); if (m.userData.loin) L.renderOrder = 1; /* le lointain en dernier : ce qui est caché n’est pas calculé */ this.lots.set(k, L); this.group.add(L); return L; }
  entre(o) {
    const old = o._f; if (old && old.g === o.geometry) { const k = famille(o); if (k && this.lots.get(k) === old.lot) { old.mat = o.material; return old; } }
    if (old) old.lot.deleteInstance(old.i);
    const k = famille(o); if (!k) { if (old) o.layers.mask = 1; o._m = o.material; return (o._f = null); }
    const det = o.matrixWorld.determinant(); if (det < 0) { o._m = o.material; return (o._f = null); }
    const L = this.lots.get(k) || this.make(k, o.material, 64, o.geometry.attributes.position.count * 4, nx(o.geometry) * 4);
    o.layers.mask = CACHE; return (o._f = L.add(o));
  }
  // met à jour les positions (les branches cachées ne coûtent plus rien) et relève les objets à fusionner
  visit(o, force) {
    if (!o.visible) return;
    if (o.matrixAutoUpdate) o.updateMatrix();
    if (o.matrixWorldNeedsUpdate || force) { if (o.parent) o.matrixWorld.multiplyMatrices(o.parent.matrixWorld, o.matrix); else o.matrixWorld.copy(o.matrix); o.matrixWorldNeedsUpdate = false; force = true; }
    if (o.isMesh) { let f = o._f; if (f === undefined || (f ? f.mat !== o.material || f.g !== o.geometry : o._m !== o.material)) f = this.entre(o); if (f) f.lot.see(f); }
    const c = o.children; for (let i = 0, l = c.length; i < l; i++) this.visit(c[i], force);
  }
  update() { image++; for (const L of this.lots.values()) L.n = 0; this.visit(this.scene, false); for (const L of this.lots.values()) L.visible = L.n > 0; }
}
