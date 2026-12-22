"""Bâtiments, véhicules et objets des 60 lieux (hôpital, phare, bateaux, cabanes…). Façade vers +z, origine au sol.
python3 tools/monde/lieux.py game/assets/monde/lieux.glb"""
import sys, os, math, random
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import *
import lib
lib.TEXTURED = {'enduit', 'pierre', 'tuile', 'ardoise', 'bois', 'planche', 'pave', 'brique', 'paille', 'rondin'}
OUT = []; PI = math.pi; BIG = set()
def obj(name, big=False):
    n = Node(name); OUT.append(n); 
    if big: BIG.add(name)
    return n
C = srgb
BLANC, ROUGE, BLEU, JAUNE, VERT, GRIS, NOIR = map(C, (0xf4f3ee, 0xc92f2f, 0x2a6fc0, 0xf4b81f, 0x3c9a4a, 0x9aa5ae, 0x20242a))
def fen(n, x, y, z, w, h, cadre='blanc', cols=2, rows=1, sur=None):
    n.box(x, y, z + .03, w, h, .06, 'verre', 0)
    for i in range(cols + 1): n.box(x + (i / cols - .5) * w, y, z + .08, .12, h + .12, .12, cadre, .02, 1)
    for i in range(rows + 1): n.box(x, y + (i / rows - .5) * h, z + .08, w + .12, .12, .12, cadre, .02, 1)
    if sur: n.box(x, y - h / 2 - .14, z + .16, w + .5, .16, .36, sur, .04, 1)
def roue(n, x, y, z, r, w=.36, jante=GRIS):
    n.lathe(x, y, z, [(r * .55, -w / 2), (r * .92, -w / 2), (r, -w * .32), (r, w * .32), (r * .92, w / 2), (r * .55, w / 2)], 'gomme', 22, rz=PI / 2, angle=40)
    s = 1 if x > 0 else -1; n.cyl(x + s * w * .32, y, z, r * .58, .12, 'metal', 18, rz=PI / 2, b=.03, col=jante); n.cyl(x + s * w * .5, y, z, r * .16, .08, 'metal', 10, rz=PI / 2, b=.02)
    for k in range(5): a = k * TAU / 5; n.cyl(x + s * w * .52, y + math.sin(a) * r * .34, z + math.cos(a) * r * .34, r * .06, .04, 'gomme', 6, rz=PI / 2, b=0)
def plantes(n, x, z, w, d, r, k=16):
    for i in range(k): n.ball(x + r.uniform(-.5, .5) * w, r.uniform(.25, .6), z + r.uniform(-.5, .5) * d, .34, .36, .34, 'plante', 7, 5, col=(.07 + .05 * r.random(), .22 + .12 * r.random(), .05))
def buisson(n, x, y, z, s, r):
    for i in range(8): a = r.random() * TAU; n.ball(x + math.cos(a) * s * .4, y + r.uniform(.2, .8) * s, z + math.sin(a) * s * .4, s * .45, s * .42, s * .45, 'plante', 7, 5, col=(.07 + .04 * r.random(), .24 + .08 * r.random(), .06))
R = random.Random(8)

# ---------- hôpital ----------
n = obj('hopital', True)
n.box(0, .35, -2, 16, .8, 10.6, 'pierre', .08, 1, maxe=2); n.box(0, 6.4, -2.4, 15, 12, 9, 'peint', .12, 2, col=C(0xf1f3f2), maxe=2)
n.box(0, 12.6, -2.4, 15.6, .5, 9.6, 'peint', .1, 2, col=C(0x4aa3a8)); n.box(-4.6, 6.5, 1.0, 4.4, 13.6, 2.6, 'peint', .12, 2, col=C(0x5cb3b6), maxe=2); n.box(-4.6, 13.5, 1.0, 4.8, .4, 3, 'peint', .1, 2, col=BLANC)
for i in range(3):
    y = 5.3 + i * 3.1
    for x in (-.4, 2.6, 5.6): fen(n, x, y, 2.1, 2.3, 1.9, 'blanc', 2, 1, 'pierre')
    for sx in (-1, 1):
        with n.push(ry=sx * PI / 2):
            for x in (-.6, 2.4, 5.2): fen(n, x * (1 if sx > 0 else 1) - (0 if sx > 0 else 4.6), y, 7.5, 1.9, 1.8, 'blanc', 2, 1)
for i in range(4): n.box(-4.6, 3 + i * 2.6 + 1.2, 2.33, 3.2, 1.7, .08, 'verre', 0); n.box(-4.6, 3 + i * 2.6 + 2.2, 2.38, 3.5, .14, .14, 'blanc', .02, 1)
n.box(3.6, 11.2, 2.3, 3.4, 1.0, .25, 'peint', .08, 2, col=ROUGE); n.box(3.6, 11.2, 2.3, 1.0, 3.4, .26, 'peint', .08, 2, col=ROUGE)
n.box(2.6, 3.7, 4.0, 7.6, .4, 4.4, 'peint', .12, 2, col=C(0x4aa3a8))
for x in (-.8, 6.0): n.cyl(x, 1.9, 5.7, .2, 3.6, 'metal', 14)
for x in (1.2, 3.9): n.box(x, 2.1, 2.2, 2.5, 3.0, .1, 'verre', 0); n.box(x, 2.1, 2.27, .12, 3.0, .14, 'metal', .02, 1); [n.box(x + q * 1.25, 2.1, 2.27, .16, 3.1, .16, 'metal', .03, 1) for q in (-1, 1)]
n.box(2.6, .78, 4.2, 7.4, .12, 3.8, 'pierre', .04, 1); 
for x in (-6.8, 7.2): n.box(x, .55, 3.6, 1.8, 1.1, 1.6, 'pierre', .08, 2); buisson(n, x, .9, 3.6, .9, R)
for x in (-3, 1, 4): n.box(x, 13.3, -4, 1.8, 1.1, 1.8, 'metal', .08, 2); n.cyl(x, 13.95, -4, .6, .2, 'fer', 14)
def vehicule(name, cab, box, stripe=None, L=5.6, H=2.6):
    n = obj(name); w = 2.6
    sec = [(-L / 2, .7), (-L / 2, .75 + H), (L * .12, .75 + H), (L * .20, .72 + H), (L * .36, 1.95), (L * .47, 1.75), (L / 2, 1.45), (L / 2, .7)]
    bod = [(-L / 2, .6), (L / 2, .6), (L / 2, 1.5), (L * .47, 1.85), (L * .33, 2.05), (L * .19, .65 + H), (L * .1, .75 + H), (-L / 2, .75 + H)]
    with n.push(-w / 2, 0, 0, ry=PI / 2): n.plate(0, 0, 0, [(-z, y) for z, y in bod], w, 'peint', .14, 3, col=cab)
    if box: n.box(0, 1.9 + .35, -L * .21, w + .14, H + .5, L * .58, 'peint', .1, 2, col=box)
    for z in (L * .33, -L * .3):
        for s in (-1, 1): roue(n, s * (w / 2 - .06), .58, z, .58); n.torus(s * (w / 2 + .01), .60, z, .68, .07, 'gomme', 18, 6, rz=PI / 2, a0=0, a1=TAU)
    a = math.atan2(.65 + H - 2.05, L * .14); n.box(0, (2.05 + .65 + H) / 2 + .03, L * .26 + .03, w * .84, math.hypot(.65 + H - 2.05, L * .14) * .84, .06, 'verre', .02, 1, rx=-(PI / 2 - a))
    for s in (-1, 1): n.box(s * (w / 2 + .01), 2.35, L * .135, .06, .85, L * .13, 'verre', .02, 1); n.box(s * (w / 2 + .24), 2.2, L * .27, .28, .42, .14, 'gomme', .05, 2); n.ball(s * .92, 1.28, L / 2 + .0, .22, .18, .08, 'neon', 12, 8, col=C(0xfff3cf)); n.box(s * 1.1, 1.2, -L / 2 - .02, .22, .5, .08, 'neon', .03, 1, col=C(0xd8261c)); n.box(s * (w / 2 + .02), 1.85, L * .06, .05, .07, .3, 'metal', .01, 1)
    n.box(0, .72, L / 2 + .05, w * .98, .3, .2, 'gomme', .08, 2); n.box(0, .72, -L / 2 - .05, w * .98, .3, .2, 'gomme', .08, 2); n.box(0, 1.2, L / 2 + .02, 1.1, .34, .06, 'gomme', .03, 1)
    if stripe:
        zz = -L * .21 if box else -L * .16
        for s in (-1, 1): n.box(s * (w / 2 + (.075 if box else .01)), 1.55, zz, .04, .34, L * (.56 if box else .6), 'peint', 0, col=stripe)
    return n
n = vehicule('ambulance', BLANC, BLANC, ROUGE)
for s in (-1, 1): n.box(s * 1.41, 2.9, -1.2, .04, .3, 1.0, 'peint', 0, col=ROUGE); n.box(s * 1.41, 2.9, -1.2, .05, 1.0, .3, 'peint', 0, col=ROUGE)
n.box(0, 3.45, 1.0, 1.7, .12, .4, 'gomme', .03, 1); m = obj('gyrophare'); [m.box(s * .5, 0, 0, .6, .26, .32, 'gyro', .08, 2) for s in (-1, 1)]
n = vehicule('camion', C(0x2a78c8), C(0xf2efe6), C(0xf4b81f), 7.0, 2.7)
n = vehicule('camionette', C(0xf0a51f), None, C(0xfff3d8), 5.4, 2.5)

# ---------- boutiques ----------
def store(n, x, y, z, w, d, cols, drop=.95):
    k = max(5, int(w / .62)) | 1
    for i in range(k):
        cx = x + ((i + .5) / k - .5) * w; c = cols[i % 2]; ww = w / k + .004
        n.box(cx, y - drop / 2, z + d / 2, ww, .06, math.hypot(d, drop), 'toile', 0, col=c, rx=math.atan2(drop, d)); n.box(cx, y - drop - .16, z + d, ww, .34, .05, 'toile', 0, col=c)
def toit(n, w, d, h, y, ov=.7, mat='tuile'):
    for s in (1, -1):
        y0 = y - ov * h / (d / 2); z0 = s * (d / 2 + ov); L = math.hypot(h + y - y0, z0); n.box(0, (y0 + y + h) / 2, z0 / 2, w + 2 * ov, .24, L, mat, .04, 1, rx=s * math.atan2(y + h - y0, abs(z0)), maxe=2.2)
        n.box(0, y0 - .1, z0, w + 2 * ov, .26, .14, 'bois', .02, 1)
    for i in range(int((w + 2 * ov) / .62)): n.lathe(-w / 2 - ov + .31 + i * .62, y + h + .08, 0, [(.20, -.34), (.23, .34)], mat, 8, rz=PI / 2)
    for sx in (-1, 1): n.plate(sx * w / 2 - .1, y, 0, [(-d / 2, 0), (d / 2, 0), (0, h)], .2, 'enduit', 0, ry=PI / 2, maxe=1.5)
n = obj('fleuriste', True); r = random.Random(5); FL = [C(h) for h in (0xff4f6d, 0xffc22e, 0xffffff, 0xff7fb0, 0x9a6bff, 0xff7a33)]
n.box(0, .3, 0, 10.4, .7, 7.4, 'pierre', .08, 1); n.box(0, 2.9, 0, 10, 5.2, 7, 'enduit', 0, maxe=1.4, col=(1, .78, .80)); toit(n, 10, 7, 3.4, 5.5)
for x, w in ((-2.6, 3.6), (2.9, 3.0)): fen(n, x, 2.65, 3.5, w, 2.7, 'boisp', 3, 1); n.box(x, 1.0, 3.6, w + .4, .7, .2, 'boisp', .04, 1)
n.box(.35, 2.2, 3.55, 1.5, 3.6, .12, 'boisp', .03); n.box(.35, 2.7, 3.63, 1.0, 2.1, .06, 'verre', 0); n.ball(.9, 2.0, 3.7, .08, .08, .08, 'laiton', 8, 6); store(n, 0, 4.9, 3.6, 9.4, 1.9, (C(0xf07fa6), C(0xfff6ee)))
n.box(0, 5.75, 4.3, 5.4, .95, .16, 'boisp', .06, 2); [n.ball(-1.9 + i * .95, 5.75, 4.42, .2, .2, .06, 'plante', 8, 5, col=FL[i % 6]) for i in range(5)]
for i in range(9):
    x = -4.6 + i * 1.15 if i < 4 else -4.6 + (i + 0.6) * 1.05
    h = .5 + (i % 3) * .28; n.box(x, h / 2, 4.6, .95, h, .8, 'bois', .03, 1); n.lathe(x, h, 4.6, [(0, 0), (.26, 0), (.36, .5), (.4, .5), (.4, .6), (.3, .6), (0, .5)], 'zinc', 12)
    for k in range(9): a = k * 2.4; q = .12 + .07 * (k % 4); n.tube([(x, h + .4, 4.6), (x + math.cos(a) * q, h + 1.0 + .1 * (k % 3), 4.6 + math.sin(a) * q)], .018, 'plante', 4, col=(.1, .3, .06)); n.ball(x + math.cos(a) * q, h + 1.05 + .1 * (k % 3), 4.6 + math.sin(a) * q, .11, .08, .11, 'plante', 7, 5, col=FL[(i + (k > 5)) % 6])
n = obj('relais', True)
n.box(0, .3, 0, 10.6, .7, 7.6, 'pierre', .08, 1); n.box(0, 3.4, 0, 10, 6.2, 7, 'brique', .05, 1, maxe=1.6, col=(1, .86, .72)); n.box(0, 6.6, 0, 10.6, .5, 7.6, 'pierre', .1, 2); n.box(0, 7.0, 0, 9.8, .5, 6.8, 'zinc', .08, 1)
n.box(-2.2, 2.6, 3.52, 4.4, 4.2, .1, 'fer', 0); [n.box(-2.2, .8 + i * .42, 3.6, 4.2, .34, .10, 'metal', .03, 1) for i in range(8)]; [n.box(-2.2 + s * 2.3, 2.6, 3.62, .3, 4.5, .3, 'peint', .04, 1, col=JAUNE) for s in (-1, 1)]; n.box(-2.2, 4.9, 3.62, 4.9, .3, .3, 'peint', .04, 1, col=JAUNE)
n.box(2.9, 2.4, 3.55, 1.7, 3.8, .12, 'boisp', .03); n.box(2.9, 3.0, 3.63, 1.1, 1.9, .06, 'verre', 0); n.box(0, 5.8, 3.62, 9.0, 1.0, .22, 'peint', .08, 2, col=C(0x2f62ad)); n.box(-3.4, 5.8, 3.78, .8, .56, .12, 'peint', .04, 1, col=C(0xf4c04a)); [n.box(-1.6 + i * 1.0, 5.8, 3.76, .7, .22, .06, 'peint', .03, 1, col=BLANC) for i in range(5)]
for s in (-1, 1):
    with n.push(ry=s * PI / 2): [fen(n, x, 3.6, 5.0, 1.8, 1.9, 'blanc', 2, 2, 'pierre') for x in (-1.7, 1.7)]
n = obj('colis')
n.box(0, .5, 0, 1.1, 1.0, 1.0, 'carton', .03, 1); n.box(0, .5, 0, .2, 1.02, 1.02, 'peint', .01, 1, col=C(0xd9c08a)); n.box(.28, .7, .505, .36, .26, .02, 'peint', 0, col=BLANC)
n = obj('escalier')
for k in range(5): h = .8 + k * 1.6 / 1; h = .8 * (k + 1) ; n.box(0, h / 2, -2.8 + k * 1.4, 3, h, 1.42, 'pierre', .05, 1, maxe=1.6); n.box(0, h + .02, -2.8 + k * 1.4 - .05, 3.2, .16, 1.5, 'pierre', .05, 2)
for s in (-1, 1): n.tube([(s * 1.4, .8, -3.4), (s * 1.4, 2.6, -3.4), (s * 1.4, 5.9, 2.6), (s * 1.4, 4.2, 2.9)], .06, 'metal', 8); [n.cyl(s * 1.4, .8 * (k + 1) + .85, -2.8 + k * 1.4, .04, 1.7, 'metal', 6) for k in range(5)]
n = obj('livreur')          # petit robot livreur à roues
n.box(0, .85, 0, 1.5, .9, 1.7, 'peint', .22, 4, col=BLANC); n.box(0, .55, 0, 1.56, .22, 1.76, 'peint', .1, 3, col=C(0x2f62ad)); n.box(0, 1.34, 0, 1.3, .12, 1.45, 'peint', .05, 2, col=C(0x2f62ad)); n.box(0, .98, .84, 1.0, .42, .08, 'gomme', .1, 3); [n.ball(s * .24, 1.0, .89, .1, .12, .03, 'neon', 12, 8, col=C(0x8ff0ff)) for s in (-1, 1)]
for z in (-.55, .55):
    for s in (-1, 1): roue(n, s * .82, .34, z, .34, .24)
n.box(0, 1.75, -.05, 1.0, .7, .95, 'carton', .03, 1); n.box(0, 1.75, -.05, .18, .72, .97, 'peint', .01, 1, col=C(0xd9c08a)); n.cyl(.6, 1.9, -.62, .025, 1.1, 'metal', 6); n.box(.6, 2.4, -.8, .02, .24, .36, 'toile', 0, col=C(0xf07a22))

# ---------- centre de tri ----------
n = obj('triage', True)
n.box(0, .3, -2, 15, .7, 10, 'pierre', .08, 1, maxe=2); n.box(0, 3.9, -2, 14.4, 7.4, 9.2, 'brique', .05, 1, maxe=1.8)
for i in range(3):           # toit en dents de scie
    x = -4.8 + i * 4.8; n.plate(x - 2.4, 7.5, -6.6, [(0, 0), (4.8, 0), (4.8, .3), (0, 2.5)], 9.2, 'brique', 0, maxe=2.2); n.box(x + .1, 9.0, -2, math.hypot(4.9, 2.2), .22, 9.8, 'ardoise', .04, 1, rz=-math.atan2(2.2, 4.8), maxe=2.2); n.box(x - 2.46, 8.7, -2, .06, 1.8, 8.2, 'verre', 0)
for x in (-5, 5): fen(n, x, 4.7, 2.6, 2.6, 2.6, 'fer', 4, 3, 'pierre')
n.box(0, 2.6, 2.62, 4.4, 4.2, .1, 'fer', 0); [n.box(0, 1.6 + i * .5, 2.7, 4.2, .42, .1, 'metal', .03, 1) for i in range(6)]
n.box(0, 6.2, 2.7, 6.6, 1.2, .2, 'peint', .08, 2, col=VERT)
for k in range(3):           # anneau de flèches
    a = k * TAU / 3 + .5; n.torus(-2.2, 6.2, 2.86, .34, .07, 'peint', 10, 6, rx=PI / 2, a0=a, a1=a + 1.5, col=BLANC)
[n.box(-.8 + i * .9, 6.2, 2.84, .62, .22, .06, 'peint', .03, 1, col=BLANC) for i in range(4)]
n.lathe(5.4, 7.5, -4.6, [(1.0, 0), (.95, .6), (.72, 5.4), (.9, 5.5), (.9, 5.9), (.66, 5.9), (.6, 5.2)], 'brique', 24, maxe=1.6); n.cyl(5.4, 11.8, -4.6, .80, .3, 'peint', 24, col=BLANC)
n.tube([(-7.2, 5.2, .5), (-7.9, 5.2, .5), (-7.9, 1.2, .5)], .28, 'metal', 12, smooth=4)
n = obj('convoyeur')
n.box(0, .95, 0, 10.4, .34, 1.8, 'fer', .05, 1); n.box(0, 1.16, 0, 10.2, .08, 1.5, 'gomme', .03, 1); [n.box(0, 1.2, s * .86, 10.4, .34, .12, 'peint', .04, 1, col=JAUNE) for s in (-1, 1)]
for i in range(5): [n.box(-4.6 + i * 2.3, .4, s * .7, .18, .8, .18, 'fer', .02, 1) for s in (-1, 1)]
for i in range(20): n.cyl(-5 + i * .526, .72, 0, .1, 1.6, 'metal', 8, rx=PI / 2, b=0)
for s in (-1, 1): n.cyl(s * 5.2, .98, 0, .26, 1.7, 'gomme', 16, rx=PI / 2)
n = obj('bac')               # bac de tri à couvercle (couleur = boisp)
n.plate(0, 0, 0, [(-.8, .22), (.8, .22), (.95, 1.75), (-.95, 1.75)], 1.5, 'boisp', .1, 3); n.box(0, 1.86, .72, 2.0, .18, 1.75, 'boisp', .08, 3); n.box(0, 1.98, .72, 1.5, .1, 1.3, 'boisp', .05, 2); n.box(0, 1.2, 1.55, .8, .6, .06, 'peint', .04, 1, col=BLANC); n.box(0, 1.72, 1.66, 1.0, .1, .1, 'gomme', .04, 2)
[roue(n, s * .8, .24, .15, .24, .18) for s in (-1, 1)]

# ---------- port ----------
n = obj('phare', True)
n.lathe(0, 0, 0, [(3.0, -1), (2.9, .5), (2.5, .6), (2.4, 1.2)], 'pierre', 32, angle=30); P = lambda y: 2.05 - y * .085
for i in range(5): n.lathe(0, 0, 0, [(P(1.0 + i * 2), 1.0 + i * 2), (P(3.0 + i * 2), 3.0 + i * 2)], 'peint', 36, col=ROUGE if i % 2 else BLANC, maxe=1.2)
n.lathe(0, 11, 0, [(1.1, 0), (1.9, .25), (1.95, .5), (0, .5)], 'pierre', 32, angle=30); n.lathe(0, 11.5, 0, [(1.0, 0), (1.0, .5), (.95, .5), (.95, 2.0)], 'vitre', 12, angle=10); n.lathe(0, 11.5, 0, [(1.05, 0), (1.05, .45), (.9, .45)], 'fer', 24, angle=30)
for k in range(12): a = k * TAU / 12; n.cyl(math.sin(a) * 1.0, 12.5, math.cos(a) * 1.0, .035, 2.0, 'fer', 5, b=0); n.cyl(math.sin(a) * 1.82, 11.95, math.cos(a) * 1.82, .03, .95, 'fer', 5, b=0)
[n.torus(0, 11.5 + y, 0, 1.82, .035, 'fer', 28, 5) for y in (.45, .92)]; n.lathe(0, 13.4, 0, [(1.25, 0), (1.2, .12), (.7, .8), (.18, 1.05), (.16, 1.3), (.26, 1.45), (0, 1.7)], 'peint', 28, col=ROUGE, angle=40)
n.box(0, 1.9, 2.0, 1.2, 2.5, .3, 'boisp', .04, 1); n.lathe(0, 3.15, 2.0, [(0, -.2), (.8, -.2), (.8, .2), (0, .2)], 'pierre', 16, rx=PI / 2, a0=PI / 2, a1=PI * 1.5)
for y, q in ((5.2, 1.68), (8.0, 1.42)): fen(n, 0, y, q, .7, 1.0, 'blanc', 1, 2)
def coque(n, L, w, h, col, col2, mat='peint'):
    S = 14; Q = []
    for i in range(S + 1):
        t = i / S; z = -L / 2 + L * t; b = w / 2 * (1 - max(0, (t - .45) / .55) ** 2.3) * (.82 + .18 * min(1, t * 4)); y1 = h * (1 + .34 * max(0, t - .4) ** 1.5 * 2); k = b / (w / 2); y0 = .05 + .5 * max(0, t - .75) ** 1.4 * 4 * h * .5
        Q.append([(b * x, y0 + (y1 - y0) * y, z + (.5 * y if t == 1 else 0)) for x, y in ((0, 0), (.5, .04), (.82, .22), (.95, .55), (1.0, 1), (.90, 1.0), (.86, .78), (0, .78))])
    for s in (-1, 1):
        P_ = [[(s * x, y, z) for x, y, z in q] for q in Q]
        n.loft([q[:4] for q in P_], mat, col=col2, angle=60); n.loft([q[3:6] for q in P_], mat, col=col, angle=40); n.loft([q[5:] for q in P_], 'bois', angle=40, inside=True)
        n.tube([(s * abs(q[4][0]), q[4][1] + .04, q[4][2]) for q in Q], .07, 'boisp', 6)
    q = Q[0]; n.raw(mat, [(x * s, y, z) for s in (-1, 1) for x, y, z in q[:5]], [(0, 0, -1)] * 10, [(0, 0)] * 10, [col] * 10, [(i, i + 1, i + 6) for i in range(4)] + [(i, i + 6, i + 5) for i in range(4)] + [(i + 1, i, i + 6) for i in range(4)] + [(i + 6, i, i + 5) for i in range(4)])
def cordage(n, x, y, z, r=.3): [n.torus(x, y + i * .1, z, r - i * .02, .055, 'corde', 16, 5) for i in range(3)]
n = obj('chalutier', True); coque(n, 9, 3.6, 2.0, C(0x2a6fc0), C(0xa8322a))
n.box(0, 2.9, -1.4, 2.3, 2.6, 2.6, 'peint', .1, 2, col=BLANC); n.box(0, 4.3, -1.4, 2.7, .2, 3.1, 'peint', .08, 2, col=C(0xd8452f)); fen(n, 0, 3.35, -.1, 1.8, .9, 'peint', 3, 1)
for s in (-1, 1):
    with n.push(ry=s * PI / 2): fen(n, s * 1.4, 3.35, 1.15, 1.5, .9, 'peint', 2, 1)
n.cyl(0, 5.6, -1.9, .1, 2.8, 'bois', 10); n.tube([(0, 6.6, -1.9), (0, 5.4, 1.9)], .06, 'bois', 8); n.tube([(0, 6.9, -1.9), (0, 3.0, 4.6)], .02, 'fer', 4); n.tube([(0, 6.9, -1.9), (0, 2.2, -4.4)], .02, 'fer', 4); n.box(.0, 6.8, -2.25, .02, .45, .7, 'toile', 0, col=ROUGE)
n.torus(1.18, 2.5, -1.4, .34, .1, 'peint', 20, 8, rz=PI / 2, col=C(0xf26a2a)); cordage(n, .6, 1.65, 2.2); n.box(-.5, 1.9, 1.9, 1.0, .6, .8, 'bois', .03, 1)
for i in range(5): n.lathe(-.75 + i * .05, 2.25 + .05 * (i % 2), 1.65 + i * .13, [(0, -.12), (.12, 0), (0, .12)], 'peint', 8, col=C(0xf26a2a))
for z in (-3, -1, 1): [n.torus(s * 1.86, 1.15, z, .26, .1, 'gomme', 14, 6, rz=PI / 2) for s in (-1, 1)]
n = obj('barque'); coque(n, 6, 2.4, 1.15, C(0xf4efe2), C(0x2f7d86)); [n.box(0, .95, z, 2.0, .1, .5, 'bois', .02, 1) for z in (-1.6, .3)]; [n.tube([(s * .7, 1.1, -1.8), (s * 1.0, 1.25, 1.8)], .045, 'bois', 6) for s in (-1, 1)]; cordage(n, 0, .85, 1.6, .26); n.box(0, 1.0, -2.95, .5, 1.1, .4, 'gomme', .1, 3)
n = obj('ponton')
for i in range(20): n.box(0, .55, -7.6 + i * .8, 6, .14, .72, 'bois', .03, 1, col=(.86 + .14 * (i % 3 == 0),) * 3)
for s in (-1, 1): n.box(s * 2.5, .38, 0, .3, .24, 16, 'bois', .03, 1); [n.cyl(s * 2.8, .1, z, .26, 3.0, 'rondin', 12) for z in (-7, -3.5, 0, 3.5, 7)]; [n.torus(s * 2.8, 1.1, z, .28, .05, 'corde', 12, 5) for z in (-7, 0, 7)]
n.box(1.6, 1.0, 5.5, 1, .8, .8, 'bois', .03, 1); cordage(n, -1.7, .7, 5.8, .4)
n = obj('bouee')             # bouée de mer (couleur = boisp)
n.lathe(0, 0, 0, [(0, -.5), (.6, -.45), (.95, -.1), (.95, .15), (.6, .4), (.42, .5)], 'boisp', 24, angle=40); n.lathe(0, 0, 0, [(.42, .5), (.3, 1.6), (.3, 1.7), (0, 1.7)], 'boisp', 8, angle=20); [n.torus(0, y, 0, q, .05, 'peint', 20, 6, col=BLANC) for y, q in ((.02, .97), (1.1, .37))]; n.cyl(0, 1.85, 0, .16, .3, 'neon', 12, col=C(0xfff0b0)); n.lathe(0, 2.0, 0, [(.2, 0), (.1, .12), (0, .14)], 'fer', 10)
n = obj('flotteur'); n.ball(0, 0, 0, .5, .5, .5, 'boisp', 20, 14); n.torus(0, 0, 0, .5, .07, 'peint', 24, 6, col=BLANC); n.torus(0, .55, 0, .12, .035, 'fer', 10, 5, rx=PI / 2)

# ---------- sciences ----------
n = obj('labo', True)
n.lathe(0, 0, 0, [(7.6, 0), (7.6, .5), (7.3, .6), (7.0, .6), (7.0, 3.6), (7.4, 3.7), (7.4, 4.2), (6.7, 4.3), (0, 4.3)], 'peint', 48, col=C(0xf0f3f6), angle=30, maxe=2)
for k in range(16):
    a = k * TAU / 16
    if k in (0, 1, 15): continue
    with n.push(ry=a): fen(n, 0, 2.3, 6.98, 1.9, 1.6, 'metal', 2, 1)
n.box(0, 2.1, 6.9, 4.6, 3.6, 1.0, 'peint', .12, 3, col=C(0x2b8fb0)); [n.box(s * .85, 1.9, 7.42, 1.5, 2.8, .08, 'verre', 0) for s in (-1, 1)]; n.box(0, 1.9, 7.46, .1, 2.9, .12, 'metal', .02, 1); n.box(0, 3.75, 7.5, 3.2, .4, .14, 'neon', .06, 2, col=C(0x7fe6ff)); n.torus(0, 4.3, 0, 6.65, .16, 'metal', 48, 8)
for k in range(8):           # nervures du dôme
    a = k * TAU / 8; n.tube([(math.sin(a) * 6.6 * math.cos(t), 4.3 + 6.4 * math.sin(t), math.cos(a) * 6.6 * math.cos(t)) for t in [PI / 2 * i / 10 for i in range(11)]], .09, 'metal', 6)
[n.torus(0, 4.3 + 6.4 * math.sin(t), 0, 6.6 * math.cos(t), .07, 'metal', 40, 6) for t in (.45, .9)]
n = obj('doverre'); n.lathe(0, 0, 0, [(math.cos(PI / 2 * i / 14), math.sin(PI / 2 * i / 14)) for i in range(15)], 'vitre', 48, angle=80)
n = obj('ecran')             # écran sur pied
n.box(0, 2.5, 0, 2.9, 1.9, .16, 'gomme', .08, 3); n.box(0, 2.5, .09, 2.6, 1.6, .03, 'neon', .02, 1, col=C(0x0d3d52)); n.cyl(0, 1.0, -.05, .09, 1.6, 'metal', 10); n.lathe(0, 0, -.05, [(.75, 0), (.72, .1), (.1, .2)], 'metal', 20)
for i in range(6): h = .25 + .5 * abs(math.sin(i * 1.7)); n.box(-1.0 + i * .24, 1.9 + h / 2, .115, .15, h, .02, 'neon', 0, col=C(0x4fe0ff))
n.tube([(.5, 2.0, .12), (.7, 2.5, .12), (.9, 2.3, .12), (1.15, 3.0, .12)], .025, 'neon', 5, col=C(0xffcf4a)); [n.box(.8, 3.05 - i * .0, .115, .0001 + .6, .06, .02, 'neon', 0, col=C(0x9ff5c0)) for i in range(1)]
n = obj('clinique', True)
n.box(0, .3, 0, 10, .7, 8, 'pierre', .08, 1); n.box(0, 3.1, 0, 9.4, 5.6, 7.4, 'peint', .16, 3, col=C(0xe9f5f0), maxe=2); n.box(0, 6.1, .3, 10.2, .4, 8.4, 'peint', .14, 3, col=C(0x33a58b)); fen(n, -2.0, 3.3, 3.7, 4.0, 2.8, 'metal', 3, 1); n.box(2.4, 2.4, 3.76, 2.6, 3.9, .1, 'verre', 0); [n.box(2.4 + q * 1.3, 2.4, 3.82, .14, 4.0, .14, 'metal', .02, 1) for q in (-1, 0, 1)]
n.box(2.4, 5.1, 3.9, 1.2, .36, .16, 'peint', .05, 2, col=C(0x33a58b)); n.box(2.4, 5.1, 3.9, .36, 1.2, .17, 'peint', .05, 2, col=C(0x33a58b)); [n.box(x, .75, 4.4, 1.8, .7, .9, 'pierre', .06, 2) for x in (-3.4, -1.4)]; [buisson(n, x, .9, 4.4, .6, R) for x in (-3.8, -3.0, -1.8, -1.0)]
for s in (-1, 1):
    with n.push(ry=s * PI / 2): [fen(n, x, 3.3, 4.7, 2.0, 2.2, 'metal', 2, 1) for x in (-1.7, 1.7)]
n = obj('microscope'); n.box(0, .08, 0, .9, .16, 1.2, 'peint', .06, 2, col=C(0x2d3a48)); n.tube([(0, .1, -.4), (0, .8, -.55), (0, 1.35, -.3), (0, 1.5, .0)], .13, 'peint', 10, smooth=4, col=BLANC); n.cyl(0, 1.25, .1, .13, .8, 'peint', 14, rx=.35, col=C(0x2d3a48)); n.cyl(0, 1.72, -.06, .1, .3, 'metal', 14, rx=.35); n.box(0, .62, .15, .6, .06, .6, 'metal', .02, 1); n.cyl(0, .82, .22, .07, .22, 'metal', 10, rx=.2); [n.cyl(s * .2, .55, -.48, .12, .1, 'metal', 14, rz=PI / 2) for s in (-1, 1)]
n = obj('table'); n.box(0, 1.55, 0, 3.0, .14, 1.5, 'bois', .04, 2); [n.box(a * 1.3, .75, b * .55, .16, 1.5, .16, 'bois', .02, 1) for a in (-1, 1) for b in (-1, 1)]; n.box(0, .5, 0, 2.6, .1, .12, 'bois', .02, 1)
n = obj('fioles')
n.box(0, .18, 0, 1.8, .36, .4, 'bois', .04, 1)
for i, c in enumerate((0xef4a48, 0x3f9ff0, 0x59c06a, 0xffc62e)): n.lathe(-.63 + i * .42, .1, 0, [(0, 0), (.12, .02), (.13, .5), (0, .5)], 'neon', 12, col=C(c)); n.lathe(-.63 + i * .42, .1, 0, [(.13, .5), (.13, .95), (.16, 1.0)], 'vitre', 12)
n = obj('rocher')            # éboulis anguleux
n.ball(0, .7, 0, 1.2, .9, 1.0, 'roche', 9, 6)
n = obj('sauveteur')         # robot secouriste à chenilles
for s in (-1, 1): n.box(s * .95, .5, 0, .5, 1.0, 2.3, 'gomme', .4, 5); [n.box(s * .95, .5 + math.sin(a) * .5, math.cos(a) * 1.15 if abs(math.cos(a)) > .5 else (i - 6) * .1, .56, .08, .1, 'gomme', 0) for i, a in enumerate([k * TAU / 14 for k in range(14)])]; [n.cyl(s * 1.2, .5, z, .28, .1, 'metal', 14, rz=PI / 2) for z in (-.7, 0, .7)]
n.box(0, 1.35, 0, 1.7, 1.0, 1.8, 'peint', .2, 4, col=C(0xf06a28)); n.box(0, 1.35, .92, .9, .5, .06, 'peint', .03, 1, col=BLANC); n.box(0, 1.35, .96, .36, .12, .05, 'peint', 0, col=ROUGE); n.box(0, 1.35, .96, .12, .36, .05, 'peint', 0, col=ROUGE); n.cyl(0, 2.0, 0, .2, .5, 'metal', 12); n.box(0, 2.5, .05, 1.2, .75, .9, 'peint', .2, 4, col=BLANC); n.box(0, 2.52, .5, .92, .42, .08, 'gomme', .1, 3); [n.ball(s * .22, 2.54, .55, .1, .12, .03, 'neon', 12, 8, col=C(0x6dffb0)) for s in (-1, 1)]
for s in (-1, 1): n.tube([(s * .9, 1.6, .2), (s * 1.35, 1.3, .6), (s * 1.25, 1.35, 1.3)], .11, 'metal', 8, smooth=3); n.box(s * 1.25, 1.35, 1.4, .3, .24, .2, 'gomme', .06, 2)
n.cyl(.4, 3.1, -.2, .03, .7, 'metal', 6); n.ball(.4, 3.48, -.2, .08, .08, .08, 'neon', 8, 6, col=C(0xff5a3c)); n.cyl(0, 1.5, -1.0, .3, 1.5, 'bois', 14, rz=PI / 2)
n = obj('chien')             # chien-robot : corps
n.box(0, 0, 0, 1.0, .72, 2.1, 'peint', .2, 4, col=C(0xdfe5ea)); n.box(0, .1, 0, 1.04, .22, 1.7, 'gomme', .08, 3); n.box(0, .4, -.3, .7, .16, .9, 'peint', .06, 2, col=JAUNE); n.cyl(0, .32, 1.05, .2, .5, 'gomme', 12, rx=.7)
n.box(0, .72, 1.38, .8, .6, .8, 'peint', .18, 4, col=C(0xdfe5ea)); n.box(0, .74, 1.76, .62, .34, .1, 'gomme', .08, 3); [n.ball(s * .15, .76, 1.82, .075, .09, .03, 'neon', 10, 7, col=C(0x7dffc0)) for s in (-1, 1)]; [n.box(s * .3, 1.12, 1.2, .16, .34, .1, 'peint', .04, 2, col=JAUNE, rz=-s * .25) for s in (-1, 1)]; n.tube([(0, .25, -1.05), (0, .6, -1.35), (0, .95, -1.4)], .05, 'gomme', 7, smooth=3); n.ball(0, 1.0, -1.4, .1, .1, .1, 'peint', 10, 7, col=JAUNE)
for x in (-1, 1): [n.cyl(x * .52, -.12, z, .24, .26, 'peint', 16, rz=PI / 2, col=JAUNE) for z in (-.8, .8)]
n = obj('chienpatte'); n.box(0, -.2, -.08, .2, .55, .28, 'peint', .08, 3, col=C(0xdfe5ea), rx=.35); n.box(0, -.62, -.06, .14, .5, .16, 'metal', .05, 2, rx=-.4); n.ball(0, -.86, .05, .13, .1, .15, 'gomme', 10, 7)

# ---------- fête, mairie, statues ----------
n = obj('chapiteau', True); k = 16
for i in range(k):
    a0, a1 = i * TAU / k, (i + 1) * TAU / k; c = C(0xd9364a) if i % 2 else C(0xfff4e4); q = lambda r, y, a: (math.sin(a) * r, y, math.cos(a) * r)
    if i not in (0, k - 1): n.loft([[q(3.6, 0, a0 + (a1 - a0) * j / 3), q(3.45, 3.3, a0 + (a1 - a0) * j / 3)] for j in range(4)], 'toile', col=c)
    P_ = [(4.15, 3.1), (3.4, 3.75), (2.2, 4.6), (1.0, 5.8), (.12, 7.2)]; n.loft([[q(r, y - .06 * math.sin(PI * j / 3) * r, a0 + (a1 - a0) * j / 3) for r, y in P_] for j in range(4)], 'toile', col=c); m_ = (a0 + a1) / 2; n.loft([[q(4.15, 3.1, a0 + (a1 - a0) * j / 4), q(4.18, 3.1 - .5 * math.sin(PI * j / 4) - .06, a0 + (a1 - a0) * j / 4)] for j in range(5)], 'toile', col=C(0xf4b81f))
n.cyl(0, 3.7, 0, .1, 7.4, 'bois', 8); n.ball(0, 7.5, 0, .22, .22, .22, 'laiton', 12, 8); n.box(.5, 7.95, 0, .9, .5, .03, 'toile', 0, col=JAUNE); n.cyl(0, 7.9, 0, .03, .8, 'laiton', 6)
n.box(0, 1.0, 3.7, 4.4, .2, 1.3, 'bois', .05, 2); n.box(0, .5, 4.1, 4.2, 1.0, .12, 'planche', .03, 1); [n.ball(-1.5 + i * .5, 1.32, 3.7 + .2 * (i % 2), .22, .22, .22, 'neon', 12, 8, col=C((0xffb300, 0x4aa8ff, 0xff5d7a)[i % 3])) for i in range(7)]
n = obj('mairie', True); w = 20
n.box(0, .4, 0, w + 1, 1.0, 11, 'pierre', .1, 1, maxe=2); n.box(0, 5.0, 0, w, 9, 9, 'enduit', 0, maxe=1.8, col=(1, .93, .78)); [n.box(0, y, 0, w + e, .4, 9 + e, 'pierre', .08, 2) for y, e in ((5.0, .4), (9.4, .9))]
for s in (-1, 1):
    for i in range(14): n.box(s * w / 2, 1.2 + i * .62, 4.5, .9 if i % 2 else .6, .56, .6 if i % 2 else .9, 'pierre', .05, 1)
for i in range(7):
    x = -8.1 + i * 2.7
    if i != 3: fen(n, x, 3.0, 4.5, 1.4, 2.4, 'blanc', 2, 3, 'pierre'); n.box(x, 4.45, 4.62, 1.9, .3, .3, 'pierre', .05, 1)
    fen(n, x, 7.2, 4.5, 1.4, 2.6, 'blanc', 2, 3, 'pierre'); n.plate(x, 8.7, 4.55, [(-1.0, 0), (1.0, 0), (0, .55)], .26, 'pierre', .04, 1)
VP = C(0x1f5a48); n.box(0, 2.9, 4.6, 2.2, 4.2, .2, 'boisp', .04, 1, col=VP); [n.box(s * .53, y, 4.72, .8, h, .08, 'boisp', .03, 1, col=tuple(c * 1.35 for c in VP)) for s in (-1, 1) for y, h in ((1.65, 1.2), (3.35, 1.7), (4.65, .55))]; n.box(0, 2.9, 4.72, .06, 4.1, .06, 'boisp', .01, 1, col=tuple(c * .5 for c in VP)); [n.ball(s * .16, 2.7, 4.8, .07, .07, .07, 'laiton', 10, 6) for s in (-1, 1)]; [n.box(s * 1.35, 2.9, 4.7, .4, 4.4, .5, 'pierre', .06, 1) for s in (-1, 1)]; [n.cyl(s * 1.9, 3.0, 5.9, .26, 4.4, 'pierre', 18) for s in (-1, 1)]; n.box(0, 5.35, 5.5, 5.2, .3, 2.2, 'pierre', .08, 2); [n.box(0, .75 - i * .25, 6.0 + i * .5, 6 + i * .5, .25, 1.6, 'pierre', .05, 1) for i in range(3)]
[n.cyl(-2.4 + i * .3, 5.95, 6.45, .05, .9, 'pierre', 8) for i in range(17)]; n.box(0, 6.45, 6.45, 5.2, .16, .3, 'pierre', .04, 1)
a, b = w / 2 + .3, 4.8; n.loft([[(-x, y, -z), (x, y, -z), (x, y, z), (-x, y, z)] for x, y, z in ((a, 9.6, b), (a - 1.3, 12.6, b - 1.3), (a - 4, 13.6, b - 4))], 'ardoise', close=True, cap1=True, maxe=2)
for x in (-6.6, 6.6): n.box(x, 11.0, 4.0, 1.7, 2.2, 1.4, 'pierre', .05, 1); fen(n, x, 11.0, 4.7, 1.0, 1.5, 'blanc', 2, 2); n.lathe(x, 12.1, 4.1, [(0, -.75), (1.05, -.75), (1.05, .75)], 'zinc', 14, rx=PI / 2, a0=PI / 2, a1=PI * 1.5)
n.box(0, 11.8, 3.2, 3.6, 5.4, 3.4, 'pierre', .08, 1, maxe=1.6); n.cyl(0, 12.6, 4.95, 1.15, .2, 'peint', 32, rx=PI / 2, col=BLANC); n.torus(0, 12.6, 5.0, 1.15, .14, 'laiton', 32, 8, rx=PI / 2); [n.box(math.sin(k * TAU / 12) * .92, 12.6 + math.cos(k * TAU / 12) * .92, 5.08, .07, .2, .04, 'gomme', 0, rz=-k * TAU / 12) for k in range(12)]; n.box(-.2, 12.75, 5.1, .1, .7, .04, 'gomme', .01, 1, rz=.95); n.box(.25, 12.95, 5.12, .08, .95, .04, 'gomme', .01, 1, rz=-.6)
n.box(0, 14.6, 3.2, 4.1, .35, 3.9, 'pierre', .08, 2); [n.cyl(x, 15.6, 3.2 + z, .2, 1.8, 'pierre', 12) for x in (-1.2, 1.2) for z in (-1.1, 1.1)]; n.box(0, 16.6, 3.2, 3.2, .25, 3.0, 'pierre', .06, 2); n.lathe(0, 16.7, 3.2, [(1.7, 0), (1.55, .7), (.9, 1.6), (.3, 2.3), (.12, 3.4), (0, 3.6)], 'ardoise', 20, angle=40); n.lathe(0, 14.95, 3.2, [(0, 1.1), (.3, 1.0), (.42, .5), (.62, .2), (.55, .2)], 'laiton', 16)
for i, c in enumerate((0x23408e, 0xffffff, 0xd0312d)): n.box(-.55 + i * .5, 7.6, 7.2, .5, 1.0, .04, 'toile', 0, col=C(c), rx=-.4)
n.tube([(-.85, 6.5, 6.4), (-.85, 8.4, 7.4)], .05, 'laiton', 6)
n = obj('socle'); n.box(0, .25, 0, 3.4, .5, 3.4, 'pierre', .08, 2); n.box(0, 1.2, 0, 2.6, 1.6, 2.6, 'pierre', .06, 2); n.box(0, 2.05, 0, 3.0, .25, 3.0, 'pierre', .08, 2); n.box(0, 1.2, 1.32, 1.6, .7, .06, 'laiton', .03, 1)
n = obj('grue', True)
for k in range(9):
    y = k * 1.25
    for a in (-1, 1):
        for b in (-1, 1): n.box(a * .5, y + .62, b * .5, .14, 1.26, .14, 'peint', .02, 1, col=JAUNE)
        n.box(a * .5, y + .62, 0, .07, 1.55, .07, 'peint', 0, col=JAUNE, rx=.68 * (1 if k % 2 else -1)); n.box(0, y + .62, a * .5, .07, 1.55, .07, 'peint', 0, col=JAUNE, rz=.68 * (1 if k % 2 else -1)); n.box(a * .5, y, 0, .08, .08, 1, 'peint', 0, col=JAUNE); n.box(0, y, a * .5, 1, .08, .08, 'peint', 0, col=JAUNE)
n.box(0, .15, 0, 2.6, .5, 2.6, 'pierre', .06, 1)
n = obj('fleche')
for i in range(11):
    x = -2 + i * 1.05; [n.box(x, 0, s * .32, 1.06, .1, .1, 'peint', 0, col=JAUNE) for s in (-1, 1)]; n.box(x, .6, 0, 1.06, .1, .1, 'peint', 0, col=JAUNE)
    for s in (-1, 1): n.box(x, .3, s * .16, .07, .82, .07, 'peint', 0, col=JAUNE, rx=-s * .5, rz=.6 * (1 if i % 2 else -1))
n.box(-2.6, .1, 0, 1.7, 1.2, 1.3, 'pierre', .08, 2); n.box(.6, -.5, .75, 1.0, 1.1, .9, 'peint', .08, 2, col=BLANC); n.box(.9, -.4, 1.0, .5, .6, .5, 'verre', .03, 1); n.box(0, 1.2, 0, .3, 1.6, .3, 'peint', .04, 1, col=JAUNE); [n.tube([(0, 1.95, 0), (x, .65, 0)], .025, 'fer', 4) for x in (6.5, -2.4)]
n = obj('pontfer', True)     # pont métallique du chantier
n.box(0, 1.1, 0, 7.2, .28, 3.4, 'fer', .04, 1)
for i in range(16): n.box(-3.4 + i * .453, 1.28, 0, .42, .1, 3.1, 'bois', .02, 1)
for s in (-1, 1):
    [n.box(0, y, s * 1.62, 7.2, .24, .2, 'peint', .03, 1, col=C(0xd9622a)) for y in (1.35, 3.05)]
    for i in range(7): x = -3.3 + i * 1.1; n.box(x, 2.2, s * 1.62, .16, 1.7, .16, 'peint', .02, 1, col=C(0xd9622a)); [n.cyl(x, y, s * 1.75, .05, .06, 'metal', 6, rx=PI / 2, b=0) for y in (1.35, 3.05)]
    for i in range(6): n.box(-2.75 + i * 1.1, 2.2, s * 1.62, .13, 1.95, .13, 'peint', .02, 1, col=C(0xd9622a), rz=.6 * (1 if i % 2 else -1))
for s in (-1, 1): n.box(s * 4.3, .55, 0, 1.6, 1.15, 3.9, 'pierre', .06, 1); n.plate(s * 5.1, 0, -1.7, [(0, 0), (s * 2.6, 0), (0, 1.1)] if s > 0 else [(0, 0), (0, 1.1), (-2.6, 0)], 3.4, 'pave', .02, 1)

# ---------- forêt ----------
def rondins(n, w, d, h, mat='rondin'):
    k = int(h / .44)
    for i in range(k):
        y = .3 + i * .44
        for s in (-1, 1): n.cyl(0, y, s * d / 2, .25, w + .9, mat, 10, rz=PI / 2, b=.04, col=(.85 + .15 * ((i * 7) % 3) / 2,) * 3); n.cyl(s * w / 2, y + .22, 0, .25, d + .9, mat, 10, rx=PI / 2, b=.04, col=(.85 + .15 * ((i * 5) % 3) / 2,) * 3)
n = obj('cabane', True); rondins(n, 6, 4.8, 3.7); n.box(0, .1, 0, 7, .35, 5.8, 'pierre', .08, 1)
for sx in (-1, 1): n.plate(sx * 3 - .15, 3.8, 0, [(-2.5, 0), (2.5, 0), (0, 2.4)], .3, 'rondin', 0, ry=PI / 2)
for s in (1, -1): n.box(0, 4.75, s * 1.65, 8.2, .22, 4.2, 'planche2', .04, 1, rx=s * .765, maxe=2); [n.box(0, 6.05 - i * .52, s * (.25 + i * .54) , 8.3, .1, .62, 'planche2', .03, 1, rx=s * .70, col=(.8 + .2 * (i % 2),) * 3) for i in range(6)]
n.box(-1.1, 1.8, 2.72, 1.5, 3.1, .14, 'boisp', .04, 1); n.ball(-.6, 1.8, 2.84, .07, .07, .07, 'laiton', 8, 6); fen(n, 1.5, 2.2, 2.66, 1.5, 1.4, 'bois', 2, 2, 'bois'); n.box(1.5, 1.2, 3.0, 1.8, .36, .4, 'bois', .04, 1); plantes_ = [n.ball(.8 + i * .28, 1.48, 3.0, .15, .16, .15, 'plante', 7, 5, col=FL[i % 6] if i % 2 else (.1, .3, .06)) for i in range(6)]
n.box(2.0, 5.6, -1.2, .9, 2.6, .9, 'pierre', .06, 1); n.box(2.0, 7.0, -1.2, 1.1, .2, 1.1, 'pierre', .04, 1); n.box(0, .2, 3.6, 4.6, .24, 1.8, 'bois', .04, 1); [n.cyl(s * 2.1, 1.9, 4.3, .13, 3.4, 'rondin', 8) for s in (-1, 1)]; n.box(0, 3.7, 3.7, 5.0, .16, 2.2, 'planche2', .03, 1, rx=.22)
n = obj('tour', True)
for a in (-1, 1):
    for b in (-1, 1): n.tube([(a * 2.3, 0, b * 2.3), (a * 1.6, 9.2, b * 1.6)], .2, 'rondin', 9); n.cyl(a * 1.7, 11.0, b * 1.7, .13, 3.2, 'rondin', 8)
for k in range(3):
    y = 1.0 + k * 2.8; q = 2.25 - y * .075; q2 = 2.25 - (y + 2.5) * .075
    for s in (-1, 1):
        for u in (-1, 1): n.tube([(-u * q, y, s * q), (u * q2, y + 2.5, s * q2)], .09, 'bois', 6); n.tube([(s * q, y, -u * q), (s * q2, y + 2.5, u * q2)], .09, 'bois', 6)
        n.box(0, y, s * q, 2 * q, .16, .16, 'bois', .02, 1); n.box(s * q, y, 0, .16, .16, 2 * q, 'bois', .02, 1)
[n.box(-2.2 + i * .49, 9.35, 0, .45, .16, 4.9, 'bois', .02, 1, col=(.85 + .15 * (i % 2),) * 3) for i in range(10)]
for s in (-1, 1): [n.box(0, 9.7 + i * .36, s * 2.2, 4.5, .28, .1, 'planche2', .02, 1) for i in range(3)]; [n.box(s * 2.2, 9.7 + i * .36, 0, .1, .28, 4.5, 'planche2', .02, 1) for i in range(3)]
n.lathe(0, 12.5, 0, [(3.9, 0), (3.8, .12), (2.0, 1.4), (.2, 2.6), (0, 2.65)], 'planche', 4, a0=PI / 4, a1=PI / 4 + TAU, angle=20); [n.box(-.35 * s, 4.7, 2.75 - 0, .1, 9.6, .12, 'bois', .02, 1, rx=-.075) for s in (-1, 1)]; [n.box(0, .4 + i * .5, 3.1 - i * .04, .7, .09, .1, 'bois', .02, 1) for i in range(19)]
n = obj('ruche')
[n.box(a * .55, .3, b * .55, .16, .6, .16, 'bois', .02, 1) for a in (-1, 1) for b in (-1, 1)]; n.box(0, .66, 0, 1.7, .14, 1.9, 'bois', .03, 1)
for k, c in enumerate((0xf6d35e, 0xfaf0d2, 0x8fc7cf)): n.box(0, 1.08 + k * .66, 0, 1.5, .62, 1.5, 'peint', .04, 1, col=C(c)); n.box(0, 1.12 + k * .66, .77, .6, .14, .08, 'bois', .03, 1)
n.box(0, .84, .78, 1.0, .1, .06, 'gomme', 0); n.box(0, 3.0, 0, 1.75, .2, 1.75, 'zinc', .05, 2); n.box(0, 3.15, 0, .5, .2, .4, 'pierre', .06, 2)
n = obj('tente', True)
for s in (-1, 1): n.loft([[(s * 3.0 * (1 - t) + 0, 3.6 * t - .25 * math.sin(PI * t) + .02, z) for t in [i / 8 for i in range(9)]] for z in (-2.8, -1.4, 0, 1.4, 2.8)], 'toile', col=C(0xe8dfc4)); n.loft([[(s * (3.0 * (1 - t) + .02), 3.6 * t - .25 * math.sin(PI * t) + .06, z) for t in [i / 8 for i in range(3)]] for z in (-2.8, 2.8)], 'toile', col=C(0xd97a35)); n.loft([[(s * (.35 + 2.65 * (1 - t) * u), 3.55 * t * (1 - .0 * u), 2.8 + .5 * (1 - u) * (1 - t)) for t in [i / 6 for i in range(7)]] for u in (0, .5, 1)], 'toile', col=C(0xf2ead2)); [n.tube([(s * 2.6, .5, z), (s * 4.2, .02, z * 1.25)], .025, 'corde', 4) for z in (-2.7, 0, 2.7)]
n.loft([[(-3.0 * (1 - t), 3.6 * t, -2.8), (3.0 * (1 - t), 3.6 * t, -2.8)] for t in (0, .5, 1)], 'toile', col=C(0xe8dfc4)); n.tube([(0, 3.65, -3.1), (0, 3.65, 3.1)], .07, 'bois', 6); [n.cyl(0, 1.8, z, .07, 3.6, 'bois', 6) for z in (-2.9, 2.95)]
n = obj('camera')            # piège photo (pivot au centre)
n.box(0, 0, 0, .95, 1.15, .6, 'peint', .12, 3, col=C(0x56663c)); n.box(0, .05, .32, .75, .9, .08, 'gomme', .05, 2); n.cyl(0, .2, .42, .2, .18, 'metal', 18, rx=PI / 2); n.cyl(0, .2, .5, .14, .06, 'verre', 16, rx=PI / 2); [n.ball(-.22 + i * .15, -.22, .37, .045, .045, .02, 'neon', 8, 5, col=C(0xffe9c0)) for i in range(4)]; n.ball(.28, .42, .37, .05, .05, .03, 'neon', 8, 5, col=C(0xff3524)); n.box(0, .64, .1, 1.1, .08, .85, 'peint', .03, 1, col=C(0x45532f))
n = obj('poteau'); n.cyl(0, 1.7, 0, .16, 3.4, 'rondin', 10)
n = obj('brouette'); n.plate(0, .6, -.75, [(-.7, 0), (.9, 0), (1.35, .85), (-1.1, .85)], 1.5, 'planche', .06, 2); [n.tube([(1.5, .4, s * .28), (.6, .6, s * .5), (-2.3, 1.05, s * .62)], .055, 'bois', 7) for s in (-1, 1)]; [n.tube([(-.7, .9, s * .55), (-.8, 0, s * .6)], .06, 'bois', 6) for s in (-1, 1)]
with n.push(1.55, .42, 0, ry=PI / 2): roue(n, .02, 0, 0, .42, .2)
[n.ball(-.7 + (i % 5) * .35, 1.42 + .1 * (i % 2), -.4 + (i // 5) * .3, .2, .16, .2, 'peint', 8, 6, col=C((0x8a5a34, 0xd99a30, 0x6b4a30)[i % 3])) for i in range(15)]
n = obj('buches')
for k in range(3): [(n.cyl(0, .42 + k * .72, (i - (3 - k) / 2 + 0) * .86, .42, 3.4, 'rondin', 14, rz=PI / 2, b=.03), [n.cyl(s * 1.71, .42 + k * .72, (i - (3 - k) / 2) * .86, .36, .02, 'peint', 14, rz=PI / 2, b=0, col=C(0xe2bd86)) for s in (-1, 1)]) for i in range(4 - k)]
[n.cyl(s * 1.2, .9, q * 1.9, .09, 1.9, 'bois', 6) for s in (-1, 1) for q in (-1, 1)]
n = obj('cabanearbre', True)
[n.box(-2.7 + i * .6, 0, 0, .56, .18, 5.8, 'bois', .03, 1, col=(.85 + .15 * (i % 2),) * 3) for i in range(10)]
with n.push(0, .1, -.4, sc=.62): 
    rondins(n, 5.4, 4.6, 3.6)
    for sx in (-1, 1): n.plate(sx * 2.7 - .15, 3.7, 0, [(-2.4, 0), (2.4, 0), (0, 2.2)], .3, 'rondin', 0, ry=PI / 2)
    for s in (1, -1): [n.box(0, 5.9 - i * .5, s * (.25 + i * .54), 7.4, .14, .68, 'planche', .03, 1, rx=s * .74) for i in range(6)]
    n.box(-1.0, 1.8, 2.6, 1.5, 3.0, .16, 'boisp', .04, 1); fen(n, 1.4, 2.2, 2.56, 1.5, 1.4, 'bois', 2, 2)
for s in (-1, 1): [n.cyl(-2.7 + i * .9, .7, s * 2.75 if s > 0 or True else 0, .06, 1.2, 'bois', 6) for i in range(7) if not (s > 0 and i in (5, 6))]; n.box(-.4 if s > 0 else 0, 1.28, s * 2.75, 4.6 if s > 0 else 5.5, .1, .12, 'bois', .02, 1)
[n.box(s * .38 + 2.3, -2.9, 2.95 + 0, .1, 6.2, .12, 'corde', .02, 1) for s in (-1, 1)]; [n.box(2.3, -5.6 + i * .62, 2.95, .9, .1, .2, 'bois', .02, 1) for i in range(10)]
n.tube([(-2.8, .1, -2.8), (-.9, -2.6, -.9)], .12, 'bois', 7); n.tube([(2.8, .1, -2.8), (.9, -2.6, -.9)], .12, 'bois', 7); n.tube([(-2.8, .1, 2.8), (-.9, -2.6, .9)], .12, 'bois', 7)
n = obj('dronea')            # drone-abeille
n.ball(0, 0, 0, .55, .48, .75, 'peint', 20, 14, col=C(0xf6b91f)); [n.torus(0, 0, z, q, .07, 'gomme', 24, 6, rx=PI / 2) for z, q in ((-.3, .48), (.05, .53), (.38, .46))]; [n.ball(s * .2, .1, .66, .13, .15, .08, 'neon', 12, 8, col=C(0xaaf0ff)) for s in (-1, 1)]
for a in (-1, 1):
    for b in (-1, 1): n.tube([(a * .3, .2, b * .3), (a * .85, .42, b * .75)], .05, 'metal', 6); n.cyl(a * .85, .5, b * .75, .1, .18, 'gomme', 10); n.torus(a * .85, .5, b * .75, .48, .035, 'peint', 24, 5, col=BLANC)
n = obj('helice'); n.box(0, 0, 0, .86, .02, .1, 'gomme', 0)
n = obj('tunnel', True)      # passage à faune
n.lathe(0, 0, 0, [(1.7, -2.6), (2.1, -2.6), (2.1, 2.6), (1.7, 2.6), (1.7, -2.6)], 'pierre', 20, rx=PI / 2, a0=PI / 2, a1=PI * 1.5, angle=30); [n.box(math.cos(PI * (i + .5) / 9) * 2.0, math.sin(PI * (i + .5) / 9) * 2.0, s * 2.62, .7, .62, .3, 'pierre', .06, 1, rz=PI * (i + .5) / 9 - PI / 2) for i in range(9) for s in (-1, 1)]
n = obj('mancheair'); n.cyl(0, 2.6, 0, .09, 5.2, 'peint', 10, col=BLANC)
m = obj('manche'); [m.lathe(0, 0, .3 + i * .42, [(.42 - i * .045, 0), (.375 - i * .045, .42)], 'toile', 16, rx=PI / 2, col=C(0xf0652a) if i % 2 == 0 else BLANC) for i in range(5)]
n = obj('thermometre'); n.box(0, 3.4, -.12, 1.7, 6.4, .2, 'bois', .1, 2); n.box(0, 3.4, -.0, 1.4, 6.1, .06, 'peint', .04, 1, col=BLANC); [n.box(.42, 1.6 + i * .42, .04, .3 if i % 2 else .5, .05, .02, 'gomme', 0) for i in range(11)]; [n.cyl(s * .6, .3, -.12, .1, 1.0, 'bois', 8) for s in (-1, 1)]; n.lathe(0, 1.1, .1, [(.2, 0), (.2, 4.9), (0, 5.1)], 'vitre', 14); n.ball(0, .95, .12, .36, .36, .25, 'neon', 16, 10, col=C(0xe0281f))

# ---------- mer ----------
n = obj('bulle', True)       # labo sous dôme (rayon 1, à agrandir)
n.lathe(0, 0, 0, [(1.12, 0), (1.1, .07), (1.03, .1), (0, .1)], 'metal', 40, angle=30); n.torus(0, .1, 0, 1.0, .03, 'metal', 40, 6)
for k in range(6): a = k * TAU / 6 + .52; n.tube([(math.sin(a) * math.cos(t), .1 + .98 * math.sin(t), math.cos(a) * math.cos(t)) for t in [PI / 2 * i / 10 for i in range(11)]], .016, 'metal', 5)
n.torus(0, .1 + .98 * math.sin(.7), 0, math.cos(.7), .013, 'metal', 36, 5); [n.ball(math.sin(k * TAU / 10) * 1.07, .09, math.cos(k * TAU / 10) * 1.07, .025, .018, .025, 'neon', 7, 5, col=C(0x9ff4ff)) for k in range(10)]
n = obj('sas'); n.cyl(0, 1.3, 0, 1.2, 4.4, 'metal', 24, rz=PI / 2, b=.08); [n.cyl(x, 1.3, 0, 1.34, .3, 'peint', 24, rz=PI / 2, b=.06, col=JAUNE) for x in (-1.6, 0, 1.6)]; [n.cyl(x, 1.4, 1.12, .42, .3, 'verre', 18, rx=PI / 2, b=.04) for x in (-.8, .8)]; [n.torus(x, 1.4, 1.26, .44, .07, 'peint', 18, 6, rx=PI / 2, col=JAUNE) for x in (-.8, .8)]
n = obj('plongeur')          # robot de ramassage
n.box(0, 0, 0, 2.3, 1.3, 3.0, 'peint', .35, 5, col=JAUNE); n.box(0, .55, -.2, 1.6, .5, 2.0, 'peint', .2, 4, col=BLANC); n.ball(0, .1, 1.3, .85, .7, .7, 'verre', 24, 16); n.torus(0, .1, 1.42, .78, .1, 'metal', 28, 8, rx=PI / 2); [n.ball(s * .9, -.35, 1.5, .18, .18, .1, 'neon', 12, 8, col=C(0xfff2c0)) for s in (-1, 1)]; [n.ball(s * .28, .16, 1.93, .13, .17, .05, 'neon', 12, 8, col=C(0x7ff4ff)) for s in (-1, 1)]
for s in (-1, 1): n.cyl(s * 1.5, .1, -.7, .5, 1.0, 'gomme', 20, rx=PI / 2, b=.1); n.torus(s * 1.5, .1, -.2, .5, .08, 'peint', 20, 6, rx=PI / 2, col=ROUGE); n.box(s * 1.2, .1, -.7, .4, .2, .5, 'metal', .04, 1); n.tube([(s * .7, -.6, .9), (s * .95, -1.1, 1.3), (s * .75, -1.2, 1.9)], .1, 'metal', 8, smooth=3); [n.box(s * .75 + q * .13, -1.2, 2.05, .08, .16, .4, 'metal', .03, 1, ry=q * .3) for q in (-1, 1)]; n.box(s * .75, -.85, -.2, .16, .16, 2.6, 'fer', .05, 2)
n.cyl(0, 1.1, -.9, .05, .8, 'metal', 6); n.ball(0, 1.55, -.9, .1, .1, .1, 'neon', 8, 6, col=C(0xff5a3c))
n = obj('sousmarin')         # drone sous-marin
n.lathe(0, 0, 0, [(0, -1.35), (.3, -1.25), (.55, -.8), (.6, 0), (.55, .75)], 'peint', 24, rx=PI / 2, col=JAUNE, angle=70); n.ball(0, 0, .75, .54, .54, .5, 'verre', 22, 14); n.torus(0, 0, .75, .55, .07, 'metal', 24, 6, rx=PI / 2)
for k in range(4): a = k * PI / 2; n.box(math.sin(a) * .55, math.cos(a) * .55, -1.1, .08, .6, .5, 'peint', .03, 1, col=ROUGE, rz=-a)
n.torus(0, 0, -1.45, .4, .06, 'metal', 20, 6, rx=PI / 2); [n.box(0, 0, -1.45, .7, .1, .04, 'metal', .01, 1, rz=a) for a in (0, PI / 2)]
n = obj('huitres')           # table d’élevage
[n.box(0, 1.0, z, 3.2, .1, .12, 'fer', .02, 1) for z in (-.7, 0, .7)]; [n.cyl(x, .5, z, .06, 1.0, 'fer', 8) for x in (-1.4, 1.4) for z in (-.7, .7)]
for i in range(10): x, z = -1.2 + (i % 5) * .6, -.4 + (i // 5) * .8; n.ball(x, 1.12, z, .27, .09, .22, 'peint', 11, 7, col=C((0xb9ad98, 0xd8cbb2, 0x9a9486)[i % 3]), ry=i); n.ball(x - .02, 1.26, z - .07, .26, .07, .21, 'peint', 11, 7, col=C(0xe9dfca), rx=-.5, ry=i * .2)
n = obj('coquille')
for i in range(9): a = (i - 4) * .27; n.tube([(0, .04, 0), (math.sin(a) * .3, .17, math.cos(a) * .3), (math.sin(a) * .55, .05, math.cos(a) * .55)], [.035, .075, .06], 'peint', 6, smooth=3, col=C(0xf4c9a8 if i % 2 else 0xfae4cf))
n = obj('epave', True)
with n.push(0, -.35, 0, rz=.16, rx=-.05): coque(n, 12, 5, 3.0, C(0x7a5a40), C(0x5b4430), 'bois'); n.box(0, 3.3, -2.8, 3.4, 2.2, 3.2, 'bois', .06, 1, maxe=1.4); fen(n, 0, 3.6, -1.2, 2.2, 1.0, 'bois', 2, 1); n.box(0, 4.5, -2.8, 3.9, .2, 3.8, 'planche2', .05, 1); n.tube([(0, 2, 1.4), (.15, 9.0, 1.2)], [.2, .11], 'rondin', 10); n.tube([(-2.2, 7.4, 1.3), (2.4, 7.0, 1.3)], .09, 'rondin', 8); [n.tube([(.1, 8.6, 1.2), (s * 2.3, 2.7, 1.2 + q)], .025, 'corde', 4) for s in (-1, 1) for q in (-1.4, 1.4)]
[n.ball(R.uniform(-2.6, 2.6), R.uniform(.3, 2.2), R.uniform(-5, 4.5), .3, .22, .3, 'plante', 8, 5, col=C((0xd86a5a, 0x5c9a4a, 0xe0b04a, 0x9a62b0)[i % 4])) for i in range(26)]
n = obj('regle')             # règle de marée
n.box(0, 4.2, 0, 1.0, 8.4, .22, 'peint', .06, 1, col=BLANC); [n.box(.18 if k % 2 else 0, .4 + k * .5, .125, .6 if k % 2 else .96, .24, .02, 'peint', 0, col=C(0xd0312d) if (k // 4) % 2 else C(0x1f5fa8)) for k in range(16)]; n.box(0, .2, -.1, 1.8, .5, 1.2, 'pierre', .08, 2)
n = obj('cabineplage')       # couleur = boisp
[n.box(-.88 + i * .22, 1.1, z, .2, 2.0, .1, 'boisp' if i % 2 else 'blanc', .02, 1) for i in range(9) for z in (-.9, .9)]; [n.box(s * .95, 1.1, -.8 + i * .2, .1, 2.0, .19, 'boisp' if i % 2 else 'blanc', .02, 1) for i in range(9) for s in (-1, 1)]; n.box(0, .95, .97, .7, 1.6, .06, 'boisp', .03, 1); n.box(0, .06, .1, 2.3, .14, 2.4, 'bois', .03, 1)
n.plate(0, 2.1, -.95, [(-1.0, 0), (1.0, 0), (0, .8)], 1.9, 'blanc', 0); [n.box(s * .58, 2.52, 0, 1.5, .1, 2.3, 'planche', .03, 1, rz=-s * .68) for s in (-1, 1)]
n = obj('etal', True)
n.box(0, .9, .2, 8.4, .2, 2.4, 'bois', .05, 2); n.box(0, .45, 1.3, 8.2, .9, .12, 'boisp', .03, 1); [n.box(-3.2 + i * 1.6, 1.12, .3, 1.4, .3, 1.7, 'bois', .04, 1) for i in range(5)]; [n.ball(-3.7 + i * .33, 1.32, .3 + .35 * (i % 3 - 1), .13, .1, .13, 'peint', 6, 5, col=C(0xeaf6fb)) for i in range(24)]
for i in range(10): x = -3.5 + (i // 2) * 1.6 + (i % 2) * .5; n.ball(x, 1.42, .3, .16, .14, .5, 'peint', 12, 8, col=C((0x8aa8bc, 0xe58f7f, 0xc6cfd4)[i % 3])); n.plate(x, 1.42, -.32, [(-.02, -.02), (.16, .14), (-.16, .14)], .03, 'peint', 0, rx=PI / 2, col=C((0x8aa8bc, 0xe58f7f, 0xc6cfd4)[i % 3]))
[n.cyl(s * 4.0, 1.9, z, .09, 3.8, 'bois', 8) for s in (-1, 1) for z in (-1.1, 1.3)]; store(n, 0, 4.3, -1.3, 8.8, 3.1, (C(0x1f7fc0), C(0xfff6ee)), .7)
n = obj('casier'); n.box(0, .06, 0, 1.5, .12, 1.0, 'bois', .03, 1); [n.torus(x, .1, 0, .5, .04, 'bois', 16, 5, rz=PI / 2, a0=PI / 2, a1=PI * 1.5) for x in (-.7, 0, .7)]; [n.tube([(-.72, .1 + .5 * math.sin(a), .5 * math.cos(a)), (.72, .1 + .5 * math.sin(a), .5 * math.cos(a))], .015, 'corde', 4) for a in [PI * i / 9 for i in range(10)]]

# ---------- petites plantes et objets répétés ----------
def brins(n, k, h, w, e, col, r, mat='plante'):
    for i in range(k):
        a = i * 2.4; q = r.uniform(.6, 1); b = r.uniform(.4, 1) * e; P_ = [(math.sin(a) * b * t * t + math.sin(a) * .04, h * q * (t - .18 * t ** 3), math.cos(a) * b * t * t + math.cos(a) * .04) for t in (0, .35, .7, 1)]; tx, tz = math.cos(a), -math.sin(a)
        n.loft([[(x - tx * w * u, y, z - tz * w * u), (x, y + .01, z + .0), (x + tx * w * u, y, z + tz * w * u)] for (x, y, z), u in zip(P_, (.7, 1, .7, .06))], mat, col=tuple(c * r.uniform(.8, 1.15) for c in col), angle=80)
r = random.Random(12)
n = obj('riz'); brins(n, 11, 1.25, .045, .5, (.30, .46, .10), r)
for i in range(4): a = i * 1.6; [n.ball(math.sin(a) * (.12 + j * .055), 1.12 - j * j * .012, math.cos(a) * (.12 + j * .055), .035, .055, .035, 'plante', 5, 4, col=(.85, .62, .20)) for j in range(5)]
n = obj('fleur'); n.tube([(0, 0, 0), (.03, .35, 0), (0, .7, .02)], .02, 'plante', 5, col=(.10, .30, .06)); brins(n, 4, .4, .05, .28, (.12, .34, .07), r)
for i in range(7): a = i * TAU / 7; n.ball(math.sin(a) * .15, .73, math.cos(a) * .15 + .02, .06, .025, .13, 'petale', 7, 5, ry=a)
n.ball(0, .745, .02, .075, .05, .075, 'plante', 8, 5, col=(.95, .66, .10))
n = obj('pousse'); n.tube([(0, 0, 0), (.02, .3, 0), (0, .5, 0)], .02, 'plante', 5, col=(.24, .46, .10)); [n.ball(math.sin(a) * .14, .5 + y, math.cos(a) * .14, .07, .02, .15, 'plante', 7, 5, col=(.20, .48, .08), ry=a, rx=-.3) for a, y in ((0, 0), (PI, 0), (PI / 2, .1), (-PI / 2, .1))]
n = obj('laminaire')
for k in range(3):
    a = k * 2.2; x0, z0 = math.sin(a) * .3, math.cos(a) * .3; S_ = 12; n.loft([[(x0 + .35 * math.sin(t * 5 + k * 2) * t + u * .26 * (1 - t * .75) * math.cos(a + t), t * (1 - .1 * k), z0 + .25 * math.cos(t * 4 + k) * t + u * .26 * (1 - t * .75) * math.sin(a + t) + (.05 if u == 0 else 0)) for u in (-1, 0, 1)] for t in [i / S_ for i in range(S_ + 1)]], 'algue', col=(1 - .15 * k,) * 3, angle=80)
n = obj('zostere'); brins(n, 9, 1.5, .05, .3, (.24, .46, .12), r, 'algue2')
n = obj('pomme'); n.lathe(0, 0, 0, [(0, .06), (.12, 0), (.27, .12), (.32, .3), (.26, .48), (.12, .52), (0, .44)], 'fruit', 14, angle=80); n.tube([(0, .44, 0), (.03, .64, 0)], .018, 'bois', 5); n.ball(.1, .6, 0, .1, .015, .05, 'plante', 7, 4, col=(.2, .45, .08))
n = obj('panier'); n.lathe(0, 0, 0, [(0, 0), (.62, 0), (.66, .08), (.8, .62), (.86, .66), (.86, .76), (.76, .76), (.62, .2), (0, .16)], 'paille', 20, angle=35); [n.torus(0, .14 + i * .13, 0, .67 + i * .035, .035, 'paille', 20, 5, col=(.8, .8, .8)) for i in range(4)]; n.torus(0, .72, 0, .74, .045, 'paille', 20, 6, rx=PI / 2, a0=PI / 2, a1=PI * 1.5)
n = obj('sac'); n.lathe(0, 0, 0, [(0, 0), (.42, .02), (.5, .25), (.42, .6), (.16, .8), (.2, .95), (.1, .92)], 'gomme', 12, angle=80); n.torus(0, .8, 0, .15, .03, 'peint', 10, 5, col=JAUNE)
n = obj('bouteille'); n.lathe(0, 0, 0, [(0, 0), (.18, .01), (.2, .08), (.18, .3), (.2, .55), (.17, .72), (.07, .88), (.07, .96)], 'vitre', 12, angle=60); n.cyl(0, 1.0, 0, .09, .1, 'boisp', 10); n.lathe(0, 0, 0, [(.205, .2), (.205, .46)], 'boisp', 12)

for q in OUT: bake_ao(q, 22, 3.2 if q.name in BIG else 1.0, 1.0, .36, skip=('verre', 'vitre', 'neon', 'gyro'), ground=q.name not in ('gyrophare', 'chien', 'chienpatte', 'camera', 'helice', 'dronea', 'plongeur', 'sousmarin', 'fleche', 'manche', 'flotteur', 'bouee', 'cabanearbre', 'doverre'))
write_glb(sys.argv[1], OUT)
