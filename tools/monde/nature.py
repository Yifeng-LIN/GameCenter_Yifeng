"""Arbres, buissons, rochers, champignons, coraux. Chaque arbre est construit comme un vrai : tronc, branches maîtresses,
puis des bouquets de feuilles posés au bout des branches ; les normales suivent la forme du houppier pour un éclairage doux.
<nom> = version proche, <nom>_l = version légère pour le lointain.  python3 tools/monde/nature.py game/assets/monde/nature.glb"""
import sys, os, math, random
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import *
from mathutils import noise as mn
TILE = {'chene': (0, .5), 'sapin': (.5, .5), 'fougere': (0, 0), 'petit': (.5, 0)}
OUT = []
def card(L, p, x, y, n, tile, c):
    """une carte de feuilles : centre p, demi-axes x et y, normale d’éclairage n (une par coin ou une seule)"""
    P, N, U, C, T = L; b = len(P); u, v = TILE[tile]; e = .006
    for i, (a, d) in enumerate(((-1, -1), (1, -1), (1, 1), (-1, 1))):
        P.append(tuple(p + x * a + y * d)); N.append(tuple(n[i] if isinstance(n, list) else n)); U.append((u + e + (.5 - 2 * e) * (a + 1) / 2, 1 - (v + e + (.5 - 2 * e) * (d + 1) / 2))); C.append(c)
    T += [(b, b + 1, b + 2), (b, b + 2, b + 3)]
def rnd_dir(r):
    z = r.uniform(-1, 1); a = r.uniform(0, TAU); q = math.sqrt(1 - z * z); return V((math.cos(a) * q, z, math.sin(a) * q))
def crown(node, blobs, r, count, size, tile, center, low=False):
    """blobs = [(centre, rayons)]"""
    L = ([], [], [], [], []); lo = min(c.y - R.y for c, R in blobs); hi = max(c.y + R.y for c, R in blobs)
    for c, R in blobs:
        tone = r.uniform(.86, 1.1); n = max(4, int(count * (R.x * R.y * R.z) ** (2 / 3)))
        for i in range(n):
            # points répartis régulièrement sur la boule (spirale), un peu enfoncés
            z = 1 - 2 * (i + .5) / n; a = i * 2.39996 + r.random() * .6; q = math.sqrt(max(0, 1 - z * z)); d = V((math.cos(a) * q, z, math.sin(a) * q)); k = r.uniform(.70, 1.0)
            p = c + V((d.x * R.x, d.y * R.y, d.z * R.z)) * k
            f = (d + rnd_dir(r) * .75).normalized(); x = f.orthogonal().normalized(); y = f.cross(x); w = r.uniform(0, TAU); x, y = x * math.cos(w) + y * math.sin(w), y * math.cos(w) - x * math.sin(w)
            s = size * r.uniform(.8, 1.2); nn = []
            for a_, d_ in ((-1, -1), (1, -1), (1, 1), (-1, 1)):
                v = p + x * a_ * s + y * d_ * s; m = ((v - c).normalized() * .75 + (v - center).normalized() * .55 + V((0, .25, 0))).normalized(); nn.append(m)
            inner = min([((p - c2).x / R2.x) ** 2 + ((p - c2).y / R2.y) ** 2 + ((p - c2).z / R2.z) ** 2 for c2, R2 in blobs if c2 != c] or [9]); hid = .62 + .38 * min(1, inner ** .5)
            ao = (.50 + .50 * ((p.y - lo) / (hi - lo)) ** .8) * hid * (.62 + .38 * (k - .7) / .3) * tone
            card(L, p, x * s, y * s, nn, tile, (ao * r.uniform(.95, 1.05), ao, ao * r.uniform(.85, 1.0)))
    node.raw('feuille', *L)
def bark(node, path, R, seg, tone=(1, 1, 1)):
    node.tube(path, R, 'ecorce', seg, cap=False, uvv=(max(1, round(R[0] * 5)), .35), colf=lambda c, n: tuple(t * min(1, .45 + c.y * .22) for t in tone))
def broad(name, seed, h, spread, nb, tile='chene', size=.95, count=9.5, tone=(1, 1, 1), trunk=.42, tall=1, fork=.36):
    for low in (False, True):
        r = random.Random(seed); n = Node(name + ('_l' if low else '')); top = V((r.uniform(-.4, .4), h * .72, r.uniform(-.4, .4)))
        T, _ = spline([(0, -.3, 0), (r.uniform(-.15, .15), h * .2, r.uniform(-.15, .15)), (r.uniform(-.3, .3), h * .45, r.uniform(-.3, .3)), top], 2 if low else 4)
        q = len(T); bark(n, T, [trunk * (1.5 if i == 0 else 1) * (1 - .72 * i / (q - 1)) for i in range(q)], 5 if low else 9, tone)
        if not low:
            for a in range(5): a = a * TAU / 5 + r.random(); bark(n, [(math.cos(a) * trunk * 1.9, -.12, math.sin(a) * trunk * 1.9), (math.cos(a) * trunk * .9, .22, math.sin(a) * trunk * .9), (math.cos(a) * trunk * .4, .9, math.sin(a) * trunk * .4)], [.07, trunk * .34, trunk * .2], 5, tone)
        blobs = [(V((top.x, h * .80, top.z)), V((spread * .50, h * .185 * tall, spread * .50)))]
        for i in range(nb):
            a = i * 2.39996 + r.uniform(-.3, .3); lv = (i + .5) / nb; y = h * (fork + .14 + (.76 - fork - .1) * lv); d = spread * (.70 - .30 * lv ** 2) * r.uniform(.85, 1.1)
            c = V((math.cos(a) * d, y, math.sin(a) * d)); s = spread * r.uniform(.36, .47) * (1 - .15 * lv); blobs.append((c, V((s, s * .82 * tall, s))))
            if not low:
                b0 = T[min(q - 2, int((fork + .3 * lv) / .72 * (q - 1)))]; m = b0.lerp(c, .5) + V((0, -.25, 0)); rr = trunk * (.42 - .16 * lv); bark(n, [b0, m, c], [rr, rr * .7, rr * .25], 6, tone)
        crown(n, blobs, r, count * (.22 if low else 1), size * (1.75 if low else 1), tile, V((0, h * .52, 0))); OUT.append(n)
def conifer(name, seed, h, w, layers, tone=(1, 1, 1)):
    for low in (False, True):
        r = random.Random(seed); n = Node(name + ('_l' if low else '')); bark(n, [(0, -.3, 0), (0, h * .3, 0), (0, h * .97, 0)], [.40, .28, .03], 5 if low else 8, tone); L = ([], [], [], [], []); NL = int(layers * .7) if low else layers
        for i in range(NL):
            t = i / (NL - 1); y = h * (.13 + .83 * t ** .92); R = w * (1 - t) ** .85 + .22; k = max(4, int((6 if low else 10) * (1 - t * .5)))
            for j in range(k):
                a = j / k * TAU + i * .7 + r.uniform(-.15, .15); d = V((math.cos(a), 0, math.sin(a))); sd = V((-d.z, 0, d.x)); L2 = R * r.uniform(.88, 1.1); droop = -.30 - .22 * (1 - t); hw = L2 * (.80 if low else .56)
                o = V((0, y, 0)); mid = o + d * L2 * .5 + V((0, L2 * (.06), 0)); end = o + d * L2 + V((0, L2 * droop, 0)); P, N, U, C, T = L; b = len(P); u, v = TILE['sapin']; tn = r.uniform(.85, 1.1)
                for q, (p, s_, vv) in enumerate(((o, .55, 0), (mid, 1, .45), (end, .9, 1))):
                    for e in (-1, 1):
                        P.append(tuple(p + sd * e * hw * s_ - V((0, abs(e) * hw * s_ * .22, 0)))); N.append(tuple((d * (.35 + .4 * vv) + V((0, .8, 0)) + sd * e * .25).normalized())); U.append((u + .25 + e * .245 * s_, 1 - (v + .005 + .49 * vv))); ao = (.30 + .70 * vv) * (.62 + .38 * t) * tn; C.append((ao, ao, ao))
                    if q: T += [(b + q * 2 - 2, b + q * 2, b + q * 2 - 1), (b + q * 2 - 1, b + q * 2, b + q * 2 + 1)]
        n.raw('feuille', *L); OUT.append(n)
broad('chene1', 3, 11.5, 4.7, 9); broad('chene2', 8, 9.5, 4.0, 8); broad('chene3', 21, 13.5, 4.6, 10, tall=1.15)
broad('bouleau', 5, 12.5, 2.9, 8, 'petit', .80, 11, trunk=.24, tall=1.5, fork=.30, tone=(2.4, 2.4, 2.3))
broad('pommier', 6, 6.2, 2.9, 7, 'petit', .66, 13, trunk=.26, fork=.24)
conifer('sapin1', 2, 14, 3.6, 13); conifer('sapin2', 9, 10, 3.1, 10)
# peuplier (colonne)
for low in (False, True):
    r = random.Random(4); n = Node('peuplier' + ('_l' if low else '')); bark(n, [(0, -.3, 0), (0, 6, 0), (.1, 13, 0)], [.36, .24, .04], 5 if low else 8)
    crown(n, [(V((r.uniform(-.2, .2), 2.6 + i * 1.75, r.uniform(-.2, .2))), V((1, 0, 1)) * (.85 + .62 * math.sin(math.pi * (i + .9) / 8.2)) + V((0, 1.5, 0))) for i in range(8)], r, 2.6 if low else 10, 1.15 if low else .68, 'petit', V((0, 7, 0))); OUT.append(n)
for nm, sd, R, k in (('buisson1', 1, 1.15, 5), ('buisson2', 2, .85, 4)):
    for low in (False, True):
        r = random.Random(sd); n = Node(nm + ('_l' if low else '')); crown(n, [(V((math.cos(i * 2.1) * R * .55 * (i > 0), R * (.62 if i else .85), math.sin(i * 2.1) * R * .55 * (i > 0))), V((R, R * .85, R)) * (.72 if i else .8)) for i in range(k)], r, 5 if low else 17, .85 if low else .48, 'petit', V((0, .1, 0))); OUT.append(n)
# fougère
for low in (False, True):
    r = random.Random(3); n = Node('fougere' + ('_l' if low else '')); L = ([], [], [], [], [])
    for j in range(4 if low else 8):
        a = j * 2.39996; d = V((math.cos(a), 0, math.sin(a))); sd = V((-d.z, 0, d.x)); l = r.uniform(1.0, 1.4); P, N, U, C, T = L; b = len(P); u, v = TILE['fougere']
        for q in range(4):
            t = q / 3; p = d * l * (.08 + .92 * t ** .9) + V((0, l * (.95 * t - .62 * t * t) , 0))
            for e in (-1, 1): P.append(tuple(p + sd * e * .30 * l)); N.append((d.x * .3, .9, d.z * .3)); U.append((u + .25 + e * .24, 1 - (v + .01 + .48 * t))); ao = .4 + .6 * t; C.append((ao, ao, ao))
            if q: T += [(b + q * 2 - 2, b + q * 2, b + q * 2 - 1), (b + q * 2 - 1, b + q * 2, b + q * 2 + 1)]
    n.raw('feuille', *L); OUT.append(n)
# roseaux
n = Node('roseau'); r = random.Random(2)
for i in range(13):
    a, q = r.uniform(0, TAU), r.uniform(0, .5); x, z = math.cos(a) * q, math.sin(a) * q; h = r.uniform(1.6, 2.9); lx, lz = math.cos(a) * .3, math.sin(a) * .3
    n.tube([(x, -.6, z), (x + lx * .3, h * .5, z + lz * .3), (x + lx, h, z + lz)], [.035, .03, .015], 'tige', 4, col=(.6, .75, .5))
    if i % 2: n.cyl(x + lx * .97, h - .05, z + lz * .97, .075, .48, 'massette', 8, b=.05)
OUT.append(n)
# rochers : boule taillée à facettes adoucies, mousse sur le dessus
def rock(name, seed, sx, sy, sz, low=False):
    n = Node(name); bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=2 if low else 4, radius=1); r = random.Random(seed); cuts = [(rnd_dir(r), r.uniform(.62, .86)) for _ in range(15)]
    for v in bm.verts:
        d = v.co.normalized(); k = min([1.0] + [c / max(1e-3, d.dot(m)) for m, c in cuts if d.dot(m) > .2]); k *= 1 + .06 * mn.fractal(d * 2.2 + V((seed, 0, 0)), .8, 2, 4); v.co = V((d.x * k * sx, d.y * k * sy + sy * .42, d.z * k * sz))
    n.add(bm, 'roche', angle=32, uvscale=.28, colf=lambda c, no: tuple(a * (1 - m) + b * m for a, b, m in zip((.86, .84, .82), (.42, .60, .20), (max(0, min(1, (no.y - .45 + .5 * mn.noise(c * 1.3)) * 2.2)),) * 3))); return n
rocks = [rock('roche1', 1, 1.5, .95, 1.15), rock('roche2', 5, 1.1, 1.35, 1.0), rock('roche3', 9, 1.9, .7, 1.4)]
for q in rocks: bake_ao(q, 24, 1.5, 1, .4)
OUT += rocks
# champignons
def mush(name, H, R, hat, dots):
    n = Node(name); r = random.Random(3)
    for i, (x, z, s) in enumerate(((0, 0, 1), (.55, .25, .6), (-.35, .45, .45))):
        with n.push(x, 0, z, rz=(-.12, -.2, .15)[i], sc=s):
            n.lathe(0, 0, 0, [(0, -.05), (R * .30, -.05), (R * .24, H * .3), (R * .19, H * .75), (R * .24, H)], 'pied', 14, col=(.93, .88, .78), angle=70)
            n.lathe(0, H * .86, 0, [(R * .18, .10), (R * .6, .02), (R * .96, -.03), (R * 1.0, .03), (R * .93, .18), (R * .72, R * .50), (R * .38, R * .72), (0, R * .80)], 'chapeau', 24, col=hat, angle=70)
            if dots:
                for k in range(11): a, t = k * 2.4, .25 + .6 * ((k * .37) % 1); y = H * .86 + R * .80 * math.cos(t * 1.25) ** 1.1; n.ball(math.cos(a) * R * t, y - .02, math.sin(a) * R * t, .085, .04, .085, 'pied', 8, 5, col=(.97, .95, .9))
    bake_ao(n, 20, .6, 1, .45); OUT.append(n)
mush('champi1', .85, .55, srgb(0xd8321f), True); mush('champi2', .55, .5, srgb(0xc98a3a), False)
# souche et tronc couché
n = Node('souche'); n.lathe(0, 0, 0, [(1.0, -.2), (.86, .1), (.70, .45), (.66, .9)], 'ecorce', 18, uvscale=.5, angle=60); n.lathe(0, 0, 0, [(.66, .9), (.60, .93), (0, .91)], 'coupe', 18, col=(.80, .60, .38))
for i in range(5): a = i * 1.26; n.tube([(math.cos(a) * 1.7, -.1, math.sin(a) * 1.7), (math.cos(a) * 1.0, .16, math.sin(a) * 1.0), (math.cos(a) * .5, .5, math.sin(a) * .5)], [.08, .20, .16], 'ecorce', 6)
bake_ao(n, 20, 1, 1, .4); OUT.append(n)
n = Node('tronc'); n.tube([(-3, .42, 0), (-1, .46, .1), (1, .44, -.05), (3, .40, .05)], [.50, .47, .44, .40], 'ecorce', 14, cap=False, uvv=(3, .35), colf=lambda c, no: (.55, .72, .35) if no.y > .75 and mn.noise(c) > -.1 else (1, 1, 1))
for x, s in ((-3.0, -1), (3.0, 1)): n.lathe(x, .42 if s < 0 else .40, .0, [(.50 if s < 0 else .40, 0), (.4, .03), (0, .02)], 'coupe', 14, rz=-math.pi / 2 * s, col=(.80, .60, .38))
n.tube([(1.2, .7, 0), (1.5, 1.2, .3), (1.6, 1.6, .5)], [.14, .10, .04], 'ecorce', 6); bake_ao(n, 20, 1, 1, .4); OUT.append(n)
# ---- monde sous-marin
r = random.Random(7); n = Node('corail1')
def branch(p, d, l, rr, k):
    q = p + d * l; m = p.lerp(q, .5) + rnd_dir(r) * l * .12; n.tube([p, m, q], [rr, rr * .86, rr * .74], 'corail', 7 if k < 2 else 5, colf=lambda c, no: (.45 + .28 * min(2, c.y),) * 3)
    if k >= 3: n.ball(*q, rr * .85, rr * .95, rr * .85, 'corail', 6, 4, col=(1.0, 1.0, 1.0)); return
    for i in range(2 if k else 4): a = rnd_dir(r); e = (d * (.75 if k else .35) + V((a.x, abs(a.y) * .5 + .15, a.z)) * .75).normalized(); branch(q if k else p + d * l * r.uniform(.3, 1), e, l * r.uniform(.68, .9), rr * .74, k + 1)
branch(V((0, -.1, 0)), V((0, 1, 0)), .8, .19, 0); OUT.append(n)
n = Node('corail2'); bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=5, radius=1)       # corail cerveau
def ridge_(d): return abs(mn.noise(d * 3.1 + V((mn.noise(d * 2) * 2, 0, 0))))
for v in bm.verts: d = v.co.normalized(); k = 1 - .10 * max(0, 1 - ridge_(d) * 6); v.co = V((d.x * k, max(-.1, d.y * k * .78), d.z * k))
n.add(bm, 'corail', angle=70, colf=lambda c, no: (.52 + .48 * min(1, ridge_(c.normalized()) * 5),) * 3); OUT.append(n)
n = Node('corail3')                                                                                       # éponges tubes
for i, (x, z, h, q) in enumerate(((0, 0, 1.9, .26), (.5, .1, 1.35, .22), (-.42, .25, 1.5, .23), (.1, -.5, 1.1, .2), (-.35, -.35, .8, .17), (.45, .55, .7, .16))):
    with n.push(x, 0, z, rx=z * .35, rz=-x * .35): n.lathe(0, 0, 0, [(q * .7, -.1), (q * .85, h * .5), (q * 1.12, h * .95), (q * 1.1, h), (q * .85, h), (q * .7, h * .8), (0, h * .55)], 'corail', 14, colf=lambda c, no: (.5 + .5 * min(1, c.y / 1.2),) * 3, angle=60)
bake_ao(n, 20, .8, 1, .35, ground=False); OUT.append(n)
n = Node('corail4')                                                                                       # corail table
n.lathe(0, 0, 0, [(.35, -.1), (.2, .3), (.22, .6), (.5, .85), (1.25, .98), (1.6, 1.0), (1.62, 1.07), (1.2, 1.08), (.4, 1.0), (0, .96)], 'corail', 26, angle=50); 
for i in range(60): a = i * 2.39996; q = 1.5 * math.sqrt(i / 60); n.ball(math.cos(a) * q, 1.08, math.sin(a) * q, .09, .13, .09, 'corail', 6, 4, col=(1.15, 1.15, 1.15))
bake_ao(n, 20, .8, 1, .4); OUT.append(n)
n = Node('anemone')
n.lathe(0, 0, 0, [(.5, -.05), (.42, .25), (.5, .42), (.3, .45), (0, .38)], 'corail', 16, col=(.6, .5, .55), angle=60)
for i in range(34): a = i * 2.39996; q = .44 * math.sqrt((i + 1) / 34); x, z = math.cos(a) * q, math.sin(a) * q; n.tube([(x, .4, z), (x * 1.6, .75, z * 1.6), (x * 2.1 + .05 * math.sin(i), 1.05 - q * .5, z * 2.1)], [.055, .05, .035], 'corail', 5, col=(.9, .9, .9)); n.ball(x * 2.1 + .05 * math.sin(i), 1.06 - q * .5, z * 2.1, .055, .055, .055, 'corail', 6, 4, col=(1.3, 1.3, 1.3))
OUT.append(n)
write_glb(sys.argv[1], OUT)
