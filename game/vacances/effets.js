// Postures des canetons, particules, traces, étoiles et sons des vacances.
import * as THREE from 'three';
import { place, pieces, material } from '../js/gfx/flora.js';
import { settings } from '../js/audio.js';

const V3 = THREE.Vector3;
export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const mix = (a, b, t) => a + (b - a) * t;
export const doux = (k, dt) => 1 - Math.exp(-k * dt);           // rapprochement régulier, quelle que soit la vitesse d’affichage
export const ecart = (a) => Math.atan2(Math.sin(a), Math.cos(a));

// ---------- postures ----------
// o : { hanche, genou, tete, cou, penche (z), avant (x), saute }
export function posture(d, o, t = 0) {
  const { hanche = 0, genou = 0, penche = 0, avant = 0, tete = 0, regard = 0, ecarte = 0 } = o, bas = 0.5 * (1 - Math.cos(hanche)) + 0.5 * (1 - Math.cos(genou - hanche));
  d.legs.forEach((L, i) => { L.hip.rotation.x = -hanche - avant - (o.balance ? Math.sin(t * 2.4 + i * 2) * 0.22 : 0); L.knee.rotation.x = genou + (o.balance ? Math.sin(t * 2.9 + i) * 0.2 : 0); L.ankle.rotation.x = o.pied ?? hanche - genou; L.hip.rotation.z = ecarte * (i ? 1 : -1); });
  d.torso.position.set(0, 1.78 - (o.assis ? 0 : bas), o.recule || 0); d.torso.rotation.set(avant, o.tourne || 0, penche);
  d.neck.rotation.x = -avant * 0.75 - 0.05; d.head.rotation.set(tete + Math.sin(t * 1.4) * 0.03, regard, -penche * 0.6);
  d.talk = Math.max(0, d.talk - 0.016); d.jaw.rotation.x = d.talk > 0 ? Math.abs(Math.sin(d.talk * 25)) * 0.35 : o.bec || 0;
  d.model.scale.setScalar(1.2); d.model.position.y = 0; d.ring.visible = false; d.led.material.emissiveIntensity = 1.8 + Math.sin(t * 4);
}
export const POSE = {
  assis: { hanche: 1.35, genou: 1.3, assis: true, pied: 0 },
  ski: { hanche: 0.85, genou: 1.25, avant: 0.22 },
  oeuf: { hanche: 1.25, genou: 1.75, avant: 0.55 },
  pend: { hanche: 0.45, genou: 0.8, balance: true, pied: 0.2 },
};

export const jourP = { value: 1 }; // clarté des particules selon l’heure
// ---------- particules (neige, poussière, embruns, confettis) ----------
export class Particules {
  constructor(scene, n = 700) {
    this.n = n; this.i = 0; this.v = new Float32Array(n * 3); this.vie = new Float32Array(n); this.max = new Float32Array(n).fill(1); this.g = new Float32Array(n); this.t0 = new Float32Array(n); this.cr = new Float32Array(n); this.al = new Float32Array(n);
    const g = this.geo = new THREE.BufferGeometry(); this.p = new THREE.BufferAttribute(new Float32Array(n * 3), 3).setUsage(THREE.DynamicDrawUsage); this.c = new THREE.BufferAttribute(new Float32Array(n * 4), 4).setUsage(THREE.DynamicDrawUsage); this.s = new THREE.BufferAttribute(new Float32Array(n), 1).setUsage(THREE.DynamicDrawUsage); g.setAttribute('position', this.p); g.setAttribute('aC', this.c); g.setAttribute('aS', this.s);
    this.u = { uH: { value: 800 }, uJ: jourP };
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, toneMapped: false, uniforms: this.u, vertexShader: 'attribute vec4 aC; attribute float aS; uniform float uH; varying vec4 vC; void main(){ vC = aC; vec4 p = modelViewMatrix * vec4(position, 1.); gl_Position = projectionMatrix * p; gl_PointSize = aC.a > 0. ? min(uH * .35, aS * uH * projectionMatrix[1][1] * .5 / max(.5, -p.z)) : 0.; }', fragmentShader: 'varying vec4 vC; uniform float uJ; void main(){ float d = length(gl_PointCoord - .5) * 2.; float a = smoothstep(1., .15, d) * vC.a; if (a < .01) discard; gl_FragColor = vec4(vC.rgb * uJ, a); }' });
    const o = this.o = new THREE.Points(g, m); o.frustumCulled = false; o.renderOrder = 8; scene.add(o);
  }
  jette(x, y, z, vx, vy, vz, { vie = 0.8, taille = 0.6, croit = 1, g = 8, c = [1, 1, 1], a = 0.8 } = {}) {
    const i = this.i = (this.i + 1) % this.n; this.p.setXYZ(i, x, y, z); this.v.set([vx, vy, vz], i * 3); this.vie[i] = this.max[i] = vie; this.g[i] = g; this.t0[i] = taille; this.cr[i] = croit; this.al[i] = a; this.c.setXYZW(i, c[0], c[1], c[2], a); this.vif = true;
  }
  maj(dt, h) {
    this.u.uH.value = h; if (!this.vif) { this.o.visible = false; return; } this.o.visible = true; let vif = false;
    for (let i = 0; i < this.n; i++) { if (this.vie[i] <= 0) continue; this.vie[i] -= dt; const k = i * 3, f = Math.max(0, this.vie[i] / this.max[i]); this.v[k + 1] -= this.g[i] * dt; const a = this.p.array; a[k] += this.v[k] * dt; a[k + 1] += this.v[k + 1] * dt; a[k + 2] += this.v[k + 2] * dt; this.s.array[i] = this.t0[i] * (1 + (1 - f) * this.cr[i]); this.c.array[i * 4 + 3] = this.al[i] * Math.min(1, f * 1.6) * (f > 0 ? 1 : 0); vif = true; }
    this.vif = vif; this.p.needsUpdate = this.c.needsUpdate = this.s.needsUpdate = true;
  }
  boum(x, y, z, n, o, f = 6) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, u = Math.random(), q = Math.sqrt(1 - u * u); this.jette(x, y, z, Math.cos(a) * q * f * (0.4 + Math.random() * 0.6), u * f * (0.5 + Math.random() * 0.7), Math.sin(a) * q * f * (0.4 + Math.random() * 0.6), typeof o === 'function' ? o(i) : o); } }
}
const CONF = [[1, 0.25, 0.2], [1, 0.72, 0.05], [0.2, 0.6, 1], [0.3, 0.85, 0.35], [1, 0.45, 0.75]];
export const confetti = (i) => ({ vie: 1.6 + Math.random(), taille: 0.32, croit: 0, g: 7, c: CONF[i % 5], a: 1 });
export const NEIGE = { vie: 0.7, taille: 0.55, croit: 1.6, g: 6, c: [0.86, 0.92, 1], a: 0.75 }, TERRE = { vie: 1.1, taille: 0.8, croit: 2.4, g: -0.6, c: [0.46, 0.33, 0.2], a: 0.42 }, ECUME = { vie: 0.8, taille: 0.6, croit: 1.2, g: 11, c: [0.88, 0.96, 1], a: 0.7 };

// ---------- traces au sol (skis, pneus, sillage) ----------
export class Trace {
  constructor(scene, { n = 160, w = 0.3, color = 0x8fb0d8, a = 0.5, ouvre = 0 } = {}) {
    this.n = n; this.w = w; this.ouvre = ouvre; this.L = []; const g = this.g = new THREE.BufferGeometry(); this.p = new THREE.BufferAttribute(new Float32Array(n * 6), 3).setUsage(THREE.DynamicDrawUsage); this.al = new THREE.BufferAttribute(new Float32Array(n * 2), 1).setUsage(THREE.DynamicDrawUsage); g.setAttribute('position', this.p); g.setAttribute('aA', this.al); { const b = new Float32Array(n * 2); for (let i = 0; i < n * 2; i++) b[i] = i % 2 ? 1 : -1; g.setAttribute('aB', new THREE.BufferAttribute(b, 1)); } const ix = []; for (let i = 0; i < n - 1; i++) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); g.setIndex(ix);
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, toneMapped: false, uniforms: { c: { value: new THREE.Color(color) } }, vertexShader: 'attribute float aA, aB; varying float vA, vB; varying vec2 vP; void main(){ vA = aA; vB = aB; vP = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', defines: ouvre ? { MOU: 1 } : {}, fragmentShader: `varying float vA, vB; varying vec2 vP; uniform vec3 c; void main(){ float a = vA;
#ifdef MOU
 float b = abs(vB); a *= smoothstep(1., .7, b) * (.35 + .65 * b * b) * (.55 + .45 * sin(vP.x * 3.1 + sin(vP.y * 2.3) * 2.) * sin(vP.y * 2.7 + sin(vP.x * 1.9) * 2.));
#endif
 gl_FragColor = vec4(c, a); }` });
    this.a = a; const o = this.o = new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = 3; scene.add(o); g.setDrawRange(0, 0);
  }
  efface() { this.L.length = 0; this.g.setDrawRange(0, 0); }
  // x, y, z : point au sol ; nx, nz : direction perpendiculaire ; coupe : vrai = en l’air
  ajoute(x, y, z, nx, nz, coupe = false) { const l = this.L[0]; if (l && Math.hypot(l.x - x, l.z - z) < 0.55) return; this.L.unshift({ x, y, z, nx, nz, a: coupe ? 0 : 1, t: 0 }); if (this.L.length > this.n) this.L.pop(); }
  maj(dt) { const L = this.L, n = L.length; if (n < 2) { this.o.visible = false; return; } this.o.visible = true; for (let i = 0; i < n; i++) { const q = L[i]; q.t += dt; const w = this.w + this.ouvre * q.t, f = q.a * this.a * (1 - i / this.n) * (this.ouvre ? Math.exp(-q.t * 0.8) : 1); this.p.setXYZ(i * 2, q.x + q.nx * w, q.y, q.z + q.nz * w); this.p.setXYZ(i * 2 + 1, q.x - q.nx * w, q.y, q.z - q.nz * w); this.al.setX(i * 2, f); this.al.setX(i * 2 + 1, f); } this.p.needsUpdate = this.al.needsUpdate = true; this.g.setDrawRange(0, (n - 1) * 6); }
}

// ---------- halos de lumière : un seul dessin pour tous ----------
let halo = null; const texHalo = () => { if (halo) return halo; const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), d = g.createRadialGradient(32, 32, 0, 32, 32, 32); d.addColorStop(0, 'rgba(255,255,255,1)'); d.addColorStop(0.1, 'rgba(255,255,255,.8)'); d.addColorStop(0.35, 'rgba(255,255,255,.2)'); d.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = d; g.fillRect(0, 0, 64, 64); return halo = new THREE.CanvasTexture(c); };
export const lueurs = (gr, L, s = 15, a = 0.5) => { const g = new THREE.BufferGeometry(), c = new THREE.Color(); g.setAttribute('position', new THREE.Float32BufferAttribute(L.flatMap((q) => [q.x, q.y, q.z]), 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(L.flatMap((q) => c.set(q.c).toArray()), 3)); const p = new THREE.Points(g, new THREE.PointsMaterial({ map: texHalo(), size: s, vertexColors: true, transparent: true, opacity: a, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, toneMapped: false })); p.renderOrder = 7; p.frustumCulled = false; gr.add(p); return p; };
// lanternes sur piquets : deux dessins (les piquets, les lumières). L : { x, y (sol), z, c }
export function lanternes(gr, L, { h = 3.2, s = 7, a = 0.85 } = {}) { const q = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.09, 0.13, h, 5).translate(0, h / 2, 0), new THREE.MeshStandardMaterial({ color: 0x3a3f4c, roughness: 0.7 }), L.length), m = new THREE.Matrix4(); L.forEach((o, i) => q.setMatrixAt(i, m.makeTranslation(o.x, o.y - 0.2, o.z))); q.computeBoundingSphere(); gr.add(q); return lueurs(gr, L.map((o) => ({ ...o, y: o.y + h })), s, a); }

// ---------- étoiles à ramasser ----------
export class Etoiles {
  constructor(scene, max = 64) { const o = pieces('etoile')[0]; this.base = o.matrix; this.im = new THREE.InstancedMesh(o.geo, material('etoile'), max); this.im.frustumCulled = false; this.im.castShadow = true; this.im.count = 0; scene.add(this.im); this.L = []; this.max = max; this.m = new THREE.Matrix4(); this.q = new THREE.Quaternion(); this.s = new V3(); this.e = new THREE.Euler(); this.t = 0; }
  pose(L) { this.L = L.slice(0, this.max).map((p) => ({ ...p, pris: false, k: 0 })); this.im.count = this.L.length; this.total = this.L.length; this.eu = 0; this.im.visible = this.L.length > 0; }
  // rend le nombre d’étoiles attrapées cette fois-ci
  maj(dt, qui, rayon, quand) {
    if (!this.L.length) return 0; this.t += dt; let n = 0;
    this.L.forEach((p, i) => { p.k = p.pris ? Math.max(0, p.k - dt * 5) : Math.min(1, p.k + dt * 3); if (!p.pris) for (const h of qui) { const dx = h.x - p.x, dz = h.z - p.z, dy = (h.y ?? p.y) - p.y; if (dx * dx + dz * dz < rayon * rayon && Math.abs(dy) < (p.h || 4)) { p.pris = true; n++; this.eu++; quand && quand(p, i); break; } }
      const k = p.k * (p.t || 0.85) * (p.pris ? 1 + (1 - p.k) : 1) + 1e-4; this.q.setFromEuler(this.e.set(0, this.t * 2.2 + i * 0.7, 0)); this.im.setMatrixAt(i, this.m.compose(this.s.set(p.x, p.y + Math.sin(this.t * 2.4 + i) * 0.15 + (p.pris ? (1 - p.k) * 2 : 0), p.z), this.q, V.set(k, k, k)).multiply(this.base)); });
    this.im.instanceMatrix.needsUpdate = true; return n;
  }
}
const V = new V3();

// ---------- sons continus : vent et moteur ----------
let ac = null, vent = null, mot = null;
export function reveilleSon() {
  if (ac) { ac.resume?.().catch(() => {}); return; } try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; }
  const b = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate), d = b.getChannelData(0); let l = 0; for (let i = 0; i < d.length; i++) { l = l * 0.6 + (Math.random() * 2 - 1) * 0.4; d[i] = l; }
  const s = ac.createBufferSource(); s.buffer = b; s.loop = true; const f = ac.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 500; f.Q.value = 0.6; const g = ac.createGain(); g.gain.value = 0; s.connect(f).connect(g).connect(ac.destination); s.start(); vent = { f, g };
  const o = ac.createOscillator(), o2 = ac.createOscillator(), mf = ac.createBiquadFilter(), mg = ac.createGain(); o.type = 'sawtooth'; o2.type = 'square'; o.frequency.value = 50; o2.frequency.value = 25; mf.type = 'lowpass'; mf.frequency.value = 260; mg.gain.value = 0; o.connect(mf); o2.connect(mf); mf.connect(mg).connect(ac.destination); o.start(); o2.start(); mot = { o, o2, f: mf, g: mg };
}
export function son(v = 0, m = 0, reg = 0) { // force du vent, volume du moteur, régime 0..1
  if (!ac || !vent) return; const t = ac.currentTime, k = settings.sound && !document.hidden ? 1 : 0; vent.g.gain.setTargetAtTime(v * 0.22 * k, t, 0.1); vent.f.frequency.setTargetAtTime(300 + v * 900, t, 0.1);
  mot.g.gain.setTargetAtTime(m * 0.07 * k, t, 0.08); mot.o.frequency.setTargetAtTime(42 + reg * 95, t, 0.06); mot.o2.frequency.setTargetAtTime(21 + reg * 47, t, 0.06); mot.f.frequency.setTargetAtTime(200 + reg * 520, t, 0.08);
}
// une étoile = une note ; chaque étoile de la série fait monter la gamme
export function note(n = 1) { if (!ac || !settings.sound) return; const G = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24], f = 523.25 * 2 ** (G[Math.min(G.length - 1, n - 1)] / 12), t = ac.currentTime; for (const [k, v] of [[1, 0.13], [2, 0.045]]) { const o = ac.createOscillator(), g = ac.createGain(); o.type = 'triangle'; o.frequency.value = f * k; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.24); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + 0.26); } }
void place; void mix;
