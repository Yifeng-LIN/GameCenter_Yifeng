"""Modèles du Carrefour des jeux (Le Jeu du 95) : mur d’escalade, drone, fusée, dirigeable, sous-marin, tracteur, salle de classe.
Même chaîne que tools/jeu95/foire.py. python3 tools/jeu95/carrefour.py game/assets/jeu95/carrefour.glb   (1,6 unité par mètre)"""
import sys, os, math, random
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'monde'))
from lib import *
import lib
lib.TEXTURED = {'enduit', 'pierre', 'ardoise', 'bois', 'planche', 'planche2', 'rondin', 'paille', 'roche'}
OUT = []; PI = math.pi; BIG = set(); FREE = set(); C = srgb; rd = random.Random(5)
def obj(name, big=False, free=True):
    n = Node(name); OUT.append(n)
    if big: BIG.add(name)
    if free: FREE.add(name)
    return n
BLANC, ROUGE, BLEU, JAUNE, VERT, ORANGE, NOIR, GRIS, ROSE, VIOLET, TURQ, NUIT = map(C, (0xf4f3ee, 0xd42a2a, 0x2a6fd0, 0xf6bd22, 0x3fa04c, 0xf07a22, 0x20242a, 0x9aa5ae, 0xff8fb8, 0x8a5be0, 0x22b3b0, 0x1d3f73))
FAN = [ROUGE, JAUNE, BLEU, VERT, ORANGE, VIOLET]
def etoile(r, q=.47): return [(math.sin(k * PI / 5) * (r if k % 2 == 0 else r * q), math.cos(k * PI / 5) * (r if k % 2 == 0 else r * q)) for k in range(10)]
# ---------- mur d’escalade : un étage de 8 ; la face regarde +z, à z = 0 ----------
for nom, c1, c2 in (('grimpea', C(0xe8dcc4), C(0xd7c39c)), ('grimpeb', C(0x3b7fc4), C(0x2f6cad))):
    n = obj(nom, True); L = [-4.6, -1.7, 1.4, 4.6]; H = [0, 2.7, 5.4, 8]
    z = lambda i, j: 0 if j in (0, 3) or i in (0, 3) else rd.uniform(.05, .5)
    G = [[(L[i] + (0 if i in (0, 3) else rd.uniform(-.5, .5)), H[j] + (0 if j in (0, 3) else rd.uniform(-.5, .5)), z(i, j)) for j in range(4)] for i in range(4)]
    for i in range(3):
        for j in range(3):                        # facettes, comme un vrai mur
            a, b, c, d = G[i][j], G[i + 1][j], G[i + 1][j + 1], G[i][j + 1]
            for T in ((a, b, c), (a, c, d)): n.loft([[(p[0], p[1], p[2]) for p in T], [(p[0], p[1], -.5) for p in T]][::-1], 'peint', close=True, cap0=True, cap1=True, col=c1 if (i + j) % 2 else c2, angle=1)
    for s in (-1, 1): n.box(s * 4.75, 4, -.2, .34, 8, .9, 'peint', .06, 1, col=NUIT); n.tube([(s * 2.6, 1, -2.7), (s * 4.2, 1, -.5)], .16, 'metal', 7); n.tube([(s * 2.6, 6, -2.7), (s * 4.2, 6, -.5)], .16, 'metal', 7)
    for k in range(26):                           # prises
        x, y = rd.uniform(-4.1, 4.1), .35 + 7.4 * (k + rd.random()) / 26; r = rd.uniform(.16, .3); c = FAN[rd.randrange(6)]
        n.ball(x, y, .42, r * rd.uniform(1, 1.7), r, .24, 'peint', 9, 6, col=c)
n = obj('clochemur'); n.tube([(-.9, 0, 0), (-.9, 2.4, 0), (.9, 2.4, 0), (.9, 0, 0)], .1, 'metal', 8); n.lathe(0, 1.2, 0, [(.62, 0), (.5, .25), (.36, .7), (.16, .95), (0, 1.0)], 'laiton', 20); n.ball(0, 1.12, 0, .14, .14, .14, 'metal', 8, 6)
# ---------- aire d’envol et affiche ----------
n = obj('aire', True, False); n.cyl(0, .16, 0, 6.6, .5, 'peint', 44, b=.1, col=C(0x4a5560)); n.torus(0, .42, 0, 5.7, .12, 'peint', 44, 5, col=JAUNE); [n.box(x, .43, 0, .7, .05, 4.6, 'peint', .01, 1, col=BLANC) for x in (-1.6, 1.6)]; n.box(0, .43, 0, 2.6, .05, .7, 'peint', .01, 1, col=BLANC); [n.ball(math.sin(TAU * i / 12) * 6.25, .45, math.cos(TAU * i / 12) * 6.25, .2, .16, .2, 'lueur', 8, 5) for i in range(12)]
n = obj('affiche', True, False); [n.cyl(s * 3.6, 3.1, 0, .16, 6.4, 'blanc', 9) for s in (-1, 1)]; n.box(0, 4.55, 0, 7.6, 4.9, .3, 'peint', .1, 2, col=NUIT); [n.ball(-3.5 + i, 7.15, .05, .15, .15, .15, 'lueur', 8, 6) for i in range(8)]; [n.box(s * 3.6, .2, 0, 1, .4, 1.2, 'pierre', .06, 1) for s in (-1, 1)]
# ---------- drone à deux places (origine au sol, avant = +z) ----------
n = obj('drone95')
n.loft([[(-w, y0, z), (-w * 1.05, (y0 + y1) / 2, z), (-w * .8, y1, z), (w * .8, y1, z), (w * 1.05, (y0 + y1) / 2, z), (w, y0, z)] for z, w, y0, y1 in ((-2.7, .5, 1.5, 2.0), (-2.2, 1.3, 1.15, 2.35), (0, 1.75, .95, 2.05), (1.8, 1.45, 1.05, 2.0), (2.8, .6, 1.35, 1.8))], 'carros', close=True, cap0=True, cap1=True, angle=55)
n.box(0, 1.98, -.35, 2.7, .3, 1.5, 'gomme', .12, 3); n.box(0, 2.75, -1.2, 2.7, 1.5, .4, 'gomme', .16, 3); n.box(0, 2.35, 1.75, 2.0, .5, .12, 'vitre', .04, 2, rx=-.6); n.tube([(-1.1, 2.0, .9), (-1.0, 2.6, .8), (1.0, 2.6, .8), (1.1, 2.0, .9)], .08, 'metal', 8, smooth=3)
for sx in (-1, 1):
    n.tube([(sx * 1.2, .9, -1.7), (sx * 1.7, .12, -1.9), (sx * 1.7, .1, 1.9), (sx * 1.2, .9, 1.6)], .11, 'metal', 8, smooth=3)
    for sz in (-1, 1):
        n.tube([(sx * 1.2, 1.6, sz * 1.2), (sx * 3.6, 2.5, sz * 3.2)], [.26, .17], 'peint', 9, col=BLANC); n.cyl(sx * 3.6, 2.7, sz * 3.2, .36, .7, 'metal', 14); n.torus(sx * 3.6, 2.85, sz * 3.2, 2.25, .11, 'peint', 36, 7, col=JAUNE if sz > 0 else NUIT)
        for k in range(3): a = TAU * k / 3 + .5; n.tube([(sx * 3.6, 2.6, sz * 3.2), (sx * 3.6 + math.sin(a) * 2.25, 2.85, sz * 3.2 + math.cos(a) * 2.25)], .05, 'metal', 5)
    n.ball(sx * .7, 1.5, 2.55, .24, .2, .2, 'lueur', 10, 7)
n.ball(0, .95, 1.2, .4, .4, .4, 'metal', 14, 10); n.ball(0, .9, 1.5, .2, .2, .16, 'vitre2', 10, 7)
n = obj('helice95'); [n.box(math.cos(a) * 1.0, 0, -math.sin(a) * 1.0, 2.0, .05, .3, 'peint', .02, 1, ry=a, rx=.16, col=NOIR) for a in (0, PI)]; n.cyl(0, .05, 0, .16, .24, 'metal', 10)
# ---------- fusée (deux places tout en haut, sous une bulle ouverte) ----------
n = obj('fusee95', True)
n.lathe(0, 0, 0, [(1.1, 1.7), (1.9, 2.4), (2.35, 4.5), (2.4, 8), (2.15, 10.5), (1.75, 11.6), (1.65, 11.7), (1.6, 10.7), (0, 10.6)], 'carros', 36); n.lathe(0, 0, 0, [(1.35, .5), (1.1, 1.1), (.8, 1.75), (0, 1.8)], 'metal', 24, inside=True); n.lathe(0, 0, 0, [(1.4, .5), (1.2, 1.1), (1.0, 1.9)], 'metal', 24)
for y, r in ((4.4, 2.38), (9.4, 2.32)): n.torus(0, y, 0, r, .14, 'peint', 36, 7, col=ROUGE)
for i in range(4):
    with n.push(0, 0, 0, ry=TAU * i / 4 + PI / 4): n.plate(0, 0, 0, [(2.0, 5.4), (4.3, 2.4), (4.3, .1), (3.6, .1), (2.2, 2.2), (1.6, 2.4)], .3, 'peint', .07, 2, col=ROUGE)
for a in (0, PI): n.lathe(math.sin(a) * 2.3, 7, math.cos(a) * 2.3, [(.85, -.1), (.9, .1), (.72, .2), (.66, .05)], 'metal', 24, rx=PI / 2, ry=a) if a == 0 else None
n.ball(0, 7, 2.3, .7, .7, .16, 'vitre2', 18, 10); n.box(0, 10.95, -.1, 2.5, .3, 1.3, 'gomme', .1, 3); n.box(0, 11.8, -.95, 2.5, 1.7, .36, 'gomme', .14, 3); n.tube([(-1.55, 11.6, -.6), (-1.3, 14.4, -.9), (0, 15.4, -1.0), (1.3, 14.4, -.9), (1.55, 11.6, -.6)], .12, 'peint', 9, smooth=4, col=ROUGE); n.lathe(0, 15.3, -1, [(.4, 0), (.28, .7), (0, 1.9)], 'peint', 14, col=ROUGE)
n = obj('rampe95', True, False); n.cyl(0, .2, 0, 5.4, .5, 'peint', 36, b=.1, col=C(0x4a5560)); [n.box(math.sin(TAU * i / 4) * 3.4, .6, math.cos(TAU * i / 4) * 3.4, .9, .7, .9, 'metal', .1, 1) for i in range(4)]
for k in range(6): n.tube([(-4.6, k * 2.2, -1), (-4.6, k * 2.2 + 2.2, 1)], .08, 'peint', 5, col=ROUGE); n.tube([(-4.6, k * 2.2, 1), (-4.6, k * 2.2 + 2.2, -1)], .08, 'peint', 5, col=ROUGE)
[n.cyl(-4.6, 6.6, s, .16, 13.2, 'peint', 7, col=ROUGE) for s in (-1, 1)]; n.box(-3.3, 10.6, 0, 2.4, .2, 1.6, 'metal', .04, 1)
# ---------- dirigeable (origine au sol sous la nacelle, avant = +z) ----------
n = obj('dirigeable', True); PR = [(0, -13), (1.3, -12.4), (2.9, -10.2), (4.2, -6.5), (4.8, -1.5), (4.6, 4), (3.7, 8.4), (2.3, 11.2), (.9, 12.7), (0, 13)]
for i in range(16): a = TAU * i / 16; n.lathe(0, 10.2, 0, PR, 'gonfle', 3, a0=a, a1=a + TAU / 16, rx=PI / 2, col=C(0xf3e6c8) if i % 2 else C(0xc8503c), angle=80)
for a in (0, PI / 2, PI, 3 * PI / 2):
    with n.push(0, 10.2, 0, rz=a): n.plate(-.12, 0, 0, [(-z, y) for z, y in ((-7.5, 3.8), (-10.6, 6.4), (-13.4, 6.2), (-12.6, 1.4))], .24, 'peint', .06, 2, ry=PI / 2, col=C(0xc8503c))
n.loft([[(-w, y0, z), (-w, y1, z), (w, y1, z), (w, y0, z)] for z, w, y0, y1 in ((-3.6, .7, 1.0, 1.9), (-3, 1.3, .55, 1.9), (2.4, 1.3, .55, 1.9), (3.5, .6, 1.0, 1.9))], 'bois', close=True, cap0=True, cap1=False); n.box(0, 1.0, 0, 2.3, .14, 5.4, 'planche', .02, 1); n.box(0, 1.55, -.2, 2.3, .26, 1.2, 'gomme', .1, 2)
[n.tube([(s * 1.3, 1.9, z), (s * 2.4, 6.3, z * 1.6)], .05, 'corde', 5) for s in (-1, 1) for z in (-2.8, 0, 2.4)]; [n.tube([(s * 1.3, 1.9, -3), (s * 1.3, 1.9, 2.4)], .08, 'laiton', 6) for s in (-1, 1)]; n.cyl(0, 1.7, -3.9, .3, 1.1, 'laiton', 12, rx=PI / 2)
# ---------- montgolfière (origine au sol, panier de 3 de large) ----------
n = obj('ballon95', True)
for i in range(20): a = TAU * i / 20; n.lathe(0, 0, 0, [(1.3, 6.4), (3.2, 8.6), (6.0, 12.6), (7.4, 17), (6.9, 21), (4.6, 24.2), (1.9, 25.6), (0, 25.9)], 'gonfle', 3, a0=a, a1=a + TAU / 20, col=(FAN[(i // 2) % 5] if i % 2 else BLANC), angle=80)
n.lathe(0, 6.4, 0, [(1.3, 0), (1.6, .5)], 'peint', 20, col=NOIR, inside=True); n.torus(0, 6.4, 0, 1.32, .08, 'metal', 24, 6)
for s in (-1, 1): n.box(s * 1.5, .95, 0, .24, 1.7, 3.2, 'paille', .1, 2); n.box(0, .95, s * 1.5, 3.2, 1.7, .24, 'paille', .1, 2); n.tube([(s * 1.5, 1.85, -1.5), (s * 1.5, 1.85, 1.5)], .13, 'gomme', 8); n.tube([(-1.5, 1.85, s * 1.5), (1.5, 1.85, s * 1.5)], .13, 'gomme', 8); [n.tube([(s * 1.4, 1.8, k * 1.4), (s * 1.0, 6.4, k * 1.0)], .05, 'corde', 5) for k in (-1, 1)]
n.box(0, .16, 0, 3.0, .24, 3.0, 'planche', .04, 1); n.cyl(0, 5.2, 0, .32, .7, 'metal', 14); n.tube([(-1.1, 5.2, -1.1), (0, 5.0, 0), (1.1, 5.2, 1.1)], .05, 'metal', 6)
# ---------- sous-marin (deux places dans le kiosque ouvert) et son bassin ----------
n = obj('sousmarin', True); n.lathe(0, 0, 0, [(0, -4.6), (.7, -4.4), (1.5, -3.2), (1.95, -1), (1.95, 1.4), (1.6, 3), (.9, 4), (0, 4.25)], 'carros', 30, rx=PI / 2)
n.lathe(0, 1.4, -.2, [(1.75, 0), (1.7, 1.0), (1.8, 1.1), (1.6, 1.16), (1.55, .3), (0, .3)], 'carros', 28); n.torus(0, 2.5, -.2, 1.72, .1, 'laiton', 28, 7); n.box(0, 1.85, -.3, 2.4, .26, 1.1, 'gomme', .1, 2)
for s in (-1, 1): [(n.torus(s * 1.86, .1, z, .48, .12, 'laiton', 20, 7, rz=PI / 2), n.ball(s * 1.82, .1, z, .12, .42, .42, 'vitre2', 14, 9)) for z in (-1.3, .2, 1.7)]; n.plate(s * 1.5, 0, -3.6, [(0, -.7), (1.7, -.9), (1.7, .1), (0, .7)] if s > 0 else [(0, -.7), (-1.7, -.9), (-1.7, .1), (0, .7)], .14, 'peint', .05, 1, rx=PI / 2, col=ROUGE)
n.plate(-.07, 1.2, -3.4, [(.9, 0), (1.3, 1.6), (.2, 1.6), (-.8, 0)], .16, 'peint', .05, 1, ry=PI / 2, col=ROUGE); n.tube([(1.2, 2.2, -1.2), (1.2, 4.7, -1.2), (1.2, 4.9, -.7)], .13, 'laiton', 9, smooth=3); n.ball(0, .2, 4.0, .5, .5, .3, 'lueur', 14, 9)
[n.box(math.cos(TAU * k / 3) * .55, math.sin(TAU * k / 3) * .55, -4.85, 1.0, .34, .08, 'laiton', .03, 1, rz=TAU * k / 3, rx=.3) for k in range(3)]
n = obj('bassin', True, False); n.lathe(0, 0, 0, [(8.0, -.6), (8.0, 1.5), (7.7, 1.75), (7.0, 1.75), (6.8, 1.5), (6.8, .0)], 'pierre', 44); n.torus(0, 1.78, 0, 7.35, .2, 'peint', 44, 7, col=TURQ); n.lathe(0, .02, 0, [(6.9, 0), (0, 0)], 'peint', 40, inside=True, col=C(0x0c4a63)); [n.box(0, .25 + k * .42, 8.7 - k * .5, 3.6, .42, .6, 'bois', .04, 1) for k in range(3)]
[n.ball(math.sin(a) * 7.4, 2.05, math.cos(a) * 7.4, .34, .5, .34, 'peint', 10, 8, col=FAN[i % 6]) for i, a in enumerate(TAU * k / 10 + .31 for k in range(10))]
# ---------- tracteur (roues à part) ----------
n = obj('tracteur95')
n.loft([[(-w, y0, z), (-w, y1, z), (-w * .7, y1 + .25, z), (w * .7, y1 + .25, z), (w, y1, z), (w, y0, z)] for z, w, y0, y1 in ((.3, .85, 1.5, 2.9), (2.9, .8, 1.5, 2.8), (3.3, .6, 1.6, 2.5))], 'carros', close=True, cap0=True, cap1=True, angle=50); n.box(0, 1.55, -.6, 1.5, .7, 3.4, 'fer', .1, 2); n.box(0, 2.35, 3.36, .95, .9, .1, 'gomme', .03, 1); [n.ball(s * .55, 2.75, 3.25, .22, .22, .14, 'lueur', 10, 7) for s in (-1, 1)]
for s in (-1, 1): n.lathe(s * 1.95, 1.75, -1.3, [(2.0, -.5), (2.12, -.45), (2.12, .45), (2.0, .5)], 'carros', 20, rz=PI / 2, a0=PI * .55, a1=PI * 1.45 + .5, angle=40); n.box(s * 1.3, 1.6, .2, .8, .12, 1.0, 'metal', .03, 1); n.tube([(s * 1.45, 2.2, -2.3), (s * 1.45, 6.2, -2.2)], .1, 'metal', 8); n.tube([(s * 1.45, 2.6, .2), (s * 1.45, 6.2, .1)], .1, 'metal', 8)
n.box(0, 6.3, -1.05, 3.4, .22, 3.1, 'carros', .1, 3); n.box(0, 2.45, -1.5, 2.5, .3, 1.2, 'gomme', .1, 3); n.box(0, 3.2, -2.2, 2.5, 1.3, .3, 'gomme', .12, 3); n.tube([(0, 2.7, .3), (0, 3.5, -.2)], .07, 'metal', 7); n.torus(0, 3.52, -.25, .5, .07, 'gomme', 20, 7, rx=-.6); n.tube([(.5, 3.0, 1.7), (.5, 4.9, 1.7), (.5, 5.1, 1.5)], .11, 'metal', 8, smooth=2); n.box(0, 1.9, -3.3, .3, .2, 1.0, 'metal', .03, 1)
def roue(nom, R, w, c):
    n = obj(nom); n.torus(0, 0, 0, R - .32, .34, 'gomme', 30, 9, rz=PI / 2); n.cyl(0, 0, 0, R - .4, w * .6, 'peint', 24, rz=PI / 2, col=c); n.cyl(0, 0, 0, .3, w, 'metal', 12, rz=PI / 2)
    for k in range(18): a = TAU * k / 18; [n.box(s * w * .24, math.cos(a) * (R - .02), math.sin(a) * (R - .02), w * .52, .16, .2, 'gomme', .03, 1, rx=a, ry=s * .5) for s in (-1, 1)]
roue('rouetg', 1.75, 1.0, JAUNE); roue('rouetp', 1.05, .7, JAUNE)
# ---------- salle de classe ----------
n = obj('livre95')                                # grand livre ouvert et son étoile : le signe de l’école des jeux
for s in (-1, 1):
    n.loft([[(s * x, y - .32 + .55 * math.sin(min(1, x / 1.3) * PI * .5) - .22 * x / 3, z) for z, y in ((-1.9, 0), (1.9, 0), (1.9, .5), (-1.9, .5))] for x in (.02, .5, 1.1, 1.9, 2.8)], 'peint', close=True, cap0=True, cap1=True, col=BLANC); n.box(s * 1.55, -.42, 0, 3.1, .2, 4.2, 'peint', .08, 2, col=BLEU, rz=0)
    [n.box(s * 1.75, .62 - .02 * k, -1.2 + k * .55, 1.5, .05, .14, 'peint', .01, 1, col=[ROUGE, BLEU, VERT, ORANGE, VIOLET][k], rz=-s * .1) for k in range(5)]
n.plate(0, 2.6, -.18, etoile(1.25), .36, 'etoile', .14, 3)
n = obj('pupitre'); n.box(0, 1.35, 0, 2.6, .14, 1.4, 'planche', .04, 2); [n.tube([(s * 1.15, 0, k * .55), (s * 1.15, 1.3, k * .55)], .06, 'peint', 7, col=TURQ) for s in (-1, 1) for k in (-1, 1)]; n.box(0, .8, -1.45, 2.2, .12, .8, 'planche', .04, 2); n.box(0, 1.5, -1.85, 2.2, .6, .1, 'planche', .04, 2); [n.tube([(s * .95, 0, z), (s * .95, h, z)], .05, 'peint', 6, col=TURQ) for s in (-1, 1) for z, h in ((-1.1, .8), (-1.85, 1.6))]; n.box(-.6, 1.46, .1, .7, .1, .95, 'peint', .02, 1, col=ROUGE, ry=.2); n.box(.5, 1.45, 0, .75, .06, .55, 'peint', .01, 1, col=BLANC, ry=-.15); [n.cyl(1.05, 1.62, -.3 + k * .1, .04, .5, 'peint', 6, col=FAN[k]) for k in range(3)]
n = obj('portail95', True)                        # la porte des jeux d’étude, au milieu du tableau
P_ = [(-3.1, 0, 0), (-3.1, 4.2, 0), (-2.2, 6.4, 0), (0, 7.3, 0), (2.2, 6.4, 0), (3.1, 4.2, 0), (3.1, 0, 0)]; S_, _ = spline(P_, 5); n.tube(S_, .42, 'peint', 12, col=JAUNE); n.tube([(x * 1.14, y * 1.06, -.1) for x, y, z in S_], .2, 'lueur', 8)
[n.plate(math.sin(a) * 4.5, 4.1 + math.cos(a) * 4.5, 0, etoile(.5), .2, 'etoile', .06, 2) for a in (-.9, -.45, .45, .9)]
n = obj('etagere'); n.box(0, 2.2, 0, 4.2, .12, 1.0, 'planche', .02, 1); n.box(0, .9, 0, 4.2, .12, 1.0, 'planche', .02, 1); n.box(0, 3.5, 0, 4.4, .14, 1.1, 'planche', .02, 1); [n.box(s * 2.1, 1.75, 0, .12, 3.5, 1.0, 'planche', .02, 1) for s in (-1, 1)]; n.box(0, 1.75, -.47, 4.2, 3.4, .06, 'planche2', .01, 1)
for y in (.96, 2.26): [n.box(-1.85 + i * .27, y + .42 + .05 * (i * 7 % 3), 0, .22, .8 + .1 * (i * 7 % 3), .7, 'peint', .02, 1, col=FAN[(i * 5 + int(y)) % 6]) for i in range(14)]
n.ball(0, 4.3, 0, .62, .62, .62, 'peint', 20, 14, col=BLEU); n.cyl(0, 3.65, 0, .34, .16, 'laiton', 14); [n.ball(math.sin(a) * .5, 4.35 + .2 * k, math.cos(a) * .5, .2, .16, .2, 'peint', 9, 6, col=VERT) for k, a in enumerate((.3, 1.7, 3.6))]
for q in OUT: bake_ao(q, 14, 3.2 if q.name in BIG else 1.1, 1.0, .45, skip=('lueur', 'tissu2'), ground=q.name not in FREE)
write_glb(sys.argv[1], OUT)
