"""La petite ville : maisons à la française (volets, lucarnes, balcons en fer, colombages), commerces, bâtiments publics,
ferme, pont de pierre, mobilier. Façade vers +z, origine au sol. python3 tools/monde/ville.py game/assets/monde/ville.glb"""
import sys, os, math, random
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import *
OUT = []
W1 = (1, 1, 1)
def obj(name): n = Node(name + ('_l' if LOW[0] else '')); OUT.append(n); return n
import lib
lib.TEXTURED = {'enduit', 'pierre', 'tuile', 'ardoise', 'bois', 'planche', 'pave', 'brique', 'paille'}
FL = [srgb(h) for h in (0xff4f6d, 0xffc22e, 0xffffff, 0xff7fb0, 0x9a6bff, 0xff7a33)]
def flowers(n, x, y, z, w, r, k=9, d=.28):
    for i in range(k): n.ball(x + (i / (k - 1) - .5) * w, y + r.uniform(-.03, .09), z + r.uniform(-.1, .1), .19, .16, .17, 'plante', 7, 5, col=(.10, .26, .05))
    for i in range(k * 2): n.ball(x + r.uniform(-.5, .5) * w, y + r.uniform(.08, .24), z + r.uniform(-.05, d), .085, .075, .085, 'plante', 6, 4, col=r.choice(FL))
def window(n, x, y, z, w, h, sh=True, box=False, r=None, cols=2, rows=3, surround='pierre', top=True):
    """encadrement, vitre en retrait, petits bois, appui, volets à lames, jardinière"""
    n.box(x, y, z + .02, w, h, .06, 'verre', 0)
    t = .20
    for s in (-1, 1): n.box(x + s * (w / 2 + t / 2), y, z + .10, t, h + .1, .24, surround, .03, 1)
    if top: n.box(x, y + h / 2 + .16, z + .12, w + .62, .32, .30, surround, .04, 1)
    n.box(x, y - h / 2 - .09, z + .16, w + .60, .18, .40, surround, .04, 1)
    for i in range(cols + 1): n.box(x + (i / cols - .5) * w * .985, y, z + .07, .10 if 0 < i < cols else .13, h, .10, 'blanc', .015, 1)
    for i in range(rows + 1): n.box(x, y + (i / rows - .5) * h * .985, z + .07, w, .07 if 0 < i < rows else .13, .09, 'blanc', .012, 1)
    if sh:
        for s in (-1, 1):
            cx = x + s * (w / 2 + t + w * .27); ww = w * .5
            for q in (-1, 1): n.box(cx + q * (ww / 2 - .06), y, z + .11, .12, h, .10, 'boisp', .02, 1)
            for q in (-1, 0, 1): n.box(cx, y + q * (h / 2 - .06), z + .11, ww, .12, .10, 'boisp', .02, 1)
            k = max(4, int(h / .30))
            for i in range(k): n.box(cx, y + ((i + .5) / k - .5) * (h - .2), z + .10, ww - .2, .15, .035, 'boisp', 0, rx=.5)
    if box:
        n.box(x, y - h / 2 + .10, z + .46, w + .35, .32, .36, 'boisp', .04, 1); flowers(n, x, y - h / 2 + .32, z + .48, w + .2, r)
def door(n, x, y, z, w=1.9, h=3.9, glass=False, steps=1):
    n.box(x, y + h / 2, z + .05, w, h, .12, 'boisp', .02)
    if glass: n.box(x, y + h * .56, z + .10, w * .70, h * .66, .06, 'verre', 0)
    else:
        for q in (-1, 1):
            for yy, hh in ((.24, .30), (.62, .34)): n.box(x + q * w * .23, y + h * yy, z + .12, w * .34, h * hh, .06, 'boisp', .025, 1)
        n.box(x, y + h * .9, z + .11, w * .8, h * .12, .05, 'verre', 0)
    for s in (-1, 1): n.box(x + s * (w / 2 + .15), y + h / 2, z + .12, .30, h, .30, 'pierre', .04, 1)
    n.box(x, y + h + .18, z + .16, w + .9, .36, .42, 'pierre', .05, 1); n.ball(x + w * .36, y + h * .46, z + .20, .08, .08, .08, 'laiton', 8, 6)
    for i in range(steps): n.box(x, y - .12 - i * .24, z + .45 + i * .4, w + 1.0 + i * .3, .24, .9 + i * .1, 'pierre', .05, 1)
def slab(n, x0, x1, p, q, t, mat, lip=True, **k):
    """pan de toit entre deux lignes (y,z)"""
    (y0, z0), (y1, z1) = p, q; L = math.hypot(y1 - y0, z1 - z0); a = math.atan2(y1 - y0, z0 - z1)
    n.box((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, x1 - x0, t, L, mat, .04, 1, rx=a, maxe=2.2, **k)
def gable(n, x, z0, z1, y0, h, t, mat, sgn):
    n.plate(x if sgn > 0 else x, y0, 0, [(-z1, 0), (-z0, 0), (-(z0 + z1) / 2, h)][::1], t, mat, 0, ry=math.pi / 2 * 1, maxe=1.8)
def chimney(n, x, y, z, h, w=.9, d=.75):
    n.box(x, y + h / 2, z, w, h, d, 'brique', .03, 1, maxe=1.2); n.box(x, y + h, z, w + .22, .2, d + .22, 'pierre', .04, 1)
    for s in (-1, 1): n.lathe(x + s * w * .22, y + h + .1, z, [(.15, 0), (.17, .1), (.13, .45), (.17, .55), (.1, .55), (.09, .3)], 'terre', 10)
def awning(n, x, y, z, w, d, cols, drop=.95):
    k = max(5, int(w / .62)) | 1
    for i in range(k):
        cx = x + ((i + .5) / k - .5) * w; c = cols[i % 2]; ww = w / k + .004; L = math.hypot(d, drop)
        n.box(cx, y - drop / 2, z + d / 2, ww, .06, L, 'toile', .0, col=c, rx=math.atan2(drop, d))
        n.lathe(cx, y - drop - .02, z + d - .03, [(ww / 2, -.0), (ww / 2, .05)], 'toile', 8, col=c); n.box(cx, y - drop - .16, z + d, ww, .30, .05, 'toile', .0, col=c)
def lantern(n, x, y, z):
    n.tube([(x, y, z), (x, y + .1, z + .35), (x, y - .05, z + .62)], .035, 'fer', 6, smooth=3); n.lathe(x, y - .62, z + .62, [(.0, .56), (.20, .42), (.18, .38)], 'fer', 6); n.lathe(x, y - .62, z + .62, [(.10, 0), (.16, .38)], 'lampe', 6); n.cyl(x, y - .64, z + .62, .12, .06, 'fer', 6, b=0)

# ---------- maisons ----------
def cottage(name, w, d, h, rh, seed, wing=False, two=False):
    n = obj(name); r = random.Random(seed); fz = d / 2; ov = .75
    n.box(0, .45, 0, w + .3, 1.5, d + .3, 'pierre', .08, 1, maxe=1.5); n.box(0, h / 2 + .3, 0, w, h, d, 'enduit', 0, maxe=1.3)
    for sx in (-1, 1):
        for i in range(int(h / .62)): n.box(sx * (w / 2), 1.3 + i * .62, fz, (.9 if i % 2 else .58), .56, (.58 if i % 2 else .9) , 'pierre', .05, 1)   # chaîne d’angle
        n.plate(sx * (w / 2) - .1, h + .3, 0, [(-fz, 0), (fz, 0), (0, rh)], .2, 'enduit', 0, ry=math.pi / 2, maxe=1.5)
    t = h + .3
    for s in (1, -1):
        e = (t - ov * rh / fz, s * (fz + ov)); slab(n, -w / 2 - ov, w / 2 + ov, e, (t + rh, 0), .26, 'tuile')
        n.box(0, e[0] - .10, e[1], w + 2 * ov, .26, .14, 'bois', .02, 1); n.tube([(-w / 2 - ov, e[0] - .05, e[1] + s * .16), (w / 2 + ov, e[0] - .05, e[1] + s * .16)], .12, 'zinc', 8)
        for sx in (-1, 1): slab(n, sx * (w / 2 + ov) - .09, sx * (w / 2 + ov) + .09, (e[0] - .12, e[1]), (t + rh - .12, 0), .34, 'bois')
    for i in range(int((w + 2 * ov) / .62)): n.lathe(-w / 2 - ov + .31 + i * .62, t + rh + .06, 0, [(.20, -.34), (.23, .34)], 'tuile', 8, rz=math.pi / 2)
    chimney(n, -w * .27, t + rh * .45, -d * .16, rh * .8)
    dx = -w * .20 if not two else 0; door(n, dx, .75, fz, 1.9, 3.9, steps=2); lantern(n, dx + 1.6, 4.6, fz)
    # auvent de porte
    slab(n, dx - 1.6, dx + 1.6, (5.05, fz + 1.5), (5.85, fz), .16, 'tuile')
    for s in (-1, 1): n.tube([(dx + s * 1.4, 4.2, fz + .1), (dx + s * 1.4, 4.95, fz + 1.2)], .07, 'bois', 6)
    for x in ([w * .25] if not two else [-w * .33, w * .33]): window(n, x, 3.0, fz, 1.7, 2.3, True, True, r)
    if two:
        for x in (-w * .33, 0, w * .33): window(n, x, 7.2, fz, 1.5, 2.1, True, x != 0, r)
    for s in (-1, 1):
        with n.push(ry=s * math.pi / 2):
            window(n, 0, 3.0, w / 2, 1.6, 2.2, True, s > 0, r)
            if two: window(n, 0, 7.2, w / 2, 1.5, 2.0, True)
            window(n, 0, t + rh * .34, w / 2 + .1, 1.0, 1.2, False, cols=2, rows=2)
    # lucarne
    if not two or rh > 4:
        lx = w * .25; ly = t + rh * .22; lz = fz * .80
        n.box(lx, ly + .7, lz - 1.0, 2.0, 1.9, 2.2, 'enduit', 0); window(n, lx, ly + .75, lz + .1, 1.0, 1.2, False, cols=2, rows=2)
        n.plate(lx, ly + 1.65, lz - .1, [(-1.0, 0), (1.0, 0), (0, .95)], .2, 'enduit', 0)
        for s in (-1, 1): n.box(lx + s * .62, ly + 2.1, lz - .95, 1.65, .16, 2.7, 'tuile', .03, 1, rz=-s * .76)
    # vigne vierge sur un côté + pots
    for i in range(46): a, b = r.random() ** 1.6, r.random(); n.ball(w / 2 - .1 - a * 1.9, .8 + b * (h - .8) * (1 - a * .6), fz + .06, .30, .26, .12, 'plante', 6, 4, col=(.09 + .05 * r.random(), .24 + .1 * r.random(), .05))
    for s in (-1, 1):
        px = dx + s * 1.75; n.lathe(px, 0, fz + .9, [(0, 0), (.30, 0), (.42, .62), (.46, .62), (.46, .74), (.36, .74), (0, .64)], 'terre', 14); n.ball(px, 1.05, fz + .9, .46, .44, .46, 'plante', 9, 7, col=(.09, .25, .06))
        for i in range(7): a = i * 2.4; n.ball(px + math.cos(a) * .36, 1.15 + .25 * math.sin(i * 1.7), fz + .9 + math.sin(a) * .36, .09, .08, .09, 'plante', 6, 4, col=r.choice(FL))
    return n

def immeuble(name, w, d, fl, seed, awn, shop='x', slate=True):
    """immeuble de ville : commerce au rez-de-chaussée, balcons, toit mansardé à lucarnes"""
    n = obj(name); r = random.Random(seed); fz = d / 2; g = 5.4; H = g + fl * 4.4
    n.box(0, g / 2, 0, w, g, d, 'pierre', .06, 1, maxe=1.4); n.box(0, g + (H - g) / 2, 0, w - .1, H - g, d - .1, 'enduit', 0, maxe=1.3)
    for y, e, t in ((g, .5, .42), (H, .75, .5), (g + 4.4, .28, .22)): n.box(0, y, 0, w + e, t, d + e, 'pierre', .08, 2)
    for i in range(int(w / .7)): n.box((i + .5) * .7 - w / 2 + (w % .7) / 2, H - .36, fz + .20, .26, .30, .32, 'pierre', .04, 1)
    # devanture
    n.box(-w * .12, 2.3, fz + .06, w * .60, 3.5, .10, 'verre', 0); 
    for i in range(4): n.box(-w * .42 + i * w * .2, 2.4, fz + .16, .20, 4.0, .26, 'boisp', .04, 1)
    n.box(-w * .12, .42, fz + .17, w * .62, .84, .26, 'boisp', .05, 1); n.box(-w * .12, 4.42, fz + .20, w * .66, .62, .34, 'boisp', .06, 1); n.box(-w * .12, 4.42, fz + .39, w * .56, .40, .05, 'enseigne', .02, 1)
    door(n, w * .34, .2, fz, 1.7, 3.7, True); awning(n, -w * .12, 4.15, fz + .3, w * .64, 1.9, awn)
    nw = 3
    for f in range(fl):
        y = g + 2.45 + f * 4.4
        for i in range(nw): window(n, (i - 1) * w * .31, y, fz - .05, 1.35, 2.7, True, f == 1 and i != 1, r, rows=3)
        if f == 0:   # balcon filant en fer forgé
            yb = y - 1.55; n.box(0, yb - .08, fz + .55, w * .94, .16, 1.0, 'pierre', .04, 1)
            for i in range(5): n.box((i / 4 - .5) * w * .86, yb - .38, fz + .35, .22, .5, .55, 'pierre', .08, 1)
            for yy in (.12, 1.05): n.box(0, yb + yy, fz + .98, w * .92, .06, .06, 'fer', 0)
            k = int(w * .92 / .24)
            for i in range(k + 1): n.box((i / k - .5) * w * .92, yb + .58, fz + .98, .035, .94, .035, 'fer', 0)
            for i in range(0, k, 4): n.torus((i + 2) / k * w * .92 - w * .46, yb + .6, fz + .98, .22, .022, 'fer', 12, 4, rx=math.pi / 2)
    for s in (-1, 1):
        with n.push(ry=s * math.pi / 2):
            for f in range(fl):
                for x in (-d * .24, d * .24): window(n, x, g + 2.45 + f * 4.4, w / 2 - .05, 1.25, 2.5, False)
    # toit mansardé
    m = 'ardoise' if slate else 'tuile'; h1, i1 = 3.3, .95; a, b = w / 2 + .12, d / 2 + .12
    S = [[(-x, y, -z), (x, y, -z), (x, y, z), (-x, y, z)] for x, y, z in ((a, H + .2, b), (a - i1, H + h1, b - i1), (a - i1 - 1.6, H + h1 + 1.2, b - i1 - 1.6))]
    n.loft(S, m, close=True, cap1=True, maxe=1.6); 
    for (x, z, q, l) in ((0, 1, 0, a), (0, -1, 0, a), (1, 0, 1, b), (-1, 0, 1, b)): n.box(x * (a - i1), H + h1, z * (b - i1), (.22 if q else 2 * (a - i1) + .22), .2, (2 * (b - i1) + .22 if q else .22), 'zinc', .06, 1)
    for i in (-1, 1) if w < 10 else (-1, 0, 1):
        x = i * w * .29; y = H + 1.65; z = fz - .42; n.box(x, y, z - .5, 1.7, 2.5, 1.2, 'pierre', .05, 1); window(n, x, y - .05, z + .1, .95, 1.7, False, top=False); n.lathe(x, y + 1.15, z + .12, [(0, -.62), (.0, -.62), (.95, -.62), (.95, .35)], 'zinc', 14, rx=math.pi / 2, a0=math.pi / 2, a1=math.pi * 1.5)
        n.plate(x, y + 1.1, z - .02, [(math.cos(math.pi * k / 10) * .85, math.sin(math.pi * k / 10) * .62) for k in range(11)], .2, 'pierre', .03, 1)
    chimney(n, w / 2 - 1.3, H + h1 - .6, -d * .2, 3.2, .8, 1.9); return n

def colombage(name, w, d, seed):
    """maison à pans de bois, étages en encorbellement"""
    n = obj(name); r = random.Random(seed); fz = d / 2; g = 5.0
    n.box(0, g / 2, 0, w, g, d, 'pierre', .06, 1, maxe=1.4); y = g; e = 0
    door(n, w * .24, .2, fz, 1.8, 3.7); window(n, -w * .2, 2.9, fz, 2.3, 2.4, False, True, r, cols=3); lantern(n, w * .02 + .3, 4.3, fz)
    for f in range(2):
        e += .42; hh = 4.3; ww, dd, z = w + e, d + e * 2, fz + e; n.box(0, y + hh / 2, 0, ww, hh, dd, 'enduit', 0, maxe=1.3)
        n.box(0, y + .05, 0, ww + .2, .42, dd + .2, 'bois', .05, 1); n.box(0, y + hh - .1, 0, ww + .14, .30, dd + .14, 'bois', .04, 1)
        for i in range(int(ww / .8)): n.box((i + .5) * .8 - ww / 2 + (ww % .8) / 2, y - .22, z - .05, .26, .26, .5, 'bois', .04, 1)
        X = [-ww / 2 + .12, -ww * .20, ww * .20, ww / 2 - .12]
        for x in X: n.box(x, y + hh / 2, z + .03, .30, hh, .18, 'bois', .03, 1)
        n.box(0, y + 1.05, z + .02, ww, .24, .16, 'bois', .03, 1)
        for x0, x1 in ((X[0], X[1]), (X[3], X[2])):   # croix de Saint-André et écharpes
            c = (x0 + x1) / 2; L = math.hypot(x1 - x0, .95); a = math.atan2(.95, x1 - x0)
            for s in (-1, 1): n.box(c, y + .6, z + .01, L, .20, .13, 'bois', .02, 1, rz=s * a)
            window(n, c, y + 2.55, z, 1.25, 2.0, False, f == 0, r, surround='bois')
        window(n, 0, y + 2.55, z, 1.5, 2.0, f == 0, True, r, surround='bois')
        for s in (-1, 1):
            with n.push(ry=s * math.pi / 2):
                for x in (-dd / 2 + .15, 0, dd / 2 - .15): n.box(x, y + hh / 2, ww / 2 + .02, .30, hh, .16, 'bois', .03, 1)
                for x0, x1 in ((-dd / 2, 0), (dd / 2, 0)): n.box((x0 + x1) / 2, y + hh / 2, ww / 2 + .01, math.hypot(dd / 2, hh * .86), .22, .13, 'bois', .02, 1, rz=math.atan2(hh * .86, x1 - x0) if x1 > x0 else -math.atan2(hh * .86, x0 - x1))
        y += hh
    # pignon pointu sur la rue
    ww = w + e; dd = d + 2 * e; rh = 5.6; hx = ww / 2; ov = .7
    for z in (dd / 2 - .2, -dd / 2): n.plate(0, y, z, [(-hx, 0), (hx, 0), (0, rh)], .2, 'enduit', 0, maxe=1.5)
    window(n, 0, y + 1.7, dd / 2, 1.2, 1.7, False, surround='bois'); 
    for s in (-1, 1):
        L = math.hypot(hx + ov, rh * (hx + ov) / hx); a = math.atan2(rh, hx); cx, cy = s * (hx + ov) / 2, y + rh - rh * (hx + ov) / hx / 2
        n.box(cx, cy, 0, L, .26, dd + 2 * ov, 'tuile', .04, 1, rz=-s * a, maxe=2.2)
        for z in (dd / 2 + ov, -dd / 2 - ov): n.box(cx, cy - .14, z, L, .34, .16, 'bois', .03, 1, rz=-s * a)
        n.box(s * hx * .5, y + rh * .28, dd / 2 + .02, .22, rh * .66, .14, 'bois', .02, 1)
    n.box(0, y + .1, dd / 2 + .02, ww, .28, .16, 'bois', .03, 1)
    for i in range(int((dd + 2 * ov) / .62)): n.lathe(0, y + rh + .1, -dd / 2 - ov + .31 + i * .62, [(.21, -.34), (.24, .34)], 'tuile', 8, rx=math.pi / 2)
    chimney(n, hx * .5, y + rh * .3, -d * .22, 4.0); return n
for low in (False, True):
    LOW[0] = low
    cottage('maison1', 11, 8.5, 5.6, 4.6, 3); cottage('maison2', 11.5, 8.5, 9.4, 4.4, 5, two=True)
    immeuble('immeuble1', 10.5, 9.5, 2, 3, (srgb(0xc83232), srgb(0xfff4e2))); immeuble('immeuble2', 9.4, 9.5, 3, 6, (srgb(0x2f7d5b), srgb(0xfff4e2)))
    colombage('colombage', 8.8, 8.6, 2)
LOW[0] = False

# ---------- ferme ----------
n = obj('grange'); w, d, h = 14, 11, 6.2
n.box(0, .35, 0, w + .3, 1.0, d + .3, 'pierre', .08, 1, maxe=1.6)
P = [(-d / 2, 0), (d / 2, 0), (d / 2, h), (d * .33, h + 3.3), (0, h + 5.0), (-d * .33, h + 3.3), (-d / 2, h)]
n.plate(0, .4, -d / 2, [(p[0] / d * w, p[1]) for p in P], d, 'planche', 0, maxe=1.6)
sx = w / d
for (y0, x0), (y1, x1) in (((h, d / 2), (h + 3.3, d * .33)), ((h + 3.3, d * .33), (h + 5.0, 0))):
    for s in (-1, 1):
        X0, X1 = s * (x0 * sx + (.55 if y0 == h else 0)), s * x1 * sx; Y0, Y1 = y0 + .4 - (.6 if y0 == h else 0), y1 + .4; L = math.hypot(X1 - X0, Y1 - Y0); a = math.atan2(Y1 - Y0, abs(X1 - X0))
        n.box((X0 + X1) / 2, (Y0 + Y1) / 2 + .12, 0, L + .1, .24, d + 1.4, 'ardoise', .04, 1, rz=-s * a, maxe=2)
        for z in (-1, 1): n.box((X0 + X1) / 2, (Y0 + Y1) / 2 - .05, z * (d / 2 + .7), L + .1, .36, .16, 'blanc', .03, 1, rz=-s * a)
z = d / 2
for s in (-1, 1): n.box(s * w / 2, h / 2 + .6, z + .02, .34, h, .2, 'blanc', .03, 1)
for s in (-1, 1):
    x = s * 1.75; n.box(x, 2.9, z + .10, 3.4, 5.0, .18, 'planche', .02, 1)
    for yy in (.5, 2.9, 5.3): n.box(x, yy, z + .22, 3.4, .26, .1, 'blanc', .02, 1)
    for q in (-1, 1): n.box(x + q * 1.57, 2.9, z + .22, .26, 5.0, .1, 'blanc', .02, 1)
    for yy in (1.7, 4.1):
        for q in (-1, 1): n.box(x, yy, z + .20, math.hypot(3.1, 2.3), .2, .08, 'blanc', .01, 1, rz=q * math.atan2(2.3, 3.1))
n.box(0, 5.75, z + .3, 7.6, .22, .24, 'fer', .04, 1); n.box(0, 8.4, z + .08, 2.3, 2.3, .16, 'planche', .02, 1)
for q in (-1, 1): n.box(0, 8.4, z + .2, 2.9, .2, .08, 'blanc', .01, 1, rz=q * math.pi / 4); n.box(q * 1.1, 8.4, z + .2, .22, 2.4, .1, 'blanc', .02, 1); n.box(0, 8.4 + q * 1.1, z + .2, 2.4, .22, .1, 'blanc', .02, 1); window(n, q * 5.2, 3.6, z, 1.5, 1.7, False, surround='blanc')
n = obj('silo')
n.lathe(0, 0, 0, [(2.2, 0), (2.2, .5), (2.05, .55)] + [(2.05 + (.05 if i % 2 else 0), .8 + i * .55) for i in range(18)] + [(2.05, 10.6)], 'zinc', 32, angle=25); n.lathe(0, 10.6, 0, [(2.2, 0), (2.2, .2), (1.9, .9), (1.2, 1.6), (.4, 2.0), (.3, 2.3), (0, 2.35)], 'zinc', 32, angle=30)
for i in range(20): n.box(0, .8 + i * .5, 2.25, .6, .06, .06, 'fer', 0)
for s in (-1, 1): n.box(s * .3, 5.4, 2.25, .06, 10.2, .06, 'fer', 0)
n = obj('moulin'); 
n.lathe(0, 0, 0, [(3.1, 0), (3.0, 1.0), (2.85, 1.1), (2.2, 9.6), (2.4, 9.8), (2.4, 10.2)], 'enduit', 32, maxe=1.6, angle=30); n.lathe(0, 0, 0, [(3.3, -.1), (3.25, .9), (3.0, 1.1)], 'pierre', 32); n.lathe(0, 10.1, 0, [(2.75, 0), (2.6, .5), (1.9, 1.7), (.9, 2.8), (.12, 3.3), (0, 3.7)], 'ardoise', 32, angle=40)
door(n, 0, .3, 2.75, 1.7, 3.5); 
for y, q in ((6.2, 2.35), (8.6, 2.08)): window(n, 0, y, q, .9, 1.2, False, cols=2, rows=2)
n.cyl(0, 10.6, 2.7, .30, 1.5, 'bois', 12, rx=math.pi / 2)
n = obj('ailes'); n.cyl(0, 0, .1, .55, .6, 'bois', 16, rx=math.pi / 2)
for k in range(4):
    with n.push(rz=k * math.pi / 2 + .3):
        n.box(0, 3.5, 0, .26, 7.0, .22, 'bois', .03, 1)
        for i in range(9): n.box(.75, 1.6 + i * .66, 0, 1.6, .10, .10, 'bois', 0)
        n.box(1.5, 4.25, 0, .10, 5.4, .10, 'bois', 0); n.box(.80, 4.25, .07, 1.35, 5.2, .03, 'toile', 0, col=(.93, .88, .78), rx=.0, ry=.06)
n = obj('foin'); n.lathe(0, 1.05, 0, [(0, -1.0), (.95, -1.0), (1.05, -.9), (1.05, .9), (.95, 1.0), (0, 1.0)], 'paille', 24, rz=math.pi / 2, angle=40)
for i in range(3):
    for s in (-1, 1): n.torus(s * 1.0, 1.05, 0, .25 + i * .28, .04, 'paille', 20, 4, rz=math.pi / 2, col=(.72, .72, .72))
n = obj('caisse'); n.box(0, .55, 0, 1.0, 1.0, 1.0, 'bois', .02, 1)
for x in (-1, 1):
    for y in (0, 1):
        for q in (0, 1): n.box(*( (0, .1 + y * .9, x * .53) if q else (x * .53, .1 + y * .9, 0)), *((1.12, .18, .08) if q else (.08, .18, 1.12)), 'bois', .02, 1, col=(.75, .75, .75))
        n.box(x * .47, .55, (y * 2 - 1) * .54, .18, 1.08, .08, 'bois', .02, 1, col=(.75, .75, .75))
n = obj('tonneau'); n.lathe(0, 0, 0, [(0, 0), (.42, 0), (.52, .35), (.55, .65), (.52, .95), (.42, 1.3), (.38, 1.3), (.38, 1.22), (0, 1.22)], 'bois', 18, angle=40)
for y, q in ((.2, .485), (.48, .545), (.82, .545), (1.1, .485)): n.cyl(0, y, 0, q, .09, 'fer', 18, b=0)

# ---------- mobilier ----------
n = obj('bordure'); n.box(0, .16, 0, .46, .36, .98, 'pierre', .09, 2)
n = obj('lampadaire'); n.lathe(0, 0, 0, [(.42, 0), (.42, .25), (.30, .35), (.26, .9), (.15, 1.1), (.10, 1.4), (.085, 5.0), (.14, 5.1), (.09, 5.25)], 'fer', 12, angle=40)
n.lathe(0, 5.2, 0, [(.12, 0), (.18, .12), (.32, .95)], 'lampe', 6, angle=20); n.lathe(0, 6.12, 0, [(.42, 0), (.40, .08), (.20, .42), (.07, .5), (.09, .6), (0, .72)], 'fer', 6, angle=20)
for k in range(6): a = k * TAU / 6 ; n.tube([(math.sin(a) * .19, 5.3, math.cos(a) * .19), (math.sin(a) * .34, 6.15, math.cos(a) * .34)], .022, 'fer', 4)
n.box(0, 4.55, 0, 1.3, .05, .05, 'fer', 0)
for s in (-1, 1): n.lathe(s * .62, 3.75, 0, [(0, 0), (.30, .12), (.38, .4), (.32, .4), (0, .3)], 'terre', 12); [n.tube([(s * .62, 4.55, 0), (s * .62 + q * .36, 4.12, 0)], .012, 'fer', 4) for q in (-1, 1)]; flowers(n, s * .62, 4.2, 0, .5, random.Random(s + 4), 5, .1)
n = obj('banc')
for s in (-1, 1): n.tube([(s * 1.2, 0, .45), (s * 1.2, .8, .40), (s * 1.2, .85, -.35), (s * 1.2, 1.75, -.55)], .05, 'fer', 6, smooth=3); n.tube([(s * 1.2, 0, -.5), (s * 1.2, .82, -.3)], .05, 'fer', 6)
for i in range(4): n.box(0, .90, .36 - i * .22, 2.8, .07, .17, 'bois', .02, 1)
for i in range(3): n.box(0, 1.15 + i * .24, -.43 - i * .055, 2.8, .17, .07, 'bois', .02, 1, rx=-.2)
n = obj('cloture'); 
for i in range(5): n.box(-1.6 + i * .8, .72, 0, .42, 1.35, .10, 'blanc', .02, 1); n.plate(-1.6 + i * .8, 1.38, -.05, [(-.21, 0), (.21, 0), (0, .22)], .10, 'blanc', .01, 1)
for y in (.42, 1.05): n.box(0, y, -.08, 4.0, .14, .08, 'blanc', .02, 1)
n = obj('jardiniere'); n.box(0, .42, 0, 2.6, .8, .9, 'pierre', .08, 2)
r = random.Random(3)
for i in range(24): n.ball(r.uniform(-1.1, 1.1), .95 + r.uniform(-.05, .3), r.uniform(-.3, .3), .26, .24, .24, 'plante', 7, 5, col=(.08 + .04 * r.random(), .22 + .1 * r.random(), .05))
for i in range(30): n.ball(r.uniform(-1.15, 1.15), 1.15 + r.uniform(0, .22), r.uniform(-.42, .42), .10, .09, .10, 'plante', 6, 4, col=r.choice(FL))
n = obj('fontaine'); 
n.lathe(0, 0, 0, [(4.6, 0), (4.6, .25), (4.3, .3), (4.1, .95), (4.35, 1.1), (4.35, 1.28), (3.85, 1.3), (3.8, .5), (0, .45)], 'pierre', 40, angle=35, maxe=1.2); n.lathe(0, 1.05, 0, [(3.85, 0), (0, 0.001)], 'eauf', 32)
n.lathe(0, .4, 0, [(.9, 0), (.8, .4), (.42, .7), (.36, 1.6), (.6, 1.9), (1.9, 2.25), (2.05, 2.5), (1.85, 2.5), (.4, 2.2)], 'pierre', 32, angle=40); n.lathe(0, 2.82, 0, [(1.88, 0), (0, .001)], 'eauf', 28); n.lathe(0, 2.6, 0, [(.4, 0), (.24, .5), (.22, 1.1), (.75, 1.4), (.85, 1.6), (.7, 1.6), (.15, 1.4), (.14, 1.8), (.24, 2.0), (0, 2.2)], 'pierre', 24, angle=40)

# pont de pierre en arche (portée 26, axe x)
n = obj('pont'); L = 26; hw = 3.7
def deck(x): t = max(0, min(1, (13 - abs(x)) / 11.5)); return .12 + 1.55 * t * t * (3 - 2 * t)
N = 40; X = [-L / 2 + L * i / N for i in range(N + 1)]
def under(x): return -3.0 if abs(x) > 6.6 else -2.4 + 3.1 * math.sqrt(max(0, 1 - (x / 6.6) ** 2))
n.loft([[(x, deck(x), -hw + 2 * hw * k / 4) for k in range(5)] for x in X], 'pave')
for s in (-1, 1):
    n.loft([[(x, min(under(x), deck(x) - .2), s * hw), (x, (min(under(x), deck(x) - .2) + deck(x)) / 2, s * hw), (x, deck(x) + .05, s * hw)] for x in X], 'pierre', angle=20)
    if s < 0: pass
    for i in range(N): x = (X[i] + X[i + 1]) / 2; n.box(x, deck(x) + .52, s * (hw + .02), L / N + .01, 1.05, .46, 'pierre', .05, 1, rz=math.atan2(deck(X[i + 1]) - deck(X[i]), L / N)); 
    for i in range(0, N, 2): x = X[i] + L / N; n.box(x, deck(x) + 1.14, s * (hw + .02), L / N * 2 + .03, .24, .66, 'pierre', .06, 1, rz=math.atan2(deck(X[i + 2]) - deck(X[i]), 2 * L / N))
    for i in range(17): a = math.pi * (i + .5) / 17; x = math.cos(a) * 6.95; y = -2.4 + math.sin(a) * 3.35; n.box(x, y, s * (hw + .06), .75, 1.12, .34, 'pierre', .06, 1, rz=a - math.pi / 2, col=(1.0, .97, .9))
    for x in (-12.6, 12.6): n.box(x, .9, s * (hw + .02), 1.1, 2.3, 1.0, 'pierre', .08, 2); n.lathe(x, 2.05, s * (hw + .02), [(.62, 0), (.55, .15), (.42, .2), (.5, .5), (.36, .85), (0, .98)], 'pierre', 14)
n.loft([[(math.cos(math.pi * i / 16) * 6.6, -2.4 + math.sin(math.pi * i / 16) * 3.1, -hw), (math.cos(math.pi * i / 16) * 6.6, -2.4 + math.sin(math.pi * i / 16) * 3.1, hw)] for i in range(17)], 'pierre', inside=True)

for q in OUT:
    big = q.name.replace('_l', '') in ('grange', 'maison1', 'maison2', 'immeuble1', 'immeuble2', 'colombage', 'moulin', 'pont', 'silo', 'fontaine')
    bake_ao(q, 24, 3.2 if big else 1.0, 1.0, .34, skip=('verre', 'lampe', 'eauf'), ground=q.name not in ('ailes', 'pont'))
write_glb(sys.argv[1], OUT)
