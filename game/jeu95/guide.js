// Chemin conseillé : le plus court par les vraies rues (Dijkstra sur les axes, les circuits et la Grande Traversée).
export function reseau(W) {
  const X = [], Z = [], V = [], cle = new Map(), PAS = 1.5;
  const noeud = (x, z) => { const k = Math.round(x / PAS) * 100003 + Math.round(z / PAS); let i = cle.get(k); if (i === undefined) { i = X.length; cle.set(k, i); X.push(x); Z.push(z); V.push([]); } return i; };
  // un mur entre deux points ? (les arbres et les poteaux se contournent)
  const ouvert = (x0, z0, x1, z1, tout = false) => { const n = Math.ceil(Math.hypot(x1 - x0, z1 - z0) / 1.2); for (let i = 0; i <= n; i++) { const x = x0 + (x1 - x0) * i / n, z = z0 + (z1 - z0) * i / n; if (tout ? !W.mur.libre(x, z, 1.4) : !W.mur.passe(x, z, 1.1)) return false; } return true; }, MURE = 40;
  const lie = (a, b, f = 1) => { if (a === b) return; const d = Math.hypot(X[a] - X[b], Z[a] - Z[b]) * f; V[a].push(b, d); V[b].push(a, d); };
  for (const [, , a] of W.D.axes) for (let i = 2, p = noeud(a[0] / 10, a[1] / 10); i < a.length; i += 2) { const q = noeud(a[i] / 10, a[i + 1] / 10); lie(p, q, ouvert(X[p], Z[p], X[q], Z[q]) ? 1 : MURE); p = q; }
  for (const P of [W.trav, ...Object.values(W.circ)]) { let p = -1, un = -1; for (let i = 0; i < P.length; i += 3) { const q = noeud(P[i].x, P[i].z); if (p >= 0) lie(p, q); else un = q; p = q; } if (P.ferme) lie(p, un); }
  // relie les morceaux tout proches (carrefours, allées qui touchent une rue)
  const G = new Map(), M = 30, g = (i) => Math.floor(X[i] / M) * 100003 + Math.floor(Z[i] / M); X.forEach((_, i) => { const k = g(i); if (!G.has(k)) G.set(k, []); G.get(k).push(i); });
  const pere = X.map((_, i) => i), f = (i) => { while (pere[i] !== i) i = pere[i] = pere[pere[i]]; return i; }; V.forEach((L, i) => { for (let k = 0; k < L.length; k += 2) pere[f(i)] = f(L[k]); });
  const c0 = X.map((_, i) => f(i)), ponts = []; for (let i = 0; i < X.length; i++) { const P = new Map(); for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const j of G.get((Math.floor(X[i] / M) + a) * 100003 + Math.floor(Z[i] / M) + b) || []) if (c0[i] !== c0[j]) { const d = Math.hypot(X[i] - X[j], Z[i] - Z[j]), m = P.get(c0[j]) || P.set(c0[j], []).get(c0[j]); if (d < 30) m.push([d, i, j]); } for (const L of P.values()) { L.sort((a, b) => a[0] - b[0]); let n = 0; for (const e of L.slice(0, 4)) { const o = ouvert(X[e[1]], Z[e[1]], X[e[2]], Z[e[2]]); if (o) { e.push(1); ponts.push(e); break; } if (!n++ && e[0] < 15) { e.push(0); ponts.push(e); } } } }
  // d’abord les passages libres ; à travers un mur seulement s’il n’existe rien d’autre
  ponts.sort((a, b) => b[3] - a[3] || a[0] - b[0]); for (const [d, i, j, o] of ponts) { const neuf = f(i) !== f(j); if (neuf) pere[f(i)] = f(j); if (neuf || o && d < 14) lie(i, j, o ? 1.3 : MURE); }
  const n = new Map(); X.forEach((_, i) => n.set(f(i), (n.get(f(i)) || 0) + 1)); const gros = [...n].sort((a, b) => b[1] - a[1])[0][0];
  // de n’importe quel point jusqu’à la rue la plus proche, en contournant les murs : on inonde une grille fine jusqu’à toucher le réseau
  const Q = 2, C2 = new Map(), ck = (i, j) => (i + 4096) * 8192 + j + 4096, plein = new Map(), sol = (i, j) => { const c = ck(i, j); let v = plein.get(c); if (v === undefined) plein.set(c, v = W.mur.libre(i * Q, j * Q, 1.45)); return v; };
  X.forEach((x, i) => { if (f(i) === gros) { const c = ck(Math.round(x / Q), Math.round(Z[i] / Q)); if (plein.get(c) !== false && !C2.has(c)) C2.set(c, i); } });
  const acces = (x, z) => {
    let b = -1, m = 1e9; for (let i = 0; i < X.length; i++) { const d = (X[i] - x) ** 2 + (Z[i] - z) ** 2; if (d < m && f(i) === gros) { m = d; b = i; } } if (ouvert(X[b], Z[b], x, z, true)) return [b, []];
    const i0 = Math.round(x / Q), j0 = Math.round(z / Q), P = new Map([[ck(i0, j0), null]]); let F = [[i0, j0]]; for (let n = 0; F.length && n < 60000;) { const N = []; for (const e of F) { const [i, j] = e, k = C2.get(ck(i, j)); n++; if (k !== undefined && (i !== i0 || j !== j0)) { const L = []; for (let q = e; q; q = P.get(ck(q[0], q[1]))) L.push([q[0] * Q, q[1] * Q]); const O = []; let a = 0; while (a < L.length - 1) { let c = Math.min(L.length - 1, a + 40); while (c > a + 1 && !ouvert(...L[a], ...L[c], true)) c--; a = c; O.push(L[a]); } O.pop(); return [k, O]; } for (const [u, w] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) { const c = ck(i + u, j + w); if (P.has(c) || !sol(i + u, j + w) || u && w && (!sol(i + u, j) || !sol(i, j + w))) continue; P.set(c, e); N.push([i + u, j + w]); } } F = N; } return [b, []]; };
  const buts = new Map(), but = (x, z) => { const k = x.toFixed(0) + ',' + z.toFixed(0); if (!buts.has(k)) buts.set(k, acces(x, z)); return buts.get(k); };
  const D = new Float64Array(X.length), de = new Int32Array(X.length);
  // but tout proche : à pied dans la cour, en contournant les murs, sans passer par les rues
  const pied = (x0, z0, x1, z1) => {
    const i0 = Math.round(x0 / Q), j0 = Math.round(z0 / Q), i1 = Math.round(x1 / Q), j1 = Math.round(z1 / Q), P = new Map([[ck(i0, j0), null]]); let F = [[i0, j0]];
    for (let n = 0; F.length && n < 26000;) { const N = []; for (const e of F) { const [i, j] = e; n++; if (Math.abs(i - i1) < 2 && Math.abs(j - j1) < 2) { const L = [[x1, z1]]; for (let q = e; q; q = P.get(ck(q[0], q[1]))) L.push([q[0] * Q, q[1] * Q]); L.push([x0, z0]); L.reverse(); const O = [L[0]]; let a = 0; while (a < L.length - 1) { let c = Math.min(L.length - 1, a + 40); while (c > a + 1 && !ouvert(...L[a], ...L[c], true)) c--; a = c; O.push(L[a]); } return O; } for (const [u, w] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) { const c = ck(i + u, j + w); if (P.has(c) || Math.hypot(i + u - i1, j + w - j1) > 100 || !sol(i + u, j + w) || u && w && (!sol(i + u, j) || !sol(i, j + w))) continue; P.set(c, e); N.push([i + u, j + w]); } } F = N; } return null; };
  const long = (L) => L.reduce((s, p, i) => (i ? s + Math.hypot(p[0] - L[i - 1][0], p[1] - L[i - 1][1]) : 0), 0);
  const route = (x0, z0, x1, z1) => { const R = rues(x0, z0, x1, z1), d = Math.hypot(x1 - x0, z1 - z0); if (d < 150 && long(R) > d * 1.8 + 20) { const L = pied(x0, z0, x1, z1); if (L && long(L) < long(R) * 0.75) return L; } return R; };
  const rues = (x0, z0, x1, z1) => {
    if (Math.hypot(x1 - x0, z1 - z0) < 60 && ouvert(x0, z0, x1, z1, true)) return [[x0, z0], [x1, z1]];
    const [a, La] = acces(x0, z0), [b, Lb] = but(x1, z1); D.fill(1e9); de.fill(-1); D[b] = 0; const T = [[0, b]]; // petit tas binaire, de l’arrivée vers le départ
    const pousse = (e) => { let i = T.push(e) - 1; while (i) { const p = (i - 1) >> 1; if (T[p][0] <= T[i][0]) break; [T[p], T[i]] = [T[i], T[p]]; i = p; } }, tire = () => { const r = T[0], e = T.pop(); if (T.length) { T[0] = e; let i = 0; for (;;) { let k = 2 * i + 1; if (k >= T.length) break; if (k + 1 < T.length && T[k + 1][0] < T[k][0]) k++; if (T[i][0] <= T[k][0]) break; [T[k], T[i]] = [T[i], T[k]]; i = k; } } return r; };
    while (T.length) { const [d, i] = tire(); if (d > D[i]) continue; if (i === a) break; const L = V[i]; for (let k = 0; k < L.length; k += 2) { const q = d + L[k + 1]; if (q < D[L[k]]) { D[L[k]] = q; de[L[k]] = i; pousse([q, L[k]]); } } }
    const o = [...La].reverse(); for (let i = a; i >= 0; i = de[i]) { o.push([X[i], Z[i]]); if (o.length > 3000) break; } o.push(...Lb, [x1, z1]); return o;
  };
  route.ouvert = (x0, z0, x1, z1) => ouvert(x0, z0, x1, z1, true); return route;
}
