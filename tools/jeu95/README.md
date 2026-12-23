# Le Jeu du 95

Jeu dans `game/jeu95/`. La ville est construite à partir de données publiques, sans image Google :

- IGN (licence ouverte Etalab 2.0) : BD TOPO (bâtiments, routes, voie ferrée), LiDAR HD (relief, hauteur des toits et des arbres), BD ORTHO (couleurs) ;
- OpenStreetMap (© les contributeurs, ODbL) : rues, chemins, passages piétons, étangs, terrains de sport.

Le crédit est affiché dans « Commandes ». Les noms des écoles ne sont écrits nulle part.

| Étape | Commande |
|---|---|
| Télécharger | `python tools/jeu95/fetch.py /tmp/w` |
| Préparer la carte (3 min) | `python -I tools/jeu95/prep.py /tmp/w game/jeu95/data` (numpy, pillow, scipy, shapely, pyproj, tifffile) |
| Modèles | `python tools/jeu95/modeles.py game/assets/jeu95/karts.glb` (`bpy`, voir `tools/monde/README.md`) |
| Voitures garées | `python tools/jeu95/voitures.py game/assets/jeu95/voitures.glb` (`bpy`) |
| Relief des maisons proches | calculé dans le jeu par `maisons.js`, posé sur la façade peinte de `facades.py` |
| Façades | `python tools/jeu95/facades.py game/assets/monde game/assets/jeu95/facades.webp` |
| Route du ciel (drone) | `python tools/jeu95/vol_dl.py /tmp/vol` puis `python tools/jeu95/vol_prep.py /tmp/vol game/jeu95/vol` (IGN : BD ORTHO, relief et BD TOPO) |
| Cartes du GPS | `python tools/jeu95/gps_dl.py /tmp/gps` puis `python tools/jeu95/gps_carte.py /tmp/gps` (IGN : Plan IGN sans ses petits noms, photos du ciel), à copier dans `game/jeu95/gps/` |
| Carrefour des jeux | `python tools/jeu95/carrefour.py game/assets/jeu95/carrefour.glb` (`bpy`) |
| Fêtes foraines | `python tools/jeu95/foire.py game/assets/jeu95/foire.glb` (`bpy`) |

Fêtes foraines : `foire_modeles.js` (places sur les parkings OpenStreetMap, câbles, décor), `foire.js` (les 5 sortes d’attractions, jouées pendant la balade ; `__95.FO` pour les essais).

Carrefour des jeux : `carrefour.js` (un véhicule par jeu de la page d’accueil, liste `DEPARTS`), `vol.js` (survol de 11 km, chargé quand on monte dans le drone). Les positions sont dans `data/carrefour.enc`, chiffré comme le décor : sa source n’est pas dans ce dépôt et ses coordonnées ne doivent être écrites nulle part. Pour ajouter un jeu : une ligne dans `DEPARTS` et une place dans la source chiffrée.

GPS : `gps.js` s’ouvre avant chaque départ. `DESTINATIONS` donne, pour chaque décor, le véhicule, le vrai endroit de France et l’adresse (`../vacances/?jeu=ski` entre directement dans une activité). Le point de départ et les routes en voiture sont dans le fichier chiffré.

Code : `sol.js` (relief et sol), `ville.js` (maisons), `semis.js` (arbres, voitures, lampadaires), `monde.js` (tout assembler, obstacles, train), `conduite.js` (karts et patins), `jeux.js` (les 6 activités), `main.js` (balade, menus, plan).

Échelle : 1,6 unité par mètre. Essais : `window.__95` (`arret = true`, `image(1/60)`, `lance('gp')`, `robot = (I) => …`).

`game/jeu95/data/decor.enc` : décor détaillé chiffré (AES-GCM, clé tirée du mot de passe d’entrée par PBKDF2). Sa source n’est pas dans ce dépôt ; `game/jeu95/ecole.js` le lit et retire de la carte ce qu’il remplace.

Retouche du relief : devant la fontaine du village, 16 points de `relief.png` ont été abaissés au niveau de la place (la maille de 2,5 m débordait sur le mur). Après un nouveau `prep.py`, refaire cette retouche avec le générateur du décor.

## Entrée du site, trajets, repères (23 décembre 2026)

- `game/index.html` ouvre `jeu95/?entree` : on est tout de suite au carrefour, sans page de titre. `jeu95/` garde la page de titre et la reprise.
- Trajets des véhicules : `allure()` dans `carrefour.js`, 20 secondes au total (5 pour partir, 10 en route, 5 pour arriver).
- Flèches, boussole, GPS, touches, plein écran et « ? » : `game/js/repere.js`, branché par `reperes()` dans `main.js`.
- Itinéraires : `guide.js` ne traverse jamais un mur (`W.mur.passe`).
- Vue : elle suit le cap du joueur (`o.yaw`), qu’un mur ne change pas (`main: true` dans `conduis`). Devant un mur, `game/js/coupe.js` coupe net ce qui cache le caneton.

## Plein écran et trajets

- `game/index.html` reste toujours ouverte et montre les jeux dans un cadre : le plein écran porte sur elle, donc il ne s’arrête pas quand on change de jeu. `js/frais.js` y ramène une page de jeu ouverte seule (sauf iPhone et robots de test). En plein écran, Échap ouvre le menu du jeu ; F, ou Échap gardé appuyé, quitte le plein écran.
- Chaque véhicule fait 5 s de départ, 10 s de route, 5 s d’arrivée (`allure`, `fin`, `moments` dans `carrefour.js`) et finit posé : `degage` cherche un endroit sans mur ni arbre sur l’approche, `posePiste` y met la piste et l’affiche du jeu.
