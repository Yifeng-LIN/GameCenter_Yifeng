# Blender (headless) : anime le modèle Microduck (pièces rigides) et exporte 3 animations glTF :
# « Repos », « Marche », « Joie ».  Usage : blender -b --python animate_duck.py -- microduck.glb duck.glb
import bpy, sys, math

argv = sys.argv[sys.argv.index('--') + 1:]
SRC, OUT = argv
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=SRC)
sc = bpy.context.scene
sc.render.fps = 24
O = bpy.data.objects
for o in O:
    o.rotation_mode = 'XYZ'
REST = {o.name: (o.location.copy(), o.rotation_euler.copy()) for o in O}
PARTS = ['Body', 'Hip_L', 'Hip_R', 'Thigh_L', 'Thigh_R', 'Shin_L', 'Shin_R', 'Foot_L', 'Foot_R',
         'Neck', 'HeadYaw', 'Head', 'Jaw']

def clip(name, frames, pose):
    """pose(t ∈ [0,1)) -> {objet: (dx,dy,dz, rx,ry,rz)} ; crée une piste NLA par objet."""
    for pname in PARTS:
        o = O[pname]
        o.animation_data_create()
        act = bpy.data.actions.new(f'{name}_{pname}')
        o.animation_data.action = act
        for f in range(frames + 1):
            t = (f % frames) / frames
            d = pose(t).get(pname, (0, 0, 0, 0, 0, 0))
            l0, r0 = REST[pname]
            o.location = (l0.x + d[0], l0.y + d[1], l0.z + d[2])
            o.rotation_euler = (r0.x + d[3], r0.y + d[4], r0.z + d[5])
            o.keyframe_insert('location', frame=f + 1)
            o.keyframe_insert('rotation_euler', frame=f + 1)
        tr = o.animation_data.nla_tracks.new(); tr.name = name
        tr.strips.new(name, 1, act)
        o.animation_data.action = None

S = math.sin; C = math.cos; TAU = 2 * math.pi

def walk(t):
    a = TAU * t
    sw = 0.5 * S(a)                      # balancement des cuisses
    kneeL = -0.7 * max(0.0, S(a + 1.3))   # le genou plie quand la jambe revient vers l'avant
    kneeR = -0.7 * max(0.0, S(a + math.pi + 1.3))
    bob = 0.06 * abs(S(a))
    return {
        'Body': (0, 0, bob, 0.05, 0.08 * S(a), 0),
        'Thigh_L': (0, 0, 0, sw, 0, 0), 'Thigh_R': (0, 0, 0, -sw, 0, 0),
        'Shin_L': (0, 0, 0, kneeL, 0, 0), 'Shin_R': (0, 0, 0, kneeR, 0, 0),
        'Foot_L': (0, 0, 0, -sw * 0.5 - kneeL * 0.6, 0, 0), 'Foot_R': (0, 0, 0, sw * 0.5 - kneeR * 0.6, 0, 0),
        'Neck': (0, 0, 0, -0.06 + 0.05 * S(2 * a), 0, 0),
        'HeadYaw': (0, 0, 0, 0, 0, 0.12 * S(a)),
        'Head': (0, 0, 0, 0.06 * S(2 * a + 1), -0.06 * S(a), 0),
    }

def idle(t):
    a = TAU * t
    return {
        'Body': (0, 0, 0.015 * S(a), 0, 0, 0),
        'Neck': (0, 0, 0, 0.04 * S(a), 0, 0),
        'HeadYaw': (0, 0, 0, 0, 0, 0.45 * S(a) * max(0, S(a + 0.5))),   # regarde autour
        'Head': (0, 0, 0, 0.08 * S(2 * a), 0.1 * S(a + 2), 0),
        'Jaw': (0, 0, 0, -0.12 * max(0, S(4 * a)) ** 4, 0, 0),           # petit « coin »
    }

def joy(t):
    a = TAU * t
    h = max(0.0, S(a)) * 0.45            # saut
    crouch = 0.35 * max(0.0, -S(a))
    return {
        'Body': (0, 0, h - crouch * 0.25, 0, 0, 0),
        'Thigh_L': (0, 0, 0, crouch, 0, 0), 'Thigh_R': (0, 0, 0, crouch, 0, 0),
        'Shin_L': (0, 0, 0, -crouch * 2, 0, 0), 'Shin_R': (0, 0, 0, -crouch * 2, 0, 0),
        'Foot_L': (0, 0, 0, crouch, 0, 0), 'Foot_R': (0, 0, 0, crouch, 0, 0),
        'Neck': (0, 0, 0, -0.2 * max(0.0, S(a)), 0, 0),
        'Head': (0, 0, 0, -0.25 * max(0.0, S(a)), 0, 0),
        'Jaw': (0, 0, 0, -0.5 * max(0.0, S(a)), 0, 0),
        'HeadYaw': (0, 0, 0, 0, 0, 0.3 * S(2 * a)),
    }

clip('Repos', 72, idle)
clip('Marche', 20, walk)
clip('Joie', 24, joy)

bpy.ops.export_scene.gltf(filepath=OUT, export_format='GLB', export_animation_mode='NLA_TRACKS',
                          export_force_sampling=True, export_yup=True)
print('EXPORT_OK', OUT)
