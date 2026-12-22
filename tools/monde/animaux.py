"""Les habitants : chaque animal est sculpté (sculpture.py) selon l’anatomie de son espèce, puis habillé.
python3 tools/monde/animaux.py game/assets/monde            → habitants_ville / _foret / _mer.glb
python3 tools/monde/animaux.py essai.glb cow cat           → quelques-uns seulement
Nœuds : <nom> > corps, tete > paup (paupières), brasG, brasD, queue. Matières : poil, peau, tissu, verni."""
import sys, math, os
from concurrent.futures import ProcessPoolExecutor
from sculpture import *

NOIR, OS, OR, ROSE = 0x241c1a, 0xf1e6cc, 0xf2b632, 0xf2a0a8
def mel(a, b, t):
    f = lambda k: int(((a >> k) & 255) * (1 - t) + ((b >> k) & 255) * t) << k; return f(16) | f(8) | f(0)
fonce = lambda c, t=.35: mel(c, 0x1a1210, t)
clair = lambda c, t=.35: mel(c, 0xffffff, t)

K = {}
def bete(noms, **k):
    for n in noms.split(): K[n] = {**K.get(k.get('de', ''), {}), **k}
# t = famille de tête, c = pelage, m = clair (museau, ventre), v = vêtement, vc = sa couleur, h = chapeau, s = taille
bete('cow', t='vache', c=0xf7f1e8, m=0xf2b3a8, v='salopette', vc=0x3f73b8, h='paille', cornes=0xe8d8b4, taches=0x3b322e, sabots=0x4a3d36, q='vache')
bete('rabbit', t='lapin', c=0xe9dfe6, m=0xffffff, v='tablier', vc=0xd9789f, vc2=0x8f7fb8, lunettes=0x8a5a2b, q='pompon')
bete('rabbit2', t='lapin', c=0xc9ae92, m=0xfaf3ea, v='salopette', vc=0x5f9a3c, h='paille', q='pompon')
bete('cat', t='chat', c=0xeea257, m=0xfff1df, v='tablier', vc=0xe85c80, vc2=0xffffff, h='noeud', raies=0xc8702c, q='long', oeil=0x5fae4a)
bete('lynx', t='chat', c=0xd0a06a, m=0xfaeedb, v='veste', vc=0x3f8f4a, taches=0x6b4a34, touffes=1, q='court', oeil=0xd9a52a)
bete('bear', t='ours', c=0x8f6140, m=0xdcb893, v='fluo', vc=0xf5762a, h='casquette', hc=0xf5762a)
bete('bear2', t='ours', c=0x6d4a33, m=0xd6b48f, v='pompier', vc=0xb8272c, h='pompier', hc=0xc9302f)
bete('bear3', t='ours', c=0x84583a, m=0xdcb893, v='tablier', vc=0xf7f2e6, vc2=0xd8a43a, h='paille')
bete('bear4', t='ours', c=0x54382b, m=0xc9a583, v='fluo', vc=0xf0a020, h='chantier', hc=0xf6c21c, barbe=0x3e2a20)
bete('panda', t='ours', c=0xfaf7f2, m=0xffffff, yeuxnoirs=0x23252b, oreilles=0x23252b, membres=0x23252b, v='blouse', vc=0xf7f9fb, stetho=1)
bete('goose', t='oie', c=0xfaf8f4, m=0xf4902e, v='echarpe', vc=0x5b4bc4, pattes=0xf08a2a, q='plumes', chaine=1)
bete('gull', t='mouette', c=0xfaf9f6, m=0xf4a72a, dos=0x9aa8b4, v='pull', vc=0x27548f, vc2=0xf3f0e6, h='casquette', hc=0x2b6cb8, pattes=0xf0a030, q='plumes')
bete('pelican', t='pelican', c=0xf4f0ea, m=0xf59a35, v='veste', vc=0x20365f, h='marin', pattes=0xf0943a, q='plumes')
bete('penguin', t='manchot', c=0x27303a, m=0xfbfaf6, v='echarpe', vc=0x2ea3dc, vc2=0xffffff, pattes=0xf0983a, jaune=0xf6b93a, q='court')
bete('fox', t='renard', c=0xe6702a, m=0xfff4e8, v='veste', vc=0x2f62ad, h='casquette', hc=0x2f62ad, q='touffu', noirs=1, sac=0x8a5a34)
bete('fox2', t='renard', c=0xd95c22, m=0xfff4e8, v='pompier', vc=0x2f3b52, h='pompier', hc=0xc9302f, q='touffu', noirs=1)
bete('wolf', t='renard', c=0x82909c, m=0xeef0ef, v='gilet', vc=0x6b4a38, echarpe=0xb8332f, q='touffu', oeil=0xe0a92e)
bete('goat', t='cerf', c=0xf1ebdf, m=0xfaf5ec, v='salopette', vc=0x6f9a3a, h='paille', cornes=0xa89478, arque=1, barbe=0xfaf5ec, sabots=0x54483e, q='court')
bete('deer', t='cerf', c=0xb67a48, m=0xf4e3cd, v='pompier', vc=0xcf3a34, bois=0x84603c, sabots=0x3a2c24, q='court', harnais=1)
bete('deer2', t='cerf', c=0x9c6c42, m=0xeadac4, v='gilet', vc=0x4a7a38, bois=0x7a5836, h='paille', barbe=0xe8dcc8, lunettes=0x3a2f2a, sabots=0x3a2c24, q='court')
bete('deer3', t='cerf', c=0x96643a, m=0xeadac4, v='costume', vc=0x5c3a86, bois=0x7a5836, barbe=0xe8dcc8, sabots=0x3a2c24, q='court')
bete('doe', t='cerf', c=0xc48a57, m=0xf6e8d4, v='blouse', vc=0xf4f7f6, vd=0x1f8f80, lunettes=0x7a3e8a, cils=1, sabots=0x3a2c24, q='court', faon=1)
bete('giraffe', t='cerf', c=0xf0bd5e, m=0xf9e3b6, v='blouse', vc=0xf7f9fb, stetho=1, cou=.95, ossicones=0x6a4326, taches=0xa8652c, sabots=0x5a4030, q='vache')
bete('squirrel', t='rongeur', c=0xbd6630, m=0xf8dfc4, v='veste', vc=0x2f7a3c, h='casquette', hc=0x2f7a3c, pointes=1, dents=1, q='panache', s=.92)
bete('squirrel2', t='rongeur', c=0xa3531f, m=0xf8dfc4, v='blouse', vc=0xf4f7f6, vd=0x7c3a9a, lunettes=0x2b2b33, pointes=1, dents=1, q='panache', s=.92)
bete('raccoon', t='rongeur', c=0x888e95, m=0xf1f1ee, v='fluo', vc=0xf07f22, h='casquette', hc=0x2f7fc4, masque=0x2a2e35, q='anneaux')
bete('badger', t='rongeur', c=0x8b8f92, m=0xfaf9f4, v='costume', vc=0x27548f, h='hautdeforme', bandes=0x23272c, q='court')
bete('beaver', t='rongeur', c=0x7f5134, m=0xc9a684, v='fluo', vc=0xf5842a, h='chantier', hc=0xf6c21c, dents=2, q='plate')
bete('beaver2', t='rongeur', c=0x6e452c, m=0xc9a684, v='salopette', vc=0x2f7fc4, h='chantier', hc=0xffffff, dents=2, q='plate')
bete('marmot', t='rongeur', c=0xa98253, m=0xecd9be, v='veste', vc=0xe06a1c, h='casquette', hc=0xc93230, dents=1, q='court')
bete('hedgehog', t='rongeur', c=0xd6b998, m=0xf5e8d8, v='gilet', vc=0x4d8230, piquants=0x54402f, h='casquette', hc=0x3b6a2a, s=.92)
bete('otter', t='rongeur', c=0x74503b, m=0xe0cdb8, v='pull', vc=0x139fb0, vc2=0xf3f0e6, large=1, moustaches=1, q='loutre')
bete('mole', t='rongeur', c=0x45414b, m=0xf2aeb6, v='blouse', vc=0xf4f7f6, taupe=1, lunettes=0x2b2b33, mains=0xf2aeb6, q='court', s=.9)
bete('pig', t='cochon', c=0xf6b0b6, m=0xf08f9e, v='costume', vc=0xc42f33, h='hautdeforme', sabots=0x9a5f62, q='tirebouchon', peau=1)
bete('boar', t='cochon', c=0x5e4334, m=0x9a7660, v='gilet', vc=0x3d7a3a, h='casquette', hc=0x7a5636, defenses=1, crete=0x35251d, sabots=0x33261f, q='court')
bete('koala', t='koala', c=0x959ea4, m=0xe6eaec, v='cape', vc=0x5a2a96, h='magie')
bete('lion', t='chat', c=0xe9ab46, m=0xffecc8, v='fluo', vc=0x2b6cb8, crin=0x9c4f1c, h='chantier', hc=0xf6c21c, q='lion', gros=1, oeil=0xb87a1e)
bete('owl', t='hibou', c=0xa17a58, m=0xf3e6d2, v='blouse', vc=0xf7f9fb, vd=0x2f62ad, lunettes=0x3a2f2a, pattes=0xe0a848, q='plumes')
bete('owl2', t='hibou', c=0x7c5c4a, m=0xf3e6d2, v='gilet', vc=0x1b8578, pattes=0xe0a848, q='plumes', appareil=1)
bete('owl3', t='hibou', c=0x958074, m=0xf3e6d2, v='costume', vc=0x5a4032, lunettes=0x8a5a2b, pattes=0xe0a848, q='plumes')
bete('elephant', t='elephant', c=0x98a3b3, m=0xe0b8b8, v='costume', vc=0x4a3480, h='hautdeforme', chaine=1, s=1.12, w=1.12, peau=1, q='vache')
bete('seal', t='phoque', c=0x8fa5b9, m=0xe8eff4, v='veste', vc=0x20365f, h='marin', points=0x6c8296)
bete('seal2', t='phoque', c=0x7c93a9, m=0xe8eff4, v='cire', vc=0xf5c22a, h='cire', hc=0xf5c22a)
bete('seal3', t='phoque', c=0x66788a, m=0xe6ebee, v='cire', vc=0xf0b41f, h='marin', barbe=0xeef0f0, points=0x4e5e6e)
bete('sealion', t='phoque', c=0x7d5b48, m=0xd0b7a2, v='gilet', vc=0x3d9140, h='paille', long=1, petites=1)
bete('walrus', t='phoque', c=0x9a7663, m=0xdcc6b4, v='pull', vc=0xd2342f, vc2=0xffffff, h='bonnet', hc=0xf2c531, morse=1, w=1.1)
bete('dolphin', t='dauphin', c=0x6b9dc6, m=0xf0f5f8, v='gilet', vc=0xf06a35, h='casquette', hc=0x1a6aa8)
bete('dolphin2', t='dauphin', c=0x86a8c8, m=0xf0f5f8, v='echarpe', vc=0x9a3fae, vc2=0xffffff, cils=1)
bete('whale', t='baleine', c=0x2f5a94, m=0xeaf2f6, v='cire', vc=0xf5c22a, h='marin', w=1.12, s=1.08)
bete('grouper', t='poisson', c=0x8a6a4e, m=0xe3d0b2, v='tablier', vc=0x23a090, vc2=0xffffff, h='paille', taches=0x5a4230, nageoire=0xc88a4a)
bete('herring', t='poisson', c=0x9fb4c4, m=0xf2f5f6, v='costume', vc=0x27357c, h='hautdeforme', nageoire=0x6f8ea8, dos=0x3f6c94)
bete('shrimp', t='crevette', c=0xf5877c, m=0xffd2c8, v='gilet', vc=0xf2c531, h='casquette', hc=0xe8542a, raies=0xe0584e, s=.95)
bete('turtle', t='tortue', c=0x93bd63, m=0xe2ebbf, v='blouse', vc=0xf7f9fb, lunettes=0x3a2f2a, carapace=0x5d7234, q='court')
bete('turtle2', t='tortue', c=0x6fa63e, m=0xe2ebbf, v='echarpe', vc=0x2ea3dc, vc2=0xffffff, carapace=0x7a5a38, q='court')
bete('octopus', t='poulpe', c=0xa855b8, m=0xeec3ee, v='rien', h='chantier', hc=0xf6c21c)
bete('octopus2', t='poulpe', c=0xe05c7e, m=0xffcfda, v='rien', lunettes=0x2b2b33, echarpe=0x1b84cc)
bete('crab', t='crabe', c=0xe0483f, m=0xffc9b8, v='blouse', vc=0xf7f9fb)
bete('crab2', t='crabe', c=0xf0692f, m=0xffd6b8, v='blouse', vc=0xf7f9fb, vd=0x2b6cb8, lunettes=0x2b2b33)
bete('starfish', t='etoile', c=0xf58254, m=0xffd9bd, v='blouse', vc=0xf7f9fb, lunettes=0x2b6cb8)
bete('bee', t='abeille', c=0xf6b71e, m=0xffedb4, v='rien', lunettes=0x2b2b33, s=.88)

MARINS = {'phoque', 'dauphin', 'baleine', 'poisson', 'crevette'}
OISEAUX = {'oie', 'mouette', 'pelican', 'manchot', 'hibou'}

class Bete:
    def __init__(s, nom):
        s.n, s.L = nom, K[nom]; s.P = {k: {} for k in ('corps', 'tete', 'paup', 'bras', 'queue')}
        L = s.L; t = L['t']; s.c, s.m = L['c'], L['m']; s.w = L.get('w', 1); s.lisse = t in MARINS or L.get('peau') or t in ('tortue', 'poulpe', 'crabe', 'etoile'); s.fur = 'peau' if s.lisse else 'poil'
        s.hy = 2.5 + (L.get('cou', 0) or (.42 if t == 'oie' else .12 if t == 'cerf' else 0)); s.F = {k: [] for k in s.P}
    def met(s, ou, mat, *ms):
        for m in ms:
            if m is not None: s.P[ou].setdefault(mat, []).append(m)
    # ---------- corps ----------
    def corps(s):
        L, c, m, w, t = s.L, s.c, s.m, s.w, s.L['t']; F = Forme(s.fur, .04, .34); mb = L.get('membres', c); vb = Forme('verni', .03, .4)
        F.add(ell((0, 1.05, 0), (.8 * w, .78, .72 * w)), c).add(ell((0, 1.66, -.02), (.58 * w, .56, .5)), c, .25)
        if L.get('cou'): F.add(cap((0, 1.9, -.02), (0, s.hy - .3, .02), .34, .27), c, .2)
        elif t == 'oie': F.add(cap((0, 1.95, -.02), (0, s.hy - .1, .02), .32, .27), c, .2)
        else: F.add(ell((0, 2.02, 0), (.44, .3, .42)), c, .15)
        if t in MARINS:   # pas de jambes : le corps se pose sur la queue
            F.ops = []; F.add(ell((0, 1.22, .02), (.76 * w, .9, .7 * w)), c).add(ell((0, 1.72, -.02), (.6 * w, .52, .54)), c, .2)
            if t == 'crevette':
                F.add(chain([(0, .7, .05), (0, .3, -.35), (0, .22, -.9), (0, .5, -1.3)], [.5, .4, .3, .18], .05), c, .1)
                for a in (-.5, 0, .5): F.add(cap((0, .5, -1.3), (math.sin(a) * .5, .95, -1.62), .13, .1, (1, 1, .5)), c, .05)
                for i in range(5): F.paint(tore((0, .42 + i * .3, -.1), .74, .03, 1, 1), L['raies'], .05)
                for i in range(3): F.add(sym(cap((.3, .45, .2 - i * .25), (.5, .02, .3 - i * .3), .1, .06)), L['raies'], .04)
            else:
                F.add(chain([(0, .7, 0), (0, .36, -.12), (0, .2, -.6), (0, .22, -1.0)], [.6, .44, .28, .17], .08), c, .15)
                if t == 'phoque': F.add(sym(cap((.08, .2, -.95), (.52, .1, -1.42), .15, .13, (1, .45, 1))), c, .06)
                elif t == 'poisson': F.add(cap((0, .25, -1.05), (0, .95, -1.55), .17, .16, (.35, 1, 1)), L['nageoire'], .06).add(cap((0, .2, -1.05), (0, .1, -1.6), .15, .1, (.35, 1, 1)), L['nageoire'], .06)
                else: F.add(sym(cap((.05, .2, -1.0), (.72, .26, -1.36), .19, .08, (1, .4, 1))), c, .07)
            F.cut(lambda P: P[:, 1], .05)
        elif t == 'poulpe':
            F.ops = []; F.add(ell((0, 1.45, 0), (.62, .8, .56)), c).add(ell((0, .8, 0), (.72, .5, .68)), c, .2); V = Forme('peau', .03, .5)
            for i in range(8):
                a = (i + .5) / 8 * 2 * math.pi; q = 1 if i % 2 else -1; d = lambda r, y, o=0: (math.sin(a + o * q) * r, y, math.cos(a + o * q) * r)
                p = [d(.42, .75), d(.78, .32), d(1.08, .13, .1), d(1.36, .12, .28), d(1.5, .26, .46), d(1.4, .42, .54)]; F.add(chain(p, [.27, .22, .17, .13, .09, .05], .03), c, .1)
                for k in range(5): u = .74 + k * .15; F.paint(ell(d(u, .02 + max(0, .3 - k * .16), .03 * k * k * .5), .07), m, .03)
        elif t == 'crabe':
            F.add(sym(cap((.36, .55, 0), (.42, .12, .1), .2, .13)), c, .1)
            for i in range(3): z = .2 - i * .3; F.add(sym(chain([(.6, .95 - i * .1, z), (1.12, 1.0 - i * .12, z * 1.8), (1.36, .06, z * 2.4)], [.13, .11, .035], .02)), c, .05)
        elif t in OISEAUX:
            F.cut(lambda P: P[:, 1] - .28, .2); p = L['pattes']
            for x in (-.3, .3):
                vb.add(cap((x, .5, 0), (x * 1.1, .12, .02), .1, .085), p, .03)
                for a in (-.42, 0, .42): vb.add(cap((x * 1.1, .07, .02), (x * 1.1 + math.sin(a) * .5, .055, .02 + math.cos(a) * .5), .075, .05), p, .05)
                vb.add(cap((x * 1.1, .07, 0), (x * 1.1, .05, -.2), .07, .04), p, .03)
                if t != 'hibou': vb.add(cap((x * 1.1, .04, .1), (x * 1.1, .035, .36), .16, .22, (1, .16, 1)), p, .03)
            vb.cut(lambda P: P[:, 1], .01)
        else:
            F.add(sym(cap((.36 * w, .75, .0), (.4 * w, .22, .02), .31, .23)), mb, .14, .04)
            sab = L.get('sabots')
            if sab:
                F.add(sym(cap((.4 * w, .2, .06), (.4 * w, .12, .18), .24, .22)), sab, .05, .012).cut(sym(box((.4 * w, .1, .42), (.02, .2, .14), .01)), .02).cut(lambda P: P[:, 1], .02)
            else:
                F.add(sym(ell((.42 * w, .15, .16), (.27, .19, .4))), mb, .08)
                for i in (-1, 0, 1): F.add(sym(ell((.42 * w + i * .15, .12, .46 - abs(i) * .05), (.1, .11, .13))), mb, .04)
                F.cut(lambda P: P[:, 1], .02)
        # ventre clair, dos plus foncé
        if t != 'poulpe':
            be = c if t in ('vache',) else m
            if t == 'hibou' or t in ('oie', 'pelican', 'vache', 'abeille'): be = clair(c, .5) if t == 'hibou' else None
            if t == 'manchot': F.paint(ell((0, 1.15, .62), (.62, .95, .62)), m, .05)
            elif be: F.paint(ell((0, 1.12, .7), (.56 * w, .82, .5)), be, .12, .95 if not L.get('sabots') else .8)
        if t == 'hibou':
            for r in range(5):
                for i in range(-3, 4): F.paint(ell(((i + (r % 2) * .5) * .19, .62 + r * .22, .62), (.05, .08, .4)), fonce(c, .1), .03, .8)
        if L.get('taches'): s.taches(F, L['taches'], 1.05, .8 * w, 11 if L.get('cou') else 6, L.get('cou'))
        if L.get('points'): s.points(F, L['points'])
        if L.get('dos'): F.paint(ell((0, 1.4, -.75), (.8, 1.0, .62)), L['dos'], .08)
        if t == 'abeille':
            F.add(ell((0, 1.0, -.1), (.84, .74, .8)), c, .1)
            for i, y in enumerate((.42, .82, 1.22)): F.paint(lambda P, y=y: np.abs(P[:, 1] - y - .05 * P[:, 2]) - .1, 0x33261c, .03)
            F.add(ell((0, 1.72, 0), (.62, .36, .55)), m, .12, .05).add(cap((0, .75, -.75), (0, .62, -1.08), .16, .01), 0x33261c, .08, .02)
        if L.get('carapace'):
            k = L['carapace']; C = Forme('peau', .04, .4); C.add(ell((0, 1.2, -.36), (.92, .98, .62)), k).add(tore((0, 1.2, -.34), .9, .1, 1, 1.06, math.pi / 2), clair(k, .35), .05, .02).cut(lambda P: -.2 - P[:, 2], .06)
            def ec(P, C_):
                x, y = P[:, 0], P[:, 1] - 1.2; q = .36; r_ = np.round(y / (q * .87)); u = x / q - .5 * (np.abs(r_) % 2); e = np.maximum(np.abs(u - np.round(u)), np.abs(y / (q * .87) - r_)); n = np.hypot(x / .84, y / .92) > .92
                f = np.where(n, 1, 1 - .5 * ss(.36, .47, e))[:, None]; return C_ * f
            C.post.append(ec); s.F['corps'].append(C)
        if L.get('piquants'):
            q = L['piquants']; F.add(ell((0, 1.3, -.32), (.84, .92, .6)), q, .1, .03); g = np.random.default_rng(4); ms = []
            for i in range(170):
                u, a = g.uniform(-.75, 1.05), g.uniform(-1.25, 1.25); n = A(math.sin(a) * math.cos(u), math.sin(u), -math.cos(a) * math.cos(u)); p = A(0, 1.3, -.3) + n * A(.8, .9, .58); d = n * .8 + A(0, .15, -.3); d /= np.linalg.norm(d)
                ms.append(fil([p, p + d * .16, p + d * .34], [.045, .035, .003], mel(q, 0xe8d6bc, g.uniform(0, .55)), 4))
            s.met('corps', 'peau', *ms)
        if L.get('taches') or L.get('raies') or L.get('points'): F.keep = .8
        s.dc = F.d; s.F['corps'].insert(0, F)
        if vb.ops: s.F['corps'].append(vb)
        if t in ('dauphin', 'baleine'): F.add(cap((0, 1.65, -.5), (0, 1.75, -1.12), .3, .05, (.3, 1, 1)), c, .1)
        if t == 'poisson':
            F.add(cap((0, 1.9, -.45), (0, 1.0, -.95), .22, .12, (.25, 1, 1)), L['nageoire'], .06)
        if t == 'abeille':
            for x in (-1, 1):
                for dy, l in ((.25, 1.0), (-.18, .72)):
                    W = Forme('aile', .03, .3); W.add(cap((x * .2, 1.5 + dy * .3, -.55), (x * (.3 + l), 1.75 + dy * 1.6, -.95), .1, .3 * l, (1, 1, .16)), 0xdff0f7); s.F['corps'].append(W)
    def taches(s, F, col, y, r, n, cou=None, tete=False):
        g = np.random.default_rng(len(s.n) + (9 if tete else 2))
        for i in range(n * 3 if cou else n):
            a = i * 2.4; yy = g.uniform(-.75, .8) * (r if not tete else .7) + y
            if cou and not tete: yy = g.uniform(.5, s.hy - .3)
            rr = r * .92 if not (cou and yy > 2) else .3; q = g.uniform(.1, .17) if (cou or s.L['t'] == 'chat') else g.uniform(.2, .34); q *= .7 if tete and not cou else 1
            F.paint(ell((math.sin(a) * rr, yy, math.cos(a) * rr), (q * g.uniform(.9, 1.4), q * g.uniform(.8, 1.2), q * 1.5), 0, a, g.uniform(-1, 1)), col, .025)
    def points(s, F, col, y=1.2, r=.75, n=26):
        g = np.random.default_rng(3)
        for i in range(n): a = 1.4 + g.uniform(0, 3.5); q = g.uniform(.03, .08); F.paint(ell((math.sin(a) * r, y + g.uniform(-.6, .7) * r / .75, math.cos(a) * r), (q, q, .3), 0, a), col, .02)
    # ---------- habits ----------
    def habits(s):
        L, d, w = s.L, s.dc, s.w; v = L['v']; vc = L.get('vc', 0); mar = L['t'] in MARINS; bas = .62 if mar else .4; T = lambda r=.03, k=.36: Forme('tissu', r, k)
        X, Y, Z = (lambda P: P[:, 0]), (lambda P: P[:, 1]), (lambda P: P[:, 2]); s.manche = None
        def pli(P): return .012 * np.sin(P[:, 1] * 17 + 2 * np.sin(P[:, 0] * 5 + P[:, 2] * 3)) * ss(.25, .8, np.abs(P[:, 0]))
        def coque(e, *cuts, k=.035, plis=True):
            def f(P):
                q = d(P) - e - (pli(P) if plis else 0)
                for c in cuts: q = smax(q, c(P), k)
                return q
            return f
        under = lambda y: (lambda P: Y(P) - y); over = lambda y: (lambda P: y - Y(P)); trou = lambda r=.27: (lambda P: r - np.linalg.norm(np.column_stack([np.abs(X(P)) - .62 * w, (Y(P) - 1.66) * .85, Z(P)]), axis=1))
        perce = lambda P: -trou()(P)
        def bouton(x, y, r=.05, col=OR, e=.06):
            p, n = surface(lambda P: d(P) - e, x, y); s.met('corps', 'verni', pose(tours([(0, .03, col), (r * .6, .028, col), (r * .92, .018, col), (r, 0, col), (r * .9, -.03, col)], 12), p, n))
        def poche(F, x, y, a, b, col, e=.085): F.add(coque(e, lambda P: np.abs(X(P) - x) - a, lambda P: np.abs(Y(P) - y) - b, lambda P: -Z(P), k=.02, plis=False), col, .008, .004)
        def badge(x, y, col, e=.075): p, n = surface(lambda P: d(P) - e, x, y); s.met('corps', 'verni', place(pose(tours([(0, .02, col), (.075, .018, col), (.09, 0, col)], 5), (0, 0, 0), n), p))
        haut = 2.0 if not L.get('cou') else 2.0
        F = T(); s.F['corps'].append(F)
        if v == 'salopette':
            F.add(coque(.05, under(1.14), over(.36), k=.03), vc)
            F.add(coque(.062, under(1.72), over(1.0), lambda P: np.abs(X(P)) - .4 * w + .12 * (Y(P) - 1.1), lambda P: .1 - Z(P)), vc, .02)
            F.add(coque(.066, over(1.1), lambda P: np.abs(np.abs(X(P)) - .3 - .12 * (Z(P) < 0) * 0) - .065, under(2.1), lambda P: np.where(Z(P) > 0, 1.6 - Y(P), -1.), k=.02), vc, .01)
            F.add(coque(.075, lambda P: np.abs(Y(P) - 1.1) - .05, k=.02, plis=False), fonce(vc, .2), .01, .004); F.add(coque(.08, lambda P: np.abs(Y(P) - .42) - .06, k=.03, plis=False), clair(vc, .25), .01, .004)
            poche(F, 0, 1.4, .2, .14, fonce(vc, .12))
            for x in (-.3, .3): bouton(x, 1.64)
            S = T(); S.add(coque(.03, over(.95), under(2.04), k=.03), L.get('chemise', 0xe9dcc4)); 
            s.F['corps'].append(S); s.manche = ('courte', L.get('chemise', 0xe9dcc4))
        elif v in ('blouse', 'costume'):
            y0 = (.5 if not mar else .75) if v == 'blouse' else .86; ouv = 1.3
            col2 = L.get('vd', 0xdfe9ee if v == 'blouse' else 0xfaf8f2); vv = lambda P: .3 * ss(ouv, 2.0, Y(P))
            S = T(.036, .3); S.add(coque(.03, over(.95), under(2.05), lambda P: -Z(P), lambda P: np.abs(X(P)) - .42, k=.03), col2); s.F['corps'].append(S)
            F.add(coque(.06, over(y0), under(haut + .03)), vc).cut(lambda P: np.maximum(np.abs(X(P)) - .012 - vv(P), -Z(P)), .03)
            F.add(coque(.098, over(1.28), under(1.99), lambda P: np.abs(np.abs(X(P)) - vv(P) - .1) - .1 * ss(1.25, 1.6, Y(P)) - .01, lambda P: -Z(P), k=.03, plis=False), fonce(vc, .05) if v == 'blouse' else fonce(vc, .22), .008, .004)
            for y in ([1.18, .92, .68] if v == 'blouse' else [1.2, 1.0]):
                if y > y0: bouton(.09, y, .042, 0xc8d2d8 if v == 'blouse' else OR, .07)
            for x in (-.38, .38): poche(F, x * w, .86 if v == 'blouse' else 1.0, .15, .02 if v == 'costume' else .13, fonce(vc, .1))
            if v == 'blouse': poche(F, .36, 1.42, .11, .09, fonce(vc, .1)); p, n = surface(lambda P: d(P) - .09, .36, 1.5); s.met('corps', 'verni', fil([p + A(-.04, -.04, 0), p + A(-.04, .1, 0)], .016, 0x2b6cb8), fil([p + A(.02, -.04, 0), p + A(.02, .08, 0)], .016, 0xd23b36))
            p, n = surface(lambda P: d(P) - .05, 0, 1.86)
            if v == 'costume' or L.get('noeudpap'):
                N = Forme('tissu', .022, .5); N.add(sym(cap((.03, 1.87, p[2] + .06), (.2, 1.87, p[2] + .05), .035, .1, (1, 1, .6))), 0xc9302f if vc != 0xc42f33 else 0x27357c, .02).add(ell((0, 1.87, p[2] + .08), (.055, .06, .05)), 0x8f1f22, .01); s.F['corps'].append(N)
            s.manche = ('longue', vc)
        elif v in ('veste', 'pompier', 'cire'):
            y0 = .84 if v == 'veste' else .7; F.add(coque(.06, over(y0), under(haut + .02)), vc)
            F.add(coque(.075, over(y0), under(haut), lambda P: np.abs(X(P) - .06) - .07, lambda P: -Z(P), k=.02, plis=False), fonce(vc, .1), .008, .004)
            F.add(tore((0, 2.02, -.02), .44, .085, 1, .95), fonce(vc, .18) if v != 'cire' else vc, .03, .01).cut(lambda P: np.maximum(np.abs(X(P)) - .06 - .5 * np.maximum(Y(P) - 1.95, 0), -Z(P)), .02)
            F.add(coque(.082, lambda P: np.abs(Y(P) - y0 - .06) - .06, k=.02, plis=False), fonce(vc, .2), .01, .004)
            if v == 'veste':
                for y in (1.78, 1.52, 1.26, 1.02): bouton(.06, y, .045, OR, .08)
                for x in (-.4, .4): poche(F, x * w, 1.42, .13, .035, fonce(vc, .18))
                if vc == 0x20365f:
                    F.add(coque(.078, lambda P: np.abs(np.abs(X(P)) - .5 * w) - .12, lambda P: 1.86 - Y(P), k=.02, plis=False), OR, .01, .004)
                    badge(-.36, 1.62, OR)
                else: badge(-.36, 1.64, OR)
            else:
                for y in ((1.0, 1.55) if v == 'pompier' else ()): F.add(coque(.08, lambda P, y=y: np.abs(Y(P) - y) - .075, k=.015, plis=False), 0xf4e04a, .006, .003).add(coque(.088, lambda P, y=y: np.abs(Y(P) - y) - .03, k=.012, plis=False), 0xe8ecec, .004, .002)
                for y in (1.75, 1.3, .92) if v == 'cire' else (1.78, 1.28): bouton(.06, y, .055, 0x2b2b33 if v == 'cire' else OR, .09)
                if v == 'cire':
                    for x in (-.4, .4): poche(F, x * w, 1.05, .16, .13, fonce(vc, .08))
            s.manche = ('longue', vc)
        elif v == 'pull':
            v2 = L.get('vc2', 0xffffff); F.keep = 2.2; F.add(coque(.06, over(.82), under(2.04)), vc).add(tore((0, 2.03, -.02), .42, .1, 1, .95), vc, .04).add(coque(.085, lambda P: np.abs(Y(P) - .88) - .08, k=.04, plis=False), fonce(vc, .12), .02, .004)
            for y in (1.12, 1.36, 1.6, 1.84): F.paint(lambda P, y=y: np.abs(Y(P) - y) - .05, v2, .012)
            s.manche = ('longue', vc, None, v2)
        elif v in ('gilet', 'fluo'):
            F.add(coque(.06, over(.84), under(2.0)), vc).cut(perce, .03).cut(lambda P: np.maximum(np.abs(X(P)) - .05 - .24 * ss(1.1, 2.0, Y(P)), -Z(P)), .03)
            if v == 'fluo':
                for y in (1.02, 1.36): F.add(coque(.072, lambda P, y=y: np.abs(Y(P) - y) - .07, k=.015, plis=False), 0xf2f29a, .006, .003).add(coque(.079, lambda P, y=y: np.abs(Y(P) - y) - .035, k=.01, plis=False), 0xdfe5e6, .004, .002)
                F.cut(lambda P: np.maximum(np.abs(X(P)) - .05 - .24 * ss(1.1, 2.0, Y(P)), -Z(P)), .02).cut(perce, .02)
                F.add(coque(.078, over(1.44), lambda P: np.abs(np.abs(X(P)) - .36) - .05, lambda P: Y(P) - 1.98, k=.012, plis=False), 0xdfe5e6, .004, .002)
            else:
                for x in (-.4, .4): poche(F, x * w, 1.08, .14, .12, fonce(vc, .16)); poche(F, x * w, 1.21, .15, .035, fonce(vc, .28), .1)
                for y in (1.0, 1.24): bouton(.13, y, .04, OR, .07)
            if s.lisse is False and L['t'] not in OISEAUX: S = T(.036, .32); S.add(coque(.03, over(.9), under(2.03), k=.03), L.get('chemise', 0xf2ede0)); s.F['corps'].append(S); s.manche = ('courte', 0xf2ede0)
        elif v == 'tablier':
            v2 = L.get('vc2', 0xffffff)
            S = T(.036, .3); S.add(coque(.035, over(.7), under(2.04)), v2); s.F['corps'].append(S); s.manche = ('courte', v2)
            F.add(coque(.075, over(.46 if not mar else .7), under(1.12), lambda P: .02 - Z(P) - .35 * (np.abs(X(P)) < 2)), vc).add(coque(.075, over(1.0), under(1.72), lambda P: np.abs(X(P)) - .4, lambda P: -Z(P)), vc, .03)
            F.add(coque(.078, over(1.6), under(2.06), lambda P: np.abs(np.abs(X(P)) - .33) - .05, k=.015, plis=False), fonce(vc, .15), .008).add(coque(.09, lambda P: np.abs(Y(P) - 1.12) - .055, k=.02, plis=False), fonce(vc, .15), .008, .004)
            poche(F, 0, .84, .3, .15, clair(vc, .22), .1); F.add(sym(cap((.05, 1.12, -.78 * w), (.28, 1.02, -.86 * w), .03, .09, (1, 1, .5))), fonce(vc, .15), .02)
            for i in range(-4, 5):
                for j in range(9):
                    x, y = (i + (j % 2) * .5) * .17, .56 + j * .125
                    if (y < 1.05 or 1.2 < y < 1.66 and abs(x) < .34) and not (abs(x) < .34 and .66 < y < 1.02) and abs(x) < .66: 
                        p, n = surface(F.d, x, y)
                        if p[2] > .1 and n[2] > .2: s.met('corps', 'tissu', pose(tours([(0, .006, 0xfff6ea), (.034, .004, 0xfff6ea), (.034, -.01, 0xfff6ea)], 9), p, n))
        elif v == 'cape':
            C = lambda P: d(P) - .08 - .2 * ss(1.9, .4, Y(P)) * (1 + .22 * np.sin(np.arctan2(X(P), -Z(P)) * 11)); f = lambda P: smax(smax(np.abs(C(P)) - .03, np.maximum(.3 - Y(P), Y(P) - 2.04), .03), Z(P) - .28 * np.abs(X(P)) - .1, .04)
            F.add(f, vc); F.paint(lambda P: C(P) + .012, 0xd9a0f0, .01); F.add(tore((0, 2.0, 0), .47, .11, 1, .95), fonce(vc, .15), .03, .01); p, n = surface(F.d, 0, 1.98); s.met('corps', 'verni', bille(p, (.09, .09, .05), OR), bille(p + A(0, 0, .04), (.045, .045, .03), 0x37c0e8))
            G = T(.036, .3); G.add(coque(.045, over(.85), under(2.0), trou(.2)), 0x2b2b50).cut(lambda P: np.maximum(np.abs(X(P)) - .03 - .2 * ss(1.2, 2.0, Y(P)), -Z(P)), .03); s.F['corps'].append(G)
            for i in range(9): a = 1.9 + i * .28; y = .7 + (i * 37 % 10) * .11; q = A(math.sin(a), 0, math.cos(a)); r = 1.3; 
        ech = L.get('echarpe') or (vc if v == 'echarpe' else None)
        if ech is not None:
            y = 1.98 if not L['t'] == 'oie' else 2.02; e2 = L.get('vc2', clair(ech, .5)); E = T(.028, 3); E.add(tore((0, y, .0), .45, .15, 1.02, 1.0, .1), ech).add(ell((.2, y - .12, .5), (.15, .15, .12)), ech, .03)
            zf = lambda X_, Y_: float(surface(lambda P: np.minimum(d(P), 9), X_, Y_)[0][2]) + .07
            p = [(.2, y - .15, max(zf(.2, y - .15), .5)), (.26, y - .5, zf(.26, y - .5)), (.3, y - .86, zf(.3, y - .86))]; E.add(chain(p, [.13, .15, .16], .02) if False else (lambda P, g=chain(p, [.06] * 3, .02): smax(np.abs(g(P)) * 0 + np.maximum(g(P), np.abs(P[:, 0] - .26) - .15), -9, .01)), ech, .03)
            def ry(P, C): r = (np.sin(P[:, 1] * 22) > .3) & (P[:, 1] < y - .22) | (np.abs(np.sin(np.arctan2(P[:, 0], P[:, 2]) * 5)) > .9) & (P[:, 1] >= y - .22); return np.where(r[:, None], srgb(e2), C)
            E.post.append(ry); s.F['corps'].append(E)
        if L.get('stetho'):
            g = lambda x, y: surface(lambda P: np.min([f.d(P) for f in s.F['corps']], 0), x, y)[0] + A(0, 0, .035)
            s.met('corps', 'verni', fil([g(-.34, 1.95), g(-.33, 1.75), g(-.2, 1.5), g(0, 1.4), g(.2, 1.5), g(.33, 1.75), g(.34, 1.95)], .03, 0x2a3038), fil([g(0, 1.4), g(-.02, 1.2), g(-.12, 1.08)], .03, 0x2a3038)); p = g(-.12, 1.02); s.met('corps', 'verni', pose(tours([(0, .06, 0xdfe5ea), (.08, .055, 0xdfe5ea), (.1, .02, 0xb8c2ca), (.09, -.02, 0x8a949c)], 16), p, (0, .1, 1)))
        if L.get('chaine'):
            g = lambda x, y: surface(lambda P: np.min([f.d(P) for f in s.F['corps']], 0), x, y)[0] + A(0, 0, .03)
            for i in range(15): u = i / 14 * 2 - 1; p = g(u * .42, 1.35 + .55 * abs(u) ** 1.7); s.met('corps', 'verni', bille(p, (.055, .055, .035), OR, 8, 5))
            p = g(0, 1.27); s.met('corps', 'verni', pose(tours([(0, .04, 0xd8453e), (.07, .038, 0xd8453e), (.07, .038, OR), (.13, .03, OR), (.15, 0, OR)], 18), p, (0, 0, 1)))
        if L.get('appareil') or L.get('harnais') or L.get('sac'):
            allb = lambda P: np.min([f.d(P) for f in s.F['corps']], 0); S = T(.03, .4); cc = 0x2b2b33 if L.get('appareil') else 0xf0b41f if L.get('harnais') else fonce(L['sac'], .3)
            b0 = list(s.F['corps']); al = lambda P: np.min([f.d(P) for f in b0], 0)
            S.add(lambda P: smax(smax(al(P) - .03, np.abs(P[:, 0] * .8 + (P[:, 1] - 1.45) * .9) - .055, .015), .8 - P[:, 1], .02), cc)
            s.F['corps'].append(S)
            if L.get('appareil'):
                p, _ = surface(al, 0, 1.2); B = Forme('peau', .03, .4); B.add(box((0, 1.2, p[2] + .13), (.24, .16, .11), .05), 0x33363e).add(box((0, 1.37, p[2] + .12), (.09, .05, .07), .02), 0x33363e, .02); s.F['corps'].append(B); s.met('corps', 'verni', place(tours([(.13, 0, 0x1b1c22), (.13, .14, 0x1b1c22), (.13, .14, 0xc8ccd2), (.11, .15, 0xc8ccd2), (.11, .15, 0x101018), (.09, .12, 0x28406a), (0, .15, 0x35538c)], 20), (0, 1.2, p[2] + .22), rx=math.pi / 2), bille((.17, 1.38, p[2] + .13), (.035, .03, .035), 0xd23b36))
            if L.get('sac'):
                q = L['sac']; B = Forme('peau', .03, .4); B.add(box((.86, .86, .1), (.12, .26, .34), .07, 0, 0, -.12), q).add(box((.95, .98, .1), (.06, .16, .35), .04, 0, 0, -.12), fonce(q, .15), .01, .004); s.F['corps'].append(B); s.met('corps', 'verni', bille((1.02, .86, .1), (.03, .05, .05), OR))
    # ---------- bras ----------
    def bras(s):
        L, c, m, t = s.L, s.c, s.m, s.L['t']; mb = L.get('membres', c); F = Forme(s.fur, .032, .4); s.F['bras'].append(F); long = -.78
        if t in OISEAUX:
            F.add(cap((0, 0, 0), (.02, -.55, 0), .2, .24, (.55, 1, 1)), c)
            for i in range(4): F.add(cap((.02, -.4, .1 - i * .1), (.04, -.98 + i * .07, .16 - i * .17), .12, .07, (.5, 1, 1)), L.get('dos') or (c if t in ('oie', 'manchot') else fonce(c, .16)), .03, .02)
            if L.get('dos'): F.paint(lambda P: P[:, 1] + .2, L['dos'], .06)
            if t in ('mouette', 'pelican'): F.paint(lambda P: P[:, 1] + .82, 0x2b2f36, .04)
        elif t in MARINS and t != 'crevette':
            q = L.get('nageoire', c); F.add(chain([(0, 0, 0), (.03, -.45, .03), (.08, -.92, -.08)], [.17, .19, .1], .04), q)
            f0 = F.ops[0][1]; F.ops[0] = ('+', lambda P: f0(np.column_stack([P[:, 0] * 1.9, P[:, 1], P[:, 2]])) * .62, srgb(q), .08, None)
        elif t == 'crabe':
            F.add(chain([(0, 0, 0), (.06, -.4, .05), (0, -.72, .12)], [.15, .14, .15], .04), c).add(ell((0, -.98, .16), (.24, .3, .2)), c, .06).add(cap((-.12, -1.12, .18), (-.1, -1.45, .2), .15, .04, (1, 1, .8)), c, .04).add(cap((.13, -1.12, .18), (.05, -1.4, .22), .11, .03, (1, 1, .8)), c, .02); F.paint(lambda P: P[:, 1] + 1.3, clair(m, .3), .05)
            for i in range(3): F.add(ell((.02 + i * .07 - .07, -.82, .33), .045), clair(c, .2), .02)
        elif t == 'poulpe':
            F.add(chain([(0, 0, 0), (.1, -.4, .05), (.05, -.75, .15), (-.08, -.98, .28), (-.05, -.9, .42)], [.18, .15, .12, .08, .045], .04), c)
        else:
            mc = L.get('mains') or (L.get('sabots') if L.get('sabots') else mb); hoof = L.get('sabots'); q = 1.25 if L.get('taupe') else 1
            F.add(cap((0, .02, 0), (.02, long + .1, .03), .2, .16), mb).add(ell((.01, long - .06, .06), (.17 * q, .19 * q, .2 * q)), mc, .07, .015 if hoof else .05)
            if hoof: F.cut(box((0, long - .22, .1), (.3, .14, .02), .01), .02)
            else:
                F.add(ell((-.13, long - .02, .14), (.07, .1, .08)), mc, .04)
                for i in range(3): F.add(ell((-.02 + i * .02, long - .2 * q, .16 - i * .11), (.075, .1, .07)), mc, .035)
                if L.get('taupe'):
                    for i in range(4): s.met('bras', 'verni', fil([(0, long - .28, .24 - i * .11), (0, long - .4, .27 - i * .12)], [.035, .006], OS, 5))
            if L.get('noirs'): F.paint(lambda P: P[:, 1] + .58, 0x2f2320, .1)
            if L.get('taches') and L.get('cou'): s.taches(F, L['taches'], -.4, .17, 4)
        if s.manche:
            ty, col = s.manche[:2]; car = s.manche[2] if len(s.manche) > 2 else None; v2 = s.manche[3] if len(s.manche) > 3 else None; y0 = -.3 if ty == 'courte' else long + .16; T = Forme('tissu', .028, .45); d = F.d
            pl = lambda P: .016 * np.sin(P[:, 1] * 24 + P[:, 2] * 6) * ss(.0, -.25, P[:, 1]) * ss(y0, y0 + .15, P[:, 1])
            T.add(lambda P: smax(d(P) - .05 - .05 * ss(-.1, y0, P[:, 1]) * (ty == 'courte') - pl(P), y0 - P[:, 1], .03), col).add(lambda P: smax(d(P) - .075 - .03 * (ty == 'courte'), np.abs(P[:, 1] - y0 - .05) - .055, .03), fonce(col, .12), .012, .004)
            if L['v'] == 'pompier': T.add(lambda P: smax(d(P) - .07, np.abs(P[:, 1] + .38) - .055, .015), 0xf4e04a, .006, .003)
            if v2 is not None:
                for y in (-.15, -.38): T.paint(lambda P, y=y: np.abs(P[:, 1] - y) - .05, v2, .012)
            if car: T.res, T.keep = .026, .7; T.post.append(car)
            s.F['bras'].append(T)
    # ---------- tête ----------
    def tete(s):
        L, c, m, t = s.L, s.c, s.m, s.L['t']; F = Forme(s.fur, .034, .42); s.F['tete'].append(F); V = Forme('verni', .028, .5); s.F['tete'].append(V); g = np.random.default_rng(7)
        ex, ey, er = .3, .1, .155; ht = .66; nez = None; bouche = None; fard = t not in OISEAUX and t != 'crabe'; inn = L.get('int', mel(m, ROSE, .75)); s.lid = c; joue = (.46, -.16)
        def oreille(a, b, ra, rb, col, ic=None, z=.42, creux=.62, dz=.09):
            F.add(sym(cap(a, b, ra, rb, (1, 1, z))), col, .05, .02); q = A(*a) * .8 + A(*b) * .2 + A(0, 0, dz); r = A(*a) * .22 + A(*b) * .78 + A(0, 0, dz)
            F.cut(sym(cap(q, r, ra * creux, max(rb * .5, ra * .16), (1, 1, z))), .03, ic or inn)
        if t == 'ours':
            F.add(ell((0, .02, 0), (.78, .7, .68)), c).add(sym(ell((.36, -.2, .24), (.38, .36, .36))), c, .15).add(ell((0, -.19, .6), (.33, .26, .34)), m, .1, .05).add(ell((0, -.36, .5), (.24, .16, .26)), m, .08, .05); oe = L.get('oreilles', c)
            F.add(sym(ell((.55, .55, -.06), (.25, .26, .14))), oe, .06, .02).cut(sym(ell((.55, .56, .1), (.15, .16, .1))), .04, clair(oe, .15) if oe != c else mel(m, c, .3)); nez = (0, -.06, .15, .1); bouche = (-.24, .1)
            if L.get('yeuxnoirs'): F.paint(sym(ell((.33, .04, .6), (.17, .25, .4), 0, 0, -.5)), L['yeuxnoirs'], .025); s.lid = L['yeuxnoirs']
            else: F.paint(sym(ell((.3, .32, .62), (.13, .05, .3), 0, 0, .2)), fonce(c, .3), .03, .7)
        elif t == 'chat':
            q = 1.08 if L.get('gros') else 1; F.add(ell((0, .02, 0), (.76, .66, .66)), c).add(sym(ell((.34, -.2, .26), (.38, .32, .34))), c, .15).add(cap((0, .1, .4), (0, -.1, .72), .2, .14), c, .1).add(sym(ell((.13 * q, -.22, .66), (.19 * q, .16, .16))), m, .05, .04).add(ell((0, -.38, .55), (.16, .12, .16)), m, .06, .05)
            if L.get('crin'):
                cr = L['crin']; M = Forme('poil', .045, .4); s.F['tete'].append(M)
                for r, n, z, l in ((.74, 15, -.02, .3), (.7, 13, -.32, .42), (.5, 9, -.6, .4)):
                    for i in range(n): a = (i + .5 * (n % 2)) / n * 2 * math.pi; d = A(math.sin(a), math.cos(a), 0); M.add(cap(d * r + A(0, 0, z), d * (r + l * .8) + A(0, -.06, z - .16), .25, .15), mel(cr, 0x5a2a12, (i % 3) * .2), .05, .03)
                F.add(sym(ell((.52, .52, .02), (.2, .2, .11))), c, .05).cut(sym(ell((.52, .52, .12), (.12, .12, .07))), .03, inn)
            else: oreille((.44, .42, -.02), (.6, .98, -.06), .27, .035, c)
            if L.get('touffes'): s.met('tete', 'poil', *[fil([(x * .6, .96, -.06), (x * .65, 1.12, -.07), (x * .72, 1.26, -.1)], [.05, .035, .004], NOIR, 5) for x in (-1, 1)]); F.add(sym(cap((.5, -.2, .1), (.78, -.55, .08), .2, .04)), m, .08)
            if L.get('raies'):
                for x, a in ((0, 0), (.2, -.25), (-.2, .25)): F.paint(cap((x, .42, .3), (x * 1.3, .72, .3), .045, .06, (1, 1, 6)), L['raies'], .02)
                for y in (-.02, -.2): F.paint(sym(cap((.62, y, .3), (1, y - .02, .1), .02, .05, (1, 1, 3))), L['raies'], .02)
                F.paint(sym(lambda P: np.abs(((P[:, 2] + .1) * 4) % 1 - .5) * .25 - .05 + np.maximum(0, P[:, 2] + .05) * 9 + np.maximum(0, .1 - P[:, 1]) * 9), L['raies'], .02)
            if L.get('taches'): s.taches(F, L['taches'], 0, .72, 6, tete=True)
            nez = (0, -.09, .085, .06, 0xd97b84 if not L.get('gros') else 0x5a3428); bouche = (-.2, .11); s.moust = 1; ex = .31
        elif t == 'renard':
            F.add(ell((0, .04, -.02), (.7, .62, .62)), c).add(sym(cap((.36, -.1, .16), (.86, -.38, -.02), .33, .05)), c, .12).add(cap((0, -.08, .4), (0, -.2, 1.02), .33, .125), c, .12)
            bl = lambda P: P[:, 1] + .16 + .5 * np.maximum(0, .55 - P[:, 2]) * (np.abs(P[:, 0]) < .3) - .12 * ss(.3, .7, np.abs(P[:, 0])); F.paint(lambda P, bl=bl: np.maximum(bl(P), -.02 - P[:, 2]), m, .04); F.paint(sym(ell((.3, .33, .6), (.1, .055, .3), 0, 0, .3)), m, .03)
            oreille((.4, .4, -.04), (.56, 1.08, -.1), .27, .03, c, fonce(m, .15)); F.paint(sym(lambda P: .86 - P[:, 1] - 0 * P[:, 0]), 0x2f2320, .06) if L.get('noirs') else None
            nez = (0, -.14, .11, .085); bouche = (-.3, .1); ex, ey = .29, .1; joue = None
        elif t == 'lapin':
            F.add(ell((0, .02, 0), (.68, .68, .64)), c).add(sym(ell((.32, -.2, .24), (.36, .34, .34))), c, .15).add(sym(ell((.12, -.2, .6), (.18, .16, .17))), m, .05, .04).add(ell((0, -.36, .52), (.14, .12, .14)), m, .05, .05); F.paint(sym(ell((.31, .14, .6), (.26, .3, .3))), m, .06, .7)
            e1, e2 = ((.24, .55, -.06), (.38, 1.62, -.2)) if not L.get('h') else ((.46, .5, -.1), (.98, 1.05, -.42)); F.add(sym(ell(tuple(A(*e1) * .5 + A(*e2) * .5), (.17, .66, .1), 0, 0, -.13 if not L.get('h') else -.75)), c, .05).cut(sym(ell(tuple(A(*e1) * .47 + A(*e2) * .53 + A(0, 0, .09)), (.095, .5, .07), 0, 0, -.13 if not L.get('h') else -.75)), .03, inn)
            nez = (0, -.09, .07, .05, 0xd97b84); bouche = (-.17, .09); s.moust = 1; s.dents(0, -.33, .62, .13, .13); ex, er = .32, .165
        elif t == 'vache':
            F.add(ell((0, .06, -.02), (.66, .68, .62)), c).add(ell((0, -.24, .5), (.44, .34, .42)), m, .14, .06).add(ell((0, -.42, .5), (.34, .2, .34)), m, .08).cut(sym(ell((.17, -.16, .9), (.055, .075, .08), 0, 0, .4)), .03, fonce(m, .5))
            F.add(sym(ell((.86, .26, -.1), (.32, .15, .09), 0, .3, -.25)), c, .06).cut(sym(ell((.88, .26, -.02), (.22, .085, .07), 0, .3, -.25)), .03, inn).add(ell((0, .7, .12), (.24, .15, .2)), fonce(c, .08), .08)
            V.add(sym(chain([(.36, .58, -.08), (.56, .74, -.06), (.62, 1.0, 0)], [.12, .09, .025], .03)), L['cornes']); F.paint(ell((.42, .3, .4), (.34, .42, .5)), L['taches'], .03); F.paint(ell((-.6, .5, -.3), (.4, .4, .5)), L['taches'], .03); bouche = (-.4, .17); ex, ey = .33, .2; joue = (.54, -.08)
        elif t == 'cerf':
            F.add(ell((0, .1, -.04), (.6, .6, .58)), c).add(cap((0, .0, .3), (0, -.22, .8), .37, .235), c, .14).add(sym(ell((.28, -.14, .2), (.3, .3, .32))), c, .12); F.paint(lambda P: np.maximum(P[:, 1] + .2 - .1 * (P[:, 2] - .4), .1 - P[:, 2]), m, .05); F.paint(sym(ell((.28, .2, .55), (.2, .22, .25))), m, .05, .5)
            F.add(sym(ell((.8, .38, -.12), (.36, .17, .08), 0, .35, .22)), c, .05).cut(sym(ell((.82, .385, -.04), (.26, .1, .065), 0, .35, .22)), .03, inn)
            nez = (0, -.15, .13, .09) if not (L.get('arque') or L.get('cou')) else None; bouche = (-.32, .11); ex, ey = .33, .16; joue = (.46, -.08)
            if nez is None: F.cut(sym(ell((.1, -.13, 1.05), (.04, .055, .06), 0, 0, .5)), .02, fonce(c, .55))
            if L.get('bois'):
                for z in (1,): V.add(sym(chain([(.2, .6, -.1), (.42, .92, -.18), (.62, 1.22, -.12), (.6, 1.56, .0)], [.075, .065, .055, .02], .02)), L['bois']).add(sym(cap((.36, .84, -.16), (.3, 1.1, .12), .055, .02)), L['bois'], .03).add(sym(cap((.55, 1.12, -.15), (.86, 1.4, -.16), .05, .018)), L['bois'], .03); V.res = .026
            if L.get('cornes'): V.add(sym(chain([(.2, .6, -.05), (.34, .95, -.18), (.48, 1.08, -.5), (.54, .92, -.76)], [.12, .1, .07, .02], .03)), L['cornes']); V.post.append(lambda P, C: C * (.82 + .18 * np.sin(np.linalg.norm(P - A(0, .5, -.4), axis=1) * 30 + P[:, 1] * 30))[:, None])
            if L.get('ossicones'): F.add(sym(cap((.2, .6, -.08), (.26, .94, -.12), .075, .065)), c, .04).add(sym(ell((.265, 1.0, -.12), (.1, .1, .1))), L['ossicones'], .04, .02); s.taches(F, L['taches'], .15, .6, 5, 1, True)
            if L.get('faon'): [F.paint(ell((x, .52, z), (.045, .2, .045)), m, .02) for x in (-.2, .2, 0) for z in (.1, -.12, -.34)]
        elif t == 'rongeur':
            la = 1.1 if L.get('large') else 1; F.add(ell((0, .02, 0), (.7 * la, .63, .63)), c).add(sym(ell((.36, -.2, .26), (.36, .33, .34))), c, .13).add(cap((0, -.06, .42), (0, -.14, .8), .28 * la, .13 * la), c, .12)
            F.add(sym(ell((.12 * la, -.2, .66), (.17 * la, .145, .16))), m, .05, .04).add(ell((0, -.36, .5), (.17, .13, .17)), m, .06, .05); F.paint(sym(ell((.42, -.2, .5), (.24, .2, .3))), m, .06, .8)
            if L.get('pointes'): F.add(sym(cap((.4, .48, -.04), (.52, .86, -.08), .2, .04, (1, 1, .45))), c, .05, .02).cut(sym(cap((.41, .54, .04), (.49, .76, .02), .1, .03, (1, 1, .45))), .03, inn); s.met('tete', 'poil', *[fil([(x * (.5 + k * .03), .82, -.08), (x * (.54 + k * .05), 1.0, -.1), (x * (.56 + k * .1), 1.18, -.13)], [.05, .03, .003], fonce(c, .4), 5) for x in (-1, 1) for k in (-1, 0, 1)])
            elif not L.get('taupe'): r = .2 if not L.get('large') else .14; F.add(sym(ell((.54, .46, -.06), (r, r, .11))), L.get('masque', c) if L.get('masque') is None else fonce(c, .3), .05, .02).cut(sym(ell((.54, .47, .06), (r * .62, r * .62, .07))), .03, inn if not L.get('masque') else m)
            nez = (0, -.08, .1, .08); bouche = (-.21, .1); s.moust = 1
            if L.get('masque'): F.paint(sym(ell((.36, .06, .55), (.32, .17, .4), 0, 0, -.35)), L['masque'], .03); F.paint(sym(ell((.3, .3, .55), (.28, .07, .3), 0, 0, -.12)), m, .03); F.paint(cap((0, .6, .4), (0, -.02, .7), .05, .06, (1, 1, 5)), L['masque'], .03, .8); s.lid = L['masque']
            if L.get('bandes'): F.paint(lambda P: 0 * P[:, 0] - 1 * (P[:, 2] > -.1) + (P[:, 2] <= -.1), m, .05); F.paint(sym(cap((.27, -.05, .8), (.38, .62, -.2), .12, .2, (1, 1, 2))), L['bandes'], .03); s.lid = L['bandes']
            if L.get('piquants'):
                F.add(ell((0, .18, -.2), (.76, .66, .6)), L['piquants'], .06, .02)
                for i in range(150):
                    u, a = g.uniform(-.5, 1.35), g.uniform(-1.9, 1.9); n = A(math.sin(a) * math.cos(u), math.sin(u), -math.cos(a) * math.cos(u))
                    if n[2] > .32 or (n[1] > .5 and L.get('h')): continue
                    p = A(0, .18, -.18) + n * A(.72, .62, .57); d = n * .8 + A(0, .2, -.3); d /= np.linalg.norm(d); s.met('tete', 'peau', fil([p, p + d * .16, p + d * .32], [.045, .035, .003], mel(L['piquants'], 0xe8d6bc, g.uniform(0, .55)), 4))
            if L.get('taupe'): F.add(cap((0, -.1, .7), (0, -.06, 1.0), .12, .13), m, .06, .03); nez = (0, -.03, .13, .11, 0xf08f9e); er = .09; ex = .27
            if L.get('dents'): q = L['dents']; s.dents(0, -.31 - .02 * q, .7, .1 + .035 * q, .09 + .06 * q, 0xf7efdc if q == 1 else 0xf5dfae)
        elif t == 'cochon':
            F.add(ell((0, .02, 0), (.76, .68, .66)), c).add(sym(ell((.38, -.2, .22), (.36, .36, .36))), c, .15).add(cap((0, -.12, .5), (0, -.12, .8), .28, .24, (1.1, .9, 1)), c, .08).add(cap((0, -.12, .84), (0, -.12, .9), .27, .26, (1.1, .86, .35)), m, .03, .02).cut(sym(ell((.095, -.12, 1.0), (.05, .085, .08))), .03, fonce(m, .5)).add(ell((0, -.4, .48), (.24, .14, .24)), c, .08)
            F.add(sym(cap((.42, .5, .06), (.72, .62, .38), .24, .03, (1, .4, 1))), c, .06, .02); F.paint(sym(ell((.56, .47, .26), (.18, .07, .18), 0, 0, .3)), inn, .03); bouche = (-.41, .15); ey = .16; ex = .33
            if L.get('defenses'): s.met('tete', 'verni', *[fil([(x * .25, -.36, .68), (x * .34, -.26, .84), (x * .36, -.08, .88)], [.06, .05, .006], OS, 7) for x in (-1, 1)])
            if L.get('crete'): F.add(chain([(0, .64, .3), (0, .78, -.1), (0, .5, -.6)], [.08, .16, .14], .03), L['crete'], .05, .02)
        elif t == 'koala':
            F.add(ell((0, .02, 0), (.76, .68, .64)), c).add(sym(ell((.34, -.2, .24), (.36, .34, .34))), c, .15).add(ell((0, -.3, .5), (.26, .18, .22)), m, .08, .05)
            for x in (-1, 1):
                for i in range(9): a = -.7 + i * .42; F.add(cap((x * .72, .4, -.06), (x * (.76 + math.cos(a) * .42), .42 + math.sin(a) * .42, -.04), .2, .1, (1, 1, .55)), c, .06)
            F.paint(sym(ell((.82, .4, .16), (.27, .27, .16))), m, .06); V.add(ell((0, -.03, .7), (.16, .235, .13)), 0x2b2d33); bouche = (-.33, .1); ex = .35; s.nn = 1
        elif t == 'elephant':
            F.add(ell((0, .06, -.02), (.72, .7, .64)), c).add(sym(ell((.26, .3, .1), (.38, .36, .42))), c, .14).add(sym(ell((.34, -.24, .2), (.34, .3, .34))), c, .14)
            F.add(chain([(0, -.02, .5), (0, -.26, .82), (0, -.62, .98), (0, -.92, 1.02), (0, -1.06, 1.2), (0, -.98, 1.36)], [.25, .21, .165, .135, .12, .115], .05), c, .12).cut(ell((0, -.96, 1.47), (.06, .05, .08)), .02, fonce(c, .5))
            for x in (-1, 1): F.add(ell((x * .98, .06, -.16), (.5, .66, .075), 0, x * -.42, x * .12), c, .07).cut(ell((x * 1.02, .06, -.03), (.36, .5, .05), 0, x * -.42, x * .12), .05, m)
            F.post.append(lambda P, C: C * (1 - .14 * (np.sin(np.linalg.norm(P - A(0, .3, .2), axis=1) * 42) > .55) * (P[:, 2] > .72))[:, None])
            s.met('tete', 'verni', *[fil([(x * .27, -.3, .58), (x * .33, -.5, .82), (x * .33, -.52, 1.06)], [.08, .065, .01], OS, 8) for x in (-1, 1)]); ex, ey, er = .36, .12, .14; joue = (.52, -.14)
        elif t == 'hibou':
            F.add(ell((0, .04, -.02), (.78, .7, .62)), c).add(sym(cap((.4, .5, .05), (.66, .92, -.02), .2, .035, (1, 1, .6))), c, .08).cut(sym(ell((.29, .08, .74), (.33, .36, .2))), .06, m).add(cap((0, .3, .56), (0, .02, .66), .07, .09), fonce(c, .05), .06, .04)
            def disque(P, C): a = np.arctan2(P[:, 1] - .08, np.abs(P[:, 0]) - .29); r = np.hypot(np.abs(P[:, 0]) - .29, P[:, 1] - .08); k = ss(.24, .36, r) * (r < .5) * (P[:, 2] > .2); return C * (1 - (.12 * np.sin(a * 26) + .28 * k) * (r < .42) * (P[:, 2] > .2))[:, None]
            F.post.append(disque); V.add(chain([(0, -.02, .66), (0, -.12, .84), (0, -.27, .82)], [.1, .085, .02], .03), 0xe8a93c); er, ex, ey = .215, .29, .09; s.iris = 0xf2a81e
        elif t in ('oie', 'mouette', 'pelican', 'manchot'):
            F.add(ell((0, .02, 0), (.56, .54, .56)), c).add(sym(ell((.2, -.1, .2), (.34, .32, .34))), c, .12).add(ell((0, -.3, -.02), (.4, .36, .4)), c, .15); ht = .5; ex, ey, er = .3, .12, .13
            if t == 'manchot': F.paint(sym(ell((.3, .0, .45), (.29, .3, .3))), m, .03); F.paint(sym(ell((.47, -.12, .2), (.2, .24, .3))), L['jaune'], .06); V.add(cap((0, -.08, .5), (0, -.14, .88), .14, .035, (1, .8, 1)), 0x33302f).add(cap((0, -.16, .48), (0, -.17, .8), .11, .03, (1, .6, 1)), 0xf0983a, .01, .004); F.paint(ell((0, .22, .55), (.2, .2, .3)), c, .05)
            elif t == 'oie': V.add(cap((0, -.04, .48), (0, -.12, .98), .19, .13, (1.15, .55, 1)), m).add(cap((0, -.17, .44), (0, -.19, .88), .15, .1, (1.1, .45, 1)), fonce(m, .15), .01, .004).add(ell((0, -.06, 1.05), (.07, .05, .05)), fonce(m, .3), .03, .01)
            elif t == 'mouette': V.add(chain([(0, -.04, .46), (0, -.06, .86), (0, -.15, 1.04)], [.13, .09, .03], .04), m).add(cap((0, -.14, .46), (0, -.15, .88), .1, .05, (1, .6, 1)), fonce(m, .12), .01, .004).add(ell((0, -.17, .84), (.045, .035, .05)), 0xd23b30, .01, .004)
            else: V.add(chain([(0, -.0, .46), (0, -.1, 1.1), (0, -.2, 1.5), (0, -.27, 1.52)], [.15, .11, .08, .03], .04), m); V.add(ell((0, -.3, .86), (.19, .26, .5), -.18), clair(m, .3), .03, .01); F.add(chain([(0, .5, -.2), (0, .62, -.5), (0, .5, -.75)], [.14, .09, .02], .04), clair(m, .75), .06)
        elif t == 'phoque':
            q = 1.12 if L.get('morse') else 1; F.add(ell((0, .02, 0), (.7, .62, .66)), c).add(sym(ell((.3, -.2, .24), (.36, .32, .36))), c, .15).add(sym(ell((.15 * q, -.18, .62), (.21 * q, .17 * q, .19))), m, .06, .05).add(ell((0, -.36, .5), (.17, .13, .17)), m, .06, .06)
            if L.get('long'): F.add(cap((0, -.02, .5), (0, -.08, .78), .22, .16), c, .1); F.ops.append(F.ops.pop(2))
            if L.get('petites'): F.add(sym(cap((.62, .16, -.1), (.72, .04, -.2), .06, .035)), c, .03)
            nez = (0, -.05, .1, .07); bouche = (-.2, .1); s.moust = 2; er, ex = .175, .3
            if L.get('morse'): s.met('tete', 'verni', *[fil([(x * .16, -.28, .7), (x * .19, -.55, .76), (x * .17, -.86, .7)], [.075, .06, .012], OS, 8) for x in (-1, 1)]); er = .14
            if L.get('points'): s.points(F, L['points'], .1, .62, 16)
        elif t == 'dauphin':
            F.add(ell((0, .04, -.02), (.68, .62, .68)), c).add(ell((0, .1, .36), (.44, .4, .4)), c, .12).add(cap((0, -.2, .5), (0, -.2, 1.08), .2, .13, (1.25, .75, 1)), c, .07).add(cap((0, -.3, .45), (0, -.29, 1.02), .17, .1, (1.2, .6, 1)), m, .02, .006); F.paint(lambda P: P[:, 1] + .24 - .1 * np.abs(P[:, 0]), m, .05); er, ex, ey = .14, .46, .02; joue = (.52, -.14); s.met('tete', 'verni', bille((0, .66, -.08), (.07, .03, .05), fonce(c, .5)))
        elif t == 'baleine':
            F.add(ell((0, .02, 0), (.86, .66, .76)), c).add(ell((0, -.2, .24), (.8, .46, .66)), c, .12); F.paint(lambda P: P[:, 1] + .22 - .22 * ss(.2, .8, np.abs(P[:, 0])), m, .03)
            for i in range(-4, 5): F.cut(cap((i * .15, -.38, 1.1), (i * .13, -.75, .2), .02), .02, fonce(m, .3))
            er, ex, ey = .13, .56, .03; joue = (.64, -.1); bouche = (-.22, .5)
        elif t == 'poisson':
            n = L['nageoire']; F.add(ell((0, .04, -.05), (.62, .7, .74)), c).add(ell((0, -.14, .4), (.42, .38, .4)), c, .15).add(tore((0, -.22, .74), .19, .075, 1.25, .8, math.pi / 2 - .1), mel(n, 0xf08a7a, .5), .03, .01).cut(ell((0, -.22, .86), (.17, .075, .16)), .03, fonce(c, .6)); F.paint(ell((0, -.5, .3), (.6, .45, .8)), m, .1)
            F.add(chain([(0, .66, .2), (0, .98, -.2), (0, .86, -.6), (0, .4, -.8)], [.07, .15, .14, .06], .04), n, .03, .01); F.add(sym(cap((.56, -.2, -.02), (.9, -.36, -.2), .16, .14, (.4, 1, 1))), n, .05, .02)
            if L.get('dos'): F.paint(ell((0, .62, -.1), (.8, .46, .9)), L['dos'], .08); F.post.append(lambda P, C: C * (1 + .12 * np.sin(P[:, 1] * 34) * np.sin(P[:, 2] * 34 + P[:, 0] * 10))[:, None])
            if L.get('taches'): s.taches(F, L['taches'], .1, .62, 9, tete=True)
            er, ex, ey = .17, .42, .14; joue = None
        elif t == 'crevette':
            r = L['raies']; F.add(ell((0, .04, 0), (.62, .62, .66)), c).add(ell((0, -.2, .25), (.46, .4, .46)), c, .15).add(cap((0, .42, .3), (0, .56, 1.1), .16, .02, (.6, 1, 1)), r, .08).add(ell((0, -.3, .5), (.26, .16, .2)), m, .08); [F.paint(tore((0, .1, -.25 - i * .2), .62, .035, 1, 1, math.pi / 2), r, .04) for i in range(2)]
            for x in (-1, 1): s.met('tete', 'verni', fil([(x * .16, .3, .58), (x * .5, .75, .95), (x * 1.0, .9, .6), (x * 1.4, .55, -.1), (x * 1.5, .1, -.7)], [.04, .033, .026, .02, .01], r), fil([(x * .1, .26, .62), (x * .2, .5, 1.05), (x * .3, .45, 1.4)], [.035, .025, .01], r)); 
            for x in (-.22, -.08, .08, .22): s.met('tete', 'peau', fil([(x, -.36, .6), (x * 1.3, -.55, .72), (x * 1.2, -.72, .66)], [.05, .035, .012], r))
            er, ex, ey = .165, .36, .16; bouche = (-.22, .1)
        elif t == 'tortue':
            F.add(ell((0, .04, 0), (.62, .56, .64)), c).add(ell((0, -.12, .3), (.48, .38, .46)), c, .14).add(cap((0, -.05, .5), (0, -.14, .78), .24, .13), c, .1); F.paint(ell((0, -.42, .4), (.5, .24, .6)), m, .08); F.cut(sym(ell((.07, -.03, .93), (.025, .03, .05))), .015, fonce(c, .6))
            def ec(P, C): q = .2; u, v = P[:, 0] / q, (P[:, 2] - P[:, 1] * .6) / q; n = np.sin(u * 4.2) * np.sin(v * 4.2); return C * (1 - .18 * ss(.35, .0, np.abs(n)) * (P[:, 1] > .1))[:, None]
            F.post.append(ec); er, ex, ey = .16, .34, .14; bouche = (-.18, .22); ht = .56; joue = (.44, -.12)
        elif t == 'poulpe':
            F.add(ell((0, .45, -.14), (.8, .92, .78)), c).add(ell((0, -.08, .1), (.66, .5, .56)), c, .2); g2 = np.random.default_rng(5)
            for i in range(16): a = g2.uniform(1.2, 5.1); y = g2.uniform(.2, 1.2); r = math.sqrt(max(.05, 1 - ((y - .45) / .92) ** 2)); F.paint(ell((math.sin(a) * .8 * r, y, math.cos(a) * .78 * r - .14), g2.uniform(.06, .13)), clair(c, .3), .03)
            er, ex, ey = .19, .32, .1; bouche = (-.17, .1); ht = 1.3; joue = (.48, -.12)
        elif t == 'crabe':
            F.add(ell((0, .0, 0), (1.02, .46, .6)), c).add(ell((0, .12, -.02), (.82, .46, .54)), c, .1); F.paint(ell((0, -.34, .3), (.8, .3, .6)), m, .06)
            for i in range(5): F.add(sym(cap((.9 - i * .05, .12 + i * .06, .2 - i * .14), (1.1 - i * .09, .24 + i * .08, .22 - i * .18), .09, .015)), clair(c, .15), .03)
            F.add(sym(cap((.3, .36, .3), (.34, .74, .38), .085, .075)), c, .05); [F.paint(ell((x, .5, z), .06), clair(c, .3), .02) for x, z in ((.45, -.1), (-.5, 0), (.1, -.25), (-.2, -.2), (.62, .1))]; er, ex, ey = .2, .34, .86; bouche = (-.1, .2); joue = (.52, -.02); fard = True
        elif t == 'etoile':
            for i in range(5): a = i / 5 * 2 * math.pi; F.add(cap((0, .02, 0), (math.sin(a) * .95, .02 + math.cos(a) * .95, -.05), .44, .16, (1, 1, .72)), c, .16)
            F.paint(ell((0, 0, .4), (.46, .42, .3)), m, .15, .6)
            for i in range(5):
                a = i / 5 * 2 * math.pi
                for k in range(3): r = .55 + k * .17; x, y = math.sin(a) * r, .02 + math.cos(a) * r; p, _ = surface(F.d, x, y); F.add(ell(tuple(p), .05 - k * .007), clair(c, .4), .015, .006)
            er, ex, ey = .15, .2, .08; bouche = (-.14, .11); ht = .9; joue = (.36, -.08)
        elif t == 'abeille':
            F.add(ell((0, .02, 0), (.68, .62, .6)), c).add(sym(ell((.3, -.18, .22), (.36, .32, .34))), c, .12).add(ell((0, -.2, .4), (.36, .26, .26)), m, .1, .06); F.paint(ell((0, .5, -.25), (.6, .4, .6)), 0x33261c, .06)
            s.met('tete', 'peau', *[fil([(x * .18, .54, .2), (x * .3, .86, .36), (x * .42, 1.0, .6)], [.04, .03, .03], 0x33261c) for x in (-1, 1)], *[bille((x * .43, 1.01, .64), .085, 0x33261c) for x in (-1, 1)]); er, ex, ey = .19, .32, .08; bouche = (-.24, .12)
        # --- yeux
        d = F.d; dv = (lambda P: np.minimum(d(P), V.d(P))) if V.ops else d; s.ht = ht; cs = []
        iris = L.get('oeil', getattr(s, 'iris', 0x5a3420))
        for x in (-1, 1):
            if t == 'crabe': p, n = A(x * ex, ey, .42), A(x * .1, 0, 1); ctr = p
            else: p, n = surface(d, x * ex, ey); n = n * .45 + A(0, 0, .55); n /= np.linalg.norm(n); ctr = p - n * er * .42
            cs.append(ctr); q = lambda a: (math.sin(a) * er, math.cos(a) * er); bl = 0xfaf7f2; pr = []
            big = t == 'hibou'; a1, a2 = (.5, 1.02) if big else (.62, .92)
            for a, k in ((0, 0x07060a), (a1 * .5, 0x07060a), (a1, 0x07060a), (a1, iris), ((a1 + a2) / 2, clair(iris, .3)), (a2, iris), (a2, fonce(iris, .75)), (a2 + .07, fonce(iris, .75)), (a2 + .07, bl), (1.3, bl), (1.8, bl), (2.4, bl)): pr.append((*q(a), k))
            s.met('tete', 'verni', pose(tours(pr[::-1], 22), ctr, n * A(.55, 1, 1)))
            nn = n * A(.55, 1, 1); nn /= np.linalg.norm(nn); up = A(0, 1, 0); sd = A(1, 0, 0); e = nn + up * .34 - sd * .26; e /= np.linalg.norm(e); s.met('tete', 'eclat', pose(bille((0, 0, 0), (er * .23, er * .06, er * .23), 0xffffff, 10, 5), ctr + e * er * .985, e)); e = nn - up * .3 + sd * .26; e /= np.linalg.norm(e); s.met('tete', 'eclat', pose(bille((0, 0, 0), (er * .11, er * .04, er * .11), 0xffffff, 8, 4), ctr + e * er * .99, e))
        s.pp = (cs[0] + cs[1]) / 2
        for ctr, x in zip(cs, (-1, 1)):   # paupières : calottes qui tournent autour de l’axe des yeux
            r = er * 1.09; Vv, N, C, T = [], [], [], []; na, nb = 12, 9; col = srgb(fonce(s.lid, .12))
            for i in range(nb + 1):
                ph = 1.02 + (3.3 - 1.02) * i / nb      # angle depuis l’avant vers le haut puis l’arrière
                for j in range(na + 1): th = math.pi * j / na; n = A(math.cos(th), math.sin(th) * math.sin(ph), math.sin(th) * math.cos(ph)); Vv.append(n * r + ctr - s.pp); N.append(n); C.append(col * (.75 if i == 0 else 1))
            for i in range(nb):
                for j in range(na): a = i * (na + 1) + j; b = a + na + 1; T += [(a, a + 1, b + 1), (a, b + 1, b)]
            s.met('paup', 'peau', (np.array(Vv, np.float32), np.array(N, np.float32), np.array(C, np.float32), np.array(T)))
            if L.get('cils'): s.met('paup', 'verni', *[fil([ctr - s.pp + A(math.cos(th) * r, math.sin(th) * r * .73, math.sin(th) * r * .68), ctr - s.pp + A(math.cos(th) * r * 1.35, math.sin(th) * r * 1.15 + .02, math.sin(th) * r * .85)], [.018, .004], NOIR, 4) for th in ((.5, .85, 1.2) if x > 0 else (2.64, 2.29, 1.94))])
        # --- nez, sourire, joues, moustaches
        if nez:
            nx, ny, w_, h_ = nez[:4]; p, n = surface(d, nx, ny); k = nez[4] if len(nez) > 4 else NOIR; V.add(ell(tuple(p + A(0, 0, -.01)), (w_, h_, w_ * .7)), k, .02).add(ell(tuple(p + A(0, -h_ * .6, -.02)), (w_ * .5, h_ * .7, w_ * .5)), k, .04)
            if bouche and s.lisse is False or t == 'phoque': q = [surface(d, 0, y)[0] + A(0, 0, .004) for y in np.linspace(ny - h_, bouche[0], 4)]; s.met('tete', 'peau', fil(q, .014, fonce(m, .65), 5))
        if bouche:
            by, bw = bouche; q = []
            for u in np.linspace(-1, 1, 15):
                yy = by - .07 * (math.cos(abs(u) * math.pi * (1 if t in ('chat', 'lapin', 'rongeur', 'phoque') else .5)) * -1 if t in ('chat', 'lapin', 'rongeur', 'phoque') else math.cos(u * math.pi / 2)) * (.55 if t in ('chat', 'lapin', 'rongeur', 'phoque') else 1 + bw); 
                if t in ('chat', 'lapin', 'rongeur', 'phoque'): yy = by - .045 * math.sin(min(abs(u), 1) * math.pi) - .01
                q.append(surface(d, u * bw, yy)[0] + A(0, 0, .004))
            s.met('tete', 'peau', fil(q, [.006] + [.017] * 13 + [.006], fonce(m, .7), 5))
        if fard and joue: F.paint(sym(ell((joue[0], joue[1] - .02, float(surface(d, *joue)[0][2])), (.13, .085, .16))), 0xf28a86, .07, .5)
        if hasattr(s, 'moust'):
            for x in (-1, 1):
                for i in range(3 if s.moust == 1 else 4): p = surface(d, x * .2, -.17 - i * .035)[0]; l = .42; s.met('tete', 'verni', fil([p, p + A(x * l * .6, .05 - i * .05, .04), p + A(x * l, .02 - i * .1, -.06)], [.011, .008, .003], 0xf5f1ea if fonce(c) and sum(srgb(c)) < .6 else 0x4a403a, 4))
        if L.get('barbe'):
            b = Forme('poil', .04, .4); k = L['barbe']; p = surface(d, 0, -.38)[0]
            if t in ('cerf',): b.add(chain([(0, -.36, p[2] - .12), (0, -.6, p[2] - .12), (0, -.86, p[2] - .2)], [.13, .1, .02], .03), k)
            else:
                for i in range(9): a = (i - 4) / 4 * 1.25; b.add(cap((math.sin(a) * .5, -.3 + .1 * abs(a), math.cos(a) * .52 - .02), (math.sin(a) * .56, -.62 + .22 * abs(a), math.cos(a) * .56 - .02), .17, .06), k, .06)
            s.F['tete'].append(b)
        if L.get('lunettes'):
            k = L['lunettes']; r = er * 1.42 if er > .1 else .15; zz = max(c_[2] for c_ in cs) + er * 1.12
            for c_, x in zip(cs, (-1, 1)):
                p = A(c_[0] * 1.0, ey, zz); s.met('tete', 'verni', place(tours([(r + math.cos(a) * .026, math.sin(a) * .026, k) for a in np.linspace(0, 2 * math.pi, 9)], 26), p, rx=math.pi / 2, ry=x * .22)); q = surface(d, x * .6, ey + .04)[0] if t not in ('crabe',) else A(x * .6, ey, .1)
                s.met('tete', 'verni', fil([p + A(x * r * .96, .02, -.04 - r * .2), A(x * max(.62, abs(q[0]) + .06), ey + .05, .2), A(x * .72, ey + .03, -.12)], .02, k, 5))
            s.met('tete', 'verni', fil([A(cs[0][0] + r * .95, ey + .03, zz + .03), A(0, ey + .07, zz + .06), A(cs[1][0] - r * .95, ey + .03, zz + .03)], .022, k, 5))
        if not V.ops: s.F['tete'].remove(V)
        if L.get('taches') or L.get('raies') or L.get('points') or L.get('masque') or L.get('bandes'): F.keep = .85
        s.chapeau()
    def dents(s, x, y, z, w, h, col=0xfaf5e8):
        T = Forme('verni', .02, .6); T.add(sym(box((w * .27, y - h * .3, z), (w * .25, h * .62, .03), .02)), col, .004); s.F['tete'].append(T)
    def chapeau(s):
        h, ht, L = s.L.get('h'), s.ht, s.L; hc = L.get('hc', 0); M = lambda mat, *a: s.met('tete', mat, *a)
        if not h: return
        dt = s.F['tete'][0].d; large = max(.42, float(np.abs(surface(lambda P: dt(P[:, [2, 1, 0]]), 0, ht * .55)[0][2]))); r = min(large * .92, .66 if h in ('paille', 'marin', 'hautdeforme', 'magie') else .74); y = ht * .62; k = dict(c=(0, y, -.05), rx=-.16)
        if h == 'paille':
            c, c2 = 0xe6c06a, 0xc99a44; k['c'] = (0, y + .09, -.08); p = [(r * .96, .0, c2), (r * 1.52, -.06, c), (r * 1.58, -.035, c2), (r * 1.52, -.01, c), (r * 1.0, .055, c), (r * 1.0, .055, 0xc93f36), (r * .985, .19, 0xc93f36), (r * .985, .19, c), (r * .9, .4, c), (r * .72, .5, c), (r * .35, .5, c2), (0, .47, c)]; Q = []
            for a, b in zip(p, p[1:]): Q += [(a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u + .008 * (i % 2), mel(a[2], b[2], u) if a[2] != b[2] else (fonce(a[2], .14) if i % 2 and a[2] == c else a[2])) for i, u in enumerate(np.linspace(0, 1, 6 if math.hypot(a[0] - b[0], a[1] - b[1]) > .2 else 2))]
            m = tours(Q, 40, sx=1.0, sz=1.04); V, N, C, T = m; a = np.arctan2(V[:, 0], V[:, 2]); rr = np.hypot(V[:, 0], V[:, 2]); V[:, 1] += -.09 * np.cos(a * 2) * ss(r, r * 1.6, rr) * -1; M('tissu', place(m, **k))
        elif h == 'casquette':
            F = Forme('tissu', .03, .4); d0 = ell((0, y - .02, -.05), (r * 1.1, .5, r * 1.12)); F.add(lambda P: smax(d0(P), y + .02 - .05 * P[:, 2] - P[:, 1], .02), hc).add(cap((0, y + .06, r * .75), (0, y - .02, r * 1.42), r * .72, r * .6, (1, .07, .62)), fonce(hc, .15), .01, .004).add(ell((0, y + .49, -.05), (.06, .035, .06)), fonce(hc, .3), .01)
            F.post.append(lambda P, C: C * (1 - .3 * ss(.035, .0, np.abs(np.sin(np.arctan2(P[:, 0], P[:, 2] + .05) * 3)) * np.hypot(P[:, 0], P[:, 2])) * (P[:, 1] > y + .08))[:, None]); F.paint(ell((0, y + .24, r * 1.0), (.17, .14, .2)), clair(hc, .8), .02); s.F['tete'].append(F)
        elif h == 'marin':
            b, n = 0xf7f5ef, 0x1c2f57; M('tissu', place(tours([(r * 1.0, -.02, n), (r * 1.04, .02, n), (r * 1.04, .17, n), (r * 1.04, .17, OR), (r * 1.05, .2, OR), (r * 1.04, .2, b), (r * 1.3, .34, b), (r * 1.34, .4, b), (r * 1.26, .45, b), (r * .6, .49, b), (0, .5, b)], 36), **k)); F = Forme('verni', .026, .4); F.add(cap((0, y + .05, r * .74), (0, y - .02, r * 1.34), r * .7, r * .56, (1, .06, .6)), 0x262a38); s.F['tete'].append(F)
            p = A(0, y + .26, r * 1.08); M('verni', bille(p, (.09, .1, .04), OR), *[fil([p + A(x * .06, -.03, .02), p + A(x * .17, .05, -.02)], [.04, .012], OR, 5) for x in (-1, 1)])
        elif h == 'hautdeforme':
            c, b = 0x23232b, 0xc42f33; M('tissu', place(tours([(r * .9, 0, c), (r * 1.42, .02, c), (r * 1.46, .05, c), (r * 1.4, .075, c), (r * .9, .06, c), (r * .87, .08, b), (r * .87, .22, b), (r * .87, .22, c), (r * .85, .5, c), (r * .95, .82, c), (r * .93, .86, c), (0, .87, c)], 36), **k)); 
        elif h == 'magie':
            c = 0x4a2191; m = tours([(r * .9, 0, c), (r * 1.6, -.06, c), (r * 1.64, -.03, c), (r * 1.55, .0, c), (r * .95, .06, c), (r * .93, .08, OR), (r * .9, .2, OR), (r * .9, .2, c), (r * .7, .5, c), (r * .46, .9, c), (r * .22, 1.25, c), (r * .06, 1.45, c), (0, 1.47, c)], 34); m[0][:, 2] -= .3 * ss(.5, 1.5, m[0][:, 1]); m[0][:, 0] += .16 * ss(.6, 1.5, m[0][:, 1]); M('tissu', place(m, **k))
            for a, yy, q in ((.2, .42, .1), (-.55, .62, .07), (.7, .7, .07), (-.1, .86, .075), (1.5, .4, .08), (-1.3, .45, .08), (2.5, .5, .09), (.3, 1.1, .05)):
                rr = np.interp(yy, [.2, .5, .9, 1.25], [r * .9, r * .7, r * .46, r * .22]); p = A(math.sin(a) * rr + .16 * float(ss(.6, 1.5, yy)), yy, math.cos(a) * rr - .3 * float(ss(.5, 1.5, yy))); n = A(math.sin(a), .35, math.cos(a)); m = tours([(0, .03, OR), (q, .01, OR), (q, 0, OR)], 10); an = np.round(np.arctan2(m[0][:, 0], m[0][:, 2]) / (math.pi / 5)).astype(int) % 2; m[0][:, 0] *= np.where(an, .42, 1); m[0][:, 2] *= np.where(an, .42, 1); M('verni', place(pose(m, p, n), **k))
        elif h == 'chantier':
            F = Forme('verni', .03, .4); d0 = ell((0, y + .02, -.05), (r * 1.14, .52, r * 1.18)); F.add(lambda P: smax(d0(P), y + .06 - P[:, 1], .02), hc).add(tore((0, y + .06, -.03), r * 1.14, .035, 1, 1.05), hc, .03).add(cap((0, y + .06, r * .7), (0, y + .01, r * 1.35), r * .7, r * .5, (1, .06, .6)), hc, .03)
            for x in (-.2, 0, .2): F.add(tore((x, y + .02, -.05), .5, .045 if x else .06, r * 1.18 / .5, 1, 0, 0, math.pi / 2) if False else (lambda P, x=x: np.maximum(np.abs(P[:, 0] - x) - (.04 if x else .06), d0(P) - .04) if True else 0), hc, .03)
            F.cut(lambda P: np.maximum(P[:, 1] - y - .01, np.hypot(P[:, 0], P[:, 2] + .05) - r * 1.02), .01); s.F['tete'].append(F)
        elif h == 'pompier':
            F = Forme('verni', .03, .4); d0 = ell((0, y, -.05), (r * 1.12, .56, r * 1.18)); F.add(lambda P: smax(d0(P), y + .04 - P[:, 1], .02), hc).add(tore((0, y + .03, -.12), r * 1.2, .04, 1, 1.16), hc, .06).add(lambda P: np.maximum(np.abs(P[:, 0]) - .05, d0(P) - .07), 0xf2c531, .02, .006); s.F['tete'].append(F); p = A(0, y + .27, r * 1.02); M('verni', pose(tours([(0, .06, 0xc9302f), (.07, .055, 0xc9302f), (.07, .055, OR), (.15, .04, OR), (.17, 0, OR)], 8), p, (0, .35, 1)))
        elif h == 'cire':
            F = Forme('verni', .03, .4); d0 = ell((0, y - .04, -.05), (r * 1.1, .54, r * 1.12)); F.add(lambda P: smax(d0(P), y - P[:, 1], .02), hc).add(cap((0, y + .03, .1), (0, y - .1, -.5), r * 1.2, r * 1.05, (1, .07, 1)), hc, .05); s.F['tete'].append(F)
        elif h == 'bonnet':
            F = Forme('tissu', .03, .45); d0 = ell((0, y - .06, -.05), (r * 1.12, .62, r * 1.14)); F.add(lambda P: smax(d0(P), y - P[:, 1], .02), hc).add(tore((0, y + .05, -.05), r * 1.1, .085, 1, 1.03), fonce(hc, .12), .02, .006).add(ell((0, y + .64, -.05), .15), 0xffffff, .02, .008); s.F['tete'].append(F)
        elif h == 'noeud':
            F = Forme('tissu', .026, .5); 
            for x in (-1, 1): F.add(cap((.36 + x * .05, y + .2, .22), (.36 + x * .28, y + .24 - x * .12, .2), .05, .15, (1, 1, .55)), 0xe23f6c, .03)
            F.add(ell((.36, y + .2, .25), (.075, .08, .08)), 0xb82650, .02, .006); s.F['tete'].append(F)
        if h in ('casquette', 'chantier', 'pompier', 'cire', 'bonnet'): f0 = s.F['tete'][0]; f0.cut(lambda P: np.maximum(d0(P) + .01, y + .1 - P[:, 1]), .02); f0.ops[-1] = ('-', lambda P: np.maximum(np.hypot(P[:, 0], (P[:, 2] + .05) / 1.03) - r * 1.35 if s.L['t'] in ('poulpe',) else d0(P) - .02, y + .1 - P[:, 1]), None, .02, None)
    # ---------- queue ----------
    def queue(s):
        q, c, m, L = s.L.get('q'), s.c, s.m, s.L
        if not q: return
        F = Forme(s.fur, .035, .4); s.F['queue'].append(F); g = np.random.default_rng(2)
        if q == 'touffu': F.add(chain([(0, 0, .1), (0, -.12, -.35), (0, .0, -.8), (0, .35, -1.15), (0, .72, -1.3)], [.12, .24, .34, .27, .04], .08), c); F.paint(lambda P: .3 - P[:, 1] - .1 * np.sin(np.arctan2(P[:, 0], P[:, 2] + 1.2) * 6) + 0 * P[:, 0], m, .04) ; F.paint(lambda P: P[:, 2] * 0 + (P[:, 2] > -.75) * 1. + .3 - P[:, 1], m, .04)
        elif q == 'panache': F.add(chain([(0, 0, .1), (0, .05, -.45), (0, .5, -.78), (0, 1.1, -.76), (0, 1.55, -.95), (0, 1.55, -1.3)], [.13, .27, .37, .42, .34, .14], .1), c); F.paint(ell((0, .9, -1.2), (.16, .9, .3)), clair(c, .3), .1, .7)
        elif q == 'long': F.add(chain([(0, 0, .1), (0, -.25, -.4), (0, -.2, -.85), (0, .25, -1.05), (0, .7, -.95), (0, .85, -1.15)], [.12, .12, .12, .12, .115, .1], .05), c); [F.paint(lambda P, y=y: np.abs(P[:, 1] - y) - .05 + (P[:, 2] > -.8), L['raies'], .02) for y in (.1, .34, .58) if L.get('raies')]; F.paint(ell((0, .9, -1.2), .2), m, .05)
        elif q == 'lion': F.add(chain([(0, 0, .1), (0, -.3, -.4), (0, -.25, -.85), (0, .2, -1.1)], [.1, .09, .08, .07], .05), c).add(cap((0, .2, -1.1), (0, .56, -1.2), .19, .04), L['crin'], .05, .02)
        elif q == 'anneaux':
            P_ = [(0, 0, .1), (0, -.2, -.35), (0, -.12, -.8), (0, .25, -1.15), (0, .65, -1.3)]; F.add(chain(P_, [.14, .22, .26, .23, .08], .06), c); f = lambda P: np.arctan2(P[:, 1] - .7, -P[:, 2] - .1); F.paint(lambda P: np.sin(f(P) * 13 + .6) * .06 + .015, L['masque'], .02)
        elif q == 'plate': F.fur = 0; F.mat = 'peau'; F.add(chain([(0, 0, .15), (0, -.3, -.2)], [.2, .16], .03), c).add(ell((0, -.46, -.72), (.4, .075, .66), -.12), 0x5b4334, .06, .03); F.post.append(lambda P, C: C * np.where((np.abs(np.sin(P[:, 0] * 22 + P[:, 2] * 22)) < .25) | (np.abs(np.sin(P[:, 0] * 22 - P[:, 2] * 22)) < .25), np.where(P[:, 2] < -.25, .65, 1), 1)[:, None]); F.res, F.keep = .026, .5
        elif q == 'loutre': F.add(chain([(0, 0, .15), (0, -.35, -.3), (0, -.5, -.8), (0, -.42, -1.3)], [.26, .22, .15, .04], .06), c)
        elif q == 'pompon': [F.add(ell(tuple(g.normal(0, .09, 3)), .16), 0xffffff, .05) for _ in range(9)]
        elif q == 'vache': F.add(chain([(0, .1, .1), (0, -.1, -.22), (0, -.5, -.3)], [.06, .05, .045], .03), c).add(cap((0, -.5, -.3), (0, -.78, -.34), .11, .03), fonce(L.get('taches', c), .3), .04, .02)
        elif q == 'tirebouchon': s.F['queue'].clear(); s.met('queue', 'peau', fil([(math.sin(a) * .12, .1 + math.cos(a) * .12, -.02 - a * .035) for a in np.linspace(0, 10, 34)], [.05] * 30 + [.04, .03, .02, .008], c, 7))
        elif q == 'plumes':
            for i in range(-2, 3): F.add(cap((i * .06, .0, .05), (i * .2, -.08 - abs(i) * .03, -.5 + abs(i) * .08), .13, .1, (1, .4, 1)), L.get('dos', c if L['t'] != 'hibou' else fonce(c, .15)), .03)
        else: F.add(cap((0, .02, .08), (0, .1, -.24), .15, .06), c)
        if q == 'court' and L['t'] == 'cerf': F.paint(lambda P: P[:, 1] - .03, m, .05)
    # ---------- assemblage ----------
    def tout(s):
        s.corps(); s.habits(); s.bras(); s.tete(); s.queue(); w = s.w; ox = {'poulpe': .52, 'poisson': .66}.get(s.L['t'], .62) * w
        g = lambda P, C, k: C * (1 + .07 * np.sin(P[:, 0] * 9 + 3 * np.sin(P[:, 1] * 7 + k)) * np.sin(P[:, 2] * 8 + P[:, 1] * 5))[:, None]
        B = {'corps': ((-1.75, -.05, -1.9), (1.75, s.hy, 1.7)), 'tete': ((-1.75, -1.1, -1.35), (1.75, 1.95, 1.75)), 'bras': ((-.85, -1.65, -.85), (.85, .55, .9)), 'queue': ((-.8, -1.0, -1.75), (.8, 2.1, .5))}; O = {}
        for ou, L in s.F.items():
            if not L: continue
            oc = [f.d for f in L]
            for f in L:
                if f.mat == 'poil': f.post.append(lambda P, C: g(P, C, 1))
                m = mailler(f, *B[ou], oc, 0 if ou == 'corps' else None)
                if m: O.setdefault(ou, {}).setdefault(f.mat, []).append(m)
        for ou, D in s.P.items():
            for mat, L in D.items(): O.setdefault(ou, {}).setdefault(mat, []).extend(L)
        pos = {'corps': (0, 0, 0), 'tete': (0, s.hy, .06), 'paup': tuple(map(float, s.pp)), 'bras': (ox, 1.66, .03), 'queue': (0, .72, -.62 * w)}; R = {}
        for ou, D in O.items():
            R[ou] = (pos[ou], {mat: joindre(L) for mat, L in D.items()})
        return s.n, R, s.L.get('s', 1), s.ht
def joindre(L):
    V, N, C, T, b = [], [], [], [], 0
    for v, n, c, t in L:
        t = np.asarray(t); n = np.array(n, dtype=float); nul = ~(np.linalg.norm(n, axis=1) > .5)
        if nul.any():  # pli où le calcul de la normale s’annule : on prend la moyenne des faces voisines
            q = v[t]; g = np.cross(q[:, 1] - q[:, 0], q[:, 2] - q[:, 0]); g *= np.where(np.einsum('ij,ij->i', g, np.nan_to_num(n)[t].sum(1)) < 0, -1, 1)[:, None]; m = np.zeros_like(n)
            for i in range(3): np.add.at(m, t[:, i], g)
            n[nul] = (m / np.maximum(np.linalg.norm(m, axis=1, keepdims=True), 1e-12))[nul]; n[~(np.linalg.norm(n, axis=1) > .5)] = (0, 1, 0)
        a = v[t]; fn = np.cross(a[:, 1] - a[:, 0], a[:, 2] - a[:, 0]); k = np.linalg.norm(fn, axis=1) > 1e-9; w = np.einsum('ij,ij->i', fn, n[t].sum(1)) < 0; t = np.where(w[:, None], t[:, ::-1], t)[k]
        V.append(v); N.append(n); C.append(c); T.append(t + b); b += len(v)
    return np.concatenate(V), np.concatenate(N), np.clip(np.concatenate(C), 0, 1), np.concatenate(T)
def faire(n):
    try: return Bete(n).tout()
    except Exception as e: import traceback; traceback.print_exc(); print('ERREUR', n, e); return None

VILLE = 'cow rabbit cat bear goose fox goat squirrel raccoon seal giraffe owl panda deer pig koala beaver penguin lion elephant'
FORET = 'hedgehog wolf bear2 owl2 deer2 squirrel2 rabbit2 bear3 doe mole fox2 owl3 badger bee boar marmot beaver2 lynx bear4 deer3'
MER = 'turtle octopus dolphin crab seal2 gull pelican otter walrus starfish whale grouper shrimp turtle2 herring seal3 sealion dolphin2 crab2 octopus2'
if __name__ == '__main__':
    cible, noms = sys.argv[1], sys.argv[2:]; lots = {cible: noms} if noms else {f'{cible}/habitants_{k}.glb': v.split() for k, v in (('ville', VILLE), ('foret', FORET), ('mer', MER))}
    from lib import Node, write_glb
    with ProcessPoolExecutor(4) as ex:
        R = {l: [ex.submit(faire, n) for n in v] for l, v in lots.items()}
        for l, fs in R.items():
            racines = []
            for r_ in fs:
                n, P, taille, ht = r_.result(); r = Node(n); N = {'': r}
                for ou in ('corps', 'tete', 'paup', 'bras', 'queue'):
                    if ou not in P: continue
                    pos, D = P[ou]; k = Node(ou, pos, N['tete'] if ou == 'paup' else r); N[ou] = k
                    for mat, (v, no, c, t) in D.items(): k.parts[mat] = [v, no, np.zeros((len(v), 2)), [tuple(q) for q in c], [tuple(q) for q in t]]
                racines.append(r)
            write_glb(l, racines, nouv=True)
