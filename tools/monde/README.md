# Chaîne d'outils des modèles 3D

Tous les modèles du jeu sont décrits par des scripts Python (pièces, assemblages, matières), jamais générés au hasard.

    pip install bpy==5.3.1 numpy pillow scikit-image scipy fast-simplification

| Script | Produit (`game/assets/monde/`) |
|---|---|
| `canard.py` | `canard.glb` : les canetons robots |
| `nature.py`, `feuilles.py` | `nature.glb` : arbres, rochers, coraux |
| `ville.py` | `ville.glb` : maisons, ponts, mobilier |
| `lieux.py` | `lieux.glb` : hôpital, phare, mairie, bateaux, objets des énigmes |
| `animaux.py` | `habitants_*.glb` : les 60 habitants (`python3 tools/monde/animaux.py game/assets/monde`) |
| `faune.py` | `faune.glb` : baleine, tortue, moutons, poissons |

`lib.py` : assemblage, ombres de contact, écriture GLB compacte. `sculpture.py` : sculpture par formes fondues.
Textures : Poly Haven (CC0), préparées par `textures.py`.
