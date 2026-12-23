// Image du campus. La lumière du ciel couvert est déjà calculée dans chaque sommet : aucune ombre à dessiner, donc rapide.
import * as THREE from 'three';
const V3 = THREE.Vector3, A = new URL('../assets/campus/', import.meta.url).href;
const charge = (n, srgb, rep) => new THREE.TextureLoader().loadAsync(A + n).then((t) => { t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t; });
const FIN = '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n';
const CIEL = `uniform sampler2D tC; vec3 ciel(vec3 d, float b) { vec2 u = vec2(atan(d.z, d.x) * .15915494 + .5, acos(clamp(d.y, -1., 1.)) * .31830989); vec3 c = textureLod(tC, vec2(u.x, 1. - u.y), b).rgb; return c * c * 1.6; }`;
const BRUME = 'uniform vec3 uB; vec3 brume(vec3 c, float d) { return mix(c, uB, 1. - exp(-max(0., d - 40.) * .00095)); }';
// Un mur entre la caméra et le caneton (uMur.x) : tout ce qui est devant lui est coupé net. Un feuillage ou une rambarde s’efface en points. Le sol (uMur.y) reste entier.
const TROU = `uniform vec3 uHero, uMur; void trou(vec3 p) { if (p.y < uMur.y + .1) return; vec2 q = uHero.xz - cameraPosition.xz; float m = length(q); if (uMur.x > 0. && dot(p.xz - cameraPosition.xz, q / m) < (m - .5) * uMur.x) discard;
  vec3 ab = uHero - cameraPosition; float L = length(ab); ab /= L; vec3 ap = p - cameraPosition; float t = dot(ap, ab);
  if (t < L - .42) { float R = mix(.3, .8, max(0., t) / L); if (smoothstep(R * .55, R, length(ap - ab * t)) * 1.02 < fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) + .02) discard; } }`;

export async function monde(M, buf, scene, avance) {
  const [tC, tS, tM, tF] = await Promise.all([charge('ciel.webp', false, true), charge('sol.webp', false, true), charge('mur.webp', false, true), charge('feuilles.webp', false)]); avance(0.85);
  const U = { tC: { value: tC }, tS: { value: tS }, tM: { value: tM }, tF: { value: tF }, uB: { value: new THREE.Color(0.6, 0.62, 0.64) }, uT: { value: 0 }, uH: { value: 26 }, uHero: { value: new V3(0, -999, 0) }, uMur: { value: new V3(0, -999, 0) } }, W = {};
  const vue = (T, [o, n]) => new T(buf, o + 4 + new DataView(buf).getUint32(0, true), n); W.vue = vue;
  const attr = (g, nom, a, k, norm) => g.setAttribute(nom, new THREE.BufferAttribute(a, k, norm)), groupe = new THREE.Group(); scene.add(groupe);

  // ---------- murs, sols, meubles ----------
  const mur = (loin) => new THREE.ShaderMaterial({ uniforms: U, vertexShader: `attribute vec4 n4; ${loin ? 'attribute vec2 uv2; varying vec2 vU;' : ''} attribute vec4 teinte; varying vec3 vC; varying vec3 vP; varying vec2 vV; varying float vK;
    void main() { vec4 w = modelMatrix * vec4(position, 1.); vP = w.xyz; vC = teinte.rgb * teinte.rgb * 2.5; vK = n4.w; vec3 n = abs(n4.xyz); vV = n.y > 80. ? w.xz : vec2(dot(w.xz, normalize(vec2(-n4.z, n4.x))), w.y); ${loin ? 'vU = uv2 * 600.;' : ''} gl_Position = projectionMatrix * viewMatrix * w; }`,
  fragmentShader: `uniform sampler2D tS; uniform sampler2D tM; varying vec3 vC; varying vec3 vP; varying vec2 vV; varying float vK; ${loin ? 'varying vec2 vU;' : ''} ${BRUME} ${TROU}
    void main() { trou(vP); vec3 c = vC; float vD = distance(vP, cameraPosition); float k = floor(vK + .5), d = .5;
      if (k == 1.) { d = mix(.5, texture2D(tS, vV * .21).r, .75); c *= .84 + .34 * texture2D(tS, vV * .027).r; }
      else if (k == 2.) { d = mix(.5, texture2D(tM, vV * .17).r, .42); }
      else if (k == 3.) { d = texture2D(tS, vV * .43).g; float m = texture2D(tS, vV * .031).g; c = mix(c, c * vec3(1.7, 1.25, .85), smoothstep(.42, .62, m) * .65); }
      else if (k == 4.) { d = mix(.5, texture2D(tS, vV * .25).b, .9); }
      else if (k == 5.) { d = mix(.5, texture2D(tM, vV * .24).g, 1.05); }
      else if (k == 8.) { d = mix(.5, texture2D(tM, vV.yx * .5).b, .8); }
      ${loin ? 'else if (k == 6.) { vec2 g = fract(vU / vec2(2.7, 3.05)), q = floor(vU / vec2(2.7, 3.05)), f = fwidth(vU) / 2.8 + .001; vec2 s = smoothstep(vec2(.26, .3) - f, vec2(.26, .3) + f, g) * (1. - smoothstep(vec2(.74, .84) - f, vec2(.74, .84) + f, g)); float h = fract(sin(dot(q, vec2(12.98, 78.2))) * 43758.5); c = mix(c, vec3(.05, .06, .07) * (1. + h * 2.), s.x * s.y * smoothstep(.9, .3, f.x)); }' : ''}
      c *= .28 + d * 1.44; gl_FragColor = vec4(brume(c, vD), 1.); ${FIN} }` });
  const mP = mur(false), mL = mur(true);
  for (const c of M.ch) {
    const g = new THREE.BufferGeometry(), p = vue(Uint16Array, c.p); attr(g, 'position', p, 4, true); g.attributes.position.itemSize = 4; attr(g, 'n4', vue(Int8Array, c.n), 4, false); attr(g, 'teinte', vue(Uint8Array, c.c), 4, true); if (c.uv) attr(g, 'uv2', vue(Uint16Array, c.uv), 2, true);
    g.setIndex(new THREE.BufferAttribute(vue(Uint32Array, c.i), 1)); g.boundingSphere = new THREE.Sphere(new V3(0.5, 0.5, 0.5), 0.87); g.boundingBox = new THREE.Box3(new V3(), new V3(1, 1, 1));
    const m = new THREE.Mesh(g, c.uv ? mL : mP); m.position.set(...c.lo); m.scale.set(...c.sz); m.renderOrder = c.loin ? 2 : 1; m.updateMatrixWorld(); m.matrixAutoUpdate = false; groupe.add(m);
  }
  { // sol de la ville, sous la brume
    const g = new THREE.PlaneGeometry(5000, 5000, 1, 1).rotateX(-Math.PI / 2), m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: U, vertexShader: 'varying vec3 vP; void main() { vec4 w = modelMatrix * vec4(position, 1.); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }', fragmentShader: `uniform sampler2D tS; varying vec3 vP; ${BRUME} void main() { if (vP.x > 100. && vP.x < 200. && vP.z < -60. && vP.z > -200.) discard; float vD = distance(vP, cameraPosition), a = texture2D(tS, vP.xz * .004).g, b = texture2D(tS, vP.xz * .06).r; vec3 c = mix(vec3(.2, .195, .19), vec3(.11, .13, .06), smoothstep(.44, .56, a)) * (.6 + .8 * b); gl_FragColor = vec4(brume(c, vD), 1.); ${FIN} }` })); m.position.set(80, -4.6, -90); m.renderOrder = 3; scene.add(m);
  }
  { // ciel
    const g = new THREE.SphereGeometry(1, 48, 24), m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: U, side: THREE.BackSide, depthWrite: false, depthTest: true, vertexShader: 'varying vec3 vN; void main() { vN = position; vec4 p = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.); gl_Position = p.xyww; }', fragmentShader: `varying vec3 vN; uniform vec3 uB; ${CIEL} void main() { vec3 d = normalize(vN); vec3 c = ciel(vec3(d.x, max(d.y, .004), d.z), 0.); gl_FragColor = vec4(mix(uB, c, smoothstep(-.01, .09, d.y)), 1.); ${FIN} }` })); m.frustumCulled = false; m.renderOrder = 4; scene.add(m);
  }
  // ---------- vitrages : reflet du ciel, et l’on voit l’intérieur ----------
  {
    const c = M.verre, g = new THREE.BufferGeometry(); attr(g, 'position', vue(Uint16Array, c.p), 4, true); attr(g, 'n4', vue(Int8Array, c.n), 4, false); g.setIndex(new THREE.BufferAttribute(vue(Uint32Array, c.i), 1));
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
      vertexShader: 'attribute vec4 n4; varying vec3 vP; varying vec3 vN; varying float vK; void main() { vec4 w = modelMatrix * vec4(position, 1.); vP = w.xyz; vN = n4.xyz / 127.; vK = n4.w; gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: `varying vec3 vP; varying vec3 vN; varying float vK; ${CIEL} ${BRUME} ${TROU} void main() { trou(vP); vec3 v = vP - cameraPosition; float l = length(v); v /= l; vec3 n = normalize(vN); if (dot(n, v) > 0.) n = -n; n = normalize(n + .012 * vec3(sin(vP.y * 1.3 + vP.x), 0., cos(vP.y * 1.1 + vP.z))); float c = max(0., dot(-v, n)), F = min(1., (.045 + .955 * pow(1. - c, 5.)) * 1.35 + (vK > 1.5 ? .05 : .13)); vec3 r = reflect(v, n);
        vec3 s = ciel(vec3(r.x, max(r.y, .02), r.z), 1.); vec3 b = mix(vec3(.2, .21, .2), vec3(.36, .36, .35), .5 + .5 * sin(atan(r.z, r.x) * 9.)); s = mix(b, s, smoothstep(.02, .3, r.y)); if (vP.y < -.6) s = mix(s, b * .9, .5);
        float T = vK < .5 ? .72 : vK < 1.5 ? .5 : .8; gl_FragColor = vec4(brume(s, l), 1.); ${FIN} gl_FragColor = vec4(gl_FragColor.rgb * F, 1. - (1. - F) * T); }` })); m.position.set(...c.lo); m.scale.set(...c.sz); m.frustumCulled = false; m.renderOrder = 6; scene.add(m); W.verre = m;
  }
  // ---------- garde-corps : barreaux dessinés sans crénelage ----------
  {
    const c = M.gri, g = new THREE.BufferGeometry(); attr(g, 'position', vue(Float32Array, c.p), 3); attr(g, 'u2', vue(Float32Array, c.u), 2); attr(g, 'teinte', vue(Uint8Array, c.c), 4, true); g.setIndex(new THREE.BufferAttribute(vue(Uint32Array, c.i), 1));
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, side: THREE.DoubleSide, vertexShader: 'attribute vec2 u2; attribute vec4 teinte; varying vec2 vU; varying vec3 vC; varying float vD; varying vec3 vP; void main() { vP = position; vU = u2; vC = teinte.rgb * teinte.rgb * 2.5; vec4 v = viewMatrix * vec4(position, 1.); vD = length(v.xyz); gl_Position = projectionMatrix * v; }',
      fragmentShader: `varying vec2 vU; varying vec3 vC; varying float vD; varying vec3 vP; ${BRUME} ${TROU} float aire(float x, float w) { return floor(x) * w + min(fract(x), w); } void main() { trou(vP); float f = max(fwidth(vU.x), 1e-4), a = clamp((aire(vU.x + f * .5, vU.y) - aire(vU.x - f * .5, vU.y)) / f, 0., 1.); if (a < .01) discard; gl_FragColor = vec4(brume(vC, vD), a); ${FIN} }` })); m.frustumCulled = false; m.renderOrder = 7; scene.add(m);
  }
  // ---------- plantes : cartes de feuilles ----------
  const V = plantes(), D = M.porte, devantPorte = (x, z, r) => { if (!D) return false; const dx = x - D.x, dy = -z - D.y, h = dx * D.nx + dy * D.ny; return h > -0.3 && h < 5 && Math.abs(dx * D.ny - dy * D.nx) < 1.5 + r; }; avance(0.93);
  const mF = new THREE.ShaderMaterial({ uniforms: U, side: THREE.DoubleSide, alphaToCoverage: true, vertexShader: `attribute vec3 dec; attribute vec4 pos; attribute vec3 tail; attribute vec4 ton; attribute vec2 cl; varying vec2 vU; varying vec3 vC; varying float vD; varying float vL; varying vec3 vP; uniform float uT; uniform float uH;
    void main() { float c = cos(tail.y), s = sin(tail.y); vec3 p = dec * vec3(tail.x, tail.x * tail.z, tail.x); p = vec3(p.x * c + p.z * s, p.y, p.z * c - p.x * s); vec3 w = p + pos.xyz; float v = uT * 1.4 + w.x * .5 + w.z * .4; w.xz += vec2(sin(v), cos(v * .83)) * .022 * min(3., p.y);
      vU = uv; vL = cl.y; vC = ton.rgb * (.4 + 1.0 * cl.x) * (.82 + .36 * pos.w); vec4 q = viewMatrix * vec4(w, 1.); vD = length(q.xyz); if (ton.w > .5) { float g = 1. - smoothstep(uH * .72, uH, vD); w = pos.xyz + p * vec3(1., g, 1.); q = viewMatrix * vec4(w, 1.); } vP = w; gl_Position = projectionMatrix * q; }`,
  fragmentShader: `uniform sampler2D tF; varying vec2 vU; varying vec3 vC; varying float vD; varying float vL; varying vec3 vP; ${BRUME} ${TROU} void main() { trou(vP); vec3 c = vC; float a = 1.; if (vL > .5) { vec4 t = texture2D(tF, vU); float l = max(0., .5 * log2(max(dot(dFdx(vU), dFdx(vU)), dot(dFdy(vU), dFdy(vU))) * 1048576.)); a = t.a * (1. + l * .22); a = clamp((a - .5) / max(fwidth(a), .02) + .5, 0., 1.); if (a < .05) discard; c *= t.r * 2.; } else c = vec3(.13, .11, .09) * (.5 + vC.g * 2.); gl_FragColor = vec4(brume(c, vD), a); ${FIN} }` });
  const TON = { t0: [0.075, 0.1, 0.035], t1: [0.13, 0.15, 0.04], ol: [0.15, 0.175, 0.115], pi: [0.06, 0.085, 0.05], s0: [0.07, 0.115, 0.035], s1: [0.075, 0.1, 0.04], s2: [0.17, 0.07, 0.035], s3: [0.14, 0.165, 0.105], s4: [0.17, 0.16, 0.045], l0: [0.08, 0.13, 0.04], l1: [0.08, 0.11, 0.04], l2: [0.16, 0.075, 0.035], l3: [0.18, 0.17, 0.05], iv: [0.055, 0.1, 0.03], b0: [0.06, 0.085, 0.03], b1: [0.15, 0.13, 0.04], g0: [0.1, 0.13, 0.04], g1: [0.125, 0.145, 0.05] }, herbes = [];
  for (const k in M.veg) {
    const a = vue(Float32Array, M.veg[k]), n = a.length / 7, mod = V[k] || V.s0, herbe = k[0] === 'g', petit = herbe || k[0] === 'l';
    // rangées par cases, pour ne dessiner que ce qui est proche ou visible
    const cas = petit ? 12 : k[0] === 'b' ? 160 : 60, C = new Map(); for (let i = 0; i < n; i++) { if (devantPorte(a[i * 7], a[i * 7 + 2], herbe ? 0.35 : 0.9)) continue; const c = Math.floor(a[i * 7] / cas) + ',' + Math.floor(a[i * 7 + 2] / cas) + ',' + (a[i * 7 + 1] < -2 ? 1 : 0); (C.get(c) || C.set(c, []).get(c)).push(i); }
    for (const L of C.values()) {
      const g = new THREE.InstancedBufferGeometry(); for (const x in mod.attributes) g.setAttribute(x === 'position' ? 'dec' : x, mod.attributes[x]); g.setAttribute('position', mod.attributes.position); g.setIndex(mod.index); const P = new Float32Array(L.length * 4), T = new Float32Array(L.length * 3), O = new Float32Array(L.length * 4), b = new THREE.Box3(), q = new V3();
      L.forEach((i, j) => { const [x, y, z, s, r, sy, t] = a.subarray(i * 7, i * 7 + 7); P.set([x, y, z, t], j * 4); T.set([s, r, sy], j * 3); const c = TON[k]; O.set([c[0] * (0.85 + t * 0.35), c[1], c[2] * (0.8 + t * 0.4), herbe ? 1 : 0], j * 4); b.expandByPoint(q.set(x, y, z)); });
      g.setAttribute('pos', new THREE.InstancedBufferAttribute(P, 4)); g.setAttribute('tail', new THREE.InstancedBufferAttribute(T, 3)); g.setAttribute('ton', new THREE.InstancedBufferAttribute(O, 4)); g.instanceCount = L.length; b.expandByScalar(petit ? 1 : 6); g.boundingBox = b; g.boundingSphere = b.getBoundingSphere(new THREE.Sphere());
      const m = new THREE.Mesh(g, mF); m.renderOrder = herbe ? 1.5 : 1.2; scene.add(m); if (petit) herbes.push({ m, c: b.getCenter(new V3()), herbe });
    }
  }
  W.U = U; W.ciel = tC; W.maj = (t, cam) => { U.uT.value = t; const h = U.uH.value; for (const o of herbes) o.m.visible = Math.hypot(o.c.x - cam.x, o.c.y - cam.y, o.c.z - cam.z) < (o.herbe ? h : h * 2.2) + 8; };
  return W;
}

// ---------- modèles de plantes ----------
function hasard(s) { return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function plantes() {
  const PI = Math.PI, CASE = { large: [0, 0.5], fin: [0.5, 0.5], herbe: [0, 0], aig: [0.5, 0] };
  const atelier = (graine) => {
    const R = hasard(graine), p = [], u = [], c = [], ix = [], v = (x, y, z, s, t, l, f) => { p.push(x, y, z); u.push(s, t); c.push(l, f); return p.length / 3 - 1; };
    const carte = (o, d, w, h, n, l0, l1) => { // o : pied, d : direction de la branche, w × h
      const D = new V3(...d).normalize(), S = new V3(-D.z, 0, D.x); if (S.lengthSq() < 0.01) S.set(Math.cos(R() * 6), 0, Math.sin(R() * 6)); S.normalize().applyAxisAngle(D, (R() - 0.5) * 2.2); const [a, b] = CASE[n], e = 0.004, q = (s, t) => [o[0] + S.x * s * w / 2 + D.x * h * t, o[1] + S.y * s * w / 2 + D.y * h * t, o[2] + S.z * s * w / 2 + D.z * h * t];
      const i = v(...q(-1, 0), a + e, b + e, l0, 1); v(...q(1, 0), a + 0.5 - e, b + e, l0, 1); v(...q(1, 1), a + 0.5 - e, b + 0.5 - e, l1, 1); v(...q(-1, 1), a + e, b + 0.5 - e, l1, 1); ix.push(i, i + 1, i + 2, i, i + 2, i + 3); };
    const tige = (a, b, r0, r1) => { const d = new V3().subVectors(new V3(...b), new V3(...a)).normalize(), s = new V3(d.y, d.z, d.x).cross(d).normalize(), t = new V3().crossVectors(d, s), i = p.length / 3, K = 5; for (const [q, r] of [[a, r0], [b, r1]]) for (let k = 0; k < K; k++) { const g = k / K * 2 * PI; v(q[0] + (s.x * Math.cos(g) + t.x * Math.sin(g)) * r, q[1] + (s.y * Math.cos(g) + t.y * Math.sin(g)) * r, q[2] + (s.z * Math.cos(g) + t.z * Math.sin(g)) * r, 0, 0, 0.4 + 0.3 * Math.cos(g), 0); } for (let k = 0; k < K; k++) { const n = (k + 1) % K; ix.push(i + k, i + n, i + K + n, i + k, i + K + n, i + K + k); } };
    return { R, carte, tige, fin() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setAttribute('cl', new THREE.Float32BufferAttribute(c, 2)); g.setIndex(ix); return g; } };
  };
  const arbre = (s, H, rad, z0, nb, par, w, n, up, forme = 0.75, loin = false) => { const A2 = atelier(s), { R } = A2, r = 0.012 * H + 0.012; let q = [0, 0, 0]; const pts = [q]; for (let k = 1; k <= 6; k++) { const e =  [(R() - 0.5) * 0.05 * H / 5, H * k / 6 * 0.97, (R() - 0.5) * 0.05 * H / 5]; A2.tige(q, e, r * (1 - (k - 1) / 6.5), r * (1 - k / 6.5)); q = e; pts.push(q); }
    for (let b = 0; b < nb; b++) { const t = (b + 0.5) / nb, h = z0 + (H - z0) * t, ra = rad * (Math.sin(PI * Math.min(1, 0.12 + t * 0.88) ** forme) ** 0.6 + 0.06) * (0.8 + R() * 0.4), a = b * 2.4 + R() * 0.5, j = Math.min(5, Math.floor(h / H * 6)), o = pts[j].map((x, i) => (i === 1 ? h : x)); const e = [o[0] + Math.cos(a) * ra, h + up * ra, o[2] + Math.sin(a) * ra]; if (!loin) A2.tige(o, e, 0.0035 * H, 0.004);
      for (let k = 0; k < par; k++) { const f = 0.15 + 0.75 * (k + R()) / par, c = o.map((x, i) => x + (e[i] - x) * f), g = a + (R() - 0.5) * 2.4, l = Math.min(1, 0.25 + 0.6 * f + 0.25 * t); A2.carte(c, [Math.cos(g), 0.35 + R() * 0.9, Math.sin(g)], w * (0.8 + R() * 0.4), w * (0.9 + R() * 0.4), n, l * 0.55, l); } } return A2.fin(); };
  const buisson = (s, H, rad, nb, w, n) => { const A2 = atelier(s), { R } = A2; for (let b = 0; b < nb; b++) { const f = Math.sqrt((b + 0.5) / nb), a = b * 2.4 + R() * 0.4, r = rad * f * 0.8, h = H * (1 - 0.6 * f * f) * (0.25 + 0.55 * R()), l = 0.3 + 0.6 * h / H; A2.carte([Math.cos(a) * r, h * 0.6, Math.sin(a) * r], [Math.cos(a) * f * 0.9 + (R() - 0.5) * 0.5, 0.9, Math.sin(a) * f * 0.9 + (R() - 0.5) * 0.5], w * (0.8 + R() * 0.4), Math.max(w * 0.7, H * 0.55) * (0.8 + R() * 0.4), n, l * 0.45, Math.min(1, l + 0.25)); } return A2.fin(); };
  const herbe = (s, n, w, h) => { const A2 = atelier(s), { R } = A2; for (let i = 0; i < n; i++) { const a = i / n * PI + R() * 0.5, r = 0.08; A2.carte([(R() - 0.5) * r, -0.02, (R() - 0.5) * r], [Math.cos(a) * 0.12, 1, Math.sin(a) * 0.12], w, h * (0.8 + R() * 0.4), 'herbe', 0.12, 0.72); } return A2.fin(); };
  const lierre = () => { const A2 = atelier(9), { R } = A2; for (let i = 0; i < 16; i++) { const a = R() * 6.28, p = i > 6; A2.carte([(R() - 0.5) * 0.7, 0.1, (R() - 0.5) * 0.4], [Math.cos(a) * 0.9, p ? -1 : 0.7, Math.sin(a) * 0.9], 0.6, p ? 0.9 : 0.7, 'fin', 0.6, 0.75); } return A2.fin(); };
  return { t0: arbre(1, 5, 0.75, 0.9, 34, 6, 0.62, 'large', 1.1), t1: arbre(2, 5, 1.0, 1.4, 24, 5, 0.6, 'fin', 0.9), ol: arbre(3, 3.2, 0.85, 0.15, 46, 6, 0.55, 'fin', 0.9), pi: arbre(4, 5, 1.25, 1.2, 30, 6, 0.8, 'aig', 0.35, 0.55), b0: arbre(5, 9, 3, 2, 15, 4, 3, 'large', 0.45, 0.75, true), b1: arbre(6, 9, 2.9, 2.2, 15, 4, 2.9, 'large', 0.5, 0.75, true),
    s0: buisson(11, 1.25, 0.8, 34, 0.6, 'large'), s1: buisson(12, 0.95, 0.68, 30, 0.5, 'fin'), s2: buisson(13, 0.8, 0.6, 28, 0.48, 'large'), s3: buisson(14, 1.05, 0.72, 30, 0.5, 'fin'), s4: buisson(15, 0.75, 0.62, 28, 0.46, 'fin'), l0: buisson(21, 0.3, 0.42, 9, 0.4, 'large'), l1: buisson(22, 0.24, 0.4, 8, 0.36, 'fin'), l2: buisson(23, 0.28, 0.36, 8, 0.36, 'large'), l3: buisson(24, 0.34, 0.34, 8, 0.36, 'fin'), iv: lierre(), g0: herbe(31, 3, 0.62, 0.19), g1: herbe(32, 3, 0.55, 0.27) };
}
