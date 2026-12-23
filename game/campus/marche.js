// Où l’on peut marcher : une grille de 25 cm sur deux niveaux, deux escaliers tournants et une pelouse en pente.
// Repère du jeu : x vers l’est, z vers le sud, y = 0 au niveau du jardin.
const PI = Math.PI, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), tourne = (a) => { a %= 2 * PI; return a > PI ? a - 2 * PI : a < -PI ? a + 2 * PI : a; };
export const TOURS = 1.5, KE = 2 * PI * TOURS;
export function marche(M, buf) {
  const G = M.marche, m = new Uint8Array(buf, G.m[0], G.m[1]), bas = M.bas, [RA, RB, RC, hR] = M.ramp;
  const bits = (x, z) => { const i = Math.floor((x - G.x0) / G.cs), j = Math.floor((-z - G.y0) / G.cs); return i < 0 || j < 0 || i >= G.w || j >= G.h ? 0 : m[j * G.w + i]; };
  const nx = RC[1] - RB[1], ny = -(RC[0] - RB[0]), nl = Math.hypot(nx, ny), RL = ((RB[0] - RA[0]) * nx + (RB[1] - RA[1]) * ny) / nl, cote = (a, b, x, y) => (b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0]);
  const pente = (x, z) => { const y = -z, a = cote(RA, RC, x, y), b = cote(RC, RB, x, y), c = cote(RB, RA, x, y); return (a >= 0 && b >= 0 && c >= 0) || (a <= 0 && b <= 0 && c <= 0) ? clamp(((x - RA[0]) * nx + (y - RA[1]) * ny) / nl / RL, 0, 1) * hR : 0; };
  const libre = (n, x, z) => (bits(x, z) & (n ? 2 : 1)) !== 0;
  // p : { x, z, y, n: 0 jardin | 1 en bas | 2 escalier, e, k }
  function escalier(p, x, z) { // entre dans un escalier si l’on y pose le pied
    for (let i = 0; i < M.esc.length; i++) {
      const e = M.esc[i], dx = x - e.c[0], dy = -z - e.c[1], r = Math.hypot(dx, dy); if (r > 2.85 || r < 0.3) continue; const rel = (Math.atan2(dy, dx) - e.a) * e.s, d = tourne(rel - (p.n ? KE : 0));
      if (p.n ? d < 0.02 && d > -0.7 : d > -0.02 && d < 0.7) { p.n = 2; p.e = i; p.k = (p.n0 = p.n, d) + (p.y < bas / 2 ? KE : 0); surEsc(p, x, z); return true; }
    } return false;
  }
  function surEsc(p, x, z) {
    const e = M.esc[p.e], dx = x - e.c[0], dy = -z - e.c[1], r = clamp(Math.hypot(dx, dy), 0.98, 2.3), a = Math.atan2(dy, dx), k = p.k + clamp(tourne((a - e.a) * e.s - p.k), -0.5, 0.5); p.k = k; const b = e.a + e.s * k; p.x = e.c[0] + Math.cos(b) * r; p.z = -(e.c[1] + Math.sin(b) * r); p.y = bas * clamp(k / KE, 0, 1);
    if (k < -0.03) { p.n = 0; p.y = 0; } else if (k > KE + 0.03) { p.n = 1; p.y = bas; }
  }
  function avance(p, dx, dz) {
    const l = Math.hypot(dx, dz), n = Math.max(1, Math.ceil(l / 0.12)); let bouge = 0;
    for (let i = 0; i < n; i++) {
      const X = p.x + dx / n, Z = p.z + dz / n, x0 = p.x, z0 = p.z;
      if (p.tour && (p.n === 2 || Math.cos(Math.atan2(dz, dx) - p.tour[3]) < 0.8)) p.tour = null;
      if (p.tour) { const [c, q, r] = p.tour, s = Math.min(l / n * 0.8, r), x = p.x + c * s, z = p.z + q * s; if (libre(p.n, x, z)) { p.x = x; p.z = z; bouge += s; if (p.n === 0) p.y = pente(x, z); } p.tour[2] -= l / n * 0.8; if (p.tour[2] <= 0.001) p.tour = null; continue; }
      if (p.n === 2) surEsc(p, X, Z); else if (!escalier(p, X, Z)) {
        if (libre(p.n, X, Z)) { p.x = X; p.z = Z; } else { // glisse le long du mur : on essaie des directions de plus en plus écartées
          const a = Math.atan2(dz, dx), s = l / n; for (const d of [0.35, -0.35, 0.7, -0.7, 1.05, -1.05, 1.35, -1.35]) { const c = Math.cos(d), x = p.x + Math.cos(a + d) * s * c, z = p.z + Math.sin(a + d) * s * c; if (libre(p.n, x, z)) { p.x = x; p.z = z; break; } }
          if (p.x === x0 && p.z === z0) coin: for (const e of [1.57, 1.95, 2.35]) for (const d of [e, -e]) { // un poteau en plein devant : on cherche par où le contourner, et on s’y tient
            const c = Math.cos(a + d), q = Math.sin(a + d); for (let r = 0.05; r <= 0.9; r += 0.05) { if (!libre(p.n, x0 + c * r, z0 + q * r)) break; if (libre(p.n, x0 + c * r + dx / l * 0.15, z0 + q * r + dz / l * 0.15) && libre(p.n, x0 + c * r + dx / l * 0.3, z0 + q * r + dz / l * 0.3)) { p.tour = [c, q, r, a]; break coin; } }
          }
        }
        if (p.n < 2) p.y = p.n ? bas : pente(p.x, p.z);
      } bouge += Math.hypot(p.x - x0, p.z - z0);
    } return bouge;
  }
  const place = (x, z, n) => { for (let r = 0; r < 12; r += 0.25) for (let a = 0; a < 6.28; a += r ? 0.5 / Math.max(r, 0.5) : 7) { const X = x + Math.cos(a) * r, Z = z + Math.sin(a) * r; if (libre(n, X, Z)) return { x: X, z: Z, n, y: n ? bas : pente(X, Z) }; } return null; };
  // la caméra peut-elle être là ?
  const marches = (x, y, z) => { // marches et poteau central des escaliers
    for (const e of M.esc) { const dx = x - e.c[0], dy = -z - e.c[1], r = Math.hypot(dx, dy); if (r > 3.1) continue; if (r < 0.75) return true; let k = (Math.atan2(dy, dx) - e.a) * e.s; k -= 2 * PI * Math.floor(k / (2 * PI)); for (; k <= KE; k += 2 * PI) { const d = y - bas * k / KE; if (d > -0.55 && d < 0.4) return true; } } return false;
  };
  const vide = (x, y, z) => { if (marches(x, y, z)) return false; const b = bits(x, z); if (y < -0.25) return y > bas + 0.25 && ((b & 16) !== 0 || ((b & 8) !== 0 && y < -1.5)); return y > pente(x, z) + 0.3 && (!(b & 4) || y > 31); };
  return { avance, place, vide, libre, pente, bits, bas };
}
