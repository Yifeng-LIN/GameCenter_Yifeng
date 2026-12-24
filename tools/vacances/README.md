# La Base de Vacances : modèles

Avec un Python qui a `bpy` (voir `tools/monde/README.md`) :

- `python tools/vacances/loisirs.py game/assets/vacances/loisirs.glb` : village, ski, 4x4, bateau, et `sapins.glb`
- `python tools/vacances/parc.py game/assets/vacances/parc.glb` : îles du ciel, grotte, singes, fête foraine, luge, parapente

Le jeu est dans `game/vacances/`. Il réutilise le moteur de `game/js/` sans le modifier.

- `monde.js` : la carte ; `manege.js` : le parc de la fête et les rails
- `jeux.js` (ski, 4x4, bateau), `arbres.js` (parcours dans les arbres), `neige.js` (luge, parapente, boules de neige), `fete.js` (montagnes russes, autos tamponneuses, grande roue), `mondes.js` avec `plateforme.js` (îles, grotte, singes)
- `surprises.js` : fantôme du record (`vacances.fantome.<activité><niveau>`), baleine, ballon, podium
- `effets.js` : postures, particules, sons, halos et lanternes ; `scene.js` : lumière, moments de la journée, `lampe()` (phare ou lanterne sans ombre), `perce()` (matériau qui s’ouvre devant la caméra) ; `main.js` : promenade, menus, sauvegarde

Tests : `node tools/vacances/robots.js <port> tout 012` joue les 13 activités aux 3 niveaux ; `enfant` en 4e argument : robot lent et maladroit ; `chutes` en 5e argument : tombe de partout et vérifie que Bleuet reste visible.

Pour ajouter une activité : un objet `{ nom, fin, debut, maj, arrete, _etat }`, une ligne dans `LIEUX` (avec trois noms de niveaux) et une dans `A` (`main.js`), puis le nombre de médailles dans `game/index.html`.
