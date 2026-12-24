"""Prépare le quartier de Wanxiang Fu, à Huizhou (Chine) : python tools/huizhou/prep.py /tmp/hz game/huizhou/data
Routes, eau, parcs, école, centre commercial et stade : OpenStreetMap (ODbL). Contours des maisons : bat.geojson d’Overture Maps (OpenStreetMap, et « East Asian buildings » de Shi et autres, CC BY 4.0). Collines : Terrain Tiles.
Ce que les données libres ne connaissent pas (les onze immeubles de la résidence, ses boutiques, la rue Wenzhu 5, le quartier d’en face) est placé à la main, à l’œil, d’après des photos regardées en ligne. Les hauteurs hors de la résidence sont devinées d’après la forme et le quartier.
Mètres : x vers l’est, z vers le sud, origine près de la résidence."""
import sys, json, math, random
import numpy as np
from PIL import Image
from shapely.geometry import Polygon, LineString, Point, box, MultiPolygon
from shapely.ops import unary_union, polygonize
from shapely import affinity
from shapely.prepared import prep as pr
S, OUT = sys.argv[1:3]; LA, LO = 23.0390, 114.4373; KX = 111320 * math.cos(math.radians(LA)); KY = 110750
E = json.load(open(S + '/zone.json', encoding='utf8'))['elements']; R = random.Random(8)
P = lambda p: ((p['lon'] - LO) * KX, (LA - p['lat']) * KY)
X0, Z0, X1, Z1 = -1060, -1420, 1560, 900; CADRE = box(X0, Z0, X1, Z1)
W = [e for e in E if e['type'] == 'way' and e.get('geometry') and len(e['geometry']) > 1]
ligne = lambda e: LineString([P(p) for p in e['geometry']])
def poly(e):
    q = [P(p) for p in e['geometry']]; return Polygon(q).buffer(0) if len(q) > 3 else Polygon()
nom = lambda s: [e for e in W if e.get('tags', {}).get('name') == s]
# ---------- la résidence et ses voisins immédiats (placés à la main) ----------
RES = Polygon([(26, -205), (-12, -196), (-128, -137), (-136, -128), (-134, -115), (-97, -72), (-77, -52), (4, -13), (48, 7), (74, 13), (103, 9), (226, -38), (229, -46), (223, -60), (202, -90), (160, -126), (108, -165), (56, -198)]).buffer(-4).buffer(4)
# les portes : la grande sur Cuizhu 4, deux sur Wenzhu 5, une au sud ; et la largeur du passage
PORTES = [(-42, -181, 30), (131, -148, 17), (171, -117, 17), (3, -13, 17)]
def ouvre(x, z, l):
    b = RES.exterior; s = b.project(Point(x, z)); p, q = b.interpolate(s - 2), b.interpolate(s + 2); a = math.degrees(math.atan2(q.y - p.y, q.x - p.x)); m = b.interpolate(s)
    return affinity.translate(affinity.rotate(box(-l / 2, -45, l / 2, 45), a, origin=(0, 0)), m.x, m.y)
PASSAGES = unary_union([ouvre(*p) for p in PORTES])
# les boutiques : un anneau de deux étages tout autour, ouvert aux portes
GALERIE = [g for g in RES.buffer(-.5).difference(RES.buffer(-21)).difference(PASSAGES).geoms if g.area > 60]
JARDIN = RES.buffer(-24).buffer(-6).buffer(6)
WENZHU = LineString([(-66, -551), (-30, -436), (-15, -398), (22, -278), (42, -235), (77, -202), (121, -167), (163, -137), (207, -100), (237, -64), (259, -22), (276, 22), (294, 63), (312, 104)])
SUD = LineString([(-159, -140), (-143, -118), (-103, -64), (-83, -46), (0, -5), (44, 15), (72, 21), (105, 18), (250, -38)])
SUD2 = LineString([(44, 15), (12, 134), (24, 143), (72, 148), (128, 134)])
SERVICE = LineString([(-206, -470), (-202, -447), (-168, -400), (-134, -327), (-114, -277), (-86, -190)])      # la rue derrière 印象城
PLACE = Polygon([(56, 28), (106, 27), (243, -26), (263, 20), (282, 66), (272, 80), (190, 103), (74, 141), (20, 129)])
FRICHE = Polygon([(-255, -92), (-162, -126), (-84, -40), (-6, 4), (32, 20), (2, 118), (-131, 88), (-189, 60)]).buffer(-3)
# numéro, x, z, angle, étages ; le plan en T (barre au nord, pied au sud) est dans monde.js
TOURS = [(1, -104, -113, 30, 33), (2, -56, -66, 27, 33), (3, -9, -43, 25, 33), (4, 42, -20, 22, 45), (5, 98, -14, 8, 45), (6, 198, -52, 20, 45), (7, 170, -83, 20, 33), (8, 125, -112, 15, 31), (9, 77, -139, 12, 33), (10, 41, -167, 8, 33), (10, 3, -166, -17, 33), (11, -52, -138, -28, 33)]
EN_T = unary_union([box(-18, -14, 18, -2.5), box(-8.5, -3, 8.5, 14.5)]); TT = []
for i, (n, x, z, a, e) in enumerate(TOURS):     # aucun immeuble ne dépasse de la résidence
    for k in range(60):
        g = affinity.translate(affinity.rotate(EN_T, a, origin=(0, 0)), x, z)
        if g.within(RES.buffer(-1.5)): break
        d = math.hypot(45 - x, -90 - z); x += (45 - x) / d * .5; z += (-90 - z) / d * .5
    TOURS[i] = (n, x, z, a, e); TT.append(g)
print('tours', [(t[0], round(t[1]), round(t[2])) for t in TOURS])
# ---------- routes ----------
L0 = {'trunk': 15, 'primary': 14.5, 'secondary': 11, 'tertiary': 9.5, 'unclassified': 7, 'residential': 7, 'service': 5, 'living_street': 5, 'construction': 9, 'trunk_link': 7, 'primary_link': 6.5, 'secondary_link': 6.5, 'tertiary_link': 6}
routes, pietons, axes = [], [], []
for e in W:
    t = e.get('tags', {}); h = t.get('highway'); g = ligne(e)
    if not h or not g.intersects(CADRE): continue
    if h in ('footway', 'path', 'cycleway', 'steps', 'pedestrian'): pietons.append(g.buffer(1.7)); continue
    if h not in L0: continue
    l = L0[h]; n = int(t['lanes']) if t.get('lanes', '').isdigit() else 0
    if n and 'link' not in h: l = max(6, n * 3.6)
    routes.append(g.buffer(l / 2, cap_style='flat', join_style='round')); routes += [Point(q).buffer(l / 2) for q in (g.coords[0], g.coords[-1])]; axes.append((h, l, g, t.get('oneway') == 'yes', t.get('name', '')))
for g, l, h, n in ((WENZHU, 13, 'tertiary', '文竹五路'), (SUD, 7, 'service', ''), (SUD2, 6, 'service', ''), (SERVICE, 7, 'service', '')): routes.append(g.buffer(l / 2)); axes.append((h, l, g, False, n))
rond = Point(42, -235).buffer(13); routes.append(rond)
ROUTE = unary_union(routes).buffer(1.2).buffer(-1.2).intersection(CADRE)
# terre-pleins : les vides étroits entre deux chaussées
MEDIAN = ROUTE.buffer(9).buffer(-9).difference(ROUTE).intersection(CADRE); MEDIAN = unary_union([g for g in getattr(MEDIAN, 'geoms', [MEDIAN]) if g.area > 40])
# ---------- eau ----------
lac = next(e for e in E if e['id'] == 14262809); rings = {}
for r in ('outer', 'inner'): rings[r] = unary_union(list(polygonize(unary_union([LineString([P(p) for p in m['geometry'] if p]) for m in lac['members'] if m['role'] == r and m.get('geometry')]))))
eau = [rings['outer'].difference(rings['inner'])]
eau += [ligne(e).buffer(7) for e in W if e.get('tags', {}).get('name') == '莲塘布水']
eau += [poly(e) for e in W if e.get('tags', {}).get('natural') == 'water' and e['id'] != 59472903]
for e in W:
    if e.get('tags', {}).get('waterway') and e['tags'].get('name') != '莲塘布水' and 'tunnel' not in e['tags']: eau.append(ligne(e).buffer(4.5))
EAU = unary_union(eau).buffer(2).buffer(-2).intersection(CADRE)
# ---------- bâtiments ----------
B = []; bat = lambda g, h, s, **k: B.append({'g': g, 'h': h, 's': s, **k})
MALL = poly(nom('惠州印象城')[0]); 
# 印象城, à l'œil d'après la vue du ciel : deux ailes autour d'une rue ouverte, un petit bloc à l'est, la place au nord
INC = [Polygon([(-203, -352), (-215, -362), (-235, -358), (-258, -344), (-274, -324), (-283, -300), (-284, -272), (-280, -240), (-275, -212), (-262, -185), (-246, -163), (-236, -160), (-215, -168), (-180, -181), (-182, -215), (-194, -250), (-202, -285), (-204, -320)]),
       Polygon([(-186, -352), (-184, -372), (-172, -378), (-164, -366), (-154, -340), (-134, -290), (-117, -246), (-120, -236), (-150, -222), (-156, -190), (-163, -187), (-166, -215), (-178, -250), (-186, -285), (-188, -320)]),
       Polygon([(-146, -213), (-112, -228), (-104, -208), (-140, -193)])]
for g in INC: bat(g, 21.4, 'incity', n='印象城')
PARVIS_N = Polygon([(-312, -478), (-205, -478), (-190, -385), (-212, -366), (-290, -340), (-318, -350)])
SUD_V = Polygon([(-262, -150), (-240, -152), (-165, -179), (-158, -168), (-200, -148), (-243, -130)])
ECOLE = poly(nom('惠州市惠城区金山湖小学')[0])
STADE = Point(poly(nom('惠州奥林匹克体育场')[0]).centroid); STC = (STADE.x, STADE.y)
for dx, dz, l, p, a, h in ((-10, -42, 88, 15, 20, 17), (18, 8, 74, 15, 20, 17), (-68, -26, 15, 58, 20, 14)):
    g = affinity.rotate(box(-l / 2, -p / 2, l / 2, p / 2), -a); g = affinity.translate(g, ECOLE.centroid.x + dx, ECOLE.centroid.y + dz)
    if g.within(ECOLE.buffer(4)): bat(g, h, 'ecole')
boite = lambda x, z, l, p, a: affinity.translate(affinity.rotate(box(-l / 2, -p / 2, l / 2, p / 2), a, origin=(0, 0)), x, z)
MIXC = boite(118, 48, 104, 30, -18); bat(MIXC, 15, 'mall', n='万象天汇'); bat(boite(88, 112, 54, 34, -17), 14, 'mall')
bat(boite(191, 78, 62, 20, -18), 100, 'tour'); bat(boite(238, 28, 26, 36, 22), 100, 'tour')
# le quartier d’en face, de l’autre côté du ruisseau : barres vues sur les photos, absentes des données
for x, z, a in ((194, -268, 8), (291, -227, 8), (331, -181, 8), (367, -147, 30), (396, -90, 28), (376, -45, 28), (427, 20, 15), (500, -10, 12)): bat(boite(x, z, 30, 15, a), 96, 'tour')
AIRE = affinity.translate(affinity.rotate(box(-14, -100, 14, 100), -26, origin=(0, 0)), -75, -360)
pris = unary_union([ROUTE, MALL, EAU, RES.buffer(8), PLACE])
MAIN = unary_union([b['g'] for b in B])
STAD = Point(*STC).buffer(178); QUART = [e for e in W if e.get('tags', {}).get('landuse') == 'residential' and poly(e).intersects(CADRE) and e['tags'].get('name') != '天汇']
VILLAS = unary_union([poly(e) for e in QUART if e['tags'].get('name') in ('凯旋城一期', '凯旋城三期')]); HAUTS = unary_union([poly(e) for e in QUART if e['tags'].get('name') not in ('凯旋城一期', '凯旋城三期')]).buffer(30)
libre = pr(unary_union([ROUTE.buffer(.5), MALL.buffer(4), EAU.buffer(1), RES.buffer(9), PLACE, STAD, AIRE.buffer(16), MAIN.buffer(4), WENZHU.buffer(12)])); LOIN = []; LB = box(-2600, -3000, 3100, 2500)
def genre(g):
    c = g.centroid; m = g.minimum_rotated_rectangle.exterior.coords; a, b = sorted((math.dist(m[0], m[1]), math.dist(m[1], m[2])))
    if VILLAS.contains(c): return R.choice((10, 10, 12)), 'villa'
    if HAUTS.contains(c) and g.area > 170: return (3 * R.choice((11, 11, 17)) if b / max(a, 1) > 3.6 else 3 * R.choice((18, 26, 30, 32, 33))), 'tour'
    if g.area < 230: return R.choice((7, 10, 10, 13, 13, 16)), 'village'
    if g.area < 850: return R.choice((10, 13, 16, 19)), 'bas'
    return R.choice((8, 9, 11)), 'hangar'
for e in json.load(open(S + '/bat.geojson', encoding='utf8'))['features']:
    q = e['geometry']; p = e['properties']
    for r in ([q['coordinates']] if q['type'] == 'Polygon' else q['coordinates']):
        g = Polygon([((x - LO) * KX, (LA - y) * KY) for x, y in r[0]]).buffer(0)
        if g.geom_type != 'Polygon' or g.area < 28 or not LB.contains(g): continue
        h, k = genre(g); f = p.get('num_floors'); h = f * 3.2 if f else h
        if g.within(CADRE.buffer(-3)):
            if not libre.intersects(g): bat(g.simplify(.4), h, k)
        elif g.area > 90 and not g.intersects(CADRE):
            m = list(g.minimum_rotated_rectangle.exterior.coords); u, v = math.dist(m[0], m[1]), math.dist(m[1], m[2]); c = g.centroid; LOIN += [round(c.x), round(c.y), round(u), round(v), round(math.degrees(math.atan2(m[1][1] - m[0][1], m[1][0] - m[0][0]))), round(h)]
# quartiers récents que les contours ne montrent pas encore : tours rangées, au hasard réglé
for e in QUART + [e for e in W if e.get('tags', {}).get('name') == '天御花园五期']:
    g = poly(e).intersection(CADRE).buffer(-13)
    if g.is_empty or VILLAS.contains(g.centroid): continue
    deja = unary_union([b['g'] for b in B if b['g'].intersects(g)] or [Polygon()])
    mr = np.array(g.minimum_rotated_rectangle.exterior.coords); d = mr[1:] - mr[:-1]; a = min((math.degrees(math.atan2(v[1], v[0])) for v in d), key=lambda q: abs((q + 90) % 180 - 90)); a = (a + 90) % 180 - 90
    c = g.centroid; k = 0; gr = affinity.rotate(g, -a, origin=c); x0, z0, x1, z1 = gr.bounds; z = z0 + 9
    while z < z1:
        x = x0 + 16 + (k % 2) * 14
        while x < x1:
            t = affinity.rotate(box(x - 14, z - 7.5, x + 14, z + 7.5), a, origin=c)
            if t.within(g) and not t.intersects(pris) and t.distance(deja) > 24 : bat(t, 3 * R.choice((26, 28, 30, 32, 33)), 'tour')
            x += 46
        z += 52; k += 1
HOP = next((poly(e) for e in W if '中心人民医院（金山湖' in e.get('tags', {}).get('name', '')), None)
if HOP is not None:
    c = HOP.centroid
    for dx, dz, l, p, h in ((0, -70, 150, 26, 62), (0, 0, 170, 60, 20), (-20, 78, 90, 24, 50)): bat(affinity.translate(box(-l / 2, -p / 2, l / 2, p / 2), c.x + dx, c.y + dz), h, 'hopital')
B = [b for b in B if not b['g'].is_empty and b['g'].intersects(CADRE) and (b['s'] in ('mall', 'incity') or not b['g'].buffer(2).intersects(ROUTE))]
# ---------- sols, du plus fort au plus faible ----------
BORD = [g for h, l, g, o, n in axes if h != 'trunk' and 'link' not in h]
TROT = unary_union([g.buffer(l / 2 + 4) for h, l, g, o, n in axes if h in ('primary', 'secondary', 'tertiary', 'service', 'unclassified', 'residential')]).difference(ROUTE)
marq = []
def pointille(g, plein, vide, l=.16):
    s = 6
    while s + plein < g.length - 6: marq.append(LineString([g.interpolate(s), g.interpolate(s + plein / 2), g.interpolate(s + plein)]).buffer(l / 2, cap_style='flat')); s += plein + vide
for h, l, g, o, n in axes:
    if 'link' in h or h in ('service', 'construction') or l < 8: continue
    g = g.intersection(CADRE); g = max(g.geoms, key=lambda q: q.length) if hasattr(g, 'geoms') and len(g.geoms) else g
    if g.is_empty or g.length < 25: continue
    v = max(2, round(l / 3.6))
    for i in range(1, v): 
        q = g.parallel_offset(l * (i / v - .5), 'left') if abs(i / v - .5) > .01 else g
        if q.geom_type == 'LineString' and q.length > 25: pointille(q, 4, 6) if not (abs(i / v - .5) < .01 and not o) else marq.append(q.buffer(.09, cap_style='flat'))
def zebre(x, z, a, l, long=4.2):
    for i in range(int(l / 1.1)): marq.append(affinity.translate(affinity.rotate(box(-.28, -long / 2, .28, long / 2), a, origin=(0, 0)), x + math.cos(math.radians(a)) * (i * 1.1 - l / 2 + .5), z + math.sin(math.radians(a)) * (i * 1.1 - l / 2 + .5)))
def passage(g, s, l):
    p, q = g.interpolate(s), g.interpolate(s + 1); zebre(p.x, p.y, math.degrees(math.atan2(q.y - p.y, q.x - p.x)) + 90, l)
for s in (268, 330, 420, 560): passage(WENZHU, s, 12)
CUI = [g for h, l, g, o, n in axes if n == '翠竹四路' and not o]
for g in CUI:
    if g.length > 200: passage(g, g.length * .28, 13); passage(g, g.length * .8, 13)
MARQ = unary_union(marq).intersection(ROUTE)
STR = lambda r0, r1: Point(*STC).buffer(r1, 64).difference(Point(*STC).buffer(r0, 64))
a_st = 0; terrain = box(-36, -54, 36, 54); piste = unary_union([affinity.scale(Point(0, 0).buffer(1, 64), 46, 46).buffer(0)])
stad = lambda r, l: LineString([(0, -l), (0, l)]).buffer(r, 48)
PELOUSE = affinity.translate(box(-35, -53, 35, 53), *STC); PISTE = affinity.translate(stad(47, 44), *STC).difference(affinity.translate(stad(37.5, 44), *STC)); INTER = affinity.translate(stad(47, 44), *STC)
parvis = Point(*STC).buffer(172, 64)
CJ = lambda x, z: (40 + (x - 20) * .8, -88 + (z - 128) * .72)      # le jardin : même repère que W.jardin dans monde.js
CJL = lambda L: LineString([CJ(*p) for p in L])
ALLEE = unary_union([JARDIN.exterior.buffer(2.2), PASSAGES.intersection(RES.difference(JARDIN)), LineString([(-42, -181), (-22, -145), CJ(-40, 105)]).buffer(3.4), LineString([(131, -148), CJ(100, 92)]).buffer(3), LineString([(171, -117), CJ(140, 128)]).buffer(3), LineString([(3, -13), CJ(20, 180)]).buffer(3), CJL([(30, 90), (-60, 130), (-30, 150), (60, 170), (100, 150), (60, 110), (30, 90)]).buffer(1.7), CJL([(-70, 78), (-40, 105), (20, 128), (80, 135)]).buffer(1.9), CJL([(20, 128), (10, 168), (20, 190)]).buffer(1.7)])
BASSIN = affinity.translate(unary_union([affinity.scale(Point(0, 0).buffer(1), 15, 8), affinity.translate(affinity.scale(Point(0, 0).buffer(1), 11, 7), 16, 6)]), *CJ(18, 142)).buffer(3).buffer(-3)
VELO = WENZHU.buffer(10.4, cap_style='flat').difference(WENZHU.buffer(8, cap_style='flat')).difference(ROUTE)
VELO = unary_union([VELO] + [ligne(e).parallel_offset(9.5, 'left').buffer(1.6) for e in nom('金山大道辅路')] + [ligne(e).parallel_offset(9.5, 'right').buffer(1.6) for e in nom('金山大道辅路')]).difference(ROUTE).difference(EAU)
SEN = unary_union(pietons).intersection(CADRE)
RIVE = LineString(WENZHU.coords[4:]).buffer(60, single_sided=False)
riv = unary_union([ligne(e) for e in nom('莲塘布水')]); PROM = riv.parallel_offset(15, 'right') if hasattr(riv, 'parallel_offset') else riv
PROMENADE = unary_union([riv.buffer(17).difference(riv.buffer(13.6))]).intersection(box(-20, -560, 420, 180))
QUAI = rings['outer'].boundary.buffer(9).difference(rings['outer']).union(rings['inner'].boundary.buffer(7).intersection(rings['inner'])).intersection(CADRE)
PONTON = affinity.translate(affinity.rotate(box(-3, -17, 3, 17), 20, origin=(0, 0)), -104, -712)
ACCES = LineString([(-66, -551), (-84, -620), (-99, -697)]).buffer(2.4)
RUELLES = unary_union([b['g'].buffer(6) for b in B if b['s'] in ('village', 'hangar', 'bas', 'villa')]).buffer(-3.5).simplify(.5)      # le sol cimenté entre les maisons serrées
dalle = unary_union([RUELLES, RES.buffer(13), PLACE.buffer(7), MALL.buffer(7), MIXC.buffer(9), parvis])
herbe = unary_union([JARDIN, MEDIAN, unary_union([riv.buffer(46)]), rings['outer'].boundary.buffer(52)] + [poly(e) for e in W if e.get('tags', {}).get('leisure') == 'park' or e.get('tags', {}).get('landuse') in ('grass', 'forest')] + [poly(e) for e in QUART])
# (nom, forme) : chaque forme perd ce qui est déjà pris par les précédentes → un sol sans superposition
ORDRE = [('marq', MARQ), ('bois', unary_union([PONTON, affinity.translate(BASSIN.buffer(2.6).difference(BASSIN), 0, 0)])), ('route', ROUTE), ('eau', BASSIN), ('piste', PISTE), ('gazon', PELOUSE.union(INTER)), ('eau2', EAU), ('aire', AIRE), ('velo', VELO.difference(RES)), ('dallejardin', ALLEE), ('trot', unary_union([TROT, SEN, PROMENADE, QUAI, ACCES])), ('herbe', JARDIN), ('friche', unary_union([FRICHE, Polygon([(-155, -470), (-75, -478), (-58, -432), (-140, -424)])])), ('herbe', SUD_V), ('dalle', dalle), ('herbe', herbe), ('terre', CADRE)]
SOLS, pris2 = {}, Polygon()
for n, g in ORDRE:
    g = g.intersection(CADRE).difference(pris2); SOLS.setdefault(n, []).append(g.simplify(.12 if n != 'marq' else .02)); pris2 = pris2.union(g)
SOLS['eau'] += SOLS.pop('eau2')
def polys(g): return [q for q in getattr(g, 'geoms', [g]) if q.geom_type == 'Polygon' and q.area > .25]
Q = lambda L: [int(round(v * 10)) for p in list(L)[:-1] for v in p]
sols = {n: [[Q(q.exterior.coords)] + [Q(i.coords) for i in q.interiors if Polygon(i).area > .3] for g in L for q in polys(g)] for n, L in SOLS.items()}
# bords de l’eau : 0 = quai, 1 = pont ou ponton (l’eau passe dessous) ; le bord de la carte est sauté
PLEIN = pr(EAU.buffer(-.4)); BORDS = [[], []]
for g in SOLS['eau']:
    for q in polys(g):
        for r in [q.exterior, *q.interiors]:
            c = list(r.coords)
            for (x0, z0), (x1, z1) in zip(c[:-1], c[1:]):
                l = math.hypot(x1 - x0, z1 - z0)
                if l < .05: continue
                mx, mz, nx, nz = (x0 + x1) / 2, (z0 + z1) / 2, (z1 - z0) / l, (x0 - x1) / l
                if q.contains(Point(mx + nx * .1, mz + nz * .1)): nx, nz = -nx, -nz
                o = Point(mx + nx, mz + nz)
                if not CADRE.contains(o): continue
                BORDS[int(PLEIN.contains(o))] += [int(round(v * 10)) for v in (x0, z0, x1, z1)]
# ---------- arbres : [genre, x, z, taille] ----------
A = []; BATS = unary_union([b['g'] for b in B] + TT + GALERIE); non = unary_union([ROUTE.buffer(1.4), EAU.buffer(1.5), BATS.buffer(4), BASSIN.buffer(3), PONTON.buffer(6), ACCES.buffer(2), Point(*STC).buffer(160), AIRE.buffer(16), ALLEE.buffer(.8), PASSAGES, FRICHE, PARVIS_N, LineString([(-195, -380), (-196, -300), (-168, -180)]).buffer(13), Point(-252, -139).buffer(5), Point(-240, -141).buffer(8)])
pn = pr(non); pc = pr(CADRE.buffer(-4)); grille = {}
def arbre(k, x, z, t, d=5.5):
    p = Point(x, z)
    if not pc.contains(p) or pn.contains(p): return
    c = (int(x // 8), int(z // 8))
    if any(math.hypot(x - q[0], z - q[1]) < d for i in (-1, 0, 1) for j in (-1, 0, 1) for q in grille.get((c[0] + i, c[1] + j), [])): return
    grille.setdefault(c, []).append((x, z)); A.append((k, x, z, t * R.uniform(.88, 1.14)))
for h, l, g, o, n in axes:
    if h not in ('primary', 'secondary', 'tertiary'): continue
    for c in (-1, 1):
        s = 5
        while s < g.length:
            p, q = g.interpolate(s), g.interpolate(min(g.length, s + 1)); d = math.hypot(q.x - p.x, q.y - p.y) or 1; w = l / 2 + 2.3
            arbre('palmier' if n.startswith('金山大道') and int(s / 11) % 2 else 'rue', p.x - (q.y - p.y) / d * w * c, p.y + (q.x - p.x) / d * w * c, 1.0); s += 11
for x, z in ((-250, -470), (-236, -470), (-222, -470), (-240, -384), (-312, -462), (-312, -440), (-312, -418), (-312, -396)): A.append(('palmier' if x == -312 else 'rue', x, z, .9))
def seme(z, n, genres, d, t=1):
    if z.is_empty: return
    a, b, c, e = z.bounds; pz = pr(z)
    for i in range(n):
        x, y = R.uniform(a, c), R.uniform(b, e)
        if pz.contains(Point(x, y)): arbre(R.choice(genres), x, y, t, d)
seme(SUD_V, 160, ['litchi', 'buisson', 'buisson', 'buisson'], 5, .7)
seme(JARDIN.buffer(-3), 420, ['palmier', 'rue', 'litchi', 'litchi', 'buisson'], 8.5, .8)
seme(unary_union([riv.buffer(44)]).intersection(box(-420, -720, 700, 900)), 3800, ['rue', 'saule', 'litchi', 'buisson', 'buisson'], 7)
seme(rings['outer'].boundary.buffer(48).intersection(CADRE), 6500, ['rue', 'saule', 'palmier', 'buisson'], 9)
seme(rings['inner'].intersection(CADRE), 1500, ['rue', 'saule'], 11)
for e in QUART: 
    seme(poly(e).intersection(CADRE), 300, ['rue', 'palmier', 'buisson'], 10)
seme(PLACE, 60, ['rue', 'palmier'], 12, .8); seme(ECOLE, 60, ['rue'], 10); seme(CADRE.difference(unary_union([dalle, herbe])), 4200, ['buisson', 'buisson', 'rue', 'litchi'], 13)
# ---------- collines au loin ----------
def alt():
    T = {}; n = 2 ** 11
    for x in (1674, 1675, 1676):
        for y in (887, 888, 889): a = np.asarray(Image.open(f'{S}/t_{x}_{y}.png').convert('RGB')).astype(float); T[x, y] = a[..., 0] * 256 + a[..., 1] + a[..., 2] / 256 - 32768
    M = np.vstack([np.hstack([T[x, y] for x in (1674, 1675, 1676)]) for y in (887, 888, 889)])
    N = 72; pas = 250; H = np.zeros((N + 1, N + 1))
    for j in range(N + 1):
        for i in range(N + 1):
            x, z = (i - N / 2) * pas, (j - N / 2) * pas; la, lo = LA - z / KY, LO + x / KX
            u = ((lo + 180) / 360 * n - 1674) * 256; v = ((1 - math.asinh(math.tan(math.radians(la))) / math.pi) / 2 * n - 887) * 256
            H[j, i] = np.median(M[max(0, int(v) - 1):int(v) + 2, max(0, int(u) - 1):int(u) + 2]) if 0 <= u < 768 and 0 <= v < 768 else 12
    return N, pas, H
N, pas, H = alt(); base = float(np.median(H[N // 2 - 3:N // 2 + 4, N // 2 - 3:N // 2 + 4])); H = np.clip(H - base, 0, 900).round().astype(int)
print('base', base, 'plus haute colline', H.max())
bats = [{'p': Q(q.exterior.coords), 'h': round(b['h'], 1), 's': b['s'], **({'n': b['n']} if 'n' in b else {})} for b in B for q in polys(b['g'].simplify(.2))]
G = ['rue', 'palmier', 'saule', 'litchi', 'buisson']
D = {'cadre': [X0, Z0, X1, Z1], 'bords': BORDS, 'portes': [list(p) for p in PORTES], 'galerie': [Q(g.exterior.coords) for g in GALERIE], 'loin': LOIN, 'aire': [-75, -360, round(-math.sin(math.radians(-26)), 4), round(math.cos(math.radians(-26)), 4)], 'sols': sols, 'bats': bats, 'tours': [[n, round(x, 1), round(z, 1), a, e] for n, x, z, a, e in TOURS], 'arbres': {g: [int(round(v * 10)) for k, x, z, t in A if k == g for v in (x, z, t)] for g in G},
     'stade': [round(v, 1) for v in STC], 'res': Q(RES.exterior.coords), 'collines': {'n': N, 'pas': pas, 'h': H.flatten().tolist()},
     'axes': [[h, round(l, 1), Q(list(g.coords) + [(0, 0)]), int(o)] for h, l, g, o, n in axes if g.length > 60 and h in ('primary', 'secondary', 'tertiary', 'trunk')], 'rives': [Q(q.exterior.coords) for q in polys(rings['inner'].intersection(CADRE))]}
f = OUT + '/quartier.json'; json.dump(D, open(f, 'w', encoding='utf8'), separators=(',', ':'), ensure_ascii=False)
import os, collections; print(os.path.getsize(f) / 1e3, 'ko', {k: len(v) for k, v in sols.items()}, collections.Counter(b['s'] for b in bats), {k: len(v) // 3 for k, v in D['arbres'].items()})
# aperçu
from PIL import ImageDraw
k = .9; im = Image.new('RGB', (int((X1 - X0) * k), int((Z1 - Z0) * k))); g = ImageDraw.Draw(im); C = dict(marq='#fff', bois='#a5713d', route='#555a62', eau='#6db6dd', piste='#c4553a', gazon='#4caf50', aire='#e8c04a', dallejardin='#e5d6b8', trot='#c9c3b8', herbe='#8fca72', dalle='#ddd3c2', terre='#b8cf96', velo='#c4553a', friche='#cdb48a')
for n in ('terre', 'friche', 'herbe', 'dalle', 'velo', 'trot', 'dallejardin', 'aire', 'eau', 'gazon', 'piste', 'route', 'bois', 'marq'):
    for q in sols[n]: 
        c = [((q[0][i] / 10 - X0) * k, (q[0][i + 1] / 10 - Z0) * k) for i in range(0, len(q[0]), 2)]
        if len(q) == 1: g.polygon(c, fill=C[n])
        else:
            m = Image.new('1', im.size); d = ImageDraw.Draw(m); d.polygon(c, fill=1); [d.polygon([((r[i] / 10 - X0) * k, (r[i + 1] / 10 - Z0) * k) for i in range(0, len(r), 2)], fill=0) for r in q[1:]]; im.paste(C[n], mask=m)
for b in bats: g.polygon([((b['p'][i] / 10 - X0) * k, (b['p'][i + 1] / 10 - Z0) * k) for i in range(0, len(b['p']), 2)], fill='#a0522d')
for t in TT + GALERIE: g.polygon([((q[0] - X0) * k, (q[1] - Z0) * k) for q in t.exterior.coords], fill='#d1495b' if t in TT else '#e9a03b')
for gk, x, z, t in A: x, z = (x - X0) * k, (z - Z0) * k; g.ellipse([x - 2, z - 2, x + 2, z + 2], fill='#2e7d32')
im.save(S + '/apercu.png')
