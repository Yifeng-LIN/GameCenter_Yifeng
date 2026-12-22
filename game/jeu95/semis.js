// Arbres, buissons, voitures garées, lampadaires : des dizaines de milliers d’objets.
// Près de la caméra : vrais modèles ; plus loin : version légère ; au loin : une photo de l’arbre, prise au chargement.
import * as THREE from 'three';
import { pieces, material, kit } from '../js/gfx/flora.js';
import { U, share, tex } from '../js/gfx/shared.js';

const C = 48, OMBRE = 60;
const mel = new THREE.Matrix4(), M = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), s = new THREE.Vector3(), haut = new THREE.Vector3(0, 1, 0), sph = new THREE.Sphere(), blanc = new THREE.Color(1, 1, 1);
export class Semis {
  constructor(scene) { this.g = new THREE.Group(); this.g.name = 'semis'; this.g.matrixAutoUpdate = false; scene.add(this.g); this.T = []; this.k = 1; this.uD = { value: 118 }; this.imp = []; }
  // items : { x, y, z, s, sy, ry, c, cols } ; hi / lo : distances du modèle fin et du modèle léger
  ajoute(nom, items, { hi = 40, lo = 118, ombre = true, h = 12, teinte = 'feuille', P, L } = {}) {
    if (!items.length) return; const A = P || pieces(nom), B = L || (kit(nom + '_l') ? pieces(nom + '_l') : A), t = { nom, hi, lo, ombre, h, teinte, A, B, C: new Map(), sig: '', max: 0 };
    for (const it of items) { const k = Math.floor(it.x / C) * 4096 + Math.floor(it.z / C); let c = t.C.get(k); if (!c) t.C.set(k, c = { id: t.C.size, L: [], x: (Math.floor(it.x / C) + 0.5) * C, z: (Math.floor(it.z / C) + 0.5) * C, y: 0, r: 0 }); c.L.push(it); }
    for (const c of t.C.values()) { let a = 1e9, b = -1e9; for (const i of c.L) { a = Math.min(a, i.y); b = Math.max(b, i.y + h * i.s); } c.y = (a + b) / 2; c.r = Math.hypot(C * 0.71 + 4, (b - a) / 2); }
    this.T.push(t);
  }
  mats(t, c, k) { // matrices d’un carré, calculées la première fois qu’on s’en approche
    const D = c[k] ||= []; if (D.length) return D;
    for (const o of t[k]) { const F = new Float32Array(c.L.length * 16), K = o.mat === t.teinte || typeof t.teinte === 'function' ? new Float32Array(c.L.length * 3) : null; c.L.forEach((i, n) => { q.setFromAxisAngle(haut, i.ry || 0); mel.compose(p.set(i.x, i.y, i.z), q, s.set(i.s, i.s * (i.sy || 1), i.s)); M.multiplyMatrices(mel, o.matrix).toArray(F, n * 16); if (K) (i.c || blanc).toArray(K, n * 3); }); D.push({ F, K }); }
    return D;
  }
  dresse(t, n) { // listes de dessin, agrandies au besoin
    t.max = Math.ceil(n * 1.4) + 24; (t.M || []).forEach((m) => { m.removeFromParent(); m.dispose(); });
    const mk = (o, fin) => { const m = new THREE.InstancedMesh(o.geo, o.matiere || material(o.mat), t.max); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); if (o.mat === t.teinte) { m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(t.max * 3).fill(1), 3); m.instanceColor.setUsage(THREE.DynamicDrawUsage); } m.frustumCulled = false; m.matrixAutoUpdate = false; m.receiveShadow = true; m.castShadow = fin && t.ombre; m.fin = fin; if (m.castShadow) { m.onBeforeShadow = () => { m.count = t.nO; }; m.onBeforeRender = () => { m.count = t.nV; }; } this.g.add(m); return m; };
    t.M = [...t.A.map((o) => mk(o, true)), ...t.B.map((o) => mk(o, false))]; t.sig = '';
  }
  maj(cam, fr) {
    const H = U.uHero.value, cx = cam.position.x, cz = cam.position.z; this.uD.value = 118 * this.k;
    for (const t of this.T) {
      const lo = t.lo * this.k, hi = t.hi * this.k, n = Math.ceil(lo / C) + 1, i0 = Math.floor(cx / C), j0 = Math.floor(cz / C), A = [], S = [], B = []; let sig = '';
      for (let i = i0 - n; i <= i0 + n; i++) for (let j = j0 - n; j <= j0 + n; j++) { const c = t.C.get(i * 4096 + j); if (!c) continue; const d = Math.max(Math.abs(c.x - cx), Math.abs(c.z - cz)) - C / 2; if (d > lo) continue; const bas = d > hi + (c.bas ? 0 : 5); c.bas = bas; sph.center.set(c.x, c.y, c.z); sph.radius = c.r; if (fr.intersectsSphere(sph)) { (bas ? B : A).push(c); sig += (bas ? 'b' : 'a') + c.id; } else if (!bas && t.ombre && Math.hypot(c.x - H.x, c.z - H.z) < OMBRE + C * 0.7) { S.push(c); sig += 's' + c.id; } }
      if (sig === t.sig) continue; const som = (L) => L.reduce((a, c) => a + c.L.length, 0), nV = som(A), nO = nV + som(S), nB = som(B); if (!t.M || Math.max(nO, nB) > t.max) this.dresse(t, Math.max(nO, nB)); t.sig = sig; t.nV = nV; t.nO = nO;
      const HI = A.concat(S), nA = t.A.length; t.M.forEach((m, k) => { const L = m.fin ? HI : B, v = m.fin ? nO : nB, kk = m.fin ? k : k - nA; m.visible = v > 0; m.count = v; if (!v) return; let o = 0; for (const c of L) { const D = this.mats(t, c, m.fin ? 'A' : 'B')[kk]; m.instanceMatrix.array.set(D.F, o * 16); if (m.instanceColor && D.K) m.instanceColor.array.set(D.K, o * 3); o += c.L.length; } for (const [a, w] of [[m.instanceMatrix, 16], [m.instanceColor, 3]]) if (a) { a.clearUpdateRanges(); a.addUpdateRange(0, v * w); a.needsUpdate = true; } });
    }
    for (const o of this.imp) { const d = Math.max(Math.abs(o.c.x - cx), Math.abs(o.c.z - cz)); o.m.visible = d < o.loin + 260 && fr.intersectsSphere(o.sp); }
  }
  // ---------- photos des arbres : une seule texture, chaque espèce dans sa case ----------
  async photos(R, noms) {
    const f = tex('feuilles', { wrap: false }), e = tex('ecorce_c'); for (let i = 0; i < 200 && !(f.image?.width && e.image?.width); i++) await new Promise((r) => setTimeout(r, 40));
    const N = 256, nx = 5, ny = Math.ceil(noms.length / nx), rt = new THREE.WebGLRenderTarget(N * nx, N * ny, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter }), sc = new THREE.Scene(), cam = new THREE.OrthographicCamera(-1, 1, 1, 0, -50, 50), r = R.r, mf = new THREE.MeshBasicMaterial({ map: f, vertexColors: true, alphaTest: 0.4, side: THREE.DoubleSide, toneMapped: false }), me = new THREE.MeshBasicMaterial({ map: e, color: 0x8a6c52, vertexColors: true, toneMapped: false }), out = {}, old = r.getClearColor(new THREE.Color()), oa = r.getClearAlpha();
    r.setRenderTarget(rt); r.setClearColor(new THREE.Color(0.035, 0.07, 0.012), 0); r.clear(); const au = r.autoClear; r.autoClear = false; r.shadowMap.autoUpdate = false; rt.scissorTest = true;
    noms.forEach((n, i) => { const L = pieces(n), b = new THREE.Box3(), g = new THREE.Group(); for (const o of L) { const m = new THREE.Mesh(o.geo, o.mat === 'ecorce' ? me : mf); m.matrixAutoUpdate = false; m.matrix.copy(o.matrix); m.frustumCulled = false; g.add(m); if (!o.geo.boundingBox) o.geo.computeBoundingBox(); b.union(o.geo.boundingBox.clone().applyMatrix4(o.matrix)); } const h = b.max.y * 1.03, w = Math.max(-b.min.x, b.max.x, -b.min.z, b.max.z) * 1.03; cam.left = -w; cam.right = w; cam.top = h; cam.bottom = 0; cam.updateProjectionMatrix(); sc.add(g); sc.updateMatrixWorld(true); const x = (i % nx) * N, y = Math.floor(i / nx) * N; rt.viewport.set(x + 3, y, N - 6, N - 3); rt.scissor.set(x, y, N, N); r.setRenderTarget(rt); r.render(sc, cam); sc.remove(g); out[n] = { i, h, w }; });
    r.setRenderTarget(null); r.autoClear = au; r.shadowMap.autoUpdate = true; r.setClearColor(old, oa); this.rt = rt; this.nx = nx; this.ny = ny; this.fiche = out;
  }
  // L : [{ x, y, z, s, sy, c, nom }] ; dessinés comme des panneaux tournés vers la caméra
  panneaux(L, { cote = 512, loin = 1500, pres = 1 } = {}) {
    const G = new Map(); for (const i of L) { const k = Math.floor(i.x / cote) + ',' + Math.floor(i.z / cote); if (!G.has(k)) G.set(k, []); G.get(k).push(i); }
    const m = new THREE.MeshLambertMaterial({ alphaTest: 0.36 }), u = { tP: { value: this.rt.texture }, uD: this.uD, uLoin: { value: loin } }; m.defines = { NO_FADE: 1 };
    m.onBeforeCompile = (sh) => {
      share(sh, u); sh.vertexShader = `attribute vec4 aP; attribute vec4 aC; attribute vec4 aS; uniform float uD, uLoin; varying vec2 vQ; varying vec3 vT; varying float vH;\n` + sh.vertexShader
        .replace('#include <beginnormal_vertex>', `vec3 vv = cameraPosition - aP.xyz; float dd = length(vv.xz); vec3 rt = vec3(vv.z, 0., -vv.x) / max(dd, .01); vec3 objectNormal = normalize(rt * position.x * .9 + vec3(vv.x, 0., vv.z) / max(dd, .01) * .45 + vec3(0., .35 + position.y * .8, 0.));`)
        .replace('#include <begin_vertex>', `float k = smoothstep(uD * ${pres.toFixed(2)} - 26., uD * ${pres.toFixed(2)} - 10., dd) * step(dd, uLoin); vec3 transformed = aP.xyz + (rt * position.x * aS.x + vec3(0., position.y * aS.y, 0.)) * aP.w; if (k < .5) transformed = vec3(0., -9999., 0.); float cs = aC.w * 255.; vec2 qq = vec2(position.x * (fract(aP.x * 7.3) < .5 ? 1. : -1.) * .488 + .5, position.y * .985 + .002); vQ = (vec2(mod(cs, ${this.nx}.), floor(cs / ${this.nx}. + .001)) + qq) / vec2(${this.nx}., ${this.ny}.); vT = aC.rgb * 2.; vH = position.y;`);
      sh.fragmentShader = 'uniform sampler2D tP; varying vec2 vQ; varying vec3 vT; varying float vH;\n' + sh.fragmentShader.replace('#include <map_fragment>', 'vec4 ph = texture2D(tP, vQ); diffuseColor = vec4(ph.rgb / max(ph.a, .35) * vT * mix(.62, 1.12, vH), ph.a);').replace('#include <normal_fragment_begin>', 'float faceDirection = 1.; vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;'); };
    m.customProgramCacheKey = () => 'panneau' + pres + loin; const base = new THREE.PlaneGeometry(2, 1).translate(0, 0.5, 0);
    for (const A of G.values()) {
      const g = new THREE.InstancedBufferGeometry(); g.index = base.index; for (const k of ['position', 'normal', 'uv']) g.setAttribute(k, base.attributes[k]); const P = new Float32Array(A.length * 4), K = new Uint8Array(A.length * 4), S = new Float32Array(A.length * 4), b = new THREE.Box3();
      A.forEach((i, n) => { const f = this.fiche[i.nom]; P.set([i.x, i.y - 0.1, i.z, i.s], n * 4); K.set([i.c.r * 127, i.c.g * 127, i.c.b * 127, f.i].map((v) => Math.max(0, Math.min(255, v))), n * 4); S.set([f.w, f.h * (i.sy || 1), 0, 0], n * 4); b.expandByPoint(p.set(i.x, i.y, i.z)); b.expandByPoint(p.set(i.x, i.y + f.h * i.s, i.z)); });
      g.setAttribute('aP', new THREE.InstancedBufferAttribute(P, 4)); g.setAttribute('aC', new THREE.InstancedBufferAttribute(K, 4, true)); g.setAttribute('aS', new THREE.InstancedBufferAttribute(S, 4)); g.instanceCount = A.length; const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.matrixAutoUpdate = false; this.g.add(o); const sp = b.getBoundingSphere(new THREE.Sphere()); sp.radius += 12; this.imp.push({ m: o, sp, c: sp.center.clone(), loin });
    }
  }
}
