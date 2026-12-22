"""Textures de façades : une image par travée et par étage (3 m × 2,8 m). À gauche la couleur, à droite le masque :
255 = mur (teinté par la maison), 190 = couleur telle quelle, 128 = volets (teintés), 0 = vitre.
python tools/jeu95/facades.py game/assets/monde game/assets/jeu95/facades.webp"""
import sys, random
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
A, OUT = sys.argv[1:]; N = 512; K = 2; M = N * K; R = random.Random(3)
def photo(n, rep=1, gris=True, cible=205, contraste=1.0):
    im = Image.open(f'{A}/{n}_c.webp').convert('RGB').resize((M // rep, M // rep), Image.LANCZOS); o = Image.new('RGB', (M, M))
    for i in range(rep):
        for j in range(rep): o.paste(im, (i * M // rep, j * M // rep))
    a = np.asarray(o, np.float32)
    if gris: a = a.mean(2, keepdims=True).repeat(3, 2)
    m = a.mean((0, 1), keepdims=True); a = (a - m) * contraste + (cible if gris else m * cible / m.mean()); return Image.fromarray(np.clip(a, 0, 255).astype(np.uint8))
class F:
    def __init__(s, fond): s.c = fond.copy(); s.m = Image.new('L', (M, M), 255); s.d = ImageDraw.Draw(s.c); s.e = ImageDraw.Draw(s.m)
    def r(s, x, y, w, h, col, v=190):           # x, y en mètres depuis le bas à gauche (travée 3 × 2,8)
        b = [x / 3 * M, M - (y + h) / 2.8 * M, (x + w) / 3 * M - 1, M - y / 2.8 * M - 1]; s.d.rectangle(b, fill=col)
        if v is not None: s.e.rectangle(b, fill=v)
    def ombre(s, x, y, w, h, f=.55, flou=.05):
        o = Image.new('L', (M, M), 0); ImageDraw.Draw(o).rectangle([x / 3 * M, M - (y + h) / 2.8 * M, (x + w) / 3 * M, M - y / 2.8 * M], fill=int(255 * f)); s.c.paste((38, 36, 44), mask=o.filter(ImageFilter.GaussianBlur(flou / 3 * M))); s.d = ImageDraw.Draw(s.c)
    def vitre(s, x, y, w, h):
        g = np.linspace(0, 1, 64)[:, None]; a = (np.array([[92, 112, 128]]) * (1 - g) + np.array([[34, 42, 50]]) * g).astype(np.uint8)[:, None].repeat(4, 1); b = [int(x / 3 * M), int(M - (y + h) / 2.8 * M), int((x + w) / 3 * M), int(M - y / 2.8 * M)]
        s.c.paste(Image.fromarray(a).resize((b[2] - b[0], b[3] - b[1])), b[:2]); s.e.rectangle([b[0], b[1], b[2] - 1, b[3] - 1], fill=0)
        k = (b[2] - b[0]) // 5; s.d.polygon([(b[0], b[1]), (b[0] + k, b[1]), (b[0] + k // 2, b[3]), (b[0], b[3])], fill=(196, 192, 184)); s.e.polygon([(b[0], b[1]), (b[0] + k, b[1]), (b[0] + k // 2, b[3]), (b[0], b[3])], fill=60)
    def fen(s, x, y, w, h, cols=2, rows=1, volets=False, appui=True, cadre=(246, 246, 242), arc=False):
        if volets:
            for q in (x - w * .5 - .1, x + w + .1):
                s.ombre(q + .03, y - .06, w * .5, h, .5, .03); s.r(q, y, w * .5, h, (225, 225, 225), 128)
                for i in range(int(h / .085)): s.r(q + .05, y + .06 + i * .085, w * .5 - .1, .022, (150, 150, 150), 128)
        s.r(x - .1, y - .02, w + .2, h + .14, (232, 228, 218), None); s.ombre(x, y, w, h, .75, .01); s.r(x, y, w, h, (70, 70, 74)); s.vitre(x + .05, y + .05, w - .1, h - .13); s.ombre(x + .02, y + h - .2, w - .04, .16, .6, .03); t = .055
        for i in range(cols + 1): s.r(x + .03 + (w - .06 - t) * i / cols, y + .03, t, h - .1, cadre)
        for i in range(rows + 1): s.r(x + .03, y + .03 + (h - .12 - t) * i / rows, w - .06, t, cadre)
        if appui: s.ombre(x - .1, y - .3, w + .2, .22, .45, .05); s.r(x - .12, y - .1, w + .24, .1, (222, 218, 208))
def ligne(f, y, h=.12, c=(228, 222, 210)): f.ombre(0, y - .1, 3, .1, .35, .03); f.r(0, y, 3, h, c, None)
enduit, pierre, muret = photo('enduit', 1, True, 226, .8), photo('pierre', 1, True, 200, 1.1), photo('muret', 1, False, 150, 1)
def brique():
    im = Image.new('RGB', (M, M), (186, 178, 166)); d = ImageDraw.Draw(im); h = M / 40; w = M / 13
    for j in range(40):
        for i in range(-1, 14):
            c = R.randint(-22, 22); x = (i + (j % 2) * .5) * w; d.rectangle([x + 3, j * h + 3, x + w - 3, j * h + h - 3], fill=(168 + c, 92 + c // 2, 70 + c // 2)); (x + w > M) and d.rectangle([x - M + 3, j * h + 3, x - M + w - 3, j * h + h - 3], fill=(168 + c, 92 + c // 2, 70 + c // 2))
    return im
def bardage(c=(214, 218, 222)):
    a = np.zeros((M, M, 3), np.float32); x = np.arange(M) / M * 14; k = np.clip(np.abs((x % 1) - .5) * 6 - 1, 0, 1) * .22 + .82; a[:] = np.array(c) * k[None, :, None]; return Image.fromarray(a.clip(0, 255).astype(np.uint8))
L = []
f = F(enduit); f.fen(.95, .85, 1.1, 1.35, 2, 1, True); L.append(f)                                                        # 0 étage
f = F(enduit); f.fen(.75, .75, 1.5, 1.45, 3, 1, True); L.append(f)                                                       # 1 rez-de-chaussée
f = F(enduit); f.ombre(.9, 0, 1.2, 2.3, .6, .04); f.r(.88, 0, 1.24, 2.3, (236, 232, 222)); f.r(.98, .04, 1.04, 2.16, (225, 225, 225), 128); [f.r(1.1 + i * .46, .2 + j * .95, .34, .8, (188, 188, 188), 128) for i in range(2) for j in range(1)]; f.vitre(1.1, 1.25, .8, .75); f.r(1.47, 1.25, .06, .75, (225, 225, 225), 128); f.r(1.9, 1.05, .06, .1, (210, 180, 90)); f.ombre(.7, 2.3, 1.6, .1, .5, .05); f.r(.65, 2.38, 1.7, .14, (150, 86, 62)); L.append(f)   # 2 porte
f = F(enduit); L.append(f)                                                                                                # 3 mur nu
f = F(enduit); f.r(.3, 0, 2.4, 2.25, (232, 228, 220)); f.r(.38, 0, 2.24, 2.16, (236, 236, 236), 128); [f.r(.38, .1 + i * .35, 2.24, .03, (170, 170, 170), 128) for i in range(6)]; f.ombre(.38, 2.0, 2.24, .16, .55, .03); L.append(f)   # 4 garage
f = F(muret); f.r(.8, .7, 1.4, 1.75, (178, 96, 72), 190); [f.r(.8, .7 + i * .29, 1.4, .02, (206, 190, 170), 190) for i in range(7)]; f.fen(1.0, .85, 1.0, 1.4, 2, 1, False); L.append(f)   # 5 meulière
f = F(muret); L.append(f)                                                                                                 # 6 meulière nue
br = brique(); f = F(br); f.e.rectangle([0, 0, M, M], fill=190); f.fen(.95, .85, 1.1, 1.35, 2, 1, True); f.r(.85, 2.28, 1.3, .2, (222, 214, 200)); L.append(f)   # 7 brique
f = F(br); f.e.rectangle([0, 0, M, M], fill=190); L.append(f)                                                             # 8 brique nue
f = F(enduit); f.fen(.45, .12, 2.1, 2.15, 3, 1, False, False); f.ombre(.2, .0, 2.6, .9, .35, .03); f.r(.2, 0, 2.6, .12, (205, 203, 198)); [f.r(.25 + i * .125, .1, .03, .85, (70, 76, 84)) for i in range(21)]; f.r(.2, .93, 2.6, .06, (60, 66, 74)); ligne(f, 2.68); L.append(f)   # 9 balcon
f = F(enduit); f.r(.2, 0, 2.6, 2.35, (74, 80, 88)); f.vitre(.3, .1, 1.15, 2.1); f.vitre(1.55, .1, 1.15, 2.1); f.ombre(.2, 2.3, 2.6, .1, .6, .05); f.r(.1, 2.38, 2.8, .28, (168, 60, 52)); L.append(f)   # 10 commerce
f = F(bardage()); L.append(f)                                                                                             # 11 bardage
f = F(bardage()); f.r(0, 1.2, 3, 1.0, (60, 64, 70)); [f.vitre(.05 + i, 1.26, .9, .88) for i in range(3)]; L.append(f)    # 12 bandeau vitré
f = F(enduit); f.fen(.18, .8, 2.64, 1.6, 4, 2, False, True, (240, 242, 244)); f.r(.18, .8, 2.64, .42, (72, 122, 158)); ligne(f, 2.62, .18, (206, 204, 200)); L.append(f)    # 13 école
f = F(pierre); d = f.d; x0, x1, y0, yt = 1.05 / 3 * M, 1.95 / 3 * M, M - .3 / 2.8 * M, M - 2.0 / 2.8 * M
for q, c, v in ((26, (214, 204, 184), 255), (0, (38, 44, 66), 0)):
    for dr, cc in ((f.d, c), (f.e, v)): dr.rectangle([x0 - q, yt, x1 + q, y0 + q], fill=cc); dr.ellipse([x0 - q, yt - (x1 - x0) / 2 - q, x1 + q, yt + (x1 - x0) / 2 + q], fill=cc)
for i in range(1, 3): f.r(1.05 + i * .3 - .015, .3, .03, 2.0, (60, 60, 66))
for i in range(7): f.r(1.05, .3 + i * .28, .9, .025, (60, 60, 66))
L.append(f)                                                                                                               # 14 vitrail
f = F(pierre); L.append(f)                                                                                                # 15 pierre
L.append(F(photo('tuile', 1, True, 190, 1.25))); L.append(F(photo('ardoise', 1, True, 185, 1.2)))                         # 16 tuile, 17 ardoise
f = F(photo('sable', 1, True, 200, .8)); L.append(f)                                                                      # 18 gravier
def haie():
    im = Image.new('RGB', (M, M), (34, 48, 20)); d = ImageDraw.Draw(im)
    for k in range(9000):
        x, y, r = R.random() * M, R.random() * M, 8 + R.random() * 12; q = k / 9000; b = .45 + .75 * q * (.6 + .4 * R.random()); c = (int(78 * b), int(112 * b), int(40 * b))
        for dx in (0, M, -M):
            for dy in (0, M, -M):
                if -40 < x + dx < M + 40 and -40 < y + dy < M + 40: a = R.random() * 6; d.ellipse([x + dx - r, y + dy - r * .55, x + dx + r, y + dy + r * .55], fill=c)
    return im
f = F(haie()); f.e.rectangle([0, 0, M, M], fill=190); L.append(f)                                                         # 19 haie
f = F(bardage((120, 126, 132))); f.e.rectangle([0, 0, M, M], fill=190); L.append(f)                                       # 20 zinc
o = Image.new('RGB', (2 * N, N * len(L)))
for i, f in enumerate(L): o.paste(f.c.resize((N, N), Image.LANCZOS), (0, i * N)); o.paste(f.m.resize((N, N), Image.BOX).convert('RGB'), (N, i * N))
o.save(OUT, quality=88, method=6); o.save('/tmp/facades.png'); print(len(L), 'images')
