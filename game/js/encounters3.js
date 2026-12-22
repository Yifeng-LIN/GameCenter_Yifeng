// Deux nouveaux grands mondes : la Forêt et le Monde sous-marin.
// Chaque réponse se valide avec un bouton (jamais automatiquement).
// Niveau visé : enfants d’environ 10 ans — il faut réfléchir, mais tout est expliqué.
import { H } from './dessin.js';

const STATS = 'Probabilités';
const RISK = 'Risque et sécurité';

// ───────────────────────── LA FORÊT ─────────────────────────
export const FOREST_ENCOUNTERS = [
  // ① Échantillon : estimer le nombre d’arbres malades
  {
    id: 'fo1', icon: '🌲', title: 'Combien d’arbres sont malades ?', tech: STATS, level: 2, zone: 'f_sample', world: 'forest',
    npc: 'Madame Hérisson la garde forestière',
    intro: 'Ma forêt a 300 arbres. Certains ont une maladie des feuilles, mais je n’ai pas le temps de tous les examiner ! Si je regarde seulement quelques arbres pris au hasard, est-ce que je peux deviner combien il y en a de malades en tout ?',
    goal: 'Examine des arbres au hasard (au moins 30), puis choisis ton estimation et appuie sur « ✅ Valider mon estimation ».',
    note: { title: 'Un échantillon au hasard ressemble au tout', text: 'Si 1 arbre sur 5 est malade dans ton échantillon, alors environ 1 arbre sur 5 est malade dans toute la forêt. Plus l’échantillon est grand, plus l’estimation est fiable.', real: 'Les sondages, les contrôles de qualité dans les usines et les comptages d’animaux sauvages utilisent des échantillons.' },
  },

  // ② Arbre de décision : reconnaître les empreintes
  {
    id: 'fo2', icon: '🐾', title: 'Les empreintes dans la boue', tech: 'Arbre de décision', level: 3, zone: 'f_tracks', world: 'forest',
    npc: 'Monsieur Loup le pisteur',
    intro: 'Des animaux passent la nuit près du village. Je veux une caméra qui reconnaît leurs empreintes toute seule, avec seulement DEUX questions. Quatre animaux : le renard, le lynx, l’ours et le blaireau. Quelles questions faut-il poser, et dans quel ordre ?',
    goal: 'Choisis la 1re question et la 2e question. Chaque feuille de l’arbre doit garder UN seul animal. Puis appuie sur « ✅ Tester mon arbre ».',
    note: { title: 'La meilleure première question sépare le plus', text: 'Un bon arbre de décision commence par la question qui coupe le groupe le mieux. Toutes les questions ne se valent pas : certaines laissent des animaux mélangés.', real: 'Les applis qui reconnaissent les oiseaux ou les plantes, et les médecins qui suivent une liste de questions, utilisent des arbres de ce genre.' },
  },

  // ③ Risque : où mettre les 2 tours de guet contre le feu
  {
    id: 'fo3', icon: '🔥', title: 'Les tours de guet contre le feu', tech: RISK, level: 3, zone: 'f_fire', world: 'forest',
    npc: 'Capitaine Ourse la pompière',
    intro: 'L’été, il peut y avoir des feux de forêt. Je n’ai que DEUX tours de guet. Certaines zones prennent feu souvent, d’autres rarement. Et un feu près de l’école, c’est bien plus grave qu’un feu près d’un vieux rocher. Où placer mes tours ?',
    goal: 'Pour chaque zone, risque = probabilité × gravité. Choisis les 2 zones au plus grand risque avec « 🗼 Mettre / enlever une tour », puis « ✅ Valider ».',
    note: { title: 'Risque = probabilité × gravité', text: 'Un danger fréquent mais sans conséquence n’est pas forcément le plus important. Un danger moyen près de quelque chose de précieux peut être pire. On multiplie les deux pour comparer.', real: 'Les pompiers, les villes et les assurances classent les risques comme ça pour mettre leurs moyens là où c’est le plus utile.' },
  },

  // ④ Réseau de neurones : régler le seuil du piège photo
  {
    id: 'fo4', icon: '📷', title: 'Le piège photo intelligent', tech: 'Réseau de neurones', level: 3, zone: 'f_camera', world: 'forest',
    npc: 'Mademoiselle Chouette la photographe',
    intro: 'Mon piège photo a une petite IA. Pour chaque photo, elle donne un « score de loup » de 0 à 100 : plus il est haut, plus elle pense que c’est un loup. Mais à partir de quel score faut-il prévenir les bergers ? Trop bas : fausses alertes. Trop haut : un loup passe sans qu’on le voie !',
    goal: 'Règle le seuil d’alerte. Il ne doit manquer AUCUN loup, avec au maximum 1 fausse alerte. Puis appuie sur « ✅ Valider le seuil ».',
    note: { title: 'Une IA donne un score, c’est nous qui choisissons le seuil', text: 'L’IA ne dit pas « oui » ou « non » : elle dit « je suis sûre à 70 % ». En choisissant le seuil, on choisit entre rater des choses importantes et avoir des fausses alertes. Une IA n’est presque jamais parfaite.', real: 'Les filtres anti-spam, les détecteurs de fraude bancaire et les aides au diagnostic médical ont tous un seuil choisi par des humains.' },
  },

  // ⑤ Diversité génétique : replanter une forêt qui résiste aux maladies
  {
    id: 'fo5', icon: '🌱', title: 'Replanter une forêt solide', tech: 'Diversité génétique', level: 2, zone: 'f_seeds', world: 'forest',
    npc: 'Grand-père Cerf le jardinier',
    intro: 'Une partie de la forêt a brûlé, je dois replanter 10 arbres. J’ai trois sortes de graines : le chêne, le hêtre et le pin. Chaque sorte a ses gènes, et chaque année une maladie peut toucher UNE sorte. Le chêne pousse le plus vite… alors je plante seulement des chênes ?',
    goal: 'Choisis combien de graines de chaque sorte (10 en tout). Il faut au moins 4 chênes pour que la forêt repousse vite, mais une maladie ne doit jamais tuer plus de la moitié des arbres. Teste avec « 🎲 Simuler 20 ans », puis « ✅ Valider ma forêt ».',
    note: { title: 'La diversité protège', text: 'Si tous les arbres ont les mêmes gènes, une seule maladie peut tout détruire. Avec plusieurs sortes, une maladie n’en touche qu’une partie. C’est comme ne pas mettre tous ses œufs dans le même panier.', real: 'Les agriculteurs et les forestiers mélangent les variétés, et les banques de graines gardent beaucoup de variétés différentes pour l’avenir.' },
  },
];

// ─────────────────────── LE MONDE SOUS-MARIN ───────────────────────
export const OCEAN_ENCOUNTERS = [
  // ① Régression : le corail blanchit quand l’eau chauffe
  {
    id: 'oc1', icon: '🪸', title: 'Le corail qui devient blanc', tech: 'Régression linéaire', level: 3, zone: 'o_coral', world: 'ocean',
    npc: 'Docteur Tortue la biologiste',
    intro: 'Quand la mer devient trop chaude, le corail perd ses couleurs et devient blanc : il est malade. J’ai mesuré la part de corail blanc pour différentes températures. Si la mer monte à 32 °C, combien de corail sera malade ? Il faut le savoir pour le protéger à temps.',
    goal: 'Règle la pente pour que la droite passe au plus près des points, puis choisis ta prévision pour 32 °C et appuie sur « ✅ Valider ».',
    note: { title: 'Prolonger une droite pour prévoir', text: 'Quand des points sont presque alignés, on trace la droite qui passe au milieu. En la prolongeant, on peut prévoir ce qui se passera pour une valeur qu’on n’a pas encore mesurée.', real: 'Les scientifiques du climat prévoient ainsi l’effet de la chaleur sur les récifs, les glaciers et les récoltes.' },
  },

  // ② Apprentissage par renforcement : explorer ou exploiter
  {
    id: 'oc2', icon: '🤖', title: 'Le robot ramasseur de plastique', tech: 'Apprentissage par renforcement', level: 3, zone: 'o_robot', world: 'ocean',
    npc: 'Monsieur Poulpe l’ingénieur',
    intro: 'Mon robot plongeur ramasse le plastique au fond de la mer. Il y a trois zones, A, B et C, mais je ne sais pas laquelle en a le plus : ça change un peu à chaque plongée. Le robot doit apprendre en essayant. Aide-le à trouver la meilleure zone !',
    goal: 'Fais plonger le robot dans les zones (au moins 12 plongées), observe la moyenne de chaque zone, puis choisis la meilleure et appuie sur « ✅ C’est la meilleure zone ».',
    note: { title: 'Explorer, puis exploiter', text: 'Au début, il faut essayer chaque zone plusieurs fois (explorer), car une seule plongée peut être un coup de chance. Ensuite on va surtout dans la meilleure (exploiter). C’est comme ça qu’un robot apprend par renforcement.', real: 'Les robots de nettoyage, les applis qui choisissent quelle vidéo te proposer et les essais de médicaments utilisent ce compromis.' },
  },

  // ③ Probabilités : capture-recapture pour compter les tortues
  {
    id: 'oc3', icon: '🐢', title: 'Combien de tortues dans la baie ?', tech: STATS, level: 3, zone: 'o_turtles', world: 'ocean',
    npc: 'Madame Dauphine la gardienne',
    intro: 'On ne peut pas compter les tortues d’un coup : elles nagent partout ! Les scientifiques ont une astuce. Lundi, on met une petite étiquette sur 20 tortues et on les relâche. Mardi, on regarde 30 tortues au hasard et on compte combien ont une étiquette.',
    goal: 'Fais l’étape 1 (étiqueter) et l’étape 2 (observer). Puis choisis combien de tortues vivent dans la baie et appuie sur « ✅ Valider ».',
    note: { title: 'Capture-recapture : une proportion pour compter', text: 'Si 1 tortue observée sur 5 porte une étiquette, alors les 20 tortues étiquetées sont environ 1/5 de toutes les tortues. Donc il y en a environ 20 × 5 = 100.', real: 'Les biologistes comptent ainsi les poissons, les papillons, les oiseaux et même les ours dans les forêts.' },
  },

  // ④ ADN environnemental : qui vit dans cette eau ?
  {
    id: 'oc4', icon: '🧪', title: 'L’ADN caché dans l’eau', tech: 'ADN', level: 3, zone: 'o_edna', world: 'ocean',
    npc: 'Professeur Crabe le chimiste',
    intro: 'Chaque animal laisse dans l’eau de minuscules morceaux de son ADN. J’ai pris un verre d’eau près des algues et j’ai lu un morceau d’ADN. Si c’est celui de l’hippocampe, une espèce très rare, il faut protéger cette zone ! Mais attention : la machine qui lit l’ADN fait parfois une petite erreur.',
    goal: 'Compare l’ADN de l’eau avec chaque animal de la bibliothèque (bouton « 🔬 Comparer »). Choisis l’animal qui a le plus de lettres identiques, puis « ✅ C’est lui ! ».',
    note: { title: 'L’ADN est comme un code-barres', text: 'Chaque espèce a sa propre suite de lettres. En comparant lettre par lettre, on trouve l’espèce la plus ressemblante, même s’il y a une petite erreur de lecture.', real: 'Avec l’ADN environnemental, les scientifiques découvrent quels animaux vivent dans une rivière ou une mer, sans même les voir.' },
  },

  // ⑤ Risque + marge de sécurité : les quotas de pêche
  {
    id: 'oc5', icon: '🎣', title: 'Pêcher sans vider la mer', tech: RISK, level: 3, zone: 'o_fish', world: 'ocean',
    npc: 'Capitaine Phoque le pêcheur',
    intro: 'Il y a 1000 poissons dans notre mer. Chaque bonne année, ils font des bébés et leur nombre grandit de 20 %. Mais 1 année sur 4 est mauvaise : pas de bébés. Le village a besoin d’au moins 100 poissons par an. Si on pêche trop, les poissons disparaissent… pour toujours.',
    goal: 'Choisis combien de poissons pêcher par an. Teste avec « 🎲 Simuler 100 futurs », puis « ✅ Fixer le quota ». Il faut au moins 100 poissons pour le village, et un risque de danger de 5 % au maximum (danger = moins de 300 poissons).',
    note: { title: 'Garder une marge de sécurité face au hasard', text: 'En moyenne, on pourrait pêcher un peu plus… mais les mauvaises années arrivent parfois plusieurs fois de suite. On garde une marge pour que les poissons survivent même quand on n’a pas de chance.', real: 'Les pays fixent chaque année des quotas de pêche avec ce genre de simulations, pour que la mer reste pleine de poissons.' },
  },
];
