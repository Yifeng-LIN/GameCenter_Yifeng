// Quartier de la fête foraine : hasard, probabilités, risque et coefficient de sécurité.
// Chaque réponse se valide avec un bouton (jamais automatiquement).
import { H } from './dessin.js';

const CHANCE = 'Probabilités';
const RISK = 'Risque et sécurité';

export const NEW_ENCOUNTERS = [
  // ── Probabilités ① : choisir le sac où l’on a le plus de chances ──
  {
    id: 'pr1', icon: '🎪', title: 'Le stand des billes dorées', tech: CHANCE, level: 1, zone: 'fair',
    npc: 'Monsieur Cochon le forain',
    intro: 'Bienvenue à mon stand ! Dans chaque sac, il y a des billes dorées et des billes grises. On plonge la main sans regarder : si on tire une bille dorée, on gagne une peluche ! Mais dans quel sac a-t-on le plus de chances ?',
    goal: 'Pour chaque partie, choisis le sac où une bille dorée a le plus de chances de sortir, puis appuie sur « ✅ Je choisis ce sac ». Gagne 3 parties.',
    note: { title: 'Probabilité = nombre de bonnes billes ÷ nombre total de billes', text: 'Ce n’est pas le sac avec le plus de billes dorées qui gagne, c’est celui où les billes dorées sont la plus grande part. 3 dorées sur 6, c’est une chance sur deux ; 5 dorées sur 20, c’est seulement une chance sur quatre.', real: 'Les probabilités servent pour la météo, les jeux, les assurances, et les médecins qui disent si un traitement a de bonnes chances de marcher.' },
  },

  // ── Probabilités ② : beaucoup de lancers pour découvrir le dé truqué ──
  {
    id: 'pr2', icon: '🎲', title: 'Le dé truqué du magicien', tech: CHANCE, level: 2, zone: 'dice',
    npc: 'Madame Koala la magicienne',
    intro: 'Un de mes deux dés est truqué : il fait 6 beaucoup trop souvent ! Mais en le lançant 3 ou 4 fois, on ne voit pas la différence… Comment savoir lequel est truqué, sans le casser ?',
    goal: 'Lance les dés (10, 100 ou 1000 fois), regarde les barres, puis dis quel dé est truqué et appuie sur « ✅ Répondre ». Il faut au moins 100 lancers pour être sûr.',
    note: { title: 'Plus on essaie, plus on voit la vraie probabilité', text: 'Avec un dé normal, chaque face sort environ 1 fois sur 6. Avec peu de lancers, le hasard fait des bêtises. Avec beaucoup de lancers, les barres se rapprochent de la vraie probabilité : c’est la loi des grands nombres.', real: 'Les scientifiques répètent leurs expériences beaucoup de fois, et les sondages interrogent beaucoup de personnes, pour ne pas se laisser tromper par le hasard.' },
  },

  // ── Risque ① : risque = probabilité × gravité ──
  {
    id: 'rk1', icon: '🛝', title: 'Le parc de jeux en sécurité', tech: RISK, level: 1, zone: 'playground',
    npc: 'Tonton Castor le gardien',
    intro: 'Mon parc de jeux a 4 petits soucis, mais je n’ai le temps d’en réparer qu’un seul aujourd’hui. Lequel est le plus important ? Pour le savoir, il faut deux questions : est-ce que ça arrive souvent ? Et si ça arrive, est-ce que c’est grave ?',
    goal: 'Pour chaque danger, choisis « ça arrive… » et « si ça arrive, c’est… », puis « 📌 Placer ». Ensuite choisis le danger à réparer en premier et appuie sur « 🔧 Réparer ».',
    note: { title: 'Risque = probabilité × gravité', text: 'Un danger qui arrive souvent mais fait juste un petit bobo, et un danger très rare mais grave, peuvent avoir le même risque. Le plus important à réparer, c’est celui qui arrive assez souvent ET qui est grave.', real: 'Les pompiers, les ingénieurs, les médecins et les écoles utilisent ce « tableau des risques » pour décider quoi protéger en premier.' },
  },

  // ── Probabilités ③ : que veut dire « 20 % de pluie » ? ──
  {
    id: 'pr3', icon: '☂️', title: 'La météo du pique-nique', tech: CHANCE, level: 3, zone: 'weather',
    npc: 'Mademoiselle Pingouin de la météo',
    intro: 'L’école veut faire un grand pique-nique cette semaine. Ma station météo calcule la chance de pluie pour chaque jour. Aidez-moi à choisir le meilleur jour… et à comprendre ce que veut dire « 20 % de chances de pluie » !',
    goal: '① Choisis le jour du pique-nique et appuie sur « ✅ Valider le jour ». ② Devine combien de jours de pluie il y aurait sur 100 jours pareils, puis « ✅ Valider ma réponse ».',
    note: { title: 'Un pourcentage, c’est « sur 100 »', text: '20 % de chances de pluie, ça veut dire : sur 100 jours qui ressemblent à celui-là, il pleut à peu près 20 jours. Il peut donc quand même pleuvoir ! On choisit le jour le moins risqué, mais on prend un plan B (une tente).', real: 'Les météorologues calculent ces pourcentages avec des ordinateurs très puissants et des milliers de mesures.' },
  },

  // ── Risque ② : le coefficient de sécurité ──
  {
    id: 'rk2', icon: '🌉', title: 'Le coefficient de sécurité', tech: RISK, level: 2, zone: 'bridge2',
    npc: 'Capitaine Lion l’ingénieur',
    intro: 'Je dois construire trois choses : une étagère, une balançoire et un pont pour les camions. Pour être sûr que rien ne casse, on les fabrique plus solides que nécessaire. De combien ? Ça dépend de la gravité si ça casse… et de mon budget !',
    goal: 'Règle le « coefficient de sécurité » de chaque objet, teste avec « 🧪 Simuler 1000 jours », puis « ✅ Valider la construction ». Rien de grave ne doit casser et il faut rester dans le budget.',
    note: { title: 'Coefficient de sécurité : construire plus solide que nécessaire', text: 'Si un pont doit porter 10 tonnes et qu’on prend un coefficient 3, on le construit pour porter 30 tonnes. Plus la conséquence d’une casse est grave, plus on prend un grand coefficient. Mais ça coûte plus cher : on ne met pas le maximum partout.', real: 'Les ascenseurs, les avions, les ponts et les grues sont tous calculés avec des coefficients de sécurité choisis selon le danger.' },
  },
];
