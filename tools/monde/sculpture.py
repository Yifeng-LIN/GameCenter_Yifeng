"""Sculpture par volumes : on additionne des formes simples (ellipsoïdes, cônes ronds, plaques…) en fondant leurs
raccords comme de l’argile, on peint par zones, puis on en tire un maillage allégé avec des normales exactes et
l’ombre d’ambiance. Sert aux habitants (animaux.py). Dépendances : numpy scikit-image fast-simplification"""
import math
import numpy as np
from skimage.measure import marching_cubes
import fast_simplification

A = lambda *v: np.array(v, np.float32)
def srgb(h):
    c = np.array([((h >> k) & 255) / 255 for k in (16, 8, 0)], np.float32); return np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)
def ss(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def rotm(rx=0, ry=0, rz=0):
    c, s = math.cos, math.sin
    X = np.array([[1, 0, 0], [0, c(rx), -s(rx)], [0, s(rx), c(rx)]]); Y = np.array([[c(ry), 0, s(ry)], [0, 1, 0], [-s(ry), 0, c(ry)]]); Z = np.array([[c(rz), -s(rz), 0], [s(rz), c(rz), 0], [0, 0, 1]])
    return (Z @ Y @ X).astype(np.float32)
def smin(a, b, k):
    if k <= 0: return np.minimum(a, b), (b < a).astype(np.float32)
    h = np.clip(.5 + .5 * (a - b) / k, 0, 1); return a * (1 - h) + b * h - k * h * (1 - h), h
def smax(a, b, k): return -smin(-a, -b, k)[0]

# --- formes : renvoient une fonction distance(P)
def ell(c, r, rx=0, ry=0, rz=0):
    c, r = A(*c), A(*(r if isinstance(r, (tuple, list)) else (r,) * 3)); R = rotm(rx, ry, rz)
    def f(P):
        q = (P - c) @ R; k0 = np.linalg.norm(q / r, axis=1); k1 = np.linalg.norm(q / (r * r), axis=1); return np.where(k1 > 1e-6, k0 * (k0 - 1) / np.maximum(k1, 1e-6), -r.min())
    return f
def cap(a, b, ra, rb=None, flat=None):
    """cône rond de a vers b ; flat = (sx, sy, sz) aplatit la forme"""
    a, b = A(*a), A(*b); rb = ra if rb is None else rb; F = A(*(flat or (1, 1, 1))); ab = (b - a) / F; L = max(float(ab @ ab), 1e-9)
    def f(P):
        q = (P - a) / F; t = np.clip(q @ ab / L, 0, 1); return (np.linalg.norm(q - t[:, None] * ab, axis=1) - (ra + (rb - ra) * t)) * float(F.min() * .5 + .5)
    return f
def chain(pts, rs, k=.02):
    fs = [cap(p, q, r, s) for p, q, r, s in zip(pts, pts[1:], rs, rs[1:])]
    def f(P):
        d = fs[0](P)
        for g in fs[1:]: d = smin(d, g(P), k)[0]
        return d
    return f
def box(c, h, r=.03, rx=0, ry=0, rz=0):
    c, h = A(*c), A(*h) - r; R = rotm(rx, ry, rz)
    def f(P): q = np.abs((P - c) @ R) - h; return np.linalg.norm(np.maximum(q, 0), axis=1) + np.minimum(q.max(1), 0) - r
    return f
def tore(c, R_, r, sx=1, sz=1, rx=0, ry=0, rz=0):
    """anneau autour de y"""
    c = A(*c); M = rotm(rx, ry, rz)
    def f(P): q = (P - c) @ M; return np.hypot(np.hypot(q[:, 0] / sx, q[:, 2] / sz) - R_, q[:, 1]) - r
    return f
def sym(f): return lambda P: f(np.column_stack([np.abs(P[:, 0]), P[:, 1], P[:, 2]]))

class Forme:
    """une pièce sculptée : add / cut / paint, dans l’ordre"""
    def __init__(s, mat, res=.036, keep=.4, ombre=1.0): s.mat, s.res, s.keep, s.ombre, s.ops, s.paints, s.post = mat, res, keep, ombre, [], [], []
    def add(s, f, col, k=.08, c=None): s.ops.append(('+', f, srgb(col), k, c)); return s
    def cut(s, f, k=.03, col=None): s.ops.append(('-', f, None if col is None else srgb(col), k, None)); return s
    def paint(s, f, col, soft=.04, op=1): s.paints.append((f, srgb(col), soft, op)); return s
    def d(s, P, cols=False):
        d = np.full(len(P), 9., np.float32); C = np.zeros((len(P), 3), np.float32) if cols else None
        for op, f, col, k, kc in s.ops:
            e = f(P)
            if op == '+':
                n, h = smin(d, e, k)
                if cols:
                    if kc is not None: h = smin(d, e, kc)[1]
                    C = C * (1 - h[:, None]) + col * h[:, None]
            else:
                n = smax(d, -e, k)
                if cols and col is not None: h = ss(.03, -.0, e)[:, None]; C = C * (1 - h) + col * h
            d = n
        if cols:
            for f, col, soft, op in s.paints: h = (ss(soft, -soft, f(P)) * op)[:, None]; C = C * (1 - h) + col * h
            for g in s.post: C = g(P, C)
            return d, C
        return d

FIN = .24                          # part de triangles gardée
def grille(d, lo, hi, h):
    lo, hi = A(*lo), A(*hi); n = np.ceil((hi - lo) / h).astype(int) + 1; ax = [lo[i] + np.arange(n[i]) * h for i in range(3)]
    # d’abord une grille grossière : on ne calcule finement que près de la surface
    q = 4; m = (n + q - 1) // q + 1; cx = [lo[i] + np.arange(m[i]) * h * q for i in range(3)]
    G = np.stack(np.meshgrid(*cx, indexing='ij'), -1).reshape(-1, 3).astype(np.float32); D = d(G).reshape(m)
    F = np.repeat(np.repeat(np.repeat(D, q, 0), q, 1), q, 2)[:n[0], :n[1], :n[2]].copy(); near = np.abs(F) < h * q * 2.2
    I = np.argwhere(near); P = np.column_stack([ax[k][I[:, k]] for k in range(3)]).astype(np.float32); F[near] = d(P); return F, lo
def grad(d, P, e=.006):
    g = np.zeros_like(P)
    for i in range(3): o = np.zeros(3, np.float32); o[i] = e; g[:, i] = d(P + o) - d(P - o)
    return g / np.maximum(np.linalg.norm(g, axis=1, keepdims=True), 1e-9)

def mailler(f, lo, hi, occl=None, sol=None):
    """Forme → (sommets, normales, couleurs, triangles)"""
    F, o = grille(f.d, lo, hi, f.res)
    if F.min() >= 0: return None
    v, t, _, _ = marching_cubes(F, 0, spacing=(f.res,) * 3); v = (v + o).astype(np.float32); t = t[:, ::-1]
    if f.keep * FIN < 1: v, t = fast_simplification.simplify(v, t.astype(np.int32), target_reduction=1 - min(1, f.keep * FIN), agg=3)
    v = v.astype(np.float32)
    for _ in range(2): n = grad(f.d, v); v -= n * np.clip(f.d(v), -.02, .02)[:, None]
    n = grad(f.d, v, .009); C = f.d(v, True)[1]
    a = v[t]; fn = np.cross(a[:, 1] - a[:, 0], a[:, 2] - a[:, 0]); w = np.einsum('ij,ij->i', fn, n[t].mean(1))
    if (w > 0).mean() < .5: t = t[:, ::-1]
    return v, n, C * ao(v, n, occl or [f.d], sol, f.ombre)[:, None], t
def ao(v, n, occl, sol=None, force=1.0):
    s = np.zeros(len(v), np.float32)
    for h, w in ((.04, .2), (.1, .75), (.2, .6), (.38, .42), (.65, .3)):
        p = v + n * h; d = np.min([g(p) for g in occl], 0)
        if sol is not None: d = np.minimum(d, p[:, 1] - sol)
        s += np.clip(h - d, 0, h) / h * w
    return np.clip(1 - force * .5 * s, .3, 1)

# --- pièces géométriques simples (tableaux)
def tours(prof, seg=28, c=(0, 0, 0), sx=1, sz=1, rx=0, ry=0, rz=0, a0=0, a1=2 * math.pi):
    """révolution autour de y ; prof = [(rayon, hauteur, couleur)] ; deux points confondus = arête ou changement de couleur"""
    n = seg + 1; V, N, C, T = [], [], [], []; P = [(max(r, 1e-4), y, srgb(k)) for r, y, k in prof]
    for i, (r, y, k) in enumerate(P):
        p, q = P[max(i - 1, 0)], P[min(i + 1, len(P) - 1)]
        if i and abs(p[0] - r) + abs(p[1] - y) < 1e-6: p = P[i]
        if i < len(P) - 1 and abs(q[0] - r) + abs(q[1] - y) < 1e-6: q = P[i]
        dr, dy = q[0] - p[0], q[1] - p[1]; l = math.hypot(dr, dy) or 1; nr, ny = dy / l, -dr / l
        for j in range(n):
            a = a0 + (a1 - a0) * j / seg; V.append((math.sin(a) * r, y, math.cos(a) * r)); N.append((math.sin(a) * nr, ny, math.cos(a) * nr)); C.append(k)
    for i in range(len(P) - 1):
        if abs(P[i][0] - P[i + 1][0]) + abs(P[i][1] - P[i + 1][1]) < 1e-6: continue
        for j in range(seg): a, b = i * n + j, (i + 1) * n + j; T += [(a, a + 1, b + 1), (a, b + 1, b)]
    return place((np.array(V, np.float32), np.array(N, np.float32), np.array(C, np.float32), np.array(T, np.int64)), c, sx, sz, rx, ry, rz)
def place(m, c=(0, 0, 0), sx=1, sz=1, rx=0, ry=0, rz=0, s=1):
    V, N, C, T = m; S = A(sx, 1, sz); R = rotm(rx, ry, rz); N = N / S; N = N / np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-9)
    return (V * S * s) @ R.T + A(*c), N @ R.T, C.copy(), T
def bille(c, r, col, seg=14, rings=8, **k):
    r = r if isinstance(r, (tuple, list)) else (r,) * 3
    m = tours([(math.sin(math.pi * i / rings) * r[0], -math.cos(math.pi * i / rings) * r[1], col) for i in range(rings + 1)], seg, (0, 0, 0), 1, r[2] / r[0]); return place(m, c, **k)
def orient(n):
    """rotation qui amène y sur n"""
    n = np.array(n, np.float64); n /= np.linalg.norm(n); x = np.cross(n, (0, 0, 1.)) if abs(n[2]) < .9 else np.cross(n, (0, 1., 0)); x /= np.linalg.norm(x); z = np.cross(x, n); return np.column_stack([x, n, z]).astype(np.float32)
def pose(m, c, n): V, N, C, T = m; R = orient(n); return V @ R.T + A(*c), N @ R.T, C.copy(), T
def fil(P, r, col, seg=6):
    """petit tuyau ; r nombre ou liste"""
    P = np.array(P, np.float32); R = np.broadcast_to(np.array(r, np.float32), (len(P),)); V, N, T = [], [], []; up = A(.1, 1, .05)
    for i in range(len(P)):
        t = P[min(i + 1, len(P) - 1)] - P[max(i - 1, 0)]; t = t / max(np.linalg.norm(t), 1e-9); a = up - t * (up @ t)
        if np.linalg.norm(a) < 1e-3: a = A(1, 0, 0) - t * t[0]
        a /= np.linalg.norm(a); b = np.cross(t, a); up = a
        for j in range(seg): q = 2 * math.pi * j / seg; d = a * math.cos(q) + b * math.sin(q); V.append(P[i] + d * R[i]); N.append(d)
    for i in range(len(P) - 1):
        for j in range(seg): a, b, c, d = i * seg + j, i * seg + (j + 1) % seg, (i + 1) * seg + j, (i + 1) * seg + (j + 1) % seg; T += [(a, b, d), (a, d, c)]
    e = (len(P) - 1) * seg
    for j in range(1, seg - 1): T += [(0, j + 1, j), (e, e + j, e + j + 1)]
    return np.array(V, np.float32), np.array(N, np.float32), np.tile(srgb(col), (len(V), 1)), np.array(T, np.int64)
def surface(d, x, y, z0=2.2, dz=-1):
    """point de la surface vu de face"""
    z = z0
    for _ in range(80):
        e = float(d(A(x, y, z)[None])[0])
        if e < .002: break
        z += dz * max(e * .8, .004)
        if abs(z) > 3: break
    p = A(x, y, z); return p, grad(d, p[None])[0]
