// Les dix mille bâtiments : plan de l’IGN, pentes de toit mesurées au LiDAR, couleur du toit prise sur la photo aérienne.
// Tout est assemblé au chargement, en un seul maillage par carré de 256 unités.
import * as THREE from 'three';
import { share, rng } from '../js/gfx/shared.js';
import { CARRE } from './sol.js';

const ETAGE = 4.5, TRAVEE = 4.8, N = 512, NL = 21;
export async function facades() { // atlas : couleur à gauche, masque à droite → texture en couches
  const i = new Image(); i.crossOrigin = 'anonymous'; await new Promise((ok, non) => { i.onload = ok; i.onerror = non; i.src = new URL('../assets/jeu95/facades.webp', import.meta.url).href; });
  const c = document.createElement('canvas'); c.width = 2 * N; c.height = N * NL; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(i, 0, 0); const p = g.getImageData(0, 0, 2 * N, N * NL).data, d = new Uint8Array(N * N * NL * 4);
  for (let l = 0; l < NL; l++) for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const a = ((l * N + N - 1 - y) * 2 * N + x) * 4, b = (l * N * N + y * N + x) * 4; d[b] = p[a]; d[b + 1] = p[a + 1]; d[b + 2] = p[a + 2]; d[b + 3] = p[a + N * 4]; }
  const t = new THREE.DataArrayTexture(d, N, N, NL); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t;
}
// style d’un mur : 0 crépi, 1 meulière, 2 brique, 3 immeuble, 4 activité, 5 école, 6 église, 7 annexe ; 10 + couche = image unique
export function matiere(t) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, side: THREE.DoubleSide }); m.name = 'facade';
  m.onBeforeCompile = (sh) => {
    share(sh, { tF: { value: t } });
    sh.vertexShader = 'attribute vec2 aUv; attribute vec4 aM; varying vec2 vF; flat varying vec4 vM;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vF = aUv; vM = aM;');
    sh.fragmentShader = `precision highp sampler2DArray; uniform sampler2DArray tF; varying vec2 vF; flat varying vec4 vM; float vitre = 0.;
      highp float ha(highp vec2 p){ highp float h = fract(dot(p, vec2(.7548776662, .569840291)) + .5); return fract(h * (h + 7.13) * 11.7); }
      float couche(float s, vec2 c, float g, float n){ float h = ha(c + g * 7.1), h2 = ha(c * 1.7 + g * 3.3 + 5.); bool haut = c.y >= n, bas = c.y < .5, nu = c.y < -.5;
        if (s > 9.5) return s - 10.;
        if (s < .5) return haut || nu ? 3. : bas ? (h < .17 ? 2. : h < .3 ? 4. : h < .45 ? 3. : 1.) : (h2 < .28 ? 3. : 0.);
        if (s < 1.5) return haut || nu ? 6. : (h < .3 ? 6. : 5.);
        if (s < 2.5) return haut || nu ? 8. : (h < .3 ? 8. : 7.);
        if (s < 3.5) return haut || nu ? 3. : bas ? (h < .25 ? 10. : 0.) : (h2 < .6 ? 9. : 0.);
        if (s < 4.5) return haut || nu ? 11. : bas ? (h < .2 ? 10. : 11.) : (g < .5 ? 12. : 11.);
        if (s < 5.5) return haut || nu ? 3. : 13.;
        if (s < 6.5) return bas && !nu ? 14. : 15.;
        return bas && !nu && h < .4 ? (g < .5 ? 4. : 2.) : 3.; }\n` + sh.fragmentShader
      .replace('#include <color_fragment>', `
        vec2 cell = floor(vF), gx = dFdx(vF), gy = dFdy(vF); float s = floor(vM.x + .5); vec4 q = textureGrad(tF, vec3(vF, s > 98. ? 3. : couche(s, cell, vM.y, floor(vM.z + .5))), gx, gy);
        vec3 pal = vM.w < .14 ? vec3(.92) : vM.w < .28 ? vec3(.10, .22, .42) : vM.w < .42 ? vec3(.09, .28, .17) : vM.w < .56 ? vec3(.36, .06, .05) : vM.w < .7 ? vec3(.30, .16, .07) : vM.w < .84 ? vec3(.28, .42, .52) : vec3(.42, .43, .44);
        if (s > 98.) q = vec4(.05, .07, .085, 0.);
        float mur = smoothstep(.80, .95, q.a), vol = smoothstep(.34, .44, q.a) * smoothstep(.68, .58, q.a); vitre = smoothstep(.32, .05, q.a) * (s < 9.5 || s > 98. ? 1. : 0.);
        vec3 col = q.rgb * mix(vec3(1.), vColor.rgb, mur); col = mix(col, q.rgb * pal, vol);
        col *= mix(1., .62 + .38 * smoothstep(-.25, .3, vF.y), step(s, 9.5)); diffuseColor.rgb = col;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(roughness, .06, vitre);');
  };
  m.customProgramCacheKey = () => 'facade95'; return m;
}
export class Tas { // grand tampon de sommets, découpé par carré
  constructor() { this.p = []; this.n = []; this.u = []; this.c = []; this.m = []; this.i = []; this.k = 0; }
  s(x, y, z, nx, ny, nz, u, v, c, m) { this.p.push(x, y, z); this.n.push(nx * 127, ny * 127, nz * 127, 0); this.u.push(u, v); this.c.push(c[0], c[1], c[2], 255); this.m.push(m[0], m[1], m[2], m[3]); return this.k++; }
  quad(a, b, h0a, h0b, h1a, h1b, n, u0, u1, v, c, m) { // a, b : [x, z] ; v(y) → étage
    const i = this.s(a[0], h0a, a[1], n[0], 0, n[1], u0, v(h0a), c, m), j = this.s(b[0], h0b, b[1], n[0], 0, n[1], u1, v(h0b), c, m), k = this.s(b[0], h1b, b[1], n[0], 0, n[1], u1, v(h1b), c, m), l = this.s(a[0], h1a, a[1], n[0], 0, n[1], u0, v(h1a), c, m); this.i.push(i, j, k, i, k, l); }
  boite(x, y, z, w, h, d, a, c, m, e = 1) { const s = Math.sin(a), k = Math.cos(a), P = [[-w, -d], [w, -d], [w, d], [-w, d]].map(([X, Z]) => [x + (X * k + Z * s) / 2, z + (-X * s + Z * k) / 2]);
    for (let i = 0; i < 4; i++) { const A = P[i], B = P[(i + 1) % 4], l = Math.hypot(B[0] - A[0], B[1] - A[1]); this.quad(A, B, y, y, y + h, y + h, [(B[1] - A[1]) / l, -(B[0] - A[0]) / l], 0, l / e, (q) => (q - y) / e, c, m); }
    const q = P.map(([X, Z], i) => this.s(X, y + h, Z, 0, 1, 0, (i === 1 || i === 2 ? w : 0) / e, (i > 1 ? d : 0) / e, c, m)); this.i.push(q[0], q[2], q[1], q[0], q[3], q[2]); }
  geo() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(this.n), 4, true)); g.setAttribute('aUv', new THREE.Float32BufferAttribute(this.u, 2)); g.setAttribute('color', new THREE.BufferAttribute(new Uint8Array(this.c), 4, true)); g.setAttribute('aM', new THREE.Float32BufferAttribute(this.m, 4)); g.setIndex(this.k > 65535 ? new THREE.BufferAttribute(new Uint32Array(this.i), 1) : new THREE.BufferAttribute(new Uint16Array(this.i), 1)); g.computeBoundingSphere(); return g; }
}
const lin = (v) => { v /= 255; return (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4) * 255; };
const ENDUIT = [[232, 220, 196], [240, 232, 214], [226, 206, 172], [236, 226, 208], [222, 212, 196], [244, 238, 226], [230, 200, 160], [214, 196, 170], [238, 222, 190], [226, 218, 206]].map((c) => c.map(lin));
const coupe = (P, f) => { const o = []; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length], fa = f(a), fb = f(b); if (fa <= 0) o.push(a); if (fa < 0 && fb > 0 || fa > 0 && fb < 0) { const t = fa / (fa - fb); o.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); } } return o; };
const V2 = THREE.Vector2;

// lucarne : face vitrée, deux joues et un petit toit à deux pentes qui rentre dans le grand
function lucarne(t, [x, z], [ux, uz], [nx, nz], y, c, cr, cou, g) {
  const w = 1.15, h = 2.3, hf = 3.25, L = 4.6, q = (s, d) => [x + ux * s + nx * d, z + uz * s + nz * d], m = [13, 0, 0, 0], v = () => 0.5, A = q(-w, 0), B = q(w, 0);
  t.quad(A, B, y, y, y + h, y + h, [nx, nz], 0, 1, v, c, m); t.quad(q(-w, -L), A, y, y, y + h, y + h, [-ux, -uz], 0, 1, v, c, m); t.quad(B, q(w, -L), y, y, y + h, y + h, [ux, uz], 0, 1, v, c, m);
  const a = t.s(A[0], y + h, A[1], nx, 0, nz, 0, 0, c, m), b = t.s(B[0], y + h, B[1], nx, 0, nz, 1, 0, c, m), f = t.s(x, y + hf, z, nx, 0, nz, 0.5, 1, c, m); t.i.push(a, b, f);
  const V = q(-0.72, 0.03), U = q(0.72, 0.03); t.quad(V, U, y + 0.55, y + 0.55, y + h - 0.15, y + h - 0.15, [nx, nz], 0, 1, v, [255, 255, 255], [99, 0, 0, 0]); for (const s of [-0.8, -0.05, 0.7]) t.quad(q(s, 0.06), q(s + 0.1, 0.06), y + 0.5, y + 0.5, y + h - 0.1, y + h - 0.1, [nx, nz], 0, 1, v, [250, 250, 246], m);
  for (const s of [-1, 1]) { const e = s * (w + 0.3), y0 = y + h - 0.25, E = [[q(e, 0.4), y0], [q(0, 0.4), y + hf + 0.05], [q(0, -L), y + hf + 0.05], [q(e, -L), y0]], k = E.map(([p, Y], j) => t.s(p[0], Y, p[1], ux * s * 0.6, 0.8, uz * s * 0.6, j === 0 || j === 1 ? 0 : L / 2.4, j === 1 || j === 2 ? 0.6 : 0, cr, [cou, g, 0, 0])); if (s < 0) t.i.push(k[0], k[1], k[2], k[0], k[2], k[3]); else t.i.push(k[0], k[2], k[1], k[0], k[3], k[2]); }
}
export function batis(D, sol, scene, mat, W) {
  const T = new Map(), R = rng(95), tas = (x, z) => { const k = Math.floor((x - sol.x0) / CARRE) + ',' + Math.floor((z - sol.z0) / CARRE); let t = T.get(k); if (!t) T.set(k, t = new Tas()); return t; };
  W.murs = []; W.fiches = [];
  for (const [o, rel, b10, pl, fa1, rgb0, kind, vrai] of D.bat) {
    // l’IGN note « brique » le matériau porteur : la plupart de ces maisons sont enduites
    const rgb = vrai?.[3] || rgb0, fa0 = vrai ? vrai[0] : fa1 === 2 && (o[0] * 7 + o[1] * 13 & 7) > 1 ? 0 : fa1;
    const x0 = o[0] / 10, z0 = o[1] / 10, chat = Math.hypot(x0 + 2264, z0 + 1172) < 34, fa = chat ? 0 : fa0, base = b10 / 10, P = [[x0, z0]]; for (let i = 0; i < rel.length; i += 2) P.push([x0 + rel[i] / 10, z0 + rel[i + 1] / 10]);
    // sens direct vu du dessus (x vers la droite, z vers le bas) : l’extérieur est à gauche de chaque arête
    let ar = 0; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length]; ar += a[0] * b[1] - b[0] * a[1]; } if (ar > 0) P.reverse(); ar = Math.abs(ar) / 2; if (ar < 6) continue;
    const pls = pl.map(([a, b, c]) => { a /= 1000; b /= 1000; c = c / 100; return (x, z) => a * (x - x0) + b * (z - z0) + c; }), dir = pl.map(([a, b]) => [a / 1000, b / 1000]), ht = (x, z) => { let h = 1e9; for (const f of pls) h = Math.min(h, f(x, z)); return Math.max(h, 3.0); };
    const t = tas(x0, z0), g = R(), vo0 = R(), vo = vrai ? (vrai[2] + 0.5) * 0.14 : vo0, plat = kind === 0; let em = 0; for (const [x, z] of P) em += ht(x, z); em /= P.length; const nf = Math.max(1, Math.round(em / ETAGE)), fh = Math.max(3.2, em / nf); let cm = ENDUIT[Math.floor(R() * ENDUIT.length)]; if (chat) cm = [244, 234, 212].map(lin); if (fa === 5) cm = [226, 218, 202].map(lin); if (fa === 4) cm = [[222, 226, 230], [200, 206, 212], [232, 228, 218]][Math.floor(R() * 3)].map(lin); if (fa === 1) cm = [255, 228, 184].map(lin); if (fa === 6) cm = [236, 224, 200].map(lin); if (vrai?.[1]) cm = vrai[1].map(lin);
    const dessus = plat ? 0.45 : 0, fiche = { x: x0, z: z0, base, ht, g, vo, plat, haut: em, murs: [], rives: [], pans: [], sol: (x, z) => sol.at(x, z), app: fa === 3 }; if (em > 3) W.fiches.push(fiche);
    for (let i = 0; i < P.length; i++) {
      const a = P[i], b = P[(i + 1) % P.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 0.15) continue; const n = [-(b[1] - a[1]) / L, (b[0] - a[0]) / L], gy = Math.min(base + em - 3, sol.at((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)), hw = base + (ht(...a) + ht(...b)) / 2 - gy, nw = Math.max(1, Math.round(hw / fh)), fw = Math.min(fh * 1.2, Math.max(fh * 0.8, hw / nw)), v = (y) => (y - gy) / fw; W.murs.push([a[0], a[1], b[0], b[1]]);
      const ts = [0, 1]; for (let p = 0; p < pls.length; p++) for (let q = p + 1; q < pls.length; q++) { const fa2 = pls[p](a[0], a[1]) - pls[q](a[0], a[1]), fb = pls[p](b[0], b[1]) - pls[q](b[0], b[1]); if (fa2 * fb < 0) ts.push(fa2 / (fa2 - fb)); } ts.sort((x, y) => x - y);
      const nb = Math.max(1, Math.round(L / TRAVEE)), st = L < 2.4 ? [13, 16, 18, 13, 13, 13, 25, 13][fa] : fa, me = [st, (g + i * 0.137) % 1, nw, vo], co = st === 21 ? [150, 150, 150] : cm;
      fiche.murs.push({ a, b, l: L, n, nb, nw, fw, gy, st, g: Math.fround(me[1]) });
      for (let k = 0; k < ts.length - 1; k++) { const u0 = ts[k], u1 = ts[k + 1]; if (u1 - u0 < 0.004) continue; const A = [a[0] + (b[0] - a[0]) * u0, a[1] + (b[1] - a[1]) * u0], B = [a[0] + (b[0] - a[0]) * u1, a[1] + (b[1] - a[1]) * u1]; t.quad(A, B, base - 3, base - 3, base + ht(...A) + dessus, base + ht(...B) + dessus, n, u0 * nb, u1 * nb, v, co, me); }
    }
    // toit
    const rouge = rgb[0] / Math.max(1, rgb[2]) > 1.08, lum = (rgb[0] + rgb[1] + rgb[2]) / 3, kl = Math.max(1, 138 / Math.max(66, lum)), kg = Math.max(1, 132 / Math.max(66, lum)); const cr = plat ? rgb.map((q) => lin(Math.min(250, q * 1.2))) : rouge ? [rgb[0] * kl * 1.2, rgb[1] * kl * 0.94, rgb[2] * kl * 0.8].map((q) => lin(Math.min(255, q))) : rgb.map((q) => lin(Math.min(255, q * kg * 1.05))); const cou = plat ? (fa === 4 ? 30 : 28) : rouge ? 26 : 27, mt = [cou, g, 0, vo]; fiche.toit = cr;
    let Q = P; if (!plat) { const e = 0.62, m = P.length; Q = P.map((p, i) => { const a = P[(i + m - 1) % m], b = P[(i + 1) % m], l1 = Math.hypot(p[0] - a[0], p[1] - a[1]) || 1, l2 = Math.hypot(b[0] - p[0], b[1] - p[1]) || 1, n1 = [-(p[1] - a[1]) / l1, (p[0] - a[0]) / l1], n2 = [-(b[1] - p[1]) / l2, (b[0] - p[0]) / l2], d = 1 + n1[0] * n2[0] + n1[1] * n2[1], k = e / Math.max(0.5, d); return [p[0] + (n1[0] + n2[0]) * k, p[1] + (n1[1] + n2[1]) * k]; }); }
    pls.forEach((f, i) => {
      let C = Q; for (let j = 0; j < pls.length && C.length > 2; j++) if (j !== i) C = coupe(C, (p) => f(p[0], p[1]) - pls[j](p[0], p[1]) + (j < i ? 1e-6 : 0)); if (C.length < 3) return;
      { const [u, v] = dir[i], q = Math.hypot(u, v); let a2 = 0; C.forEach((p, j) => { const r = C[(j + 1) % C.length]; a2 += p[0] * r[1] - r[0] * p[1]; }); if (q > 0.05) fiche.pans.push({ C, f, s: q, d: [u / q, v / q], ar: Math.abs(a2) / 2 }); }
      const [da, db] = dir[i], s = Math.hypot(da, db), nl = Math.hypot(s, 1), nn = [-da / nl, 1 / nl, -db / nl], dx = s > 0.01 ? da / s : 0, dz = s > 0.01 ? db / s : 1, e = 3.4; let F; try { F = THREE.ShapeUtils.triangulateShape(C.map((p) => new V2(p[0], p[1])), []); } catch (x) { return; }
      const id = C.map((p) => t.s(p[0], base + Math.max(2.4, f(p[0], p[1])) + (plat ? 0 : 0.12), p[1], ...nn, (p[0] * dz - p[1] * dx) / e, (p[0] * dx + p[1] * dz) * nl / e, cr, mt)); for (const [a, b, c] of F) t.i.push(id[a], id[b], id[c]);
    });
    if (!plat) { const cg = [235, 232, 226].map(lin), mg = [13, 0, 0, 0]; for (let i = 0; i < Q.length; i++) { const a = Q[i], b = Q[(i + 1) % Q.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 0.3) continue; const n = [-(b[1] - a[1]) / L, (b[0] - a[0]) / L], ts = [0, 1]; for (let p = 0; p < pls.length; p++) for (let q = p + 1; q < pls.length; q++) { const f1 = pls[p](...a) - pls[q](...a), f2 = pls[p](...b) - pls[q](...b); if (f1 * f2 < 0) ts.push(f1 / (f1 - f2)); } ts.sort((x, y) => x - y);
      for (let k = 0; k < ts.length - 1; k++) { const A = [a[0] + (b[0] - a[0]) * ts[k], a[1] + (b[1] - a[1]) * ts[k]], B = [a[0] + (b[0] - a[0]) * ts[k + 1], a[1] + (b[1] - a[1]) * ts[k + 1]], h = (p) => base + Math.max(2.4, Math.min(...pls.map((f) => f(...p)))) + 0.12; t.quad(A, B, h(A) - 0.36, h(B) - 0.36, h(A), h(B), n, 0, 1, () => 0.5, cg, mg); fiche.rives.push({ a: A, b: B, ya: h(A), yb: h(B), n }); } }
      // lucarnes des résidences : une travée sur deux, posées sur le bas du toit
      if (vrai?.[4]) for (const m of fiche.murs) { const n = Math.floor(m.l / 6.4), ux = (m.b[0] - m.a[0]) / m.l, uz = (m.b[1] - m.a[1]) / m.l; for (let k = 0; k < n; k++) { const s = m.l * (k + 0.5) / n, p = (d) => [m.a[0] + ux * s + m.n[0] * d, m.a[1] + uz * s + m.n[1] * d], h0 = ht(...p(-0.4)), h1 = ht(...p(-3)); if (h1 - h0 < 1.1) continue; lucarne(t, p(-0.35), [ux, uz], m.n, base + h0 - 0.3, cm, cr, cou, g); } }
      // cheminée près du faîte
      if (ar > 110 && fa < 3 && R() < 0.75) { let best = null; for (let k = 0; k < 8; k++) { const i = Math.floor(R() * P.length), j = Math.floor(R() * P.length), u = R(), p = [P[i][0] + (P[j][0] - P[i][0]) * u, P[i][1] + (P[j][1] - P[i][1]) * u], h = ht(...p); if (!best || h > best[2]) best = [p[0], p[1], h]; } const an = Math.atan2(dir[0][0], dir[0][1]); t.boite(best[0], base + best[2] - 1.2, best[1], 1.3, 2.9, 0.8, an, [255, 255, 255], [18, 0, 0, 0], 3); t.boite(best[0], base + best[2] + 1.7, best[1], 1.5, 0.16, 1.0, an, cg, mg, 3); } }
  }
  W.nBat = W.murs.length;
  // clôtures : muret et haie, mur plein, muret et panneaux, haie seule
  const C = D.clo; for (let i = 0; i < C.length; i += 6) {
    const a = [C[i] / 10, C[i + 1] / 10], b = [C[i + 2] / 10, C[i + 3] / 10]; if (W.couloirS(...a, ...b, 1.6)) continue; const ty = C[i + 4], L = Math.hypot(b[0] - a[0], b[1] - a[1]), mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2, an = Math.atan2(-(b[1] - a[1]), b[0] - a[0]), t = tas(mx, mz), ya = sol.at(...a), yb = sol.at(...b), y = Math.min(ya, yb) - 0.3, c = ENDUIT[(i * 7) % 10], vert = [255, 255, 255]; W.murs.push([a[0], a[1], b[0], b[1], [0.55, 0.3, 0.2, 0.75, 0.6][ty]]);
    const bte = (h0, h, d, l, co, cc) => { // boîte qui suit la pente
      const s = Math.sin(an), k = Math.cos(an), nx = s * d / 2, nz = k * d / 2, e = co === 29 ? 3 : 3.2; for (const q of [1, -1]) { const A = [a[0] + nx * q, a[1] + nz * q], B = [b[0] + nx * q, b[1] + nz * q]; t.quad(A, B, ya + h0, yb + h0, ya + h0 + h, yb + h0 + h, [s * q, k * q], 0, L / e, (z) => (z - y) / e, cc, [co, 0, 0, 0]); }
      const u = [[a[0] + nx, ya, a[1] + nz], [b[0] + nx, yb, b[1] + nz], [b[0] - nx, yb, b[1] - nz], [a[0] - nx, ya, a[1] - nz]].map(([X, Y, Z], q) => t.s(X, Y + h0 + h, Z, 0, 1, 0, (q === 1 || q === 2 ? L : 0) / e, (q > 1 ? d : 0) / e, cc, [co, 0, 0, 0])); t.i.push(u[0], u[1], u[2], u[0], u[2], u[3]); for (const [q, X, Z, Y, w] of [[0, a[0], a[1], ya, -1], [1, b[0], b[1], yb, 1]]) t.quad([X + nx, Z + nz], [X - nx, Z - nz], Y + h0, Y + h0, Y + h0 + h, Y + h0 + h, [k * w, -s * w], 0, d / e, (z) => (z - y) / e, cc, [co, q, 0, 0]); };
    if (ty === 0) { bte(-0.5, 1.4, 0.4, L, 13, c); bte(0.9, 1.5 + (i % 5) * 0.12, 1.1, L, 29, vert); } else if (ty === 1) { bte(-0.5, 3.0, 0.4, L, (i / 6) % 3 ? 13 : 16, (i / 6) % 3 ? c : [255, 245, 225]); bte(2.5, 0.14, 0.6, L, 13, [150, 90, 64]); } else if (ty === 2) { bte(-0.5, 1.3, 0.4, L, 13, c); bte(0.95, 1.6, 0.12, L, 13, [[235, 235, 235], [104, 132, 110], [120, 126, 130], [158, 118, 84]][C[i + 5]].map(lin)); } else if (ty === 4) bte(-0.4, C[i + 5] / 10 + 0.4 + (i % 4) * 0.06, 1.2, L, 29, vert); else bte(-0.4, 3.1 + (i % 4) * 0.15, 1.5, L, 29, vert); }
  const g = new THREE.Group(); g.name = 'batis'; scene.add(g); W.carres = []; let tri = 0; for (const t of T.values()) { const m = new THREE.Mesh(t.geo(), mat); m.castShadow = m.receiveShadow = true; m.userData.seul = true; m.matrixAutoUpdate = false; g.add(m); W.carres.push(m); tri += t.i.length / 3; } W.tri = tri;
}
