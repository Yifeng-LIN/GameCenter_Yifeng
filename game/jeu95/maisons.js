// Relief des maisons proches : volets, encadrements, appuis, vitres, gouttières, descentes, fenêtres de toit, marquises.
// La façade peinte reste dessous et se voit de loin ; ce relief se pose exactement dessus, autour du joueur seulement.
import * as THREE from 'three';

const fr = (x) => x - Math.floor(x), C = 40, RAYON = 104, LOIN = 150;
// même tirage que le shader des façades (voir ha() et couche() dans ville.js)
export const ha = (x, y) => { const h = fr(x * 0.7548776662 + y * 0.569840291 + 0.5); return fr(h * (h + 7.13) * 11.7); };
export const couche = (s, x, y, g, n) => {
  const h = ha(x + g * 7.1, y + g * 7.1), h2 = ha(x * 1.7 + g * 3.3 + 5, y * 1.7 + g * 3.3 + 5), haut = y >= n, bas = y < 0.5, nu = y < -0.5;
  if (s > 9.5) return s - 10; if (s < 0.5) return haut || nu ? 3 : bas ? (h < 0.17 ? 2 : h < 0.3 ? 4 : h < 0.45 ? 3 : 1) : h2 < 0.28 ? 3 : 0;
  if (s < 1.5) return haut || nu ? 6 : h < 0.3 ? 6 : 5; if (s < 2.5) return haut || nu ? 8 : h < 0.3 ? 8 : 7; if (s < 3.5) return haut || nu ? 3 : bas ? (h < 0.25 ? 10 : 0) : h2 < 0.6 ? 9 : 0;
  if (s < 4.5) return haut || nu ? 11 : bas ? (h < 0.2 ? 10 : 11) : g < 0.5 ? 12 : 11; if (s < 5.5) return haut || nu ? 3 : 13; if (s < 6.5) return bas && !nu ? 14 : 15; return bas && !nu && h < 0.4 ? (g < 0.5 ? 4 : 2) : 3;
};
const L = (v) => { v /= 255; return (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4) * 255; }, coul = (r, g, b) => [L(r), L(g), L(b)];
const BLANC = coul(246, 246, 242), PIERRE = coul(232, 226, 212), ZINC = coul(150, 156, 160), FER = coul(44, 48, 54), BRIQUE = coul(178, 96, 72), VERRE = [255, 255, 255], ROUGE = coul(168, 60, 52);
export const VOLETS = [[240, 240, 238], [90, 129, 173], [84, 144, 115], [162, 70, 63], [149, 111, 74], [143, 173, 190], [173, 175, 177]].map((c) => coul(...c));
const uni = [13, 0, 0, 0], VITRE = [99, 0, 0, 0], TUILE = [26, 0, 0, 0];

// Un mur : repère local s (le long, unités), y (hauteur), d (vers la rue)
class Mur {
  constructor(t, f, m) { this.t = t; this.m = m; const l = m.l; this.ux = (m.b[0] - m.a[0]) / l; this.uz = (m.b[1] - m.a[1]) / l; this.n = m.n; }
  p(s, d) { return [this.m.a[0] + this.ux * s + this.n[0] * d, this.m.a[1] + this.uz * s + this.n[1] * d]; }
  face(s0, s1, y0, y1, d, c, m, e = 0) { const t = this.t, n = this.n, q = [[s0, y0, 0, 0], [s1, y0, 1, 0], [s1, y1, 1, 1], [s0, y1, 0, 1]].map(([s, y, u, v]) => { const [x, z] = this.p(s, d); return t.s(x, y, z, n[0], 0, n[1], e ? u * (s1 - s0) / e : u, e ? v * (y1 - y0) / e : v, c, m); }); t.i.push(q[0], q[1], q[2], q[0], q[2], q[3]); }
  // boîte en saillie, sans la face contre le mur
  boite(s0, s1, y0, y1, d0, d1, c, m = uni, dessous = false) {
    const t = this.t, n = this.n, u = [this.ux, this.uz]; this.face(s0, s1, y0, y1, d1, c, m);
    const f = (A, B, nx, ny, nz) => { const q = [A[0], A[1], B[1], B[0]].map(([s, y, d]) => { const [x, z] = this.p(s, d); return t.s(x, y, z, nx, ny, nz, 0.5, 0.5, c, m); }); t.i.push(q[0], q[1], q[2], q[0], q[2], q[3]); };
    f([[s0, y0, d0], [s0, y0, d1]], [[s0, y1, d0], [s0, y1, d1]], -u[0], 0, -u[1]); f([[s1, y0, d1], [s1, y0, d0]], [[s1, y1, d1], [s1, y1, d0]], u[0], 0, u[1]); f([[s0, y1, d1], [s1, y1, d1]], [[s0, y1, d0], [s1, y1, d0]], 0, 1, 0); if (dessous) f([[s0, y0, d0], [s1, y0, d0]], [[s0, y0, d1], [s1, y0, d1]], 0, -1, 0);
  }
  fenetre(X, Y, x, y, w, h, cols, rows, volet, cadre, appui = true) { // x, y, w, h en mètres dans la travée de 3 × 2,8 m
    const s0 = X(x), s1 = X(x + w), y0 = Y(y), y1 = Y(y + h), e = 0.09; this.face(s0, s1, y0, y1, 0.02, VERRE, VITRE);
    if (cadre) { this.boite(s0 - 0.13, s0, y0, y1 + 0.13, 0, e, cadre); this.boite(s1, s1 + 0.13, y0, y1 + 0.13, 0, e, cadre); this.boite(s0, s1, y1, y1 + 0.13, 0, e, cadre, uni, true); }
    for (let i = 0; i <= cols; i++) { const s = s0 + (s1 - s0) * i / cols, q = i === 0 ? 0 : i === cols ? -0.09 : -0.045; this.boite(s + q, s + q + 0.09, y0, y1, 0.02, 0.06, BLANC); }
    for (let i = 0; i <= rows; i++) { const v = y0 + (y1 - y0 - 0.09) * i / rows; this.boite(s0, s1, v, v + 0.09, 0.02, 0.055, BLANC); }
    if (appui) this.boite(s0 - 0.2, s1 + 0.2, y0 - 0.16, y0, 0, 0.2, PIERRE, uni, true);
    if (volet) { const v = X(x + w * 0.5) - s0; for (const q of [s0 - v - 0.14, s1 + 0.14]) { this.boite(q, q + v, y0 - 0.04, y1 + 0.04, 0.03, 0.12, volet); for (const k of [0.16, 0.5, 0.84]) { const c = y0 + (y1 - y0) * k; this.boite(q + 0.05, q + v - 0.05, c - 0.06, c + 0.06, 0.12, 0.145, volet); } } }
  }
}
function maison(t, f) {
  const alea = (k) => fr(Math.sin(f.g * 91.7 + k * 12.9) * 4375.85), vo = VOLETS[Math.min(6, Math.floor(f.vo / 0.14))];
  for (const m of f.murs) {
    if (m.st > 9.5 || m.l < 2.4) continue; const M = new Mur(t, f, m), bw = m.l / m.nb, fw = m.fw, X = (c) => (x) => (c + x / 3) * bw, n = Math.min(m.nw, 6);
    for (let c = 0; c < m.nb; c++) for (let k = 0; k < n; k++) {
      const q = couche(m.st, c, k, m.g, m.nw), S = X(c), Y = (y) => m.gy + (k + y / 2.8) * fw; if (q === 3 || q === 6 || q === 8 || q === 11 || q === 14 || q === 15) continue;
      const [ha0, hb0] = [M.p(S(0.7), -0.05), M.p(S(2.3), -0.05)].map((p) => f.base + f.ht(...p)), libre = Math.min(ha0, hb0) - 0.25; if (Y(2.35) > libre + 0.2 || Y(0.4) < f.sol(...M.p(S(1.5), 0.3)) - 1.2) continue;
      if (q === 0) M.fenetre(S, Y, 0.95, 0.85, 1.1, 1.35, 2, 1, vo, PIERRE); else if (q === 1) M.fenetre(S, Y, 0.75, 0.75, 1.5, 1.45, 3, 1, vo, PIERRE); else if (q === 7) M.fenetre(S, Y, 0.95, 0.85, 1.1, 1.35, 2, 1, vo, PIERRE);
      else if (q === 5) { M.fenetre(S, Y, 1, 0.85, 1, 1.4, 2, 1, null, BRIQUE); M.boite(S(0.8), S(2.2), Y(2.34), Y(2.6), 0, 0.12, BRIQUE, uni, true); }
      else if (q === 2) { const s0 = S(0.98), s1 = S(2.02), y0 = Y(0), y1 = Y(2.2); M.boite(s0 - 0.16, s0, y0, y1 + 0.16, 0, 0.12, PIERRE); M.boite(s1, s1 + 0.16, y0, y1 + 0.16, 0, 0.12, PIERRE); M.boite(s0, s1, y1, y1 + 0.16, 0, 0.12, PIERRE, uni, true); for (const [a, b] of [[0.1, 0.46], [0.54, 0.9]]) for (const [c0, c1] of [[0.08, 0.42], [0.5, 0.92]]) M.boite(s0 + (s1 - s0) * a, s0 + (s1 - s0) * b, y0 + (y1 - y0) * c0, y0 + (y1 - y0) * c1, 0.02, 0.07, vo); M.boite(s1 - 0.26, s1 - 0.18, y0 + 1.55, y0 + 1.75, 0.02, 0.16, FER); M.boite(s0 - 0.5, s1 + 0.5, y1 + 0.42, y1 + 0.54, 0, 1.15, f.toit, TUILE, true); M.boite(s0 - 0.35, s1 + 0.35, y0 - 0.5, y0 + 0.1, 0, 0.75, PIERRE); }
      else if (q === 4) { const s0 = S(0.38), s1 = S(2.62), y0 = Y(0), y1 = Y(2.16); M.boite(s0 - 0.14, s0, y0, y1 + 0.14, 0, 0.1, PIERRE); M.boite(s1, s1 + 0.14, y0, y1 + 0.14, 0, 0.1, PIERRE); M.boite(s0, s1, y1, y1 + 0.14, 0, 0.1, PIERRE, uni, true); for (let i = 0; i < 5; i++) M.boite(s0 + 0.05, s1 - 0.05, y0 + (y1 - y0) * (i / 5) + 0.05, y0 + (y1 - y0) * ((i + 1) / 5) - 0.04, 0.01, 0.05, BLANC); }
      else if (q === 9) { M.fenetre(S, Y, 0.45, 0.12, 2.1, 2.15, 3, 1, null, null, false); const s0 = S(0.12), s1 = S(2.88), y0 = Y(0); M.boite(s0, s1, y0 - 0.22, y0, 0, 1.7, PIERRE, uni, true); M.boite(s0, s1, y0 + 1.55, y0 + 1.65, 1.58, 1.68, FER, uni, true); for (let i = 0; i <= 12; i++) { const s = s0 + (s1 - s0 - 0.06) * i / 12; M.boite(s, s + 0.06, y0, y0 + 1.55, 1.6, 1.66, FER); } }
      else if (q === 10) { M.face(S(0.3), S(1.45), Y(0.1), Y(2.2), 0.02, VERRE, VITRE); M.face(S(1.55), S(2.7), Y(0.1), Y(2.2), 0.02, VERRE, VITRE); M.boite(S(0.1), S(2.9), Y(2.38), Y(2.66), 0, 0.22, ROUGE, uni, true); for (const x of [0.2, 1.45, 2.7]) M.boite(S(x), S(x + 0.1), Y(0), Y(2.35), 0, 0.1, FER); }
      else if (q === 12) for (let i = 0; i < 3; i++) M.face(S(0.05 + i), S(0.95 + i), Y(1.26), Y(2.14), 0.02, VERRE, VITRE);
      else if (q === 13) { M.fenetre(S, Y, 0.18, 1.22, 2.64, 1.18, 4, 1, null, PIERRE); M.boite(S(0.18), S(2.82), Y(0.8), Y(1.2), 0, 0.05, coul(72, 122, 158)); }
    }
  }
  if (f.plat || f.haut < 4) return;
  // gouttières et descentes le long des rives basses
  let desc = 0; for (const e of f.rives) { const l = Math.hypot(e.b[0] - e.a[0], e.b[1] - e.a[1]); if (l < 1.5 || Math.abs(e.ya - e.yb) > 0.3) continue; const M = new Mur(t, f, { a: e.a, b: e.b, l, n: e.n }), y = (e.ya + e.yb) / 2; M.boite(0, l, y - 0.3, y - 0.08, -0.02, 0.2, ZINC, uni, true); if (desc < 2 && l > 4 && !f.app) { desc++; const s = l - 0.75; M.boite(s, s + 0.16, f.sol(...M.p(s, 0)) - 0.2, y - 0.25, -0.62, -0.46, ZINC); } }
  // fenêtres de toit
  f.pans.forEach((p, i) => { if (p.C.length < 3 || p.s < 0.25 || p.s > 1.9 || p.ar < 26) return; const nb = p.ar > 70 && alea(i) > 0.35 ? 2 : alea(i + 3) > 0.45 ? 1 : 0; let cx = 0, cz = 0; for (const q of p.C) { cx += q[0]; cz += q[1]; } cx /= p.C.length; cz /= p.C.length;
    for (let k = 0; k < nb; k++) { const o = nb === 2 ? (k ? 2.1 : -2.1) : (alea(i + 7) - 0.5) * 1.5, [dx, dz] = p.d, nl = Math.hypot(p.s, 1), N = [-dx * p.s / nl, 1 / nl, -dz * p.s / nl], P = (a, b, h) => { const x = cx + o * dz + a * dz + b * dx / nl, z = cz - o * dx - a * dx + b * dz / nl; return [x + N[0] * h, f.base + p.f(x, z) + 0.12 + N[1] * h, z + N[2] * h]; }, W = 0.66, H = 0.95, dal = (a, b, h, c, m) => { const q = [[-a, -b], [a, -b], [a, b], [-a, b]].map(([u, v]) => t.s(...P(u, v, h), ...N, (u + a) / 2 / a, (v + b) / 2 / b, c, m)); t.i.push(q[0], q[1], q[2], q[0], q[2], q[3]); return q; };
      dal(W, H, 0.12, FER, uni); dal(W - 0.12, H - 0.12, 0.135, VERRE, VITRE); for (const [a, b, u, v] of [[-W, -H, W, -H], [W, -H, W, H], [W, H, -W, H], [-W, H, -W, -H]]) { const q = [P(a, b, 0), P(u, v, 0), P(u, v, 0.12), P(a, b, 0.12)], r = q.map((w) => t.s(...w, N[0], N[1], N[2], 0.5, 0.5, FER, uni)); t.i.push(r[0], r[1], r[2], r[0], r[2], r[3]); } } });
}

export class Relief {
  constructor(scene, fiches, mat, Tas) { this.scene = scene; this.mat = mat; this.Tas = Tas; this.G = new Map(); this.M = new Map(); for (const f of fiches) { const k = Math.floor(f.x / C) + ',' + Math.floor(f.z / C); if (!this.G.has(k)) this.G.set(k, []); this.G.get(k).push(f); } this.t = 0; this.file = []; }
  fais(k) { const t = new this.Tas(); for (const f of this.G.get(k)) maison(t, f); let m = null; if (t.k) { m = new THREE.Mesh(t.geo(), this.mat); m.castShadow = false; m.receiveShadow = true; m.matrixAutoUpdate = false; m.userData.seul = true; m.name = 'relief'; this.scene.add(m); } this.M.set(k, m); }
  maj(cam, tout = false) { // un carré par image au plus : pas d’à-coup
    const x = cam.position.x, z = cam.position.z; if (++this.t % 15 === 1 || tout) { this.file = []; const n = Math.ceil(RAYON / C) + 1, a = Math.floor(x / C), b = Math.floor(z / C); for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) { const k = a + i + ',' + (b + j), d = Math.hypot((a + i + 0.5) * C - x, (b + j + 0.5) * C - z); if (d < RAYON && this.G.has(k) && !this.M.has(k)) this.file.push([d, k]); } this.file.sort((p, q) => q[0] - p[0]); for (const [k, m] of this.M) { const [i, j] = k.split(',').map(Number); if (Math.hypot((i + 0.5) * C - x, (j + 0.5) * C - z) > LOIN) { if (m) { this.scene.remove(m); m.geometry.dispose(); } this.M.delete(k); } } }
    if (tout) while (this.file.length) this.fais(this.file.pop()[1]); else if (this.file.length) this.fais(this.file.pop()[1]);
  }
}
