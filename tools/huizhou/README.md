# La Fête des lanternes (Huizhou, Chine)

Jeu dans `game/huizhou/` : le quartier de la résidence 万象府, à Henan'an, et quatre jeux (lanternes, raviolis, bateau-dragon, danse du dragon), trois niveaux chacun, puis une grande fête. On y va en avion depuis le Carrefour des jeux.

| Étape | Commande |
|---|---|
| Télécharger | `python tools/huizhou/fetch.py /tmp/hz` |
| Préparer le quartier | `python tools/huizhou/prep.py /tmp/hz game/huizhou/data` (numpy, pillow, shapely) |
| Carte du monde du GPS | `python tools/huizhou/monde.py /tmp/ne game/jeu95/gps/monde.webp` (fichiers `ne_50m_land`, `lakes`, `rivers_lake_centerlines`, `glaciated_areas` en geojson) |

Sources : OpenStreetMap (© les contributeurs, ODbL) pour les rues, l'eau, les parcs, le contour du centre commercial, l'école et la place du stade ; Terrain Tiles pour les collines ; Natural Earth (domaine public) pour la carte du monde. Aucune image ni aucun modèle de Google ou de Baidu.

À peu près seulement : la forme et la place des 9 tours, les portes, le jardin, les tours voisines, le village, les boutiques, les arbres, le dessin du stade. La piste d'avion est inventée.

Code : `monde.js` (quartier et obstacles), `modeles.js` (petits modèles), `scene.js` (lumière), `jeux.js` (les quatre jeux), `main.js` (balade, avion, menus, sauvegarde `huizhou.save`). Échelle : 1,6 unité par mètre. Essais : `window.__hz`.

Côté carrefour : `game/jeu95/avion.js`. La place de l'avion n'est écrite nulle part : elle est cherchée au chargement sur un terrain libre.
