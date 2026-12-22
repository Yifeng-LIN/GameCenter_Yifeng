"""Modèles des fêtes foraines du Jeu du 95 : tour de tyrolienne, grande roue, catapulte, tour de chute, trampoline, stands.
Même chaîne que tools/vacances/parc.py. python3 tools/jeu95/foire.py game/assets/jeu95/foire.glb   (1,6 unité par mètre)"""
import sys, os, math
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'monde'))
from lib import *
import lib
lib.TEXTURED = {'enduit', 'pierre', 'ardoise', 'bois', 'planche', 'planche2', 'rondin', 'paille', 'roche'}
OUT = []; PI = math.pi; BIG = set(); FREE = set(); C = srgb
def obj(name, big=False, free=True):
    n = Node(name); OUT.append(n)
    if big: BIG.add(name)
    if free: FREE.add(name)
    return n
BLANC, ROUGE, BLEU, JAUNE, VERT, ORANGE, NOIR, GRIS, ROSE, VIOLET, TURQ, NUIT = map(C, (0xf4f3ee, 0xd42a2a, 0x2a6fd0, 0xf6bd22, 0x3fa04c, 0xf07a22, 0x20242a, 0x9aa5ae, 0xff8fb8, 0x8a5be0, 0x22b3b0, 0x1d3f73))
FAN = [ROUGE, JAUNE, BLEU, VERT, ORANGE, VIOLET]
def etoile(r, q=.47): return [(math.sin(k * PI / 5) * (r if k % 2 == 0 else r * q), math.cos(k * PI / 5) * (r if k % 2 == 0 else r * q)) for k in range(10)]
def treillis(n, a, h, r, col, croix=1):
    """tronçon carré de côté 2a, hauteur h : montants, cadre et diagonales"""
    for x, z in ((1, 1), (1, -1), (-1, -1), (-1, 1)): n.cyl(x * a, h / 2, z * a, r, h, 'peint', 8, col=col, b=0)
    P = [(a, a), (a, -a), (-a, -a), (-a, a)]
    for i in range(4):
        (x, z), (X, Z) = P[i], P[(i + 1) % 4]; n.tube([(x, 0, z), (X, 0, Z)], r * .62, 'peint', 5, col=col, cap=False)
        for k in range(croix): y0, y1 = h * k / croix, h * (k + 1) / croix; n.tube([(x, y0, z), (X, y1, Z)], r * .5, 'peint', 5, col=col, cap=False); n.tube([(X, y0, Z), (x, y1, z)], r * .5, 'peint', 5, col=col, cap=False)
# ---------- tour de tyrolienne ----------
for nom, c in (('trongon', C(0xc9322b)), ('trongonb', BLANC)): n = obj(nom, True); treillis(n, 2.6, 8, .2, c); [n.cyl(s * .9, 4, -1.6, .07, 8, 'metal', 6, b=0) for s in (-1, 1)]
n = obj('socle', True, False); n.box(0, .3, 0, 8.4, .7, 8.4, 'pierre', .12, 2, maxe=2); [n.box(x * 2.6, .9, z * 2.6, 1.3, .6, 1.3, 'pierre', .08, 1) for x in (-1, 1) for z in (-1, 1)]
def plateau(nom, toit):
    n = obj(nom, True); a = 5.0
    for i in range(12): n.box(-a + .42 + i * .835, -.13, 0, .8, .22, 2 * a, 'bois', .03, 1, col=(.86 + .14 * (i * 5 % 4) / 3,) * 3)
    for s in (-1, 1): n.box(0, -.42, s * (a - .3), 2 * a, .4, .3, 'peint', .04, 1, col=NUIT); n.box(s * (a - .3), -.42, 0, .3, .4, 2 * a, 'peint', .04, 1, col=NUIT); [n.tube([(s * 2.6, -4.2, k * 2.6), (s * (a - .4), -.6, k * (a - .4))], .14, 'peint', 7, col=NUIT) for k in (-1, 1)]
    for x, z in ((1, 1), (1, -1), (-1, -1), (-1, 1)):
        n.cyl(x * (a - .2), (5.4 if toit else 1.1) / 2, z * (a - .2), .14, 5.4 if toit else 2.2, 'blanc', 9)
        for d, e in ((1, 0), (0, 1)):          # garde-corps dans les coins, passage au milieu de chaque côté
            for y in (.55, 1.05, 1.6): n.tube([(x * (a - .2), y, z * (a - .2)), (x * (a - .2 - d * 2.7), y, z * (a - .2 - e * 2.7))], .055, 'metal', 6)
            n.cyl(x * (a - .2 - d * 2.7), .8, z * (a - .2 - e * 2.7), .08, 1.65, 'metal', 7)
    if toit:
        K = 16
        for i in range(K): u, v = TAU * i / K, TAU * (i + 1) / K; n.lathe(0, 5.3, 0, [(7.0, -.1), (6.9, .1), (3.4, 1.7), (.7, 3.6), (0, 3.7)], 'tissu2', 3, a0=u, a1=v, col=ROUGE if i % 2 else BLANC, angle=30); n.lathe(0, 5.3, 0, [(6.95, -.75), (7.0, 0)], 'tissu2', 3, a0=u, a1=v, col=BLANC if i % 2 else ROUGE, inside=True); n.ball(math.sin(u) * 7.0, 5.15, math.cos(u) * 7.0, .16, .16, .16, 'lueur', 7, 5)
        n.cyl(0, 10.4, 0, .08, 3.2, 'metal', 7); n.plate(.05, 11.3, 0, [(0, -.6), (2.1, -.25), (1.6, .1), (2.1, .5), (0, .6)], .05, 'tissu2', 0, col=JAUNE)
plateau('plateauh', True); plateau('plateaub2', False)
n = obj('ascens'); n.box(0, .06, 0, 3.0, .14, 3.0, 'planche', .03, 1); n.box(0, 4.4, 0, 3.1, .16, 3.1, 'peint', .05, 2, col=JAUNE)
for x in (-1, 1):
    for z in (-1, 1): n.cyl(x * 1.45, 2.2, z * 1.45, .08, 4.4, 'peint', 7, col=JAUNE)
    for y in (.7, 1.3): n.tube([(x * 1.45, y, -1.45), (x * 1.45, y, 1.45)], .05, 'metal', 6); n.tube([(-1.45, y, -1.45), (1.45, y, -1.45)], .05, 'metal', 6)
n = obj('chariot')                                # origine sur le câble ; le caneton pend dessous
for z in (-.42, .42): n.cyl(0, .12, z, .2, .16, 'metal', 16, rz=PI / 2); n.cyl(0, .12, z, .06, .4, 'fer', 8, rz=PI / 2)
for s in (-1, 1): n.plate(s * .16, 0, 0, [(-.66, .28), (.66, .28), (.4, -.42), (-.4, -.42)], .05, 'peint', .015, 1, ry=PI / 2, col=ROUGE)
n.cyl(0, -.5, 0, .1, .4, 'metal', 9); n.cyl(0, -.86, 0, .075, 1.9, 'gomme', 9, rz=PI / 2); [n.tube([(s * .1, -.6, 0), (s * .42, -1.7, 0), (s * .5, -2.7, .05), (s * .3, -3.25, .05)], .045, 'tissu2', 6, smooth=3, col=JAUNE) for s in (-1, 1)]
# ---------- très grande roue : 40 de rayon (50 m de haut) ----------
RR, NC = 40, 24; n = obj('groue', True)
for s in (-1, 1):
    for r, e in ((RR, .3), (RR - 3.2, .22)): n.torus(0, 0, s * 1.9, r, e, 'blanc', 96, 6, rx=PI / 2)
    n.torus(0, 0, s * 1.9, RR * .36, .16, 'blanc', 48, 5, rx=PI / 2)
    for i in range(NC * 2): a, b = TAU * i / 48, TAU * (i + 1) / 48; r, q = (RR, RR - 3.2) if i % 2 else (RR - 3.2, RR); n.tube([(math.sin(a) * r, math.cos(a) * r, s * 1.9), (math.sin(b) * q, math.cos(b) * q, s * 1.9)], .11, 'blanc', 4, cap=False)
    for i in range(NC): a = TAU * i / NC; n.tube([(math.sin(a) * 1.6, math.cos(a) * 1.6, s * 2.6), (math.sin(a) * RR, math.cos(a) * RR, s * 1.9)], .13, 'peint', 5, col=FAN[i % 6] if i % 2 == 0 else BLANC, cap=False)
    for i in range(96): a = TAU * i / 96; n.ball(math.sin(a) * RR, math.cos(a) * RR, s * 2.24, .2, .2, .12, 'lueur', 5, 4)
for i in range(NC): a = TAU * i / NC; n.cyl(math.sin(a) * RR, math.cos(a) * RR, 0, .16, 4.0, 'metal', 8, rx=PI / 2, b=0); n.tube([(math.sin(a) * (RR - 3.2), math.cos(a) * (RR - 3.2), -1.9), (math.sin(a) * (RR - 3.2), math.cos(a) * (RR - 3.2), 1.9)], .12, 'blanc', 5, cap=False)
n.cyl(0, 0, 0, 2.0, 5.6, 'peint', 28, rx=PI / 2, col=NUIT); [n.plate(0, 0, s * 2.95 - (.2 if s < 0 else 0), etoile(5), .24, 'peint', .06, 2, col=JAUNE) for s in (-1, 1)]
n = obj('gpied', True, False)
for s in (-1, 1):
    for k in (-1, 1): n.tube([(k * 17, 0, s * 7.5), (0, 46, s * 3.6)], [1.0, .62], 'blanc', 12); n.box(k * 17, .5, s * 7.5, 3.4, 1.1, 3.4, 'pierre', .12, 2)
    n.tube([(-17 * .58, 46 * .42, s * 5.85), (17 * .58, 46 * .42, s * 5.85)], .32, 'blanc', 9); n.tube([(-17 * .28, 46 * .72, s * 4.7), (17 * .28, 46 * .72, s * 4.7)], .24, 'blanc', 9)
n.cyl(0, 46, 0, .75, 9.4, 'metal', 16, rx=PI / 2); n.box(0, .55, 0, 13, 1.1, 12, 'planche', .1, 1, maxe=2.5); n.box(0, 1.14, 0, 13.2, .12, 12.2, 'bois', .03, 1, maxe=3)
for k in range(3): n.box(0, .18 + k * .36, 7.6 - k * .5, 4.2, .36, .6, 'bois', .03, 1)
for s in (-1, 1): [n.tube([(s * 6.4, y, -5.9), (s * 6.4, y, 5.9)], .06, 'metal', 6) for y in (1.9, 2.6)]; [n.cyl(s * 6.4, 1.9, z, .08, 1.5, 'metal', 7) for z in (-5.9, -2, 2, 5.9)]; [n.tube([(s * 2.3, y, 5.9), (s * 6.4, y, 5.9)], .06, 'metal', 6) for y in (1.9, 2.6)]
n = obj('gcabine')                                # nacelle ouverte, origine à l’axe
n.lathe(0, -4.0, 0, [(0, 0), (1.3, 0), (1.75, .22), (1.95, .8), (1.96, 1.25), (1.86, 1.3), (1.8, .85), (1.6, .3), (0, .26)], 'carros', 26); n.torus(0, -2.72, 0, 1.92, .07, 'metal', 26, 6); [n.cyl(math.sin(a) * 1.84, -1.7, math.cos(a) * 1.84, .06, 2.1, 'metal', 7) for a in (.78, 2.36, 3.93, 5.5)]
n.torus(0, -3.45, 0, 1.4, .26, 'gomme', 24, 8); n.cyl(0, -.3, 0, .1, .7, 'metal', 8)
for i in range(12): a = TAU * i / 12; n.lathe(0, -.7, 0, [(2.2, -.04), (2.12, .1), (1.2, .5), (0, .72)], 'peint', 3, a0=a, a1=a + TAU / 12, col=BLANC if i % 2 else JAUNE)
# ---------- trampoline géant ----------
n = obj('trampo', True, False); T = 5.6
n.torus(0, 1.5, 0, T, .22, 'metal', 48, 8); n.lathe(0, 1.5, 0, [(T - 1.0, .1), (T - .5, .24), (T + .1, .26), (T + .42, .1), (T + .4, -.1)], 'gonfle', 48, col=BLEU)
for i in range(12): a = TAU * i / 12; n.lathe(0, 1.5, 0, [(T - .95, .13), (T - .5, .27), (T + .1, .29), (T + .4, .13)], 'gonfle', 3, a0=a, a1=a + TAU / 24, col=JAUNE); n.tube([(math.sin(a) * T, 1.45, math.cos(a) * T), (math.sin(a) * (T + .35), 0, math.cos(a) * (T + .35))], .1, 'metal', 7)
for k in range(3): n.box(0, .2 + k * .42, T + 1.9 - k * .55, 2.4, .4, .62, 'bois', .04, 1)
n = obj('toile'); n.lathe(0, 0, 0, [(4.75, .02), (3, 0), (1.5, 0), (0, 0)], 'gomme', 40); n.torus(0, .03, 0, 2.6, .07, 'peint', 36, 5, col=BLANC); n.plate(0, .05, 0, etoile(1.5), .03, 'peint', .008, 1, rx=-PI / 2, col=JAUNE)
# ---------- catapulte (deux mâts, deux élastiques, une capsule) ----------
n = obj('catap', True, False)
for s in (-1, 1):
    n.box(s * 13, .5, 0, 5, 1.1, 6, 'pierre', .12, 2, maxe=2.5)
    with n.push(s * 13, .8, 0, rz=s * -.06):
        for k in range(5):
            with n.push(0, k * 7, 0): treillis(n, 1.15, 7, .17, ROUGE if k % 2 == 0 else BLANC, 1)
        n.box(0, 35.2, 0, 2.9, .6, 2.9, 'peint', .1, 2, col=NUIT); n.cyl(-s * .9, 35.9, 0, .8, .5, 'metal', 20, rx=PI / 2); n.ball(0, 36.6, 0, .55, .55, .55, 'lueur', 12, 8)
        for z in (-1, 1): n.tube([(s * .4, 22, z * 1.1), (s * 6, 0, z * 5)], .12, 'metal', 6)
n.cyl(0, .35, 0, 4.6, .7, 'peint', 36, b=.1, col=NUIT); n.torus(0, .7, 0, 4.4, .13, 'lueur', 36, 6); n.box(0, .35, 5.6, 3.4, .5, 2.2, 'bois', .05, 1)
n = obj('capsule')                                # origine au centre ; deux places
for k in range(3): n.torus(0, 0, 0, 2.6, .11, 'peint', 36, 7, col=JAUNE, rx=PI / 2, ry=k * PI / 3) if k else n.torus(0, 0, 0, 2.6, .13, 'peint', 36, 7, col=JAUNE)
n.box(0, -1.35, -.1, 3.3, .3, 1.7, 'gomme', .12, 3); n.box(0, -.75, -1.05, 3.3, 1.1, .35, 'gomme', .14, 3); n.box(0, -1.75, 0, 3.8, .4, 1.2, 'carros', .12, 3); [n.ball(s * 2.6, 0, 0, .42, .42, .42, 'metal', 14, 9) for s in (-1, 1)]
# ---------- tour de chute ----------
n = obj('mastc', True); treillis(n, 1.35, 10, .18, BLANC, 2); [n.cyl(s * 1.35, 5, 0, .13, 10, 'peint', 7, col=BLEU, b=0) for s in (-1, 1)]
n = obj('hautc', True); n.box(0, .4, 0, 4, .8, 4, 'peint', .15, 2, col=NUIT)
for i in range(8): a = TAU * i / 8; n.plate(0, 4.6, 0, etoile(3.6), .4, 'peint', .1, 2, ry=PI / 4 * i, col=JAUNE) if i < 2 else None; n.ball(math.sin(a) * 2.2, .9, math.cos(a) * 2.2, .24, .24, .24, 'lueur', 8, 6)
n.cyl(0, 1.4, 0, .22, 1.6, 'metal', 9)
n = obj('nacellec')                               # couronne de sièges autour du mât
n.lathe(0, 0, 0, [(2.1, 0), (3.1, 0), (3.2, .5), (3.2, 2.4), (2.9, 2.7), (2.1, 2.7)], 'carros', 32, inside=True); n.torus(0, 2.7, 0, 3.05, .13, 'lueur', 32, 6)
for i in range(12):
    a = TAU * i / 12
    with n.push(math.sin(a) * 3.8, 0, math.cos(a) * 3.8, ry=a): n.box(0, .5, .1, 1.5, .24, 1.3, 'gomme', .1, 3); n.box(0, 1.5, -.5, 1.5, 1.9, .24, 'gomme', .1, 3, col=(1, 1, 1)); [n.box(s * .8, .9, .1, .12, .6, 1.2, 'peint', .04, 2, col=FAN[i % 6]) for s in (-1, 1)]
n = obj('basec', True, False); n.cyl(0, .4, 0, 6.6, .8, 'peint', 40, b=.12, col=NUIT); n.torus(0, .8, 0, 6.4, .14, 'lueur', 40, 6); n.box(0, .3, 7.3, 3.4, .5, 2.0, 'bois', .05, 1)
# ---------- parapente ----------
n = obj('para', True); K = 22
def prof_(u): a = (u - .5) * 2.0; return a, 3.4 * (1 - .55 * abs(u - .5) ** 1.6 * 2)
for i in range(K):
    P_ = []
    for u in (i / K, (i + 1) / K): a, c = prof_(u); x, y = math.sin(a) * 8.4, 1.8 + math.cos(a) * 8.4; P_.append([(x, y + h * math.cos(a), z * c * .85 - .3) for z, h in ((.5, 0), (.42, .36), (.1, .52), (-.3, .26), (-.5, 0), (-.2, -.02), (.2, -.03))])
    n.loft(P_, 'tissu2', close=True, col=[C(0x2a9df4), BLANC, C(0xffd23f)][i % 3] if 4 < i < 17 else C(0xe5383b))
for i in range(0, 11): u = i / 10; a, c = prof_(u); [n.tube([((-.4 if u < .5 else .4), 0, 0), (math.sin(a) * 8.3, 1.8 + math.cos(a) * 8.3, z * c * .85 - .3)], .014, 'peint', 4, col=BLANC) for z in (.35, -.3)]
# ---------- stands en remorque, entrée, manège, poteaux ----------
def stand(nom, c1, c2, deco):
    n = obj(nom, True, False); n.box(0, 1.0, -1.2, 11, .5, 4.6, 'peint', .08, 2, col=NUIT); [n.cyl(x, .55, -1.2 + s * 2.1, .55, .4, 'gomme', 16, rx=PI / 2) for x in (-1, .4) for s in (-1, 1)]
    n.box(0, 3.4, -3.35, 11, 4.4, .25, 'peint', .05, 1, col=c1); [n.box(s * 5.4, 3.4, -1.3, .25, 4.4, 4.3, 'peint', .05, 1, col=c1) for s in (-1, 1)]; n.box(0, 5.65, -1.2, 11.2, .25, 4.8, 'peint', .06, 1, col=BLANC); n.box(0, 2.0, 1.0, 10.8, 1.6, .25, 'peint', .05, 1, col=c1); n.box(0, 2.86, 1.05, 11, .14, .9, 'bois', .04, 1)
    for i in range(14): x = -5.2 + i * .8; n.box(x, 5.35, 2.4, .8, .07, 2.7, 'tissu2', 0, col=c2 if i % 2 else BLANC, rx=.24); n.lathe(x, 5.02, 3.7, [(0, -.35), (.4, 0), (.4, .06)], 'tissu2', 7, col=c2 if i % 2 else BLANC, inside=True)
    n.loft([[(-5.6 + 11.2 * i / 16, 5.8 + 1.3 * math.sin(PI * i / 16) + d, z) for d, z in ((0, 1.25), (.9, 1.25), (.9, 1.05), (0, 1.05))] for i in range(17)], 'peint', close=True, cap0=True, cap1=True, col=c2); [n.ball(-5.3 + i * .66, 6.0 + 1.3 * math.sin(PI * (i + .5) / 17) + k * .55, 1.3, .1, .1, .07, 'lueur', 6, 4) for i in range(17) for k in (0, 1)]
    for y in (2.4, 3.7): n.box(0, y, -2.7, 10.4, .12, .9, 'bois', .02, 1)
    deco(n)
def d1(n):                                        # barbe à papa et pommes d’amour
    for i in range(9): x = -4.4 + i * 1.1; n.cyl(x, 4.2, -2.6, .05, 1.0, 'blanc', 6); n.ball(x, 4.75, -2.6, .42, .5, .42, 'gonfle', 12, 9, col=[ROSE, C(0xa9d8ff), C(0xfff0a8)][i % 3]); n.ball(x, 2.75, -2.6, .28, .28, .28, 'gonfle', 10, 8, col=ROUGE)
def d2(n):                                        # peluches et ballons
    for i in range(8): x = -4.2 + i * 1.2; n.ball(x, 2.85, -2.6, .42, .46, .4, 'peint', 12, 9, col=FAN[i % 6]); n.ball(x, 3.42, -2.55, .32, .3, .3, 'peint', 12, 9, col=FAN[i % 6]); [n.ball(x + s * .22, 3.7, -2.6, .12, .14, .08, 'peint', 7, 5, col=FAN[i % 6]) for s in (-1, 1)]; n.ball(x, 4.4, -2.5, .42, .5, .42, 'gonfle', 12, 9, col=FAN[(i + 2) % 6])
def d3(n):                                        # crêpes et gaufres
    for x in (-3, -1.2): n.cyl(x, 3.02, .9, .62, .16, 'fer', 20); n.cyl(x, 3.12, .9, .54, .04, 'peint', 18, col=C(0xe7b35c))
    for i in range(7): n.box(-4 + i * 1.3, 4.0, -2.7, .7, .5, .5, 'peint', .08, 2, col=[C(0xf3d9a0), C(0x7a4a26), ROUGE][i % 3]); n.cyl(-4 + i * 1.3, 2.75, -2.7, .22, .6, 'peint', 12, col=[ROUGE, JAUNE, C(0x7a4a26)][i % 3])
stand('stand1', ROSE, C(0xe5487e), d1); stand('stand2', C(0x2f86c9), JAUNE, d2); stand('stand3', C(0xe8a33a), ROUGE, d3)
n = obj('entree', True, False)
for s in (-1, 1): treillis_ = n.push(s * 8, 0, 0); treillis(n, .7, 9, .13, BLANC, 3); n.box(0, .3, 0, 2.4, .6, 2.4, 'pierre', .08, 1); n.ball(0, 9.7, 0, .7, .7, .7, 'lueur', 14, 9); n.pop()
n.loft([[(-8.6 + 17.2 * i / 24, 8.0 + 2.4 * math.sin(PI * i / 24) + d, z) for d, z in ((0, .3), (2.2, .3), (2.2, -.3), (0, -.3))] for i in range(25)], 'peint', close=True, cap0=True, cap1=True, col=NUIT); [n.ball(-8.2 + 16.4 * i / 24, 8.25 + 2.4 * math.sin(PI * (i + .6) / 25.2) + k * 1.75, z * .33, .14, .14, .1, 'lueur', 6, 4) for i in range(25) for k in (0, 1) for z in (-1, 1)]
n = obj('mat'); n.cyl(0, 3.6, 0, .11, 7.2, 'blanc', 9); n.ball(0, 7.35, 0, .3, .3, .3, 'lueur', 10, 7); n.cyl(0, .12, 0, .5, .24, 'pierre', 12)
n = obj('carrou', True, False); n.cyl(0, .35, 0, 6.6, .7, 'peint', 40, b=.12, col=C(0xb8323c)); n.torus(0, .6, 0, 6.6, .12, 'laiton', 40, 7)
n = obj('carrouh', True)
n.cyl(0, .1, 0, 6.3, .2, 'planche', 40, maxe=2.5); n.cyl(0, 3.4, 0, 1.2, 6.6, 'peint', 20, col=C(0xf7e2b0)); n.torus(0, 6.45, 0, 6.6, .22, 'laiton', 40, 7); n.ball(0, 10.2, 0, .4, .5, .4, 'laiton', 12, 9)
for i in range(16): a = TAU * i / 16; n.lathe(0, 6.6, 0, [(6.9, -.5), (6.85, .15), (3.1, 1.8), (0, 3.4)], 'peint', 2, a0=a, a1=a + TAU / 16, col=ROUGE if i % 2 else BLANC, angle=20); n.ball(math.sin(a) * 6.85, 6.4, math.cos(a) * 6.85, .2, .2, .2, 'lueur', 8, 6)
for i in range(8):                                # petits chevaux de bois
    a = TAU * i / 8; c = [BLANC, C(0xc58a52), C(0x6b4a34), C(0xe9d5b0)][i % 4]; s_ = FAN[i % 6]
    with n.push(math.sin(a) * 4.8, 1.9 + .5 * (i % 2), math.cos(a) * 4.8, ry=a + PI / 2):
        n.cyl(0, 1.0 - .5 * (i % 2), 0, .06, 7.4, 'laiton', 8); n.ball(0, 0, 0, .46, .5, 1.05, 'peint', 16, 11, col=c); n.tube([(0, .1, .7), (0, .75, 1.05), (0, 1.15, 1.2)], [.36, .28, .22], 'peint', 9, col=c, smooth=3); n.tube([(0, 1.25, 1.1), (0, .95, 1.75)], [.25, .15], 'peint', 9, col=c); n.box(0, .46, -.05, .8, .16, .8, 'peint', .07, 2, col=s_)
        for x in (-.26, .26): [n.tube([(x, -.2, z), (x, -.8, z + d), (x, -1.25, z + d * .3)], [.15, .1, .09], 'peint', 7, col=c) for z, d in ((.65, .45), (-.7, -.3))]
        n.tube([(0, .2, -1.0), (0, .15, -1.4), (0, -.5, -1.5)], [.12, .14, .05], 'peint', 7, col=NOIR); n.tube([(0, 1.5, 1.0), (0, 1.0, .8), (0, .5, .5)], .09, 'peint', 6, col=NOIR)
for q in OUT: bake_ao(q, 14, 3.2 if q.name in BIG else 1.1, 1.0, .45, skip=('lueur', 'tissu2'), ground=q.name not in FREE)
write_glb(sys.argv[1], OUT)
