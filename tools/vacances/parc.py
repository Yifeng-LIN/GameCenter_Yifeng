"""Modèles des nouvelles activités : îles volantes, bonbons, forêt géante, grotte, fête foraine, luge, parapente.
Même chaîne que loisirs.py. python3 tools/vacances/parc.py game/assets/vacances/parc.glb"""
import sys, os, math, random
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'monde'))
from lib import *
import lib, bmesh
from mathutils import noise as mn
lib.TEXTURED = {'enduit', 'pierre', 'ardoise', 'bois', 'planche', 'planche2', 'rondin', 'paille', 'roche'}
OUT = []; PI = math.pi; BIG = set(); FREE = set()
def obj(name, big=False, free=True):
    n = Node(name); OUT.append(n)
    if big: BIG.add(name)
    if free: FREE.add(name)
    return n
C = srgb; R = random.Random(8)
BLANC, ROUGE, BLEU, JAUNE, VERT, ORANGE, NOIR, GRIS, ROSE, VIOLET, TURQ = map(C, (0xf4f3ee, 0xe0312b, 0x2a6fd0, 0xf6bd22, 0x3fa04c, 0xf07a22, 0x20242a, 0x9aa5ae, 0xff8fb8, 0x8a5be0, 0x22b3b0))
FAN = [ROUGE, JAUNE, BLEU, VERT, ORANGE, VIOLET]
def rocheuse(n, rx, rz, h, seg, sup):
    """île : herbe épaisse et arrondie dessus, rocher qui s’amincit dessous"""
    def bruit(a, k): return 1 + .08 * math.sin(a * 3 + k) + .05 * math.sin(a * 5 + k * 2.3)
    def prof(fs, mat, colf, amp=1, **k): n.loft([[(math.sin(TAU * i / seg) * rx * f * (1 + (bruit(TAU * i / seg, y * .7) - 1) * amp), y + (0 if y > -.8 else .25 * math.sin(i * 1.9 + y)), math.cos(TAU * i / seg) * rz * f * (1 + (bruit(TAU * i / seg, y * .7) - 1) * amp)) for i in range(seg)] for f, y in fs], mat, close=True, cap0=True, cap1=True, angle=60, colf=colf, **k)
    prof([(.12, -h), (.42, -h * .72), (.7, -h * .42), (.93, -h * .2), (1.0, -.7), (.97, -.35)], 'peint', lambda c, q: tuple(v * (.75 + .3 * ((c.y + h) / h)) for v in C(0x9a6c46)), 1)
    prof([(.98, -.95), (1.06, -.72), (1.08, -.4), (1.04, -.12), (.96, 0), (.5, .02)], 'peint', lambda c, q: tuple(v * (.72 + .38 * max(0, q.y)) for v in sup), .5)
    for i in range(seg // 2): a = TAU * i / (seg // 2); l = .3 + .35 * R.random(); n.ball(math.sin(a) * rx * 1.03, -.95 - l * .3, math.cos(a) * rz * 1.03, .34, l, .34, 'peint', 8, 6, col=tuple(v * .75 for v in sup))
n = obj('ile'); rocheuse(n, 3.0, 3.0, 3.6, 26, C(0x6cbc3a))
n = obj('ilel'); rocheuse(n, 2.3, 4.6, 3.0, 30, C(0x6cbc3a))
n = obj('fleurs')                                 # petite touffe décorative
for i in range(7): a = i * 2.4; r = .25 + .1 * i; x, z = math.sin(a) * r, math.cos(a) * r; n.tube([(x, 0, z), (x * 1.2, .5 + .1 * (i % 3), z * 1.2)], .035, 'plante', 5, col=(.1, .32, .06)); n.ball(x * 1.2, .55 + .1 * (i % 3), z * 1.2, .16, .12, .16, 'peint', 8, 6, col=FAN[i % 6])
n = obj('arbrerond'); n.tube([(0, 0, 0), (.1, 1.2, 0), (0, 2.4, .1)], [.28, .2, .16], 'rondin', 9)
for x, y, z, r in ((0, 3.2, 0, 1.25), (.8, 2.8, .3, .8), (-.7, 2.9, -.3, .85), (0, 3.1, .8, .8)): n.ball(x, y, z, r, r * .9, r, 'peint', 16, 11, colf=lambda c, q: tuple(v * (.6 + .5 * max(0, q.y)) for v in C(0x4fa63a)))
# ---------- bonbons ----------
n = obj('gateau')
n.lathe(0, -2.4, 0, [(0, 0), (2.7, 0), (2.8, .15), (2.8, .95), (2.7, 1.0)], 'peint', 32, col=C(0xb87642)); n.torus(0, -1.32, 0, 2.62, .2, 'peint', 32, 8, col=C(0xfff1e2)); n.lathe(0, -1.25, 0, [(2.7, 0), (2.8, .12), (2.8, .9), (2.6, 1.05), (0, 1.05)], 'peint', 32, col=C(0xd89a5c))
n.lathe(0, 0, 0, [(2.75, -.5), (3.0, -.36), (3.0, -.16), (2.85, -.02), (2.5, 0), (0, 0)], 'gonfle', 32, col=C(0xff9cc4))
for i in range(12): a = TAU * i / 12; l = .35 + .4 * (i * 7 % 5) / 4; n.ball(math.sin(a) * 2.86, -.45 - l * .5, math.cos(a) * 2.86, .3, l, .16 if i % 6 in (0,) else .3, 'gonfle', 10, 8, col=C(0xff9cc4))
for i in range(26): a = i * 2.4; r = 2.5 * math.sqrt((i + .5) / 26); n.box(math.sin(a) * r, .04, math.cos(a) * r, .1, .08, .3, 'peint', .04, 2, ry=i * 1.3, col=FAN[i % 6])
n = obj('biscuit'); n.box(0, -.4, 0, 4.4, .8, 9.0, 'peint', .3, 4, col=C(0xd99a50)); n.box(0, -.02, 0, 3.7, .06, 8.3, 'peint', .03, 2, col=C(0xe8b26c))
for i in range(5):
    for j in range(3): n.cyl(-1.2 + j * 1.2, -.02, -3.2 + i * 1.6, .13, .1, 'peint', 10, col=C(0x8a5426))
for s in (-1, 1): [n.cyl(s * 2.18, -.4, -4 + i * 1.0, .28, .78, 'peint', 12, col=C(0xd99a50)) for i in range(9)]
n = obj('guimauve'); n.cyl(0, .55, 0, 1.75, 1.3, 'gonfle', 28, b=.5, bs=6, col=C(0xfff2f7)); n.torus(0, .55, 0, 1.76, .16, 'gonfle', 28, 8, col=C(0xff8fb8)); n.cyl(0, 1.2, 0, 1.0, .06, 'peint', 20, col=C(0xff8fb8))
n = obj('sucette'); n.cyl(0, 1.7, 0, .11, 3.6, 'peint', 9, col=BLANC); n.cyl(0, 4.1, 0, 1.2, .4, 'gonfle', 28, b=.18, bs=4, rx=PI / 2, col=C(0xff5f8f))
for k in (-1, 1): n.tube([(math.sin(a * .55) * (.1 + a * .075), 4.1 + math.cos(a * .55) * (.1 + a * .075), k * .2) for a in range(0, 27)] if 0 else [(math.sin(i * .5) * (.08 + i * .038), 4.1 + math.cos(i * .5) * (.08 + i * .038), k * .2) for i in range(27)], .085, 'peint', 6, col=BLANC)
n = obj('sucre'); Q = [(0, 0, 0), (0, 3.4, 0), (.2, 4.1, 0), (.8, 4.4, 0), (1.4, 4.1, 0), (1.55, 3.5, 0)]; S_, _ = spline(Q, 6); L_ = len(S_) - 1
for i in range(15): a, b = int(L_ * i / 15), int(L_ * (i + 1) / 15); n.tube([S_[j] for j in range(a, b + 1)], .24, 'gonfle', 12, col=ROUGE if i % 2 else BLANC)
# ---------- blocs de nuit ----------
n = obj('cubelum'); n.box(0, -.75, 0, 4.4, 1.5, 4.4, 'carros', .28, 4); n.box(0, -.02, 0, 3.5, .08, 3.5, 'lueur', .04, 2)
for s in (-1, 1): n.box(0, -.75, s * 2.18, 3.0, .28, .1, 'lueur', .04, 2); n.box(s * 2.18, -.75, 0, .1, .28, 3.0, 'lueur', .04, 2)
n = obj('nuage'); [n.ball(x, y - .75, z, r, r * .62, r, 'neige', 18, 12) for x, y, z, r in ((0, 0, 0, 1.7), (1.5, -.1, .3, 1.2), (-1.5, -.12, -.2, 1.25), (.5, -.1, 1.3, 1.15), (-.5, -.1, -1.3, 1.2), (1.0, -.15, -1.1, 1.0), (-1.0, -.15, 1.1, 1.0))]
n = obj('champi')                                 # champignon trampoline
n.lathe(0, 0, 0, [(.75, 0), (.6, .3), (.52, .9), (.6, 1.1)], 'peint', 18, col=C(0xf6ead2)); n.lathe(0, 0, 0, [(.5, .95), (1.5, .85), (1.95, 1.0), (2.0, 1.2), (1.75, 1.55), (1.1, 1.85), (0, 1.95)], 'gonfle', 30, col=C(0xe8382f))
for i in range(6): a = TAU * i / 6; n.ball(math.sin(a) * 1.35, 1.66, math.cos(a) * 1.35, .3, .1, .3, 'peint', 10, 6, col=BLANC)
n.ball(0, 1.92, 0, .42, .1, .42, 'peint', 12, 6, col=BLANC)
n = obj('noix')                                   # noix de coco grincheuse
n.ball(0, 1.05, 0, .95, .95, .95, 'peint', 22, 15, colf=lambda c, q: tuple(v * (.8 + .25 * math.sin(c.y * 24 + c.x * 6)) for v in C(0x7a4a26)))
for s in (-1, 1):
    n.ball(s * .36, 1.22, .78, .25, .28, .16, 'peint', 12, 9, col=BLANC); n.ball(s * .33, 1.18, .92, .1, .13, .06, 'gomme', 9, 7); n.box(s * .36, 1.54, .84, .52, .13, .14, 'gomme', .04, 2, rz=s * .4); n.ball(s * .45, .12, .16, .32, .17, .45, 'peint', 12, 8, col=ORANGE)
n.box(0, .76, .9, .4, .07, .08, 'gomme', .03, 2); [n.tube([(0, 1.9, 0), (math.sin(a) * .25, 2.3, math.cos(a) * .25), (math.sin(a) * .6, 2.35, math.cos(a) * .6)], [.08, .06, .02], 'peint', 6, col=VERT) for a in (0, 2.1, 4.2)]
n = obj('jalon'); n.cyl(0, .1, 0, .6, .2, 'pierre', 14); n.cyl(0, 1.9, 0, .08, 3.6, 'metal', 9); n.ball(0, 3.75, 0, .16, .16, .16, 'laiton', 10, 8); n.plate(.08, 2.5, -.04, [(0, 0), (1.7, .5), (0, 1.0)], .08, 'carros', .03, 2)
# ---------- forêt géante ----------
n = obj('geant', True); H = 34
def tr(a, y): f = max(0, 1 - y / 5) ** 2; return (1.75 - .02 * y) + f * (1.1 + .9 * math.sin(a * 5)) + .1 * math.sin(a * 9 + y * .4)
n.loft([[(math.sin(TAU * i / 26) * tr(TAU * i / 26, y), y, math.cos(TAU * i / 26) * tr(TAU * i / 26, y)) for i in range(26)] for y in (0, .6, 1.4, 2.6, 4, 6, 9, 13, 17, 21, 25, 29, H)], 'rondin', close=True, cap1=True, angle=70)
n = obj('houppe', True)                           # feuillage au sommet
for i in range(15): a = i * 2.4; r = 5.2 * math.sqrt(i / 15); s = 2.7 - .08 * i; n.ball(math.sin(a) * r, 1.6 * math.sin(i * 1.7) - r * .12, math.cos(a) * r, s, s * .72, s, 'peint', 14, 9, colf=lambda c, q: tuple(v * (.5 + .55 * max(0, q.y) + .06 * math.sin(c.x * 5 + c.z * 4)) for v in C(0x3f8f34)))
n = obj('terrasse')                               # plateforme ronde autour d’un tronc
for i in range(20): a = TAU * i / 20; n.box(math.sin(a) * 2.75, -.12, math.cos(a) * 2.75, .84, .24, 2.3, 'bois', .05, 2, ry=a, col=(.85 + .15 * (i % 3) / 2,) * 3)
n.torus(0, -.36, 0, 3.3, .16, 'rondin', 28, 7); n.torus(0, -.36, 0, 2.2, .16, 'rondin', 24, 7)
for i in range(5): a = TAU * i / 5; n.tube([(math.sin(a) * 1.6, -2.4, math.cos(a) * 1.6), (math.sin(a) * 3.3, -.4, math.cos(a) * 3.3)], .15, 'rondin', 7)
n = obj('plateaub')                               # plateforme ronde en planches, posée contre un tronc
for i in range(9): x = -3.0 + i * .75; w = math.sqrt(3.5 ** 2 - x * x); n.box(x, -.12, 0, .71, .24, 2 * w, 'bois', .05, 1, col=(.82 + .18 * (i * 5 % 4) / 3,) * 3)
n.torus(0, -.3, 0, 3.35, .17, 'rondin', 28, 7); n.box(0, -.4, 0, 6.2, .3, .4, 'rondin', .08, 1)
for s in (-1, 1): n.tube([(3.6, -3.2, s * .5), (.4, -.4, s * 1.7)], .15, 'rondin', 7)
n = obj('fougeant')                                # grande plante de jungle
for i in range(9):
    a = i * 2.4; l = 2.6 + .5 * (i % 3); S1 = []
    for k in range(7): u = k / 6; w = .42 * math.sin(math.pi * min(1, u * .96 + .04)) ** .7; r_ = l * u; y = 1.9 * math.sin(u * 2.3) * l / 2.6; S1.append([(math.sin(a) * r_ - math.cos(a) * w, y - .1 * (u > 0), math.cos(a) * r_ + math.sin(a) * w), (math.sin(a) * r_, y + .1, math.cos(a) * r_), (math.sin(a) * r_ + math.cos(a) * w, y - .1 * (u > 0), math.cos(a) * r_ - math.sin(a) * w)])
    n.loft(S1, 'feuillage', angle=80, colf=lambda c, q: tuple(v * (.55 + .28 * c.y) for v in C(0x4fae3e)))
n = obj('rondinl'); n.cyl(0, -.62, 0, .62, 9.0, 'rondin', 16, b=.1, rx=PI / 2); [n.cyl(0, -.62, s * 4.51, .5, .05, 'peint', 16, rx=PI / 2, col=C(0xd9b07a)) for s in (-1, 1)]; [n.ball(x, -.1, z, .5, .1, .7, 'peint', 10, 6, col=C(0x5da23a)) for x, z in ((.1, -2.6), (-.12, 1.4), (.1, 3.4))]
n = obj('nenuphar'); n.lathe(0, 0, 0, [(0, -.14), (2.1, -.12), (2.3, .06), (2.2, .1), (2.0, 0), (0, 0)], 'peint', 28, col=C(0x4fae4a)); n.ball(1.3, .14, 1.0, .3, .22, .3, 'peint', 10, 7, col=ROSE)
n = obj('lianeg')                                 # 1 unité de haut, étirée dans le jeu ; pend sous l’origine
n.tube([(0, 0, 0), (0, -1, 0)], .09, 'corde', 7, col=(.45, .62, .3))
n = obj('noeud'); n.ball(0, 0, 0, .3, .34, .3, 'corde', 12, 9); n.torus(0, .3, 0, .16, .07, 'corde', 12, 6); [n.plate(0, .3 + i * .9, 0, [(0, 0), (.32, .1), (.6, 0), (.32, -.12)], .03, 'peint', 0, ry=i * 2.4, col=C(0x4f9a3a)) for i in range(6)]
# ---------- grotte ----------
n = obj('cristal')
for x, z, h, r, rx, rz in ((0, 0, 2.6, .5, 0, 0), (.55, .1, 1.7, .34, .1, -.42), (-.5, .15, 1.9, .36, .1, .38), (.05, .5, 1.3, .28, .5, 0), (.1, -.5, 1.5, .3, -.45, .1)): n.lathe(x, -.1, z, [(r * .7, 0), (r, h * .62), (0, h)], 'cristal', 6, rx=rx, rz=rz, angle=20)
n = obj('stalag')
for x, z, h, r in ((0, 0, 4.2, .95), (.9, .4, 2.3, .6), (-.8, .5, 1.6, .5)): n.lathe(x, -.2, z, [(r * 1.25, 0), (r * .8, h * .22), (r * .5, h * .55), (r * .22, h * .85), (0, h)], 'roche', 11, angle=70)
n = obj('dalleroc'); S = 15
n.loft([[(math.sin(TAU * i / S) * r * (1 + .09 * math.sin(i * 2.7)), y, math.cos(TAU * i / S) * r * (1 + .09 * math.sin(i * 2.7))) for i in range(S)] for r, y in ((.8, -2.6), (2.0, -1.6), (2.8, -.6), (2.85, -.14), (2.6, 0))], 'roche', close=True, cap0=True, cap1=True, angle=35)
n = obj('plancherm')
for i in range(9): n.box(0, -.12, -4.0 + i, 4.2, .24, .9, 'bois', .04, 1, col=(.8 + .2 * (i % 3) / 2,) * 3, ry=.03 * math.sin(i * 3))
for s in (-1, 1): n.cyl(s * 1.7, -.4, 0, .16, 9, 'rondin', 9, rx=PI / 2); [n.cyl(s * 1.7, -3.4, z, .2, 6, 'rondin', 9) for z in (-3.6, 3.6)]
n = obj('wagonnet')                               # wagonnet de mine ; plancher à y = 0
n.loft([[(-w, y, z) if i == 0 else (w, y, z) for i in (0, 1)][:1] + [(w, y, z)] + [(w, y, -z), (-w, y, -z)] for w, y, z in ((1.25, -.5, 1.5), (1.75, 1.3, 2.1), (1.62, 1.3, 1.97), (1.2, 0, 1.4))], 'metalr', close=True, cap0=True, cap1=True, angle=30)
for y, w, z in ((1.3, 1.72, 2.07), (.3, 1.5, 1.8)): [n.box(s * w, y, 0, .16, .2, 2 * z, 'fer', .04, 1) for s in (-1, 1)]; [n.box(0, y, s * z, 2 * w, .2, .16, 'fer', .04, 1) for s in (-1, 1)]
for s in (-1, 1): [n.cyl(s * 1.0, -.85, z, .45, .22, 'fer', 14, rz=PI / 2) for z in (-1.0, 1.0)]
n.cyl(0, .75, 2.15, .3, .3, 'lueur', 12, rx=PI / 2)
n = obj('lanterne'); n.cyl(0, 1.7, 0, .11, 3.4, 'rondin', 9); n.box(.45, 3.2, 0, 1.1, .12, .12, 'bois', .02, 1); n.cyl(.85, 2.62, 0, .3, .62, 'lueur', 12); n.cyl(.85, 3.0, 0, .38, .12, 'fer', 12); n.cyl(.85, 2.27, 0, .36, .1, 'fer', 12)
n = obj('portailroc', True)                       # porte ronde qui roule sur le côté : partie fixe
for i in range(13): a = -PI * .12 + (PI * 1.24) * i / 12; n.box(math.cos(a) * 4.2, 3.4 + math.sin(a) * 4.2, 0, 1.5, 1.25, 2.4, 'pierre', .14, 2, rz=a)
n = obj('meule'); n.cyl(0, 0, 0, 3.7, .9, 'pierre', 30, b=.15, rx=PI / 2); n.torus(0, 0, .46, 2.6, .12, 'lueur', 30, 6, rx=PI / 2); [n.ball(math.sin(a) * 1.4, math.cos(a) * 1.4, .5, .3, .3, .16, 'cristal', 8, 6) for a in (0, 2.09, 4.19)]
n = obj('chauve'); n.ball(0, 0, 0, .5, .5, .45, 'peint', 16, 12, col=C(0x6a4a9a)); [(n.ball(s * .2, .1, .38, .14, .16, .08, 'peint', 10, 7, col=JAUNE), n.ball(s * .2, .1, .45, .05, .08, .03, 'gomme', 7, 5), n.lathe(s * .26, .38, 0, [(.15, 0), (0, .4)], 'peint', 7, col=C(0x6a4a9a), rz=-s * .3)) for s in (-1, 1)]
n = obj('aile'); n.plate(0, 0, 0, [(0, .1), (.6, .5), (1.6, .35), (1.3, -.1), (1.0, .05), (.75, -.25), (.45, -.02), (.2, -.25), (0, -.15)], .05, 'peint', 0, col=C(0x523a7c))
# ---------- fête foraine ----------
n = obj('roue', True); RR = 13
for s in (-1, 1):
    for r in (RR, RR * .62): n.torus(0, 0, s * 1.5, r, .17, 'blanc', 64, 7, rx=PI / 2)
    for i in range(12): a = TAU * i / 12; n.tube([(0, 0, s * 1.2), (math.sin(a) * RR, math.cos(a) * RR, s * 1.5)], .12, 'peint', 6, col=FAN[i % 6])
    for i in range(48): a = TAU * i / 48; n.ball(math.sin(a) * RR, math.cos(a) * RR, s * 1.72, .15, .15, .15, 'lueur', 7, 5)
for i in range(12): a = TAU * i / 12; n.cyl(math.sin(a) * RR, math.cos(a) * RR, 0, .1, 3.2, 'metal', 8, rx=PI / 2)
n.cyl(0, 0, 0, .9, 3.6, 'peint', 20, rx=PI / 2, col=ROUGE); [n.plate(0, 0, s * 1.85 - (.2 if s < 0 else 0), [(math.sin(k * PI / 5) * (1.8 if k % 2 == 0 else .85), math.cos(k * PI / 5) * (1.8 if k % 2 == 0 else .85)) for k in range(10)], .2, 'peint', .05, 2, col=JAUNE) for s in (-1, 1)]
n = obj('pied_roue', True, False)
for s in (-1, 1):
    for k in (-1, 1): n.tube([(k * 7.5, 0, s * 3.4), (0, 15.6, s * 2.5)], .42, 'peint', 10, col=BLEU)
    n.box(0, 6, s * 3.0, 9.6, .4, .4, 'blanc', .06, 1)
n.box(0, .2, 0, 17, .5, 9, 'planche', .1, 1, maxe=2.5); n.cyl(0, 15.6, 0, .35, 6.4, 'metal', 12, rx=PI / 2)
n = obj('cabine')                                 # nacelle : origine à l’axe
n.lathe(0, -4.1, 0, [(0, 0), (1.2, 0), (1.6, .25), (1.75, 1.0), (1.72, 1.3), (1.6, 1.3), (1.6, .4), (0, .35)], 'carros', 22); [n.cyl(math.sin(a) * 1.6, -1.6, math.cos(a) * 1.6, .06, 2.5, 'metal', 7) for a in (.78, 2.36, 3.93, 5.5)]
for i in range(12): a = TAU * i / 12; n.lathe(0, -.45, 0, [(2.0, 0), (1.9, .12), (0, .55)], 'peint', 3, a0=a, a1=a + TAU / 12, col=BLANC if i % 2 else JAUNE)
n.cyl(0, .05, 0, .1, .4, 'metal', 8)
n = obj('manege', True, False); n.cyl(0, .35, 0, 6.2, .7, 'peint', 40, b=.12, col=C(0xb8323c)); n.torus(0, .55, 0, 6.2, .12, 'laiton', 40, 7)
n = obj('manegeh', True)                          # partie qui tourne
n.cyl(0, .1, 0, 6.0, .2, 'planche', 40, maxe=2.5); n.cyl(0, 3.4, 0, .9, 6.6, 'peint', 20, col=C(0xf7e2b0))
for i in range(16): a = TAU * i / 16; n.lathe(0, 6.6, 0, [(6.5, 0), (6.4, .15), (3, 1.6), (0, 3.1)], 'peint', 2, a0=a, a1=a + TAU / 16, col=ROUGE if i % 2 else BLANC, angle=20); n.ball(math.sin(a) * 6.45, 6.5, math.cos(a) * 6.45, .2, .2, .2, 'lueur', 8, 6)
n.torus(0, 6.45, 0, 6.3, .22, 'laiton', 40, 7); n.ball(0, 9.9, 0, .4, .5, .4, 'laiton', 12, 9)
for i in range(6):
    a = TAU * i / 6; c = FAN[i]; y = 1.7 + .5 * (i % 2)
    with n.push(math.sin(a) * 4.4, y, math.cos(a) * 4.4, ry=a + PI / 2): n.cyl(0, 1.2 - .5 * (i % 2), 0, .07, 7.2, 'laiton', 8); n.ball(0, 0, 0, .75, .68, 1.05, 'peint', 16, 11, col=c); n.ball(0, .85, .75, .5, .5, .5, 'peint', 14, 10, col=c); n.ball(0, .75, 1.3, .3, .11, .34, 'peint', 10, 7, col=ORANGE); n.lathe(0, .3, -1.0, [(.4, 0), (0, .7)], 'peint', 8, rx=-1.2, col=c); [n.ball(s * .22, 1.0, 1.16, .08, .1, .05, 'gomme', 7, 5) for s in (-1, 1)]
n = obj('stand', True, False)
n.box(0, .55, 1.4, 6.4, 1.1, .5, 'peint', .06, 2, col=TURQ); n.box(0, 1.15, 1.4, 6.8, .14, .9, 'bois', .04, 1); n.box(0, 2.0, -1.6, 6.4, 4, .2, 'planche', .03, 1, maxe=2.5)
for s in (-1, 1): n.box(s * 3.1, 2.0, -.1, .2, 4, 3.0, 'planche', .03, 1, maxe=2.5); n.cyl(s * 3.1, 2.1, 1.5, .1, 4.2, 'blanc', 9)
for i in range(9): n.box(-3.2 + i * .8, 4.35, .3, .8, .12, 4.6, 'tissu2', 0, col=ROUGE if i % 2 else BLANC, rx=.16); n.lathe(-3.2 + i * .8, 3.96, 2.56, [(0, -.35), (.4, 0), (.4, .1)], 'peint', 8, col=ROUGE if i % 2 else BLANC)
for k in range(2): n.box(0, 1.5 + k * 1.2, -1.2, 5.8, .12, .8, 'bois', .02, 1); [n.ball(-2.4 + i * .8, 1.9 + k * 1.2, -1.15, .3, .34, .3, 'peint', 10, 8, col=FAN[(i + k) % 6]) for i in range(7)]
n = obj('train')                                  # wagon de montagnes russes ; assise à y ≈ 1.1
n.loft([[(-w, y0, z), (-w * 1.12, y0 + .5, z), (-w * 1.05, y1, z), (w * 1.05, y1, z), (w * 1.12, y0 + .5, z), (w, y0, z)] for z, w, y0, y1 in ((-2.0, 1.1, .5, 1.7), (-1.2, 1.35, .4, 2.0), (.6, 1.4, .4, 1.9), (1.5, 1.2, .45, 1.7), (2.3, .7, .6, 1.25))], 'carros', close=True, cap0=True, cap1=True, angle=50)
n.box(0, 1.62, -.4, 1.9, .9, 1.9, 'gomme', .15, 3); n.box(0, 2.5, -1.45, 2.0, 1.5, .35, 'gomme', .14, 3); n.torus(0, 2.35, .55, .8, .09, 'metal', 18, 7, a0=-PI / 2, a1=PI / 2, rx=.4); n.plate(0, 1.0, 2.2, [(math.sin(k * PI / 5) * (.42 if k % 2 == 0 else .2), math.cos(k * PI / 5) * (.42 if k % 2 == 0 else .2)) for k in range(10)], .14, 'peint', .03, 2, col=JAUNE)
for s in (-1, 1): [n.cyl(s * .95, .2, z, .3, .2, 'fer', 12, rz=PI / 2) for z in (-1.3, 1.2)]; n.ball(s * .75, 1.35, 1.72, .2, .2, .16, 'lueur', 10, 7)
n = obj('tampon')                                 # auto tamponneuse ; assise à y ≈ 1.3
n.lathe(0, 0, 0, [(1.9, .3), (2.25, .4), (2.35, .65), (2.25, .9), (1.9, 1.0)], 'gomme', 32); n.torus(0, .65, 0, 2.32, .1, 'peint', 32, 7, col=BLANC)
n.loft([[(-w, .6, z), (-w, y, z), (-w * .75, y + .22, z), (w * .75, y + .22, z), (w, y, z), (w, .6, z)] for z, w, y in ((-1.9, .8, 1.3), (-1.3, 1.45, 1.75), (-.2, 1.7, 1.5), (.9, 1.6, 1.55), (1.7, 1.1, 1.3), (2.05, .6, 1.0))], 'carros', close=True, cap0=True, cap1=True, angle=50)
n.box(0, 1.72, -.35, 1.9, .24, 1.4, 'gomme', .1, 3); n.box(0, 2.3, -1.25, 2.0, 1.3, .4, 'gomme', .16, 3); n.tube([(0, 1.5, 1.0), (0, 2.4, .6)], .07, 'metal', 7); n.torus(0, 2.45, .58, .42, .07, 'gomme', 18, 7, rx=1.1)
n.cyl(-.9, 3.4, -1.6, .05, 4.4, 'metal', 7); n.ball(-.9, 5.6, -1.6, .13, .13, .13, 'lueur', 8, 6); [n.ball(s * .7, 1.35, 1.75, .22, .22, .16, 'lueur', 10, 7) for s in (-1, 1)]
n = obj('portique', True, False)                  # entrée de la fête
for s in (-1, 1): n.box(s * 6, 3.4, 0, 1.3, 6.8, 1.3, 'peint', .12, 2, col=ROUGE); n.box(s * 6, .4, 0, 1.8, .8, 1.8, 'pierre', .08, 1); n.ball(s * 6, 7.4, 0, .7, .7, .7, 'laiton', 16, 11)
n.loft([[(-6.6 + 13.2 * i / 24, 6.4 + 1.9 * math.sin(PI * i / 24) + d, z) for d, z in ((0, .4), (1.5, .4), (1.5, -.4), (0, -.4))] for i in range(25)], 'peint', close=True, cap0=True, cap1=True, col=BLEU); [n.ball(-6.2 + 12.4 * i / 20, 6.65 + 1.9 * math.sin(PI * (i + .75) / 21.5) + k * 1.1, .42, .13, .13, .1, 'lueur', 7, 5) for i in range(21) for k in (0, 1)]
n = obj('montgolfiere', True)
for i in range(16): a = TAU * i / 16; n.lathe(0, 0, 0, [(.9, 3.6), (2.2, 5.2), (4.2, 8), (5.0, 11), (4.6, 13.6), (3.0, 15.7), (1.2, 16.6), (0, 16.8)], 'peint', 3, a0=a, a1=a + TAU / 16, col=FAN[i % 6] if i % 2 else BLANC, angle=80)
n.box(0, .8, 0, 2.2, 1.6, 2.2, 'paille', .15, 2); n.box(0, 1.62, 0, 2.4, .2, 2.4, 'bois', .06, 1); [n.tube([(s * 1.0, 1.6, k * 1.0), (s * .7, 3.8, k * .7)], .04, 'corde', 5) for s in (-1, 1) for k in (-1, 1)]
# ---------- luge, parapente, boules de neige ----------
n = obj('luge')
for s in (-1, 1): n.tube([(s * .85, .16, -2.0), (s * .85, .14, 1.3), (s * .82, .35, 2.0), (s * .75, .95, 2.4), (s * .7, 1.15, 2.2)], .1, 'metal', 8, smooth=4); [n.tube([(s * .85, .15, z), (s * .7, .75, z)], .08, 'metal', 6) for z in (-1.3, .7)]
n.box(0, .8, -.3, 2.0, .22, 3.6, 'carros', .1, 3); n.box(0, 1.0, -.4, 1.6, .24, 2.6, 'gomme', .11, 3); n.tube([(-.7, 1.15, 2.2), (.7, 1.15, 2.2)], .09, 'metal', 7)
n = obj('voile', True); K = 22                    # voile de parapente ; origine au harnais
def prof_(u):
    a = (u - .5) * 2.0; c = 3.4 * (1 - .55 * abs(u - .5) ** 1.6 * 2); return a, c
for i in range(K):
    P_ = []
    for u in (i / K, (i + 1) / K):
        a, c = prof_(u); x, y = math.sin(a) * 10.5, 2.2 + math.cos(a) * 10.5
        P_.append([(x, y + h * math.cos(a), z * c - .3) for z, h in ((.5, 0), (.42, .42), (.1, .62), (-.3, .3), (-.5, 0), (-.2, -.02), (.2, -.03))])
    n.loft(P_, 'tissu2', close=True, col=[C(0xff7a1a), C(0xffd23f), C(0xf4f3ee)][i % 3] if 4 < i < 17 else C(0xe5383b))
for i in range(0, 11): u = i / 10; a, c = prof_(u); [n.tube([((-.45 if u < .5 else .45), 0, 0), (math.sin(a) * 10.4, 2.2 + math.cos(a) * 10.4, z * c - .3)], .012, 'peint', 4, col=BLANC) for z in (.35, -.3)]
n = obj('anneau'); n.torus(0, 0, 0, 5.2, .38, 'gonfle', 44, 10, rx=PI / 2, col=C(0xffb703)); [n.torus(0, 0, 0, 5.2, .43, 'gonfle', 4, 10, rx=PI / 2, a0=TAU * i / 8, a1=TAU * i / 8 + .35, col=BLANC) for i in range(8)]
n = obj('igloo', True, False)
for k in range(5):
    y, r = 3.4 * math.sin(k * .29), 3.6 * math.cos(k * .29)
    for i in range(max(6, 16 - k * 2)): a = TAU * (i + .5 * (k % 2)) / max(6, 16 - k * 2); n.box(math.sin(a) * r, y + .5, math.cos(a) * r, TAU * r / max(6, 16 - k * 2) * .97, 1.08, .9, 'neige', .14, 1, ry=a, rx=-k * .27)
n.ball(0, 3.5, 0, 1.6, .7, 1.6, 'neige', 16, 9); n.torus(0, .4, 3.9, 1.35, .42, 'neige', 20, 8, a0=-PI / 2, a1=PI / 2, rx=-PI / 2); n.ball(0, 1.0, 3.5, 1.2, 1.3, .3, 'gomme', 14, 9)
n = obj('cible')                                  # cible à ressort ; pied à l’origine
n.cyl(0, .9, 0, .12, 1.8, 'metal', 9)
for i, (r, c) in enumerate(((1.7, ROUGE), (1.3, BLANC), (.9, ROUGE), (.5, JAUNE))): n.cyl(0, 3.3, i * .07, r, .16, 'peint', 30, rx=PI / 2, col=c)
n = obj('muret'); [n.box(-2.0 + i * 1.0 + (.5 if k % 2 else 0), .4 + k * .7, 0, .96, .68, 1.0, 'neige', .14, 1) for k in range(3) for i in range(5 - k % 2)]
n = obj('bouleneige'); n.ball(0, 0, 0, .55, .55, .55, 'neige', 14, 10)
n = obj('radeau'); [n.cyl(-1.5 + i * .75, 0, 0, .36, 4.4, 'rondin', 10, rx=PI / 2) for i in range(5)]; [n.box(0, .34, s * 1.5, 3.8, .14, .4, 'bois', .03, 1) for s in (-1, 1)]
# ---------- parcours dans les arbres ----------
n = obj('rondelle'); n.cyl(0, 0, 0, 1.35, .34, 'rondin', 22, b=.08); n.cyl(0, .18, 0, 1.2, .03, 'peint', 22, col=C(0xe0b57c)); [n.tube([(math.sin(a) * 1.05, .1, math.cos(a) * 1.05), (0, 5.2, 0)], .05, 'corde', 5) for a in (.5, 2.6, 4.7)]; n.tube([(0, 5.2, 0), (0, 8.2, 0)], .06, 'corde', 5)
n = obj('sacf'); n.lathe(0, -7.6, 0, [(0, 0), (.6, .06), (.78, .4), (.8, 2.0), (.62, 2.5), (.12, 2.8), (0, 2.82)], 'peint', 18, col=C(0xd8472e)); n.torus(0, -6.4, 0, .8, .09, 'peint', 18, 6, col=JAUNE); n.tube([(0, -4.9, 0), (0, 0, 0)], .07, 'corde', 6)
n = obj('poutre'); n.box(0, -.25, 0, 1.5, .5, 6, 'bois', .1, 2, maxe=2); [n.torus(0, -.25, z, .8, .07, 'corde', 14, 6, rx=PI / 2) for z in (-2.2, 2.2)]
n = obj('filetg', True)                           # filet à grimper : 6 de large, 12 de haut
for i in range(7): n.tube([(-3 + i, 0, .12 * math.sin(i * 2)), (-3 + i, 6, .2), (-3 + i, 12, 0)], .07, 'corde', 6)
for j in range(13): n.tube([(-3, j, .08), (0, j - .12, .2), (3, j, .08)], .07, 'corde', 6)
for s in (-1, 1): n.cyl(s * 3.2, 6, 0, .22, 13, 'rondin', 9)
n = obj('pigne'); n.lathe(0, -.6, 0, [(0, 0), (.42, .25), (.5, .6), (.35, 1.0), (0, 1.3)], 'peint', 12, colf=lambda c, q: tuple(v * (.7 + .4 * math.sin(c.y * 16 + math.atan2(c.x, c.z) * 3)) for v in C(0x8a5a30)))
def rnd_dir(r):
    z = r.uniform(-1, 1); a = r.uniform(0, TAU); q = math.sqrt(1 - z * z); return V((math.cos(a) * q, z, math.sin(a) * q))
# ---------- rochers légers (320 triangles) : boule taillée à facettes adoucies, mousse sur le dessus
def rock(name, seed, sx, sy, sz):
    n = Node(name); bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=3, radius=1); r = random.Random(seed); cuts = [(rnd_dir(r), r.uniform(.62, .86)) for _ in range(15)]
    for v in bm.verts:
        d = v.co.normalized(); k = min([1.0] + [c / max(1e-3, d.dot(m)) for m, c in cuts if d.dot(m) > .2]); k *= 1 + .06 * mn.fractal(d * 2.2 + V((seed, 0, 0)), .8, 2, 4); v.co = V((d.x * k * sx, d.y * k * sy + sy * .42, d.z * k * sz))
    n.add(bm, 'roche', angle=32, uvscale=.28, colf=lambda c, no: tuple(a * (1 - m) + b * m for a, b, m in zip((.86, .84, .82), (.42, .60, .20), (max(0, min(1, (no.y - .45 + .5 * mn.noise(c * 1.3)) * 2.2)),) * 3))); return n
OUT += [rock('rochem1', 1, 1.5, .95, 1.15), rock('rochem2', 5, 1.1, 1.35, 1.0), rock('rochem3', 9, 1.9, .7, 1.4)]
for q in OUT: bake_ao(q, 18, 3.2 if q.name in BIG else 1.1, 1.0, .4, skip=('lueur', 'cristal', 'tissu2'), ground=q.name not in FREE)
write_glb(sys.argv[1], OUT)
