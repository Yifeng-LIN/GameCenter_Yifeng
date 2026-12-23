// La Tour à l’écran : une seule grande maille, déformée et colorée par la carte graphique
// à partir des déplacements et des contraintes calculés dans structure.js.
import * as THREE from 'three';
import { NIVEAUX, dehors, dedans } from './structure.js';

export const JOURS = 793; // du 28 janvier 1887 au 31 mars 1889
const CAL = [[0, 154], [26, 245], [57.63, 313], [58, 415], [115.73, 565], [205, 699], [276.2, 764], [312, 790]];
export const jourH = (h) => { let i = 0; while (i < CAL.length - 2 && h > CAL[i + 1][0]) i++; const [a, p] = CAL[i], [b, q] = CAL[i + 1]; return p + (q - p) * Math.min(1, Math.max(0, (h - a) / (b - a))); };
export const hauteurJ = (j) => { if (j <= 154) return 0; let i = 0; while (i < CAL.length - 2 && j > CAL[i + 1][1]) i++; const [a, p] = CAL[i], [b, q] = CAL[i + 1]; return a + (b - a) * Math.min(1, Math.max(0, (j - p) / (q - p))); };

// Atlas : 0 montant ajouré, 1 croisillons, 2 plein, 3 arcades. Les réductions sont faites à la main pour que le fer reste léger de loin.
function atlas() {
  const S = 128, c = document.createElement('canvas'); c.width = S * 4; c.height = S; const g = c.getContext('2d', { willReadFrequently: true }); g.strokeStyle = g.fillStyle = '#fff';
  const x = (o, w, n) => { g.lineWidth = w; g.save(); g.beginPath(); g.rect(o, 0, S, S); g.clip(); const h = S / n; for (let i = -1; i <= n; i++) { g.beginPath(); g.moveTo(o, i * h); g.lineTo(o + S, (i + 1) * h); g.moveTo(o + S, i * h); g.lineTo(o, (i + 1) * h); g.stroke(); } g.restore(); };
  x(0, 17, 1); g.fillRect(0, 0, 30, S); g.fillRect(S - 30, 0, 30, S); g.fillRect(0, 0, S, 9); g.fillRect(0, S - 9, S, 9);
  x(S, 13, 1); g.fillRect(S, 0, 20, S); g.fillRect(S * 2 - 20, 0, 20, S);
  g.fillRect(S * 2, 0, S, S);
  g.fillRect(S * 3, 0, S, S); g.globalCompositeOperation = 'destination-out'; g.beginPath(); g.moveTo(S * 3 + 34, 12); g.lineTo(S * 3 + 60, 12); g.arc(S * 3 + 60, S / 2, S / 2 - 12, -Math.PI / 2, Math.PI / 2); g.lineTo(S * 3 + 34, S - 12); g.fill(); g.globalCompositeOperation = 'source-over';
  const M = []; let w = S * 4, h = S, d = g.getImageData(0, 0, w, h).data, a = Float32Array.from({ length: w * h }, (_, i) => d[i * 4 + 3] / 255);
  for (;;) { const o = new Uint8Array(w * h * 4); a.forEach((v, i) => { o[i * 4] = o[i * 4 + 1] = o[i * 4 + 2] = 255; o[i * 4 + 3] = v * 255; }); M.push({ data: o, width: w, height: h }); if (w === 1 && h === 1) break; const W = Math.max(1, w >> 1), H = Math.max(1, h >> 1), b = new Float32Array(W * H), sx = w / W, sy = h / H; for (let y = 0; y < H; y++) for (let q = 0; q < W; q++) { let v = 0; for (let j = 0; j < sy; j++) for (let i = 0; i < sx; i++) v += a[(y * sy + j) * w + q * sx + i]; b[y * W + q] = v / sx / sy; } a = b; w = W; h = H; }
  const t = new THREE.DataTexture(M[0].data, S * 4, S, THREE.RGBAFormat); t.mipmaps = M; t.generateMipmaps = false; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; t.needsUpdate = true; return t;
}

const FER = [0.5, 0.3, 0.2], CLAIR = [0.62, 0.39, 0.27], PLANCHER = [0.42, 0.33, 0.27];

export function tour(mod) {
  const P = [], No = [], Uv = [], N4 = [], W4 = [], S2 = [], J = [], C = [], { N, B, niv, iEt, iJ } = mod;
  const sommet = (p, n, u, v, w, s, j, c) => { P.push(...p); No.push(...n); Uv.push(u, v); for (let i = 0; i < 4; i++) { N4.push(w[i] ? w[i][0] : 0); W4.push(w[i] ? w[i][1] : 0); } S2.push(...s); J.push(j); C.push(...c); };
  const quad = (Q, n, uv, w, s, j, c) => { for (const i of [0, 1, 2, 0, 2, 3]) sommet(Q[i], n, uv[i][0], uv[i][1], w[i], s[i], j, c); };
  const add = (a, b, k) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cr = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], nm = (a) => { const l = Math.hypot(...a) || 1; return a.map((v) => v / l); };
  const barre = (a, b, wa, wb, cote, col, el, j, c = FER, pas = 1.4) => { const x = nm(sub(b, a)), r = Math.abs(x[1]) > 0.98 ? [1, 0, 0] : [0, 1, 0], z = nm(cr(x, r)), y = cr(z, x), L = Math.hypot(...sub(b, a)), k = cote / 2, u0 = col / 4 + 0.004, u1 = (col + 1) / 4 - 0.004, v = L / (cote * pas); for (const [n, t] of [[y, z], [z, y], [nm(y).map((q) => -q), z], [z.map((q) => -q), y]]) { const m = (p, s) => add(add(p, n, k), t, k * s); quad([m(a, -1), m(b, -1), m(b, 1), m(a, 1)], n, [[u0, 0], [u0, v], [u1, v], [u1, 0]], [wa, wb, wb, wa], [[el, 0], [el, 1], [el, 1], [el, 0]], j, c); } };
  const at = (i) => N[i].slice(0, 3), mil = (a, b, t) => add(at(a), sub(at(b), at(a)), t);
  const JB = new Float32Array(B.length);
  B.forEach((b, i) => {
    const h0 = NIVEAUX[Math.max(0, b.l - 1)], h1 = NIVEAUX[b.l], f = { a: 0.15, d: 0.45, e: 0.7, h: 0.85, i: 0.9, c: 1 }[b.type]; let j = jourH(h0 + (h1 - h0) * f); if (b.type === 'c' && b.l <= iEt[0]) j = 300 + (b.l === iEt[0] ? 8 : 0) + (i % 5); else if (b.l <= iEt[1]) j += [0, 5, 2, 7][Math.max(0, b.p)] * 0.8; JB[i] = j;
    barre(at(b.a), at(b.b), [[b.a, 1]], [[b.b, 1]], b.cote * (b.type === 'a' ? 1.12 : 1), b.type === 'a' ? 0 : 1, i, j, b.type === 'a' ? CLAIR : FER, b.type === 'a' ? 1.2 : 1);
  });
  // petites barres de décor entre les grandes : elles suivent la Tour, mais ne sont pas dans le calcul
  const face = (a0, b0, a1, b1, cote, j) => { const Q = [[a0, a1, 0.5], [b0, b1, 0.5]], w = Q.map(([a, b, t]) => [[a, 1 - t], [b, t]]), p = Q.map(([a, b, t]) => mil(a, b, t)); barre(p[0], p[1], w[0], w[1], cote, 1, -1, j); for (const [e, f] of [[a0, b0], [a1, b1]]) { const m = mil(e, f, 0.5), wm = [[e, 0.5], [f, 0.5]]; barre(p[0], m, w[0], wm, cote * 0.7, 1, -1, j); barre(p[1], m, w[1], wm, cote * 0.7, 1, -1, j); } };
  for (let l = 1; l < NIVEAUX.length; l++) { const j = jourH(NIVEAUX[l] - 1.5) + 2, k = l <= 5 ? 0.62 : l <= iEt[1] ? 0.5 : 0.34;
    if (l < iJ) for (let p = 0; p < 4; p++) for (let q = 0; q < 4; q++) { const u = (q + 1) % 4; face(niv[l - 1][p][q], niv[l - 1][p][u], niv[l][p][q], niv[l][p][u], k, j); }
    else if (l > iJ) for (let q = 0; q < 4; q++) { const A = niv[l - 1], D = niv[l]; face(A.c[q], A.m[q], D.c[q], D.m[q], k, j); face(A.m[q], A.c[(q + 1) % 4], D.m[q], D.c[(q + 1) % 4], k, j); } }
  // tout ce qui est posé sur un étage suit les quatre coins de cet étage
  const coins = iEt.map((l) => (l < iJ ? niv[l].map((p) => p[0]) : niv[l].c)), demi = iEt.map((l) => dehors(NIVEAUX[l]));
  const suit = (k, f = 1) => (p) => { const a = p[0] / demi[k] / 2 + 0.5, b = p[2] / demi[k] / 2 + 0.5, c = coins[k]; return [[c[0], (1 - a) * (1 - b) * f], [c[1], a * (1 - b) * f], [c[2], a * b * f], [c[3], (1 - a) * b * f]]; };
  const plan = (Q, k, col, j, c, nu, nv, f) => { const n = nm(cr(sub(Q[1], Q[0]), sub(Q[3], Q[0]))), u0 = col / 4 + 0.004, u1 = (col + 1) / 4 - 0.004; quad(Q, n, [[u0, 0], [u0, nv], [u1, nv], [u1, 0]], Q.map((p) => suit(k, f ? f(p) : 1)(p)), Q.map(() => [-2, 0]), j, c); };
  const T4 = [(x, y, z) => [x, y, z], (x, y, z) => [-z, y, x], (x, y, z) => [-x, y, -z], (x, y, z) => [z, y, -x]];
  const mur = (k, h, y0, y1, col, j, c, pas) => T4.forEach((t, i) => plan([t(-h, y0, h), t(h, y0, h), t(h, y1, h), t(-h, y1, h)], k, col, j + i, c, 0, 2 * h / pas));
  const boite = (k, x0, x1, z0, z1, y0, y1, j, c, col = 2, pas = 3) => { const q = (a, b, d, e, cc, n) => plan([a, b, d, e], k, cc, j, c, 0, n); q([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], 2, 1); q([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], 2, 1); const nx = (x1 - x0) / pas, nz = (z1 - z0) / pas; q([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], col, nx); q([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], col, nx); q([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], col, nz); q([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], col, nz); };
  const anneau = (k, o, i, y0, y1, j, c) => { boite(k, -o, o, i, o, y0, y1, j, c); boite(k, -o, o, -o, -i, y0, y1, j + 2, c); boite(k, i, o, -i, i, y0, y1, j + 4, c); boite(k, -o, -i, -i, i, y0, y1, j + 6, c); };
  // premier étage
  mur(0, 33.6, 52.4, 57.5, 1, 318, CLAIR, 5); anneau(0, 35.35, 15, 57.6, 58.7, 372, PLANCHER); mur(0, 35.2, 58.7, 62.6, 3, 398, CLAIR, 3.2); mur(0, 35.45, 55.6, 58.6, 2, 405, CLAIR, 5);
  for (const s of [-1, 1]) { boite(0, -13, 13, s * 21 - 6, s * 21 + 6, 58.7, 65, 412, [0.5, 0.3, 0.2], 3, 4); boite(0, s * 21 - 6, s * 21 + 6, -13, 13, 58.7, 65, 418, [0.5, 0.3, 0.2], 3, 4); }
  // deuxième étage
  anneau(1, 20.48, 6, 115.7, 116.7, 545, PLANCHER); mur(1, 20.3, 116.7, 119.9, 3, 556, CLAIR, 2.6); mur(1, 20.6, 113.9, 116.6, 2, 558, CLAIR, 5); boite(1, -5.5, 5.5, -5.5, 5.5, 116.7, 122, 562, CLAIR, 3, 2.6);
  // sommet et campanile
  anneau(2, 9.32, 2, 275.4, 276.2, 764, PLANCHER); mur(2, 9.2, 276.2, 279.4, 3, 767, CLAIR, 2.2); boite(2, -9.3, 9.3, -9.3, 9.3, 279.4, 280, 769, FER); mur(2, 8.6, 280, 281.3, 1, 770, CLAIR, 1.3); boite(2, -4.6, 4.6, -4.6, 4.6, 280, 284.6, 772, CLAIR, 3, 2.2);
  const rot = (p, i) => T4[i](...p); for (let i = 0; i < 4; i++) { let a = null; for (let s = 0; s <= 6; s++) { const t = s / 6, r = 4.4 * Math.cos(t * Math.PI / 2 * 0.86), b = rot([r, 284.6 + 9.5 * Math.sin(t * Math.PI / 2), r], i); if (a) { barre(a, b, suit(2)(a), suit(2)(b), 0.5, 0, -1, 774 + s); const c0 = rot([a[0], a[1], a[2]], 0); } a = b; } }
  boite(2, -2, 2, -2, 2, 294, 298, 781, CLAIR, 3, 1.3); boite(2, -1.4, 1.4, -1.4, 1.4, 298, 300.5, 783, FER); barre([0, 300, 0], [0, 312.3, 0], suit(2)([0, 0, 0]), suit(2)([0, 0, 0]), 0.45, 2, -1, 785);
  // grandes arches décoratives, dans le plan incliné des façades
  const R = 37, y0 = 1.5, n = 28, pa = (a, r) => { const y = y0 + r * Math.sin(a); return [r * Math.cos(a), y, dehors(y) + 0.3]; }, wy = (p) => p[1] / 57.63;
  for (let i = 0; i < 4; i++) for (let s = 0; s < n; s++) { const a = 0.12 + s / n * (Math.PI - 0.24), b = 0.12 + (s + 1) / n * (Math.PI - 0.24), t = (p) => T4[i](...p), j = 432 + Math.abs(n / 2 - s - 0.5) * -1.6 + 24 + i * 4, wt = (p) => suit(0, wy(p))(p);
    plan([t(pa(a, 33.6)), t(pa(b, 33.6)), t(pa(b, R)), t(pa(a, R))], 0, 1, j, CLAIR, 0, 1, wy); for (const [r, c] of [[33.4, 0.9], [R, 1.1]]) { const p = t(pa(a, r)), q = t(pa(b, r)); barre(p, q, wt(p), wt(q), c, 2, -1, j, CLAIR); }
    if (s % 2 === 0) { const p = pa(a, R), haut = Math.min(52.2, 200); if (p[1] < 50 && Math.abs(p[0]) < dedans(p[1]) + 1) { const q = [p[0], haut, dehors(haut) + 0.3], tp = t(p), tq = t(q); if (Math.abs(p[0]) < dedans(haut)) barre(tp, tq, wt(tp), wt(tq), 0.4, 2, -1, j + 6, CLAIR); } } }

  const geo = new THREE.BufferGeometry(), F = (k, a, s) => geo.setAttribute(k, new THREE.BufferAttribute(new Float32Array(a), s)); F('position', P, 3); F('normal', No, 3); F('uv', Uv, 2); F('aN', N4, 4); F('aW', W4, 4); F('aS', S2, 2); F('aJ', J, 1); F('color', C, 3);
  geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 150, 0), 210); geo.computeBoundingBox();
  const dU = new Float32Array(N.length * 4), dS = new Float32Array(B.length * 4), tex = (d, w) => { const t = new THREE.DataTexture(d, w, 1, THREE.RGBAFormat, THREE.FloatType); t.needsUpdate = true; return t; };
  const U = { tU: { value: tex(dU, N.length) }, tS: { value: tex(dS, B.length) }, uJ: { value: JOURS }, uE: { value: 1 }, uM: { value: 0 }, uMax: { value: 1 }, uT: { value: 0 }, uSel: { value: -9 }, uPlan: { value: 0 }, uYm: { value: 999 } };
  const tete = `attribute vec4 aN, aW; attribute vec2 aS; attribute float aJ; uniform sampler2D tU, tS; uniform float uJ, uE, uM, uMax; varying float vV, vEl, vNeuf, vY;
   vec3 dep(){ return (texelFetch(tU, ivec2(int(aN.x + .5), 0), 0).xyz * aW.x + texelFetch(tU, ivec2(int(aN.y + .5), 0), 0).xyz * aW.y + texelFetch(tU, ivec2(int(aN.z + .5), 0), 0).xyz * aW.z + texelFetch(tU, ivec2(int(aN.w + .5), 0), 0).xyz * aW.w); }`;
  const corps = `vec3 dd = dep(); float neuf = clamp((uJ - aJ) / 5., 0., 1.); vNeuf = neuf; vY = position.y; transformed += dd * uE; transformed.y += (1. - neuf) * (1. - neuf) * 16.;
   vEl = aS.x; if (uM > 1.5) { vV = 99999.; if (aS.x > -.5) { vec4 s = texelFetch(tS, ivec2(int(aS.x + .5), 0), 0); vV = mix(s.x, s.y, aS.y); } } else vV = length(dd);`;
  const fin = 'if (uJ < aJ || (uM > 1.5 && abs(aS.x + 1.) < .3)) gl_Position = vec4(2., 2., 2., 1.);';
  const mat = new THREE.MeshStandardMaterial({ map: atlas(), alphaTest: 0.45, alphaToCoverage: true, side: THREE.DoubleSide, vertexColors: true, roughness: 0.62, metalness: 0.15 });
  mat.onBeforeCompile = (s) => { Object.assign(s.uniforms, U); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + tete).replace('#include <begin_vertex>', '#include <begin_vertex>\n' + corps).replace('#include <fog_vertex>', '#include <fog_vertex>\n' + fin);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
     uniform float uM, uMax, uT, uSel, uPlan, uYm; varying float vV, vEl, vNeuf, vY;
     vec3 rampe(float v){ if (uM < 1.5) { float t = clamp(v / uMax, 0., 1.); return t < .5 ? mix(vec3(.10,.28,.62), vec3(.12,.66,.62), t * 2.) : mix(vec3(.12,.66,.62), vec3(1.,.82,.12), t * 2. - 1.); }
       float t = clamp(abs(v) / uMax, 0., 1.); vec3 c = v < 0. ? mix(vec3(.10,.45,1.), vec3(.0,.03,.75), t) : mix(vec3(1.,.42,.08), vec3(.85,.0,.0), t); return mix(vec3(.5,.5,.47), c, min(1., t * 3.2)); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
     if (vY > uYm) discard; float vif = 0.; if (uM > .5) { bool decor = vV > 90000.; vec3 r = decor ? vec3(.5) : rampe(vV); if (uM > 1.5 && !decor && abs(vV) > 240.) r = mix(r, vec3(1.,0.,.9), .5 + .5 * sin(uT * 9.)); diffuseColor.rgb = r; vif = decor ? .0 : uM > 1.5 ? .35 : .5; if (decor) diffuseColor.rgb = vec3(.34); }
     if (uPlan > .5 && uM < .5) { diffuseColor.rgb = vec3(.75,.87,1.); vif = .6; }
     if (abs(vEl - uSel) < .4) { diffuseColor.rgb = vec3(1.,.95,.2); vif = 1.; }
     diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1.,.72,.3), (1. - vNeuf) * .6 * step(.001, 1. - vNeuf));`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += diffuseColor.rgb * vif * .8;'); };
  const dm = new THREE.MeshDepthMaterial({ map: mat.map, alphaTest: 0.45, side: THREE.DoubleSide }); dm.onBeforeCompile = (s) => { Object.assign(s.uniforms, U); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + tete).replace('#include <begin_vertex>', '#include <begin_vertex>\n' + corps).replace('#include <clipping_planes_vertex>', '#include <clipping_planes_vertex>\n' + fin); };
  const mesh = new THREE.Mesh(geo, mat); mesh.customDepthMaterial = dm; mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false;

  // drapeau : bleu, blanc, rouge
  const dc = document.createElement('canvas'); dc.width = 96; dc.height = 64; const g = dc.getContext('2d'); ['#1b3fa0', '#fff', '#d8232f'].forEach((c, i) => { g.fillStyle = c; g.fillRect(i * 32, 0, 32, 64); }); const ft = new THREE.CanvasTexture(dc); ft.colorSpace = THREE.SRGBColorSpace;
  const drapeau = new THREE.Mesh(new THREE.PlaneGeometry(9, 6, 12, 3).translate(4.6, 0, 0), new THREE.MeshLambertMaterial({ map: ft, side: THREE.DoubleSide })), fp = drapeau.geometry.attributes.position, fx = fp.array.slice(); const cs = coins[2];
  const majDrapeau = (t, dir, force) => { drapeau.visible = U.uJ.value >= 788; if (!drapeau.visible) return; let x = 0, y = 0, z = 0; for (const c of cs) { x += dU[c * 4] / 4; y += dU[c * 4 + 1] / 4; z += dU[c * 4 + 2] / 4; } const e = U.uE.value; drapeau.position.set(x * e, 309 + y * e, z * e); drapeau.rotation.y = -dir; for (let i = 0; i < fp.count; i++) { const a = fx[i * 3]; fp.array[i * 3 + 2] = Math.sin(a * 0.9 - t * (4 + force * 8)) * a * 0.1; fp.array[i * 3 + 1] = fx[i * 3 + 1] - a * a * 0.05 * Math.max(0, 1 - force * 3); } fp.needsUpdate = true; };

  // le même modèle en traits fins, pour les plans
  const LP = []; for (const b of B) for (const i of [b.a, b.b]) LP.push(...at(i));
  { const s4 = [[-4.6, -4.6], [4.6, -4.6], [4.6, 4.6], [-4.6, 4.6]], tr = (a, b) => { LP.push(...a, ...b); }; s4.forEach(([x, z], i) => { const [u, v] = s4[(i + 1) % 4]; tr([x, 276.13, z], [x, 284.6, z]); tr([x, 284.6, z], [u, 284.6, v]); tr([x, 284.6, z], [x * 0.75, 291, z * 0.75]); tr([x * 0.75, 291, z * 0.75], [x * 0.3, 294, z * 0.3]); tr([x * 0.3, 294, z * 0.3], [x * 0.3, 300, z * 0.3]); }); tr([0, 300, 0], [0, 312, 0]); }
  const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(LP), 3)); const traits = new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ color: 0xd8ebff, transparent: true, opacity: 0.8, fog: false })); traits.frustumCulled = false; traits.visible = false;
  return { mesh, drapeau, majDrapeau, traits, U, dU, dS, JB, envoie() { U.tU.value.needsUpdate = true; U.tS.value.needsUpdate = true; }, triangles: P.length / 9 };
}
