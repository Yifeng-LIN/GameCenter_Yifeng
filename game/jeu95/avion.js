// L’avion du carrefour : il décolle ici (5 s), monte au-dessus des nuages (10 s), puis se pose dans l’autre jeu (5 s).
// Sa place n’est écrite nulle part : on la cherche au chargement, sur un terrain libre près des autres véhicules.
import * as THREE from 'three';
import { avion } from '../huizhou/modeles.js';
import { clamp, mix, doux, ecart } from './effets.js';

const PI = Math.PI, lisse = (k) => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); }, NUAGE = { vie: 1.5, taille: 4.5, croit: 5, g: 0, c: [1, 1, 1], a: 0.34 };
const ENVOL = 5, DUREE = 15; // l’atterrissage (5 s) se joue à l’arrivée

// un terrain plat et dégagé, avec une ligne droite devant pour rouler : { p: [x, z, cap], r, m, af, piste }
export function placeAvion(W, P) {
  const g = P.G, autres = [...Object.values(P.places).flatMap((s) => [[...s.p, s.r], [...s.af, 4], [...s.m, 0, 4]]), [...g.arr, 24], [...P.arche, 16]], libre = (x, z, r) => W.mur.libre(x, z, r); let m = null, n = -1e9;
  for (const [r, mini, w] of [[11, 40, 10.5], [10, 28, 8.5], [9, 16, 5.5], [7, 0, 5.5]]) {
    for (let d = 24; d < 190; d += 6) for (let a = 0; a < 6.28; a += 6 / d) {
      const x = g.x + Math.sin(a) * d, z = g.z + Math.cos(a) * d; if (Math.abs(x) > W.lx - 60 || Math.abs(z) > W.lz - 60 || !libre(x, z, r) || autres.some(([u, v, , q]) => Math.hypot(x - u, z - v) < q + r + 7)) continue;
      let bas = 1e9, haut = -1e9; for (let i = 0; i < 8; i++) { const y = W.y(x + Math.sin(i * PI / 4) * 8, z + Math.cos(i * PI / 4) * 8); bas = Math.min(bas, y); haut = Math.max(haut, y); } if (haut - bas > 2.6) continue;
      for (let i = 0; i < 24; i++) {
        const c = i * PI / 12, s = Math.sin(c), k = Math.cos(c); let l = 0, y = W.y(x, z); for (; l < 72; l += 4) { const X = x + s * (l + 4), Z = z + k * (l + 4), Y = W.y(X, Z); if (!libre(X, Z, w) || autres.some(([u, v, , q]) => Math.hypot(X - u, Z - v) < q + w - 2) || Math.abs(Y - y) > 0.9) break; y = Y; } if (l < mini) continue;
        let gene = 0; for (let q = l; q < l + 90; q += 6) if (!libre(x + s * q, z + k * q, 5)) gene++; const note = Math.min(l, 60) - d * 0.4 - (haut - bas) * 9 - gene * 1.5; if (note > n) { n = note; m = { x, z, c, l, r }; }
      }
    }
    if (m) break;
  }
  if (!m) { const q = W.place(g.x + 60, g.z + 60, 6); m = { x: q.x, z: q.z, c: 0, l: 20, r: 7 }; }
  const { x, z, c, l } = m, s = Math.sin(c), k = Math.cos(c); let af = null; for (const [u, v] of [[-15, -2], [15, -2], [-15, -9], [15, -9], [-13, 6], [13, 6], [0, -20]]) { const X = x + k * u + s * v, Z = z - s * u + k * v; af ||= libre(X, Z, 3.6) && !autres.some(([i, j, , q]) => Math.hypot(X - i, Z - j) < q + 5) ? [X, Z] : null; } af ||= [x - s * 17, z - k * 17];
  const mx = x - s * 13, mz = z - k * 13; return { p: [x, z, c], r: 8, m: [mx, mz], af: [...af, Math.atan2(mx - s * 14 - af[0], mz - k * 14 - af[1])], piste: Math.min(l, 48) };
}

// le modèle, ses lampes de piste, et le vol
export function hangar({ gros, W, s }) {
  const g = avion(); g.traverse((o) => { o.userData.seul = true; }); gros.add(g); const [x, z, c] = s.p, S = Math.sin(c), K = Math.cos(c);
  const n = Math.max(2, Math.floor(s.piste / 8)), l = new THREE.InstancedMesh(new THREE.SphereGeometry(0.3, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffe08a }), n * 2), M = new THREE.Matrix4(); l.position.set(x, 0, z); for (let i = 0; i < n * 2; i++) { const u = i % 2 ? 6 : -6, v = 10 + (i >> 1) * 8, X = K * u + S * v, Z = -S * u + K * v; l.setMatrixAt(i, M.makeTranslation(X, W.y(x + X, z + Z) + 0.3, Z)); } l.userData.seul = true; l.frustumCulled = false; gros.add(l); return g;
}
const SIEGE = [[-0.62, 3.35, 2.45], [0.62, 3.35, 2.45]];

export function tourAvion({ J, W, E, O, piste }) {
  const { chemin, assis, touche, moments, arrive, poussiere, son, va, lat } = O, v = new THREE.Vector3(), pt = {}; const helice = (q, w) => q.g.helices.forEach((h) => { h.rotation.z += w; });
  const hauteur = (tt) => 165 * lisse((tt - 2.7) / 8.3) + 75 * lisse((tt - 12) / 4); let e = null;
  // distance : on roule de plus en plus vite, on quitte le sol vers la 3e seconde
  const V1 = 105, dist = (tt) => { const A = 2 * piste / 9; return tt < ENVOL ? A * tt * tt / 2 : A * 12.5 + (() => { const u = tt - ENVOL, v0 = A * ENVOL, k = 4; return V1 * u + (v0 - V1) * k * (1 - Math.exp(-u / k)); })(); };
  return {
    debut(q, e0) {
      e = e0; const S = Math.sin(q.ry), K = Math.cos(q.ry), l = dist(DUREE + 3) + 60, l0 = piste + 130; let m = null, n = 1e9;
      // un cap qui reste au-dessus de la ville, avec le virage le plus doux
      for (let i = 0; i < 48; i++) { const c = i * PI / 24, x = q.x + S * l0 + Math.sin(c) * (l - l0), z = q.z + K * l0 + Math.cos(c) * (l - l0), hors = Math.max(0, Math.abs(x) - W.lx + 80) + Math.max(0, Math.abs(z) - W.lz + 80), note = hors * 4 + Math.abs(ecart(c - q.ry)) * 90; if (note < n) { n = note; m = [x, z]; } }
      const p1 = [q.x + S * piste * 0.5, q.z + K * piste * 0.5], p2 = [q.x + S * l0, q.z + K * l0]; e.c = chemin([[q.x, q.z], p1, [q.x + S * piste, q.z + K * piste], p2, [p2[0] + (m[0] - p2[0]) * 0.5, p2[1] + (m[1] - p2[1]) * 0.5], m], 400);
      const L = []; for (let i = 0, tt = 5.4; tt < 14.4; tt += i % 6 === 5 ? 0.42 : 0.17, i++) { e.c.at(dist(tt), pt); const [x, z] = lat(pt, Math.sin(i * 0.4) * 17); L.push({ x, z, y: q.y + hauteur(tt) + 4 + Math.sin(i * 0.27) * 5, h: 6, t: 2.2 }); } E.pose(L);
      e.sol = W.y(q.x, q.z); e.yaw = q.ry; va('roule'); J.msg(J.tactile ? 'Glisse le pouce pour piloter l’avion !' : 'Flèches : piloter l’avion !', 4);
    },
    maj(dt, t, I, q) {
      e.tt = Math.min(DUREE + 4, (e.tt || 0) + dt); const tt = e.tt, vole = tt > 2.7, k = lisse((tt - 3.6) / 2.5), s = dist(tt); e.v = (s - e.s) / dt; e.s = s; e.c.at(s, pt); moments(['', 'Cap à l’est, vers la Chine !', 'Voilà la Chine !']);
      e.dir = mix(e.dir, clamp(I.x, -1, 1), doux(3, dt)); e.dz = mix(e.dz || 0, clamp(I.y, -1, 1), doux(3, dt)); e.o = clamp(e.o - e.dir * 30 * k * dt, -34, 34); e.h = clamp(e.h - e.dz * 22 * k * dt, -16, 26); const [x, z] = lat(pt, e.o * k), sol = W.y(x, z); e.sol = mix(e.sol, sol, doux(vole ? 0.8 : 9, dt));
      const h0 = hauteur(tt), y = Math.max(vole ? mix(e.sol, q.y, lisse((tt - 2.7) / 3)) + h0 + e.h * k : sol, sol) + (vole ? 0.05 : 0.02), mo = e.y0 === undefined ? 0 : (y - e.y0) / Math.max(dt, 1e-3) / Math.max(12, e.v); e.y0 = y; e.pi = mix(e.pi || 0, vole ? clamp(mo, -0.2, 0.42) : 0, doux(4, dt)); e.x = x; e.y = y; e.z = z;
      if (vole && !e.parti) { e.parti = true; J.gros('Décollage !'); O.bravo(); } if (!vole) poussiere(x - Math.sin(pt.a) * 6, sol, z - Math.cos(pt.a) * 6, tt / 2.7);
      e.yaw += ecart(pt.a - e.yaw) * doux(5, dt); q.g.position.set(x, y, z); q.g.rotation.set(-e.pi, e.yaw - e.dir * 0.12 * k, e.dir * 0.42 * k); helice(q, dt * (12 + Math.min(1, tt / 2) * 26)); assis(q, SIEGE, t, { bec: vole && tt < 5 ? 0.35 : 0 });
      // les nuages passent, puis tout devient blanc : on arrive de l’autre côté
      const nu = clamp((h0 - 70) / 60, 0, 1) * (tt > 12.4 ? 3.4 : 0.6); if (Math.random() < dt * 34 * nu) { const a = (Math.random() - 0.5) * (tt > 12.4 ? 34 : 110), d = 60 + Math.random() * 40, [X, Z] = lat({ x: x + Math.sin(pt.a) * d, z: z + Math.cos(pt.a) * d, a: pt.a }, a); J.P.jette(X, y + (Math.random() - 0.6) * 26, Z, 0, 0, 0, NUAGE); }
      touche(dt, v.set(x, y + 4, z), 8, 9); J.camera.suit(v.set(x, y, z), e.yaw, { dist: mix(24, 29, k), haut: mix(8, 9, k), regard: 4.5, avant: 8, fov: 56 + Math.min(10, e.v * 0.08), vite: 3, colle: 60 }, dt); son(clamp(tt / 3, 0.15, 0.8), 0.6, clamp(e.v / 110, 0.1, 0.9)); if (tt >= DUREE) arrive();
    },
  };
}
