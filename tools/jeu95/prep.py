"""Le Jeu du 95 : transforme les données publiques en carte du jeu.
Sources : IGN (LiDAR HD MNS/MNT, BD ORTHO, BD TOPO, licence ouverte Etalab 2.0) et OpenStreetMap (ODbL).
python prep.py <dossier des données téléchargées par fetch.py> <game/jeu95/data>
Repère du jeu : x vers l’est, z vers le sud, 1,6 unité par mètre (un caneton mesure alors 1,7 m)."""
import sys, os, json, glob, math, random, heapq
import xml.etree.ElementTree as ET
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd
from shapely.geometry import Polygon, MultiPolygon, LineString, Point, box
from shapely.ops import unary_union, split
from shapely import affinity, prepared, STRtree
from pyproj import Transformer
SRC, OUT = sys.argv[1], sys.argv[2]; os.makedirs(OUT, exist_ok=True)
E0, E1, N0, N1 = 644640, 648040, 6877920, 6880000; CE, CN, S = 646340, 6878960, 1.6
W, H = E1 - E0, N1 - N0; R = random.Random(95); Image.MAX_IMAGE_PIXELS = None
G = lambda e, n: (round((e - CE) * S, 1), round((CN - n) * S, 1))      # Lambert → jeu
dm = lambda p: [int(round(v * 10)) for v in p]

# ---------- images à 0,5 m ----------
RX, RY, RW, RH = 644600, 6877900, 3500, 2100
mns = np.zeros((RH * 2, RW * 2), np.float32); mnt = np.zeros_like(mns); orth = np.zeros((RH * 2, RW * 2, 3), np.uint8)
import tifffile
for f in glob.glob(SRC + '/mns_*.tif') + glob.glob(SRC + '/mnt_*.tif') + glob.glob(SRC + '/or_*.jpg'):
    k, x, y = os.path.basename(f)[:-4].split('_'); i, j = (int(x) - RX) * 2, (RY + RH - int(y) - 700) * 2
    if k == 'or': orth[j:j + 1400, i:i + 1000] = np.asarray(Image.open(f).convert('RGB'))
    else: (mns if k == 'mns' else mnt)[j:j + 1400, i:i + 1000] = tifffile.imread(f)
def cut(a): return a[(RY + RH - N1) * 2:(RY + RH - N0) * 2, (E0 - RX) * 2:(E1 - RX) * 2]
mns, mnt, orth = cut(mns), cut(mnt), cut(orth)
bad = (mnt < -50) | (mnt > 500) | ~np.isfinite(mnt)
if bad.any(): mnt = mnt[tuple(nd.distance_transform_edt(bad, return_distances=False, return_indices=True))]
bad = (mns < -50) | (mns > 500) | ~np.isfinite(mns); mns = np.where(bad, mnt, mns)
print('raster', mnt.shape, mnt.min(), mnt.max(), flush=True)
px = lambda e, n: ((e - E0) * 2, (N1 - n) * 2)
def zmnt(e, n): i, j = px(e, n); return float(mnt[min(H * 2 - 1, max(0, int(j))), min(W * 2 - 1, max(0, int(i)))])
def mask(polys, scale=2, w=None, h=None, val=1):
    im = Image.new('L', (w or W * scale, h or H * scale)); d = ImageDraw.Draw(im)
    for p in polys:
        for q in (p.geoms if hasattr(p, 'geoms') else [p]):
            if q.is_empty or q.geom_type != 'Polygon': continue
            d.polygon([((x - E0) * scale, (N1 - y) * scale) for x, y in q.exterior.coords], fill=val)
            for r in q.interiors: d.polygon([((x - E0) * scale, (N1 - y) * scale) for x, y in r.coords], fill=0)
    return np.asarray(im)

# ---------- OpenStreetMap ----------
T = Transformer.from_crs(4326, 2154, always_xy=True); NO, NT, WA, REL = {}, {}, {}, {}
for f in glob.glob(SRC + '/osm_*.xml'):
    r = ET.parse(f).getroot()
    for n in r.iter('node'):
        NO[n.get('id')] = (float(n.get('lon')), float(n.get('lat'))); t = {q.get('k'): q.get('v') for q in n.iter('tag')}
        if t: NT[n.get('id')] = t
    for w in r.iter('way'): WA[w.get('id')] = ([q.get('ref') for q in w.iter('nd')], {q.get('k'): q.get('v') for q in w.iter('tag')})
ids = list(NO); xs, ys = T.transform([NO[i][0] for i in ids], [NO[i][1] for i in ids]); NO = {i: (x, y) for i, x, y in zip(ids, xs, ys)}
cadre = box(E0, N0, E1, N1); grand = box(E0 - 30, N0 - 30, E1 + 30, N1 + 30)
LARG = dict(motorway=11, trunk=9, primary=8.4, secondary=7.6, tertiary=6.6, unclassified=5.6, residential=5.4, living_street=5, pedestrian=5, service=3.8, motorway_link=5.5, primary_link=5.5, tertiary_link=5, busway=4, track=3, footway=2, path=1.8, cycleway=2.2, steps=2)
ROUTE = {'motorway', 'trunk', 'primary', 'secondary', 'tertiary', 'unclassified', 'residential', 'living_street', 'motorway_link', 'primary_link', 'tertiary_link', 'busway'}
routes, allees, chemins, hw = [], [], [], []
for wid, (r, t) in WA.items():
    k = t.get('highway'); pts = [NO[i] for i in r if i in NO]
    if k not in LARG or len(pts) < 2: continue
    l = LineString(pts)
    if not l.intersects(grand): continue
    if t.get('footway') in ('sidewalk', 'crossing') or t.get('area') == 'yes' or t.get('tunnel') in ('yes', 'building_passage') and k not in ROUTE: continue
    w = LARG[k]
    if t.get('oneway') == 'yes' and k in ('residential', 'tertiary', 'secondary', 'primary') and t.get('junction') != 'roundabout': w *= .74 if k in ('residential',) else .8
    if t.get('junction') in ('roundabout', 'circular'): w = max(w, 6.5)
    try: w = float(t['width'].split()[0]) if 'width' in t and k not in ROUTE else w
    except ValueError: pass
    o = dict(l=l, w=w, k=k, r=r, t=t); hw.append(o)
    (routes if k in ROUTE else allees if k in ('service', 'pedestrian') else chemins).append(o)
print('voies', len(routes), len(allees), len(chemins))

# ---------- circuits (plus court chemin dans le vrai réseau) ----------
GR = {}
for o in hw:
    f = {'footway': 7, 'path': 7, 'steps': 20, 'cycleway': 4, 'service': 1.6, 'motorway': 9}.get(o['k'], 1)
    r = [i for i in o['r'] if i in NO]
    for a, b in zip(r, r[1:]): d = math.dist(NO[a], NO[b]) * f; GR.setdefault(a, []).append((b, d)); GR.setdefault(b, []).append((a, d))
def pres(p): return min(GR, key=lambda i: (NO[i][0] - p[0]) ** 2 + (NO[i][1] - p[1]) ** 2)
def chemin(pts):
    L = [pres(p) for p in pts]; out = [L[0]]
    for a, b in zip(L, L[1:]):
        D, P, Q = {a: 0}, {}, [(0, a)]
        while Q:
            d, u = heapq.heappop(Q)
            if u == b: break
            if d > D[u]: continue
            for v, w in GR[u]:
                if d + w < D.get(v, 1e9): D[v] = d + w; P[v] = u; heapq.heappush(Q, (d + w, v))
        s = [b]
        while s[-1] != a: s.append(P[s[-1]])
        out += s[::-1][1:]
    return [NO[i] for i in out]
def lisse(p, ferme, pas=2.0, k=5):
    p = np.array(p); l = LineString(np.vstack([p, p[:1]]) if ferme else p); n = max(8, int(l.length / pas)); q = np.array([l.interpolate(i / n, normalized=True).coords[0] for i in range(n + (0 if ferme else 1))])
    m = 'wrap' if ferme else 'nearest'; return nd.gaussian_filter1d(q, k / pas, axis=0, mode=m)
CIRC = {
  'village': (lisse(chemin([(646288, 6879824), (646360, 6879820), (646445, 6879785), (646560, 6879702), (646640, 6879649), (646612, 6879578), (646520, 6879523), (646410, 6879555), (646300, 6879545), (646215, 6879560), (646232, 6879700), (646288, 6879824)])[:-1], True, 2, 4), 7.5),
  'chateau': (lisse([(644899, 6879681), (644902, 6879697), (644912, 6879708), (644928, 6879711), (644946, 6879706), (644965, 6879698), (644990, 6879696), (645016, 6879694), (645034, 6879684), (645050, 6879659), (645072, 6879639), (645086, 6879625), (645099, 6879591), (645106, 6879565), (645102, 6879541), (645087, 6879522), (645070, 6879505), (645040, 6879492), (645008, 6879480), (644975, 6879475), (644946, 6879482), (644930, 6879500), (644932, 6879520), (644950, 6879551), (644967, 6879577), (644970, 6879603), (644966, 6879623), (644953, 6879642), (644936, 6879646), (644922, 6879656), (644912, 6879668)], True, 2, 4), 5.0),
  'etangs': (lisse([(647554, 6878299), (647570, 6878289), (647583, 6878283), (647596, 6878273), (647606, 6878261), (647611, 6878240), (647615, 6878215), (647618, 6878190), (647620, 6878170), (647615, 6878157), (647600, 6878152), (647562, 6878164), (647520, 6878180), (647472, 6878192), (647432, 6878190), (647402, 6878176), (647384, 6878182), (647378, 6878200), (647392, 6878222), (647418, 6878248), (647440, 6878267), (647452, 6878286), (647459, 6878304), (647485, 6878310), (647528, 6878307)], True, 2, 4), 5.0),
}
trav = lisse(chemin([(645152, 6879574), (645531, 6879400), (646280, 6879069), (646584, 6878913), (646832, 6878762), (647163, 6878572), (647384, 6878435), (647560, 6878365), (647573, 6878312)]), False, 2, 4)
for k, (c, w) in CIRC.items(): print(k, len(c) * 2, 'm')
print('traversée', len(trav) * 2, 'm')

# ---------- sols ----------
L_ = lambda L: unary_union([o['l'].buffer(o['w'] / 2, cap_style='round') for o in L if o['l'].intersects(grand)])
aire = lambda f: [Polygon([NO[i] for i in r if i in NO]).buffer(0) for r, t in WA.values() if len(r) > 3 and r[0] == r[-1] and f(t)]
P_route = L_(routes).buffer(1.2).buffer(-1.2)
P_allee = unary_union([L_(allees)] + aire(lambda t: t.get('amenity') == 'parking' or t.get('highway') in ('pedestrian', 'service') and t.get('area') == 'yes' or t.get('leisure') == 'schoolyard' or t.get('area:highway')))
# cours et terrains de sport relevés sur l’orthophoto
cour_A = Polygon([(644871, 6879655), (644907, 6879630), (644892, 6879603), (644855, 6879630)]).buffer(1)
anneau_B = Polygon([(647384, 6878208), (647391, 6878190), (647402, 6878184), (647452, 6878232), (647460, 6878250), (647453, 6878262), (647440, 6878266), (647424, 6878255)]).buffer(3)
plateau_B = Polygon([(647412, 6878170), (647422, 6878189), (647459, 6878168), (647450, 6878150)])
terrasse_A = Polygon([(644895, 6879712), (644915, 6879712), (644912, 6879690), (644925, 6879668), (644905, 6879674), (644886, 6879697)]); terrasse_A2 = Polygon([(644940, 6879672), (644980, 6879700), (644975, 6879706), (644944, 6879690)])
parvis_B = Polygon([(647668, 6878292), (647720, 6878272), (647715, 6878262), (647662, 6878280)]); cour_B = Polygon([(647650, 6878205), (647660, 6878246), (647674, 6878242), (647676, 6878205)])
P_allee = P_allee.union(unary_union([cour_A, anneau_B, plateau_B, parvis_B, cour_B, LineString(CIRC['etangs'][0].tolist() + [CIRC['etangs'][0][0].tolist()]).buffer(2.8)]))
P_route = P_route.union(LineString(CIRC['village'][0].tolist() + [CIRC['village'][0][0].tolist()]).buffer(3.7))
P_chem = unary_union([L_(chemins), terrasse_A, terrasse_A2] + [LineString(CIRC[k][0].tolist() + [CIRC[k][0][0].tolist()]).buffer(CIRC[k][1] / 2 + .3) for k in ('chateau',)])
P_route = P_route.intersection(grand); P_allee = P_allee.intersection(grand); P_chem = P_chem.intersection(grand)
eau = [p for p in aire(lambda t: t.get('natural') == 'water' or t.get('landuse') == 'basin' and False) if p.intersects(cadre) and p.area > 60]
for f in json.load(open(SRC + '/bd_surface_hydrographique_0.json'))['features']:
    g = f['geometry']['coordinates']; g = g if f['geometry']['type'] == 'MultiPolygon' else [g]
    for q in g:
        p = Polygon([c[:2] for c in q[0]], [[c[:2] for c in r] for r in q[1:]]).buffer(0)
        if p.area > 150 and p.within(cadre) and not any(e.intersects(p) for e in eau) and f['properties']['nature'] != 'Réservoir-bassin': eau.append(p)
eau = [e.simplify(.6) for e in eau]; print('eau', [int(e.area) for e in eau])
sdf = lambda m, s: (nd.distance_transform_edt(m == 0) - nd.distance_transform_edt(m > 0)) * s
D_route, D_allee, D_chem = [sdf(mask([p]), .5) for p in (P_route, P_allee, P_chem)]
D_eau = sdf(mask(eau), .5); print('sdf', flush=True)
enc = lambda d: np.clip(128 + nd.uniform_filter(d, 2)[::2, ::2] * 20, 0, 255).astype(np.uint8)
Image.fromarray(np.dstack([*[enc(nd.gaussian_filter(np.clip(D, -9, 9), 1.7)) for D in (D_route, D_allee, D_chem)]])).save(OUT + '/sol.png')

# ---------- relief : un point tous les 2,5 m ----------
niv = []
z = nd.gaussian_filter(mnt, 1.6); zr = nd.gaussian_filter(mnt, 6); k = np.clip(1.5 - np.minimum(D_route, D_allee + .5) / 3, 0, 1); z = z * (1 - k) + zr * k
for e in eau:
    m = mask([e]) > 0; b = nd.binary_dilation(m, iterations=6) & ~nd.binary_dilation(m, iterations=2); lv = float(np.percentile(mnt[b], 12)) - .25; niv.append(lv); m2 = nd.binary_dilation(m, iterations=8)
    z = np.where(m2, np.where(D_eau < 0, lv + np.maximum(-1.6, D_eau * .35), np.maximum(z, lv + .12 + np.minimum(D_eau, 1) * .1)), z)
nx, ny = W * 2 // 5 + 1, H * 2 // 5 + 1; zs = nd.map_coordinates(z, np.meshgrid(np.minimum(np.arange(ny) * 5, H * 2 - 1), np.minimum(np.arange(nx) * 5, W * 2 - 1), indexing='ij'), order=1)
ALT0 = 40.0; q = np.round((zs - ALT0) * S * 50).astype(np.int32); print('alt', zs.min(), zs.max(), nx, ny); assert q.min() >= 0 and q.max() < 65536
d = np.diff(q, axis=1, prepend=0); d[:, 0] = np.diff(q[:, 0], prepend=0); zz = np.where(d >= 0, d * 2, -d * 2 - 1).astype(np.uint32)
Image.fromarray(np.dstack([zz >> 8, zz & 255, zz * 0]).astype(np.uint8)).save(OUT + '/relief.png', optimize=True)

# ---------- couleur vue du ciel, ombres adoucies ----------
o1 = np.asarray(Image.fromarray(orth).resize((W, H), Image.BOX)).astype(np.float32); o1 = nd.gaussian_filter(o1, (1, 1, 0)); lum = o1.mean(2, keepdims=True) + 1; cible = 118 * (lum / 118) ** .45; o1 = np.clip(o1 * cible / lum, 0, 255).astype(np.uint8); Image.fromarray(o1).save(OUT + '/teinte.webp', quality=62, method=6)
g8 = orth.astype(np.int16); veg = (2 * g8[..., 1] - g8[..., 0] - g8[..., 2]) > 6; veg = nd.uniform_filter(veg.astype(np.float32), 5)

# ---------- bâtiments ----------
chm = mns - mnt; B = []; vus = set()
def coupe(p, prof=0):
    """sépare un plan en L, en T ou en U en rectangles"""
    p = p.simplify(.4); m = p.minimum_rotated_rectangle
    if prof > 3 or p.area < 55 or m.area < 1 or p.area / m.area > .86: return [p]
    c = list(p.exterior.coords)[:-1]
    if not p.exterior.is_ccw: c = c[::-1]
    best = (p.area / m.area + .06, None); n = len(c)
    for i in range(n):
        a, b, q = c[i - 1], c[i], c[(i + 1) % n]; cr = (b[0] - a[0]) * (q[1] - b[1]) - (b[1] - a[1]) * (q[0] - b[0])
        if cr > -.3: continue
        for u, v in ((a, b), (q, b)):
            l = math.dist(u, v)
            if l < .4: continue
            dx, dy = (v[0] - u[0]) / l, (v[1] - u[1]) / l
            try: g = [x for x in split(p, LineString([(v[0] - dx * .01, v[1] - dy * .01), (v[0] + dx * 200, v[1] + dy * 200)])).geoms if x.area > 1]
            except Exception: continue
            if len(g) < 2 or min(x.area for x in g) < 7: continue
            sc = sum(x.area * x.area / max(1, x.minimum_rotated_rectangle.area) for x in g) / p.area
            if sc > best[0]: best = (sc, g)
    return [y for x in best[1] for y in coupe(x, prof + 1)] if best[1] else [p]
def toit(p, base):
    """toit qui colle le mieux aux mesures du LiDAR : plat, deux pentes ou quatre pentes. Rend [(a, b, c)] : h = min(a·e + b·n + c)"""
    x0, y0, x1, y1 = p.bounds; i0, j0 = int((x0 - E0) * 2), int((N1 - y1) * 2); i1, j1 = int((x1 - E0) * 2) + 1, int((N1 - y0) * 2) + 1
    if i0 < 0 or j0 < 0 or i1 > W * 2 or j1 > H * 2: return None
    im = Image.new('L', (i1 - i0, j1 - j0)); q = p.buffer(-.5)
    if q.is_empty: q = p
    for g in getattr(q, 'geoms', [q]): ImageDraw.Draw(im).polygon([((x - E0) * 2 - i0, (N1 - y) * 2 - j0) for x, y in g.exterior.coords], fill=1)
    m = np.asarray(im) > 0; h = mns[j0:j1, i0:i1][m] - base; jj, ii = np.nonzero(m)
    if len(h) < 6: return None
    e, n = (ii + i0 + .5) / 2 + E0, N1 - (jj + j0 + .5) / 2; rgb = np.median(orth[j0:j1, i0:i1][m], axis=0)
    cx, cy = p.minimum_rotated_rectangle.centroid.coords[0]; c = np.array(p.minimum_rotated_rectangle.exterior.coords); d1, d2 = c[1] - c[0], c[2] - c[1]
    if np.hypot(*d1) < np.hypot(*d2): d1, d2 = d2, d1
    a, b = np.hypot(*d1) / 2, np.hypot(*d2) / 2; ux, uy = d1 / (2 * a); vx, vy = -uy, ux; u, v = (e - cx) * ux + (n - cy) * uy, (e - cx) * vx + (n - cy) * vy
    if len(h) > 900: s = np.linspace(0, len(h) - 1, 900).astype(int); u, v, h = u[s], v[s], h[s]
    err = lambda r: float(np.minimum(np.abs(r), 1.6).mean()); med = float(np.median(h)); best = (err(h - med), [(0, 0, med)], 'plat')
    def fit(t):
        A = np.stack([t, np.ones_like(t)], 1); w = np.ones_like(h)
        for _ in range(3): s, r = np.linalg.lstsq(A * w[:, None], h * w, rcond=None)[0]; w = 1 / np.maximum(.3, np.abs(h - s * t - r)) ** .5
        return -s, r
    pl = lambda sx, sy, k: (sx, sy, k - sx * cx - sy * cy)
    for ax, (t, l, dx, dy) in enumerate(((v, b, vx, vy), (u, a, ux, uy))):
        for o in (0, -.22, .22):
            s, r = fit(np.abs(t - o * l))
            if .18 < s < 2.2:
                k = err(h - (r - s * np.abs(t - o * l))) + .05 + (.05 if ax else 0) + (.03 if o else 0)
                if k < best[0]: best = (k, [pl(-s * dx, -s * dy, r + s * o * l), pl(s * dx, s * dy, r - s * o * l)], 'pente')
    for f in (1, .6):
        t = np.maximum(np.abs(v), np.abs(u) - (a - b * f)); s, r = fit(t)
        if .18 < s < 2.2:
            k = err(h - (r - s * t)) + .08
            if k < best[0]: q0 = r + s * (a - b * f); best = (k, [pl(-s * vx, -s * vy, r), pl(s * vx, s * vy, r), pl(-s * ux, -s * uy, q0), pl(s * ux, s * uy, q0)], 'croupe')
    return best, rgb, med
feats = []
for i in range(0, 20000, 5000):
    f = f'{SRC}/bd_batiment_{i}.json'
    if os.path.exists(f): feats += json.load(open(f))['features']
stat = {}
for f in feats:
    pr = f['properties']
    if pr['cleabs'] in vus or pr['etat_de_l_objet'] != 'En service': continue
    vus.add(pr['cleabs'])
    for poly in f['geometry']['coordinates']:
        p = Polygon([c[:2] for c in poly[0]]).buffer(0)
        if p.geom_type != 'Polygon' or p.area < 14 or not p.within(cadre): continue
        if p.intersection(P_route).area > .35 * p.area: continue
        bord = [zmnt(*c) for c in p.exterior.coords]; base = min(bord); parts = []
        for q in coupe(p):
            if q.geom_type != 'Polygon' or q.area < 3: continue
            r = toit(q, base)
            if r is None: continue
            (er, pls, kind), rgb, med = r
            if med < 1.7: continue
            parts.append((q, pls, kind, rgb))
        if not parts: continue
        us = pr['usage_1'] or ''; mur = (pr['materiaux_des_murs'] or '0')[0]
        # façade : 0 maison crépie, 1 meulière/pierre, 2 brique, 3 immeuble, 4 activité (bardage), 5 école/bureau, 6 église, 7 annexe
        ht = pr['hauteur'] or 4; ar = p.area; nl = pr['nombre_de_logements'] or 0
        fa = 6 if pr['nature'] in ('Eglise', 'Chapelle', 'Eglise ') or 'glise' in (pr['nature'] or '') else 3 if nl > 6 or (us == 'Résidentiel' and ht > 11 and ar > 180) else 4 if us in ('Industriel', 'Commercial et services') and ar > 350 or 'ndustriel' in (pr['nature'] or '') else 5 if ar > 300 and us not in ('Résidentiel',) else 7 if ar < 42 or us == 'Annexe' else 1 if mur in '12' else 2 if mur == '4' else 0
        cx, cy = p.centroid.coords[0]
        if 644800 < cx < 645160 and 6879470 < cy < 6879745 and p.distance(Point(645000, 6879620)) < 175 and cx < 645120: fa = 5 if fa in (0, 3, 4, 7) and ar > 90 else fa
        if 647440 < cx < 647740 and 6878080 < cy < 6878370 and ar > 90: fa = 5
        for q, pls, kind, rgb in parts:
            stat[kind] = stat.get(kind, 0) + 1; c = list(q.simplify(.25).exterior.coords)[:-1]
            if not q.exterior.is_ccw: c = c[::-1]
            ox, oy = c[0]; X, Y = (ox - CE), (CN - oy)
            # plans dans le repère du jeu relatif au premier coin : h = a·x + b·z + c (unités du jeu)
            P2 = [[round(a * 1000), round(-b * 1000), round((a * ox + b * oy + k) * S * 100)] for a, b, k in pls]
            hm = sum(max(1, min(u * x + v * y + w for u, v, w in pls)) for x, y in c) / len(c)     # arbre au-dessus d’une remise : on garde la hauteur de l’IGN
            if p.area < 150 and fa != 6 and hm > 1.7 * ht and hm - ht > 3.5: P2 = [[round(v * ht / hm) for v in q2] for q2 in P2]
            B.append([dm((X * S, Y * S)), [v for x, y in c[1:] for v in dm(((x - ox) * S, (oy - y) * S))], round((base - ALT0) * S * 10), P2, fa, [int(v) for v in rgb], {'plat': 0, 'pente': 1, 'croupe': 2}[kind]])
print('bâtiments', len(B), stat, flush=True)
P_bat = [Polygon([(CE + b[0][0] / 10 / S, CN - b[0][1] / 10 / S)] + [(CE + (b[0][0] + b[1][i]) / 10 / S, CN - (b[0][1] + b[1][i + 1]) / 10 / S) for i in range(0, len(b[1]), 2)]).buffer(0) for b in B]
M_bat = mask(P_bat); D_bat = sdf(M_bat, .5)
for k, (c, w) in CIRC.items(): print(k, 'marge aux murs', round(min(D_bat[int((N1 - y) * 2), int((x - E0) * 2)] for x, y in c), 1), 'eau', round(min(D_eau[int((N1 - y) * 2), int((x - E0) * 2)] for x, y in c), 1))

# ---------- arbres et buissons, mesurés par le LiDAR ----------
libre = np.minimum(np.minimum(D_route, D_allee), D_chem + .3)
piste = np.full_like(libre, 99.)
for k, (c, w) in CIRC.items(): piste = np.minimum(piste, sdf(mask([LineString(c.tolist() + [c[0].tolist()]).buffer(w / 2)]), .5))
c2 = nd.gaussian_filter(np.where(D_bat > .8, np.clip(chm, 0, 38), 0), 1.8); mx = nd.maximum_filter(c2, 9); jj, ii = np.nonzero((c2 == mx) & (c2 > 3.4) & (D_bat > 1.4)); ordre = np.argsort(-c2[jj, ii]); A, occ = [], {}
gr = g8.astype(np.float32)
for o in ordre:
    j, i = int(jj[o]), int(ii[o]); h = float(c2[j, i]) * 1.06; esp = 3.6 + h * .13; e, n = E0 + (i + .5) / 2, N1 - (j + .5) / 2; ci, cj = int(e // 8), int(n // 8)
    if any(math.hypot(e - a, n - b) < max(esp, s) * .92 for dx in (-1, 0, 1) for dy in (-1, 0, 1) for a, b, s in occ.get((ci + dx, cj + dy), ())): continue
    if D_eau[j, i] < 1: continue
    if libre[j, i] < .7 or piste[j, i] < 2.2:     # tronc sur la chaussée : on le recule au bord, ou on l’enlève
        for a in range(16):
            for r in (3, 5, 7, 9):
                x, y = int(i + math.cos(a * .39) * r), int(j + math.sin(a * .39) * r)
                if 0 <= x < W * 2 and 0 <= y < H * 2 and libre[y, x] > .8 and piste[y, x] > 2.4 and D_bat[y, x] > 1.4: i, j = x, y; break
            else: continue
            break
        else: continue
        e, n = E0 + (i + .5) / 2, N1 - (j + .5) / 2
    occ.setdefault((ci, cj), []).append((e, n, esp)); r, g, b = gr[max(0, j - 2):j + 3, max(0, i - 2):i + 3].reshape(-1, 3).mean(0); s = r + g + b
    conif = b / max(1, r) > 1.02 and s < 300 and h > 9 and R.random() < .75
    sp = 1 if conif else 2 if h < 6 and R.random() < .4 else 3 if R.random() < .1 else 0
    A.append((e, n, h, sp, r, g, b))
print('arbres', len(A), flush=True)
c3 = nd.median_filter(np.where(D_bat > .4, chm, 0)[::2, ::2], 3); bu = []
for j in range(1, H - 1, 1):
    for i in np.nonzero((c3[j] > .8) & (c3[j] < 3.3))[0]:
        if (i + j * 2) % 3 or j % 2: continue
        if i < 1 or i > W - 2: continue
        J, I = j * 2, int(i) * 2
        if libre[J, I] < 1.2 or piste[J, I] < 2 or D_eau[J, I] < .8 or veg[J, I] < .3 or c2[J, I] > 5: continue
        if R.random() < .62: bu.append((E0 + i + R.random(), N1 - j - R.random(), float(c3[j, i])))
print('buissons', len(bu), flush=True)

# ---------- clôtures et haies au bord des rues, passages piétons, lampadaires, voitures garées ----------
Pp = prepared.prep(P_route.union(P_allee).buffer(1.2)); trottoir = P_route.buffer(1.75).difference(unary_union([P_allee.buffer(1.6), P_chem.buffer(1.2)])); TB = STRtree(P_bat); C = []
bois = [Polygon([c[:2] for c in q[0]]).buffer(0) for f in json.load(open(SRC + '/bd_zone_de_vegetation_0.json'))['features'] if f['properties']['nature'] in ('Bois', 'Forêt fermée de feuillus') for q in (f['geometry']['coordinates'] if f['geometry']['type'] == 'MultiPolygon' else [f['geometry']['coordinates']])]
Bois = prepared.prep(unary_union(bois)); LP = P_route.buffer(1.7)
anneaux = [r for g in getattr(LP, 'geoms', [LP]) for r in [g.exterior, *g.interiors]]
for r in anneaux:
    L = r.simplify(.3); n = int(L.length // 1); s = R.random() * 6
    if L.length < 25: continue
    while s < L.length - 4:
        l = 5 + R.random() * 9; a, b = L.interpolate(s), L.interpolate(min(L.length, s + l)); s += l; ty = None; m = Point((a.x + b.x) / 2, (a.y + b.y) / 2)
        if R.random() < .14: continue                                       # portail
        if not cadre.contains(m) or Bois.contains(m) or a.distance(b) < 2.5: continue
        i, j = int((m.x - E0) * 2), int((N1 - m.y) * 2)
        if D_bat[j, i] < 1.2 or D_bat[j, i] > 26: continue
        seg = LineString([a, b])
        if Pp.intersects(seg.buffer(.1)): continue
        C.append((a.x, a.y, b.x, b.y, R.choice((0, 0, 1, 1, 2, 2, 3)), R.randrange(4)))
print('clôtures', len(C), flush=True)
PP, LA, VO = [], [], []
idx = STRtree([o['l'] for o in routes])
for i, t in NT.items():
    if i not in NO or not cadre.contains(Point(NO[i])): continue
    if t.get('highway') == 'crossing':
        p = Point(NO[i]); k = idx.nearest(p); o = routes[k]
        if o['l'].distance(p) > 1.5 or o['k'].startswith('motor'): continue
        s = o['l'].project(p); a, b = o['l'].interpolate(max(0, s - 1)), o['l'].interpolate(s + 1); PP.append(dm(G(*NO[i])) + [round(math.atan2(b.x - a.x, -(b.y - a.y)) * 1000), round(o['w'] * S * 10)])
circ_v = LineString(CIRC['village'][0].tolist() + [CIRC['village'][0][0].tolist()]).buffer(8); ligne_t = LineString(trav.tolist())
for o in routes:
    l = o['l'].intersection(cadre)
    for g in getattr(l, 'geoms', [l]):
        if g.geom_type != 'LineString' or g.length < 30: continue
        sd = 1 if R.random() < .5 else -1
        for s in np.arange(12, g.length - 8, 34):
            a, b = g.interpolate(s), g.interpolate(s + 1); dx, dy = b.x - a.x, b.y - a.y; k = o['w'] / 2 + .75; x, y = a.x + dy * k * sd, a.y - dx * k * sd; i, j = int((x - E0) * 2), int((N1 - y) * 2)
            if 0 <= i < W * 2 and 0 <= j < H * 2 and D_route[j, i] > .4 and D_allee[j, i] > .3 and D_bat[j, i] > .5: LA.append(dm(G(x, y)) + [round(math.atan2(-dy * sd, dx * sd * -1) * 1000)])
        if o['k'] in ('residential', 'tertiary') and o['t'].get('junction') is None and g.length > 45 and o['w'] > 4.5:
            sd = -sd; s = 14.
            while s < g.length - 14:
                s += 5.6
                if R.random() < .62: continue
                a, b = g.interpolate(s), g.interpolate(s + 1); dx, dy = b.x - a.x, b.y - a.y; k = o['w'] / 2 - .55; p = Point(a.x + dy * k * sd, a.y - dx * k * sd)
                if circ_v.contains(p) or ligne_t.distance(p) < 1: continue
                VO.append(dm(G(p.x, p.y)) + [round(math.atan2(dx, -dy) * 1000) , R.randrange(8)])
for r, t in WA.values():                                                    # parkings
    if t.get('amenity') != 'parking' or r[0] != r[-1]: continue
    p = Polygon([NO[i] for i in r if i in NO]).buffer(0)
    if p.area < 120 or not p.within(cadre) or p.geom_type != 'Polygon': continue
    c = np.array(p.minimum_rotated_rectangle.exterior.coords); d1, d2 = c[1] - c[0], c[2] - c[1]
    if np.hypot(*d1) < np.hypot(*d2): d1, d2 = d2, d1
    L1, L2 = np.hypot(*d1), np.hypot(*d2); u, v = d1 / L1, d2 / L2; o = np.array(p.minimum_rotated_rectangle.centroid.coords[0])
    for f in ((-1, 1) if L2 > 14 else (1,)):
        for s in np.arange(-L1 / 2 + 2, L1 / 2 - 1, 2.7):
            q = o + u * s + v * f * (L2 / 2 - 2.6); P = Point(q)
            if p.contains(P.buffer(1.6)) and R.random() < .5: i, j = int((q[0] - E0) * 2), int((N1 - q[1]) * 2); D_bat[j, i] > 2 and VO.append(dm(G(*q)) + [round(math.atan2(v[0], -v[1]) * 1000), R.randrange(8)])
print('passages', len(PP), 'lampadaires', len(LA), 'voitures', len(VO))

# ---------- voie ferrée : le profil passe en pont au-dessus des rues ----------
RA = []
for r, t in WA.values():
    if t.get('railway') != 'rail' or t.get('service'): continue
    l = LineString([NO[i] for i in r if i in NO]).intersection(cadre)
    for g in getattr(l, 'geoms', [l]):
        if g.geom_type == 'LineString' and g.length > 40: RA.append(g)
from shapely.ops import linemerge
m = linemerge(RA); RA = [g for g in getattr(m, 'geoms', [m]) if g.length > 150]; rails = []
for g in RA:
    n = int(g.length / 4); q = [g.interpolate(i / n, normalized=True) for i in range(n + 1)]; h = np.array([zmnt(p.x, p.y) for p in q]); h = nd.gaussian_filter1d(nd.minimum_filter1d(nd.maximum_filter1d(h, 25), 25), 4)
    rails.append([v for p, y in zip(q, h) for v in dm(G(p.x, p.y)) + [round((y - ALT0) * S * 10)]])
print('rails', [len(r) // 3 * 4 for r in rails])
# terrains de sport : couleur du sol
SP = []
for r, t in WA.values():
    if t.get('leisure') == 'pitch' and r[0] == r[-1]:
        p = Polygon([NO[i] for i in r if i in NO]).buffer(0)
        if p.geom_type == 'Polygon' and p.within(cadre) and p.area > 90:
            s = t.get('sport', ''); su = t.get('surface', ''); i, j = px(*p.centroid.coords[0]); c = np.median(orth[int(j) - 6:int(j) + 6, int(i) - 6:int(i) + 6].reshape(-1, 3), 0)
            SP.append([[v for q in p.simplify(.4).exterior.coords[:-1] for v in dm(G(*q))], s, [int(v) for v in c]])
json.dump(dict(s=S, alt=ALT0, n=[nx, ny], pas=2.5 * S, bat=B,
  arb=[v for e, n, h, sp, r, g, b in A for v in dm(G(e, n)) + [round(h * S * 10), sp, int(r) >> 3 << 10 | int(g) >> 3 << 5 | int(b) >> 3]],
  bui=[v for e, n, h in bu for v in dm(G(e, n)) + [round(h * S * 10)]],
  clo=[v for a, b, c, d, t, k in C for v in dm(G(a, b)) + dm(G(c, d)) + [t, k]], pas_=PP, lam=LA, voi=VO, rail=rails, sport=SP,
  eau=[[round((l - ALT0) * S * 100), [v for q in e.exterior.coords[:-1] for v in dm(G(*q))]] for e, l in zip(eau, niv)],
  circ={k: [round(w * S * 10), [v for q in c for v in dm(G(*q))]] for k, (c, w) in CIRC.items()}, trav=[v for q in trav for v in dm(G(*q))],
  axes=[[round(o['w'] * S * 10), 1 if o['k'] in ('primary', 'secondary', 'tertiary') and o['t'].get('oneway') != 'yes' and o['t'].get('junction') is None else 0, [v for q in o['l'].simplify(.2).coords for v in dm(G(*q))]] for o in routes]),
  open(OUT + '/carte.json', 'w'), separators=(',', ':'))
for f in sorted(os.listdir(OUT)): print(f, os.path.getsize(OUT + '/' + f) // 1024, 'Ko')
