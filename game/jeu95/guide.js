// Chemin conseillé : le plus court par les vraies rues (Dijkstra sur les axes, les circuits et la Grande Traversée).
export function reseau(W) {
  const X = [], Z = [], V = [], cle = new Map(), PAS = 1.5;
  const noeud = (x, z) => { const k = Math.round(x / PAS) * 100003 + Math.round(z / PAS); let i = cle.get(k); if (i === undefined) { i = X.length; cle.set(k, i); X.push(x); Z.push(z); V.push([]); } return i; };
  const lie = (a, b, f = 1) => { if (a === b) return; const d = Math.hypot(X[a] - X[b], Z[a] - Z[b]) * f; V[a].push(b, d); V[b].push(a, d); };
  for (const [, , a] of W.D.axes) for (let i = 2, p = noeud(a[0] / 10, a[1] / 10); i < a.length; i += 2) { const q = noeud(a[i] / 10, a[i + 1] / 10); lie(p, q); p = q; }
  for (const P of [W.trav, ...Object.values(W.circ)]) { let p = -1, un = -1; for (let i = 0; i < P.length; i += 3) { const q = noeud(P[i].x, P[i].z); if (p >= 0) lie(p, q); else un = q; p = q; } if (P.ferme) lie(p, un); }
  // relie les morceaux tout proches (carrefours, allées qui touchent une rue)
  const G = new Map(), M = 16, g = (i) => Math.floor(X[i] / M) * 100003 + Math.floor(Z[i] / M); X.forEach((_, i) => { const k = g(i); if (!G.has(k)) G.set(k, []); G.get(k).push(i); });
  const pere = X.map((_, i) => i), f = (i) => { while (pere[i] !== i) i = pere[i] = pere[pere[i]]; return i; }; V.forEach((L, i) => { for (let k = 0; k < L.length; k += 2) pere[f(i)] = f(L[k]); });
  const ponts = []; for (let i = 0; i < X.length; i++) for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const j of G.get((Math.floor(X[i] / M) + a) * 100003 + Math.floor(Z[i] / M) + b) || []) if (j > i && f(i) !== f(j)) { const d = Math.hypot(X[i] - X[j], Z[i] - Z[j]); if (d < 15) ponts.push([d, i, j]); }
  ponts.sort((a, b) => a[0] - b[0]); for (const [, i, j] of ponts) if (f(i) !== f(j)) { pere[f(i)] = f(j); lie(i, j, 1.5); }
  const n = new Map(); X.forEach((_, i) => n.set(f(i), (n.get(f(i)) || 0) + 1)); const gros = [...n].sort((a, b) => b[1] - a[1])[0][0];
  const pres = (x, z) => { let b = -1, m = 1e9; for (let i = 0; i < X.length; i++) { const d = (X[i] - x) ** 2 + (Z[i] - z) ** 2; if (d < m && f(i) === gros) { m = d; b = i; } } return b; };
  const D = new Float64Array(X.length), de = new Int32Array(X.length);
  return (x0, z0, x1, z1) => {
    const a = pres(x0, z0), b = pres(x1, z1); D.fill(1e9); de.fill(-1); D[b] = 0; const T = [[0, b]]; // petit tas binaire, de l’arrivée vers le départ
    const pousse = (e) => { let i = T.push(e) - 1; while (i) { const p = (i - 1) >> 1; if (T[p][0] <= T[i][0]) break; [T[p], T[i]] = [T[i], T[p]]; i = p; } }, tire = () => { const r = T[0], e = T.pop(); if (T.length) { T[0] = e; let i = 0; for (;;) { let k = 2 * i + 1; if (k >= T.length) break; if (k + 1 < T.length && T[k + 1][0] < T[k][0]) k++; if (T[i][0] <= T[k][0]) break; [T[k], T[i]] = [T[i], T[k]]; i = k; } } return r; };
    while (T.length) { const [d, i] = tire(); if (d > D[i]) continue; if (i === a) break; const L = V[i]; for (let k = 0; k < L.length; k += 2) { const q = d + L[k + 1]; if (q < D[L[k]]) { D[L[k]] = q; de[L[k]] = i; pousse([q, L[k]]); } } }
    const o = []; for (let i = a; i >= 0; i = de[i]) { o.push([X[i], Z[i]]); if (o.length > 3000) break; } o.push([x1, z1]); return o;
  };
}
