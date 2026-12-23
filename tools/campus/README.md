# Le Campus en vrai

Jeu dans `game/campus/` : visite à pied d’un site réel, avec les deux canetons. Accès par mot de passe, comme Le Jeu du 95.

- `game/campus/data/campus.enc` : modèle chiffré (AES-GCM, clé tirée du mot de passe). Son générateur Blender n’est pas dans ce dépôt ; aucune image ni position du site ne doit y être ajoutée. `chiffre.py` assemble et chiffre le fichier.
- `coffre.js` : mot de passe et lecture. `monde.js` : image (lumière du ciel couvert calculée d’avance par sommet, vitrages, garde-corps, plantes). `marche.js` : où l’on peut marcher (deux niveaux, escaliers tournants, rampe). `main.js` : canetons, caméra, étoiles, portes.
- Données : IGN (BD TOPO, LiDAR HD, licence ouverte Etalab 2.0). Matières et ciel : Poly Haven (CC0).
- Essais : `window.__campus` (`arret = true`, `image(1/60)`, `pose(x, z, niveau)`, `robot = (I) => …`).
