// Le relief réel des Carroz (mesures laser de l’IGN), la forêt mesurée arbre par arbre et les montagnes autour, jusqu’au mont Blanc.
// Unités : mètres. x vers l’est, z vers le sud, y = altitude.
import * as THREE from 'three';
import { U, share } from '../js/gfx/shared.js';

const ici = (f) => new URL(`./data/${f}`, import.meta.url).href;
const brut = async (f) => { const r = await fetch(ici(f)); if (!r.ok) throw new Error(f); return new Uint8Array(await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()); };
const image = async (f) => { const r = await fetch(ici(f)); if (!r.ok) throw new Error(f); return createImageBitmap(await r.blob(), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' }); };
const pixels = (im) => { const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0); return g.getImageData(0, 0, im.width, im.height).data; };
const h2 = (x, y) => { let n = Math.imul(x, 374761393) + Math.imul(y, 668265263); n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };

export async function charge(plus) {
  const T = [fetch(ici('station.json')).then((r) => r.json()), brut('relief.bin'), brut('arbres.bin'), brut('loin.bin'), image('masque.webp'), image('lumiere.webp')]; T.forEach((p) => p.then(plus));
  const [S, rel, arb, loin, masque, lumiere] = await Promise.all(T); const [nl, nh, ox, oz, px, pz] = S.grille;
  // écarts entre voisins -> altitudes en mètres
  const g = new Float32Array(nl * nh), n = nl * nh; { const L = new Int32Array(nl); for (let j = 0, k = 0; j < nh; j++) { let s = 0; for (let i = 0; i < nl; i++, k++) { L[i] += (rel[k] | (rel[n + k] << 8)) << 16 >> 16; s += L[i]; g[k] = s / 10; } } }
  // deux fois plus fin, par une courbe douce : pas d’arêtes sous les skis
  const N = nl * 2 - 1, M = nh * 2 - 1, H = new Float32Array(N * M);
  for (let j = 0; j < nh; j++) for (let i = 0; i < nl; i++) { const a = g[j * nl + i]; H[2 * j * N + 2 * i] = a; if (i < nl - 1) { const k = j * nl + i; H[2 * j * N + 2 * i + 1] = i && i < nl - 2 ? (9 * (a + g[k + 1]) - g[k - 1] - g[k + 2]) / 16 : (a + g[k + 1]) / 2; } }
  for (let j = 1; j < M; j += 2) for (let i = 0; i < N; i++) { const k = j * N + i; H[k] = j > 2 && j < M - 3 ? (9 * (H[k - N] + H[k + N]) - H[k - 3 * N] - H[k + 3 * N]) / 16 : (H[k - N] + H[k + N]) / 2; }
  const p = px / 2, q = pz / 2, X1 = ox + (N - 1) * p, Z1 = oz + (M - 1) * q;
  // le sol : exactement le même triangle que celui dessiné sous les skis
  const y = (x, z) => { let a = (x - ox) / p, b = (z - oz) / q; a = a < 0 ? 0 : a > N - 1.001 ? N - 1.001 : a; b = b < 0 ? 0 : b > M - 1.001 ? M - 1.001 : b; const i = a | 0, j = b | 0, k = j * N + i; a -= i; b -= j; const A = H[k], D = H[k + N + 1]; return a > b ? A + (H[k + 1] - A) * a + (D - H[k + 1]) * b : A + (H[k + N] - A) * b + (D - H[k + N]) * a; };
  const pente = (x, z, o = { x: 0, z: 0 }, e = 2.5) => { o.x = (y(x + e, z) - y(x - e, z)) / (2 * e); o.z = (y(x, z + e) - y(x, z - e)) / (2 * e); return o; };
  const mP = pixels(masque), mW = masque.width, mH = masque.height, lP = pixels(lumiere), lW = lumiere.width, lH = lumiere.height, [bx0, bz0, bx1, bz1] = S.monde;
  const lit = (P, W, H2, x, z, c) => { const i = Math.min(W - 1, Math.max(0, (x - bx0) / (bx1 - bx0) * W | 0)), j = Math.min(H2 - 1, Math.max(0, (z - bz0) / (bz1 - bz0) * H2 | 0)); return P[(j * W + i) * 4 + c] / 255; };
  const na = arb.length / 5, ax = new Uint16Array(arb.buffer, 0, na), az = new Uint16Array(arb.buffer, na * 2, na), ah = arb.subarray(na * 4);
  return { S, H, N, M, ox, oz, p, q, X1, Z1, y, pente, masque, lumiere, loin: new Int16Array(loin.buffer), arbres: { n: na, x: ax, z: az, h: ah }, foret: (x, z) => lit(mP, mW, mH, x, z, 0), dame: (x, z) => lit(mP, mW, mH, x, z, 1), route: (x, z) => lit(mP, mW, mH, x, z, 2), soleil: (x, z) => lit(lP, lW, lH, x, z, 0), soleilF: (x, z) => lit(lP, lW, lH, x, z, 1) };
}

// ---------- petites textures dessinées ici ----------
const toile = (w, h, f, srgb = true) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; };
// R : traces de skis et stries de la dameuse (le long de v) ; V : grain ; B : bosses douces
function texNeige() {
  const n = 512, a = new Uint8Array(n * n * 4), G = (f, s) => { const v = new Float32Array(n * n); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const u = x / n * f, w = y / n * f, i = u | 0, j = w | 0, p = u - i, q = w - j, S = (t) => t * t * (3 - 2 * t), r = (A, B) => h2((A % f) + s * 131, (B % f) + s * 57); v[y * n + x] = (r(i, j) * (1 - S(p)) + r(i + 1, j) * S(p)) * (1 - S(q)) + (r(i, j + 1) * (1 - S(p)) + r(i + 1, j + 1) * S(p)) * S(q); } return v; };
  const b1 = G(6, 1), b2 = G(14, 2), b3 = G(40, 3), b4 = G(128, 4), tr = new Float32Array(n * n);
  for (let k = 0; k < 95; k++) { let x = h2(k, 9) * n; const am = 6 + h2(k, 3) * 46, f = 1 + Math.floor(h2(k, 5) * 3), ph = h2(k, 7) * 6.28, d = 5 + h2(k, 11) * 4, fo = 0.25 + h2(k, 13) * 0.6; for (let y = 0; y < n; y++) { const c = x + Math.sin(y / n * 6.283 * f + ph) * am, sk = Math.cos(y / n * 6.283 * f + ph); for (const s of [0, d]) for (let w = -1; w <= 1; w++) { const X = ((c + s + w | 0) % n + n) % n; tr[y * n + X] = Math.max(-1, tr[y * n + X] - fo * (w ? 0.45 : 1)); const Z = ((c + s + Math.sign(sk) * 3 + w | 0) % n + n) % n; tr[y * n + Z] = Math.min(0.7, tr[y * n + Z] + fo * 0.3); } } }
  for (let i = 0; i < n * n; i++) { a[i * 4] = Math.max(0, Math.min(255, 140 + tr[i] * 95 + Math.sin((i % n) / n * 6.283 * 64) * 11 + (b4[i] - 0.5) * 26)); a[i * 4 + 1] = (b3[i] * 0.45 + b4[i] * 0.55) * 255; a[i * 4 + 2] = (b1[i] * 0.6 + b2[i] * 0.4) * 255; a[i * 4 + 3] = 255; }
  const pentes = new Uint8Array(n * n * 4), k2 = (x, y, c) => a[((y + n) % n * n + (x + n) % n) * 4 + c]; for (let y = 0, i = 0; y < n; y++) for (let x = 0; x < n; x++, i += 4) { const c = (v) => Math.max(0, Math.min(255, 128 + v)); pentes[i] = c((k2(x + 1, y, 0) - k2(x - 1, y, 0)) * 0.7); pentes[i + 1] = c((k2(x, y + 1, 0) - k2(x, y - 1, 0)) * 0.7); const b = (X, Y) => k2(X, Y, 2) * 4 + k2(X, Y, 1) * 0.5; pentes[i + 2] = c((b(x + 1, y) - b(x - 1, y)) * 1.6); pentes[i + 3] = c((b(x, y + 1) - b(x, y - 1)) * 1.6); }
  return [a, pentes].map((a) => { const t = new THREE.DataTexture(a, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; return t; });
}

// ---------- le terrain : des anneaux de plus en plus larges autour de la caméra ----------
export function terrain(scene, W) {
  const n = 96, NIV = 6, tH = new THREE.DataTexture(W.H, W.N, W.M, THREE.RedFormat, THREE.FloatType); tH.needsUpdate = true;
  const nor = new Uint8Array(W.N * W.M * 2); for (let j = 0, k = 0; j < W.M; j++) for (let i = 0; i < W.N; i++, k++) { const a = W.H[k - (i > 0 ? 1 : 0)], b = W.H[k + (i < W.N - 1 ? 1 : 0)], c = W.H[k - (j > 0 ? W.N : 0)], d = W.H[k + (j < W.M - 1 ? W.N : 0)], gx = (a - b) / (2 * W.p), gz = (c - d) / (2 * W.q), l = 1 / Math.hypot(gx, 1, gz); nor[k * 2] = (gx * l * 0.5 + 0.5) * 255; nor[k * 2 + 1] = (gz * l * 0.5 + 0.5) * 255; }
  const tN = new THREE.DataTexture(nor, W.N, W.M, THREE.RGFormat); tN.unpackAlignment = 1; tN.minFilter = THREE.LinearMipmapLinearFilter; tN.magFilter = THREE.LinearFilter; tN.generateMipmaps = true; tN.anisotropy = 4; tN.needsUpdate = true;
  const im = (b) => { const t = new THREE.Texture(b); t.flipY = false; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 4; t.needsUpdate = true; return t; };
  const [tS, tP] = texNeige(), u = { tP: { value: tP }, tH: { value: tH }, tN: { value: tN }, tM: { value: im(W.masque) }, tL: { value: im(W.lumiere) }, tS: { value: tS }, uGr: { value: new THREE.Vector4(W.ox, W.oz, W.p, W.q) }, uMo: { value: new THREE.Vector4(...W.S.monde) }, uC: { value: new THREE.Vector2() } };
  // sommets : (i, niveau, j) ; des secteurs, pour ne dessiner que ce que la caméra regarde
  const P = [], SEC = 12, IX = Array.from({ length: SEC + 1 }, () => []); // le dernier : le sol sous la caméra, toujours dessiné
  for (let l = 0; l < NIV; l++) { const b = P.length / 3, t = n / 4 - 3; for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) P.push(i - n / 2, l, j - n / 2); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = i - n / 2, c = j - n / 2; if (l && a >= -t && a < t && c >= -t && c < t) continue; const s = !l && Math.abs(a + 0.5) < 7 && Math.abs(c + 0.5) < 7 ? SEC : Math.floor((Math.atan2(c + 0.5, a + 0.5) / (2 * Math.PI) + 1) * SEC) % SEC, k = b + j * (n + 1) + i; IX[s].push(k, k + n + 2, k + 1, k, k + n + 1, k + n + 2); } }
  const pos = new THREE.Float32BufferAttribute(P, 3), mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.82, metalness: 0 }); mat.defines = { ...mat.defines, NO_FADE: 1 };
  mat.onBeforeCompile = (sh) => {
    share(sh, u);
    sh.vertexShader = `uniform sampler2D tH; uniform vec4 uGr; uniform vec2 uC;
     float hh(vec2 t){ return texelFetch(tH, ivec2(t), 0).r; }\n` + sh.vertexShader.replace('#include <beginnormal_vertex>', 'vec3 objectNormal = vec3(0., 1., 0.);').replace('#include <begin_vertex>', `
     float niv = position.y, e = exp2(niv); vec2 mx = vec2(textureSize(tH, 0) - 1), ca = (uC - uGr.xy) / uGr.zw, c = floor(ca / (2. * e) + .5) * 2.; // centre, en mailles de ce niveau
     vec2 gi = position.xz + c, tx = clamp(gi * e, vec2(0.), mx); float h = hh(tx);
     vec2 d = abs(gi - ca / e); float k = clamp((max(d.x, d.y) - ${(n / 2 - 11).toFixed(1)}) / 8., 0., 1.);
     vec2 im = mod(gi, 2.); if (k > 0.) h = mix(h, .5 * (hh(clamp((gi - im) * e, vec2(0.), mx)) + hh(clamp((gi + im) * e, vec2(0.), mx))), k);
     if (niv > 0.) { vec2 c1 = floor(ca / e + .5) * 2.; vec2 w = abs(gi * 2. - c1); if (max(w.x, w.y) < ${(n / 2 - 2).toFixed(1)}) h -= e * .9; } // caché sous l’anneau plus fin
     vec3 transformed = vec3(uGr.x + tx.x * uGr.z, h, uGr.y + tx.y * uGr.w);`);
    let f = sh.fragmentShader;
    f = `uniform sampler2D tN, tM, tL, tS, tP; uniform vec4 uGr, uMo; float lum; float mou;
     vec2 tour(vec2 p, float a){ float s = sin(a), c = cos(a); return vec2(c * p.x + s * p.y, -s * p.x + c * p.y); }\n` + f;
    f = f.replace('#include <map_fragment>', `
     vec2 nuv = ((vFogW.xz - uGr.xy) / uGr.zw + .5) / vec2(textureSize(tN, 0)), muv = (vFogW.xz - uMo.xy) / (uMo.zw - uMo.xy);
     vec2 nq = texture2D(tN, nuv).rg * 2. - 1.; vec3 nW = vec3(nq.x, sqrt(max(.02, 1. - dot(nq, nq))), nq.y); vec3 mq = texture2D(tM, muv).rgb, lq = texture2D(tL, muv).rgb;
     float dist = length(vFogW - cameraPosition), pres = smoothstep(130., 8., dist), moy = smoothstep(900., 60., dist);
     float dam = smoothstep(.35, .7, mq.g), rou = smoothstep(.42, .75, mq.b) * (1. - dam), sl = 1. - nW.y;
     // stries et traces : la texture est couchée dans le sens de la pente, par seizièmes de tour
     vec2 pe = nq / max(1e-3, length(nq)); float an = atan(pe.x, pe.y) / 6.283185 * 16., a0 = floor(an), fa = smoothstep(.35, .65, an - a0);
     vec2 p1 = tour(vFogW.xz, a0 * .392699), p2 = tour(vFogW.xz, (a0 + 1.) * .392699);
     vec3 t1 = texture2D(tS, p1 / vec2(9., 23.)).rgb, t2 = texture2D(tS, p2 / vec2(9., 23.)).rgb, tr = mix(t1, t2, fa), tb = texture2D(tS, vFogW.xz / 61.).rgb, tc = texture2D(tS, vFogW.zx / 13.).rgb;
     vec2 g1 = texture2D(tP, p1 / vec2(9., 23.)).rg - .502, g2 = texture2D(tP, p2 / vec2(9., 23.)).rg - .502; g1 = tour(g1, -a0 * .392699); g2 = tour(g2, -(a0 + 1.) * .392699);
     vec2 gb = (texture2D(tP, vFogW.xz / 61.).ba - .502) * moy * .75 + (texture2D(tP, vFogW.zx / 13.).ab - .502) * smoothstep(300., 20., dist) * .55; vec2 gd = mix(g1, g2, fa) * (pres * .55 + moy * .12);
     nW = normalize(nW - vec3(1., 0., 0.) * mix(gb.x, gd.x, dam) - vec3(0., 0., 1.) * mix(gb.y, gd.y, dam));
     vec3 neige = mix(vec3(.86, .9, .96), vec3(.9, .92, .955), dam) * (1. - (1. - tr.r) * .13 * dam * moy);
     float roc = smoothstep(.27, .42, sl + (tb.b - .5) * .3 + (tc.g - .5) * .12) * (1. - dam); vec3 pierre = mix(vec3(.23, .215, .2), vec3(.42, .4, .37), tc.g) * (.7 + tb.g * .6);
     vec3 col = mix(neige, pierre, roc * .85);
     float bois = mq.r * (1. - dam); vec3 canopee = vec3(.03, .05, .04) * (.7 + tb.g * .9);
     col = mix(col, col * mix(vec3(.8, .82, .86), vec3(.62, .64, .66), tc.g), bois * .7 * smoothstep(1500., 200., dist)); // aiguilles et ombre au pied des arbres
     col = mix(col, canopee, bois * smoothstep(1100., 3000., dist) * .86); // très loin, la forêt remplace les arbres
     vec3 gou = mix(vec3(.1, .105, .115), vec3(.3, .31, .33), smoothstep(.45, .7, tc.b + tc.g * .3)); col = mix(col, gou, rou * .9);
     lum = mix(lq.r, lq.g, smoothstep(26., 48., dist)); mou = mix(1., lq.b, .75); roughnessFactor0 = mix(.78, .5, rou);
     diffuseColor.rgb = col;`).replace('void main() {', 'float roughnessFactor0 = .8;\nvoid main() {').replace('#include <roughnessmap_fragment>', 'float roughnessFactor = roughnessFactor0;')
      .replace('#include <normal_fragment_maps>', 'normal = normalize((viewMatrix * vec4(nW, 0.)).xyz);')
      .replace('#include <lights_fragment_begin>', THREE.ShaderChunk.lights_fragment_begin.replace(/getDirectionalLightInfo\( directionalLight, directLight \);/, '$& directLight.color *= lum;'))
      .replace('#include <aomap_fragment>', `reflectedLight.indirectDiffuse *= mou; reflectedLight.indirectSpecular *= mou * .4;
       { vec3 vd = normalize(cameraPosition - vFogW), hv = normalize(vd + uSunDir); vec2 ce = floor(vFogW.xz * 26.); float r = fract(sin(dot(ce, vec2(12.9898, 78.233))) * 43758.5453); // paillettes
         float ec = step(.992, r) * pow(max(0., dot(normalize(nW + (vec3(fract(r * 91.7), .5, fract(r * 57.3)) - .5) * .5), hv)), 90.) * smoothstep(26., 4., dist) * lum * (1. - rou) * (1. - roc); reflectedLight.directSpecular += vec3(5.) * ec; }`);
    sh.fragmentShader = f;
  };
  const S = IX.map((ix) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', pos); g.setIndex(ix); const m = new THREE.Mesh(g, mat); m.frustumCulled = false; m.receiveShadow = true; m.userData.seul = true; m.renderOrder = -1; scene.add(m); return m; });
  const d = new THREE.Vector3(); return { u, mat, maj(cam) {
    cam.getWorldDirection(d); u.uC.value.set(cam.position.x, cam.position.z); const raide = Math.abs(d.y) > 0.62, a = Math.atan2(d.z, d.x), l = Math.atan(Math.tan(cam.fov * Math.PI / 360) * cam.aspect) + 0.22 + Math.max(0, -d.y) * 0.75; S.forEach((m, i) => { let e = Math.abs(((i + 0.5) / SEC * 2 * Math.PI - a + Math.PI * 9) % (2 * Math.PI) - Math.PI); m.visible = i === SEC || raide || e < l + Math.PI / SEC; }); }, tout() { u.uC.value.set(0, 0); S.forEach((m) => { m.visible = true; }); } };
}

// ---------- les montagnes au loin ----------
export function lointain(scene, W) {
  const [mx0, mz0, mx1, mz1] = W.S.monde, [NR, NA, r0, r1] = W.S.loin, F = W.loin, SEC = 16, pos = new Float32Array(NR * NA * 3), c = new Float32Array(NR * NA * 3), ray = (i) => r0 * (r1 / r0) ** (i / (NR - 1));
  for (let i = 0, k = 0; i < NR; i++) for (let j = 0; j < NA; j++, k++) { const a = j / NA * Math.PI * 2, r = ray(i); let h = F[k]; if (h < 0) h = i ? pos[(k - NA) * 3 + 1] - 40 : 900; h -= r * r / 12.742e6 * 0.87; const x = Math.cos(a) * r, z = Math.sin(a) * r, o = Math.max(mx0 - x, x - mx1, mz0 - z, z - mz1); if (o < 260) { const f = Math.max(0, o) / 260; h = W.y(Math.min(mx1, Math.max(mx0, x)), Math.min(mz1, Math.max(mz0, z))) * (1 - f) + h * f; } pos.set([x, h, z], k * 3); }
  const g0 = new THREE.BufferGeometry(); g0.setAttribute('position', new THREE.BufferAttribute(pos, 3)); const all = [], L = Array.from({ length: SEC }, () => []);
  for (let i = NR - 2; i >= 0; i--) for (let j = 0; j < NA; j++) { const a = i * NA + j, b = i * NA + (j + 1) % NA, q = [a, b, a + NA, b, b + NA, a + NA]; all.push(...q); L[j * SEC / NA | 0].push(...q); } // du plus loin au plus près
  g0.setIndex(all); g0.computeVertexNormals(); const nor = g0.attributes.normal;
  const mat = new THREE.ShaderMaterial({ side: THREE.DoubleSide, fog: false, toneMapped: false, uniforms: { ...U, uMo: { value: new THREE.Vector4(...W.S.monde) }, uSol: { value: new THREE.Color() }, uCiel: { value: new THREE.Color() } },
    vertexShader: 'varying vec3 vP, vN; void main(){ vP = position; vN = normal; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }',
    fragmentShader: `varying vec3 vP, vN; uniform vec4 uMo; uniform vec3 uSunDir, uFogCol, uFogSun, uSol, uCiel;
     float h2(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); } float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f *= f * (3. - 2. * f); return mix(mix(h2(i), h2(i + vec2(1., 0.)), f.x), mix(h2(i + vec2(0., 1.)), h2(i + 1.), f.x), f.y); }
     void main(){ if (vP.x > uMo.x + 12. && vP.x < uMo.z - 12. && vP.z > uMo.y + 12. && vP.z < uMo.w - 12.) discard;
      vec3 n = normalize(vN); float d = length(vP - cameraPosition), e = clamp(1. - fwidth(vP.y) / 260., 0., 1.); float a = n2(vP.xz / 190. + vec2(vP.y, -vP.y) / 140.), b = n2(vP.xz / 60. + vec2(-vP.y, vP.y) / 45.) , f = n2(vP.xz / 620.); float g = (a * .6 + b * .4 - .5) * e;
      n = normalize(n + vec3(a - .5, 0., b - .5) * .7 * e); float s = 1. - n.y;
      float h = vP.y + g * 260. + (f - .5) * 240.; vec3 neige = vec3(.88, .91, .96), roc = mix(vec3(.2, .19, .19), vec3(.36, .34, .32), a), bois = vec3(.035, .05, .04), pre = mix(vec3(.17, .16, .09), vec3(.75, .78, .82), smoothstep(700., 1000., h));
      float fo = smoothstep(1950., 1700., h) * smoothstep(.43, .56, n2(vP.xz / 380. + 7.) * .75 + b * .25 + s * .5); // forêts jusque vers 1 800 m
      vec3 c = mix(pre, neige, smoothstep(950., 1250., h)); c = mix(c, roc, smoothstep(.13, .3, s * .8 + g * .3 + .03 - smoothstep(3100., 4300., h) * .13) * smoothstep(900., 1500., h) * .9); c = mix(c, bois, fo);
      float l = max(0., dot(n, uSunDir)); c *= uSol * l + uCiel * (.55 + .45 * n.y);
      vec3 v = normalize(vP - cameraPosition); float br = 1. - exp(-max(0., d - 900.) * .000019 * (1. + 2. * smoothstep(1500., 500., vP.y))); c = mix(c, mix(uFogCol, uFogSun, pow(max(0., dot(v, uSunDir) * .5 + .5), 5.) * .3), br * .9);
      gl_FragColor = vec4(c, 1.); }` });
  L.forEach((ix) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', g0.attributes.position); g.setAttribute('normal', nor); g.setIndex(ix); const b = new THREE.Box3(), v = new THREE.Vector3(); for (let i = 0; i < ix.length; i += 6) b.expandByPoint(v.fromBufferAttribute(g0.attributes.position, ix[i])); g.boundingBox = b; g.boundingSphere = b.getBoundingSphere(new THREE.Sphere()); const m = new THREE.Mesh(g, mat); m.renderOrder = -5; m.userData.seul = true; m.castShadow = false; scene.add(m); });
  return { mat, y(x, z) { const r = Math.hypot(x, z); if (r < r0 || r > r1) return 0; const i = Math.log(r / r0) / Math.log(r1 / r0) * (NR - 1), j = (Math.atan2(z, x) / (2 * Math.PI) + 1) % 1 * NA; return pos[(Math.round(i) * NA + Math.round(j) % NA) * 3 + 1]; } };
}

// ---------- la forêt : 180 000 arbres à leur vraie place, avec leur vraie hauteur ----------
// un rameau d’épicéa vu à plat : tige, brindilles, aiguilles, et la neige restée dessus. Trois cases : vert, un peu enneigé, tronc.
function texRameau() {
  return toile(512, 256, (g) => { let r = 5; const A = () => { r = (r * 16807) % 2147483647; return r / 2147483647; }; g.clearRect(0, 0, 512, 256);
    for (const [ox, neige] of [[0, 0.1], [256, 0.45]]) { g.save(); g.beginPath(); g.rect(ox + 2, 0, 252, 256); g.clip(); g.translate(ox + 128, 4);
      const trait = (x0, y0, x1, y1, l, c) => { g.strokeStyle = c; g.lineWidth = l; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); }, vert = (k) => `rgb(${20 + 26 * k | 0},${36 + 40 * k | 0},${26 + 22 * k | 0})`; g.lineCap = 'round';
      const brin = (x, y, a, l) => { const X = x + Math.sin(a) * l, Y = y + Math.cos(a) * l; for (let t = 0; t < l; t += 2.1) { const u = x + Math.sin(a) * t, v = y + Math.cos(a) * t, h = 7.5 * (1 - t / l * 0.45); for (const s of [-1, 1]) { const b = a + s * (0.75 + A() * 0.4); trait(u, v, u + Math.sin(b) * h, v + Math.cos(b) * h, 2.1, vert(A())); } } trait(x, y, X, Y, 2, '#2a2219'); if (A() < neige) { g.globalAlpha = 0.5 + 0.5 * neige; for (let t = l * 0.1; t < l * 0.95; t += 3) if (A() < 0.55) trait(x + Math.sin(a) * t + A() * 5 - 2.5, y + Math.cos(a) * t, x + Math.sin(a) * t + A() * 5 - 2.5, y + Math.cos(a) * t + 2, 3 + A() * 6 * neige + 1, '#e6edf6'); g.globalAlpha = 1; } };
      for (let y = 6; y < 236; y += 8.5) { const l = (y < 60 ? 38 + y * 1.05 : 101 * (1 - (y - 60) / 205)) * (0.75 + A() * 0.4); for (const s of [-1, 1]) brin(0, y, s * (1.02 - y / 236 * 0.45 + A() * 0.2), l); } brin(0, 180, 0, 66); trait(0, 0, 0, 215, 4, '#2c231a'); g.restore(); } });
}
function epicea(g, neige) { // un épicéa : des étages de rameaux qui pendent un peu
  const P = [], C = [], T = [], N = [], S = (g * 7919) % 997, ha = (i) => h2(i, S), quad = (p, uv, n, c) => { for (const i of [0, 1, 2, 0, 2, 3]) { P.push(...p[i]); T.push(...uv[i]); N.push(...n); C.push(...c[i]); } };
  { const r = 0.013, b = [0.55, 0.45, 0.36], u = [0.25, 0.75]; for (let i = 0; i < 4; i++) { const a = i * 1.571, d = a + 1.571; quad([[Math.cos(a) * r, 0, Math.sin(a) * r], [Math.cos(d) * r, 0, Math.sin(d) * r], [0, 0.6, 0], [0, 0.6, 0]], [u, u, u, u], [Math.cos(a), 0.2, Math.sin(a)], [b, b, b, b]); } }
  const E = 13; for (let e = 0; e < E; e++) { const k = e / (E - 1), y = 0.13 + k * 0.8, R = (0.185 * (1 - k) ** 0.82 + 0.035) * (0.85 + ha(e) * 0.3), n = e > 10 ? 4 : e > 7 ? 5 : 6;
    for (let i = 0; i < n; i++) { const a = (i + ha(e * 31 + i) * 0.5 + e * 0.41) / n * 6.283, r = R * (0.8 + ha(e * 17 + i * 3) * 0.4), l = r * 0.62 + 0.018, d = 0.05 + (1 - k) * 0.055 + ha(e + i * 7) * 0.03, c = Math.cos(a), s = Math.sin(a), Y = y + 0.055, o = ha(e * 5 + i) < neige ? 0.5 : 0, f = (0.72 + ha(i + e * 13) * 0.5) * (0.75 + k * 0.4), dd = [f * 0.42, f * 0.45, f * 0.45], cl = [f, f, f], q = (t, w, h) => [c * r * t - s * w, h, s * r * t + c * w];
      quad([q(0, -l, Y), q(1, -l, Y - d - 0.012), q(1, l, Y - d - 0.012), q(0, l, Y)], [[o + 0.01, 0.99], [o + 0.01, 0.02], [o + 0.49, 0.02], [o + 0.49, 0.99]], [c * 0.72, 0.62, s * 0.72], [dd, cl, cl, dd]); } }
  for (const a of [0.3, 1.87]) { const c = Math.cos(a) * 0.035, s = Math.sin(a) * 0.035; quad([[-c, 0.87, -s], [c, 0.87, s], [c, 1.01, s], [-c, 1.01, -s]], [[0.02, 0.02], [0.48, 0.02], [0.48, 0.99], [0.02, 0.99]], [0, 1, 0], Array(4).fill([1, 1, 1])); }
  const G = new THREE.BufferGeometry(); for (const [n, v, s] of [['position', P, 3], ['color', C, 3], ['normal', N, 3], ['uv', T, 2]]) G.setAttribute(n, new THREE.Float32BufferAttribute(v, s)); return G;
}
export function foret(scene, W, R) {
  const A = W.arbres, [x0, z0, x1, z1] = W.S.monde, T = 112, nx = Math.ceil((x1 - x0) / T), nz = Math.ceil((z1 - z0) / T), n = A.n, D = new Float32Array(n * 4), deb = new Uint32Array(nx * nz + 1), X = (i) => x0 + A.x[i] / 65535 * (x1 - x0), Z = (i) => z0 + A.z[i] / 65535 * (z1 - z0), ca = (i) => Math.min(nx - 1, (X(i) - x0) / T | 0) + nx * Math.min(nz - 1, (Z(i) - z0) / T | 0);
  for (let i = 0; i < n; i++) deb[ca(i) + 1]++; for (let i = 0; i < nx * nz; i++) deb[i + 1] += deb[i]; const w = deb.slice(), tuile = [];
  const ordre = new Uint32Array(n).map((_, i) => i); ordre.sort((a, b) => h2(a, 1) - h2(b, 1)); // au hasard dans chaque carré : on peut n’en montrer qu’une partie
  for (const i of ordre) { const k = w[ca(i)]++, x = X(i), z = Z(i); D.set([x, W.y(x, z) - 0.4, z, A.h[i] / 6 + 0.4], k * 4); }
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const c = j * nx + i, x = x0 + (i + 0.5) * T, z = z0 + (j + 0.5) * T; tuile.push({ a: deb[c], b: deb[c + 1], s: new THREE.Sphere(new THREE.Vector3(x, W.y(x, z) + 10, z), T * 0.9), x, z }); }
  const PRES = 135, MAXP = 1500, V = [epicea(1, 0.2), epicea(2, 0.4), epicea(3, 0.05)], NV = 3, tR = texRameau(); tR.wrapS = tR.wrapT = THREE.ClampToEdgeWrapping;
  const mp = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, map: tR, alphaTest: 0.35, alphaToCoverage: true }); mp.onBeforeCompile = (sh) => { share(sh); sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>', 'float faceDirection = 1.; vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;'); };
  const I3 = V.map((g) => { const m = new THREE.InstancedMesh(g, mp, MAXP); m.frustumCulled = false; m.castShadow = m.receiveShadow = true; m.count = 0; m.userData.seul = true; m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(MAXP * 3).fill(1), 3); scene.add(m); return m; });
  // de loin : une image plate de l’arbre, tournée vers la caméra ; elle est photographiée ici sur les vrais modèles
  const mxB = n, ig = new THREE.InstancedBufferGeometry(); ig.setAttribute('position', new THREE.Float32BufferAttribute([-0.5, 0, 0, 0.5, 0, 0, 0.5, 1, 0, -0.5, 1, 0], 3)); ig.setIndex([0, 1, 2, 0, 2, 3]); const ia = new THREE.InstancedBufferAttribute(new Float32Array(mxB * 4), 4).setUsage(THREE.DynamicDrawUsage); ig.setAttribute('aT', ia); ig.instanceCount = 0;
  const rt = new THREE.WebGLRenderTarget(256 * NV, 512, { generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, samples: 4 }), sc = new THREE.Scene(), oc = new THREE.OrthographicCamera(-0.24, 0.24 + 0.48 * (NV - 1), 1.01, 0, -2, 2); oc.position.z = 1;
  { const mm = new THREE.ShaderMaterial({ vertexColors: true, side: THREE.DoubleSide, uniforms: { t: { value: tR } }, vertexShader: 'varying vec3 c, n; varying vec2 u; void main(){ c = color; n = normal; u = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'uniform sampler2D t; varying vec3 c, n; varying vec2 u; void main(){ vec4 q = texture2D(t, u); if (q.a < .35) discard; gl_FragColor = vec4(sqrt(q.rgb * c), 1.); }' }); V.forEach((g, i) => { const m = new THREE.Mesh(g, mm); m.position.x = i * 0.48; sc.add(m); }); const r = R.r, av = r.getRenderTarget(), cc = r.getClearColor(new THREE.Color()), al = r.getClearAlpha(), sa = r.shadowMap.autoUpdate; r.shadowMap.autoUpdate = false; r.setClearColor(0x2c3a30, 0); r.setRenderTarget(rt); r.autoClear = true; r.render(sc, oc); r.setRenderTarget(av); r.setClearColor(cc, al); r.shadowMap.autoUpdate = sa; }
  const ub = { tA: { value: rt.texture }, tL: { value: null }, uMo: { value: new THREE.Vector4(...W.S.monde) }, uSol: { value: new THREE.Color() }, uCiel: { value: new THREE.Color() }, uPr: { value: PRES } };
  const mb = new THREE.ShaderMaterial({ uniforms: { ...U, ...ub, fogColor: { value: new THREE.Color() }, fogNear: { value: 1 }, fogFar: { value: 2 } }, fog: true, toneMapped: false, alphaToCoverage: true, defines: { NO_FADE: 1 },
    vertexShader: `attribute vec4 aT; uniform sampler2D tL; uniform vec4 uMo; uniform float uPr; varying vec2 vU; varying vec3 vL; varying float vD; uniform vec3 uSol, uCiel, uSunDir;\n#include <common>\n#include <fog_pars_vertex>
     void main(){ vec3 b = aT.xyz; vec2 v = normalize(cameraPosition.xz - b.xz); vec3 r = vec3(v.y, 0., -v.x); float g = fract(aT.x * 7.13 + aT.z * 3.7), d = distance(cameraPosition, b); float h = aT.w, l = max(h, 5.) * .48 * (.9 + g * .5) * (d > 1500. ? 1.35 : 1.);
      vec3 w = b + r * position.x * l; w.y += position.y * h; vU = vec2((floor(g * ${NV}.) + (g > .5 ? position.x + .5 : .5 - position.x) * .98 + .01) / ${NV}., position.y); vec2 lq = texture2D(tL, (b.xz - uMo.xy) / (uMo.zw - uMo.xy)).rg; float s = mix(.25, 1., lq.r) * (.35 + .65 * position.y);
      float cote = dot(r * position.x * 2. * .75 + vec3(v.x, 0., v.y) * .66, vec3(uSunDir.x, 0., uSunDir.z)); vL = uSol * lq.r * (.2 + .5 * max(0., cote + .35)) * (.3 + .7 * position.y) + uCiel * (.42 + .4 * position.y); vD = d < uPr ? 0. : 1.; if (d < uPr) w = vec3(0., -9999., 0.);
      vec4 mvPosition = viewMatrix * vec4(w, 1.); gl_Position = projectionMatrix * mvPosition;\n#include <fog_vertex>\n }`,
    fragmentShader: `uniform sampler2D tA; varying vec2 vU; varying vec3 vL; uniform vec3 uSol, uCiel;\n#include <common>\n#include <fog_pars_fragment>
     void main(){ vec4 t = texture2D(tA, vU); float a = t.a; a = (a - .5) / max(fwidth(a), .02) + .5; if (a < .2) discard; vec3 c = t.rgb / max(t.a, .3); gl_FragColor = vec4(c * c * vL * 1.7, min(a, 1.));\n#include <fog_fragment>\n }` });
  const mesh = new THREE.Mesh(ig, mb); mesh.frustumCulled = false; mesh.userData.seul = true; mesh.renderOrder = 1; scene.add(mesh);
  // pour les chocs : qui est à côté ?
  const pres = (x, z, r) => { let m = null, md = r; const i0 = Math.max(0, (x - r - x0) / T | 0), i1 = Math.min(nx - 1, (x + r - x0) / T | 0), j0 = Math.max(0, (z - r - z0) / T | 0), j1 = Math.min(nz - 1, (z + r - z0) / T | 0); for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) for (let k = deb[j * nx + i] * 4, e = deb[j * nx + i + 1] * 4; k < e; k += 4) { const a = D[k] - x, b = D[k + 2] - z; if (a > r || a < -r || b > r || b < -r) continue; const d = Math.hypot(a, b); if (d < md) { md = d; m = k; } } return m === null ? null : { x: D[m], z: D[m + 2], h: D[m + 3], d: md }; };
  const F = new THREE.Frustum(), M4 = new THREE.Matrix4(), lp = new THREE.Vector3(1e9, 0, 0), ld = new THREE.Vector3(), dir = new THREE.Vector3(), cp = new THREE.PerspectiveCamera(); let finesse = 1, vus = 0;
  const maj = (cam, force) => {
    cam.getWorldDirection(dir); if (!force && lp.distanceTo(cam.position) < 9 && ld.dot(dir) > 0.992) return; lp.copy(cam.position); ld.copy(dir);
    cp.copy(cam); cp.fov = Math.min(150, cam.fov * 1.35); cp.aspect = cam.aspect * 1.12; cp.updateProjectionMatrix(); cp.updateMatrixWorld(); F.setFromProjectionMatrix(M4.multiplyMatrices(cp.projectionMatrix, cp.matrixWorldInverse));
    let k = 0; const O = ia.array, C = I3.map(() => 0), cx = cam.position.x, cz = cam.position.z;
    for (const t of tuile) { if (t.a === t.b) continue; const d = Math.hypot(t.x - cx, t.z - cz); const pr = d < PRES + T; if (!F.intersectsSphere(t.s) && !(d < 90)) continue;
      const part = d < 700 ? 1 : d < 1500 ? 0.8 : d < 2600 ? 0.42 : 0.24, m = Math.ceil((t.b - t.a) * part * finesse) * 4; if (d > PRES - T) { O.set(D.subarray(t.a * 4, t.a * 4 + m), k); k += m; }
      if (pr) for (let i = t.a * 4, e = t.b * 4; i < e; i += 4) { const x = D[i], z = D[i + 2]; if (Math.hypot(x - cx, D[i + 1] - cam.position.y, z - cz) > PRES + 10) continue; const g = (x * 7.13 + z * 3.7) % 1, a = ((g < 0 ? g + 1 : g) * NV) | 0, q = C[a]; if (q >= MAXP) continue; C[a]++; const h = D[i + 3], l = Math.max(h, 5) * (0.92 + ((x * 3.1) % 1 + 1) % 1 * 0.3), an = x * 5.1, c = Math.cos(an) * l, s = Math.sin(an) * l, E = I3[a].instanceMatrix.array, o = q * 16; E[o] = c; E[o + 1] = 0; E[o + 2] = -s; E[o + 3] = 0; E[o + 4] = 0; E[o + 5] = h; E[o + 6] = 0; E[o + 7] = 0; E[o + 8] = s; E[o + 9] = 0; E[o + 10] = c; E[o + 11] = 0; E[o + 12] = x; E[o + 13] = D[i + 1]; E[o + 14] = z; E[o + 15] = 1; const lu = 0.75 + 0.6 * W.soleil(x, z), Q = I3[a].instanceColor.array; Q[q * 3] = lu; Q[q * 3 + 1] = lu; Q[q * 3 + 2] = lu * 1.04; } }
    ig.instanceCount = vus = k / 4; ia.clearUpdateRanges(); ia.addUpdateRange(0, k); ia.needsUpdate = true; I3.forEach((m, i) => { m.count = C[i]; m.instanceMatrix.clearUpdateRanges(); m.instanceMatrix.addUpdateRange(0, C[i] * 16); m.instanceMatrix.needsUpdate = true; m.instanceColor.clearUpdateRanges(); m.instanceColor.addUpdateRange(0, C[i] * 3); m.instanceColor.needsUpdate = true; });
  };
  return { maj, pres, ub, regle(v) { finesse = v; lp.x = 1e9; }, get vus() { return [vus, ...I3.map((m) => m.count)]; }, mesh, I3 };
}
