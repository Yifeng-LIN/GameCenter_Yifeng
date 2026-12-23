# Le Campus de l’énergie

Jeu dans `game/campus/` : visite à pied d’un site réel, avec les deux canetons, puis entrée dans la salle de travail (`game/bureau/`). Accès par mot de passe, comme Le Jeu du 95.

- `game/campus/data/campus.enc` : modèle chiffré (AES-GCM, clé tirée du mot de passe). Son générateur Blender n’est pas dans ce dépôt ; aucune image ni position du site ne doit y être ajoutée. `chiffre.py` assemble et chiffre le fichier.
- `coffre.js` : mot de passe et lecture. `monde.js` : image (lumière du ciel couvert calculée d’avance par sommet, vitrages, garde-corps, plantes). `marche.js` : où l’on peut marcher (deux niveaux, escaliers tournants, rampe). `main.js` : canetons, caméra, étoiles, portes.
- Données : IGN (BD TOPO, LiDAR HD, licence ouverte Etalab 2.0). Matières et ciel : Poly Haven (CC0).
- Essais : `window.__campus` (`arret = true`, `image(1/60)`, `pose(x, z, niveau)`, `robot = (I) => …`).

## La porte et la salle
- La porte (`qui()` dans `main.js`) demande « Qui es-tu ? » puis la classe si elle n’est pas connue. Les prénoms, les classes et la place de la porte sont **seulement** dans `campus.enc` : ne jamais les écrire dans ce dépôt.
- La classe donne le niveau : 1 = CP-CE1 (sans chronomètre), 2 = CE2-CM1, 3 = CM2 et plus. Le choix passe par `sessionStorage['campus.entre']` ; sans lui, `bureau/` renvoie vers `campus/`. Une sauvegarde par joueur : `duckcity.bureau-0`, `-1`, `-2` (quelqu’un d’autre).
- `game/bureau/maths.js` : les 8 jeux de calcul. `missions.js` : leurs histoires. `bureau.js` : la salle. Le panneau dessine en relief (`js/table3d.js`) et ne connaît que ses propres commandes (pas de `bezierCurveTo`, par exemple).
- `game/campus/data/vue.enc` : vue chiffrée du site derrière les vitres.
- Essais : `window.__petit` (`boucle = () => {}`, `pas(1/60)`, `image()`, `defi(DEFIS.toit, f)`, `panel.inst._auto()`).
