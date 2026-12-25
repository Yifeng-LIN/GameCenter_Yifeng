# Les Carroz : relief, forêt, pistes, remontées et maisons réels -> game/carroz/data/
# Entrées (dossier SRC, voir README) : mnt*.bil, mnh*.bil, loin.bil (IGN), bat.json, route.json (BD TOPO), runs_gm.json, lifts_gm.json (OpenSkiMap), m1.osm (OSM)
import json, math, gzip, os, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
import xml.etree.ElementTree as ET
SRC = sys.argv[1]; OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../game/carroz/data/')
W0, S0, E0, N0 = 6.6335, 46.0085, 6.7065, 46.0595; LO, LA = 6.67, 46.034
KX = math.cos(math.radians(LA)) * 111320; KZ = 111175
X = lambda lo: (lo - LO) * KX
Z = lambda la: -(la - LA) * KZ
x0, x1, z0, z1 = X(W0), X(E0), Z(N0), Z(S0); print('monde', x0, x1, z0, z1)
def mosaique(p):
    if os.path.exists(f'{SRC}/{p}.npy'): return np.load(f'{SRC}/{p}.npy')
    return np.vstack([np.hstack([np.fromfile(f'{SRC}/{p}{i}{j}.bil', '<f4').reshape(1418, 1410) for i in range(2)]) for j in range(2)])
def flou(a, r):  # flou en boîte, trois passes
    for _ in range(3):
        for ax in (0, 1):
            p = np.pad(a, [(r + 1, r) if k == ax else (0, 0) for k in (0, 1)], 'edge'); c = np.cumsum(p, axis=ax, dtype=np.float64)
            a = ((c[2*r+1:] - c[:-2*r-1]) if ax == 0 else (c[:, 2*r+1:] - c[:, :-2*r-1])) / (2 * r + 1)
    return a
mnt, mnh = mosaique('mnt'), np.clip(mosaique('mnh'), 0, 60)
H2, L2 = mnt.shape; px = (x1 - x0) / L2; pz = (z1 - z0) / H2
runs = json.load(open(f'{SRC}/runs_gm.json')); lifts = json.load(open(f'{SRC}/lifts_gm.json'))
dans = lambda x, z, m=0: x0 + m < x < x1 - m and z0 + m < z < z1 - m
P2 = lambda c: ((X(c[0]) - x0) / px, (Z(c[1]) - z0) / pz)

# ---------- pistes ----------
DIFF = {'novice': 0, 'easy': 1, 'intermediate': 2, 'advanced': 3, 'expert': 3, 'freeride': 3}
masque = Image.new('L', (L2, H2)); d = ImageDraw.Draw(masque)
def lignes(g): return [g['coordinates']] if g['type'] == 'LineString' else g['coordinates'] if g['type'] == 'MultiLineString' else []
def surfaces(g): return [g['coordinates']] if g['type'] == 'Polygon' else g['coordinates'] if g['type'] == 'MultiPolygon' else []
R = []
for f in runs:
    p, g = f['properties'], f['geometry']; u = p.get('uses') or []
    if not ({'downhill', 'snow_park', 'connection'} & set(u)): continue
    for s in surfaces(g): d.polygon([P2(c) for c in s[0]], fill=255)
    for l in lignes(g):
        q = [(X(c[0]), Z(c[1])) for c in l]
        if not any(dans(*c, 20) for c in q): continue
        w = {0: 16, 1: 18, 2: 20, 3: 16}[DIFF.get(p.get('difficulty'), 1)]; w = 9 if 'connection' in u else w
        d.line([P2(c) for c in l], fill=255, width=round(w / 2), joint='curve')
        for c in l: a, b = P2(c); r = w / 4; d.ellipse([a - r, b - r, a + r, b + r], fill=255)
        R.append(dict(n=(p.get('name') or '').replace('ancien Piste rouge ', ''), d=1 if p.get('name') == 'Figaro' else DIFF.get(p.get('difficulty'), 1), t='parc' if 'snow_park' in u else 'lien' if 'connection' in u else 'piste', q=q, noir=p.get('grooming') in ('backcountry', 'mogul')))
piste = np.asarray(masque, np.float32) / 255
# relief : moyenne sur 6 m, plus lisse sur les pistes damées
sm = flou(mnt, 4); k = np.clip(flou(piste, 3) * 1.4, 0, 1); lis = mnt * (1 - k) + sm * k; lis = flou(lis, 1) * .5 + lis * .5
N = 3; nl, nh = L2 // N, H2 // N; g = lis[:nh*N, :nl*N].reshape(nh, N, nl, N).mean((1, 3)); pas = [px * N, pz * N]; ox, oz = x0 + pas[0] / 2, z0 + pas[1] / 2
def alt(x, z):
    a = min(max((x - ox) / pas[0], 0), nl - 1.001); b = min(max((z - oz) / pas[1], 0), nh - 1.001); i, j = int(a), int(b); a -= i; b -= j
    return float((g[j, i] * (1-a) + g[j, i+1] * a) * (1-b) + (g[j+1, i] * (1-a) + g[j+1, i+1] * a) * b)

# ---------- remontées ----------
osm = {}
T = []
for f in lifts:
    p, c = f['properties'], f['geometry']['coordinates']
    if f['geometry']['type'] != 'LineString' or p.get('status') != 'operating': continue
    q = [(X(a[0]), Z(a[1])) for a in c]
    if not all(dans(*a, 30) for a in q): continue
    if alt(*q[0]) > alt(*q[-1]): q = q[::-1]
    T.append(dict(n=p.get('name') or 'Tapis', t={'gondola': 'cabine', 'chair_lift': 'siege', 'platter': 'teleski', 'drag_lift': 'teleski', 'magic_carpet': 'tapis'}[p['liftType']], p=p.get('occupancy') or 1, deb=p.get('capacity') or 0, dur=p.get('duration') or 0, q=q))
couloir = Image.new('L', (L2, H2)); d = ImageDraw.Draw(couloir)
for t in T: d.line([((a - x0) / px, (b - z0) / pz) for a, b in t['q']], fill=255, width=7 if t['t'] in ('cabine', 'siege') else 4)

# ---------- maisons (BD TOPO) ----------
def rect(P):
    best = None; H = np.array(P)
    for i in range(len(H) - 1):
        e = H[i+1] - H[i]; l = np.hypot(*e)
        if l < 1.5: continue
        a = math.atan2(e[1], e[0]); c, s = math.cos(a), math.sin(a); r = H @ np.array([[c, -s], [s, c]]); m, M = r.min(0), r.max(0); A = np.prod(M - m)
        if best is None or A < best[0]: o = (m + M) / 2; best = (A, a, (M - m), (o[0]*c - o[1]*s, o[0]*s + o[1]*c))
    return best
aire = lambda P: abs(sum(P[i][0]*P[i+1][1] - P[i+1][0]*P[i][1] for i in range(len(P)-1))) / 2
maisons, blocs = [], []; bati = Image.new('L', (L2, H2)); d = ImageDraw.Draw(bati)
for f in json.load(open(f'{SRC}/bat.json'))['features']:
    for poly in f['geometry']['coordinates']:
        P = [(X(c[0]), Z(c[1])) for c in poly[0]]; A = aire(P)
        if A < 14 or not all(dans(*p, 8) for p in P): continue
        r = rect(P); h = f['properties'].get('hauteur') or 5; sol = min(alt(*p) for p in P); d.polygon([((a - x0) / px, (b - z0) / pz) for a, b in P], fill=255)
        if r and A / r[0] > .74: maisons.append([round(r[3][0], 1), round(r[3][1], 1), round(r[2][0], 1), round(r[2][1], 1), round(r[1], 3), round(sol, 1), round(max(h, 3), 1)])
        else: blocs.append([round(sol, 1), round(max(h, 3), 1), [[round(a, 1), round(b, 1)] for a, b in P[:-1]]])

# ---------- routes ----------
route = Image.new('L', (L2, H2)); d = ImageDraw.Draw(route)
for f in json.load(open(f'{SRC}/route.json'))['features']:
    p = f['properties']
    if p.get('nature') in ('Sentier', 'Chemin', 'Escalier', 'Piste cyclable') or 'empierr' in (p.get('nature') or '').lower(): continue
    for l in lignes(f['geometry']): d.line([P2(c) for c in l], fill=255, width=max(2, round((p.get('largeur_de_chaussee') or 4) / 2 + .5)), joint='curve')

# ---------- eau ----------
lacs = []
for fn in ('m1', 'm2'):
    r = ET.parse(f'{SRC}/{fn}.osm').getroot(); nd = {n.get('id'): (float(n.get('lon')), float(n.get('lat'))) for n in r.iter('node')}
    for w in r.iter('way'):
        t = {q.get('k'): q.get('v') for q in w.findall('tag')}; q = [nd[n.get('ref')] for n in w.findall('nd')]
        if t.get('natural') == 'water' and len(q) > 8 and t.get('name') not in [l['n'] for l in lacs]: lacs.append(dict(n=t.get('name') or 'Lac', q=[[round(X(a), 1), round(Z(b), 1)] for a, b in q]))
        if t.get('roller_coaster'): osm[t['roller_coaster:track']] = [(X(a), Z(b)) for a, b in q]
eau = Image.new('L', (L2, H2)); d = ImageDraw.Draw(eau)
for l in lacs:
    P = [((a - x0) / px, (b - z0) / pz) for a, b in l['q']]; d.polygon(P, fill=255); l['y'] = round(min(alt(*q) for q in l['q']), 1)
e6 = np.asarray(eau.resize((nl, nh), Image.BOX)) > 40
for l in lacs:
    m = Image.new('L', (nl, nh)); ImageDraw.Draw(m).polygon([((a - ox) / pas[0], (b - oz) / pas[1]) for a, b in l['q']], fill=255); g[np.asarray(m) > 0] = l['y']

# ---------- arbres : sommets de la canopée mesurée au laser ----------
pris = np.maximum.reduce([np.asarray(q, np.float32) for q in (masque, couloir, bati.filter(ImageFilter.MaxFilter(3)), route, eau)]) > 60
h = np.where(pris, 0, mnh); c = h[:H2 // 4 * 4, :L2 // 4 * 4]; hh, ll = c.shape[0] // 4, c.shape[1] // 4
b = c.reshape(hh, 4, ll, 4).transpose(0, 2, 1, 3).reshape(hh, ll, 16); m = b.argmax(2); v = b.max(2)
jj, ii = np.nonzero(v > 3.2); hv = v[jj, ii]; mm = m[jj, ii]; tx = x0 + (ii * 4 + mm % 4 + .5) * px; tz = z0 + (jj * 4 + mm // 4 + .5) * pz
# deux sommets trop proches : on garde le plus haut
o = np.argsort(-hv); occ = np.zeros((H2 // 2 + 3, L2 // 2 + 3), bool); garde = []
for i in o:
    a, b2 = int((tx[i] - x0) / 4) + 1, int((tz[i] - z0) / 4) + 1; r = 1 if hv[i] > 9 else 0
    if occ[b2 - r:b2 + r + 1, a - r:a + r + 1].any(): continue
    occ[b2, a] = True; garde.append(i)
garde = np.array(garde)
# couloirs dégagés : sous les câbles, autour des gares et le long de la luge
vide = np.ones(len(garde), bool); ax, az = tx[garde], tz[garde]
def degage(q, r):
    for a, b in zip(q, q[1:]):
        a, b = np.array(a), np.array(b); e = b - a; l = e @ e or 1; u = np.clip(((ax - a[0]) * e[0] + (az - a[1]) * e[1]) / l, 0, 1); vide[np.hypot(ax - a[0] - u * e[0], az - a[1] - u * e[1]) < r] = False
for t in T:
    degage(t['q'], dict(cabine=7, siege=6.5, teleski=3.5, tapis=3)[t['t']])
    for a in (t['q'][0], t['q'][-1]): degage([a, a], dict(cabine=20, siege=16, teleski=9, tapis=6)[t['t']])
for q in osm.values(): degage(q, 5)
garde = garde[vide]; print('arbres', len(garde), 'hauteur moyenne', hv[garde].mean())
q = np.stack([(tx[garde] - x0) / (x1 - x0) * 65535, (tz[garde] - z0) / (z1 - z0) * 65535], 1).astype('<u2'); hq = np.clip(hv[garde] * 6, 0, 255).astype('u1')
o = np.lexsort((q[:, 0], q[:, 1] // 512)); q, hq = q[o], hq[o]
open(OUT + 'arbres.bin', 'wb').write(gzip.compress(q[:, 0].tobytes() + q[:, 1].tobytes() + hq.tobytes(), 9, mtime=0))

# ---------- relief : écarts entre voisins, en décimètres ----------
v = np.round(g * 10).astype(np.int32); dv = np.diff(np.diff(v, axis=1, prepend=0), axis=0, prepend=0).astype('<i2'); b = dv.tobytes(); a = np.frombuffer(b, 'u1').reshape(-1, 2)
open(OUT + 'relief.bin', 'wb').write(gzip.compress(a[:, 0].tobytes() + a[:, 1].tobytes(), 9, mtime=0))
# masque : R forêt, V piste damée, B route
fo = np.clip(flou((np.where(np.asarray(bati) > 0, 0, mnh) > 3).astype(np.float32), 2) * 255, 0, 255)
rgb = np.stack([fo * (1 - np.clip(flou(piste, 1), 0, 1)), np.clip(flou(piste, 1), 0, 1) * 255, np.clip(flou(np.asarray(route, np.float32) / 255, 1) * 1.2, 0, 1) * 255], 2).astype('u1')
Image.fromarray(rgb).resize((2048, 2048), Image.LANCZOS).save(OUT + 'masque.webp', quality=88)
# lumière du début d'après-midi, calculée d'avance : R = ombre du relief, V = ombre du relief et de la forêt, B = ciel visible (creux et sous-bois)
SOL, AZ = math.radians(30), math.radians(-48); K = 2; hs, ls = H2 // K, L2 // K
bloc = lambda a: a[:hs*K, :ls*K].reshape(hs, K, ls, K).mean((1, 3)).astype(np.float32)
G4 = bloc(lis); C4 = G4 + bloc(np.where(np.asarray(bati) > 0, 0, mnh)) * .92; ux, uz = math.sin(AZ), math.cos(AZ); t = math.tan(SOL)
A = np.full_like(G4, 9.); B = A.copy(); haut = G4.max()
def decale(a, dx, dz, vide=-1e4):
    o = np.full_like(a, vide); h, l = a.shape; o[max(0, -dz):h - max(0, dz), max(0, -dx):l - max(0, dx)] = a[max(0, dz):h - max(0, -dz), max(0, dx):l - max(0, -dx)]; return o
for i in list(range(1, 45)) + list(range(46, 160, 3)) + list(range(163, 520, 9)):
    m = i * px * K; dx, dz = round(ux * i), round(uz * i); marge = 2 + m * .012
    A = np.minimum(A, (G4 + m * t - decale(G4, dx, dz)) / marge)
    if i < 45 and i > 1: B = np.minimum(B, (G4 + m * t - decale(C4, dx, dz)) / 1.6)
A = np.clip(A + .5, 0, 1); B = np.minimum(A, np.clip(B + .5, 0, 1)); creux = np.clip(1 - np.clip((flou(C4, 9) - G4) / 26, 0, .62), 0, 1)
Image.fromarray((np.stack([flou(A, 1), flou(B, 0), creux], 2) * 255).astype('u1')).save(OUT + 'lumiere.webp', quality=86)
# ---------- montagnes au loin : couronnes de plus en plus larges ----------
L = np.fromfile(f'{SRC}/loin.bil', '<f4').reshape(1330, 1300); L = np.where(L < 0, np.nan, L); NA, NR = 720, 96; r0, r1 = 2600, 44000
ray = r0 * (r1 / r0) ** (np.arange(NR) / (NR - 1)); ang = np.arange(NA) / NA * 2 * math.pi; F = np.zeros((NR, NA), '<i2')
for i, r in enumerate(ray):
    ep = max(1, int(r * 2 * math.pi / NA / 60 / 2)); la, lo = LA - np.sin(ang) * r / KZ, LO + np.cos(ang) * r / KX
    cx, cy = ((lo - 6.25) / .85 * 1300).astype(int), ((46.32 - la) / .6 * 1330).astype(int); S = []
    for dx in range(-ep, ep + 1):
        for dy in range(-ep, ep + 1):
            a, b = cx + dx, cy + dy; ok = (a >= 0) & (a < 1300) & (b >= 0) & (b < 1330); S.append(np.where(ok, L[np.clip(b, 0, 1329), np.clip(a, 0, 1299)], np.nan))
    S = np.array(S)
    with np.errstate(all='ignore'):
        import warnings; warnings.simplefilter('ignore'); F[i] = np.nan_to_num(np.nanmean(S, 0) * .55 + np.nanmax(S, 0) * .45, nan=-1)
open(OUT + 'loin.bin', 'wb').write(gzip.compress(F.tobytes(), 9, mtime=0))
# ---------- le reste ----------
def simple(q, t=1.5):
    if len(q) < 3: return q
    a, b = np.array(q[0]), np.array(q[-1]); e = b - a; l = np.hypot(*e) or 1; ds = [abs(e[0]*(p[1]-a[1]) - e[1]*(p[0]-a[0])) / l if np.hypot(*(b-a)) > 1 else math.hypot(p[0]-a[0], p[1]-a[1]) for p in q]; i = int(np.argmax(ds))
    return [q[0], q[-1]] if ds[i] < t else simple(q[:i+1], t)[:-1] + simple(q[i:], t)
ar = lambda q: [[round(a, 1), round(b, 1)] for a, b in q]
P = []
for r in R:
    q = r['q']
    if r['t'] != 'lien' and alt(*[min(max(v, a), b) for v, a, b in zip(q[0], (x0, z0), (x1, z1))]) < alt(*[min(max(v, a), b) for v, a, b in zip(q[-1], (x0, z0), (x1, z1))]) - 4 and r['n']: print('monte ?', r['n'])
    P.append(dict(n=r['n'], d=r['d'], t=r['t'], q=ar(simple(q)), **({'noir': 1} if r['noir'] else {})))
for t in T: t['q'] = ar(t['q'])
json.dump(dict(monde=[round(v, 2) for v in (x0, z0, x1, z1)], grille=[nl, nh, round(ox, 3), round(oz, 3), round(pas[0], 5), round(pas[1], 5)], loin=[NR, NA, r0, r1], pistes=P, remontees=T, maisons=maisons, blocs=blocs, lacs=lacs, luge={k: ar(v) for k, v in osm.items()}), open(OUT + 'station.json', 'w'), ensure_ascii=False, separators=(',', ':'))
print(len(P), 'pistes', len(T), 'remontées', len(maisons), 'chalets', len(blocs), 'blocs', [(t['n'], t['t'], len(t['q']), round(alt(*t['q'][0])), round(alt(*t['q'][-1]))) for t in T]); print(osm.keys(), [(l['n'], l['y']) for l in lacs])
for f in os.listdir(OUT): print(f, os.path.getsize(OUT + f))
Image.fromarray(rgb).resize((1100, 1100)).save('/tmp/img/masque.png')
