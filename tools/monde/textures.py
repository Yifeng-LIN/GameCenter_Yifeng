"""Textures du monde : télécharge des matières CC0 de Poly Haven et le ciel, puis les prépare (512 px, webp).
  python3 tools/monde/textures.py /tmp/tx/dl game/assets/monde
Chaque matière donne <nom>_c.webp (couleur) et <nom>_n.webp (relief). « teinte » = moyenne ramenée vers le blanc,
pour que la couleur du matériau décide de la teinte dans le jeu."""
import sys, os, json, urllib.request
from concurrent.futures import ThreadPoolExecutor
from PIL import Image
import numpy as np
Image.MAX_IMAGE_PIXELS = None
DL, OUT = sys.argv[1:3]
os.makedirs(DL, exist_ok=True); os.makedirs(OUT, exist_ok=True)
UA = {'User-Agent': 'game-asset-fetch/1.0'}
# nom court : (matière Poly Haven, teinte ?, contraste gardé)
MATS = {
    'tuile': ('clay_roof_tiles_03', True, 0.8), 'ardoise': ('grey_roof_tiles_02', True, 0.9),
    'enduit': ('white_plaster_rough_01', True, 0.35), 'pierre': ('white_sandstone_blocks_02', True, 0.8),
    'muret': ('stone_wall_04', True, 0.9), 'bois': ('wood_planks', True, 0.9),
    'pave': ('cobblestone_floor_04', False, 1), 'dalle': ('square_cobblestone', True, 0.9),
    'roche': ('rock_face_03', True, 0.9), 'ecorce': ('bark_brown_02', True, 0.9),
    'herbe': ('leafy_grass', True, 0.55), 'sousbois': ('forest_ground_04', True, 0.7), 'sable': ('coast_sand_05', True, 0.7),
}

def get(url, path):
    if not os.path.exists(path):
        d = urllib.request.urlopen(urllib.request.Request(url, headers=UA)).read()
        open(path, 'wb').write(d)
    return path

def one(k):
    ph, tint, keep = MATS[k]
    files = json.loads(urllib.request.urlopen(urllib.request.Request(f'https://api.polyhaven.com/files/{ph}', headers=UA)).read())
    diff = next(v for n, v in files.items() if n.lower() in ('diffuse', 'diff', 'col_01', 'col_1', 'color', 'albedo'))
    c = Image.open(get(diff['1k']['jpg']['url'], f'{DL}/{k}_c.jpg')).convert('RGB').resize((512, 512), Image.LANCZOS)
    n = Image.open(get(files['nor_gl']['1k']['jpg']['url'], f'{DL}/{k}_n.jpg')).convert('RGB').resize((512, 512), Image.LANCZOS)
    if tint:
        a = np.asarray(c, np.float32) / 255
        l = a.mean(2, keepdims=True); m = a.mean((0, 1), keepdims=True)
        # variation relative de lumière + un peu de la variation de couleur, autour de 0,8
        v = (l / l.mean() - 1) * keep
        hue = (a / np.maximum(l, .05)) / (m / m.mean())
        a = np.clip(0.8 * (1 + v) * (1 + (hue - 1) * 0.6), 0, 1)
        c = Image.fromarray((a * 255).astype(np.uint8))
    c.save(f'{OUT}/{k}_c.webp', quality=82, method=6); n.save(f'{OUT}/{k}_n.webp', quality=84, method=6)
    return k

def ciel():
    p = get('https://dl.polyhaven.org/file/ph-assets/HDRIs/extra/Tonemapped%20JPG/kloofendal_48d_partly_cloudy_puresky.jpg', f'{DL}/ciel.jpg')
    im = Image.open(p).convert('RGB').resize((4096, 2048), Image.LANCZOS).crop((0, 0, 4096, 1040))
    a = np.asarray(im, np.float32) / 255
    # bleu indigo → bleu azur plus gai, nuages gardés blancs
    sat = (a.max(2) - a.min(2)) / np.maximum(a.max(2), 1e-3)
    k = np.clip(sat * 1.6, 0, 1)[..., None]
    azur = np.stack([a[..., 0] * 0.92, a[..., 1] * 1.22, a[..., 2] * 1.22], -1)
    a = a * (1 - k) * 1.04 + azur * k
    Image.fromarray((np.clip(a, 0, 1) * 255).astype(np.uint8)).save(f'{OUT}/ciel.webp', quality=80, method=5)

with ThreadPoolExecutor(6) as ex:
    r = [ex.submit(one, k) for k in MATS] + [ex.submit(ciel)]
    for f in r: print(f.result())
