// Les vrais lieux de la station (positions : OpenStreetMap). x vers l’est, z vers le sud.
export const LIEUX = [
  { n: 'Office de tourisme', x: -2408, z: 908, k: 'village' }, { n: 'Église Notre-Dame-de-l’Assomption', x: -2445, z: 986, k: 'eglise' }, { n: 'Place de l’Ambiance', x: -2431, z: 854, k: 'village' },
  { n: 'Le K · L’en K', x: -299, z: 769, k: 'resto', d: [-318, 778] }, { n: 'Les Molliets', x: 99, z: 1325, k: 'resto', d: [112, 1350] }, { n: 'L’Anfionne', x: -1556, z: 1747, k: 'resto', d: [-1535, 1750] }, { n: 'La Cupesse', x: -1467, z: 1661, k: 'resto', d: [-1462, 1682] }, { n: 'Alpage de l’Airon', x: 887, z: 304, k: 'resto', d: [905, 318] }, { n: 'Le Croc blanc', x: 1836, z: 453, k: 'resto', d: [1815, 462] },
  { n: 'Caisses · forfaits', x: -1959, z: 982, k: 'caisse' }, { n: 'Caisses · forfaits', x: 85, z: 1537, k: 'caisse' }, { n: 'Speed Dragoz', x: -1990, z: 1051, k: 'luge' },
  { n: 'Chiens de traîneaux', x: 141, z: 1399, k: 'chiens' }, { n: 'Décollage parapente de la Kédeusaz', x: 39, z: 303, k: 'parapente' }, { n: 'Pointe de Cupoire', x: 535, z: -40, k: 'sommet' }, { n: 'Tête du Pré des Saix', x: 1928, z: 374, k: 'sommet' },
  { n: 'Pointe de la Corne', x: 1064, z: -112, k: 'sommet' }, { n: 'Pointe de Corbalanche', x: 1112, z: 791, k: 'sommet' }, { n: 'Lac de l’Airon', x: 855, z: 347, k: 'lac' }, { n: 'Lac de Gron', x: -309, z: 165, k: 'lac' }, { n: 'Vernant', x: 1306, z: 1335, k: 'lieu' },
];
// lignes à haute tension qui traversent la station : les grands pylônes rouge et blanc
export const HAUTE_TENSION = [[-1661, -2699], [-1385, -2236], [-1061, -1695], [-827, -1310], [-658, -922], [-513, -787], [-194, -544], [509, -94], [1491, 570], [1741, 687]];
// les sommets que l’on voit depuis la Tête des Saix : latitude, longitude, altitude
export const SOMMETS = [['Mont Blanc', 45.8326, 6.8652, 4806], ['Aiguille Verte', 45.9347, 6.97, 4122], ['Aiguille du Midi', 45.8789, 6.8875, 3842], ['Grandes Jorasses', 45.8689, 6.9881, 4208], ['Pointe Percée', 45.9556, 6.5556, 2750], ['Dents du Midi', 46.161, 6.923, 3257], ['Mont Buet', 46.0247, 6.8528, 3096], ['Le Môle', 46.106, 6.453, 1863]].map(([n, la, lo, h]) => ({ n, x: (lo - 6.67) * 77290.4, z: -(la - 46.034) * 111175, h }));
export const COULEUR = [0x1f9d55, 0x1d5fd0, 0xd22b2b, 0x15171a], NOM_COULEUR = ['verte', 'bleue', 'rouge', 'noire'], CSS_COULEUR = ['#1f9d55', '#1d5fd0', '#d22b2b', '#15171a'];
