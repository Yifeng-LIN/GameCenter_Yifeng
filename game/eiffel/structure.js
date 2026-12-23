// Le calcul de la Tour : un vrai modèle de barres en 3D (éléments finis), résolu dans le navigateur.
// Unités : mètre, newton, kilogramme, seconde. Axe y vers le haut. Aucun lien avec l’affichage.
// Géométrie : cotes connues de la Tour (124,90 m entre bords extérieurs des piliers, 74,24 m entre bords intérieurs,
// étages à 57,63 / 115,73 / 276,13 m, piliers inclinés à 54°). Les sections des barres sont estimées, puis réglées
// pour retrouver le poids (7 300 t de fer) et la fréquence mesurée (0,32 Hz) : voir tools/eiffel/README.md.

export const ETAGES = [57.63, 115.73, 276.13], G0 = 9.81;
export const FER = { E: 190e9, G: 76e9, rho: 7850, limite: 240 }; // fer puddlé ; limite en MPa

const lerp = (a, b, t) => a + (b - a) * t;
const inter = (T, h) => { let i = 0; while (i < T.length - 2 && h > T[i + 1][0]) i++; const [a, p] = T[i], [b, q] = T[i + 1]; return lerp(p, q, Math.min(1, Math.max(0, (h - a) / (b - a)))); };
const JONCTION = 188, RAIDE = 0.1, HAUT = 0.65; // réglages : croisillons entre piliers, sections du fût
// demi-largeur extérieure et intérieure des piliers selon la hauteur
const PENTE = (62.45 - 32.86) / 57.63;
export function dehors(h) {
  if (h <= 57.63) return 62.45 - PENTE * h;
  if (h <= 115.73) { const t = (h - 57.63) / 58.1, a = 32.86, b = 18.9, m0 = -0.34 * 58.1, m1 = -0.158 * 58.1, t2 = t * t, t3 = t2 * t; return (2 * t3 - 3 * t2 + 1) * a + (t3 - 2 * t2 + t) * m0 + (-2 * t3 + 3 * t2) * b + (t3 - t2) * m1; }
  return 18.9 * Math.exp(-(h - 115.73) / 120.6);
}
export const dedans = (h) => (h <= 57.63 ? lerp(37.12, 17.9, h / 57.63) : h <= 115.73 ? inter([[57.63, 17.9], [70, 15.1], [82, 12.9], [94, 11.1], [105, 9.7], [115.73, 8.6]], h) : h < JONCTION ? 8.6 * (1 - (h - 115.73) / (JONCTION - 115.73)) : 0);

export const NIVEAUX = [0, 12.5, 25, 37.5, 49.5, 57.63, 69, 80.5, 92, 104, 115.73, 127, 138, 148.5, 158.5, 168.5, 178.5, 188, 197, 206, 214.5, 222.5, 230.5, 238, 245, 251.5, 258, 264, 270, 276.13];
const iEt = ETAGES.map((h) => NIVEAUX.indexOf(h)), iJ = NIVEAUX.indexOf(JONCTION);

const AIRE = [[0, 0.098], [57, 0.088], [58, 0.074], [115, 0.062], [116, 0.05 * HAUT], [187, 0.032 * HAUT], [189, 0.036 * HAUT], [276, 0.011 * HAUT]];
const COTE = [[0, 0.95], [57, 0.9], [116, 0.75], [188, 0.62], [276, 0.42]];

/** Construit la liste des nœuds et des barres. */
export function modele() {
  const N = [], B = [], niv = [];
  const noeud = (x, y, z, l) => (N.push([x, y, z, l]), N.length - 1);
  const S = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
  NIVEAUX.forEach((h, l) => {
    const o = dehors(h), i = dedans(h);
    if (l < iJ) niv.push(S.map(([x, z]) => [noeud(x * o, h, z * o, l), noeud(x * i, h, z * o, l), noeud(x * i, h, z * i, l), noeud(x * o, h, z * i, l)])); // coin, face z, cœur, face x
    else { const c = S.map(([x, z]) => noeud(x * o, h, z * o, l)), m = [[0, -1], [1, 0], [0, 1], [-1, 0]].map(([x, z]) => noeud(x * o, h, z * o, l)); niv.push({ c, m }); }
  });
  const barre = (a, b, type, A, b0, l, p = -1) => { const P = N[a], Q = N[b]; B.push({ a, b, type, A, cote: b0, L: Math.hypot(P[0] - Q[0], P[1] - Q[1], P[2] - Q[2]), l, p }); };
  const sec = (h) => ({ A: inter(AIRE, h), c: inter(COTE, h) });
  for (let l = 0; l < NIVEAUX.length; l++) {
    const h = NIVEAUX[l], s = sec(h), n = niv[l], et = iEt.includes(l) || l === iEt[0] - 1;
    const haut = l === NIVEAUX.length - 1, sh = s.A * (haut ? 2.2 : et ? 0.42 : 0.2), ch = s.c * (haut ? 1.5 : et ? 0.95 : 0.72); // les planchers sont raides
    if (l < iJ) {
      if (l) for (let p = 0; p < 4; p++) { const q = n[p]; for (let k = 0; k < 4; k++) barre(q[k], q[(k + 1) % 4], 'h', sh, ch, l, p); barre(q[0], q[2], 'i', sh * 0.6, ch * 0.7, l, p); }
      // poutres entre les piliers : grandes ceintures aux étages, entretoises plus haut
      if (et || l > iEt[1]) {
        const k = l === iEt[1] || l <= iEt[0] ? 1 : 0.9, sb = s.A * 0.55 * k, cb = s.c * (k === 1 ? 1.05 : 0.8);
        for (const [p, q, a, b] of [[0, 1, 1, 1], [2, 3, 1, 1], [1, 2, 3, 3], [3, 0, 3, 3]]) { barre(n[p][a], n[q][b], 'c', sb, cb, l); if (k === 1) barre(n[p][2], n[q][2], 'c', sb, cb, l);
          if (l > iEt[1]) { const v = niv[l - 1], g = s.A * RAIDE; barre(v[p][a], n[q][b], 'e', g, s.c * 0.45, l); barre(v[q][b], n[p][a], 'e', g, s.c * 0.45, l); } } // croisillons entre les piliers
      }
    } else { const { c, m } = n; for (let k = 0; k < 4; k++) { barre(c[k], m[k], 'h', sh * 1.3, ch, l); barre(m[k], c[(k + 1) % 4], 'h', sh * 1.3, ch, l); } barre(m[0], m[2], 'i', sh, ch * 0.7, l); barre(m[1], m[3], 'i', sh, ch * 0.7, l); barre(m[0], m[1], 'i', sh * 0.6, ch * 0.6, l); barre(m[2], m[3], 'i', sh * 0.6, ch * 0.6, l); }
    if (!l) continue;
    const hm = (h + NIVEAUX[l - 1]) / 2, t = sec(hm), av = niv[l - 1], sd = t.A * 0.3, cd = t.c * 0.8;
    if (l < iJ) {
      for (let p = 0; p < 4; p++) for (let k = 0; k < 4; k++) { const u = (k + 1) % 4; barre(av[p][k], n[p][k], 'a', t.A, t.c, l, p); barre(av[p][k], n[p][u], 'd', sd, cd, l, p); barre(av[p][u], n[p][k], 'd', sd, cd, l, p); }
      if (l === iEt[0]) for (const [p, q, a, b] of [[0, 1, 1, 1], [2, 3, 1, 1], [1, 2, 3, 3], [3, 0, 3, 3]]) for (const [x, y] of [[a, b], [2, 2]]) { barre(av[p][x], n[q][y], 'c', t.A * 0.25, cd, l); barre(av[q][y], n[p][x], 'c', t.A * 0.25, cd, l); }
    } else {
      const { c, m } = n;
      if (l === iJ) for (let k = 0; k < 4; k++) { // les quatre piliers se rejoignent
        const p = av[k], mz = k < 2 ? m[0] : m[2], mx = k === 1 || k === 2 ? m[1] : m[3];
        barre(p[0], c[k], 'a', t.A, t.c, l); barre(p[1], mz, 'a', t.A * 0.8, t.c, l); barre(p[3], mx, 'a', t.A * 0.8, t.c, l); barre(p[2], mz, 'd', sd, cd, l); barre(p[2], mx, 'd', sd, cd, l);
        barre(p[0], mz, 'd', sd, cd, l); barre(p[0], mx, 'd', sd, cd, l); barre(p[1], c[k], 'd', sd, cd, l); barre(p[3], c[k], 'd', sd, cd, l);
      } else for (let k = 0; k < 4; k++) { const e = (k + 1) % 4, A = av; barre(A.c[k], c[k], 'a', t.A, t.c, l); barre(A.m[k], m[k], 'a', t.A * 0.6, t.c * 0.8, l); barre(A.c[k], m[k], 'd', sd, cd, l); barre(A.m[k], c[k], 'd', sd, cd, l); barre(A.m[k], c[e], 'd', sd, cd, l); barre(A.c[e], m[k], 'd', sd, cd, l); }
    }
  }
  // poids : goussets, rivets et petites pièces sont répartis sur les barres pour arriver à 6 100 t de charpente
  const vol = B.reduce((s, b) => s + b.A * b.L, 0), kp = 6.1e6 / (vol * FER.rho); // le reste (planchers) est posé aux étages
  const M = new Float64Array(N.length); for (const b of B) { const m = b.A * b.L * FER.rho * kp / 2; b.m = m * 2; M[b.a] += m; M[b.b] += m; }
  const plancher = iEt.map((l) => N.map((n, i) => (n[3] === l ? i : -1)).filter((i) => i >= 0)), MP = [1.4e6, 0.65e6, 0.35e6];
  plancher.forEach((L, k) => L.forEach((i) => { M[i] += MP[k] / L.length; }));
  return { N, B, M, niv, plancher, iEt, iJ, kp };
}

function repere(P, Q) { const L = Math.hypot(Q[0] - P[0], Q[1] - P[1], Q[2] - P[2]), x = [(Q[0] - P[0]) / L, (Q[1] - P[1]) / L, (Q[2] - P[2]) / L], r = Math.abs(x[1]) > 0.99 ? [1, 0, 0] : [0, 1, 0]; let z = [x[1] * r[2] - x[2] * r[1], x[2] * r[0] - x[0] * r[2], x[0] * r[1] - x[1] * r[0]]; const n = Math.hypot(...z); z = z.map((v) => v / n); return [x, [z[1] * x[2] - z[2] * x[1], z[2] * x[0] - z[0] * x[2], z[0] * x[1] - z[1] * x[0]], z]; }
function rigidite(b) { // poutre 3D à 12 degrés de liberté, dans son repère
  const { A, L } = b, I = A * (0.4 * b.cote) ** 2, J = I * 1.2, E = FER.E, k = new Float64Array(144), s = (i, j, v) => { k[i * 12 + j] = v; k[j * 12 + i] = v; };
  const a = E * A / L, t = FER.G * J / L, c = 12 * E * I / L ** 3, d = 6 * E * I / L ** 2, e = 4 * E * I / L;
  s(0, 0, a); s(6, 6, a); s(0, 6, -a); s(3, 3, t); s(9, 9, t); s(3, 9, -t);
  s(1, 1, c); s(7, 7, c); s(1, 7, -c); s(1, 5, d); s(1, 11, d); s(5, 7, -d); s(7, 11, -d); s(5, 5, e); s(11, 11, e); s(5, 11, e / 2);
  s(2, 2, c); s(8, 8, c); s(2, 8, -c); s(2, 4, -d); s(2, 10, -d); s(4, 8, d); s(8, 10, d); s(4, 4, e); s(10, 10, e); s(4, 10, e / 2);
  return k;
}

/** Assemble et factorise (Cholesky bande). garde(barre) choisit les barres ; appuis : nœuds tenus en plus (échafaudages). */
export function assemble(mod, garde = () => true, appuis = []) {
  const { N, B } = mod, n = N.length * 6, vus = new Uint8Array(N.length); let lb = 0;
  const idx = []; B.forEach((b, i) => { if (garde(b)) { idx.push(i); vus[b.a] = vus[b.b] = 1; lb = Math.max(lb, Math.abs(b.a - b.b) * 6 + 6); } });
  const W = lb + 1, K = new Float64Array(n * W), fixe = new Uint8Array(n); // K[i*W + (j-i+lb)], j ≤ i
  for (const i of idx) {
    const b = B[i], R = b.R || (b.R = repere(N[b.a], N[b.b])), k = b.k || (b.k = rigidite(b)), g = new Float64Array(144), t = new Float64Array(144);
    for (let r = 0; r < 12; r++) for (let q = 0; q < 4; q++) for (let c = 0; c < 3; c++) { let v = 0; for (let m = 0; m < 3; m++) v += k[r * 12 + q * 3 + m] * R[m][c]; t[r * 12 + q * 3 + c] = v; }
    for (let q = 0; q < 4; q++) for (let r = 0; r < 3; r++) for (let c = 0; c < 12; c++) { let v = 0; for (let m = 0; m < 3; m++) v += R[m][r] * t[(q * 3 + m) * 12 + c]; g[(q * 3 + r) * 12 + c] = v; }
    const D = (q) => (q < 6 ? b.a * 6 + q : b.b * 6 + q - 6);
    for (let r = 0; r < 12; r++) for (let c = 0; c < 12; c++) { const I = D(r), J = D(c); if (J <= I) K[I * W + J - I + lb] += g[r * 12 + c]; }
  }
  const bloque = (d) => { fixe[d] = 1; K[d * W + lb] += 1e18; };
  N.forEach((p, i) => { if (!vus[i]) for (let d = 0; d < 6; d++) bloque(i * 6 + d); else if (p[3] === 0 || appuis.includes(i)) for (let d = 0; d < 3; d++) bloque(i * 6 + d); });
  for (let i = 0; i < n; i++) { const i0 = Math.max(0, i - lb), oi = i * W + lb - i; for (let j = i0; j <= i; j++) { const oj = j * W + lb - j, k0 = Math.max(i0, j - lb); let v = K[oi + j]; for (let k = k0; k < j; k++) v -= K[oi + k] * K[oj + k]; if (i === j) { if (!(v > 0)) throw new Error('structure instable'); K[oi + i] = Math.sqrt(v); } else K[oi + j] = v / K[oj + j]; } }
  const resout = (F) => { const x = Float64Array.from(F); for (let i = 0; i < n; i++) if (fixe[i]) x[i] = 0; for (let i = 0; i < n; i++) { const o = i * W + lb - i; let v = x[i]; for (let j = Math.max(0, i - lb); j < i; j++) v -= K[o + j] * x[j]; x[i] = v / K[o + i]; } for (let i = n - 1; i >= 0; i--) { const o = i * W + lb - i, v = x[i] /= K[o + i]; for (let j = Math.max(0, i - lb); j < i; j++) x[j] -= K[o + j] * v; } return x; };
  return { n, vus, idx, fixe, resout };
}

/** Efforts aux bouts de chaque barre : [N (traction +), My a, Mz a, My b, Mz b]. dil : dilatation empêchée (αΔT). */
export function efforts(mod, U, sys, dil = 0) {
  const S = new Float32Array(mod.B.length * 5);
  for (const i of sys ? sys.idx : mod.B.keys()) { const b = mod.B[i], u = new Float64Array(12), f = [0, 0, 0, 0, 0]; for (let q = 0; q < 4; q++) { const o = (q < 2 ? b.a : b.b) * 6 + (q % 2) * 3; for (let r = 0; r < 3; r++) u[q * 3 + r] = b.R[r][0] * U[o] + b.R[r][1] * U[o + 1] + b.R[r][2] * U[o + 2]; }
    [6, 4, 5, 10, 11].forEach((r, m) => { let v = 0; for (let c = 0; c < 12; c++) v += b.k[r * 12 + c] * u[c]; f[m] = v; }); f[0] -= FER.E * b.A * dil; S.set(f, i * 5); }
  return S;
}
/** Contrainte principale de plus grande valeur au bout e (0/1) d’une barre, en MPa, signée (traction +, compression −). */
export function principale(b, S, o, e) {
  const I = b.A * (0.4 * b.cote) ** 2, m = (Math.abs(S[o + 1 + e * 2]) + Math.abs(S[o + 2 + e * 2])) * b.cote / 2 / I, n = S[o] / b.A, s = n >= 0 ? n + m : n - m;
  const v = Math.hypot(S[o + 1] + S[o + 3], S[o + 2] + S[o + 4]) / b.L / (b.A * 0.5); // cisaillement repris par les deux âmes
  return (s / 2 + Math.sign(s || 1) * Math.sqrt(s * s / 4 + v * v)) / 1e6;
}

export const vitesse = (h, haut) => haut * Math.pow(Math.max(h, 10) / 300, 0.15);
const TRAINEE = 0.3; // barres ajourées et rafale qui ne frappe pas toute la Tour à la fois : réglé pour ~15 cm au sommet dans la tempête de 1999 (13 cm mesurés)
export function forceVent(mod, dir, haut /* m/s à 300 m */, uniforme = 0) {
  const F = new Float64Array(mod.N.length * 6);
  for (const b of mod.B) { const P = mod.N[b.a], Q = mod.N[b.b], c = ((Q[0] - P[0]) * dir[0] + (Q[2] - P[2]) * dir[1]) / b.L, q = uniforme || 0.613 * vitesse((P[1] + Q[1]) / 2, haut) ** 2, f = q * TRAINEE * b.cote * b.L * Math.sqrt(Math.max(0, 1 - c * c)) * (b.type === 'a' ? 1 : 0.55) / 2; for (const i of [b.a, b.b]) { F[i * 6] += f * dir[0]; F[i * 6 + 2] += f * dir[1]; } }
  mod.plancher.forEach((L, k) => { const h = ETAGES[k], f = (uniforme || 0.613 * vitesse(h, haut) ** 2) * 1.3 * [70 * 5, 41 * 4, 18 * 8][k] * 0.6 / L.length; for (const i of L) { F[i * 6] += f * dir[0]; F[i * 6 + 2] += f * dir[1]; } });
  return F;
}
export const DALLES = [4220, 1650, 350];
export function forceVerticale(mod, parEtage) { const F = new Float64Array(mod.N.length * 6); mod.plancher.forEach((L, k) => L.forEach((i) => { F[i * 6 + 1] -= parEtage[k] / L.length; })); return F; }
export function forcePoids(mod, vus) { const F = new Float64Array(mod.N.length * 6); mod.M.forEach((m, i) => { if (!vus || vus[i]) F[i * 6 + 1] = -m * G0; }); return F; }
export function forceChaleur(mod, dil) { const F = new Float64Array(mod.N.length * 6); for (const b of mod.B) { const f = FER.E * b.A * dil; for (let c = 0; c < 3; c++) { F[b.a * 6 + c] -= f * b.R[0][c]; F[b.b * 6 + c] += f * b.R[0][c]; } } return F; }

/** Modes de vibration (itération de sous-espace). */
export function modes(mod, sys, p = 14, tours = 9) {
  const n = sys.n, m = new Float64Array(n); mod.M.forEach((v, i) => { for (let d = 0; d < 3; d++) m[i * 6 + d] = sys.fixe[i * 6 + d] ? 0 : v; });
  let s = 7; const al = () => ((s = s * 16807 % 2147483647) / 2147483647) - 0.5; let X = Array.from({ length: p }, (_, j) => Float64Array.from({ length: n }, (_, i) => (m[i] ? al() * 0.2 + (i % 6 === (j % 3) ? Math.sin((j + 1) * mod.N[i / 6 | 0][1] / 120) : 0) : 0))), w2;
  for (let it = 0; it < tours; it++) {
    const Z = X.map((x) => x.map((v, i) => v * m[i])), Y = Z.map((z) => sys.resout(z)), dot = (a, b, w) => { let v = 0; for (let i = 0; i < n; i++) v += a[i] * b[i] * (w ? w[i] : 1); return v; };
    const Kr = Y.map((y) => Z.map((z) => dot(y, z))), Mr = Y.map((y) => Y.map((z) => dot(y, z, m)));
    const { val, vec } = propres(Kr, Mr); w2 = val; X = val.map((_, j) => { const x = new Float64Array(n); for (let q = 0; q < p; q++) { const c = vec[q][j]; for (let i = 0; i < n; i++) x[i] += Y[q][i] * c; } return x; });
  }
  return w2.map((v, j) => { const phi = X[j], gam = [0, 0, 0]; for (let i = 0; i < n; i++) if (i % 6 < 3) gam[i % 6] += phi[i] * m[i]; return { w: Math.sqrt(v), f: Math.sqrt(v) / 2 / Math.PI, phi, gam }; }).slice(0, p - 2);
}
function jacobi(A) { const n = A.length, V = A.map((_, i) => A.map((_, j) => +(i === j))); A = A.map((r) => r.slice()); for (let t = 0; t < 60; t++) { let h = 0; for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) { const a = A[i][j]; h += a * a / Math.abs(A[i][i] * A[j][j] || 1); if (Math.abs(a) < 1e-300) continue; const th = (A[j][j] - A[i][i]) / 2 / a, q = Math.sign(th || 1) / (Math.abs(th) + Math.sqrt(th * th + 1)), c = 1 / Math.sqrt(q * q + 1), s = q * c; for (let k = 0; k < n; k++) { const x = A[k][i], y = A[k][j]; A[k][i] = c * x - s * y; A[k][j] = s * x + c * y; } for (let k = 0; k < n; k++) { const x = A[i][k], y = A[j][k]; A[i][k] = c * x - s * y; A[j][k] = s * x + c * y; const u = V[k][i], v = V[k][j]; V[k][i] = c * u - s * v; V[k][j] = s * u + c * v; } } if (h < 1e-22) break; } return { val: A.map((r, i) => r[i]), vec: V }; }
function propres(K, M) { const n = K.length, a = jacobi(M), T = a.vec.map((r) => r.map((v, j) => v / Math.sqrt(Math.max(a.val[j], 1e-300)))), KT = K.map((r) => T[0].map((_, j) => r.reduce((s, v, k) => s + v * T[k][j], 0))), C = T[0].map((_, i) => T[0].map((_, j) => T.reduce((s, r, k) => s + r[i] * KT[k][j], 0))); for (let i = 0; i < n; i++) for (let j = 0; j < i; j++) C[i][j] = C[j][i] = (C[i][j] + C[j][i]) / 2; const b = jacobi(C), o = b.val.map((_, i) => i).sort((x, y) => b.val[x] - b.val[y]); return { val: o.map((i) => b.val[i]), vec: T.map((r) => o.map((j) => r.reduce((s, v, k) => s + v * b.vec[k][j], 0))) }; }

/** Accélération du sol pendant le séisme (m/s² pour 1 g de pointe) : bruit filtré, montée, puis calme. */
export function seisme(duree = 14, pas = 0.01, graine = 5) { const n = duree / pas | 0, f = () => { let v = 0, x = 0, s = graine++ * 7919 % 2147483647, o = new Float32Array(n), mx = 0; const w = 2 * Math.PI * 2.4; for (let i = 0; i < n; i++) { s = s * 16807 % 2147483647; const t = i * pas, e = Math.min(1, t / 1.5) * Math.exp(-Math.max(0, t - 5) * 0.42), a = (s / 2147483647 - 0.5) * e; v += pas * (a * 60 - w * w * x - 2 * 0.5 * w * v); x += pas * v; o[i] = v; mx = Math.max(mx, Math.abs(v)); } return o.map((q) => q / mx * G0); }; return { pas, duree, x: f(), z: f() }; }
