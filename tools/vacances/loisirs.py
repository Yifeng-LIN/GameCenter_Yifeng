"""Modèles de la Base de Vacances : chalets enneigés, télésiège, 4x4, hors-bord, tyroliennes, plage.
Même chaîne que tools/monde (lib.py). Avant du modèle vers +z, origine au sol.
python3 tools/vacances/loisirs.py game/assets/vacances/loisirs.glb"""
import sys, os, math, random, json, struct
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'monde'))
from lib import *
import lib
lib.TEXTURED = {'enduit', 'pierre', 'ardoise', 'bois', 'planche', 'planche2', 'rondin', 'paille'}
OUT = []; PI = math.pi; BIG = set(); FREE = set()
def obj(name, big=False, free=False):
    n = Node(name); OUT.append(n)
    if big: BIG.add(name)
    if free: FREE.add(name)
    return n
C = srgb
BLANC, ROUGE, BLEU, JAUNE, VERT, ORANGE, NOIR, GRIS = map(C, (0xf4f3ee, 0xd22f2f, 0x2a6fc0, 0xf6bd22, 0x3c9a4a, 0xf07a22, 0x20242a, 0x9aa5ae))
R = random.Random(4)
def fen(n, x, y, z, w, h, cols=2, rows=2, volets=None, fleurs=False):
    n.box(x, y, z + .03, w, h, .06, 'verre', 0)
    for i in range(cols + 1): n.box(x + (i / cols - .5) * w, y, z + .08, .13, h + .13, .13, 'blanc', .02, 1)
    for i in range(rows + 1): n.box(x, y + (i / rows - .5) * h, z + .08, w + .13, .13, .13, 'blanc', .02, 1)
    if volets:
        for s in (-1, 1): n.box(x + s * (w * .75 + .12), y, z + .1, w * .48, h + .1, .1, 'peint', .03, 1, col=volets); n.box(x + s * (w * .75 + .12), y, z + .17, w * .1, h * .3, .03, 'peint', 0, col=BLANC)
    if fleurs:
        n.box(x, y - h / 2 - .3, z + .32, w + .5, .4, .5, 'bois', .04, 1)
        for i in range(int(w / .28)): n.ball(x - w / 2 + .1 + i * .28, y - h / 2 - .02 + .06 * (i % 2), z + .34 + .1 * (i % 3 - 1), .17, .17, .17, 'plante', 7, 5, col=(C(0xe5323e), C(0xff8fb2), (.09, .3, .06))[i % 3])
def neige_toit(n, w, d, h, y, ov, t=.5):
    """toit à deux pentes couvert d’une épaisse couche de neige aux bords ronds"""
    for s in (1, -1):
        y0 = y - ov * h / (d / 2); z0 = d / 2 + ov; L = math.hypot(h + y - y0, z0); a = s * math.atan2(y + h - y0, z0)
        n.box(0, (y0 + y + h) / 2, s * z0 / 2, w + 2 * ov, .26, L, 'planche2', .04, 1, rx=a, maxe=2.5)
        n.box(0, (y0 + y + h) / 2 + .36, s * z0 / 2 * .97, w + 2 * ov - .3, t, L - .35, 'neige', .22, 4, rx=a, maxe=1.6)
        n.box(0, y0 - .06, s * z0, w + 2 * ov, .34, .16, 'bois', .02, 1)
        for k in range(int((w + 2 * ov) / 1.1)): x = -w / 2 - ov + .7 + k * 1.1; l = .3 + .5 * R.random(); n.lathe(x, y0 - .2 - l, s * (z0 + .06), [(0, 0), (.03, l * .4), (.085, l), (0, l)], 'glace', 7)
    n.cyl(0, y + h + .5, 0, .34, w + 2 * ov - .3, 'neige', 12, rz=PI / 2, b=.2, bs=3)
def balcon(n, x, y, z, w, d=1.5):
    n.box(x, y, z + d / 2, w, .2, d, 'bois', .03, 1)
    for yy in (.35, 1.05): n.box(x, y + yy, z + d - .1, w, .12, .14, 'bois', .02, 1)
    k = int(w / .5)
    for i in range(k + 1): n.box(x - w / 2 + .1 + i * (w - .2) / k, y + .62, z + d - .1, .26, .9, .07, 'planche2', .02, 1)
    for s in (-1, 1): n.box(x + s * (w / 2 - .06), y + .7, z + d / 2, .1, .8, d, 'planche2', .02, 1); n.box(x + s * (w / 2 - .25), y - .65, z + d * .4, .2, .2, d * 1.1, 'bois', .02, 1, rx=.7)
def chalet(name, w, d, etages, porte=True, vol=C(0xb8322e), toit=3.4):
    n = obj(name, True); h0 = 3.4; H = h0 + etages * 3.0
    n.box(0, h0 / 2 - .3, 0, w, h0 + .6, d, 'pierre', .1, 1, maxe=1.8); n.box(0, h0 + .06, 0, w + .5, .3, d + .5, 'bois', .05, 1)
    for i in range(int((H - h0) / .5)):          # murs en madriers
        y = h0 + .45 + i * .5; c = (.82 + .18 * ((i * 7) % 4) / 3,) * 3
        for s in (-1, 1): n.box(0, y, s * d / 2, w + .5, .48, .4, 'rondin', .12, 2, col=c, maxe=2.6); n.box(s * w / 2, y, 0, .4, .48, d + .5, 'rondin', .12, 2, col=c, maxe=2.6)
    n.box(0, (h0 + H) / 2, 0, w - .2, H - h0, d - .2, 'bois', 0)
    for s in (-1, 1): n.plate(s * w / 2 - .15, H, 0, [(-d / 2, 0), (d / 2, 0), (0, toit)], .3, 'planche2', 0, ry=PI / 2, maxe=1.6)
    return n, h0, H
def tourne(n):
    """la façade est sous le pignon : on tourne tout d’un quart de tour"""
    for P in n.parts.values(): P[0][:] = [(-z, y, x) for x, y, z in P[0]]; P[1][:] = [(-z, y, x) for x, y, z in P[1]]
def facade(n, d2, w, h0, H, vol, et, porte=True):
    """portes, fenêtres et balcons côté +x (deviendra la façade après tourne)"""
    with n.push(ry=PI / 2):
        z = d2
        if porte:
            n.box(0, 1.55, z + .1, 2.3, 3.2, .2, 'boisp', .04, 1, col=C(0x8a4a22)); n.box(0, 1.55, z + .22, 1.7, 2.6, .06, 'boisp', .03, 1, col=C(0xb06a34)); n.box(0, 2.1, z + .27, 1.1, 1.1, .05, 'verre', 0); n.ball(.7, 1.3, z + .32, .09, .09, .09, 'laiton', 8, 6)
            n.box(0, .05, z + .9, 3.4, .3, 1.8, 'pierre', .06, 1)
        for x in ([-w * .33, w * .33] if w > 8 else [-w * .34, w * .34]): fen(n, x, 1.8, z, 1.5, 1.5, 2, 2)
        for e in range(et):
            y = h0 + 1.7 + e * 3.0; balcon(n, 0, h0 + .25 + e * 3.0, z + .15, w - .6)
            for x in ([-w * .3, 0, w * .3] if w > 10 else [-w * .24, w * .24]): fen(n, x, y, z + .2, 1.5, 1.7, 2, 2, vol, True)
        fen(n, 0, H + 1.0, z + .1, 1.4, 1.3, 2, 2, vol)
def maison(name, larg, prof, et, vol, toit):
    n, h0, H = chalet(name, prof, larg, et, toit=toit); facade(n, prof / 2 + .05, larg, h0, H, vol, et); neige_toit(n, prof, larg, toit, H, 1.3)
    n.box(-prof * .2, H + toit * .75, larg * .22, 1.2, 3.4, 1.2, 'pierre', .06, 1); n.box(-prof * .2, H + toit * .75 + 1.8, larg * .22, 1.6, .24, 1.6, 'pierre', .04, 1); n.box(-prof * .2, H + toit * .75 + 2.1, larg * .22, 1.4, .4, 1.4, 'neige', .18, 3)
    for s in (-1, 1):                            # côtés
        with n.push(ry=0 if s > 0 else PI): [fen(n, x, h0 + 1.7, larg / 2 + .2, 1.4, 1.5, 2, 2, vol) for x in (-prof * .25, prof * .25)]
    tourne(n); return n
maison('chalet1', 8.4, 8, 1, C(0xb8322e), 3.6); maison('chalet2', 9.6, 9, 1, C(0x2f7d5b), 4.0); maison('hotel', 15, 11, 2, C(0xb8322e), 5.6)

# ---------- télésiège ----------
n = obj('garelift', True)                        # la roue est en haut, l’avant (+z) est le côté du départ
n.box(0, .15, 0, 9, .5, 11, 'pierre', .08, 1, maxe=2.5)
for s in (-1, 1): n.box(s * 2.4, 4.4, -1.5, .7, 8.4, 1.2, 'peint', .12, 2, col=C(0x35506b))
n.box(0, 9.0, 0, 6.8, 1.5, 9.4, 'peint', .5, 5, col=BLANC); n.box(0, 8.3, 0, 7.0, .4, 9.6, 'peint', .16, 3, col=ROUGE); n.box(0, 9.95, 0, 6.6, .55, 9.2, 'neige', .26, 4, maxe=1.8)
n.torus(0, 7.75, 0, 3.0, .17, 'metal', 40, 8); n.cyl(0, 7.75, 0, .5, .7, 'metal', 20)
for k in range(6): a = k * TAU / 6; n.box(math.sin(a) * 1.5, 7.75, math.cos(a) * 1.5, .16, .16, 3.0, 'metal', .03, 1, ry=a)
n.box(-6.2, 1.9, 1.5, 3.0, 3.4, 3.4, 'planche2', .06, 1); n.box(-6.2, 3.75, 1.5, 3.8, .3, 4.2, 'bois', .05, 1); n.box(-6.2, 4.05, 1.5, 3.7, .5, 4.1, 'neige', .22, 4); fen(n, -6.2, 2.3, 3.2, 1.9, 1.3, 2, 1)
n = obj('pylone', True, True)
n.lathe(0, 0, 0, [(1.0, -4), (1.0, .5), (.55, .7), (.36, 13.2), (0, 13.2)], 'peint', 20, col=C(0x4f6f8a), angle=30, maxe=2.5); n.box(0, 13.3, 0, 7.4, .5, .7, 'peint', .1, 2, col=C(0x4f6f8a))
for s in (-1, 1): n.box(s * 3.0, 13.75, 0, .16, .3, 3.2, 'peint', .04, 1, col=ROUGE); [n.cyl(s * 3.0, 13.6, z, .27, .16, 'gomme', 14, rz=PI / 2) for z in (-1.3, -.65, 0, .65, 1.3)]
for i in range(20): n.box(.62 - i * .006, 1.4 + i * .58, 0, .5, .06, .08, 'metal', 0)
n.box(0, 13.62, 0, 7.2, .3, .62, 'neige', .12, 3)
n = obj('siege', False, True)                    # origine : la pince sur le câble
n.box(0, 0, 0, .22, .4, .7, 'metal', .06, 2); n.tube([(0, -.1, 0), (0, -2.6, .0), (0, -3.6, -1.1), (0, -5.1, -1.3)], .1, 'metal', 8, smooth=4)
n.tube([(-2.4, -5.0, -1.2), (2.4, -5.0, -1.2)], .09, 'metal', 8)
n.box(0, -5.95, -1.15, 5.0, 1.7, .24, 'peint', .1, 3, col=ROUGE, rx=-.12); n.box(0, -6.9, -.1, 5.0, .26, 2.1, 'peint', .1, 3, col=ROUGE); n.box(0, -6.74, -.1, 4.8, .16, 1.9, 'gomme', .07, 2)
for s in (-1, 1): n.tube([(s * 2.5, -5.0, -1.2), (s * 2.55, -5.7, .6), (s * 2.5, -6.8, .8), (s * 2.5, -6.9, -1.0)], .08, 'metal', 7, smooth=3)
n.tube([(-2.5, -5.55, 1.05), (2.5, -5.55, 1.05)], .1, 'gomme', 8); n.tube([(-2.5, -5.0, -1.2), (-2.5, -5.5, 1.05)], .06, 'metal', 6); n.tube([(2.5, -5.0, -1.2), (2.5, -5.5, 1.05)], .06, 'metal', 6)

# ---------- ski ----------
n = obj('skis', False, True)
for s in (-1, 1):
    x = s * .71; n.loft([[(x - w, y, z), (x + w, y, z), (x + w, y - .07, z), (x - w, y - .07, z)] for z, y, w in ((-2.2, .02, .17), (-1.9, 0, .2), (0, .02, .17), (1.7, 0, .21), (2.2, .1, .2), (2.55, .34, .15), (2.75, .56, .05))], 'carros', close=True, cap0=True, cap1=True, angle=30)
    n.box(x, .03, .5, .16, .02, 2.2, 'peint', 0, col=BLANC); n.box(x, .12, .15, .34, .16, 1.0, 'gomme', .05, 2)
n = obj('porte', False, True)                    # une porte de slalom ; couleur = carros
for s in (-1, 1): n.cyl(s * .8, 1.7, 0, .07, 4.4, 'carros', 8); n.ball(s * .8, 3.95, 0, .13, .13, .13, 'carros', 10, 7)
n.box(0, 2.75, 0, 1.6, 1.3, .06, 'carros', .02, 1); n.box(0, 2.75, 0, 1.0, .3, .08, 'peint', .02, 1, col=BLANC)
n = obj('arche', True)                           # grande arche gonflable
P_ = [(-9, -.5, 0), (-9, 3.5, 0), (-7.6, 7.2, 0), (-4, 9.2, 0), (4, 9.2, 0), (7.6, 7.2, 0), (9, 3.5, 0), (9, -.5, 0)]
S_, _ = spline(P_, 6); K = len(S_) - 1
for i in range(14): a, b = int(K * i / 14), int(K * (i + 1) / 14); n.tube([S_[j] for j in range(a, b + 1)], 1.0, 'carros' if i % 2 == 0 else 'gonfle', 16)
n.box(0, 9.2, 0, 7.4, 2.0, 2.3, 'gonfle', .5, 5)
for i in range(14):
    for j in range(2): n.box(-3.05 + i * .47, 8.96 + j * .47, 1.17, .47, .47, .04, 'peint', 0, col=NOIR if (i + j) % 2 else BLANC)
n = obj('bonhomme')
n.ball(0, 1.05, 0, 1.25, 1.15, 1.2, 'neige', 24, 16); n.ball(0, 2.75, 0, .92, .88, .9, 'neige', 22, 14); n.ball(0, 4.0, .02, .66, .64, .64, 'neige', 22, 14)
n.lathe(0, 3.95, .6, [(.13, 0), (.10, .3), (0, .85)], 'peint', 9, rx=PI / 2, col=ORANGE); [n.ball(s * .24, 4.2, .56, .08, .09, .05, 'gomme', 9, 6) for s in (-1, 1)]; [n.ball(-.28 + i * .14, 3.72 - .05 * (2 - abs(i - 2)), .56, .05, .05, .04, 'gomme', 7, 5) for i in range(5)]; [n.ball(0, 2.35 + i * .38, .84 + .04 * (i == 1), .09, .09, .05, 'gomme', 9, 6) for i in range(3)]
n.torus(0, 3.42, 0, .58, .17, 'peint', 24, 8, col=ROUGE); n.box(.35, 2.95, .72, .3, 1.0, .14, 'peint', .05, 2, col=ROUGE, rx=-.12, rz=.12); n.lathe(0, 4.45, 0, [(.86, 0), (.86, .09), (.5, .12), (.52, .75), (0, .8)], 'gomme', 22, angle=35); n.lathe(0, 4.57, 0, [(.53, 0), (.54, .16)], 'peint', 22, col=ROUGE)
for s in (-1, 1): n.tube([(s * .8, 2.9, 0), (s * 1.5, 3.3, .1), (s * 2.1, 3.9, .1)], [.07, .055, .035], 'bois', 6); n.tube([(s * 1.7, 3.5, .1), (s * 2.1, 3.45, .2)], [.04, .02], 'bois', 5)
n = obj('tremplin')
n.plate(-4, 0, 0, [(-7, -.6), (7, -.6), (7, 2.3), (4.5, 1.75), (1, .8), (-3, .15), (-7, -.2)], 8, 'neige', .12, 2, ry=PI / 2)   # monte vers −x local → corrigé dans le jeu
for s in (-1, 1): [n.cyl(s * 4.2, y, z, .06, 2.6, 'carros', 6) for y, z in ((1.0, 6.5), (1.0, 0), (.9, -6))]
n = obj('canonneige', False, True)
n.cyl(0, 1.4, 0, .16, 3.2, 'metal', 10); n.lathe(0, 3.2, -.9, [(.72, 0), (.82, .2), (.82, 1.5), (.7, 1.8), (.62, 1.8), (.7, 1.5), (.7, .2)], 'peint', 22, rx=PI / 2 - .3, col=JAUNE, angle=35); n.cyl(0, 3.4, -.3, .25, .7, 'gomme', 12, rx=PI / 2 - .3); [n.box(math.cos(a) * .8, .1, math.sin(a) * .8, .14, .14, 1.7, 'metal', .02, 1, ry=PI / 2 - a) for a in (.5, 2.6, 4.7)]

# ---------- 4x4 ----------
def carrosserie(n):
    prof = [(-3.35, 1.05), (-3.35, 2.35), (-3.1, 2.5), (-1.6, 2.5), (-1.5, 2.3), (.55, 2.3), (.75, 2.62), (1.1, 2.66), (2.9, 2.42), (3.3, 2.15), (3.4, 1.6), (3.35, 1.05)]
    with n.push(-1.55, 0, 0, ry=PI / 2): n.plate(0, 0, 0, [(-z, y) for z, y in prof], 3.1, 'carros', .16, 4)
n = obj('jeep', True, True); carrosserie(n)
n.box(0, .95, 0, 2.7, .4, 6.4, 'gomme', .1, 2); n.box(0, 2.42, -.5, 2.5, .3, 1.9, 'gomme', .08, 2)       # habitacle
n.box(0, 2.62, -.7, 1.9, .3, 1.3, 'gomme', .12, 3); n.box(0, 3.35, -1.42, 1.9, 1.5, .34, 'gomme', .14, 3, rx=-.14)
for z in (2.15, -2.15):                           # passages de roue
    for s in (-1, 1): n.lathe(s * 1.72, 1.02, z, [(1.12, -.34), (1.32, -.3), (1.36, .0), (1.32, .34), (1.12, .34)], 'gomme', 20, rz=PI / 2, a0=-.15 * PI + PI / 2 + PI * .0, a1=PI * 1.15 + PI / 2 * 0 + .0 + PI / 2, angle=45)
n.box(0, 1.35, 3.55, 3.5, .5, .4, 'metal', .12, 3); n.box(0, 1.35, -3.5, 3.5, .46, .34, 'metal', .12, 3); n.tube([(-1.1, 1.4, 3.7), (-1.0, 2.25, 3.75), (1.0, 2.25, 3.75), (1.1, 1.4, 3.7)], .09, 'metal', 8, smooth=3)
for s in (-1, 1): n.ball(s * 1.08, 1.98, 3.36, .32, .32, .16, 'metal', 16, 10); n.ball(s * 1.08, 1.98, 3.44, .25, .25, .13, 'neon', 16, 10, col=C(0xfff6d8)); n.box(s * 1.2, 2.0, -3.4, .34, .5, .1, 'neon', .04, 1, col=C(0xe0261c)); n.box(s * 1.56, 1.75, -.4, .06, .3, 2.0, 'peint', .02, 1, col=BLANC); n.box(s * 1.75, 1.05, 0, .4, .16, 2.0, 'metal', .06, 2)
for i in range(6): n.box(-.62 + i * .25, 1.95, 3.42, .09, .62, .08, 'gomme', .02, 1)
[n.box(s * .55, 2.63, 2.0, .5, .1, 1.1, 'gomme', .03, 1, rx=.13) for s in (-1, 1)]
n.tube([(-1.35, 2.4, -1.75), (-1.35, 5.9, -1.6), (-1.1, 6.25, -1.55), (1.1, 6.25, -1.55), (1.35, 5.9, -1.6), (1.35, 2.4, -1.75)], .11, 'metal', 9)        # arceau
for s in (-1, 1): n.tube([(s * 1.33, 5.6, -1.62), (s * 1.33, 2.6, -3.0)], .09, 'metal', 8); n.ball(s * .7, 6.5, -1.45, .3, .3, .2, 'metal', 14, 9); n.ball(s * .7, 6.5, -1.34, .24, .24, .14, 'neon', 14, 9, col=C(0xfff6d8))
n.box(0, 3.2, .98, 2.6, .95, .06, 'vitre', .02, 1, rx=-.35); n.tube([(-1.35, 2.65, 1.1), (-1.35, 3.7, .74), (1.35, 3.7, .74), (1.35, 2.65, 1.1)], .06, 'metal', 7)
n.torus(0, 3.15, .42, .42, .07, 'gomme', 20, 7, rx=PI / 2 - .5)
n.lathe(0, 2.1, -3.75, [(.5, -.22), (.95, -.22), (1.02, -.1), (1.02, .1), (.95, .22), (.5, .22)], 'gomme', 22, rx=PI / 2, angle=40); n.cyl(0, 2.1, -3.78, .52, .36, 'metal', 16, rx=PI / 2)
n.cyl(1.35, 4.6, -3.1, .025, 4.2, 'metal', 5); n.box(1.35, 6.4, -3.55, .03, .6, .9, 'toile', 0, col=ORANGE)
n = obj('roue4', False, True)
n.lathe(0, 0, 0, [(.5, -.38), (.86, -.4), (1.0, -.3), (1.02, 0), (1.0, .3), (.86, .4), (.5, .38)], 'gomme', 26, rz=PI / 2, angle=40)
for k in range(18): a = k * TAU / 18; [n.box(s * .2, math.sin(a) * 1.01, math.cos(a) * 1.01, .36, .14, .16, 'gomme', .03, 1, rx=-a) for s in (-1, 1)]
[n.cyl(s * .28, 0, 0, .54, .14, 'metal', 20, rz=PI / 2, b=.04) for s in (-1, 1)]
for k in range(5): a = k * TAU / 5; [n.cyl(s * .38, math.sin(a) * .3, math.cos(a) * .3, .1, .08, 'gomme', 8, rz=PI / 2, b=.02) for s in (-1, 1)]
[n.cyl(s * .4, 0, 0, .14, .12, 'carros', 12, rz=PI / 2) for s in (-1, 1)]
n = obj('pneus')
for k in range(3): n.lathe(0, .38 + k * .72, 0, [(.5, -.3), (.9, -.36), (1.06, -.2), (1.06, .2), (.9, .36), (.5, .3), (.5, -.3)], 'peint', 20, angle=40, col=(ROUGE, BLANC, ROUGE)[k])
n = obj('tribune', True)
for k in range(4): n.box(0, .7 + k * .9, -k * 1.4, 13, .24, 1.5, 'bois', .04, 1); n.box(0, .35 + k * .45, -k * 1.4 - .6, 13, .7 + k * .9, .16, 'peint', .02, 1, col=BLEU if k % 2 else BLANC)
for x in (-6.2, 0, 6.2): n.cyl(x, 5.2, -5.2, .14, 9.6, 'metal', 8); n.cyl(x, 3.4, 1.0, .14, 9.9 - 3, 'metal', 8) if x else None
for i in range(13): n.box(-6 + i, 8.6, -2.2, 1.02, .12, 8.2, 'toile', 0, col=ROUGE if i % 2 else BLANC, rx=.14)
n = obj('fanion', False, True)                   # drapeau sur mât ; couleur = carros
n.cyl(0, 2.6, 0, .07, 5.2, 'metal', 8); n.loft([[(.07 + u * 1.9, 4.95 - v * 1.2 * (1 - u * .25), .16 * math.sin(u * 6)) for v in (0, .5, 1)] for u in [i / 8 for i in range(9)]], 'fanion')
n = obj('flechevirage'); [n.box(s * 1.3, 1.0, 0, .16, 2.4, .16, 'metal', .02, 1) for s in (-1, 1)]; n.box(0, 2.3, 0, 4.0, 1.5, .16, 'peint', .06, 2, col=ROUGE)
for i in range(3): [n.box(-1.1 + i * 1.1, 2.3 + s * .26, .1, .8, .26, .05, 'peint', 0, col=BLANC, rz=-s * .72) for s in (-1, 1)]

# ---------- mer ----------
n = obj('horsbord', True, True); S = 18; Q = []
for i in range(S + 1):
    t = i / S; z = -4.4 + 9.2 * t; b = 1.75 * (1 - max(0, (t - .42) / .58) ** 2.4) * (.9 + .1 * min(1, t * 5)) + .02; y1 = 1.55 + .75 * max(0, t - .35) ** 1.5; y0 = -.55 + 1.5 * max(0, t - .7) ** 1.6 * 4
    Q.append([(b * x, y0 + (y1 - y0) * y, z + (.6 * y if t == 1 else 0)) for x, y in ((0, 0), (.6, .16), (.92, .42), (.95, .5), (1.0, 1.0))])
for s in (-1, 1):
    P2 = [[(s * x, y, z) for x, y, z in q] for q in Q]; n.loft([q[:4] for q in P2], 'peint', col=BLANC, angle=35); n.loft([q[3:] for q in P2], 'carros', angle=40)
    n.tube([(s * q[4][0], q[4][1] + .03, q[4][2]) for q in Q], .11, 'gomme', 7)
n.loft([[(-Q[0][k][0], Q[0][k][1], -4.4), (Q[0][k][0], Q[0][k][1], -4.4)] for k in range(5)], 'peint', col=BLANC)
n.loft([[(s * q[4][0] * .97, q[4][1] + .02 + .12 * (1 - abs(s)), q[4][2]) for s in (-1, -.5, 0, .5, 1)] for q in Q[9:]], 'peint', col=C(0xf7f3ea), angle=50)      # pont avant
n.loft([[(-q[4][0] * .97, .85, q[4][2]), (0, .85, q[4][2]), (q[4][0] * .97, .85, q[4][2])] for q in Q[:11]], 'bois')
for s in (-1, 1): n.loft([[(s * q[4][0] * .97, .85, q[4][2]), (s * q[4][0] * .97, q[4][1], q[4][2])] for q in Q[:11]], 'peint', col=BLANC, inside=True)
n.box(0, 1.35, -1.0, 2.2, .9, 1.5, 'peint', .2, 4, col=BLANC); n.box(0, 1.85, -1.0, 2.0, .22, 1.4, 'carros', .1, 3); n.box(0, 2.5, -1.75, 2.0, 1.4, .3, 'carros', .14, 4, rx=-.14)
n.box(0, 1.8, 1.1, 2.3, 1.1, .9, 'peint', .2, 4, col=C(0xf7f3ea)); n.torus(0, 2.45, .5, .42, .06, 'gomme', 20, 7, rx=PI / 2 - .5); n.loft([[(x, 2.3 + .95 * v, 1.5 - .55 * v - .45 * abs(x / 1.35) ** 2) for v in (0, .5, 1)] for x in (-1.35, -.9, -.45, 0, .45, .9, 1.35)], 'vitre', angle=80)
n.box(0, 1.75, -4.75, 1.05, 1.5, .9, 'peint', .28, 5, col=NOIR); n.box(0, 1.95, -4.75, 1.08, .3, .92, 'carros', .06, 2); n.box(0, .2, -4.75, .36, 2.0, .5, 'peint', .1, 2, col=GRIS); n.tube([(0, 1.9, 4.4), (0, 2.8, 4.1)], .06, 'metal', 6)
n.tube([(-1.35, 1.6, -2.6), (-1.35, 4.9, -2.9), (1.35, 4.9, -2.9), (1.35, 1.6, -2.6)], .09, 'metal', 8, smooth=3)
n = obj('boueetub', False, True)                 # grosse bouée tractée
n.torus(0, .5, 0, 1.75, .68, 'carros', 40, 18)
for k in range(8): a = k * TAU / 8; n.torus(0, .5, 0, 1.75, .695, 'gonfle', 4, 18, a0=a, a1=a + .32)
n.lathe(0, .25, 0, [(0, 0), (1.3, .02), (1.3, .1), (0, .1)], 'gomme', 28); [n.torus(s * 1.55, 1.2, .2, .3, .07, 'gomme', 14, 6, rz=PI / 2) for s in (-1, 1)]; n.torus(0, .6, 2.4, .16, .05, 'metal', 12, 6)
n = obj('porteau', False, True)                  # bouée de parcours ; couleur = carros
n.lathe(0, 0, 0, [(0, -.6), (.9, -.5), (1.3, -.05), (1.3, .25), (.95, .55), (.75, .6), (.35, 3.4), (.35, 3.6), (0, 3.7)], 'carros', 24, angle=40); n.lathe(0, 0, 0, [(1.32, .0), (1.34, .1), (1.32, .2)], 'gonfle', 24); n.lathe(0, 0, 0, [(.62, 1.5), (.53, 2.2)], 'gonfle', 24)
n = obj('embarcadere', True)
for i in range(44): n.box(0, 1.55, -17 + i * .8, 5.4, .16, .72, 'bois', .03, 1, col=(.84 + .16 * ((i * 5) % 3) / 2,) * 3)
for s in (-1, 1):
    n.box(s * 2.2, 1.35, 0, .3, .26, 35, 'bois', .03, 1, maxe=4)
    for k in range(9): z = -16.4 + k * 4.15; n.cyl(s * 2.75, .3, z, .26, 5.2, 'rondin', 12); n.torus(s * 2.75, 2.2, z, .29, .05, 'corde', 12, 5)
    for k in range(8): z = -16.4 + k * 4.15; n.tube([(s * 2.75, 2.5, z), (s * 2.75, 2.15, z + 2.07), (s * 2.75, 2.5, z + 4.15)], .05, 'corde', 5, smooth=3)

# ---------- plage ----------
def palmier(name, h, courbe, seed):
    r = random.Random(seed); n = obj(name); T, RR = spline([(0, -.4, 0), (courbe * .1, h * .3, 0), (courbe * .45, h * .7, 0), (courbe, h, 0)], 5, [.52, .36, .3, .26])
    n.tube(T, RR, 'ecorce', 9, colf=lambda c, no: (1.0, .92, .78) if int(c.y / .33) % 2 else (.72, .64, .52)); top = V(T[-1])
    for i in range(11):
        a = i * TAU / 11 + r.uniform(-.2, .2); L = r.uniform(3.9, 4.9); up = r.uniform(.5, 1.5) if i % 2 else r.uniform(-.1, .5); d = V((math.cos(a), 0, math.sin(a))); sd = V((-d.z, 0, d.x)); P, N, U, C_, T_ = [], [], [], [], []
        nerf = [top + d * L * t + V((0, up * math.sin(t * 2.2) * 1.3 - 3.0 * t * t * t - .3 * t, 0)) for t in [j / 11 for j in range(12)]]
        for j in range(1, 12):
            p = nerf[j]; q = nerf[j - 1]; t = j / 11; l = 1.25 * math.sin(PI * min(1, .18 + t * .86)) + .12; tone = (.55 + .45 * t) * r.uniform(.88, 1.08)
            for s in (-1, 1):
                b = len(P); e = p + sd * s * l + V((0, -.42 * l, 0)) + d * .35; P += [tuple(q), tuple(q.lerp(p, .92)), tuple(e)]; nn = (sd * s * .25 + V((0, 1, 0))).normalized(); N += [tuple(nn)] * 3; U += [(0, 0)] * 3; C_ += [(.16 * tone, .36 * tone, .055 * tone)] * 2 + [(.30 * tone, .52 * tone, .09 * tone)]; T_.append((b, b + 1, b + 2))
        n.raw('palme', P, N, U, C_, T_)
    for i in range(4): a = i * 1.7; n.ball(top.x + math.cos(a) * .38, top.y - .35, math.sin(a) * .38, .27, .3, .27, 'peint', 10, 7, col=C(0x6b4426))
    return n
palmier('palmier1', 8.6, 1.6, 1); palmier('palmier2', 7.0, -2.4, 2); palmier('palmier3', 10.2, .8, 3)
def parasol(name, c1):
    n = obj(name); n.cyl(0, 2.3, 0, .08, 5.0, 'blanc', 10)
    for i in range(10): a0, a1 = i * TAU / 10, (i + 1) * TAU / 10; n.loft([[(math.sin(a0 + (a1 - a0) * j / 3) * r, y - .05 * math.sin(PI * j / 3) * r, math.cos(a0 + (a1 - a0) * j / 3) * r) for r, y in ((2.7, 3.75), (1.9, 4.35), (1.0, 4.72), (.05, 4.9))] for j in range(4)], 'toile', col=c1 if i % 2 else BLANC)
    n.ball(0, 5.0, 0, .13, .16, .13, 'blanc', 9, 6)
parasol('parasol1', C(0xe8412f)); parasol('parasol2', C(0x1f8fd0)); parasol('parasol3', C(0xf6b01e))
n = obj('transat')
for s in (-1, 1): n.tube([(s * .75, .75, 1.7), (s * .75, .8, -.6), (s * .75, 1.95, -1.9)], .07, 'bois', 7); n.tube([(s * .75, .75, 1.4), (s * .75, 0, 1.7)], .06, 'bois', 6); n.tube([(s * .75, .8, -.4), (s * .75, 0, -.8)], .06, 'bois', 6); n.tube([(s * .75, 1.4, -1.3), (s * .75, 0, -1.7)], .05, 'bois', 6)
for i in range(6): x = -.62 + i * .25; n.loft([[(x + u * .125, y, z) for u in (-1, 1)] for z, y in ((1.65, .82), (.6, .7), (-.55, .84), (-1.2, 1.4), (-1.85, 1.95))], 'toile', col=BLANC if i % 2 else C(0x1f8fd0), angle=80)
def serviette(name, a, b):
    n = obj(name, False, True)
    for i in range(8): n.box(0, .04, -1.75 + i * .5, 1.9, .05, .5, 'tissu2', .01, 1, col=a if i % 2 else b)
serviette('serviette1', C(0xf06a8a), C(0xfff2dc)); serviette('serviette2', C(0x35a69a), C(0xfff2dc))
n = obj('chateau'); r = random.Random(2)
n.lathe(0, 0, 0, [(2.0, 0), (1.75, .35), (0, .4)], 'sablem', 24, angle=60); n.box(0, .75, 0, 1.9, .9, 1.9, 'sablem', .06, 2)
for a in (-1, 1):
    for b in (-1, 1): n.lathe(a * .95, .3, b * .95, [(.46, 0), (.38, 1.35), (.46, 1.4), (.46, 1.6), (0, 1.6)], 'sablem', 14, angle=35); n.lathe(a * .95, 1.9, b * .95, [(.46, 0), (0, .75)], 'sablem', 14); n.cyl(a * .95, 2.8, b * .95, .02, .6, 'bois', 4); n.box(a * .95 + .16, 2.98, b * .95, .32, .22, .02, 'toile', 0, col=(ROUGE, JAUNE, BLEU, VERT)[(a + 1) + (b + 1) // 2])
n.lathe(0, 1.1, 0, [(.62, 0), (.5, 1.5), (.62, 1.55), (.62, 1.8), (0, 1.8)], 'sablem', 16, angle=35); n.lathe(0, 2.9, 0, [(.62, 0), (0, 1.0)], 'sablem', 16)
n.lathe(2.5, .0, .6, [(0, 0), (.34, 0), (.45, .8), (.5, .82), (.38, .82), (.3, .1), (0, .1)], 'peint', 16, col=ROUGE); n.torus(2.5, .82, .6, .44, .03, 'blanc', 16, 5, rx=PI / 2, a0=PI / 2, a1=PI * 1.5)
n = obj('ballon', False, True)
for k in range(6): n.lathe(0, 0, 0, [(math.sin(PI * i / 12) * .8, -math.cos(PI * i / 12) * .8) for i in range(13)], 'peint', 5, a0=k * TAU / 6, a1=(k + 1) * TAU / 6, angle=80, col=(ROUGE, BLANC, JAUNE, BLANC, BLEU, BLANC)[k])
n = obj('surf'); n.loft([[(-w, y, 0), (-w * .6, y, .1), (w * .6, y, .1), (w, y, 0), (w * .6, y, -.06), (-w * .6, y, -.06)] for y, w in ((-.3, .28), (.3, .5), (1.6, .64), (3.0, .56), (3.9, .3), (4.25, .04))], 'carros', close=True, cap0=True, cap1=True, angle=60); n.box(0, 1.9, .105, .14, 3.4, .02, 'peint', 0, col=BLANC)
n = obj('glacier', True)                          # marchand de glaces
n.box(0, 1.5, 0, 5.4, 2.4, 2.8, 'peint', .2, 4, col=C(0xffd3df)); n.box(0, 2.75, .2, 5.8, .2, 3.4, 'peint', .08, 2, col=BLANC); [n.box(-2.4 + i * .6, 1.4, 1.43, .3, 2.0, .04, 'peint', 0, col=BLANC) for i in range(9)]
[n.cyl(a * 2.6, 4.2, b * 1.3, .07, 3.0, 'blanc', 8) for a in (-1, 1) for b in (-1, 1)]
for i in range(9): n.box(-2.8 + i * .7, 5.7, 0, .71, .14, 4.2, 'toile', 0, col=C(0xf07fa6) if i % 2 else BLANC); n.box(-2.8 + i * .7, 5.4, 2.1, .71, .55, .06, 'toile', 0, col=C(0xf07fa6) if i % 2 else BLANC)
n.lathe(0, 5.8, 0, [(0, 0), (.12, .1), (.75, 2.0), (.8, 2.05)], 'peint', 18, col=C(0xd99a4e)); [n.ball(x, y, z, .62, .56, .62, 'peint', 16, 11, col=C(c)) for x, y, z, c in ((-.32, 8.1, .1, 0xff9ab8), (.36, 8.15, -.05, 0xfff1cf), (0, 8.8, .05, 0x8a5230))]; n.ball(.05, 9.45, .05, .16, .16, .16, 'peint', 10, 7, col=ROUGE)
for i in range(4): n.lathe(-1.6 + i * .5, 2.85, .9, [(0, 0), (.13, .5)], 'peint', 10, col=C(0xd99a4e)); n.ball(-1.6 + i * .5, 3.45, .9, .17, .17, .17, 'peint', 10, 7, col=C((0xff9ab8, 0xbfe8b0, 0xfff1cf, 0x8a5230)[i]))
for s in (-1, 1): n.lathe(s * 1.8, .7, 1.5, [(.45, -.1), (.68, -.1), (.68, .1), (.45, .1), (.45, -.1)], 'gomme', 20, rx=PI / 2, angle=40); [n.box(s * 1.8, .7, 1.5, .08, 1.1, .08, 'blanc', 0, rz=k * PI / 4) for k in range(4)]

# ---------- acrobranche ----------
n = obj('pieds', True, True)                     # un étage de charpente (6 de haut), empilable
for a in (-1, 1):
    for b in (-1, 1): n.cyl(a * 2.6, 3, b * 2.6, .32, 6.1, 'rondin', 11, b=.02, maxe=2.2)
for s in (-1, 1):
    for u in (-1, 1): n.tube([(-u * 2.6, .4, s * 2.6), (u * 2.6, 5.6, s * 2.6)], .13, 'bois', 7); n.tube([(s * 2.6, .4, -u * 2.6), (s * 2.6, 5.6, u * 2.6)], .13, 'bois', 7)
    n.box(0, 5.85, s * 2.6, 5.4, .26, .26, 'bois', .03, 1); n.box(s * 2.6, 5.85, 0, .26, .26, 5.4, 'bois', .03, 1)
n = obj('perchoir', True, True)                  # plateforme : sol à y = 0, ouverte devant (+z) et derrière (−z)
for i in range(12): n.box(-3.85 + i * .7, -.12, 0, .66, .24, 8.4, 'bois', .04, 1, col=(.82 + .18 * ((i * 5) % 3) / 2,) * 3, maxe=3)
for s in (-1, 1):
    n.box(0, -.4, s * 2.6, 8.4, .34, .34, 'bois', .04, 1)
    for z in (-4, -1.35, 1.35, 4): n.cyl(s * 4, .9, z, .15, 2.0, 'rondin', 9)
    for y in (.7, 1.7): n.tube([(s * 4, y, -4), (s * 4, y, 4)], .08, 'corde', 6)
    for i in range(12): n.tube([(s * 4, .7, -4 + i * .7), (s * 4, 1.7, -3.65 + i * .7)], .03, 'corde', 4); n.tube([(s * 4, 1.7, -4 + i * .7), (s * 4, .7, -3.65 + i * .7)], .03, 'corde', 4)
    for z in (-1, 1): n.cyl(s * 2.6, 4.2, z * 2.6, .24, 8.8, 'rondin', 10)
n.box(0, 8.3, 2.6, 6.4, .5, .5, 'rondin', .08, 2); n.box(0, 8.3, -2.6, 6.4, .5, .5, 'rondin', .08, 2)
for s in (-1, 1): n.box(s * 1.9, 9.8, 0, 5.2, .2, 9.2, 'planche2', .04, 1, rz=-s * .62, maxe=2.4); [n.box(s * (.35 + i * .72), 11.0 - i * .52, 0, .82, .1, 9.4, 'planche', .03, 1, rz=-s * .56, col=(.8 + .2 * (i % 2),) * 3, maxe=3) for i in range(6)]
n = obj('poulie', False, True)                   # origine : le câble
n.box(0, -.1, 0, .3, .7, 1.2, 'peint', .1, 3, col=ROUGE); [n.cyl(0, .16, z, .2, .36, 'metal', 14, rz=PI / 2) for z in (-.36, .36)]; n.tube([(0, -.4, 0), (0, -1.5, 0)], .07, 'corde', 7); n.tube([(-.95, -1.5, 0), (.95, -1.5, 0)], .09, 'gomme', 9); [n.ball(s * .95, -1.5, 0, .13, .13, .13, 'gomme', 9, 6) for s in (-1, 1)]
n = obj('planchette', False, True); n.box(0, 0, 0, 2.6, .16, .72, 'bois', .05, 2); [n.torus(s * 1.2, .06, 0, .1, .04, 'corde', 10, 5) for s in (-1, 1)]
n = obj('nacelle', False, True)
for i in range(6): n.box(-1.75 + i * .7, .1, 0, .66, .2, 4.2, 'bois', .03, 1)
for s in (-1, 1): [n.box(s * 2.0, .5 + k * .5, 0, .14, .3, 4.2, 'planche2', .03, 1) for k in range(3)]; n.box(0, 1.5, s * 2.05, 4.0, .16, .14, 'planche2', .03, 1) if s < 0 else None; [n.tube([(s * 2.0, 0, z * 2), (s * .1, 7.0, 0)], .05, 'corde', 5) for z in (-1, 1)]
n.torus(0, 7.1, 0, .24, .08, 'metal', 14, 7, rx=PI / 2)
n = obj('matelas'); n.box(0, .7, 0, 7, 1.4, 3, 'peint', .3, 4, col=BLEU); [n.box(s * 1.6, .7, 1.52, .5, 1.3, .06, 'peint', .02, 1, col=BLANC) for s in (-1, 1)]

# ---------- divers ----------
n = obj('etoile', False, True); P_ = [(math.sin(k * PI / 5) * (1.0 if k % 2 == 0 else .48), math.cos(k * PI / 5) * (1.0 if k % 2 == 0 else .48)) for k in range(10)]; n.plate(0, 0, -.19, P_, .38, 'etoile', .15, 3)
n = obj('panneau')
n.cyl(0, 2.6, 0, .2, 5.6, 'rondin', 10)
for i, (c, s) in enumerate(((0x2a6fc0, 1), (0xd2502f, -1), (0x1d9aa0, 1), (0x3c8a46, -1))): n.plate(-1.6, 4.55 - i * .85, .2, [(0, 0), (3.0, 0), (3.6, .34), (3.0, .68), (0, .68)] if s > 0 else [(.2, 0), (3.2, 0), (3.2, .68), (.2, .68), (-.4, .34)], .14, 'peint', .04, 1, col=C(c))
n.ball(0, 5.55, 0, .5, .24, .5, 'neige', 14, 9)
n = obj('casque', False, True)                   # casque posé sur la tête (origine : pivot de la tête)
n.lathe(0, 0, 0, [(1.0, 0), (1.02, .12), (.9, .52), (.55, .84), (0, .96)], 'carros', 26, angle=80); n.torus(0, .02, 0, 1.0, .07, 'gomme', 28, 7); n.box(0, .5, .0, .2, .95, 1.75, 'peint', .08, 3, col=BLANC)

for q in OUT: bake_ao(q, 22, 3.2 if q.name in BIG else 1.1, 1.0, .38, skip=('verre', 'vitre', 'neon', 'glace', 'palme', 'fanion', 'etoile'), ground=q.name not in FREE)
write_glb(sys.argv[1], OUT)

# sapins enneigés : ceux de la forêt, avec une matière « feuilleneige »
src = os.path.join(os.path.dirname(os.path.abspath(sys.argv[1])), '..', 'monde', 'nature.glb'); b = open(src, 'rb').read(); m = struct.unpack('<I', b[12:16])[0]; J = json.loads(b[20:20 + m]); B = b[28 + m:]
K = {**{k: J[k] for k in ('asset', 'extensionsUsed', 'extensionsRequired') if k in J}, 'scene': 0, 'scenes': [{'nodes': []}], 'nodes': [], 'meshes': [], 'materials': [dict(x) for x in J['materials']], 'accessors': [], 'bufferViews': []}; buf = bytearray()
for x in K['materials']:
    if x['name'] == 'feuille': x['name'] = 'feuilleneige'
def acc(i):
    A = dict(J['accessors'][i]); W = dict(J['bufferViews'][A['bufferView']]); d = B[W.get('byteOffset', 0):W.get('byteOffset', 0) + W['byteLength']]
    while len(buf) % 4: buf.append(0)
    W['byteOffset'] = len(buf); buf.extend(d); K['bufferViews'].append(W); A['bufferView'] = len(K['bufferViews']) - 1; K['accessors'].append(A); return len(K['accessors']) - 1
def cp(i, nom=None):
    N = dict(J['nodes'][i]); idx = len(K['nodes']); K['nodes'].append(N)
    if nom: N['name'] = nom
    if 'mesh' in N: K['meshes'].append({'primitives': [{**p, 'attributes': {k: acc(v) for k, v in p['attributes'].items()}, 'indices': acc(p['indices'])} for p in J['meshes'][N['mesh']]['primitives']]}); N['mesh'] = len(K['meshes']) - 1
    if 'children' in N: N['children'] = [cp(c) for c in N['children']]
    return idx
for i in J['scenes'][0]['nodes']:
    nm = J['nodes'][i]['name']
    if nm in ('sapin1', 'sapin1_l', 'sapin2', 'sapin2_l'): K['scenes'][0]['nodes'].append(cp(i, 'neige' + nm))
while len(buf) % 4: buf.append(0)
K['buffers'] = [{'byteLength': len(buf)}]; js = json.dumps(K, separators=(',', ':')).encode(); js += b' ' * (-len(js) % 4)
open(os.path.join(os.path.dirname(sys.argv[1]), 'sapins.glb'), 'wb').write(struct.pack('<III', 0x46546C67, 2, 28 + len(js) + len(buf)) + struct.pack('<II', len(js), 0x4E4F534A) + js + struct.pack('<II', len(buf), 0x004E4942) + buf)
