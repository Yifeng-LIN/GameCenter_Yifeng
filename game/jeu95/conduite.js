// Conduite : karts et patins. Une seule règle partout : rien ne bloque. Le sol n’a pas de marche, on glisse le long des murs,
// et si l’on n’avance plus malgré le gaz, on est remis sur la route.
import * as THREE from 'three';
import { place } from '../js/gfx/flora.js';
import { posture, POSE, clamp, mix, doux, ecart } from './effets.js';
import { peinture } from './monde.js';
import { ECH } from './scene.js';

const v = new THREE.Vector3(), w = new THREE.Vector3();
export const TYPES = {
  kart: { r: 1.25, d: 0.72, max: 31, herbe: 19, acc: 17, tourne: 1.9, g: 21 },
  patin: { r: 0.85, d: 0.3, max: 19, herbe: 11, acc: 13, tourne: 2.7, g: 21 },
};
export const depart = (W, x, z, a, type = 'kart') => ({ type, x, z, y: W.y(x, z), yaw: a, cap: a, v: 0, vy: 0, air: false, vol: 0, dir: 0, rou: 0, pi: 0, ro: 0, turbo: 0, der: 0, phase: 0, coince: 0, surs: [], ts: 0 });

function surLeSol(o, sol, dt, g) {
  o.atterrit = false; if (o.air) { o.vy -= g * dt; o.y += o.vy * dt; o.vol += dt; if (o.y <= sol) { o.air = false; o.choc = clamp((-o.vy - 3) / 14, 0, 1); o.y = sol; o.vy = 0; o.pose = o.vol; o.vol = 0; o.atterrit = true; } return; }
  const vs = (sol - o.y) / dt, chute = o.vy - g * dt; if (o.pret && chute - vs > 3.6) { o.air = true; o.vol = 0; o.vy = Math.min(o.vy, 12.5); o.y += o.vy * dt; } else { o.vy = clamp(mix(o.vy, vs, Math.min(1, dt * 16)), -30, 30); o.y = sol; } o.pret = true;
}
// c : { gaz -1..1, x -1..1, der (dérapage), libre } ; rend la force du choc contre un mur
export function conduis(W, o, c, dt) {
  const T = TYPES[o.type], x = clamp(c.x, -1, 1), dehors = o.herbe = W.sol.dur(o.x, o.z) > 0.8; let choc = 0;
  if (o.turbo > 0) o.turbo -= dt; if (o.tm > 0) o.tm -= dt; const max = (dehors ? T.herbe : T.max) * (c.vite || 1) + (o.turbo > 0 ? 9 : 0), s0 = Math.sin(o.yaw), k0 = Math.cos(o.yaw);
  if (!o.air) {
    if (c.gaz > 0.05) o.v += (o.v < 0 ? 30 : o.v < max ? T.acc * c.gaz * (1.12 - o.v / (max + 5)) + 1 : 0) * dt; else if (c.gaz < -0.05) o.v += (o.v > 0.5 ? -30 : -11) * -c.gaz * dt; else o.v -= o.v * (o.type === 'kart' ? 0.75 : 0.45) * dt;
    if (o.v > max) o.v = mix(o.v, max, doux(o.turbo > 0 ? 3 : 1.8, dt)); o.v = Math.max(o.v, -8); o.v += clamp(W.sol.at(o.x - s0, o.z - k0) - W.sol.at(o.x + s0, o.z + k0), -0.9, 0.9) * 2.4 * dt * (Math.abs(o.v) > 1 ? 1 : 0);
  }
  const der = c.der && o.v > 11 && !o.air && Math.abs(o.dir) > 0.25; o.glisse = der; o.dir = mix(o.dir, x, doux(9, dt)); const av = Math.abs(o.v), prise = Math.max(clamp(av / 8, 0, 1), c.gaz ? 0.45 : 0) * (1 - clamp((av - 16) / 70, 0, 0.3));
  o.yaw -= o.dir * T.tourne * (der ? 1.42 : 1) * prise * (o.v < -0.5 ? -1 : 1) * (o.air ? 0.35 : 1) * dt; o.cap += ecart(o.yaw - o.cap) * doux(o.air ? 0.7 : der ? 2.6 : dehors ? 5 : 8, dt); if (av < 3) o.cap = o.yaw;
  if (der) o.der += dt * Math.abs(o.dir); else { if (o.der > 0.75) { o.turbo = Math.max(o.turbo, 0.7 + Math.min(1, o.der * 0.4)); o.v += 4; o.bravo = true; } o.der = 0; }
  // le corps est plus long que large : l’avant et l’arrière sont tenus hors des murs, pas seulement le milieu
  const corps = (q) => { let hx = 0, hz = 0, n = 0; for (let t = 0; t < 3; t++) { let b = false; for (const k of [T.d, -T.d, 0]) { const s = Math.sin(o.yaw) * k, c2 = Math.cos(o.yaw) * k; w.set(q.x + s, 0, q.z + c2); const h = W.pousse(w, T.r); if (!h) continue; q.x = w.x - s; q.z = w.z - c2; hx += h.x; hz += h.z; n++; b = true; } if (!b) break; } const l = Math.hypot(hx, hz); return n ? l > 0.05 ? { x: hx / l, z: hz / l } : { x: -Math.sin(o.cap) * Math.sign(o.v || 1), z: -Math.cos(o.cap) * Math.sign(o.v || 1) } : null; };
  // petits pas : on ne traverse jamais un mur, même très vite
  const n = Math.max(1, Math.ceil(av * dt / 0.6)); for (let i = 0; i < n; i++) {
    const q = v.set(o.x + Math.sin(o.cap) * o.v * dt / n, 0, o.z + Math.cos(o.cap) * o.v * dt / n), h = corps(q); o.x = q.x; o.z = q.z; if (!h) continue;
    let vx = Math.sin(o.cap) * o.v, vz = Math.cos(o.cap) * o.v; const f = -(vx * h.x + vz * h.z); if (f <= 0) continue; choc = Math.max(choc, f); o.mur = { x: h.x, z: h.z }; o.tm = 0.5;
    const face = f / Math.max(0.1, Math.abs(o.v)); vx += h.x * f * 1.25; vz += h.z * f * 1.25; const sg = o.v < 0 ? -1 : 1, nv = Math.hypot(vx, vz); if (nv > 0.4) o.cap = Math.atan2(vx * sg, vz * sg); o.v = sg * nv * (1 - face * 0.25);
    // l’avant se tourne le long du mur : on repart tout seul (d’où que l’on arrive)
    if (c.main) { if (nv <= 0.4) o.cap = o.yaw; continue; } // le joueur, lui, garde son cap : la vue ne tourne que par sa main
    let tx = -h.z, tz = h.x; if (tx * Math.sin(o.yaw) + tz * Math.cos(o.yaw) < 0) { tx = -tx; tz = -tz; } o.yaw += ecart(Math.atan2(tx + h.x * 0.35, tz + h.z * 0.35) - o.yaw) * (o.v >= 0 ? doux(face > 0.75 ? 3.4 : 5.5, dt) : 0); if (nv <= 0.4) o.cap = o.yaw;
  }
  surLeSol(o, W.y(o.x, o.z), dt, T.g);
  // mémoire des bons endroits, et retour automatique si l’on n’avance plus
  o.ts += dt; if (o.ts > 0.7 && !o.air && !dehors && o.v > 6) { o.ts = 0; if (W.mur.libre(o.x, o.z, T.r + 0.7)) { o.surs.push([o.x, o.z, o.cap]); if (o.surs.length > 14) o.surs.shift(); } }
  if (Math.abs(c.gaz) > 0.3 && !o.air) { o.tc = (o.tc || 0) + dt; if (o.tc > 1.3) { if (Math.hypot(o.x - (o.cx ?? 1e9), o.z - (o.cz ?? 1e9)) < 1.6) o.coince += o.tc; else o.coince = 0; o.cx = o.x; o.cz = o.z; o.tc = 0; } } else { o.tc = 0; o.coince = 0; o.cx = undefined; }
  return choc;
}
export function remets(W, o) { // dernier bon endroit ; plusieurs demandes de suite remontent plus loin
  const s = o.surs.length > 1 ? (o.surs.pop(), o.surs.pop()) : o.surs.pop(), p = s ? { x: s[0], z: s[1] } : W.route(o.x, o.z), q = W.place(p.x, p.z, TYPES[o.type].r + 0.4); Object.assign(o, { x: q.x, z: q.z, yaw: s ? s[2] : p.a ?? o.yaw, v: 0, vy: 0, air: false, coince: 0, tc: 0, cx: undefined, turbo: 0, der: 0, dir: 0 }); o.cap = o.yaw; o.y = W.y(o.x, o.z); o.pret = false;
}
export function choc2(a, b, r) { const dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz); if (d >= r || d < 0.01 || Math.abs(a.y - b.y) > 1.6) return 0; const m = (r - d) / 2, nx = dx / d, nz = dz / d; a.x -= nx * m; a.z -= nz * m; b.x += nx * m; b.z += nz * m; const f = (Math.sin(a.cap) * a.v - Math.sin(b.cap) * b.v) * nx + (Math.cos(a.cap) * a.v - Math.cos(b.cap) * b.v) * nz; if (f > 0) { a.v -= f * 0.35; b.v += f * 0.35; } return Math.max(0, f); }

// ---------- modèles ----------
export function faisKart(scene, couleur) {
  const g = place('kart', scene, 0, 0, 0, { s: ECH, mats: { carros: peinture(couleur) } }); g.rotation.order = 'YXZ'; g.volant = place('volant', g, 0, 1.42, 0.32); g.volant.rotation.order = 'YXZ'; g.volant.rotation.x = -0.62;
  g.r = [[-1.32, 1.52], [1.32, 1.52], [-1.42, -1.72], [1.42, -1.72]].map(([x, z], i) => { const q = place('roue5', g, x, 0.56, z, { s: i > 1 ? 1.06 : 0.95 }); q.rotation.order = 'YXZ'; return q; }); g.traverse((o) => { if (o.isMesh) o.material.defines && (o.material.defines.NO_FADE ??= undefined); }); return g;
}
export function poseKart(W, g, o, dt) {
  const s = Math.sin(o.yaw), k = Math.cos(o.yaw), h = (a, b) => W.y(o.x + s * a + k * b, o.z + k * a - s * b);
  if (!o.air) { o.pi = mix(o.pi, Math.atan2(h(-1, 0) - h(1, 0), 2), doux(14, dt)); o.ro = mix(o.ro, Math.atan2(h(0, 0.85) - h(0, -0.85), 1.7), doux(14, dt)); } else o.pi = mix(o.pi, clamp(-o.vy * 0.03, -0.35, 0.4), doux(2.5, dt));
  o.rou += o.v * dt / (0.56 * ECH); o.choc = Math.max(0, (o.choc || 0) - dt * 3.5); g.position.set(o.x, o.y + 0.02 - (o.choc || 0) * 0.08, o.z); g.rotation.set(o.pi, o.yaw - (o.glisse ? o.dir * 0.16 : 0), o.ro - o.dir * o.v * 0.0022); g.volant.rotation.z = -o.dir * 1.3; g.r.forEach((q, i) => { q.rotation.x = o.rou; q.rotation.y = i < 2 ? -o.dir * 0.42 : 0; }); g.updateMatrixWorld(true);
}
export function assieds(d, g, o, t) { v.set(0, -1.2, -0.62).applyMatrix4(g.matrixWorld); d.root.position.copy(v); d.root.rotation.set(g.rotation.x, g.rotation.y, g.rotation.z, 'YXZ'); posture(d, { ...POSE.assis, hanche: 1.42, genou: 0.62, pied: -0.35, avant: -0.06, penche: o.dir * 0.14, regard: -o.dir * 0.4, bec: o.air ? 0.3 : 0 }, t); d.legs.forEach((L) => { L.hip.rotation.z = 0.1 * L.s; }); }
export function patins(d, couleur) { d.patins = d.legs.map((L) => { const g = place('patin', L.ankle, 0, 0, 0, { mats: { carros: peinture(couleur) } }); g.visible = false; return g; }); }
export function posePatin(W, d, o, dt, t) {
  const s = Math.sin(o.yaw), k = Math.cos(o.yaw), h = (a) => W.y(o.x + s * a, o.z + k * a), a = clamp(o.v / 14, 0, 1), pousse = o.pousse ?? 1; if (!o.air) o.pi = mix(o.pi, Math.atan2(h(-0.7) - h(0.7), 1.4), doux(14, dt)); else o.pi = mix(o.pi, 0, doux(3, dt)); o.phase += dt * (2.2 + a * 3.6) * (pousse > 0.1 && !o.air ? 1 : 0); o.choc = Math.max(0, (o.choc || 0) - dt * 3.5); o.tour = o.tour > 0 ? Math.max(0, o.tour - dt * 1.9) : 0;
  d.root.position.set(o.x, o.y + 0.3 * 1.2 * ECH, o.z); d.root.rotation.set(o.pi * 0.8, o.yaw + o.tour * 6.283, 0, 'YXZ'); const w = Math.sin(o.phase), fl = o.air ? 0.75 : 0.45 + a * 0.25 + (o.choc || 0) * 0.6 + (o.v < -0.5 ? 0.1 : 0); posture(d, { hanche: fl, genou: fl * 1.75, avant: 0.12 + a * 0.24, penche: -o.dir * 0.2 * a + w * 0.12 * pousse, regard: -o.dir * 0.3, bec: o.air ? 0.35 : 0 }, t);
  d.torso.position.x = w * 0.14 * pousse; if (!o.air) d.legs.forEach((L) => { const p = Math.max(0, w * -L.s) * pousse * Math.min(1, 0.25 + a); L.hip.rotation.z = L.s * (0.06 + p * 0.5); L.hip.rotation.x += p * 0.55; L.knee.rotation.x -= p * 0.55; L.ankle.rotation.z = -L.hip.rotation.z * 0.7; }); else d.legs.forEach((L) => { L.hip.rotation.z = L.s * 0.16; L.ankle.rotation.z = 0; }); void h;
}
