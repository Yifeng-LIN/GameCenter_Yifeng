# Blender (headless) : compose le décor « Le potager » à partir de modèles CC0 Poly Haven
# et l'exporte en un seul glTF binaire optimisé pour le web.
# Usage : blender -b --python build_garden.py -- <dossier_polyhaven> <sortie.glb>
import bpy, sys, os, math, random, bmesh

argv = sys.argv[sys.argv.index('--') + 1:]
SRC, OUT = argv[0], argv[1]
random.seed(7)
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene

lib = bpy.data.collections.new('Bibliotheque'); scene.collection.children.link(lib)
world = bpy.data.collections.new('Jardin'); scene.collection.children.link(world)

def load(name, decimate=None, variants=False):
    """Importe un modèle Poly Haven, fusionne ses morceaux en un objet prototype.
    variants=True : chaque morceau est une variante (ex. 4 buissons) -> liste de prototypes centrés."""
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=os.path.join(SRC, name, name + '.gltf'))
    objs = [o for o in bpy.data.objects if o not in before and o.type == 'MESH']
    for o in bpy.data.objects:
        if o not in before and o.type != 'MESH':
            bpy.data.objects.remove(o)
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    bpy.ops.object.parent_clear(type='CLEAR_KEEP_TRANSFORM')
    if variants:
        out = []
        for i, o in enumerate(objs):
            bpy.ops.object.select_all(action='DESELECT'); o.select_set(True)
            bpy.context.view_layer.objects.active = o
            bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
            if decimate:
                m = o.modifiers.new('dec', 'DECIMATE'); m.ratio = decimate
                bpy.ops.object.modifier_apply(modifier='dec')
            # origine au centre du pied, puis ramené à (0,0,0)
            xs = [v.co.x for v in o.data.vertices]; ys = [v.co.y for v in o.data.vertices]; zs = [v.co.z for v in o.data.vertices]
            c = ((min(xs) + max(xs)) / 2, (min(ys) + max(ys)) / 2, min(zs))
            for v in o.data.vertices:
                v.co.x -= c[0]; v.co.y -= c[1]; v.co.z -= c[2]
            o.location = (0, 0, 0)
            o.name = f'proto_{name}_{i}'
            for cc in o.users_collection: cc.objects.unlink(o)
            lib.objects.link(o); out.append(o)
        return out
    if len(objs) > 1:
        bpy.ops.object.join()
    p = bpy.context.view_layer.objects.active
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    if decimate:
        m = p.modifiers.new('dec', 'DECIMATE'); m.ratio = decimate
        bpy.ops.object.modifier_apply(modifier='dec')
    p.name = 'proto_' + name
    for c in p.users_collection:
        c.objects.unlink(p)
    lib.objects.link(p)
    return p

def put(proto, name, x, y, rz=0.0, s=1.0, z=0.0):
    o = bpy.data.objects.new(name, proto.data)  # copie liée (même maillage)
    o.location = (x, y, z); o.rotation_euler = (0, 0, rz); o.scale = (s, s, s)
    world.objects.link(o)
    return o

# ---------- Sol texturé (herbe Poly Haven) + allée de terre ----------
def ground_mat(name, tex, rep):
    m = bpy.data.materials.new(name); m.use_nodes = True
    nt = m.node_tree; bsdf = nt.nodes['Principled BSDF']
    tc = nt.nodes.new('ShaderNodeTexCoord'); mp = nt.nodes.new('ShaderNodeMapping')
    mp.inputs['Scale'].default_value = (rep, rep, 1)
    nt.links.new(tc.outputs['UV'], mp.inputs['Vector'])
    img = nt.nodes.new('ShaderNodeTexImage'); img.image = bpy.data.images.load(os.path.join(SRC, f'tex_{tex}_Diffuse.jpg'))
    nt.links.new(mp.outputs['Vector'], img.inputs['Vector'])
    nt.links.new(img.outputs['Color'], bsdf.inputs['Base Color'])
    nrm = nt.nodes.new('ShaderNodeTexImage'); nrm.image = bpy.data.images.load(os.path.join(SRC, f'tex_{tex}_nor_gl.jpg'))
    nrm.image.colorspace_settings.name = 'Non-Color'
    nm = nt.nodes.new('ShaderNodeNormalMap')
    nt.links.new(mp.outputs['Vector'], nrm.inputs['Vector'])
    nt.links.new(nrm.outputs['Color'], nm.inputs['Color'])
    nt.links.new(nm.outputs['Normal'], bsdf.inputs['Normal'])
    bsdf.inputs['Roughness'].default_value = 0.95
    if tex.startswith('tex_'): pass
    return m

def plane(name, sx, sy, mat, z=0.0, x=0.0, y=0.0):
    bpy.ops.mesh.primitive_plane_add(size=1, location=(x, y, z))
    o = bpy.context.active_object; o.name = name; o.scale = (sx, sy, 1)
    bpy.ops.object.transform_apply(scale=True)
    o.data.materials.append(mat)
    for c in o.users_collection: c.objects.unlink(o)
    world.objects.link(o)
    return o

plane('Sol', 120, 120, ground_mat('Herbe', 'leafy_grass', 40))
plane('Allee', 3.2, 20, ground_mat('Terre', 'forest_ground_04', 4), z=0.01, y=-6)
plane('Place', 11, 4.5, bpy.data.materials['Terre'], z=0.011, y=3.6)

# ---------- Modèles Poly Haven ----------
V = {n: load(n, d, variants=True) for n, d in [
    ('shrub_03', 0.5), ('fern_02', None), ('flower_gazania', 0.35), ('shrub_sorrel_01', 0.5), ('fir_sapling', 0.08)]}
P = {n: load(n, d) for n, d in [
    ('planter_box_01', None), ('painted_wooden_bench', None),
    ('watering_can_metal_01', 0.6), ('wooden_bucket_01', 0.6), ('wooden_crate_01', 0.6),
    ('barrel_03', None), ('rock_09', None), ('tree_stump_01', 0.15), ('street_lamp_02', None),
    ('potted_plant_04', None)]}

# Les 4 bacs de l'énigme (régression linéaire) : y = 4, x = -3.6 .. 3.6
for i in range(4):
    x = -3.6 + i * 2.4
    put(P['planter_box_01'], f'Bac_{i+1}', x, 4.2)
    pl = put(V['fern_02'][0], f'Plante_{i+1}', x, 4.2, rz=i * 1.3, z=0.36)
    for k in range(i + 1 if i < 3 else 0):  # seaux d'eau devant chaque bac : 1, 2, 3, (vide)
        put(P['wooden_bucket_01'], f'Seau_{i+1}_{k+1}', x - 0.35 + k * 0.35, 3.45, rz=k, s=0.8)
put(P['wooden_crate_01'], 'Caisse', 5.6, 4.0, rz=0.3)
put(P['watering_can_metal_01'], 'Arrosoir', 5.6, 4.0, rz=-0.6, z=0.39)
put(P['painted_wooden_bench'], 'Banc', -6.4, 1.0, rz=math.radians(-90))
put(P['barrel_03'], 'Tonneau', 6.6, 5.4)
put(P['barrel_03'], 'Tonneau2', 7.3, 4.9, rz=1.0)
put(P['tree_stump_01'], 'Souche', -7.5, -6, rz=0.4, s=1.2)
put(P['street_lamp_02'], 'Lampadaire', 2.4, -1.2, rz=math.pi)
put(P['street_lamp_02'], 'Lampadaire2', -2.4, -10, rz=0)
put(P['potted_plant_04'], 'Pot', -5.4, 4.6, s=2.5)

# Bordures végétales et décor éparpillé
def scatter(protos, n, rmin, rmax, smin, smax, keep_out):
    for i in range(n):
        proto = protos[i % len(protos)] if isinstance(protos, list) else protos
        for _ in range(40):
            a = random.random() * 6.283; r = rmin + random.random() * (rmax - rmin)
            x, y = math.cos(a) * r, math.sin(a) * r
            if not keep_out(x, y): break
        put(proto, f'Deco_{proto.name[6:]}_{i}', x, y, rz=random.random() * 6.28, s=random.uniform(smin, smax))

def busy(x, y):  # garde dégagés l'allée et la place
    return (abs(x) < 2.6 and y < 1.5) or (abs(x) < 8 and 1 < y < 7)

scatter(V['fern_02'], 60, 4, 20, 1.2, 2.4, busy)
scatter(V['flower_gazania'], 70, 3, 18, 1.2, 2.0, busy)
scatter(V['fir_sapling'], 40, 14, 26, 3.5, 6.0, busy)
scatter(V['shrub_03'], 10, 7, 14, 2.0, 3.0, busy)
scatter(P['rock_09'], 16, 5, 19, 3, 7, busy)

# ---------- Textures plus légères pour le web (512 px) ----------
for img in bpy.data.images:
    if img.size[0] > 512:
        img.scale(512, 512)

# Seule la collection « Jardin » est exportée
lib.hide_render = True
bpy.context.view_layer.layer_collection.children['Bibliotheque'].exclude = True
bpy.ops.export_scene.gltf(filepath=OUT, export_format='GLB', use_visible=True,
                          export_image_format='JPEG', export_jpeg_quality=82,
                          export_apply=True, export_yup=True)
print('EXPORT_OK', OUT, os.path.getsize(OUT))
