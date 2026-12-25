# Les Carroz : d’où viennent les données

`prepare.py` fabrique `game/carroz/data/` (environ 7 s, numpy et Pillow) :

    python3 -I tools/carroz/prepare.py /chemin/des/sources

Sources attendues dans ce dossier :

| Fichier | Origine |
| --- | --- |
| `mnt*.bil`, `mnh*.bil`, `loin.bil` | IGN, RGE ALTI et LiDAR HD, par `telecharge.py` (WMS de la Géoplateforme) |
| `bat.json`, `route.json` | IGN, BD TOPO (WFS, `batiment` et `troncon_de_route`) |
| `runs_gm.json`, `lifts_gm.json` | OpenSkiMap, limités à 46.0085–46.0595 N, 6.6335–6.7065 E |
| `m1.osm`, `m2.osm` | OpenStreetMap, API `map` (lacs, luge sur rail, lieux) |

Licences : OpenStreetMap et OpenSkiMap ODbL ; IGN Licence Ouverte 2.0. Les photos Panoramax (CC BY-SA 4.0) ont seulement servi à comparer.

Les pistes « monte ? » affichées à la fin sont dessinées vers le haut dans OpenStreetMap ; `reseau.js` les retourne.

Pour les tests : `window.__ca` (`arret = true`, puis `image(1/30)` fait avancer le jeu, `pilote` remplace les commandes).
