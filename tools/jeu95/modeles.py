"""Modèles du Jeu du 95 : kart, patins, voitures, train, petit matériel de course.
Même chaîne que tools/monde (lib.py). Avant du modèle vers +z, origine au sol.
python tools/jeu95/modeles.py game/assets/jeu95/karts.glb"""
import sys, os, math
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'monde'))
from lib import *
import lib
lib.TEXTURED = {'bois', 'planche'}
OUT = []; PI = math.pi; BIG = set(); FREE = set(); C = srgb
BLANC, ROUGE, BLEU, JAUNE, VERT, ORANGE, NOIR, GRIS = map(C, (0xf4f3ee, 0xd22f2f, 0x2a6fc0, 0xf6bd22, 0x3c9a4a, 0xf07a22, 0x181b20, 0x9aa5ae))
def obj(name, big=False, free=False):
    n = Node(name); OUT.append(n); (big and BIG.add(name)); (free and FREE.add(name)); return n

# ---------- kart (échelle du caneton : 4,7 de haut debout) ----------
n = obj('kart', False, True)
def tuy(P, r=.075, m='metal'): n.tube(P, r, m, 8, smooth=3)
for s in (-1, 1):                                # châssis en tubes
    tuy([(s * .62, .34, -2.0), (s * .72, .34, -.8), (s * .8, .34, .5), (s * .5, .34, 1.7), (s * .42, .36, 2.25)])
    tuy([(s * 1.45, .34, -.95), (s * 1.55, .34, 0), (s * 1.4, .34, .95)])
    tuy([(s * .75, .34, -.7), (s * 1.5, .34, -.75)]); tuy([(s * .75, .34, .7), (s * 1.45, .34, .75)])
for z in (-1.7, -.9, .1, 1.2): n.cyl(0, .34, z, .07, 1.5, 'metal', 10, rz=PI / 2)
n.box(0, .31, .75, 1.3, .05, 2.5, 'gomme', .02, 1)
n.cyl(0, .56, -1.72, .09, 3.0, 'metal', 14, rz=PI / 2); n.cyl(.52, .56, -1.72, .3, .05, 'metal', 24, rz=PI / 2); n.cyl(-.35, .56, -1.72, .36, .06, 'metal', 24, rz=PI / 2)
# pontons latéraux profilés
for s in (-1, 1):
    sec = []
    for z, w, h, x in ((-1.0, .30, .22, 1.28), (-.85, .62, .42, 1.3), (-.2, .74, .5, 1.34), (.55, .72, .46, 1.34), (1.0, .5, .3, 1.28), (1.12, .3, .16, 1.24)):
        sec.append([(s * (x + math.cos(a) * w / 2 * (1 if abs(math.cos(a)) < .9 else .96)), .5 + math.sin(a) * h / 2, z) for a in [TAU * i / 16 for i in range(16)]])
    n.loft(sec if s > 0 else sec, 'carros', close=True, cap0=True, cap1=True, angle=50)
    n.box(s * 1.34, .745, -.1, .34, .03, 1.1, 'peint', .01, 1, col=BLANC); n.box(s * 1.72, .5, -.1, .03, .16, 1.2, 'peint', .01, 1, col=NOIR)
# bouclier avant arrondi
sec = []
for i in range(17):
    a = -1.25 + 2.5 * i / 16; x, z = math.sin(a) * 1.42, 1.62 + math.cos(a) * 1.02 - .1; k = 1 - .25 * abs(a) / 1.25; nx, nz = math.sin(a), math.cos(a)
    sec.append([(x + nx * dx * k, .5 + dy * k, z + nz * dx * k) for dx, dy in ((-.16, -.2), (.06, -.25), (.2, -.12), (.22, .06), (.1, .24), (-.14, .27))])
n.loft(sec, 'carros', close=True, cap0=True, cap1=True, angle=55)
# museau avec numéro
n.loft([[(x * w, y0 + .08 * math.cos(x * 1.4), z) for x in [i / 6 - 1 for i in range(13)]] + [(x * w, y0 - .1, z) for x in [1 - i / 6 for i in range(13)]] for z, y0, w in ((2.25, .66, .42), (1.7, .92, .5), (1.05, 1.32, .52), (.82, 1.52, .5))], 'carros', close=True, cap0=True, cap1=True, angle=50)
n.box(0, 1.22, 1.44, .62, .04, .62, 'peint', .015, 1, col=BLANC, rx=.62)
# siège baquet
P = [(.46, .42), (.6, .5), (.66, .75), (.62, 1.15), (.58, 1.55), (.5, 1.82)]
n.loft([[(math.sin(a) * w, y + .02 * math.cos(a) ** 2, -.62 - .16 * (y - .42) - math.cos(a) * .46 * (.7 + .3 * min(1, (y - .4) * 2))) for a in [-1.75 + 3.5 * i / 14 for i in range(15)]] + [(math.sin(a) * (w - .07), y, -.62 - .16 * (y - .42) - math.cos(a) * .39 * (.7 + .3 * min(1, (y - .4) * 2))) for a in [1.75 - 3.5 * i / 14 for i in range(15)]] for w, y in P], 'gomme', close=True, cap0=True, cap1=True, angle=60)
n.box(0, .44, -.42, .98, .12, .95, 'gomme', .05, 2); n.box(0, 1.2, -1.1, .5, .7, .06, 'peint', .02, 1, col=ROUGE, rx=-.16)
# moteur, échappement, réservoir
n.box(.98, .82, -1.02, .5, .62, .56, 'metal', .06, 2)
for i in range(6): n.box(.98, .64 + i * .085, -1.02, .6, .03, .66, 'metal', .01, 1)
n.cyl(.98, 1.24, -1.02, .17, .22, 'peint', 16, col=ROUGE); n.box(.98, .8, -.62, .3, .34, .26, 'gomme', .04, 2)
n.tube([(.98, .72, -1.3), (1.0, .7, -1.62), (.7, .82, -2.0), (0, .86, -2.12), (-.5, .86, -2.12)], [.09, .1, .15, .19, .19], 'metal', 12, smooth=4); n.cyl(-.75, .86, -2.12, .09, .5, 'metal', 12, rz=PI / 2)
n.box(0, .62, .42, .52, .46, .4, 'vitre', .08, 3); n.cyl(0, .88, .42, .1, .08, 'gomme', 12)
# pare-chocs arrière et feux
n.tube([(-1.5, .56, -2.05), (-1.35, .6, -2.42), (0, .62, -2.5), (1.35, .6, -2.42), (1.5, .56, -2.05)], .15, 'gomme', 10, smooth=3)
for s in (-1, 1): n.box(s * .8, .64, -2.62, .4, .14, .06, 'neon', .02, 1, col=C(0xe0261c)); n.tube([(s * .5, .34, 1.7), (s * .95, .52, 1.52)], .06, 'metal', 8); n.box(s * .35, .52, 1.7, .22, .4, .06, 'metal', .02, 1, rx=-.4)
n.cyl(0, 1.02, .72, .05, 1.25, 'metal', 10, rx=-.95)
n = obj('volant', False, True)
n.torus(0, 0, 0, .43, .062, 'gomme', 28, 9, rx=PI / 2); n.cyl(0, 0, -.02, .12, .08, 'metal', 14, rx=PI / 2)
for a in (.0, 2.2, 4.08): n.box(math.sin(a) * .22, math.cos(a) * .22, 0, .07, .42, .04, 'metal', .015, 1, rz=-a)
n = obj('roue5', False, True)                    # pneu slick, jante claire
n.lathe(0, 0, 0, [(.27, -.24), (.46, -.27), (.545, -.2), (.56, -.06), (.56, .06), (.545, .2), (.46, .27), (.27, .24)], 'gomme', 28, rz=PI / 2, angle=42)
for s in (-1, 1):
    n.lathe(0, 0, 0, [(.29, .2 * s), (.3, .23 * s), (.24, .2 * s), (.1, .12 * s), (0, .12 * s)], 'metal', 24, rz=PI / 2, angle=40); n.torus(s * .272, 0, 0, .4, .012, 'peint', 28, 5, rz=PI / 2, col=JAUNE)
    for k in range(5): a = k * TAU / 5; n.cyl(s * .16, math.sin(a) * .13, math.cos(a) * .13, .025, .05, 'gomme', 7, rz=PI / 2, b=.005)

# ---------- patins (origine : la cheville du caneton) ----------
n = obj('patin', False, True)
n.box(0, -.40, .13, .56, .09, 1.05, 'metal', .03, 2)
n.box(0, -.335, .13, .7, .07, 1.1, 'carros', .03, 2); n.lathe(0, -.36, .5, [(.35, -.02), (.37, .02), (.35, .14), (.28, .17)], 'carros', 20, a0=-1.5, a1=1.5, angle=40)
n.box(0, -.12, .22, .82, .12, .2, 'peint', .04, 2, col=BLANC); n.box(.42, -.12, .22, .06, .2, .24, 'metal', .02, 1)
for z in (-.24, .5):
    n.cyl(0, -.50, z, .035, .72, 'metal', 8, rz=PI / 2); n.box(0, -.45, z, .2, .1, .16, 'metal', .02, 1)
    for s in (-1, 1): n.cyl(s * .31, -.515, z, .15, .19, 'peint', 20, rz=PI / 2, b=.05, bs=3, col=C(0xff5fa2)); n.cyl(s * .31, -.515, z, .06, .205, 'metal', 12, rz=PI / 2)
n.ball(0, -.47, .74, .1, .09, .09, 'peint', 12, 8, col=C(0xff5fa2))

# ---------- matériel ----------
n = obj('cone'); n.box(0, .05, 0, .9, .1, .9, 'gomme', .03, 2)
n.lathe(0, .1, 0, [(.34, 0), (.27, .35), (.265, .36), (.17, .85), (.165, .86), (.07, 1.35), (0, 1.36)], 'peint', 20, angle=35, colf=lambda c, no: BLANC if .46 < c.y < .8 or 1.05 < c.y < 1.25 else ORANGE)
n = obj('barriere'); W_ = 4.0                     # bloc rouge et blanc, bord de circuit
n.loft([[(x, 0, .42), (x, .16, .42), (x, .5, .2), (x, 1.15, .13), (x, 1.15, -.13), (x, .5, -.2), (x, .16, -.42), (x, 0, -.42)] for x in (-W_ / 2, -W_ / 2 + .05, W_ / 2 - .05, W_ / 2)], 'peint', close=True, cap0=True, cap1=True, angle=30, col=BLANC)
n = obj('barriereR'); n.loft([[(x, 0, .42), (x, .16, .42), (x, .5, .2), (x, 1.15, .13), (x, 1.15, -.13), (x, .5, -.2), (x, .16, -.42), (x, 0, -.42)] for x in (-W_ / 2, -W_ / 2 + .05, W_ / 2 - .05, W_ / 2)], 'peint', close=True, cap0=True, cap1=True, angle=30, col=ROUGE)
n = obj('rampe')                                  # tremplin de skate, montée vers +z, sans marche au départ
prof = [(-3.2, -.12), (-3.2, .0), (-2.2, .1), (-1.0, .36), (.2, .8), (1.3, 1.32), (1.3, -.12)]
n.plate(-2.2, 0, 0, [(-z, y) for z, y in prof], 4.4, 'planche', .03, 1, ry=PI / 2, maxe=1.2)
for s in (-1, 1): n.tube([(s * 2.22, y + .03, z) for z, y in prof[1:-1]], .06, 'carros', 8, smooth=3)
n.box(0, 1.33, 1.28, 4.4, .06, .12, 'metal', .02, 1)
for k in range(3): n.plate(0, .3 + k * .36, -.7 + k * .72, [(-.5, 0), (0, .42), (.5, 0), (.5, .2), (0, .62), (-.5, .2)], .03, 'peint', 0, rx=-PI / 2 - .38, col=JAUNE)
n = obj('turbo')                                  # plaque d’accélération, à plat
n.box(0, .04, 0, 4.2, .08, 3.2, 'gomme', .03, 1)
for k in range(3): n.plate(0, .085, -1.25 + k * .95, [(-1.6, 0), (0, .8), (1.6, 0), (1.6, .38), (0, 1.18), (-1.6, .38)], .02, 'neon', 0, rx=-PI / 2, col=C(0xffc21a))
n = obj('panneau95', True)                        # grand panneau d’activité
for s in (-1, 1): n.cyl(s * 1.5, 1.6, 0, .09, 3.4, 'metal', 12)
n.box(0, 3.0, 0, 3.7, 1.7, .16, 'peint', .06, 2, col=BLEU); n.box(0, 3.0, .09, 3.4, 1.4, .03, 'peint', .02, 1, col=BLANC)
n = obj('abribus', True)
for x in (-2.6, 2.6): n.box(x, 2.1, -.9, .14, 4.2, .14, 'metal', .03, 1); n.box(x, 2.1, .7, .1, 4.2, .1, 'metal', .02, 1); n.box(x, 2.1, -.1, .05, 3.2, 1.5, 'vitre', 0)
n.box(0, 4.3, 0, 6.0, .2, 2.6, 'gomme', .08, 2); n.box(0, 2.1, -.95, 5.1, 3.3, .05, 'vitre', 0); n.box(0, .85, -.6, 3.6, .1, .7, 'bois', .03, 1); [n.box(x, .42, -.6, .1, .8, .5, 'metal', .02, 1) for x in (-1.4, 1.4)]; n.box(2.2, 2.2, -.88, .9, 1.5, .04, 'peint', .01, 1, col=VERT)
n = obj('stop'); n.cyl(0, 1.7, 0, .06, 3.4, 'metal', 10)
n.plate(0, 3.5, .06, [(math.sin(a) * .62, math.cos(a) * .62) for a in [PI / 8 + k * PI / 4 for k in range(8)]], .05, 'peint', .01, 1, col=ROUGE); n.box(0, 3.5, .12, .84, .22, .02, 'peint', 0, col=BLANC)
n = obj('boite'); n.box(0, 1.1, 0, .8, .9, .6, 'peint', .1, 2, col=JAUNE); n.box(0, .35, 0, .2, .7, .2, 'metal', .03, 1); n.box(0, 1.3, .31, .5, .08, .02, 'gomme', 0)

# ---------- voitures garées (1,6 unité par mètre) ----------
def auto(name, L, hc, ht, prof_h, low):
    """silhouette tendue : caisse bombée, pavillon vitré, passages de roue"""
    lib.LOW[0] = False; n = obj(name + ('_l' if low else ''), True); w = 1.42; seg = 4 if low else 9
    def sec(z, y0, y1, wd, r): return [(-wd + r * .4, y0, z), (-wd, y0 + r, z), (-wd * 1.0, (y0 + y1) / 2, z), (-wd + r * .35, y1 - r * .3, z), (-wd + r * 1.4, y1, z), (wd - r * 1.4, y1, z), (wd - r * .35, y1 - r * .3, z), (wd, (y0 + y1) / 2, z), (wd, y0 + r, z), (wd - r * .4, y0, z)]
    S_ = [sec(z * L / 2, .34 if abs(z) < .97 else .5, y, w * k, .22) for z, y, k in prof_h]
    n.loft(S_, 'carros', close=True, cap0=True, cap1=True, angle=32)
    z0, z1, z2, z3 = ht; g = lambda y, k: [(-w * k, y), (w * k, y)]
    cab = [[(-w * .93, hc[0], z0 * L / 2), (w * .93, hc[0], z0 * L / 2), (w * .93, hc[0], z3 * L / 2), (-w * .93, hc[0], z3 * L / 2)], [(-w * .76, hc[1] - .05, z1 * L / 2), (w * .76, hc[1] - .05, z1 * L / 2), (w * .76, hc[1] - .05, z2 * L / 2), (-w * .76, hc[1] - .05, z2 * L / 2)]]
    n.loft(cab, 'vitre2', close=True, angle=20)
    zm, zl = (z1 + z2) / 2 * L / 2, (z2 - z1) * L / 2; n.box(0, hc[1] - .02, zm, w * 1.56, .13, zl * 1.04, 'carros', .06, 1 if low else 3)
    if not low:
        for s in (-1, 1):
            for a, b in (((s * w * .92, hc[0], z0 * L / 2), (s * w * .76, hc[1], z1 * L / 2)), ((s * w * .92, hc[0], z3 * L / 2), (s * w * .76, hc[1], z2 * L / 2)), ((s * w * .945, hc[0], (z0 + z3) / 2 * L / 2), (s * w * .775, hc[1], (z1 + z2) / 2 * L / 2))): n.tube([a, b], .065, 'carros', 6)
            n.box(s * w * .99, 1.12, z3 * L / 2 * .8, .22, .2, .16, 'carros', .05, 2, ); n.box(s * w * 1.005, 1.0, 0, .02, .05, L * .5, 'gomme', 0); n.box(s * w * 1.0, 1.16, -.2, .04, .06, .3, 'metal', .01, 1)
            n.box(s * w * .68, .98, L / 2 - .10, .5, .24, .14, 'neon', .06, 2, col=C(0xfff6d8)); n.box(s * w * .72, 1.02, -L / 2 + .08, .42, .3, .12, 'neon', .05, 2, col=C(0xc81e18))
        n.box(0, .62, L / 2 - .02, 1.5, .24, .08, 'gomme', .03, 1); n.box(0, .8, L / 2 + .0, .78, .17, .05, 'peint', .01, 1, col=BLANC); n.box(0, .85, -L / 2 - .0, .78, .17, .05, 'peint', .01, 1, col=JAUNE)
    for z in (-.60, .61):
        for s in (-1, 1): n.lathe(s * (w - .13), .5, z * L / 2, [(.3, -.16), (.46, -.17), (.5, -.1), (.5, .1), (.46, .17), (.3, .16)], 'gomme', 10 if low else 22, rz=PI / 2, angle=40); n.cyl(s * (w - .0), .5, z * L / 2, .31, .06, 'metal', 8 if low else 20, rz=PI / 2, b=.02)
        if not low: n.lathe(0, .5, z * L / 2, [(.6, -w - .005), (.6, w + .005)], 'gomme', 20, rz=PI / 2, a0=0, a1=PI)
for low in (False, True):
    auto('citadine', 6.2, (1.36, 2.38), (-.93, -.74, .22, .60), [(-1, 1.0, .82), (-.96, 1.3, .95), (-.6, 1.38, 1), (.3, 1.4, 1), (.62, 1.28, .99), (.9, 1.08, .93), (1, .85, .76)], low)
    auto('berline', 7.2, (1.36, 2.3), (-.68, -.4, .16, .48), [(-1, 1.0, .82), (-.97, 1.3, .94), (-.62, 1.36, 1), (.3, 1.38, 1), (.55, 1.3, .99), (.9, 1.06, .93), (1, .82, .74)], low)
    auto('suv', 7.0, (1.62, 2.78), (-.95, -.8, .22, .54), [(-1, 1.1, .85), (-.97, 1.55, .96), (-.6, 1.62, 1), (.3, 1.64, 1), (.58, 1.54, .99), (.9, 1.35, .95), (1, 1.0, .8)], low)

# ---------- train de banlieue ----------
n = obj('rame', True); L = 40
n.loft([[(-2.2, 1.2, z), (-2.3, 2.0, z), (-2.3, 4.6, z), (-2.0, 5.7, z), (-1.0, 6.2, z), (1.0, 6.2, z), (2.0, 5.7, z), (2.3, 4.6, z), (2.3, 2.0, z), (2.2, 1.2, z)] for z in (-L / 2, 0, L / 2)], 'peint', close=True, cap0=True, cap1=True, angle=30, col=C(0xeef1f4))
for s in (-1, 1):
    n.box(s * 2.31, 3.9, 0, .04, 1.4, L - 2, 'vitre2', 0); n.box(s * 2.32, 2.5, 0, .04, .5, L - .6, 'peint', 0, col=C(0x1f5fbf)); n.box(s * 2.2, 5.3, 0, .1, .3, L - .6, 'peint', 0, col=C(0x1f5fbf), rz=s * .45)
    for z in (-13, -4.5, 4.5, 13): n.box(s * 2.34, 3.1, z, .06, 3.3, 2.4, 'peint', .02, 1, col=C(0xf0c22e)); n.box(s * 2.38, 3.9, z, .04, 1.3, 1.6, 'vitre2', 0)
    for z in (-15.5, -12, 12, 15.5): n.cyl(s * 1.4, .75, z, .72, .3, 'gomme', 18, rz=PI / 2)
n.box(0, 1.0, 0, 3.6, .7, L - 4, 'gomme', .1, 1); n.box(0, 6.4, 6, 2.4, .5, 7, 'metal', .1, 1); n.box(0, 6.4, -8, 2.4, .5, 6, 'metal', .1, 1)
n = obj('motrice', True); L = 14
n.loft([[(x * w, 1.2 + (y - 1.2) * h, z) for x, y in ((-2.2, 1.2), (-2.3, 2.0), (-2.3, 4.6), (-2.0, 5.7), (-1.0, 6.2), (1.0, 6.2), (2.0, 5.7), (2.3, 4.6), (2.3, 2.0), (2.2, 1.2))] for z, w, h in ((-7, 1, 1), (3.6, 1, 1), (5.4, .97, .95), (6.6, .88, .72), (7.2, .72, .42))], 'peint', close=True, cap0=True, cap1=True, angle=35, col=C(0xeef1f4))
n.loft([[(x * 1.55, 5.65, 5.0) for x in (-1, 1)] + [(x * 1.7, 3.95, 6.72) for x in (1, -1)], [(x * 1.55, 5.75, 5.06) for x in (-1, 1)] + [(x * 1.7, 4.05, 6.82) for x in (1, -1)]], 'vitre2', close=True, cap0=True, cap1=True, angle=20)
for s in (-1, 1): n.box(s * 1.3, 2.4, 6.98, .6, .3, .3, 'neon', .08, 2, col=C(0xfff6d8)); n.box(s * 2.31, 3.9, -2, .04, 1.4, 7, 'vitre2', 0); n.box(s * 2.32, 2.5, -1.5, .04, .5, 10.5, 'peint', 0, col=C(0x1f5fbf)); [n.cyl(s * 1.4, .75, z, .72, .3, 'gomme', 18, rz=PI / 2) for z in (-3.5, 0)]
n.box(0, 1.0, -.5, 3.6, .7, 12, 'gomme', .1, 1)

for q in OUT: bake_ao(q, 26, 2.6 if q.name in BIG else .9, 1.0, .4, skip=('vitre', 'vitre2', 'neon'), ground=q.name not in FREE)
os.makedirs(os.path.dirname(sys.argv[1]), exist_ok=True); write_glb(sys.argv[1], OUT)
