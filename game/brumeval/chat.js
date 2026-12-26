// Les chats de Brumeval : modèles faits ici (corps, fourrure, foulard), leurs gestes, la jet-planche et le cerf-volant.
import * as THREE from 'three';
import { share, noise } from '../js/gfx/shared.js';
import { mix, clamp } from '../vacances/effets.js';

const V3 = THREE.Vector3, TAU = Math.PI * 2, C = (h) => new THREE.Color(h);
// ---------- la fourrure : la même forme dessinée plusieurs fois, un peu plus grande, avec des poils de plus en plus rares ----------
const poil = (N) => {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92 }); m.defines = { NO_FADE: 1 };
  m.onBeforeCompile = (sh) => { share(sh);
    sh.vertexShader = 'varying vec3 vPo; varying float vCo;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\n vPo = position; vCo = float(gl_InstanceID) / ${N.toFixed(1)}; transformed += normal * vCo * .046 + vec3(0., -.022, -.03) * vCo * vCo;`);
    sh.fragmentShader = 'varying vec3 vPo; varying float vCo;\n' + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      { vec3 q = floor(vPo * 118.); float h = fract(sin(dot(q, vec3(12.9898, 78.233, 37.719))) * 43758.5453); if (vCo > 0. && h < vCo * .95) discard; diffuseColor.rgb *= mix(.66, 1.16, vCo) * (.92 + h * .16); }`);
  }; m.customProgramCacheKey = () => 'poil' + N; return m;
};
const POILS = {}, un = new THREE.Matrix4();
// un volume allongé : sections [z, y, demi-largeur, demi-hauteur], lissées
function fuseau(S, nz = 18, na = 14) {
  const P = [], I = [], cr = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t), n = S.length - 1;
  for (let i = 0; i <= nz; i++) { const u = i / nz * n, k = Math.min(n - 1, Math.floor(u)), t = u - k, s = [0, 1, 2, 3].map((j) => cr(S[Math.max(0, k - 1)][j], S[k][j], S[k + 1][j], S[Math.min(n, k + 2)][j], t)); for (let j = 0; j < na; j++) { const a = j / na * TAU; P.push(Math.sin(a) * Math.max(0.004, s[2]), s[1] + Math.cos(a) * Math.max(0.004, s[3]), s[0]); } }
  for (let i = 0; i < nz; i++) for (let j = 0; j < na; j++) { const a = i * na + j, b = i * na + (j + 1) % na; I.push(a, a + na, b, b, a + na, b + na); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return g;
}
const boule = (rx, ry, rz, x = 0, y = 0, z = 0) => { const g = new THREE.SphereGeometry(1, rx > 0.2 ? 20 : 12, rx > 0.2 ? 14 : 8); g.deleteAttribute('uv'); return g.scale(rx, ry, rz).translate(x, y, z); };
// ---------- les robes : couleur du poil à chaque endroit ----------
const raye = (a, b, ventre) => (p, k) => { const s = Math.sin(p.z * 21 + Math.sin(p.y * 9) * 1.2 + noise(p.x * 6 + 9, p.y * 6) * 2.5); return k === 'pied' || p.y < -0.2 && k === 'corps' ? ventre : s > 0.35 ? b : a; };
export const ROBES = {
  mirabelle: { oeil: 0x3fb8a8, f: (() => { const b = C(0xf7efe2), r = C(0xd98a4a), n = C(0x5b5563); return (p, k) => { if (k === 'pied' || k === 'museau') return b; const q = noise(p.x * 2.3 + 31, p.z * 2.1 + p.y * 1.7 + (k === 'tete' ? 3.4 : k === 'queue' ? 8 : 0)); if (k === 'corps' && p.y < -0.12) return b; return q > 0.56 ? r : q < 0.4 ? n : b; }; })() },
  caramel: { oeil: 0x6fb86a, f: raye(C(0xe39a4e), C(0xb96a2c), C(0xfbeeda)) }, noisette: { oeil: 0xd9b43a, f: raye(C(0x9c7450), C(0x6a4a32), C(0xeadbc4)) }, biscuit: { oeil: 0x5aa8d8, f: raye(C(0xf0d9b0), C(0xd3a870), C(0xfdf6e8)) }, abricot: { oeil: 0x4fae8e, f: raye(C(0xf2ae6c), C(0xd9824a), C(0xfff2e0)) },
  flanelle: { oeil: 0xe0a63c, f: raye(C(0xaab0b8), C(0x858c98), C(0xf2f3f5)) }, perle: { oeil: 0x64a8dc, f: (() => { const b = C(0xfcfaf5), g = C(0xd9a878); return (p, k) => (k !== 'pied' && k !== 'museau' && noise(p.x * 2.6 + 5, p.z * 2.4 + p.y) > 0.6 ? g : b); })() },
  noiraud: { oeil: 0xff4a2a, f: (() => { const n = C(0x16151c), g = C(0x24222c); return (p) => (noise(p.x * 5, p.z * 5) > 0.6 ? g : n); })() }, // les chats noirs, gardiens des repaires
  mousse: { oeil: 0x8fc46a, f: raye(C(0x9a958c), C(0x5f5b58), C(0xe9e2d6)) }, brindille: { oeil: 0x6fb1dd, f: raye(C(0xe8d3ae), C(0xc79a66), C(0xfaf3e6)) }, grelot: { oeil: 0xd9a441, f: raye(C(0x7a5c46), C(0x46342a), C(0xd9c4a8)) },
  pepin: { oeil: 0x5cc0a0, f: (() => { const b = C(0xfbf7ef), g = C(0x8d8f9c); return (p, k) => (k === 'queue' || k === 'tete' && p.y > 0.1 || k === 'corps' && p.y > 0.12 ? g : b); })() },
};
const teint = (g, robe, k) => { const p = g.attributes.position, c = new Float32Array(p.count * 3), v = new V3(); for (let i = 0; i < p.count; i++) robe(v.fromBufferAttribute(p, i), k).toArray(c, i * 3); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); return g; };
const lisse = (color, o = {}) => { const m = new THREE.MeshStandardMaterial({ color, roughness: 0.5, ...o }); m.defines = { NO_FADE: 1 }; return m; };

export class Chat {
  constructor(scene, robe, foulard, { couches = 6, s = 1.55 } = {}) {
    const R = ROBES[robe], mat = (POILS[couches] ||= poil(couches)); this.root = new THREE.Group(); this.root.scale.setScalar(s); this.root.rotation.order = 'YXZ'; scene.add(this.root); this.t = Math.random() * 9; this.pas = 0; this.v = 0;
    const F = (g, k, dans) => { const m = new THREE.InstancedMesh(teint(g, R.f, k), mat, couches); for (let i = 0; i < couches; i++) m.setMatrixAt(i, un); m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false; m.onBeforeShadow = () => { m.count = 1; }; m.onBeforeRender = () => { m.count = couches; }; dans.add(m); return m; }, L = (g, m, dans, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.userData.seul = true; dans.add(o); return o; };
    const corps = this.corps = new THREE.Group(); corps.position.y = 0.8; this.root.add(corps);
    F(fuseau([[-0.86, 0.02, 0.01, 0.01], [-0.8, 0.02, 0.16, 0.17], [-0.6, 0, 0.255, 0.27], [-0.25, -0.02, 0.255, 0.265], [0.12, -0.01, 0.235, 0.265], [0.42, 0, 0.24, 0.3], [0.62, 0.07, 0.19, 0.25], [0.78, 0.17, 0.15, 0.18], [0.88, 0.22, 0.01, 0.01]]), 'corps', corps);
    // la tête
    const cou = this.cou = new THREE.Group(); cou.position.set(0, 0.24, 0.76); corps.add(cou); const T = this.tete = new THREE.Group(); T.position.set(0, 0.13, 0.13); cou.add(T);
    F(boule(0.325, 0.285, 0.29), 'tete', T); for (const i of [-1, 1]) { F(boule(0.105, 0.08, 0.1, i * 0.075, -0.1, 0.25), 'museau', T); F(boule(0.12, 0.1, 0.12, i * 0.2, -0.07, 0.11), 'tete', T); } F(boule(0.08, 0.06, 0.08, 0, -0.175, 0.2), 'museau', T);
    const noirM = lisse(0x14121a, { roughness: 0.15 }), rose = lisse(0xd9848a), blanc = new THREE.MeshBasicMaterial({ color: 0xffffff }), iris = lisse(R.oeil, { roughness: 0.12, emissive: R.oeil, emissiveIntensity: 0.22 }); this.yeux = []; this.oreilles = [];
    for (const i of [-1, 1]) {
      const o = new THREE.Group(); o.position.set(i * 0.135, 0.035, 0.232); o.rotation.y = i * 0.42; T.add(o); this.yeux.push(o); L(new THREE.SphereGeometry(0.088, 18, 14).scale(1, 1.08, 0.55), noirM, o, 0, 0, 0.004); L(new THREE.SphereGeometry(0.08, 18, 14).scale(1, 1.08, 0.6), iris, o, 0, 0, 0.012); L(new THREE.SphereGeometry(0.045, 14, 10).scale(0.62, 1.35, 0.4), noirM, o, 0, 0, 0.048); L(new THREE.SphereGeometry(0.016, 8, 6), blanc, o, 0.026, 0.036, 0.06); if (robe === 'noiraud') { const p = L(new THREE.BoxGeometry(0.21, 0.05, 0.08), noirM, o, 0, 0.085, 0.02); p.rotation.z = i * 0.42; }
      const e = new THREE.Group(); e.position.set(i * 0.185, 0.215, -0.02); e.rotation.set(-0.12, i * 0.35, -i * 0.3); T.add(e); this.oreilles.push(e); F(new THREE.ConeGeometry(0.125, 0.27, 14, 5).scale(1, 1, 0.5).translate(0, 0.1, 0), 'tete', e); L(new THREE.ConeGeometry(0.075, 0.19, 12).scale(1, 1, 0.3).translate(0, 0.08, 0.062), rose, e);
      for (const k of [-1, 0, 1]) { const w = L(new THREE.CylinderGeometry(0.003, 0.0045, 0.4, 4).rotateZ(Math.PI / 2).translate(i * 0.2, 0, 0), blanc, T, i * 0.12, -0.09, 0.3); w.rotation.set(0, i * 0.35, i * k * 0.2); }
    }
    L(new THREE.SphereGeometry(0.036, 12, 8).scale(1.15, 0.75, 0.7), rose, T, 0, -0.045, 0.345);
    // les pattes : hanche, genou, pied
    this.pattes = [[-0.14, 0.42], [0.14, 0.42], [-0.15, -0.55], [0.15, -0.55]].map(([x, z], i) => { const h = new THREE.Group(), g = new THREE.Group(), p = new THREE.Group(), ar = i > 1; h.position.set(x, -0.08, z); corps.add(h); g.position.y = -0.33; h.add(g); p.position.y = -0.31; g.add(p); const jambe = (a, b, c, l) => fuseau([[-0.05, 0, 0.01, 0.01], [0, 0, a, a * 1.1], [l * 0.5, 0, b, b * 1.1], [l, 0, c, c], [l + 0.05, 0, 0.01, 0.01]], 8, 10).rotateX(Math.PI / 2); F(jambe(ar ? 0.155 : 0.115, ar ? 0.135 : 0.1, 0.082, 0.33), 'patte', h); F(jambe(0.08, 0.068, 0.06, 0.31), 'patte', g); F(boule(0.083, 0.06, 0.12, 0, -0.015, 0.045), 'pied', p); return { h, g, p, ar }; });
    // la queue : dix anneaux qui se suivent
    this.queue = []; let av = corps; for (let i = 0; i < 10; i++) { const q = new THREE.Group(); q.position.set(0, i ? 0 : 0.1, i ? -0.115 : -0.78); av.add(q); F(boule(0.078 - i * 0.002, 0.078 - i * 0.002, 0.1, 0, 0, -0.05), 'queue', q); this.queue.push(q); av = q; }
    // le foulard
    if (foulard) { const m = lisse(foulard, { roughness: 0.75, side: THREE.DoubleSide }); const t = L(new THREE.TorusGeometry(0.2, 0.055, 10, 26), m, corps, 0, 0.13, 0.7); t.rotation.x = -0.5; t.scale.set(1.02, 1.18, 1.3); this.bout = L(new THREE.PlaneGeometry(0.17, 0.46, 1, 4).translate(0, -0.23, 0), m, corps, -0.17, 0.2, 0.6); }
  }
  // e : { mode: sol, air, nage, planche, vol, assis ; v: vitesse ; vy ; tour ; penche }
  maj(dt, e) {
    const t = (this.t += dt), v = this.v = mix(this.v, e.v || 0, Math.min(1, dt * 10)), P = this.pattes, k = clamp(v / 9, 0, 1), g = clamp((v - 9) / 9, 0, 1), L = Math.min(1, dt * 14); this.pas += dt * (v < 9 ? 3 + v * 1.05 : 9 + v * 0.42);
    let H = [0, 0, 0, 0], G = [0, 0, 0, 0], by = 0.8, bx = 0, q0 = 0.5, qx = 0.1, tx = 0;
    if (e.mode === 'sol') { P.forEach((p, i) => { const trot = this.pas + (i === 0 || i === 3 ? 0 : Math.PI), gal = this.pas + (p.ar ? Math.PI * 0.95 : 0) + (i % 2) * 0.45, a = mix(Math.sin(trot) * 0.55 * k, Math.sin(gal) * 1.05, g), l = mix(Math.max(0, Math.cos(trot)) * 0.8 * k, Math.max(0, Math.cos(gal)) * 1.25, g); H[i] = -a; G[i] = l; }); by += Math.abs(Math.sin(this.pas)) * 0.04 * k + Math.sin(this.pas * 1 + 0.6) * 0.09 * g; bx = Math.sin(this.pas + 0.4) * 0.17 * g; q0 = mix(0.3, -0.15, g); qx = mix(0.1, 0.02, g); tx = -bx * 0.8; if (k < 0.05) by += Math.sin(t * 1.8) * 0.008; }
    else if (e.mode === 'air') { const m = clamp((e.vy || 0) / 14, -1, 1); H = [-1.15, -1.0, 0.95, 1.1].map((a) => a * (m > 0 ? 1 : 0.55 + 0.45 * (1 + m))); G = m > 0 ? [0.15, 0.25, 0.2, 0.3] : [0.1, 0.1, 0.7, 0.7]; bx = -m * 0.42; tx = m * 0.3; q0 = -0.05 + m * 0.4; qx = 0.03; }
    else if (e.mode === 'nage') { P.forEach((p, i) => { H[i] = -0.5 + Math.sin(t * 9 + i * 1.7) * 0.6; G[i] = 0.7; }); by = 0.62 + Math.sin(t * 3) * 0.03; bx = -0.16; tx = -0.1; q0 = 0.05; qx = 0.04; }
    else if (e.mode === 'planche') { H = [-0.55, -0.35, 0.35, 0.55]; G = [0.75, 0.6, 0.45, 0.35]; by = 0.7 + Math.sin(t * 7) * 0.012; bx = 0.06; q0 = 0.75 + Math.sin(t * 5) * 0.1; qx = 0.12; tx = -0.1; }
    else if (e.mode === 'vol') { H = [-2.75, -2.75, 0.25 + Math.sin(t * 2.2) * 0.16, 0.25 + Math.sin(t * 2.2 + 1) * 0.16]; G = [0.1, 0.1, 0.35, 0.35]; bx = -1.05; tx = 0.8; q0 = -0.6; qx = 0.05; }
    else if (e.mode === 'assis') { H = [0.52, 0.52, -1.2, -1.2]; G = [0, 0, 1.55, 1.55]; bx = -0.52; by = 0.62; tx = 0.5 + Math.sin(t * 0.7) * 0.05; q0 = -0.35; qx = 0.02; }
    if (e.patte > 0) { H[0] = -1.9 + Math.sin(e.patte * 9) * 0.8; G[0] = 0.2; tx = 0.1; }
    P.forEach((p, i) => { p.h.rotation.x = mix(p.h.rotation.x, H[i], L); p.g.rotation.x = mix(p.g.rotation.x, G[i], L); p.p.rotation.x = -(p.h.rotation.x + p.g.rotation.x) * (e.mode === 'air' || e.mode === 'vol' ? 0.25 : 0.85) - (e.mode === 'assis' ? this.corps.rotation.x : 0); });
    this.corps.position.y = mix(this.corps.position.y, by, L); this.corps.rotation.x = mix(this.corps.rotation.x, bx, L); this.corps.rotation.z = mix(this.corps.rotation.z, e.penche || 0, Math.min(1, dt * 8)); this.cou.rotation.x = mix(this.cou.rotation.x, tx, L); this.tete.rotation.y = mix(this.tete.rotation.y, clamp(-(e.tour || 0) * 0.4, -0.6, 0.6) + (e.regard || 0) + (k < 0.05 ? Math.sin(t * 0.6) * 0.22 : 0), Math.min(1, dt * 5)); this.tete.rotation.z = Math.sin(t * 0.43) * 0.05;
    this.queue.forEach((q, i) => { q.rotation.x = mix(q.rotation.x, (i ? qx * (i > 5 ? -0.9 : 1) : q0) + Math.sin(t * 1.7 - i * 0.5) * 0.045, Math.min(1, dt * 7)); q.rotation.y = Math.sin(t * (1.6 + k * 2) - i * 0.55) * (i ? 0.09 : 0.2) + (e.tour || 0) * 0.05; });
    const cl = (t % 4.3) < 0.13 ? 0.08 : 1; for (const y of this.yeux) y.scale.y = cl; this.oreilles.forEach((o, i) => { o.rotation.x = -0.12 - g * 0.5 + ((t * 0.7 + i * 2.1) % 5 < 0.12 ? 0.3 : 0); });
    if (this.bout) { this.bout.rotation.x = 0.25 + clamp(v / 22, 0, 1) * 1.15 + Math.sin(t * (4 + v * 0.5)) * 0.14; this.bout.rotation.z = -0.3; }
  }
}

// ---------- la jet-planche ----------
export function planche(scene, coul, bande) {
  const g = new THREE.Group(); g.rotation.order = 'YXZ'; scene.add(g); const forme = new THREE.Shape(); forme.moveTo(-0.62, -1.7); forme.quadraticCurveTo(-0.7, -2.05, 0, -2.1); forme.quadraticCurveTo(0.7, -2.05, 0.62, -1.7); forme.bezierCurveTo(0.86, -0.4, 0.8, 1, 0, 2.35); forme.bezierCurveTo(-0.8, 1, -0.86, -0.4, -0.62, -1.7);
  const pl = new THREE.ExtrudeGeometry(forme, { depth: 0.1, bevelEnabled: true, bevelSize: 0.07, bevelThickness: 0.06, bevelSegments: 4, curveSegments: 20 }).rotateX(Math.PI / 2); { const p = pl.attributes.position; for (let i = 0; i < p.count; i++) { const z = p.getZ(i); p.setY(i, p.getY(i) + Math.max(0, z - 0.6) ** 2 * 0.17); } pl.computeVertexNormals(); }
  const M = (geo, m, x, y, z) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = true; o.userData.seul = true; g.add(o); return o; }, b = lisse(bande, { roughness: 0.3 }), fer = lisse(0x59636c, { metalness: 0.7, roughness: 0.35 }); M(pl, lisse(coul, { roughness: 0.28 }), 0, 0.05, 0); M(new THREE.BoxGeometry(0.16, 0.03, 2.9), b, 0, 0.115, -0.45); for (const z of [-1.2, 0.25]) M(new THREE.BoxGeometry(0.98, 0.028, 0.34), lisse(0x2c3138, { roughness: 0.95 }), 0, 0.12, z);
  g.feux = []; const feu = new THREE.MeshBasicMaterial({ color: 0x7ff2ff, transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false }); for (const x of [-0.36, 0.36]) { M(new THREE.CylinderGeometry(0.17, 0.22, 0.75, 18).rotateX(Math.PI / 2), fer, x, -0.1, -1.75); M(new THREE.TorusGeometry(0.2, 0.04, 8, 20), b, x, -0.1, -2.12); const f = M(new THREE.ConeGeometry(0.17, 1.5, 14, 1, true).rotateX(-Math.PI / 2).translate(0, 0, -0.75), feu, x, -0.1, -2.1); f.castShadow = false; g.feux.push(f); }
  g.maj = (t, v) => g.feux.forEach((f, i) => f.scale.set(1, 1, 0.3 + v / 30 + Math.sin(t * 41 + i * 2) * 0.12)); g.visible = false; return g;
}
// ---------- le cerf-volant : une grande voile en losange, une barre où le chat s’accroche, une queue de rubans ----------
export function cerfVolant(scene, a, b) {
  const g = new THREE.Group(); g.rotation.order = 'YXZ'; scene.add(g); const S = 4.6, P = [], Cc = [], n = 14, ca = C(a), cb = C(b), blanc = C(0xfff6e4), at = (u, w) => { const l = (1 - Math.abs(w)) * (w > 0 ? 1 : 1), z = w > 0 ? w * S * 0.62 : w * S * 1.05; return [u * l * S * 0.95, 4.6 - (u * l) ** 2 * 1.1 + z * 0.22 - Math.abs(w) * 0.2, z]; };
  for (let i = 0; i < n; i++) for (let j = 0; j < n * 2; j++) { const u0 = i / n * 2 - 1, u1 = (i + 1) / n * 2 - 1, w0 = j / n - 1, w1 = (j + 1) / n - 1, q = [at(u0, w0), at(u1, w0), at(u1, w1), at(u0, w1)], mid = (u0 + u1) / 2, m = (w0 + w1) / 2, c = Math.abs(mid) > 0.84 || Math.abs(m) > 0.88 ? blanc : (mid > 0) === (m > 0) ? ca : cb; for (const k of [0, 1, 2, 0, 2, 3]) { P.push(...q[k]); Cc.push(c.r, c.g, c.b); } }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(Cc, 3)); geo.computeVertexNormals(); const m = lisse(0xffffff, { vertexColors: true, side: THREE.DoubleSide, roughness: 0.7, emissive: 0xffffff, emissiveIntensity: 0.05 }), ajoute = (ge, ma) => { const o = new THREE.Mesh(ge, ma); o.castShadow = true; o.userData.seul = true; g.add(o); return o; }; ajoute(geo, m);
  const bois = lisse(0x8a5c38, { roughness: 0.8 }), tige = (p, q, r) => { const A = new V3(...p), B = new V3(...q), o = ajoute(new THREE.CylinderGeometry(r, r, A.distanceTo(B), 7), bois); o.position.copy(A).add(B).multiplyScalar(0.5); o.quaternion.setFromUnitVectors(new V3(0, 1, 0), B.sub(A).normalize()); }; tige(at(0, 1), at(0, -1), 0.06); tige([-1.1, 1.9, 0.1], [1.1, 1.9, 0.1], 0.06); for (const i of [-1, 1]) { tige([i * 1, 1.9, 0.1], at(i * 0.7, 0), 0.022); tige([i * 1, 1.9, 0.1], at(0, i * 0.7), 0.022); }
  g.rubans = []; for (let i = 0; i < 7; i++) { const o = ajoute(new THREE.PlaneGeometry(0.95, 0.42, 2, 1), i % 2 ? lisse(a, { side: 2 }) : lisse(b, { side: 2 })); g.rubans.push(o); }
  g.maj = (t) => g.rubans.forEach((o, i) => { o.position.set(Math.sin(t * 4 - i * 0.8) * 0.16 * (i + 1), 3.3 - i * 0.22 + Math.cos(t * 3.3 - i * 0.7) * 0.1 * i, -S * 1.05 - 0.5 - i * 0.8); o.rotation.set(Math.PI / 2 + 0.3, 0, Math.sin(t * 5 - i) * 0.5); }); g.visible = false; return g;
}
