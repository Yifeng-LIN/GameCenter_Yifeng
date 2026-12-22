"""Planche de feuillages (2×2) dessinée feuille par feuille : rameau feuillu | branche de sapin / fougère | petites feuilles.
python3 tools/monde/feuilles.py game/assets/monde/feuilles.webp — gris-vert clair, teinté dans le jeu."""
import sys, math, random
from PIL import Image, ImageDraw, ImageFilter
import numpy as np
S, K = 512, 2; N = S * K
def leaf(d, x, y, a, L, W, v, hue=0):
    n = 12; P, Q = [], []
    for i in range(n + 1):
        t = i / n; w = W * math.sin(math.pi * t ** .8) * (1 - .25 * t); c, s = math.cos(a), math.sin(a)
        P.append((x + c * L * t - s * w, y + s * L * t + c * w)); Q.append((x + c * L * t + s * w, y + s * L * t - c * w))
    def col(k): k *= v; return (int(min(255, k * (176 + hue))), int(min(255, k * 214)), int(min(255, k * (120 - hue * .4))), 255)
    mid = [(x + math.cos(a) * L * i / n, y + math.sin(a) * L * i / n) for i in range(n + 1)]
    d.polygon(P + mid[::-1], fill=col(1.0)); d.polygon(Q + mid[::-1], fill=col(.84)); d.line(mid, fill=col(1.16), width=max(2, int(W * .12)))
def cluster(seed, n, L, W, R):
    r = random.Random(seed); im = Image.new('RGBA', (N, N), (0, 0, 0, 0)); d = ImageDraw.Draw(im); L_ = []
    for i in range(n):
        q = R * math.sqrt(r.random()); a = r.random() * math.tau; L_.append((N / 2 + math.cos(a) * q * N, N / 2 + math.sin(a) * q * N, a + r.uniform(-1.1, 1.1), i / n))
    for x, y, a, k in L_:
        l = L * r.uniform(.75, 1.2) * N; leaf(d, x - math.cos(a) * l * .3, y - math.sin(a) * l * .3, a, l, W * r.uniform(.8, 1.2) * N, .58 + .46 * k + r.uniform(-.06, .06), r.uniform(-14, 22))
    return im
def pine():
    r = random.Random(4); im = Image.new('RGBA', (N, N), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    def twig(x, y, a, L, k):
        n = int(L / 5); d.line([(x, y), (x + math.cos(a) * L, y + math.sin(a) * L)], fill=(150, 120, 80, 255), width=int(7 * k))
        for i in range(n):
            t = i / n; px, py = x + math.cos(a) * L * t, y + math.sin(a) * L * t
            for s in (-1, 1):
                b = a + s * r.uniform(.55, .95); l = 58 * k * (1 - t * .45) * r.uniform(.8, 1.1); v = .62 + .4 * r.random()
                d.line([(px, py), (px + math.cos(b) * l, py + math.sin(b) * l)], fill=(int(165 * v), int(205 * v), int(150 * v), 255), width=int(8 * k))
    for i in range(9):
        t = .06 + i / 9 * .86
        for s in (-1, 1): twig(N * .5, N * (1 - t), -math.pi / 2 + s * 1.0, N * .47 * (1 - t) ** .75 + 40, .95)
    twig(N * .5, N * .99, -math.pi / 2, N * .93, 1.1); return im
def fern():
    r = random.Random(6); im = Image.new('RGBA', (N, N), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    for i in range(26):
        t = i / 26; y = N * (.98 - t * .93); w = N * .46 * math.sin(math.pi * (t * .86 + .12)) ** .8
        for s in (-1, 1):
            a = -math.pi / 2 + s * (1.25 - t * .35); v = .75 + .3 * r.random()
            for j in range(9): u = j / 9; leaf(d, N / 2 + math.cos(a) * w * u, y + math.sin(a) * w * u, a + s * .5 * (1 if j % 2 else -1.6), 46 * (1 - u * .6), 11 * (1 - u * .5), v)
            leaf(d, N / 2, y, a, w, 13, v)
    d.line([(N / 2, N), (N / 2, N * .05)], fill=(170, 190, 110, 255), width=9); return im
out = Image.new('RGBA', (2 * S, 2 * S))
for i, im in enumerate((cluster(1, 95, .20, .052, .37), pine(), fern(), cluster(2, 190, .125, .034, .39))):
    out.paste(im.resize((S, S), Image.LANCZOS), (i % 2 * S, i // 2 * S))
# les pixels vides reçoivent la couleur voisine (pas de liseré sombre)
a = np.asarray(out).astype(np.float32); rgb = Image.fromarray(np.dstack([a[..., :3] * (a[..., 3:] / 255), a[..., 3]]).astype(np.uint8)); b = np.asarray(rgb.filter(ImageFilter.GaussianBlur(12))).astype(np.float32)
fill = b[..., :3] / np.maximum(b[..., 3:] / 255, .02); m = (a[..., 3:] / 255); a[..., :3] = a[..., :3] * m + np.clip(fill, 0, 255) * (1 - m)
im = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8), 'RGBA'); im.save(sys.argv[1], quality=82, alpha_quality=90, method=5, exact=True)
bg = Image.new('RGB', im.size, (90, 120, 160)); bg.paste(im, mask=im.split()[3]); bg.save('/tmp/feuilles.jpg')
