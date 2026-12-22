"""Voitures garées du Jeu du 95 : sept carrosseries sans marque, coque d’un seul tenant (passages de roue, vitres, montants).
python tools/jeu95/voitures.py game/assets/jeu95/voitures.glb   (cotes en mètres, 1,6 unité par mètre, avant vers +z)"""
import sys, os, math
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'monde'))
from lib import *
import lib
K = 1.6; OUT = []; PI = math.pi; C = srgb; NOIR = C(0x15171b); BLANC = C(0xf2f2ee); PHARE = C(0xdfe6ea); FEU = C(0xb01416)
def interp(T, z):
    if z <= T[0][0]: return T[0][1]
    for (a, u), (b, v) in zip(T, T[1:]):
        if z <= b: return u + (v - u) * (z - a) / max(1e-6, b - a)
    return T[-1][1]
class Coque:
    def __init__(s, L, W, top, belt, zw, pb, vit, sol=.2, rr=.315, lean=.27):
        s.L, s.W, s.top, s.belt, s.zw, s.pb, s.vit, s.sol, s.rr, s.lean = L, W / 2, top, belt, zw, pb, vit, sol, rr, lean
    def bas(s, z):
        y = s.sol + .06 * max(0, abs(z) - s.L / 2 + .5)
        for c in s.zw:
            d = abs(z - c); R = s.rr + .055
            if d < R: y = max(y, s.rr + math.sqrt(R * R - d * d))
        return y
    def sec(s, z): # demi-section, du bas de caisse au milieu du toit
        u = max(0, (abs(z) - (s.L / 2 - .62)) / .62); w = s.W * (1 - (.23 if z > 0 else .15) * u ** 2.6); T, b, l = interp(s.top, z), interp(s.belt, z), s.bas(z); b = min(b, T); r = T - b
        m = max(l + .05, .62 * b + .1); P = [(w * .93, l), (w * .985, min(l + .09, m - .02)), (w, m), (w * .985, max(m + .02, b - .10)), (w * .95, max(m + .03, b - .015))]
        if r < .07: P += [(w * k, b + r * h) for k, h in ((.90, .2), (.76, .6), (.6, .85), (.34, .97), (0, 1))]
        else:
            f = min(1, r / .4); x0 = w * .945; h6 = b + r * (.60 + .20 * f); x6 = x0 - s.lean * (h6 - b); h7 = T - .045 * f; x7 = x6 - .075; P += [(x0, b + .012), (x6, h6), (x7, h7), (x7 * .55, T), (0, T + .012)]
        return P
    def surf(s, z, t, cote=1, d=0.):
        def p(z, t): P = s.sec(z); i = min(8, max(0, int(t))); f = t - i; return V((cote * (P[i][0] + (P[i + 1][0] - P[i][0]) * f), P[i][1] + (P[i + 1][1] - P[i][1]) * f, z))
        q = p(z, t)
        if d:
            e = .02; a = p(z + e, t) - p(z - e, t); b = p(z, min(9, t + .05)) - p(z, max(0, t - .05)); n = a.cross(b); n = n.normalized() if n.length > 1e-9 else V((cote, 0, 0))
            if n.x * cote < 0 or (abs(n.x) < .05 and n.y < 0): n = -n
            q = q + n * d
        return q
def voiture(nom, c, low, plaque=True, utilitaire=False, barres=False):
    lib.LOW[0] = False; n = Node(nom + ('_l' if low else '')); OUT.append(n); L = c.L; A1, A0, R0, R1 = c.pb # avant du toit, bas du pare-brise, bas de lunette, arrière du toit
    Z = {-L / 2, L / 2, *(z for z, _ in c.top), *(z for w in c.vit for z in w), A0 - .05, A1 + .04, R0 + .05, R1 - .04}
    for z in c.zw: Z |= {z + c.rr * k for k in ((-1.17, -.6, .6, 1.17) if low else (-1.175, -1.1, -.9, -.6, -.25, .1, .45, .75, 1.0, 1.175))}
    if not low: Z |= {s * (L / 2 - k) for s in (-1, 1) for k in (.03, .09, .18, .3, .45)} | {(A0 + A1) / 2, (R0 + R1) / 2, 0}
    Z = sorted(z for z in Z if abs(z) <= L / 2 + 1e-6); 
    T = [Z[0]]
    for z in Z[1:-1]:
        if z - T[-1] > (.07 if low else .02) and Z[-1] - z > .012: T.append(z)
    Z = T + [Z[-1]]
    F = {'carros': [], 'vitre2': [], 'gomme': []}; S = [c.sec(z) for z in Z]; idx = {m: {} for m in F}; bms = {m: bmesh.new() for m in F}
    def v(m, i, j, s):
        k = (i, j, s if j < 9 else 1)
        if k not in idx[m]: x, y = S[i][j]; idx[m][k] = bms[m].verts.new((s * x * K, y * K, Z[i] * K))
        return idx[m][k]
    for i in range(len(Z) - 1):
        zm = (Z[i] + Z[i + 1]) / 2
        for j in range(9):
            m = 'carros'; haut = interp(c.top, zm) - interp(c.belt, zm) > .08
            if j == 5 and haut:
                if any(a < zm < b for a, b in c.vit): m = 'vitre2'
                elif c.vit and c.vit[0][0] < zm < c.vit[-1][1] and not utilitaire: m = 'gomme'
            if j in (7, 8) and (A1 + .03 < zm < A0 - .04 or R0 + .04 < zm < R1 - .03): m = 'vitre2'
            for s in (1, -1):
                q = [v(m, i, j, s), v(m, i, j + 1, s), v(m, i + 1, j + 1, s), v(m, i + 1, j, s)]
                if s > 0: q = q[::-1]
                try: bms[m].faces.new(q[::-1])
                except ValueError: pass
    for e, i in ((0, 0), (1, len(Z) - 1)):
        q = [v('carros', i, j, 1) for j in range(10)] + [v('carros', i, j, -1) for j in range(8, -1, -1)]; bms['carros'].faces.new(q if e else q[::-1])
    for m, bm in bms.items():
        bmesh.ops.remove_doubles(bm, verts=bm.verts[:], dist=1e-4); n.add(bm, m, NOIR if m == 'gomme' else (1, 1, 1), 40)
    # dessous et roues
    n.box(0, (c.sol + .16) * K, 0, c.W * 1.66 * K, .22 * K, (L - .5) * K, 'gomme', 0, col=NOIR); r = c.rr
    for z in c.zw:
        if not low: n.lathe(0, r * K, z * K, [((r + .05) * K, -c.W * .95 * K), ((r + .05) * K, c.W * .95 * K)], 'gomme', 16, rz=PI / 2, a0=0, a1=PI, col=NOIR, inside=True)
        else: n.box(0, (r + .1) * K, z * K, c.W * 1.7 * K, r * 1.5 * K, r * 2 * K, 'gomme', 0, col=NOIR)
        for s in (-1, 1):
            x = s * (c.W - .115); n.lathe(x * K, r * K, z * K, [(r * .93 * K, .1 * s * K), (r * K, .09 * s * K), (r * K, -.09 * s * K)][::s] if low else [(r * .66 * K, -.10 * K), (r * .93 * K, -.105 * K), (r * K, -.07 * K), (r * K, .07 * K), (r * .93 * K, .105 * K), (r * .66 * K, .10 * K)], 'gomme', 8 if low else 20, rz=PI / 2, angle=40, col=NOIR)
            n.cyl((x + s * .055) * K, r * K, z * K, r * .67 * K, .07 * K, 'gomme', 8 if low else 20, rz=PI / 2, b=0, col=C(0x2a2d31) if not low else C(0x9a9fa4))
            if not low:
                n.lathe((x + s * .092) * K, r * K, z * K, [(r * .57 * K, -.012 * K), (r * .57 * K, .012 * K), (r * .67 * K, .012 * K), (r * .67 * K, -.012 * K)], 'metal', 20, rz=PI / 2, col=C(0xb4b8bc)); n.cyl((x + s * .095) * K, r * K, z * K, r * .15 * K, .03 * K, 'metal', 8, rz=PI / 2, b=0, col=C(0xb4b8bc))
                for k in range(5): a = k * TAU / 5 + .3; n.box((x + s * .095) * K, (r + math.sin(a) * r * .36) * K, (z + math.cos(a) * r * .36) * K, .025 * K, r * .13 * K, r * .5 * K, 'metal', 0, col=C(0xb4b8bc), rx=-a)
    def pose(z0, z1, t0, t1, mat, col=(1, 1, 1), d=.008, nz=3, nt=2, cotes=(1, -1)): # pièce plaquée sur la coque
        for s in cotes:
            bm = bmesh.new(); G = [[bm.verts.new(c.surf(z0 + (z1 - z0) * i / nz, t0 + (t1 - t0) * j / nt, s, d) * K) for j in range(nt + 1)] for i in range(nz + 1)]
            for i in range(nz):
                for j in range(nt): q = (G[i][j], G[i][j + 1], G[i + 1][j + 1], G[i + 1][j]); bm.faces.new(q if s > 0 else q[::-1])
            n.add(bm, mat, col, 60)
    e = L / 2; ph = 3.0 if not utilitaire else 2.4
    pose(e - .46, e - .012, ph - .1, ph + 1.5, 'metal', PHARE, .03, 1 if low else 5, 1 if low else 2); pose(-e + .015, -e + .26, 2.5, 3.9, 'metal', FEU, .025, 1 if low else 4, 1 if low else 2)
    yb = c.belt[-1][1]; wf = c.sec(e)[2][0]
    n.box(0, .50 * K, (e - .01) * K, wf * 1.35 * K, .13 * K, .05 * K, 'gomme', .02, 1, col=NOIR); n.box(0, .33 * K, (e - .02) * K, wf * 1.5 * K, .1 * K, .05 * K, 'gomme', .02, 1, col=NOIR)
    if plaque: n.box(0, .42 * K, (e + .015) * K, .52 * K, .11 * K, .02 * K, 'metal', 0, col=BLANC); n.box(0, .55 * K, (-e - .012) * K, .52 * K, .11 * K, .02 * K, 'metal', 0, col=BLANC)
    n.box(0, .30 * K, (-e + .01) * K, c.W * 1.4 * K, .1 * K, .05 * K, 'gomme', .02, 1, col=NOIR)
    if low: return
    V_ = [w for w in c.vit]; joint = lambda z, t0=.7, t1=4.9: pose(z - .006, z + .006, t0, t1, 'gomme', NOIR, .004, 1, 6)
    portes = sorted({V_[-1][1] - .06, *(((a[1] + b[0]) / 2) for a, b in zip(V_, V_[1:]) if a[1] > c.zw[0] + c.rr)}, reverse=True) if V_ else []
    for z in portes: joint(z, 0.2 if min(abs(z - w) for w in c.zw) > .42 else 2.0)
    for z in [p for p in portes[1:]] or ([portes[0] - 1.0] if portes else []):
        for s in (-1, 1): q = c.surf(z + .16, 3.0, s, .018); n.box(q.x * K, q.y * K, q.z * K, .03 * K, .03 * K, .17 * K, 'carros', .012, 1)
    for s in (-1, 1): q = c.surf(A0 - .42 if not utilitaire else A0 - .25, 4.9, s, .1); n.box(q.x * K, (q.y + .07) * K, q.z * K, .17 * K, .13 * K, .1 * K, 'carros', .04, 2); n.box((q.x - s * .0) * K, (q.y + .07) * K, (q.z - .052) * K, .14 * K, .1 * K, .006, 'vitre2', 0)
    pose(c.zw[0] + c.rr + .09, c.zw[1] - c.rr - .09, .2, .85, 'gomme', NOIR, .006, 2, 1); y = interp(c.top, A0 - .08)
    n.tube([(-.1 * K, (y + .015) * K, (A0 - .06) * K), (.45 * K, (y + .03) * K, (A0 - .11) * K)], .008 * K, 'gomme', 4, col=NOIR); n.tube([(-.62 * K, (y + .015) * K, (A0 - .08) * K), (-.08 * K, (y + .03) * K, (A0 - .1) * K)], .008 * K, 'gomme', 4, col=NOIR)
    if barres:
        for s in (-1, 1): P = [c.surf(z, 7.1, s, .035) * K for z in (R1 + .1, (R1 + A1) / 2, A1 - .12)]; n.tube([tuple(p) for p in P], .018 * K, 'metal', 6)
    n.tube([(0, interp(c.top, R1 + .15) * K, (R1 + .15) * K), (0, (interp(c.top, R1 + .15) + .2) * K, (R1 - .02) * K)], .006 * K, 'gomme', 4, col=NOIR)
def M(L, H, hood, coffre=None, cowl=None, a1=None, r1=None, r0=None, nez=.70, dos=None): # silhouette → (haut, pare-brise)
    e = L / 2; cowl = cowl if cowl is not None else e - 1.05; dos = dos if dos is not None else hood + .08; T = [(-e, dos - .16), (-e + .05, dos)]
    if coffre: T += [(r0, coffre)]
    T += [(r1, H - .05), (r1 + .45, H), (a1 - .5, H), (a1, H - .045), (cowl, hood + .01), (e - .42, hood - .09), (e - .13, nez + .05), (e - .03, nez - .07), (e, nez - .2)]; return T, (a1, cowl, r0 if r0 is not None else -e + .05, r1)
for low in (False, True):
    def f(nom, L, W, zw, belt, vit, sol=.19, rr=.31, lean=.27, util=False, barres=False, **k): T, pb = M(L, **k); voiture(nom, Coque(L, W, T, belt, zw, pb, vit, sol, rr, lean), low, True, util, barres)
    f('citadine', 3.95, 1.72, (-1.24, 1.24), [(-2, .95), (1, .87), (2, .8)], [(-1.35, -.98), (-.9, -.02), (.06, .98)], H=1.47, hood=.93, cowl=1.12, a1=.28, r1=-1.5, r0=-1.86, dos=.99)
    f('berline', 4.65, 1.82, (-1.42, 1.4), [(-2.4, .98), (1, .88), (2.4, .8)], [(-1.3, -1.02), (-.94, -.02), (.06, 1.04)], H=1.44, hood=.93, coffre=1.08, cowl=1.2, a1=.22, r1=-1.0, r0=-1.72, dos=1.05, rr=.33)
    f('break', 4.6, 1.81, (-1.38, 1.38), [(-2.4, .97), (1, .88), (2.4, .8)], [(-2.0, -1.2), (-1.12, -.1), (-.02, 1.02)], H=1.48, hood=.93, cowl=1.18, a1=.24, r1=-1.98, r0=-2.22, dos=1.0, rr=.325, barres=True)
    f('suv', 4.4, 1.84, (-1.32, 1.32), [(-2.3, 1.12), (1, 1.02), (2.3, .96)], [(-1.72, -1.15), (-1.07, -.1), (-.02, .96)], H=1.66, hood=1.08, cowl=1.12, a1=.3, r1=-1.6, r0=-2.05, dos=1.12, nez=.88, sol=.24, rr=.36, barres=True)
    f('monospace', 4.5, 1.83, (-1.36, 1.38), [(-2.3, 1.02), (1, .95), (2.3, .82)], [(-2.0, -1.2), (-1.12, .0), (.08, 1.1)], H=1.68, hood=.99, cowl=1.42, a1=.42, r1=-1.9, r0=-2.18, dos=1.06, nez=.74, rr=.325, lean=.2)
    f('ludospace', 4.4, 1.83, (-1.33, 1.38), [(-2.3, 1.05), (1, 1.0), (2.3, .86)], [(.02, .98)], H=1.82, hood=1.02, cowl=1.3, a1=.52, r1=-2.1, r0=-2.17, dos=1.1, nez=.8, rr=.32, lean=.13, util=True)
    f('fourgon', 5.4, 2.05, (-1.65, 1.7), [(-2.8, 1.25), (1, 1.2), (2.8, 1.0)], [(.95, 1.75)], H=2.45, hood=1.2, cowl=2.15, a1=1.2, r1=-2.6, r0=-2.67, dos=1.3, nez=.9, rr=.34, lean=.09, util=True, sol=.24)
for q in OUT: bake_ao(q, 20, 2.4, 1.0, .45, skip=('vitre', 'vitre2', 'neon'), ground=True)
write_glb(sys.argv[1], OUT)
for q in OUT: print(q.name, sum(len(p[4]) for p in q.parts.values()))
