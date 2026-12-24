# Le Chantier de la tour Eiffel (`game/eiffel/`)

Page à ouvrir : `eiffel/` (arrivée sur le terrain vide). `eiffel/?etape=plans|chantier|jumeau` ouvre une étape.

- `structure.js` : modèle de calcul, sans affichage. Poutres 3D à 12 degrés de liberté (376 nœuds, 1 680 barres), Cholesky bande, 12 modes propres, vent, neige, foule, chaleur, séisme (accélérogramme synthétique, réponse modale, amortissement 2 %). Tout est linéaire.
- `tour.js` : une seule maille ; déplacements et contraintes passent par deux textures. Calendrier de montage : `CAL`, `jourH`, `hauteurJ`.
- `site.js` : fondations, échafaudages, grues, météo, visiteurs.
- `paris.js` : le décor (îlots haussmanniens regroupés en 6 mailles, façades peintes sur canevas, Seine, ponts, Champ-de-Mars, Trocadéro de 1878 ou d’aujourd’hui, horizon). Arbres : `arbres.webp`, photographies du kit sous trois angles, faites par `arbres.cjs` puis `arbres.py`.
- `vie.js` : ouvriers, charrettes, baraques, grains (poussière, étincelles, fusées), bruits.
- `defis.js` : sept missions du jumeau, étoiles dans `eiffel.save` (`defis`). Les valeurs viennent du calcul ; seuls les mouvements affichés sont grossis, et c’est écrit.
- Cadrages du chantier : `FILM` dans `main.js`.
- `main.js` : étapes, essais (`ESSAIS`), phases (`PH`), commandes. Sauvegarde : `localStorage eiffel.save`. Essais : `window.__eiffel` (`arret = true`, puis `image(dt)` et `rend()`).

## Données et hypothèses
- Cotes : 124,90 m et 74,24 m au sol, étages à 57,63 / 115,73 / 276,13 m, piliers à 54° (Wikipédia, « Tour Eiffel »). La courbe au-dessus du premier étage est approchée.
- Dates : 28/01/1887 début, 01/07/1887 piliers, 07/12/1887 jonction au premier étage, 01/04/1888 premier étage, 14/08/1888 deuxième, 15/03/1889 campanile, 31/03/1889 fin. Les sources diffèrent de quelques jours. Dates des arches et de la fin du fût : estimées.
- Sections des barres : estimées. Charpente 6 100 t + planchers 2 400 t. Limite du fer : 240 MPa (valeur usuelle retenue).
- Contrôles : 0,39 Hz calculé pour 0,32 Hz mesuré ; environ 16 cm au sommet à 214 km/h (13 cm d’amplitude observée en 1999, prise au vent réglée là-dessus) ; +15 cm pour +40 °C.
- Un pilier seul de 25 m reste appuyé partout ; vers 37 m le pied arrière se soulève, ce qui retrouve le besoin historique d’échafaudages à 30 m.
- Non calculés : flambage, plasticité, fatigue, sol, montage par phases.
