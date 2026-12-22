// Les 60 défis de la ville, de la forêt et de l’océan : ici, les histoires et les notes du carnet.
// La façon de jouer de chaque défi est dans defis.js (30 premiers) et encounters4.js (les autres).
import { NEW_ENCOUNTERS } from './encounters2.js';
import { FOREST_ENCOUNTERS, OCEAN_ENCOUNTERS } from './encounters3.js';
import { FOREST2, OCEAN2 } from './encounters4.js';
import { DEFIS } from './defis.js';
import { EXPLAIN } from './explain.js';

const HISTOIRES = [
  // 1 ─ 强化学习①
  {
    id: 'rl1', icon: '🐕', title: 'Le chien-robot qui apprend à marcher', tech: 'Apprentissage par renforcement', level: 1, zone: 'farm',
    npc: 'Papi Meuh', intro: 'Mon chien-robot bouge dans tous les sens, il ne sait pas marcher ! Vous pouvez lui apprendre ? Quand il fait bien, félicitez-le ; quand il se trompe, corrigez-le.',
    goal: 'Quand le chien-robot « avance une patte », donne 👍 ; pour les autres gestes, donne 👎. Fais monter sa probabilité d’avancer au-dessus de 80 %.',
    note: { title: 'Apprentissage par renforcement = une récompense quand on réussit', text: 'Au début, le chien-robot essaie au hasard. À chaque récompense, il aime un peu plus ce geste. Plus il essaie, mieux il apprend.', real: 'Les robots qui apprennent à marcher, les voitures autonomes et l’IA qui joue au go utilisent l’apprentissage par renforcement.' },
  },

  // 2 ─ 线性回归①
  {
    id: 'lr1', icon: '🍎', title: 'Combien de paniers demain ?', tech: 'Régression linéaire', level: 1, zone: 'orchard',
    npc: 'Mamie Lapin du verger', intro: 'Le premier jour, j’ai cueilli 2 paniers de pommes, le deuxième jour 4 paniers. Tu peux tracer une droite pour deviner combien j’en cueillerai les jours suivants ?',
    goal: 'Règle la « pente » et le « point de départ » pour que la droite passe par les deux points.',
    note: { title: 'Régression linéaire = prédire avec une droite', text: 'On place les données connues comme des points, on cherche la droite qui passe au plus près, et on la prolonge pour deviner l’avenir.', real: 'Prévoir la température, ce qu’un magasin vendra demain, la croissance d’un enfant.' },
  },

  // 3 ─ DNA①
  {
    id: 'dna1', icon: '🌸', title: 'Le code couleur des fleurs', tech: 'ADN', level: 1, zone: 'flower',
    npc: 'Mlle Chat la fleuriste', intro: 'La couleur des fleurs est écrite dans l’ADN ! Ce morceau d’ADN a perdu une moitié : aide-moi à reconstituer l’autre brin !',
    goal: 'Retiens la règle : A avec T, C avec G. Trouve l’ami de chaque lettre.',
    note: { title: 'ADN = le mode d’emploi du vivant', text: 'L’ADN est écrit avec quatre « lettres » A, T, C, G. Deux brins s’assemblent comme une fermeture éclair : A avec T, C avec G.', real: 'Les scientifiques lisent l’ADN pour comprendre le vivant, par exemple pourquoi une fleur est rouge ou pourquoi les yeux ont des couleurs différentes.' },
  },

  // 4 ─ 决策树①
  {
    id: 'dt1', icon: '♻️', title: 'Trier les déchets de la rue', tech: 'Arbre de décision', level: 1, zone: 'street',
    npc: 'Tonton Ours le balayeur', intro: 'Il y a trop de déchets dans la rue ! Je veux une machine de tri qui pose une seule question pour sortir le plastique. Quelle question doit-elle poser ?',
    goal: 'Choisis la meilleure question pour que tout le plastique aille dans le bac « plastique » : 100 % de bonnes réponses.',
    note: { title: 'Arbre de décision = une suite de questions « oui ou non »', text: 'C’est comme un jeu de devinettes : une bonne question coupe les objets en deux tas. Plus la question est bien choisie, plus le tri est juste.', real: 'Les médecins pour un diagnostic, les banques pour évaluer un risque, les machines de tri des déchets utilisent des arbres de décision.' },
  },

  // 5 ─ 线性回归②
  {
    id: 'lr2', icon: '🌊', title: 'La rivière monte', tech: 'Régression linéaire', level: 2, zone: 'river',
    npc: 'Maire Oie du bord de l’eau', intro: 'Depuis dix jours, la rivière monte et les mesures sont un peu en désordre. Au-dessus de 9 mètres, c’est dangereux ! Aide-moi à prévoir le jour où ça arrivera pour faire partir tout le monde à temps.',
    goal: 'Ajuste la droite pour que l’« erreur » soit la plus petite possible (voyant vert), et prévois quand la rivière dépassera l’alerte de 9 mètres.',
    note: { title: 'Même avec du bruit, on trouve la tendance', text: 'Les vraies données sont toujours un peu désordonnées. La régression linéaire cherche la droite avec la plus petite erreur totale. L’ordinateur peut l’ajuster pas à pas tout seul : c’est la descente de gradient.', real: 'Alertes inondation, prévision du réchauffement, estimation du prix des maisons.' },
  },

  // 6 ─ 强化学习②
  {
    id: 'rl2', icon: '📦', title: 'Le robot livreur et l’escalier', tech: 'Apprentissage par renforcement', level: 2, zone: 'delivery',
    npc: 'Renarde du relais colis', intro: 'Mon robot livreur doit traverser l’escalier pour apporter le colis à la porte. Mais après tout cet entraînement, il tourne en rond pour gagner des points ! La règle des récompenses serait-elle mal écrite ?',
    goal: 'Modifie les règles de récompense, puis entraîne le robot pour qu’il apporte vraiment le colis à la 🚪.',
    note: { title: 'Bien choisir les récompenses', text: 'Une machine ne cherche que les points. Si chaque pas rapporte un point, elle tourne en rond pour en gagner sans jamais arriver. De bonnes récompenses lui font apprendre ce qu’on veut vraiment.', real: 'Pour créer l’IA des jeux vidéo et des robots, bien concevoir les récompenses est l’un des travaux les plus importants des ingénieurs.' },
  },

  // 7 ─ 基因工程①
  {
    id: 'ge1', icon: '🌾', title: 'Le riz qui résiste à la sécheresse', tech: 'Génie génétique', level: 1, zone: 'field',
    npc: 'Tata Chèvre la fermière', intro: 'Il n’a pas plu depuis longtemps, le riz est presque sec. Il paraît que le cactus a un « gène anti-sécheresse ». On peut le mettre dans le riz ?',
    goal: '① Découpe le bon gène dans l’ADN du cactus ; ② colle-le dans l’espace libre de l’ADN du riz.',
    note: { title: 'Génie génétique = couper et coller des gènes', text: 'Un gène est une petite « instruction » sur l’ADN. Les scientifiques peuvent découper un gène utile d’un être vivant et le mettre dans un autre.', real: 'Coton résistant aux insectes, riz doré (riche en vitamine A), bactéries qui fabriquent de l’insuline.' },
  },

  // 8 ─ 神经网络①
  {
    id: 'nn1', icon: '🌳', title: 'Trouver les arbres malades', tech: 'Réseau de neurones', level: 1, zone: 'park',
    npc: 'Gardien Écureuil du parc', intro: 'Certains arbres du parc sont malades : leurs feuilles jaunissent. Fabriquons le plus simple des « neurones artificiels » : il regarde la couleur d’une feuille et dit si l’arbre est malade.',
    goal: 'Règle le « poids » et le « biais » pour que le neurone juge correctement les 6 feuilles.',
    note: { title: 'Neurone = une note pondérée, puis une décision', text: 'Le neurone multiplie l’entrée par un « poids », ajoute un « biais », et répond « oui » si la note est assez haute. Ajuster les poids, c’est apprendre.', real: 'La reconnaissance des visages sur un téléphone ou des chats et des chiens par un appareil photo utilise énormément de neurones.' },
  },

  // 9 ─ 决策树②
  {
    id: 'dt2', icon: '🏭', title: 'L’arbre de tri du centre de recyclage', tech: 'Arbre de décision', level: 2, zone: 'recycle',
    npc: 'Chef Raton du centre de tri', intro: 'Au centre de recyclage, c’est plus compliqué : plastique, papier, métal, et même des choses sales ! Une seule question ne suffit plus : aide-moi à construire un arbre de décision à plusieurs étages.',
    goal: 'Choisis une question pour chaque nœud de l’arbre, pour ranger les 12 objets dans les 4 bacs avec 100 % de réussite.',
    note: { title: 'Arbre de décision à plusieurs étages', text: 'Si une question ne suffit pas, on en pose une autre. L’ordre compte : on pose d’abord la question qui sépare le mieux.', real: 'Les ordinateurs font « pousser » des arbres de décision à partir des données, pour repérer les spams ou évaluer le risque d’un prêt.' },
  },

  // 10 ─ 合成生物学①
  {
    id: 'sb1', icon: '🦠', title: 'La petite bactérie qui mange le plastique', tech: 'Biologie synthétique', level: 1, zone: 'harbor',
    npc: 'Capitaine Phoque du port', intro: 'La mer est pleine de déchets plastiques et les petits poissons tombent malades ! Peut-on assembler, comme des briques, une bactérie qui « mange » le plastique ?',
    goal: 'Place les trois « briques de gènes » dans l’ordre : promoteur (interrupteur) → gène mange-plastique → terminateur (point final).',
    note: { title: 'Biologie synthétique = construire avec des briques de gènes', text: 'Le promoteur est l’interrupteur, le gène est la tâche à faire, le terminateur est le point final. Assemblées dans l’ordre, la cellule fait ce qu’on a conçu.', real: 'Les scientifiques ont vraiment trouvé une enzyme qui décompose le plastique (PETase), et utilisent des bactéries pour fabriquer des médicaments et des matériaux écologiques.' },
  },

  // 11 ─ 神经网络②
  {
    id: 'nn2', icon: '🏥', title: 'Lire les radios', tech: 'Réseau de neurones', level: 2, zone: 'hospital',
    npc: 'Docteur Girafe de l’hôpital', intro: 'Il y a tant de radios à lire chaque jour que les médecins sont débordés. La taille et la luminosité des ombres sont mélangées : une seule droite ne peut pas les séparer. Essayons un réseau de neurones à plusieurs couches !',
    goal: 'Ajoute des « neurones cachés », lance l’entraînement et atteins 95 % de bonnes réponses.',
    note: { title: 'Réseau de neurones à plusieurs couches', text: 'Un seul neurone ne trace qu’une droite. Beaucoup de neurones reliés en couches apprennent des règles toutes tordues. S’entraîner, c’est réduire les erreurs encore et encore.', real: 'L’IA aide les médecins à lire les radios et les scanners, et à repérer les pneumonies et les cancers débutants.' },
  },

  // 12 ─ 数字生物学①
  {
    id: 'db1', icon: '💻', title: 'Le test de médicament dans l’ordinateur', tech: 'Biologie numérique', level: 1, zone: 'lab',
    npc: 'Professeur Hibou du labo', intro: 'Nous avons un nouveau médicament qui tue les mauvaises bactéries. Mais trop de médicament abîme les bonnes cellules, et pas assez ne tue pas les bactéries. Faisons d’abord une « expérience virtuelle » dans l’ordinateur pour trouver le bon dosage !',
    goal: 'Choisis la dose et le nombre de jours, puis simule : zéro bactérie, et les bonnes cellules restent au-dessus de 70 %.',
    note: { title: 'Biologie numérique = faire des expériences de biologie dans l’ordinateur', text: 'On décrit les cellules et le médicament avec un modèle mathématique : l’ordinateur fait des milliers d’essais en une seconde, puis on teste la meilleure idée pour de vrai.', real: 'Les laboratoires pharmaceutiques simulent sur ordinateur pour trier de nouveaux médicaments et prévoir les doses, ce qui économise du temps et des expériences sur les animaux.' },
  },

  // 13 ─ DNA② / 基因工程②
  {
    id: 'dna2', icon: '🧬', title: 'Réparer un gène abîmé', tech: 'ADN · Édition génétique', level: 2, zone: 'clinic',
    npc: 'Docteur Panda de la clinique génétique', intro: 'Le petit lapin Lulu est malade, parce que deux « lettres » d’un de ses gènes sont mal écrites. Avec les ciseaux génétiques (CRISPR), trouvons les erreurs et corrigeons-les !',
    goal: 'Compare le gène sain et le gène de Lulu, trouve les 2 lettres différentes et remplace-les par les bonnes.',
    note: { title: 'Édition génétique = corriger des lettres de l’ADN', text: 'Une seule lettre fausse peut rendre malade. CRISPR est comme une paire de ciseaux très précise : elle trouve l’endroit, coupe et remplace par la bonne lettre.', real: 'Les scientifiques utilisent déjà l’édition génétique pour soigner des maladies héréditaires comme la drépanocytose.' },
  },

  // 14 ─ 强化学习③（双人合作）
  {
    id: 'rl3', icon: '⛰️', title: 'Le robot sauveteur de la montagne', tech: 'Apprentissage par renforcement', level: 3, zone: 'mountain',
    npc: 'Capitaine Cerf de l’équipe de montagne', intro: 'Un petit animal est blessé dans la montagne ! Le robot sauveteur doit trouver le chemin en évitant les chutes de pierres. Apprends-lui où est le danger !',
    goal: 'Le robot doit atteindre le blessé 🆘 sans jamais passer par les chutes de pierres 🪨.',
    note: { title: 'Entraîner une IA en équipe', text: 'La récompense dit à l’IA ce qui est bien et ce qui est dangereux ; l’« exploration » lui donne le courage d’essayer de nouveaux chemins ; et il faut assez d’entraînement pour qu’elle apprenne. Il faut bien régler les trois.', real: 'Robots sauveteurs, rovers sur Mars, drones qui livrent des médicaments : tous doivent apprendre à trouver un chemin sûr dans des endroits dangereux.' },
  },

  // 15 ─ 最终挑战：综合
  ...NEW_ENCOUNTERS,
  ...FOREST_ENCOUNTERS,
  ...FOREST2,
  ...OCEAN_ENCOUNTERS,
  ...OCEAN2,
  {
    id: 'final', icon: '🌍', title: 'Vaincre le nouveau virus', tech: 'IA + biologie numérique + biologie synthétique', level: 3, zone: 'plaza',
    npc: 'Papi Éléphant le maire', intro: 'Catastrophe ! Un nouveau virus est apparu en ville. Utilisons tout ce que nous avons appris : l’IA prévoit la contagion, l’ordinateur conçoit le vaccin, et une usine de cellules le fabrique en grande quantité !',
    goal: 'Trois étapes : ① prévoir et freiner la contagion ② concevoir un anticorps qui attrape le virus ③ construire l’usine de vaccins.',
    note: { title: 'Les sciences s’unissent pour protéger tout le monde', text: 'L’IA nous aide à voir l’avenir, la biologie numérique à concevoir dans l’ordinateur, la biologie synthétique à fabriquer. La science rend le monde meilleur !', real: 'Pour les vaccins contre la Covid, on a utilisé des modèles de contagion, la conception de protéines sur ordinateur et la production en masse par des cellules.' },
  },
];

export const ENCOUNTERS = HISTOIRES.map((m) => (DEFIS[m.id] ? DEFIS[m.id]({ ...m, explain: EXPLAIN[m.id] }) : m));
