// Les histoires des huit missions (les règles sont dans maths.js). niv : 1 = CP-CE1, 2 = CE2-CM1, 3 = CM2 et plus.
import { compteurs, toit, batteries, cable, vanne, quartier, tournee, pilotage } from './maths.js';

const M = (icon, title, npc, intro, explain, note) => ({ id: 'campus', icon, title, npc, intro, level: 0, explain: [...explain, ['🎮', '']], note });
export function missions(niv) {
  const p = (...t) => t[niv - 1];
  return {
    compteurs: compteurs({ niv, meta: M('🔌', 'Les compteurs du matin', 'M. Koko', 'Chaque nuit, les compteurs notent l’électricité de chaque bâtiment. Aide-moi à les brancher dans le bon sens !',
      [['🔌', p('Compare d’abord les dizaines. Si elles sont pareilles, compare les unités.', 'Compare d’abord les milliers, puis les centaines, les dizaines et les unités.', 'Compare d’abord la partie entière, puis les dixièmes, puis les centièmes : 3,5 est plus grand que 3,45.')]],
      { title: 'Le signe s’ouvre vers le plus grand', text: 'On lit de gauche à droite : 12 < 45 se dit « 12 est plus petit que 45 », et 45 > 12 se dit « 45 est plus grand que 12 ».', real: 'Une compagnie d’énergie compare chaque jour des millions de compteurs pour repérer une fuite ou une panne.' }),
      bg: ['#dcecf7', '#b7d2e6'], ok: 'Tous les compteurs sont branchés !', win: 'Le campus se réveille, tous ses compteurs tournent. 🔌' }),
    toit: toit({ niv, meta: M('☀️', 'Le toit solaire', 'Mme Watt', 'Une école veut des panneaux sur son toit. Il en faut juste assez : ni trop, ni trop peu.',
      [['☀️', 'Des panneaux bien rangés forment un rectangle : des rangées toutes pareilles.'], ['✖️', p('3 rangées de 4, c’est 4 + 4 + 4 = 12.', 'Cherche d’abord combien de panneaux il faut, puis un rectangle qui en contient autant.', 'Divise l’énergie demandée par celle d’un panneau, puis cherche les deux côtés du rectangle.')]],
      { title: 'Compter un rectangle', text: 'Pas besoin de compter les panneaux un par un : le nombre de rangées fois le nombre de panneaux par rangée.', real: 'Les installateurs calculent ainsi combien de panneaux tiennent sur un toit.' }),
      bg: ['#bfe3ff', '#fff0c2'], ok: 'Le toit est complet !', win: 'L’école produit sa propre électricité. ☀️' }),
    batteries: batteries({ niv, meta: M('🔋', 'Le camion-batterie', 'Mlle Clavier', 'Une fête en plein air n’a pas de courant. On lui envoie un camion plein de batteries, avec le compte exact !',
      [['🔋', p('Cherche des amis de 10 : 7 et 3, 6 et 4, 8 et 2.', 'Regroupe les nombres qui font une dizaine ronde : 35 + 25 = 60.', 'Regroupe les nombres qui font un entier : 2,75 + 1,25 = 4.')]],
      { title: 'Choisir l’ordre pour calculer vite', text: 'Dans une addition, on peut changer l’ordre. En commençant par les nombres qui vont bien ensemble, le calcul devient facile.', real: 'De vrais camions-batteries alimentent des concerts et des hôpitaux pendant les pannes.' }),
      bg: ['#e8f5e9', '#c0dfc4'], ok: 'Trois camions sont partis !', win: 'La fête peut commencer, sans moteur qui fume. 🔋' }),
    cable: cable({ niv, meta: M('🪚', 'La juste longueur', 'M. Castor', 'Le câble coûte cher. Chaque chantier en veut une partie seulement. À toi la scie !',
      [['🪚', p('La moitié : on partage en 2 parts pareilles. Le quart : en 4 parts pareilles.', 'Pour prendre les 3/4 : partage en 4 parts pareilles, puis prends 3 parts.', '10 %, c’est diviser par 10. 50 %, c’est la moitié. 25 %, c’est le quart.')]],
      { title: 'Une fraction, c’est un partage', text: 'Le nombre du bas dit en combien de parts on coupe. Celui du haut dit combien on en prend.', real: 'Sur un chantier, on mesure et on calcule avant de couper : un câble trop court ne sert plus.' }),
      bg: ['#fff3e0', '#ffdcae'], ok: 'Quatre coupes parfaites !', win: 'Les câbles partent sur les chantiers, sans gaspiller. 🪚' }),
    vanne: vanne({ niv, meta: M('💧', 'L’eau chaude du quartier', 'Dr Spiruline', 'La chaleur des ordinateurs réchauffe l’eau des immeubles. Remplis les cuves, mais ne les fais pas déborder !',
      [['💧', p('Compte de 2 en 2, de 5 en 5 ou de 10 en 10 jusqu’au nombre demandé.', 'S’il coule 6 litres par seconde, en 4 secondes il coule 4 × 6 = 24 litres.', 'S’il y a une fuite, trouve d’abord combien il reste vraiment à chaque seconde.')]],
      { title: 'Toujours pareil à chaque fois', text: 'Quand la même quantité s’ajoute à chaque coup ou à chaque seconde, on peut multiplier au lieu d’additionner.', real: 'La chaleur des centres informatiques chauffe déjà des piscines et des logements.' }),
      bg: ['#e1f5fe', '#b3dff5'], ok: 'Toutes les cuves sont pleines !', win: 'Les douches du quartier sont bien chaudes. 💧' }),
    quartier: quartier({ niv, meta: M('🌬️', 'Le vent pour tous', 'Mme Renard', 'Le vent se lève ! Partage les éoliennes entre les maisons, sans en fatiguer une seule.',
      [['🌬️', 'Chaque éolienne a une limite. Additionne les maisons que tu lui donnes.'], ['💡', 'Commence par placer la maison la plus gourmande : les petites se glissent dans la place qui reste.']],
      { title: 'Remplir sans dépasser', text: 'On essaie, on additionne, on compare à la limite. Placer d’abord les grands nombres évite de rester coincé.', real: 'Un gestionnaire de réseau répartit ainsi les clients entre les lignes électriques.' }),
      bg: ['#d7eefc', '#cfe8c8'], ok: 'Tout le monde a du vent !', win: 'Toutes les fenêtres du quartier sont allumées. 🌬️' }),
    tournee: tournee({ niv, meta: M('🚚', 'La tournée du camion', 'M. Panda', 'Des bornes de recharge sont en panne. Mon camion électrique doit toutes les visiter et rentrer avant la panne !',
      [['🚚', 'Avant de partir, additionne les kilomètres de deux chemins et compare.'], ['🔁', 'Tu as le droit de repasser par un endroit déjà réparé.']],
      { title: 'Le plus court chemin', text: 'Il n’y a pas toujours d’astuce : on calcule plusieurs trajets et on garde le meilleur.', real: 'Les techniciens, les facteurs et les livreurs suivent chaque jour un trajet calculé comme ça.' }),
      bg: ['#dcedc8', '#aed581'], ok: 'Tournée finie, batterie sauvée !', win: 'Toutes les bornes marchent, et le camion est rentré. 🚚' }),
    pilotage: pilotage({ niv, meta: M('⚡', 'La soirée de la ville', 'M. Volt', 'La nuit tombe : c’est l’heure la plus difficile ! La ville change d’avis à chaque heure. Prends les commandes.',
      [['⚡', 'L’électricité ne se garde pas dans les fils : il faut en produire autant qu’on en utilise.'], ['🔢', p('32, c’est 3 dizaines et 2 unités.', 'Pour ajouter 30, change seulement les dizaines… sauf si tu passes la centaine !', 'Ce que le vent donne, tu n’as pas à le produire : enlève-le de la demande.')]],
      { title: 'Chaque chiffre a sa place', text: 'Changer un chiffre des dizaines change dix fois plus que changer un chiffre des unités.', real: 'Dans une vraie salle de contrôle, on équilibre la production et la demande jour et nuit.' }),
      ok: 'Toute la ville est allumée !', win: 'La nuit est belle, et personne n’a été dans le noir. ⚡' }),
  };
}
