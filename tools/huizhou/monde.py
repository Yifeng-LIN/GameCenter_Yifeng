# Carte du monde du GPS : python tools/huizhou/monde.py <dossier Natural Earth 1:50m en geojson> game/jeu95/gps/monde.webp
# Terres, lacs, fleuves et glaciers de Natural Earth (domaine public). Aucune frontière n’est dessinée.
import json, math, sys
from PIL import Image, ImageDraw, ImageFont
src, sortie = sys.argv[1:3]; W0, S0, E0, N0 = -60, -40, 180, 78; R = 6378137; K = 2
m = lambda lo, la: (math.radians(lo) * R, math.log(math.tan(math.pi / 4 + math.radians(la) / 2)) * R)
x0, y0 = m(W0, S0); x1, y1 = m(E0, N0); L = 2560 * K; H = round(L * (y1 - y0) / (x1 - x0)); e = L / (x1 - x0)
def pt(c): x, y = m(c[0], max(-85, min(85, c[1]))); return ((x - x0) * e, (y1 - y) * e)
im = Image.new('RGB', (L, H), '#a9d3ee'); d = ImageDraw.Draw(im)
def lis(n): return json.load(open(f'{src}/{n}.geojson', encoding='utf8'))['features']
def poly(n, fond, bord=None, l=0):
    for f in lis(n):
        g = f['geometry']; P = g['coordinates'] if g['type'] == 'MultiPolygon' else [g['coordinates']]
        for p in P:
            for i, r in enumerate(p):
                q = [pt(c) for c in r]
                if len(q) > 2: d.polygon(q, fill=fond if i == 0 else '#a9d3ee')
                if bord and len(q) > 2: d.line(q + q[:1], fill=bord, width=l)
poly('ne_50m_land', '#f2efdf', '#86b4d2', 3); poly('ne_50m_glaciated_areas', '#ffffff')
for f in lis('ne_50m_rivers_lake_centerlines'):
    g = f['geometry']
    if not g or f['properties'].get('scalerank', 9) > 5: continue
    for l in g['coordinates'] if g['type'] == 'MultiLineString' else [g['coordinates']]: d.line([pt(c) for c in l], fill='#a9d3ee', width=4)
poly('ne_50m_lakes', '#a9d3ee')
def mot(t, lo, la, p, c='#4a5568', f='arialbd.ttf'):
    d.text(pt((lo, la)), t, font=ImageFont.truetype(f, p * K), fill=c, anchor='mm', align='center', stroke_width=3 * K if c != '#3f7fb0' else 0, stroke_fill='#f2efdf')
for t, lo, la in [('EUROPE', 24, 53), ('ASIE', 92, 52), ('AFRIQUE', 18, 12), ('AUSTRALIE', 134, -25)]: mot(t, lo, la, 30, '#9a9a88')
for t, lo, la in [('France', 2, 45.6), ('Chine', 103, 34.5)]: mot(t, lo, la, 30, '#c0392b')
for t, lo, la in [('Himalaya', 85, 29.5), ('Désert de Gobi', 104, 43.2), ('Sibérie', 100, 62), ('Oural', 59, 58), ('Sahara', 8, 23), ('Inde', 78, 21)]: mot(t, lo, la, 19)
for t, lo, la in [('Océan\nAtlantique', -32, 32), ('Océan\nIndien', 76, -12), ('Océan\nPacifique', 155, 22), ('Mer\nCaspienne', 50.7, 41.6)]: mot(t, lo, la, 15 if 'Casp' in t else 24, '#3f7fb0', 'ariali.ttf')
im.resize((L // K, H // K), Image.LANCZOS).save(sortie, quality=84, method=6)
