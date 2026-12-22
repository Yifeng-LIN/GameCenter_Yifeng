"""Le caneton robot (forme du Microduck de Pollen Robotics), monté pièce par pièce comme le vrai robot :
servomoteurs, équerres en alu, biellettes, coque imprimée, bec articulé. python3 tools/monde/canard.py game/assets/monde/canard.glb"""
import sys, os, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import *

def screw(n, x, y, z, ax='x', r=.026, s=1):
    k = {'x': dict(rz=-math.pi / 2 * s), 'z': dict(rx=math.pi / 2 * s), 'y': {}}[ax]
    n.lathe(x, y, z, [(0, -.01), (r, -.01), (r, .012), (r * .8, .02), (r * .5, .02), (r * .42, .006), (0, .006)], 'vis', 8, **k)
def horn(n, x, y, z, s, r=.12, mat='metal'):
    """palonnier de servo : disque + 4 vis + axe"""
    n.cyl(x, y, z, r, .035, mat, 20, b=.01, rz=math.pi / 2)
    for k in range(4): a = k * math.pi / 2 + .4; screw(n, x + s * .017, y + math.cos(a) * r * .64, z + math.sin(a) * r * .64, 'x', .02, s)
    screw(n, x + s * .017, y, z, 'x', .034, s)
def servo(n, x, y, z, w, h, d, **k):
    """boîtier noir en trois tranches, avec étiquette et vis"""
    n.box(x, y, z, w, h, d, 'servo', .025, 2, **k)
    n.box(x, y + h * .30, z, w + .012, h * .05, d + .012, 'servo2', .004, 1, **k); n.box(x, y - h * .30, z, w + .012, h * .05, d + .012, 'servo2', .004, 1, **k)
    if not k: n.box(x, y, z + d / 2 + .002, w * .46, h * .28, .008, 'etiq', .002, 1)
def lobe(L, r, n=9):
    """plaque en forme de haricot : deux demi-cercles reliés (axe y, de 0 à -L)"""
    return [(math.cos(a) * r, math.sin(a) * r) for a in [math.pi * i / n for i in range(n + 1)]] + [(math.cos(a) * r, -L + math.sin(a) * r) for a in [math.pi + math.pi * i / n for i in range(n + 1)]]

root = Node('canard')
torso = Node('torso', (0, 1.78, 0), root)
# ---- corps : bloc à coins très ronds, encoche devant pour le cou
o = rrect(1.30, .94, (.17, .17, .20, .20), 6)
notch = [(.23, -.47), (.23, -.20), (.17, -.13), (-.17, -.13), (-.23, -.20), (-.23, -.47)]
i = max(range(len(o)), key=lambda k: (o[k][1] < -.46) and o[k][0]); pts = []
for k, p in enumerate(o):
    pts.append(p)
    if p[1] < -.469 and p[0] < 0 and o[(k + 1) % len(o)][0] > 0: pts += notch[::-1]
torso.plate(0, -.24, 0, pts, .60, 'shell', .15, 6, rx=-math.pi / 2, angle=50)
torso.box(0, .07, -.475, .014, .44, .02, 'servo2', .003, 1)                                   # joint des deux demi-coques
for s in (-1, 1):
    screw(torso, s * .42, .07, -.473, 'z', .03, -1); torso.cyl(s * .36, .362, -.14, .035, .012, 'servo2', 12, b=.003)
torso.box(0, -.30, .0, .98, .12, .66, 'servo', .03)                                            # plancher
for s in (-1, 1): servo(torso, s * .25, -.44, .02, .42, .26, .52)
torso.box(0, -.42, .30, .12, .16, .06, 'metal', .02)
torso.lathe(.33, .02, -.485, [(0, 0), (.07, 0), (.07, .012), (.05, .02), (0, .02)], 'led', 16, rx=-math.pi / 2)  # témoin lumineux dans le dos

# ---- jambes
for s, S in ((-1, 'L'), (1, 'R')):
    hip = Node('hip' + S, (s * .50, -.42, 0), torso)
    # équerre en alu à l’avant (le haricot gris des photos)
    hip.plate(-s * .30, 0, .30, [(p[1] * -1, p[0]) for p in lobe(.36, .12)] if s > 0 else [(p[1], p[0]) for p in lobe(.36, .12)], .045, 'metal', .012, 2)
    for x in (-s * .30, s * .06):
        for a in range(4): screw(hip, x + math.cos(a * 1.571 + .78) * .066, math.sin(a * 1.571 + .78) * .066, .347, 'z', .018)
        screw(hip, x, 0, .347, 'z', .036)
    servo(hip, s * .06, -.03, .05, .34, .36, .46)
    servo(hip, s * .10, -.34, .0, .28, .34, .34)
    horn(hip, s * .26, -.40, .0, s, .11)
    # grande coque de cuisse, en goutte
    c = [(-.30, .14), (-.24, .22), (-.10, .27), (.10, .27), (.26, .22), (.33, .10), (.335, -.06), (.29, -.26), (.21, -.46), (.12, -.60), (.02, -.665), (-.09, -.66), (-.17, -.59), (-.25, -.40), (-.31, -.16), (-.325, .02)]
    c = [(p.x, p.y) for p in spline([(x, y, 0) for x, y in c + c[:1]], 3)[0][:-1]]
    hip.plate(s * .30 if s > 0 else -.30 - .13, .0, .02, [(-x, y) for x, y in c], .13, 'shell', .055, 5, ry=math.pi / 2, angle=60)
    for y, z in ((.10, .02), (-.46, .02)):
        hip.cyl(s * .432, y, z, .05, .012, 'servo2', 14, b=.004, rz=math.pi / 2); screw(hip, s * .437, y, z, 'x', .034, s)
    knee = Node('knee' + S, (s * .09, -.50, 0), hip)
    for q in (-1, 1):
        knee.plate(q * .175 - .0175, 0, .0, [(-x, y) for x, y in lobe(.50, .072)], .035, 'metal', .008, 1, ry=math.pi / 2)
        for y in (0, -.50): screw(knee, q * .195, y, 0, 'x', .04, q)
        for y in (-.16, -.34): knee.cyl(q * .194, y, 0, .024, .006, 'servo2', 10, b=.001, rz=math.pi / 2)
    knee.cyl(0, 0, 0, .10, .30, 'servo2', 18, b=.02, rz=math.pi / 2)
    servo(knee, 0, -.29, .02, .27, .36, .27)
    knee.tube([(0, -.12, -.10), (s * .05, .02, -.22), (0, .16, -.24), (-s * .06, .30, -.16)], .017, 'servo', 6, smooth=5)
    ankle = Node('ankle' + S, (0, -.50, 0), knee)
    f = [(x, y + .13) for x, y in rrect(.62, .98, (.12, .12, .20, .20), 6)]
    ankle.plate(0, -.36, 0, [(x, -y) for x, y in f], .15, 'sole', .05, 4, rx=-math.pi / 2, angle=50)
    f2 = [(x, y + .12) for x, y in rrect(.58, .92, (.11, .11, .19, .19), 6)]
    ankle.plate(0, -.225, 0, [(x, -y) for x, y in f2], .13, 'feet', .055, 4, rx=-math.pi / 2, angle=50)
    for q in (-1, 1):
        e = [(-.24, -.14), (.24, -.14), (.20, -.04), (.11, .05), (.075, .10), (0, .135), (-.075, .10), (-.11, .05), (-.20, -.04)]
        ankle.plate(q * .235 - .03, 0, 0, [(-x, y) for x, y in e], .06, 'feet', .018, 2, ry=math.pi / 2)
        screw(ankle, q * .268, .02, 0, 'x', .042, q)
        for z in (-.11, .11): screw(ankle, q * .268, -.075, z, 'x', .024, q)
    ankle.cyl(0, .0, 0, .085, .40, 'servo2', 16, b=.02, rz=math.pi / 2)

# ---- cou : servos empilés en léger zigzag, équerres alu, câble
neck = Node('neck', (0, .06, .30), torso)
servo(neck, 0, .02, 0, .34, .36, .30)
for q in (-1, 1): horn(neck, q * .185, .06, 0, q, .10, 'shell')
servo(neck, 0, .36, -.03, .28, .32, .30, rx=-.10)
for q in (-1, 1):
    neck.plate(q * .165 - .015, .36, -.04, [(-x, y + .16) for x, y in lobe(.34, .085)], .03, 'metal', .008, 1, ry=math.pi / 2)
    for y in (.52, .18): screw(neck, q * .183, y, -.04, 'x', .032, q)
servo(neck, 0, .68, -.02, .30, .32, .30, rx=.08)
for q in (-1, 1): horn(neck, q * .165, .72, -.02, q, .10)
servo(neck, 0, .97, .02, .27, .26, .30)
neck.box(0, 1.10, .02, .40, .06, .36, 'metal', .015)
neck.tube([(.12, -.02, -.16), (.25, .22, -.26), (.24, .55, -.30), (.17, .86, -.24), (.06, 1.04, -.12)], .024, 'servo', 7, smooth=6)
neck.tube([(-.10, .0, -.16), (-.2, .30, -.27), (-.19, .62, -.28), (-.08, .92, -.18)], .018, 'fil', 6, smooth=6)

# ---- tête
head = Node('head', (0, 1.17, .0), neck)
W, HF, HB, ZF, ZB = .72, .93, .54, .80, -.86
N = 30
def arch(w, h, z, y0=.0, e=2.5):
    r = []
    for i in range(N + 1):
        a = math.pi * i / N; c, s_ = math.cos(a), math.sin(a)
        r.append((math.copysign(abs(c) ** (2 / e), c) * w, y0 + s_ ** (2 / 2.15) * h, z))
    return r
def sec(t):   # t : 0 devant → 1 derrière
    h = HF + (HB - HF) * (t ** 1.55); w = W - .05 * t * t; return w, h
S_ = []
for i in range(5): a = math.pi / 2 * i / 4; w, h = sec(0); S_.append(arch(w - .035 + math.sin(a) * .035, h - .035 + math.sin(a) * .035, ZF + .035 * math.cos(a)))   # lèvre arrondie
for i in range(1, 13): t = i / 12; w, h = sec(t); S_.append(arch(w, h, ZF + (ZB - ZF) * t))
for i in range(1, 9):  a = math.pi / 2 * i / 8; w, h = sec(1); k = max(.02, math.cos(a)); S_.append(arch(w * (.25 + .75 * k), h * k, ZB - .24 * math.sin(a)))       # arrière bombé
head.loft(S_, 'shell', angle=60)
In = [];
for i in range(4): a = math.pi / 2 * i / 3; w, h = sec(0); In.append(arch(w - .035 - math.sin(a) * .035, h - .035 - math.sin(a) * .035, ZF + .035 * math.cos(a)))
w, h = sec(0); In.append(arch(w - .07, h - .07, ZF - .17)); head.loft(In, 'shell', inside=True, angle=50)
# visage gris, dans le creux de la coque
F = arch(w - .065, h - .065, 0); head.plate(0, 0, ZF - .24, [(p[0], p[1]) for p in F], .06, 'face', .0, angle=30)
# joint sombre entre visage et coque
# œil : gros anneau tout doux + caméra
ex, ey, ez = -.13, .455, ZF - .18
with head.push(ex, ey, ez, rx=math.pi / 2):
    R0, R1 = .155, .315; pr = [(R0, .02)]
    for i in range(15): a = math.pi * (1 - i / 14); pr.append(((R0 + R1) / 2 + math.cos(a) * (R1 - R0) / 2, .12 + math.sin(a) ** .8 * .115))
    pr.append((R1, -.01)); head.lathe(0, 0, 0, pr, 'eye', 44, angle=75)
    head.lathe(0, 0, 0, [(.158, .0), (.158, .165), (.145, .175), (.132, .165), (.128, .11), (.115, .105), (.112, .13), (.10, .14), (.092, .13), (.09, .09), (.0, .09)], 'optique', 36, angle=30)
    head.lathe(0, 0, 0, [(.10, .098), (.085, .125), (.055, .147), (0, .158)], 'lens', 28, angle=80)
head.ball(ex + .045, ey + .05, ez + .150, .026, .026, .012, 'glint', 10, 6); head.ball(ex - .035, ey - .04, ez + .150, .012, .012, .008, 'glint', 8, 5)
head.plate(.36, .50, ZF - .185, rrect(.19, .085, .042, 6), .018, 'optique', .006, 2); head.ball(.39, .50, ZF - .168, .022, .022, .008, 'lens', 10, 6)
head.lathe(.36, .33, ZF - .183, [(0, 0), (.028, 0), (.028, .01), (0, .018)], 'led', 14, rx=math.pi / 2)
for x in (-.46, .46): screw(head, x, .16, ZF - .178, 'z', .026)
# bec : plaque du haut, coins ronds, qui dépasse un peu
def bill(w, l, z0, r=.17): return [(x, -(y + z0 + l / 2)) for x, y in rrect(w, l, (.05, .05, r, r), 7)]
head.plate(0, -.105, 0, bill(1.52, 2.04, -1.10), .11, 'beak', .042, 4, rx=-math.pi / 2, angle=50)
head.box(0, .0, .72, 1.30, .02, .16, 'shell', .008, 1)
for s in (-1, 1):   # joues du bec : charnière à trois vis
    e = [(-.17, -.24), (.20, -.10), (.23, .02), (.10, .20), (.03, .27), (-.06, .285), (-.15, .23), (-.19, .10)]
    head.plate(s * .745 - .03, .02, -.80, [(-x, y) for x, y in e], .06, 'beak', .022, 3, ry=math.pi / 2, angle=50)
    for y, z in ((.18, -.86), (.02, -.68), (.02, -.92)): screw(head, s * .776, y, z, 'x', .032, s)
head.box(0, -.17, .02, .42, .12, .42, 'servo', .03)
jaw = Node('jaw', (0, -.14, -.80), head)
jaw.plate(0, -.13, 0, bill(1.46, 1.92, -.04), .10, 'beak', .04, 4, rx=-math.pi / 2, angle=50)
jaw.plate(0, -.035, 0, bill(1.22, 1.52, .22, .12), .014, 'sole', .005, 1, rx=-math.pi / 2)
for s in (-1, 1): jaw.box(s * .69, .0, .02, .06, .20, .30, 'beak', .02)

if __name__ == '__main__':
    bake_ao(root, 72, 1.1, 1.15, .30, ground=False, skip=('glint', 'led', 'lens'))
    write_glb(sys.argv[1], [root], nouv=True)
