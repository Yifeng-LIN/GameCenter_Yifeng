"""Petite chaîne de modélisation : on construit chaque objet pièce par pièce avec les outils de Blender (bmesh :
biseaux, extrusions, révolutions, lissages), on cuit l’ombre d’ambiance dans les sommets, puis on écrit un .glb compact.
Repère du jeu : x à droite, y vers le haut, z vers l’avant. Dépendance : pip install bpy"""
import math, json, struct
import numpy as np
import bpy, bmesh
from mathutils import Vector, Matrix, Euler
from mathutils.bvhtree import BVHTree

V = Vector
TAU = math.tau

def rot(rx=0, ry=0, rz=0): return Euler((rx, ry, rz), 'XYZ').to_matrix().to_4x4()

LOW = [False]                     # version légère : sans biseaux ni petites pièces
TEXTURED = None                   # matières qui ont besoin de coordonnées de texture (None = toutes)
class Node:
    """Un nœud de l’objet : position + morceaux {matière: [sommets, normales, uv, couleurs, triangles]}"""
    def __init__(s, name, pos=(0, 0, 0), parent=None):
        s.name, s.pos, s.parent, s.kids, s.parts = name, V(pos), parent, [], {}
        if parent: parent.kids.append(s)
        s.stack = [Matrix.Identity(4)]; s.uvs = 1.0
    # --- pile de transformations
    def push(s, x=0, y=0, z=0, rx=0, ry=0, rz=0, sc=1):
        sm = Matrix.Diagonal((*(sc if isinstance(sc, (tuple, list)) else (sc,) * 3), 1))
        s.stack.append(s.stack[-1] @ Matrix.Translation((x, y, z)) @ rot(rx, ry, rz) @ sm); return s
    def pop(s): s.stack.pop(); return s
    def __enter__(s): return s
    def __exit__(s, *a): s.pop()
    # --- ajout d’un bmesh
    def add(s, bm, mat, col=(1, 1, 1), angle=38, uv=None, colf=None, maxe=0, uvscale=None):
        M = s.stack[-1]; bm.transform(M)
        if LOW[0] and mat != 'plante':
            c = [v.co for v in bm.verts]; d = sorted(max(p[i] for p in c) - min(p[i] for p in c) for i in range(3))
            if d[2] < .9 or d[1] < .19: bm.free(); return s
            maxe *= 2
        elif LOW[0] and hash((round(bm.verts[:][0].co.x, 3), round(bm.verts[:][0].co.y, 3))) % 3: bm.free(); return s
        if M.determinant() < 0: bmesh.ops.reverse_faces(bm, faces=bm.faces)
        if maxe:
            for _ in range(6):
                L = [e for e in bm.edges if e.calc_length() > maxe]
                if not L: break
                bmesh.ops.subdivide_edges(bm, edges=L, cuts=1, use_grid_fill=True)
            bmesh.ops.triangulate(bm, faces=[f for f in bm.faces if len(f.verts) > 4])
        bm.normal_update(); ca = math.cos(math.radians(angle)); lay = bm.loops.layers.uv.active
        P = s.parts.setdefault(mat, [[], [], [], [], []]); base = len(P[0]); seen = {}
        k = uvscale or s.uvs
        for f in bm.faces:
            n = f.normal; an = (abs(n.x), abs(n.y), abs(n.z)); ids = []
            for l in f.loops:
                v = l.vert; no = V((0, 0, 0))
                for g in v.link_faces:
                    if g.normal.dot(n) > ca: no += g.normal * g.calc_area()
                no = no.normalized() if no.length > 1e-9 else n
                c = v.co
                if lay and uv is None: u = tuple(l[lay].uv)
                elif an[1] >= an[0] and an[1] >= an[2]: u = (c.z * k, c.x * k) if an[0] > .2 and an[0] > an[2] else (c.x * k, c.z * k)
                elif an[0] >= an[2]: u = (c.z * k, c.y * k)
                else: u = (c.x * k, c.y * k)
                key = (v.index, round(no.x, 2), round(no.y, 2), round(no.z, 2), round(u[0], 4), round(u[1], 4))
                if key not in seen:
                    seen[key] = len(P[0]); P[0].append(tuple(c)); P[1].append(tuple(no)); P[2].append(u); P[3].append(tuple(colf(c, no)) if colf else col)
                ids.append(seen[key])
            for i in range(1, len(ids) - 1): P[4].append((ids[0], ids[i], ids[i + 1]))
        bm.free(); return s
    # --- formes
    def box(s, x, y, z, w, h, d, mat, b=0.04, seg=2, col=(1, 1, 1), rx=0, ry=0, rz=0, **k):
        bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1)
        bm.transform(Matrix.Translation((x, y, z)) @ rot(rx, ry, rz) @ Matrix.Diagonal((w, h, d, 1)))
        b = 0 if LOW[0] else min(b, w * .49, h * .49, d * .49)
        if b > 0: bmesh.ops.bevel(bm, geom=bm.edges[:] , offset=b, segments=seg, profile=.5, affect='EDGES', clamp_overlap=True)
        return s.add(bm, mat, col, **k)
    def lathe(s, x, y, z, prof, mat, seg=24, col=(1, 1, 1), rx=0, ry=0, rz=0, a0=0, a1=TAU, inside=False, **k):
        """prof = [(rayon, hauteur)] ; tourne autour de y"""
        bm = bmesh.new(); full = abs(a1 - a0 - TAU) < 1e-4; n = seg if full else seg + 1; rings = []
        for r, h in prof:
            if r < 1e-5: rings.append([bm.verts.new((0, h, 0))])
            else: rings.append([bm.verts.new((math.sin(a0 + (a1 - a0) * i / seg) * r, h, math.cos(a0 + (a1 - a0) * i / seg) * r)) for i in range(n)])
        for A, B in zip(rings, rings[1:]):
            for i in range(seg):
                j = (i + 1) % n
                f = [A[i % len(A)], A[j % len(A)], B[j % len(B)], B[i % len(B)]]; g = []
                for v in f:
                    if v not in g: g.append(v)
                if len(g) > 2:
                    try: bm.faces.new(g)
                    except ValueError: pass
        if outward(bm) == inside: bmesh.ops.reverse_faces(bm, faces=bm.faces)
        bm.transform(Matrix.Translation((x, y, z)) @ rot(rx, ry, rz)); return s.add(bm, mat, col, **k)
    def cyl(s, x, y, z, r, h, mat, seg=20, r2=None, b=0.02, bs=2, **k):
        """cylindre centré, bords arrondis"""
        r2 = r if r2 is None else r2; b = min(b, h * .45, max(r, r2) * .45); p = [(0, -h / 2)]
        for i in range(bs + 1): a = math.pi / 2 * i / bs; p.append((r - b + math.sin(a) * b, -h / 2 + b - math.cos(a) * b))
        for i in range(bs + 1): a = math.pi / 2 * i / bs; p.append((max(1e-6, r2 - b + math.cos(a) * b), h / 2 - b + math.sin(a) * b))
        p.append((0, h / 2)); return s.lathe(x, y, z, p, mat, seg, **k)
    def ball(s, x, y, z, rx_, ry_, rz_, mat, seg=20, rings=12, **k):
        with s.push(x, y, z, sc=(rx_, ry_, rz_)): s.lathe(0, 0, 0, [(math.sin(math.pi * i / rings), -math.cos(math.pi * i / rings)) for i in range(rings + 1)], mat, seg, angle=80, **k)
        return s
    def torus(s, x, y, z, R, r, mat, seg=28, rs=10, a0=0, a1=TAU, **k):
        return s.lathe(x, y, z, [(R + math.cos(TAU * i / rs) * r, math.sin(TAU * i / rs) * r) for i in range(rs + 1)][::1], mat, seg, a0=a0, a1=a1, angle=80, **k)
    def plate(s, x, y, z, pts, t, mat, b=0.03, seg=3, rx=0, ry=0, rz=0, col=(1, 1, 1), **k):
        """contour (dans le plan xy) épaissi de t vers +z, bords biseautés"""
        bm = bmesh.new(); vs = [bm.verts.new((p[0], p[1], 0)) for p in pts]; f = bm.faces.new(vs); bm.normal_update()
        if f.normal.z > 0: f.normal_flip()
        r = bmesh.ops.extrude_face_region(bm, geom=[f]); bmesh.ops.translate(bm, verts=[v for v in r['geom'] if isinstance(v, bmesh.types.BMVert)], vec=(0, 0, t)); bm.normal_update()
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        if b > 0:
            E = [e for e in bm.edges if len(e.link_faces) == 2 and any(len(g.verts) == len(pts) and abs(g.normal.z) > .9 for g in e.link_faces)]
            bmesh.ops.bevel(bm, geom=E, offset=min(b, t * .49), segments=seg, profile=.5, affect='EDGES', clamp_overlap=True)
        bmesh.ops.triangulate(bm, faces=[g for g in bm.faces if len(g.verts) > 4])
        bm.transform(Matrix.Translation((x, y, z)) @ rot(rx, ry, rz)); return s.add(bm, mat, col, **k)
    def tube(s, path, r, mat, seg=8, cap=True, col=(1, 1, 1), smooth=0, uvv=None, colf=None, **k):
        """tuyau le long de points ; r = nombre ou liste"""
        P = [V(p) for p in path]
        if smooth: P, r = spline(P, smooth, r)
        R = r if isinstance(r, (list, tuple)) else [r] * len(P); bm = bmesh.new(); up = V((0, 0, 1)); rings = []; uvl = bm.loops.layers.uv.new() if uvv else None; dist = [0]
        for i, p in enumerate(P):
            t = (P[min(i + 1, len(P) - 1)] - P[max(i - 1, 0)]).normalized()
            if i: dist.append(dist[-1] + (p - P[i - 1]).length)
            a = up - t * up.dot(t)
            if a.length < 1e-3: a = V((1, 0, 0)) - t * t.x
            a.normalize(); b = t.cross(a); up = a
            rings.append([bm.verts.new(p + (a * math.cos(TAU * j / seg) + b * math.sin(TAU * j / seg)) * R[i]) for j in range(seg)])
        for i, (A, B) in enumerate(zip(rings, rings[1:])):
            for j in range(seg):
                f = bm.faces.new((A[j], A[(j + 1) % seg], B[(j + 1) % seg], B[j]))
                if uvv:
                    for l, (u, v) in zip(f.loops, ((j / seg, dist[i]), ((j + 1) / seg, dist[i]), ((j + 1) / seg, dist[i + 1]), (j / seg, dist[i + 1]))): l[uvl].uv = (u * uvv[0], v * uvv[1])
        if cap: bm.faces.new(rings[0][::-1]); bm.faces.new(rings[-1])
        return s.add(bm, mat, col, angle=70, colf=colf, **k)
    def loft(s, sections, mat, close=False, cap0=False, cap1=False, inside=False, **k):
        bm = bmesh.new(); R = [[bm.verts.new(p) for p in S] for S in sections]; n = len(R[0])
        for A, B in zip(R, R[1:]):
            for j in range(n if close else n - 1):
                q = (A[j], A[(j + 1) % n], B[(j + 1) % n], B[j]); bm.faces.new(q)
        if cap0: bm.faces.new(R[0][::-1])
        if cap1: bm.faces.new(R[-1])
        bmesh.ops.triangulate(bm, faces=[f for f in bm.faces if len(f.verts) > 4])
        if outward(bm) == inside: bmesh.ops.reverse_faces(bm, faces=bm.faces)
        return s.add(bm, mat, **k)
    def raw(s, mat, P, N, U, C, T):
        """triangles donnés directement (feuillage)"""
        M = s.stack[-1]; R = M.to_3x3(); Q = s.parts.setdefault(mat, [[], [], [], [], []]); b = len(Q[0])
        Q[0] += [tuple(M @ V(p)) for p in P]; Q[1] += [tuple((R @ V(n)).normalized()) for n in N]; Q[2] += U; Q[3] += C; Q[4] += [(a + b, c + b, d + b) for a, c, d in T]; return s
    # --- monde
    def world(s): return s.pos + (s.parent.world() if s.parent else V((0, 0, 0)))
    def all(s):
        yield s
        for k in s.kids: yield from k.all()

def outward(bm):
    """les faces regardent-elles vers l’extérieur ?"""
    bm.normal_update(); c = sum((v.co for v in bm.verts), V((0, 0, 0))) / max(1, len(bm.verts))
    return sum((f.calc_center_median() - c).dot(f.normal) * f.calc_area() for f in bm.faces) > 0

def spline(P, n, r=None):
    P = [V(p) for p in P]; Q = [P[0] * 2 - P[1]] + P + [P[-1] * 2 - P[-2]]; o = []; ro = []; R = r if isinstance(r, (list, tuple)) else None
    for i in range(1, len(Q) - 2):
        for k in range(n):
            t = k / n; a, b, c, d = Q[i - 1:i + 3]
            o.append(((b * 2) + (c - a) * t + (a * 2 - b * 5 + c * 4 - d) * t * t + (b * 3 - a - c * 3 + d) * t ** 3) * .5)
            if R: ro.append(R[i - 1] * (1 - t) + R[i] * t)
    o.append(P[-1])
    if R: ro.append(R[-1])
    return o, (ro if R else r)

def rrect(w, h, r, n=5, cx=0, cy=0):
    """rectangle à coins ronds ; r = rayon ou (bas-gauche, bas-droite, haut-droite, haut-gauche)"""
    R = r if isinstance(r, (tuple, list)) else (r,) * 4; o = []
    for (sx, sy, a0), q in zip(((-1, -1, math.pi), (1, -1, 1.5 * math.pi), (1, 1, 0), (-1, 1, .5 * math.pi)), R):
        for i in range(n + 1): a = a0 + math.pi / 2 * i / n; o.append((cx + sx * (w / 2 - q) + math.cos(a) * q, cy + sy * (h / 2 - q) + math.sin(a) * q))
    return o
def disc(r, n=20, cx=0, cy=0): return [(cx + math.cos(TAU * i / n) * r, cy + math.sin(TAU * i / n) * r) for i in range(n)]
def srgb(h):
    c = [((h >> k) & 255) / 255 for k in (16, 8, 0)]; return tuple(x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4 for x in c)

_dirs = None
def bake_ao(root, rays=40, dist=2.5, power=1.0, floor=0.32, ground=True, skip=(), only=None):
    """ombre d’ambiance : part de ciel visible depuis chaque sommet, multipliée dans la couleur"""
    global _dirs
    g = np.random.default_rng(1); u = g.random((rays, 2)); 
    _dirs = [V((math.cos(TAU * a) * math.sqrt(b), math.sin(TAU * a) * math.sqrt(b), math.sqrt(1 - b))) for a, b in u]
    vs, ts = [], []
    for n in root.all():
        w = n.world()
        for m, P in n.parts.items():
            if m in skip: continue
            b = len(vs); vs += [V(p) + w for p in P[0]]; ts += [(a + b, c + b, d + b) for a, c, d in P[4]]
    if ground: b = len(vs); vs += [V((-99, 0, -99)), V((99, 0, -99)), V((99, 0, 99)), V((-99, 0, 99))]; ts += [(b, b + 2, b + 1), (b, b + 3, b + 2)]
    bvh = BVHTree.FromPolygons(vs, ts)
    for n in root.all():
        w = n.world()
        for m, P in n.parts.items():
            if m in skip: continue
            done = {}
            for i, (p, no, c) in enumerate(zip(P[0], P[1], P[3])):
                key = (round(p[0], 3), round(p[1], 3), round(p[2], 3), round(no[0], 1), round(no[1], 1), round(no[2], 1))
                if key not in done:
                    N = V(no); t = N.orthogonal().normalized(); bt = N.cross(t); o = V(p) + w + N * .012; s = 0
                    for d in _dirs:
                        h = bvh.ray_cast(o, t * d.x + bt * d.y + N * d.z, dist)
                        s += 1 if h[0] is None else min(1, h[3] / dist) ** 1.4
                    done[key] = floor + (1 - floor) * (s / len(_dirs)) ** power
                a = done[key]; P[3][i] = (c[0] * a, c[1] * a, c[2] * a) + tuple(c[3:])

def write_glb(path, roots, nouv=False):
    """glb quantifié : position int16, normale int8, uv float, couleur uint8 (≈ 24 octets par sommet)"""
    J = {'asset': {'version': '2.0', 'generator': 'tools/monde'}, 'extensionsUsed': ['KHR_mesh_quantization'], 'extensionsRequired': ['KHR_mesh_quantization'], 'scene': 0, 'scenes': [{'nodes': []}], 'nodes': [], 'meshes': [], 'materials': [], 'accessors': [], 'bufferViews': []}
    buf = bytearray(); mats = {}; nv = nt = 0
    def view(b, target, stride=None):
        while len(buf) % 4: buf.append(0)
        J['bufferViews'].append({'buffer': 0, 'byteOffset': len(buf), 'byteLength': len(b), 'target': target, **({'byteStride': stride} if stride else {})}); buf.extend(b); return len(J['bufferViews']) - 1
    def acc(v, ct, n, ty, norm=False, mm=None):
        J['accessors'].append({'bufferView': v, 'componentType': ct, 'count': n, 'type': ty, **({'normalized': True} if norm else {}), **(mm or {})}); return len(J['accessors']) - 1
    def node(n):
        nonlocal nv, nt
        me = {'name': n.name, 'translation': list(map(float, n.pos)), 'children': []}; J['nodes'].append(me); idx = len(J['nodes']) - 1
        parts = {m: P for m, P in n.parts.items() if P[4]}
        if parts:
            A = np.concatenate([np.array(P[0], np.float32) for P in parts.values()]); c = (A.min(0) + A.max(0)) / 2; h = max(float((A.max(0) - A.min(0)).max() / 2), 1e-4); pr = []
            for m, P in parts.items():
                if m not in mats: mats[m] = len(mats); J['materials'].append({'name': m, 'pbrMetallicRoughness': {'metallicFactor': 0, 'roughnessFactor': .7}})
                p = np.zeros((len(P[0]), 4), np.int16); p[:, :3] = np.round((np.array(P[0], np.float32) - c) / h * 32767)
                no = np.zeros((len(P[0]), 4), np.int8); no[:, :3] = np.round(np.array(P[1], np.float32) * 127)
                co = np.array([(*q, 1)[:4] if len(q) == 3 else q for q in P[3]], np.float32); co[:, :3] = np.clip(co[:, :3], 0, 1); co = np.round(co * 255).astype(np.uint8)
                uv = np.array(P[2], np.float32); ix = np.array(P[4]).ravel(); n_ = len(p); nv += n_; nt += len(ix) // 3
                at = {'POSITION': acc(view(p.tobytes(), 34962, 8), 5122, n_, 'VEC3', True, {'min': [float(x) / 32767 for x in p[:, :3].min(0)], 'max': [float(x) / 32767 for x in p[:, :3].max(0)]}), 'NORMAL': acc(view(no.tobytes(), 34962, 4), 5120, n_, 'VEC3', True), 'COLOR_0': acc(view(co.tobytes(), 34962), 5121, n_, 'VEC4', True), **({} if nouv or (TEXTURED and m not in TEXTURED) else {'TEXCOORD_0': acc(view(uv.tobytes(), 34962), 5126, n_, 'VEC2')})}
                b16 = n_ < 65535; pr.append({'attributes': at, 'material': mats[m], 'indices': acc(view(ix.astype(np.uint16 if b16 else np.uint32).tobytes(), 34963), 5123 if b16 else 5125, len(ix), 'SCALAR')})
            J['meshes'].append({'primitives': pr}); J['nodes'].append({'name': n.name + '_m', 'mesh': len(J['meshes']) - 1, 'translation': [float(x) for x in c], 'scale': [h] * 3}); me['children'].append(len(J['nodes']) - 1)
        for k in n.kids: me['children'].append(node(k))
        if not me['children']: del me['children']
        return idx
    for r in roots: J['scenes'][0]['nodes'].append(node(r))
    while len(buf) % 4: buf.append(0)
    J['buffers'] = [{'byteLength': len(buf)}]; js = json.dumps(J, separators=(',', ':')).encode(); js += b' ' * (-len(js) % 4)
    open(path, 'wb').write(struct.pack('<III', 0x46546C67, 2, 28 + len(js) + len(buf)) + struct.pack('<II', len(js), 0x4E4F534A) + js + struct.pack('<II', len(buf), 0x004E4942) + buf)
    for n in roots: print(f"{n.name}:{sum(len(P[4]) for q in n.all() for P in q.parts.values())}", end=' ')
    print(f'\n{path}: {len(roots)} objets, {nv} sommets, {nt} triangles, {(28 + len(js) + len(buf)) // 1024} Ko')
