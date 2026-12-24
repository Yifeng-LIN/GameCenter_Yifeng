// Le terrain : collines, berges, plage, montagnes au loin, et la mer d’herbe qui suit le joueur.
// Un seul champ de données (altitude, place libre, prairie, couleur) sert au sol, à l’herbe, à l’eau et aux objets.
import * as THREE from 'three';
import { U, share, ombreSommet, tex, noise, fbm, smooth, lerp, rng } from './shared.js';

export class Land {
  // o = { cx, cz, half, step, far, roads:[pts], keep:[[x,z,r]], roadW, height(x,z,clear), color(x,z,h,slope,clear,out), grass(x,z,clear) → place pour l’herbe }
  constructor(scene, o) {
    Object.assign(this, o); this.scene = scene; const n = this.n = Math.round(o.half * 2 / o.step) + 1;
    this.x0 = o.cx - o.half; this.z0 = o.cz - o.half;
    // 1) distance libre (jusqu’à la route ou à un endroit réservé)
    const cl = this.clearF = new Float32Array(n * n).fill(60);
    const splat = (px, pz, r, reach = 60) => {
      const i0 = Math.max(0, Math.floor((px - r - reach - this.x0) / o.step)), i1 = Math.min(n - 1, Math.ceil((px + r + reach - this.x0) / o.step));
      const j0 = Math.max(0, Math.floor((pz - r - reach - this.z0) / o.step)), j1 = Math.min(n - 1, Math.ceil((pz + r + reach - this.z0) / o.step));
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const d = Math.hypot(this.x0 + i * o.step - px, this.z0 + j * o.step - pz) - r; if (d < cl[j * n + i]) cl[j * n + i] = d; }
    };
    this.roadF = null;
    for (const R of o.roads) for (let i = 0; i < R.length; i += 2) splat(R[i].x, R[i].z, o.roadW, 44);
    this.roadF = cl.slice(); // distance à la route seule (pour l’herbe et la terre du bord)
    for (const [x, z, r] of o.keep) splat(x, z, r);
    // 2) altitude
    const H = this.H = new Float32Array(n * n);
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) H[j * n + i] = o.height(this.x0 + i * o.step, this.z0 + j * o.step, cl[j * n + i]);
    this.build();
  }
  samp(F, x, z) {
    const n = this.n; let u = (x - this.x0) / this.step, v = (z - this.z0) / this.step;
    u = Math.min(n - 1.001, Math.max(0, u)); v = Math.min(n - 1.001, Math.max(0, v));
    const i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, k = j * n + i;
    return (F[k] * (1 - a) + F[k + 1] * a) * (1 - b) + (F[k + n] * (1 - a) + F[k + n + 1] * a) * b;
  }
  at(x, z) { return this.samp(this.H, x, z); }
  clear(x, z) { return this.samp(this.clearF, x, z); }
  road(x, z) { return this.samp(this.roadF, x, z); }

  // tond l’herbe sous les objets : tests = [{ box:[x0,z0,x1,z1], in(x,z) }]
  mow(tests) {
    const { n, step } = this, d = this.tField.image.data;
    for (const t of tests) for (let j = Math.max(0, Math.floor((t.box[1] - this.z0) / step)); j <= Math.min(n - 1, Math.ceil((t.box[3] - this.z0) / step)); j++) for (let i = Math.max(0, Math.floor((t.box[0] - this.x0) / step)); i <= Math.min(n - 1, Math.ceil((t.box[2] - this.x0) / step)); i++) if (t.in(this.x0 + i * step, this.z0 + j * step)) d[(j * n + i) * 4 + 1] = THREE.DataUtils.toHalfFloat(-1);
    this.tField.needsUpdate = true;
  }

  build() {
    const { n, step, cx, cz, half } = this, scene = this.scene;
    // grille : fine au centre, de plus en plus large vers l’horizon
    const ring = 46, N = n + ring * 2, ax = new Float32Array(N);
    for (let i = 0; i < N; i++) { const k = i < ring ? ring - i : i >= n + ring ? i - (n + ring) + 1 : 0; const out = k ? step * k + (this.far - half - step * ring) * Math.pow(k / ring, 1.9) : 0; ax[i] = i < ring ? -half - out : i >= n + ring ? half + out : -half + (i - ring) * step; }
    const hh = new Float32Array(N * N), P = new Float32Array(N * N * 3), C = new Float32Array(N * N * 3), M = new Float32Array(N * N * 4), NR = new Float32Array(N * N * 3);
    const ins = (i, j) => i >= ring && j >= ring && i < n + ring && j < n + ring;
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) hh[j * N + i] = ins(i, j) ? this.H[(j - ring) * n + i - ring] : this.height(cx + ax[i], cz + ax[j], 60);
    const out = { c: new THREE.Color(), m: [1, 0, 0, 0], g: 1 }; const fN = n;
    const F1 = new Float32Array(fN * fN * 4), F2 = new Uint8Array(fN * fN * 4);
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const k = j * N + i, x = cx + ax[i], z = cz + ax[j], h = hh[k];
      const il = Math.max(0, i - 1), ir = Math.min(N - 1, i + 1), jl = Math.max(0, j - 1), jr = Math.min(N - 1, j + 1);
      let nx = -(hh[j * N + ir] - hh[j * N + il]) / (ax[ir] - ax[il]), nz = -(hh[jr * N + i] - hh[jl * N + i]) / (ax[jr] - ax[jl]); const l = Math.hypot(nx, 1, nz); nx /= l; nz /= l;
      P.set([x, h, z], k * 3); NR.set([nx, 1 / l, nz], k * 3);
      const inside = ins(i, j), q = inside ? (j - ring) * n + i - ring : -1;
      out.m[0] = 1; out.m[1] = out.m[2] = out.m[3] = 0; out.g = 1;
      this.color(x, z, h, 1 / l, inside ? this.clearF[q] : 60, inside ? this.roadF[q] : 60, out);
      C.set([out.c.r, out.c.g, out.c.b], k * 3); M.set(out.m, k * 4);
      if (inside) { F1.set([h, out.g, out.flower ?? 0, 0], q * 4); const s = out.c.clone().convertLinearToSRGB(); F2.set([s.r * 255, s.g * 255, s.b * 255, 255].map((v) => Math.max(0, Math.min(255, v))), q * 4); }
    }
    const f16 = new Uint16Array(F1.length); for (let i = 0; i < F1.length; i++) f16[i] = THREE.DataUtils.toHalfFloat(F1[i]);
    const mk = (d, type, cs) => { const t = new THREE.DataTexture(d, fN, fN, THREE.RGBAFormat, type); t.minFilter = t.magFilter = THREE.LinearFilter; if (cs) t.colorSpace = cs; t.needsUpdate = true; return t; };
    this.tField = mk(f16, THREE.HalfFloatType); this.tColor = mk(F2, THREE.UnsignedByteType, THREE.SRGBColorSpace);
    this.uField = { tField: { value: this.tField }, tLand: { value: this.tColor }, uBox: { value: new THREE.Vector4(this.x0 - step / 2, this.z0 - step / 2, 1 / (fN * step), 0) } };

    // matière du sol : la couleur vient du champ, les photos ajoutent le grain et le relief
    const mat = this.mat = new THREE.MeshLambertMaterial({ vertexColors: true });
    mat.defines = { NO_FADE: 1 };
    const D = this.details || ['herbe', 'sable', 'roche'];
    const T = { tG: { value: tex(D[0] + '_c') }, tS: { value: tex(D[1] + '_c') }, tR: { value: tex(D[2] + '_c') }, tGn: { value: tex(D[0] + '_n', { srgb: false }) }, tRn: { value: tex(D[2] + '_n', { srgb: false }) } };
    mat.onBeforeCompile = (sh) => {
      share(sh, T);
      sh.vertexShader = 'attribute vec4 aMix; varying vec4 vMix; varying vec3 vWn;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vMix = aMix; vWn = normal;');
      sh.fragmentShader = 'varying vec4 vMix; varying vec3 vWn; uniform sampler2D tG, tS, tR, tGn, tRn;\n' + sh.fragmentShader
        .replace('#include <color_fragment>', `#include <color_fragment>
          vec2 gp = vFogW.xz; float far = smoothstep(18., 90., length(vFogW - cameraPosition)); vec3 gx = dFdx(vFogW), gy = dFdy(vFogW);
          vec3 g2 = texture2D(tG, gp * .051 + .3).rgb, det = g2 * 1.26;
          if (far < .995 && vMix.z < .99) det = mix(textureGrad(tG, gp * .23, gx.xz * .23, gy.xz * .23).rgb * g2 * 1.62, det, far);
          // sable et roche : lus seulement là où il y en a
          if (vMix.y > .004) { vec3 dS = textureGrad(tS, gp * .16, gx.xz * .16, gy.xz * .16).rgb * 1.26; det = mix(det, dS, clamp(vMix.y + (dS.r - 1.) * .5 * vMix.y * (1. - vMix.y) * 4., 0., 1.)); }
          if (vMix.z > .004) { vec3 an = abs(vWn); vec3 dR = textureGrad(tR, vFogW.xz * .07, gx.xz * .07, gy.xz * .07).rgb * an.y;
            if (an.y < .93) dR += textureGrad(tR, vFogW.zy * .07, gx.zy * .07, gy.zy * .07).rgb * an.x + textureGrad(tR, vFogW.xy * .07, gx.xy * .07, gy.xy * .07).rgb * an.z; else dR *= (an.x + an.y + an.z) / an.y;
            dR *= 1.26 / (an.x + an.y + an.z); det = mix(det, dR * dR, vMix.z); }
          diffuseColor.rgb *= det;`)
        .replace('#include <normal_fragment_maps>', `{ vec3 tn = vec3(0.); if (far < .995 && vMix.z < .99) tn += (textureGrad(tGn, gp * .23, gx.xz * .23, gy.xz * .23).xyz * 2. - 1.) * (1. - vMix.z) * .8; if (vMix.z > .004) tn += (textureGrad(tRn, gp * .07, gx.xz * .07, gy.xz * .07).xyz * 2. - 1.) * vMix.z * 1.3; tn.xy *= 1. - far * .7;
          normal = normalize(normal + (viewMatrix * vec4(tn.x, 0., -tn.y, 0.)).xyz * .75); }`);
    };
    // le sol est découpé en carrés pour ne dessiner que ceux qu’on voit
    const B = 8, g0 = (i) => Math.floor(i * (N - 1) / B); this.group = new THREE.Group(); scene.add(this.group);
    const pa = new THREE.BufferAttribute(P, 3), na = new THREE.BufferAttribute(NR, 3), ca = new THREE.BufferAttribute(C, 3), ma = new THREE.BufferAttribute(M, 4);
    for (let bj = 0; bj < B; bj++) for (let bi = 0; bi < B; bi++) {
      const idx = [], v = new THREE.Vector3(), box = new THREE.Box3();
      for (let j = g0(bj); j < g0(bj + 1); j++) for (let i = g0(bi); i < g0(bi + 1); i++) { const a = j * N + i; if ((i + j) % 2) idx.push(a, a + N, a + 1, a + 1, a + N, a + N + 1); else idx.push(a, a + N, a + N + 1, a, a + N + 1, a + 1); }
      for (const a of idx) box.expandByPoint(v.fromArray(P, a * 3));
      const g = new THREE.BufferGeometry(); g.setAttribute('position', pa); g.setAttribute('normal', na); g.setAttribute('color', ca); g.setAttribute('aMix', ma); g.setIndex(idx);
      g.boundingBox = box; g.boundingSphere = box.getBoundingSphere(new THREE.Sphere());
      const m = new THREE.Mesh(g, mat); m.receiveShadow = true; m.matrixAutoUpdate = false; m.renderOrder = 1; this.group.add(m); // dessiné après les objets : ce qui est caché ne coûte rien
    }
  }
}

// ---------- herbe et fleurs : un tapis qui se déplace avec le joueur ----------
const GV = `uniform sampler2D tField, tLand; uniform vec4 uBox; uniform vec3 uC; uniform float uS, uTall, uWind, uTime, uAlgue; uniform vec4 uPush[2]; attribute vec4 aOff; attribute vec2 aB; varying vec3 vG;`;
export class Grass {
  constructor(scene) {
    this.group = new THREE.Group(); scene.add(this.group); this.cur = null;
    this.u = { tField: { value: null }, tLand: { value: null }, uBox: { value: new THREE.Vector4() }, uC: { value: new THREE.Vector3() }, uPush: { value: [new THREE.Vector4(), new THREE.Vector4()] } };
    const r = rng(5);
    // une touffe = 4 brins courbés
    const blade = (pos, bend, ang, w, h, ox, oz) => { const c = Math.cos(ang), s = Math.sin(ang), i0 = pos.p.length / 3;
      [[-1, 0], [1, 0], [-0.8, 0.45], [0.8, 0.45], [0, 1]].forEach(([k, t]) => { const x = k * w, y = t * h, z = bend * t * t; pos.p.push(ox + x * c + z * s, y, oz - x * s + z * c); pos.b.push(t, h); });
      pos.i.push(i0, i0 + 1, i0 + 2, i0 + 1, i0 + 3, i0 + 2, i0 + 2, i0 + 3, i0 + 4); };
    const T = { p: [], b: [], i: [] };
    for (let k = 0; k < 4; k++) blade(T, 0.18 + r() * 0.3, k * 1.7 + r(), 0.055 + r() * 0.02, 0.62 + r() * 0.5, (r() - 0.5) * 0.42, (r() - 0.5) * 0.42);
    this.tuft = this.make(T, 30000, 78, 1, `
       float gust = sin(w.x * .11 + uTime * 1.3 + sin(w.y * .07) * 2.) * .5 + sin(w.x * .23 - w.y * .19 + uTime * 2.1) * .3;
       float sway = (gust * .34 + sin(uTime * 4. + rnd * 40.) * .05) * uWind * t * t;
       p.x += sway; p.z += sway * .6; p.y *= 1. - abs(sway) * .25;
       if (uAlgue > 0.) { p.x += (sin(t * 5. - uTime * 1.9 + rnd * 6. + w.x * .3) * .2 + sin(uTime * .7 + w.y * .15) * .25) * t * uAlgue; p.z += cos(t * 4. - uTime * 1.5 + rnd * 9.) * .16 * t * uAlgue; }
       vG = mix(base * .60, base * vec3(1.34, 1.30, .98) + vec3(.012, .016, 0.), t) * (.88 + rnd * .24) * (1. + max(gust, 0.) * .22 * t);`, new THREE.MeshLambertMaterial({ side: THREE.DoubleSide }));
    // fleurs : tige + 5 pétales + cœur
    const Fl = { p: [], b: [], i: [] };
    blade(Fl, 0.05, 0, 0.02, 1, 0, 0);
    for (let k = 0; k < 6; k++) { const a = k / 6 * 6.283, i0 = Fl.p.length / 3, c = Math.cos(a), s = Math.sin(a), q = (R, da, y) => { Fl.p.push(Math.cos(a + da) * R, y, Math.sin(a + da) * R); Fl.b.push(2, 1); }; q(0.02, 0, 0.98); q(0.14, 0.42, 1.03); q(0.19, 0, 1.06); q(0.14, -0.42, 1.03); Fl.i.push(i0, i0 + 1, i0 + 2, i0, i0 + 2, i0 + 3); void c; void s; }
    { const i0 = Fl.p.length / 3; Fl.p.push(0, 1.08, 0); Fl.b.push(3, 1); for (let k = 0; k < 6; k++) { const a = k / 6 * 6.283; Fl.p.push(Math.cos(a) * 0.055, 1.02, Math.sin(a) * 0.055); Fl.b.push(3, 1); } for (let k = 0; k < 6; k++) Fl.i.push(i0, i0 + 1 + (k + 1) % 6, i0 + 1 + k); }
    this.flower = this.make(Fl, 5200, 84, 0, `
       float sway = sin(uTime * 1.6 + w.x * .2 + rnd * 6.) * .09 * uWind * min(t, 1.); p.x += sway; p.z += sway * .5;
       float pick = fract(rnd * 7.13 + floor(texture2D(tField, uv0).z * 6.) * .37);
       vec3 fc = pick < .28 ? vec3(.95,.93,.88) : pick < .5 ? vec3(1.,.62,.04) : pick < .7 ? vec3(.85,.10,.09) : pick < .86 ? vec3(.36,.22,.80) : vec3(.95,.30,.48);
       vG = t < 1.5 ? base * mix(.6, 1.1, t) : t < 2.5 ? fc : vec3(.95, .55, .05);`, new THREE.MeshLambertMaterial({ side: THREE.DoubleSide }));
  }
  make(T, N, S, tuft, body, mat) {
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(T.p, 3)); g.setAttribute('aB', new THREE.Float32BufferAttribute(T.b, 2)); g.setIndex(T.i);
    g.setAttribute('normal', new THREE.Float32BufferAttribute(T.p.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
    const r = rng(tuft ? 11 : 12), off = new Float32Array(N * 4); for (let i = 0; i < N; i++) off.set([r(), r(), r(), r() * 6.283], i * 4);
    g.setAttribute('aOff', new THREE.InstancedBufferAttribute(off, 4)); g.instanceCount = N;
    const own = { uS: { value: S }, uTall: { value: 1 }, uAlgue: { value: 0 } }; // uAlgue : au fond de la mer, de longs rubans qui ondulent
    mat.defines = { NO_FADE: 1 }; mat.onBeforeCompile = (sh) => {
      share(sh, this.u); Object.assign(sh.uniforms, own); ombreSommet(sh);
      sh.vertexShader = GV + '\n' + sh.vertexShader.replace('#include <begin_vertex>', `
        vec2 w = aOff.xy * uS; w += uS * floor((uC.xz - w) / uS + .5); vec2 uv0 = (w - uBox.xy) * uBox.z; vec4 f = texture2D(tField, uv0);
        float rnd = aOff.z, t = aB.x; vec3 base = texture2D(tLand, uv0).rgb; float dc = length(w - uC.xz);
        float k = smoothstep(0., 1., f.y - rnd * .5) * smoothstep(uS * .5, uS * .38, dc);
        ${tuft ? '' : 'k *= step(rnd, f.z);'}
        vec3 p = position; float ca = cos(aOff.w), sa = sin(aOff.w); p.xz = mat2(ca, sa, -sa, ca) * p.xz;
        ${tuft ? 'p.xz *= 1. + dc * .016; p.y *= (.55 + rnd * .55 + f.z * .5) * k;' : 'p *= (.75 + rnd * .5) * k;'}
        p *= uTall;
        ${body}
        for (int i = 0; i < 2; i++) { vec2 dv = w - uPush[i].xy; float dl = length(dv); float pu = smoothstep(1.7, .3, dl) * min(t, 1.); p.xz += dv / max(dl, .01) * pu * .55; p.y *= 1. - pu * .55; }
        vec3 transformed = vec3(w.x + p.x, f.x - .04 + p.y, w.y + p.z); if (k < .03) transformed = vec3(0., -9999., 0.);`);
      sh.fragmentShader = 'varying vec3 vG;\n' + sh.fragmentShader.replace('#include <color_fragment>', 'diffuseColor.rgb = vG;').replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n normal = normalize((viewMatrix * vec4(0., 1., 0., 0.)).xyz);');
    };
    mat.customProgramCacheKey = () => 'grass' + tuft;
    const m = new THREE.Mesh(g, mat); m.frustumCulled = false; m.receiveShadow = true; m.userData.full = N; m.userData.own = own; this.group.add(m); return m;
  }
  use(land) { this.cur = land; this.group.visible = !!land; if (land) { this.u.tField.value = land.tField; this.u.tLand.value = land.tColor; this.u.uBox.value.copy(land.uField.uBox.value); this.tuft.userData.own.uTall.value = land.tall || 1; this.tuft.userData.own.uAlgue.value = land.algue || 0; } this.compte(); }
  // land.herbe : part des touffes dessinées dans ce monde (1 par défaut)
  compte() { for (const m of [this.tuft, this.flower]) m.geometry.instanceCount = Math.floor(m.userData.full * (this.kq || 1) * ((this.cur && this.cur.herbe) ?? 1)); }
  setQuality(q) { this.kq = { high: 1, medium: 0.6, low: 0.3 }[q]; this.compte(); }
  update(cam, ducks, focus) {
    if (!this.cur) return;
    const c = this.u.uC.value, d = this._d || (this._d = new THREE.Vector3()); cam.getWorldDirection(d); d.y = 0; d.normalize();
    c.copy(cam.position).addScaledVector(d, 31); void focus;
    ducks.forEach((k, i) => this.u.uPush.value[i].set(k.pos.x, k.pos.z, 0, 0));
  }
}

// ---------- eau : profondeur, vagues, reflet des vrais nuages, écume au bord ----------
let waveTex = null;
function waves() {
  if (waveTex) return waveTex;
  const S = 256, d = new Uint8Array(S * S * 4), h = new Float32Array(S * S), r = rng(3), W = [];
  for (let i = 0; i < 46; i++) { const a = r() * 6.283, f = 2 + Math.floor(Math.pow(r(), 1.6) * 17); W.push([Math.round(Math.cos(a) * f), Math.round(Math.sin(a) * f), r() * 6.283, 1 / (1 + f * 0.55)]); }
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { let s = 0; for (const [u, v, p, a] of W) { const q = Math.sin((u * x + v * y) / S * 6.28318 + p); s += (1 - Math.abs(q)) * a * 0.5 + q * a * 0.5; } h[y * S + x] = s; }
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const k = y * S + x, dx = h[y * S + (x + 1) % S] - h[y * S + (x + S - 1) % S], dy = h[((y + 1) % S) * S + x] - h[((y + S - 1) % S) * S + x]; d.set([128 - dx * 260, 128 - dy * 260, 128 + h[k] * 20, 255].map((v) => Math.max(0, Math.min(255, v))), k * 4); }
  const t = waveTex = new THREE.DataTexture(d, S, S); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; return t;
}
export function makeWater(scene, land, R, { size = 1600, level = -0.35, x = 0, z = 0, shallow = 0x3fb6b0, deep = 0x0d5f8c, geo } = {}) {
  const u = { ...U, ...land.uField, tW: { value: waves() }, tSky: R.skyU.tSky, uRot: R.skyU.uRot, uLevel: { value: level }, uShal: { value: new THREE.Color(shallow) }, uDeep: { value: new THREE.Color(deep) }, fogColor: { value: new THREE.Color() }, fogNear: { value: 1 }, fogFar: { value: 2 } };
  const m = new THREE.ShaderMaterial({ uniforms: u, transparent: true, fog: true, defines: { NO_FADE: 1, NO_CAUST: 1 }, toneMapped: false,
    vertexShader: '#include <fog_pars_vertex>\n void main(){ vec4 mvPosition = modelViewMatrix * vec4(position, 1.); gl_Position = projectionMatrix * mvPosition;\n#include <fog_vertex>\n}',
    fragmentShader: `#include <fog_pars_fragment>
     uniform sampler2D tW, tSky, tField; uniform vec4 uBox; uniform float uRot, uLevel; uniform vec3 uShal, uDeep;
     void main(){ vec3 V = vFogW - cameraPosition; float dist = length(V); V /= dist; vec2 p = vFogW.xz; float T = uTime;
      vec2 uvF = (p - uBox.xy) * uBox.z; vec2 o = step(vec2(.004), uvF) * step(uvF, vec2(.996));
      float dep = mix(6., uLevel - texture2D(tField, clamp(uvF, .003, .997)).x, o.x * o.y);
      vec3 a = texture2D(tW, p * .045 + vec2(T * .012, T * .007)).xyz, b = texture2D(tW, p.yx * .083 - vec2(T * .013, -T * .010)).xyz, c = texture2D(tW, p * .011 + vec2(-T * .003, T * .004)).xyz;
      vec2 s = (a.xy + b.xy + c.xy * 1.2 - 1.6) * mix(.62, .22, smoothstep(10., 160., dist)); vec3 n = normalize(vec3(s.x, 1., s.y));
      float fr = .025 + .975 * pow(1. - max(dot(-V, n), 0.), 5.); fr = min(fr, .72);
      vec3 r = reflect(V, n); r.y = abs(r.y) + .02; r = normalize(r); vec2 su = vec2(atan(r.z, r.x) / 6.283185 + uRot, clamp(1. - acos(r.y) / 3.14159265 * 2048. / 1040., .02, .99));
      vec3 sk = textureLod(tSky, su, 2.5).rgb; sk = sk * sk * 1.5 + sk * .25; sk = mix(sk, uFogCol, smoothstep(.2, 0., r.y) * .7);
      float k = 1. - exp(-max(dep, 0.) * .85); vec3 col = mix(uShal, uDeep, smoothstep(.1, 1., k)) * (.75 + .35 * (a.z + b.z - .5));
      col = mix(col, sk, fr);
      float sp = pow(max(dot(r, uSunDir), 0.), 420.) * 9. + pow(max(dot(r, uSunDir), 0.), 40.) * .18; col += vec3(1., .88, .66) * sp;
      float fo = smoothstep(.42, .0, dep + (a.z - .5) * .5 + sin(T * .9 + p.x * .3 + p.y * .2) * .06); float ln = smoothstep(.05, .0, abs(dep - .62 - sin(T * .7 + (p.x + p.y) * .12) * .14) - (b.z - .5) * .16) * .5;
      col = mix(col, vec3(.95, .98, 1.), clamp(fo + ln, 0., 1.) * .8);
      gl_FragColor = vec4(col, clamp(mix(.35, 1., k) + fr + fo, 0., 1.) * smoothstep(-.02, .06, dep));
      #include <fog_fragment>
     }` });
  const g = geo || new THREE.PlaneGeometry(size, size); if (!geo) g.rotateX(-Math.PI / 2);
  const w = new THREE.Mesh(g, m); w.position.set(x, level, z); scene.add(w); w.userData.u = u; return w;
}

// ---------- chemin : ruban de pavés + bordure de pierres une par une ----------
export function makeRoad(scene, samples, wid, material, land, { stones = 0xd8cfbd, y = 0.05, wob = 0, gap = 0.8, skip } = {}) {
  const pos = [], idx = [], uvs = [], nor = [], st = []; let v = 0, acc = 0; const r = rng(9), t = new THREE.Vector3();
  const COL = 5;
  for (let i = 0; i < samples.length; i++) {
    const p = samples[i], q = samples[Math.min(i + 1, samples.length - 1)], o = samples[Math.max(i - 1, 0)]; const dl = i ? p.distanceTo(o) : 0; v += dl; acc += dl;
    t.subVectors(q, o).normalize(); const nx = -t.z, nz = t.x, w = wid * (1 + Math.sin(i * 0.37) * wob);
    for (let k = 0; k < COL; k++) { const s = 1 - k / (COL - 1) * 2, x = p.x + nx * w * s, z = p.z + nz * w * s; pos.push(x, land.at(x, z) + y + (1 - s * s) * 0.05, z); nor.push(nx * s * 0.08, 1, nz * s * 0.08); uvs.push((s * w) / 5.2, v / 5.2); }
    if (i) for (let k = 0; k < COL - 1; k++) { const a = (i - 1) * COL + k; idx.push(a, a + COL, a + 1, a + 1, a + COL, a + COL + 1); }
    if (acc >= gap && stones) { acc = 0; for (const s of [-1, 1]) { const x = p.x + nx * (w + 0.12) * s, z = p.z + nz * (w + 0.12) * s; if (skip && skip(x, z)) continue; st.push([x, land.at(x, z), z, Math.atan2(t.x, t.z) + (r() - 0.5) * 0.2, 0.85 + r() * 0.35, 0.8 + r() * 0.45]); } }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2)); g.setIndex(idx);
  material.defines = { ...material.defines, NO_FADE: 1 }; const m = new THREE.Mesh(g, material); m.receiveShadow = true; scene.add(m);
  return { mesh: m, stones: st };
}
export { noise, fbm, smooth, lerp };
