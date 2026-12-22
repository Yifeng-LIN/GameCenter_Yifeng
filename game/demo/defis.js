// Les deux défis du potager (les règles sont dans js/action*.js).
import { regression } from '../js/action.js';
import { croisement } from '../js/action5.js';

const M = (icon, title, npc, intro, explain, note) => ({ id: 'po', icon, title, npc, intro, level: 0, explain, note });
export const DEFIS = {
  tournesol: regression({ meta: M('🌻', 'Le tournesol de demain', 'Mme Biquette', 'Le quatrième tournesol va recevoir 5 seaux d’eau. Jusqu’où va-t-il monter ? Je dois préparer un tuteur à la bonne taille !',
    [['🌻', 'Chaque point est un tournesol que tu as mesuré : ses seaux d’eau, et sa taille.'], ['📏', 'Les points sont presque alignés : une droite les résume très bien.'], ['🔮', 'On prolonge la droite pour deviner une plante qu’on n’a jamais vue.'], ['🎮', '']],
    { title: 'Régression linéaire = la droite qui devine', text: 'La droite passe au plus près des trois mesures, puis on la prolonge jusqu’à 5 seaux.', real: 'Les agriculteurs prévoient ainsi leur récolte, d’après l’eau, le soleil et l’engrais.' }),
    data: [[1, 62], [2, 104], [3, 138]], xmin: 0, xmax: 6, xstep: 1, ymin: 0, ymax: 280, xlab: 'seaux d’eau', ylab: 'taille (cm)', unit: 'cm', kmin: 0, kmax: 80, k0: 15, px: 5, pxlab: '5 seaux', bg: ['#fff7e0', '#ffe3a8'], ok: 'Presque 40 cm de plus par seau.', win: 'Le tuteur est prêt, pile à la bonne taille ! 🌻' }),
  citrouille: croisement({ meta: M('🎃', 'La citrouille géante', 'M. Groin', 'Je rêve d’une citrouille énorme, bien orange et toute lisse pour la fête ! Les miennes ont chacune une seule qualité. Et si on les mariait ?',
    [['🌼', 'L’abeille porte le pollen d’une fleur à l’autre : la graine a deux parents.'], ['🧬', 'Pour chaque qualité, le bébé reçoit le gène d’un parent ou de l’autre, au hasard.'], ['🏆', 'On garde les meilleurs bébés comme parents, et on recommence.'], ['🎮', '']],
    { title: 'Sélection = choisir les parents', text: 'Personne n’a dessiné la citrouille géante : on l’a obtenue en choisissant, à chaque génération, les parents qui se complètent.', real: 'Le maïs, les carottes orange et toutes les races de chiens viennent de là. Les ordinateurs s’en inspirent aussi : ce sont les algorithmes génétiques.' }),
    generations: 7, cible: 86, seed: 9, bg: ['#7b4f32', '#5d3a22'], ok: 'Énorme, orange et toute lisse !', win: 'M. Groin n’a jamais vu une citrouille pareille ! 🎃' }),
};
