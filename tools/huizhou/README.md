# La Fête des lanternes (Huizhou, Chine)

Jeu dans `game/huizhou/` : le quartier de la résidence 万象府, à Henan'an, et quatre jeux (lanternes, raviolis, bateau-dragon, danse du dragon), trois niveaux chacun, puis une grande fête. On y va en avion depuis le Carrefour des jeux.

| Étape | Commande |
|---|---|
| Télécharger | `python tools/huizhou/fetch.py /tmp/hz` |
| Contours des maisons | `uvx overturemaps download --bbox=114.405,23.005,114.475,23.085 -f geojson --type=building -o /tmp/hz/bat.geojson` |
| Préparer le quartier | `python tools/huizhou/prep.py /tmp/hz game/huizhou/data` (numpy, pillow, shapely) |
| Carte du monde du GPS | `python tools/huizhou/monde.py /tmp/ne game/jeu95/gps/monde.webp` (fichiers `ne_50m_land`, `lakes`, `rivers_lake_centerlines`, `glaciated_areas` en geojson) |

Sources : OpenStreetMap (© les contributeurs, ODbL) pour les rues, l'eau, les parcs, le contour du centre commercial, l'école et la place du stade ; Overture Maps pour le contour des maisons (OpenStreetMap, et « East Asian buildings » de Shi et autres, 2024, CC BY 4.0) ; Terrain Tiles pour les collines ; Natural Earth (domaine public) pour la carte du monde. Aucune image ni aucun modèle de Google ou de Baidu : leurs vues ont seulement été regardées pour comparer.

Placé à la main et comparé à des photos : les onze immeubles de la résidence (nombre, place, sens, plan en T, couleurs, balcons), l'anneau de boutiques à deux étages, la grande porte sur la rue Cuizhu 4, les trois autres portes, la rue Wenzhu 5 et sa piste cyclable rouge, la ruelle du sud, le terrain vide à l'ouest, les barres de l'autre côté du ruisseau.

印象城 (`game/huizhou/incity.js`), refait à l'œil d'après des photos et la vue du ciel : deux ailes autour d'une rue ouverte, couches orange, étages blancs arrondis, grand écran, losange 山姆, panneau blanc du sud, totem, parking rayé et dômes sur le toit, place colorée au nord. Deviné : la place exacte de la grande roue, du manège et du bateau, les hauteurs, l'intérieur de la rue, les affiches.

Deviné : le nombre d'étages des immeubles, la hauteur de toutes les autres maisons (d'après leur taille et leur quartier), le jardin intérieur, les noms des boutiques, les tours des quartiers trop récents pour les données, l'hôpital, le dessin du stade, les arbres. La piste d'avion est inventée : elle est posée sur le terrain vide à l'est du centre commercial.

On peut se promener dans 2,6 × 2,3 km ; au-delà, les maisons sont de simples boîtes à leur vraie place.

Code : `monde.js` (quartier et obstacles), `modeles.js` (petits modèles), `scene.js` (lumière), `jeux.js` (les quatre jeux), `main.js` (balade, avion, menus, sauvegarde `huizhou.save`). Échelle : 1,6 unité par mètre. Essais : `window.__hz`.

Côté carrefour : `game/jeu95/avion.js`. La place de l'avion n'est écrite nulle part : elle est cherchée au chargement sur un terrain libre.
