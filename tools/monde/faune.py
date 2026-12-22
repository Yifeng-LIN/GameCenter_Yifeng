"""Animaux du décor (baleine, requin-baleine, tortue, poissons, mouton, lynx…), sculptés, tête vers +z.
python3 tools/monde/faune.py game/assets/monde/faune.glb"""
import sys, math
from concurrent.futures import ProcessPoolExecutor
from sculpture import *
from animaux import joindre, mel, clair, fonce
yeux = lambda F, x, y, z, r, sx=1: [bille((q * x, y, z), r, 0x0c0b10, 12, 8) for q in (-1, 1)] + [bille((q * x * 1.02 + .0, y + r * .5, z + r * .72), r * .28, 0xffffff, 7, 5) for q in (-1, 1)]
Y, Z = (lambda P: P[:, 1]), (lambda P: P[:, 2])
def baleine():
    F = Forme('peau', .1, .3); c, m = 0x3b66a0, 0xe6eff4
    F.add(ell((0, 0, 1.2), (1.55, 1.35, 3.6)), c).add(cap((0, .05, -.5), (0, .3, -4.6), 1.15, .3), c, .5).add(sym(cap((.1, .32, -4.7), (1.9, .5, -5.7), .34, .1, (1, .35, 1))), c, .2).add(sym(cap((1.2, -.5, 1.8), (2.7, -1.2, .4), .42, .16, (1, .4, 1))), c, .2).add(cap((0, 1.1, -1.8), (0, 1.55, -2.5), .22, .06, (.5, 1, 1)), c, .2)
    F.paint(lambda P: Y(P) + .25 + .3 * ss(1.5, -3, Z(P)), m, .08)
    for i in range(-5, 6): F.cut(cap((i * .22, -1.0 - .25 * (1 - abs(i) / 6), 3.9), (i * .24, -1.45 + .02 * i * i, .6), .05), .05, fonce(m, .3))
    F.cut(chain([(-1.5, -.1, 2.6), (-1.1, -.42, 3.9), (0, -.5, 4.75), (1.1, -.42, 3.9), (1.5, -.1, 2.6)], [.05] * 5), .05, fonce(c, .5)); return [F], [('verni', yeux(F, 1.44, .12, 2.55, .15))], 6.3
def requin():
    F = Forme('peau', .07, 2.4); c, m = 0x40586c, 0xdfe8ea
    F.add(ell((0, 0, 1.0), (1.3, .95, 3.8)), c).add(cap((0, .05, -1), (0, .15, -4.9), .85, .16), c, .5).add(ell((0, -.02, 4.0), (1.15, .5, .8)), c, .4).add(cap((0, .2, -4.8), (0, 1.9, -6.1), .3, .1, (.3, 1, 1)), c, .15).add(cap((0, .1, -4.8), (0, -.8, -5.6), .24, .08, (.3, 1, 1)), c, .15).add(cap((0, .7, .2), (0, 1.9, -.9), .5, .1, (.2, 1, 1)), c, .15).add(sym(cap((1.0, -.3, 1.8), (2.7, -.8, .5), .4, .12, (1, .3, 1))), c, .2)
    F.cut(ell((0, -.05, 4.85), (.95, .13, .4)), .06, 0x2a3440); [F.cut(sym(ell((1.15, 0, 2.7 - i * .2), (.3, .4, .035))), .03, fonce(c, .5)) for i in range(4)]
    F.paint(lambda P: Y(P) + .38, m, .08); g = np.random.default_rng(1)
    for i in range(120): z = g.uniform(-4, 4); x = g.uniform(0, 1.2); F.paint(sym(ell((x, .9, z), (.075, 1.3, .075))), 0xf0f6f6, .035) if True else 0
    F.paint(lambda P: Y(P) + .38, m, .08); return [F], [('verni', yeux(F, 1.12, .12, 3.9, .1))], 6.6
def tortue():
    c = 0x86b06a; F = Forme('peau', .05, .35); F.add(ell((0, -.05, 0), (.85, .3, 1.1)), 0xdfe0b0).add(cap((0, .0, .9), (0, .12, 1.45), .24, .2), c, .1).add(ell((0, .16, 1.6), (.29, .26, .36)), c, .1).add(sym(cap((.7, -.05, .7), (1.75, -.2, .05), .26, .1, (1, .32, 1))), c, .1).add(sym(cap((.6, -.05, -.75), (1.05, -.15, -1.35), .2, .1, (1, .35, 1))), c, .1).add(cap((0, -.02, -1), (0, 0, -1.35), .1, .02), c, .05)
    F.post.append(lambda P, C: C * (1 - .22 * ss(.3, 0, np.abs(np.sin(P[:, 0] * 11) * np.sin(P[:, 2] * 11))))[:, None]); S = Forme('peau', .04, 2.6); k = 0x7d5a34; S.add(ell((0, .08, 0), (1.0, .55, 1.25)), k).cut(lambda P: Y(P) - .0, .06).add(tore((0, .03, 0), .97, .07, 1, 1.25), clair(k, .3), .05, .02)
    def ec(P, C):
        x, y = P[:, 0], P[:, 2]; q = .42; r = np.round(y / (q * .87)); u = x / q - .5 * (np.abs(r) % 2); e = np.maximum(np.abs(u - np.round(u)), np.abs(y / (q * .87) - r)); return C * (1.18 - .75 * ss(.34, .48, e))[:, None]
    S.post.append(ec); return [F, S], [('verni', yeux(F, .235, .24, 1.7, .065))], 2.1
def poisson(kind):
    def f():
        a, b, d = ((0xf58a3a, 0xffffff, 0x2a2320), (0x2f8fe0, 0xffd53a, 0x16407a), (0xf7d13c, 0xffffff, 0x3a3a44))[kind]; h, l = ((.3, .55), (.36, .5), (.5, .42))[kind]; F = Forme('peau', .026, 1.1)
        F.add(ell((0, 0, 0), (.17, h, l)), a).add(cap((0, .02, -l * .85), (0, h * .55, -l * 1.55), .09, .1, (.3, 1, 1)), b if kind == 1 else a, .06).add(cap((0, -.02, -l * .85), (0, -h * .55, -l * 1.55), .09, .1, (.3, 1, 1)), b if kind == 1 else a, .06).add(cap((0, h * .7, .1), (0, h * (1.3 if kind < 2 else 1.7), -l * .5), .12, .07, (.25, 1, 1)), a, .05).add(cap((0, -h * .7, 0), (0, -h * (1.2 if kind < 2 else 1.6), -l * .5), .1, .05, (.25, 1, 1)), a, .05).add(sym(cap((.14, -.04, .1), (.3, -.12, -.12), .07, .05, (.5, 1, 1))), b if kind == 1 else a, .03)
        for z, w in (((.22, .05), (-.12, .06)) if kind == 0 else ((.12, .04), (-.16, .05)) if kind == 2 else ()): F.paint(lambda P, z=z, w=w: np.abs(Z(P) - z) - w - .025, d, .015); F.paint(lambda P, z=z, w=w: np.abs(Z(P) - z) - w, b if kind == 0 else d, .015)
        if kind == 1: F.paint(ell((0, .15, -.1), (.3, .12, .4)), d, .03)
        F.cut(ell((0, -.06, l), (.1, .02, .06)), .01, fonce(a, .5)); return [F], [('verni', yeux(F, .13, .07, l * .62, .05))], 1.2
    return f
def hippocampe():
    c = 0xf2a83c; F = Forme('peau', .028, .45); F.add(chain([(0, .75, .02), (0, .5, -.12), (0, .1, .0), (0, -.35, -.06), (0, -.75, -.14), (0, -1.0, .02), (0, -.98, .2), (0, -.84, .2)], [.17, .16, .24, .17, .1, .07, .05, .04], .04), c).add(ell((0, .84, .08), (.19, .2, .22)), c, .06).add(cap((0, .8, .22), (0, .74, .56), .08, .06), c, .05).add(cap((0, .15, -.2), (0, -.05, -.42), .13, .08, (.3, 1, 1)), clair(c, .4), .04); [F.add(cap((0, 1.0 - i * .17, -.06 - .05 * i), (0, 1.08 - i * .17, -.2 - .04 * i), .05, .015), fonce(c, .2), .03) for i in range(4)]
    F.post.append(lambda P, C: C * (1 - .22 * ss(.4, .9, np.sin(P[:, 1] * 38)) * (P[:, 1] < .6))[:, None]); return [F], [('verni', yeux(F, .165, .88, .16, .05))], 1.4
def quad(c, m, tete, corps=(.62, .55, 1.0), h=1.0, cou=(0, 1.35, 1.05), patte=.15, queue=None, res=.045, sab=None):
    F = Forme('poil', res, .4); F.add(ell((0, h + .1, 0), corps), c).add(ell((0, h + .18, .5), (corps[0] * .95, corps[1] * 1.0, corps[2] * .5)), c, .2)
    for z in (-.62, .62): F.add(sym(cap((corps[0] * .58, h - .1, z * corps[2]), (corps[0] * .6, .12, z * corps[2] + .03), patte * 1.4, patte)), c, .12).add(sym(ell((corps[0] * .6, .09, z * corps[2] + .08), (patte * 1.05, .1, patte * 1.3))), sab or c, .04, .02)
    F.cut(Y, .02); F.add(cap((0, h + .25, .7 * corps[2]), cou, .34, .28), c, .2); V = tete(F, cou); 
    if queue: queue(F)
    F.paint(ell((0, h - .4, .1), (.4, .35, 1.0)), m, .12); return F, V
def mouton():
    def t(F, p):
        x, y, z = p; k = 0x3a3634; F.add(cap((0, y + .12, z + .1), (0, y - .06, z + .5), .24, .17), k, .05, .02).add(sym(cap((.18, y + .2, z + .1), (.5, y + .08, z + .08), .09, .07, (1, .5, 1))), k, .04, .02); return yeux(F, .17, y + .12, z + .36, .05)
    F, V = quad(0x3a3634, 0x3a3634, t, (.5, .45, .85), 1.0, (0, 1.4, .95), .1); W = Forme('poil', .05, .4); g = np.random.default_rng(3)
    for i in range(90): u = g.normal(size=3); u /= np.linalg.norm(u); W.add(ell(tuple(A(0, 1.15, -.05) + u * A(.6, .5, .92)), g.uniform(.17, .25)), mel(0xf6f0e2, 0xe2d6be, g.random()), .05)
    W.add(ell((0, 1.15, -.05), (.6, .5, .9)), 0xf6f0e2, .1); [W.add(ell((g.uniform(-.14, .14), 1.72 + g.uniform(0, .1), 1.05 + g.uniform(-.1, .1)), .14), 0xf6f0e2, .05) for i in range(5)]; W.cut(lambda P: Y(P) - .55, .08); return [F, W], [('verni', V)], 2.2
def chien():
    c, m = 0xc08a50, 0xf8ecd8
    def t(F, p):
        x, y, z = p; F.add(ell((0, y + .18, z + .12), (.34, .32, .34)), c, .12).add(cap((0, y + .08, z + .32), (0, y + .02, z + .68), .19, .13), m, .08, .05).add(sym(cap((.26, y + .38, z + .02), (.44, y + .0, z + .06), .13, .09, (.5, 1, 1))), fonce(c, .3), .04, .02).add(ell((0, y + .1, z + .8), (.075, .06, .05)), 0x221a18, .02, .01); return yeux(F, .16, y + .26, z + .42, .055)
    F, V = quad(c, m, t, (.42, .42, .85), 1.0, (0, 1.42, .92), .12, lambda F: F.add(chain([(0, 1.2, -.8), (0, 1.5, -1.05), (0, 1.85, -1.0)], [.12, .1, .05], .04), c, .08)); C = Forme('peau', .035, .5); C.add(tore((0, 1.42, .86), .33, .05, 1, 1, -.9), 0xd23b3b); return [F, C], [('verni', V)], 2.2
def lynx():
    c, m = 0xd2a064, 0xf8ecd8
    def t(F, p):
        x, y, z = p; F.add(ell((0, y + .16, z + .1), (.38, .34, .33)), c, .12).add(sym(cap((.22, y + .02, z + .08), (.44, y - .2, z + .02), .16, .03)), m, .06).add(sym(ell((.09, y + .02, z + .4), (.12, .1, .12))), m, .04, .02).add(sym(cap((.2, y + .4, z + .05), (.3, y + .72, z), .14, .02, (1, 1, .5))), c, .04, .02).add(ell((0, y + .1, z + .5), (.055, .04, .04)), 0x8a4a44, .02, .01); return yeux(F, .16, y + .2, z + .38, .06) + [fil([(q * .29, y + .68, z), (q * .33, y + .92, z - .04)], [.035, .004], 0x241c1a, 5) for q in (-1, 1)]
    F, V = quad(c, m, t, (.44, .44, .95), 1.12, (0, 1.5, 1.0), .14, lambda F: F.add(cap((0, 1.35, -.9), (0, 1.4, -1.25), .13, .1), c, .06)); F.keep = 4; g = np.random.default_rng(2)
    for i in range(60): F.paint(sym(ell((g.uniform(.1, .5), g.uniform(.7, 1.6), g.uniform(-.95, .8)), (.4, .05, .06))), 0x6b4a2e, .02)
    F.paint(lambda P: Z(P) + 1.18, 0x2a201a, .03); return [F], [('verni', V)], 2.4
def menuise():  # petit poisson très léger, répété par centaines
    F = Forme('peau', .04, .11); F.add(ell((0, 0, 0), (.13, .26, .5)), 0xffffff).add(cap((0, 0, -.45), (0, .2, -.8), .07, .06, (.3, 1, 1)), 0xffffff, .06).add(cap((0, 0, -.45), (0, -.2, -.8), .07, .06, (.3, 1, 1)), 0xffffff, .06).add(cap((0, .2, .1), (0, .34, -.25), .09, .05, (.3, 1, 1)), 0xffffff, .05)
    F.paint(lambda P: .08 - Y(P), 0x9aa4b4, .1).paint(sym(ell((.12, .06, .33), (.07, .05, .05))), 0x05050a, .01); return [F], [], 1.0
FAUNE = dict(menuise=menuise, baleine=baleine, requin=requin, tortue=tortue, poisson1=poisson(0), poisson2=poisson(1), poisson3=poisson(2), hippocampe=hippocampe, mouton=mouton, chienberger=chien, lynxs=lynx)
def faire(n):
    Fs, extra, b = FAUNE[n](); D = {}; oc = [f.d for f in Fs]
    for f in Fs: 
        m = mailler(f, (-3.2, -2 if n not in ('mouton', 'chienberger', 'lynxs') else -.05, -b), (3.2, 2.6, b), oc, 0 if n in ('mouton', 'chienberger', 'lynxs') else None)
        if m: D.setdefault(f.mat, []).append(m)
    for k, L in extra: D.setdefault(k, []).extend(L)
    return n, {k: joindre(L) for k, L in D.items()}
if __name__ == '__main__':
    from lib import Node, write_glb
    with ProcessPoolExecutor(4) as ex: R = list(ex.map(faire, FAUNE))
    out = []
    for n, D in R:
        r = Node(n); out.append(r)
        for mat, (v, no, c, t) in D.items(): r.parts[mat] = [v, no, np.zeros((len(v), 2)), [tuple(q) for q in c], [tuple(q) for q in t]]
    write_glb(sys.argv[1], out, nouv=True)
