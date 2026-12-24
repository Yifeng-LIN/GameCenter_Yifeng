// Les musiques du jeu, écrites en do puis transposées (ton, en demi-tons). Lues par audio.js.
// ac : un accord par mesure (« F+G7 » : deux dans la mesure). me : note/durée en temps, « - » pour un silence, « | » entre les mesures.
// chant : instruments qui se passent la mélodie ; arp : notes de l’accord jouées en accompagnement [temps, numéro de note, force].
const croches = (L, v = 0.6) => L.map((n, i) => [i / 2, n, i % 2 ? v * 0.7 : v]).filter((q) => q[1] !== null);
const N = null;
export const PARTITIONS = {
  // la promenade au carrefour des jeux
  balade: { bpm: 96, temps: 4, ton: 5, swing: 0.16, chant: ['accordeon', 'marimba', 'flute'], acc: 'harpe', nappe: 0.6, arp: croches([N, 1, 2, N, 3, 2, 1, N]), basse: [[0, 0, 1], [2, 2, 0.75], [3.5, 0, 0.5]], perc: { balai: [1, 3], shaker: [0.5, 1.5, 2.5, 3.5] },
    A: { ac: 'Cmaj7 A7 Dm7 G7 Em7 A7 Dm7+G7 C', me: 'E5/1 G5/.5 B5/.5 G5/1 E5/1 | E5/.5 G5/.5 C#6/1 A5/2 | D6/1 A5/.5 F5/.5 A5/1 D5/1 | F5/.5 D5/.5 B4/1 G5/2 | G5/1 B5/.5 D6/.5 B5/1 G5/1 | A5/1 G5/.5 E5/.5 C#5/1 E5/1 | F5/.5 A5/.5 C6/1 B5/.5 G5/.5 D5/1 | C5/2 -/2' },
    B: { ac: 'F Fm C A7 Dm7 G7 C C', me: 'A5/1.5 C6/.5 A5/1 F5/1 | G#5/1.5 C6/.5 G#5/1 F5/1 | G5/1 E5/.5 G5/.5 C6/2 | A5/1 G5/1 E5/1 C#5/1 | D5/.5 F5/.5 A5/1 C6/1 A5/1 | B5/1 G5/.5 F5/.5 D5/2 | E5/1 G5/1 C5/2 | -/4' } },
  ville: { bpm: 104, temps: 4, ton: 0, swing: 0.1, chant: ['marimba', 'flute', 'celesta'], acc: 'pizz', nappe: 0.7, arp: croches([0, N, 2, 1, N, 3, 2, N]), basse: [[0, 0, 1], [1.5, 0, 0.5], [2, 2, 0.8], [3, 1, 0.6]], perc: { shaker: [0.5, 1, 1.5, 2.5, 3, 3.5], bloc: [1.5, 3] },
    A: { ac: 'C Am7 Dm7 G7 C Am7 F+G7 C', me: 'E5/.5 G5/.5 -/.5 C6/.5 B5/.5 G5/1 E5/.5 | A5/1 G5/.5 E5/.5 C5/1 -/1 | F5/.5 A5/.5 -/.5 D6/.5 C6/.5 A5/1 F5/.5 | G5/2 -/1 D5/.5 F5/.5 | E5/.5 G5/.5 -/.5 C6/.5 B5/.5 G5/1 E5/.5 | A5/.5 B5/.5 C6/1 A5/1 G5/1 | F5/.5 A5/.5 G5/.5 F5/.5 D5/.5 F5/.5 B4/1 | C5/2.5 -/1.5' },
    B: { ac: 'F G7 Em7 Am7 Dm7 G7 C C', me: 'A5/1.5 G5/.5 F5/1 C5/1 | B5/1.5 A5/.5 G5/1 D5/1 | G5/.5 B5/.5 D6/1 B5/1 G5/1 | C6/2 -/1 B5/.5 A5/.5 | A5/1 F5/.5 D5/.5 F5/1 A5/1 | G5/.5 F5/.5 D5/.5 B4/.5 D5/1 F5/1 | E5/1 G5/.5 E5/.5 C5/2 | G4/.5 C5/.5 E5/1 -/2' } },
  // une petite valse de place de village
  village: { bpm: 132, temps: 3, ton: -5, chant: ['accordeon', 'celesta', 'flute'], acc: 'harpe', nappe: 0.5, arp: [[1, 1, 0.55], [1, 2, 0.45], [2, 2, 0.4], [2, 3, 0.4]], basse: [[0, 0, 1]], perc: { balai: [1, 2] },
    A: { ac: 'C C Am Am Dm Dm G7 G7 C C F F C G7 C C', me: 'E5/2 G5/1 | C6/2 B5/1 | A5/1 C6/1 A5/1 | E5/3 | F5/2 A5/1 | D6/2 C6/1 | B5/1 G5/1 F5/1 | D5/3 | E5/2 G5/1 | C6/2 G5/1 | A5/1 G5/1 F5/1 | A5/3 | G5/1 E5/1 C5/1 | D5/1 F5/1 B4/1 | C5/3 | -/3' },
    B: { ac: 'Am Am E7 E7 Am Am D7 G7 C C F F C G7 C C', me: 'A5/1.5 B5/.5 C6/1 | E6/2 C6/1 | B5/1 G#5/1 B5/1 | E5/3 | A5/1.5 B5/.5 C6/1 | E6/2 C6/1 | D6/1 C6/1 A5/1 | G5/3 | G5/2 E5/1 | C6/2 G5/1 | A5/1 C6/1 A5/1 | F5/3 | E5/1 G5/1 E5/1 | D5/1 B4/1 D5/1 | C5/3 | -/3' } },
  foret: { bpm: 80, temps: 4, ton: 0, chant: ['flute', 'marimba', 'celesta'], acc: 'harpe', nappe: 1, arp: croches([0, 1, 2, 3, 2, 1, 2, N], 0.5), basse: [[0, 0, 0.9], [2.5, 0, 0.45]], perc: { shaker: [1, 3], bloc: [2.5] },
    A: { ac: 'Dm7 G Dm7 G F C Am7 Dm7', me: 'D5/1 F5/.5 G5/.5 A5/2 | B5/1.5 A5/.5 G5/2 | A5/1 F5/.5 E5/.5 D5/2 | -/1 D5/.5 E5/.5 G5/2 | A5/1.5 G5/.5 F5/1 C5/1 | E5/1 G5/1 E5/2 | C5/.5 D5/.5 E5/1 G5/1 E5/1 | D5/3 -/1' },
    B: { ac: 'F C G Dm7 F C Am7 Dm7', me: 'C6/1.5 A5/.5 F5/2 | G5/1.5 E5/.5 C5/2 | B4/.5 D5/.5 G5/1 B5/2 | A5/2 F5/1 D5/1 | C6/1 A5/.5 C6/.5 F5/2 | G5/1 E5/1 C5/2 | E5/1 D5/.5 C5/.5 A4/1 C5/1 | D5/3 -/1' } },
  mer: { bpm: 63, temps: 4, ton: 2, chant: ['celesta', 'rhodes', 'flute'], acc: 'harpe', nappe: 1.25, arp: croches([0, 2, 3, N, 1, 3, 2, N], 0.4), basse: [[0, 0, 0.8]], perc: {},
    A: { ac: 'Fmaj7 G Em7 Am7 Fmaj7 G Cmaj7 Cmaj7', me: 'A5/1 C6/1 E6/2 | D6/2 B5/2 | G5/1 B5/1 D6/2 | C6/3 -/1 | A5/1 C6/1 E6/1 C6/1 | D6/1.5 B5/.5 G5/2 | E5/1 G5/1 B5/2 | G5/3 -/1' },
    B: { ac: 'Dm7 Em7 Fmaj7 G Dm7 Em7 Fmaj7 Cmaj7', me: 'F5/2 A5/1 D6/1 | B5/2 G5/2 | A5/1 E5/1 C6/2 | B5/2 -/2 | F5/1 A5/1 C6/1 A5/1 | G5/2 B5/1 E5/1 | A5/1.5 G5/.5 E5/2 | G5/3 -/1' } },
  nuit: { bpm: 88, temps: 3, ton: -3, chant: ['celesta', 'rhodes', 'flute'], acc: 'harpe', nappe: 1.1, arp: [[0, 0, 0.45], [1, 2, 0.35], [2, 3, 0.3]], basse: [[0, 0, 0.7]], perc: {},
    A: { ac: 'C C Fmaj7 C Am7 Em7 F G7 C C Fmaj7 C F G7 C C', me: 'G5/2 E5/1 | G5/3 | A5/2 E5/1 | G5/3 | C6/2 A5/1 | B5/2 G5/1 | A5/1 G5/1 F5/1 | D5/3 | G5/2 E5/1 | G5/3 | A5/1 C6/1 A5/1 | G5/3 | F5/2 A5/1 | G5/1 F5/1 D5/1 | C5/3 | -/3' },
    B: { ac: 'F F C C Dm7 G7 C C', me: 'A5/2 C6/1 | A5/3 | G5/2 C6/1 | E5/3 | F5/1 A5/1 F5/1 | D5/2 G5/1 | E5/3 | -/3' } },
  course: { bpm: 138, temps: 4, ton: 2, chant: ['marimba', 'accordeon', 'flute'], acc: 'pizz', nappe: 0.6, arp: croches([1, 2, 3, 2, 1, 2, 3, 2], 0.6), basse: [[0, 0, 1], [1, 0, 0.55], [1.5, 0, 0.6], [2, 2, 0.85], [3, 0, 0.6], [3.5, 1, 0.55]], perc: { grosse: [0, 2], balai: [1, 3], shaker: [0.5, 1.5, 2.5, 3.5] },
    A: { ac: 'C C F G Am7 F C+G7 C', me: 'G5/.5 C6/.5 G5/.5 E5/.5 G5/1 C5/1 | E5/.5 G5/.5 C6/1 D6/.5 C6/.5 G5/1 | A5/.5 C6/.5 A5/.5 F5/.5 A5/1 C6/1 | B5/.5 A5/.5 G5/1 D5/1 -/1 | C6/.5 E6/.5 C6/.5 A5/.5 E5/1 A5/1 | F5/.5 A5/.5 C6/1 A5/1 F5/1 | E5/.5 G5/.5 C6/.5 G5/.5 D5/.5 F5/.5 B4/1 | C5/2 -/2' },
    B: { ac: 'Am7 F C G Am7 F G G', me: 'A5/1.5 C6/.5 E6/2 | C6/1.5 A5/.5 F5/2 | G5/1.5 C6/.5 E6/1 C6/1 | D6/2 B5/1 G5/1 | A5/1.5 C6/.5 E6/2 | F6/1 E6/1 C6/1 A5/1 | B5/.5 D6/.5 B5/.5 G5/.5 B5/1 D6/1 | G5/3 -/1' } },
  chantier: { bpm: 112, temps: 4, ton: 5, swing: 0.08, chant: ['pizz', 'marimba', 'accordeon'], acc: 'pizz', nappe: 0.5, arp: [[1, 1, 0.5], [1, 2, 0.5], [3, 2, 0.5], [3, 3, 0.45]], basse: [[0, 0, 1], [2, 2, 0.85]], perc: { bloc: [0, 1, 1.5, 2, 3], shaker: [0.5, 2.5], grosse: [0] },
    A: { ac: 'C C F C G7 G7 C C', me: 'C5/.5 E5/.5 G5/.5 E5/.5 C5/1 G5/1 | E5/.5 G5/.5 C6/1 G5/2 | A5/1 F5/.5 A5/.5 C6/1 A5/1 | G5/1 E5/1 C5/2 | D5/.5 F5/.5 G5/.5 F5/.5 D5/1 B4/1 | D5/.5 F5/.5 B5/1 G5/2 | E5/.5 G5/.5 C6/.5 G5/.5 E5/1 G5/1 | C5/2 -/2' },
    B: { ac: 'F C G7 C F C D7 G7', me: 'A5/1 A5/.5 G5/.5 F5/1 A5/1 | G5/1 G5/.5 E5/.5 C5/2 | B4/.5 D5/.5 F5/1 D5/1 B4/1 | E5/1 G5/1 C5/2 | A5/1 C6/.5 A5/.5 F5/2 | G5/1 C6/.5 G5/.5 E5/2 | F#5/.5 A5/.5 C6/1 A5/1 F#5/1 | G5/2 -/2' } },
  bureau: { bpm: 80, temps: 4, ton: 3, swing: 0.18, chant: ['rhodes', 'marimba', 'flute'], acc: 'rhodes', nappe: 0.8, arp: [[0, 1, 0.42], [0, 2, 0.38], [0, 3, 0.36], [2.5, 1, 0.3], [2.5, 3, 0.3]], basse: [[0, 0, 0.9], [2.5, 0, 0.5]], perc: { balai: [1, 3], shaker: [0.5, 1.5, 2.5, 3.5] },
    A: { ac: 'Fmaj7 Em7 Dm7 Cmaj7 Fmaj7 Em7 Dm7+G7 C', me: '-/1 A5/.5 C6/.5 E5/2 | -/1 G5/.5 B5/.5 D5/2 | -/.5 F5/.5 A5/1 C6/1 A5/1 | G5/1.5 E5/.5 B4/2 | -/1 A5/.5 C6/.5 E6/1 C6/1 | B5/1 G5/1 E5/2 | F5/.5 E5/.5 D5/1 F5/.5 B4/1.5 | C5/2 -/2' },
    B: { ac: 'Am7 Em7 Fmaj7 Cmaj7 Dm7 Em7 Fmaj7 G7', me: 'E5/1.5 G5/.5 A5/2 | B5/1 G5/1 E5/2 | A5/1 G5/.5 E5/.5 C5/2 | -/1 E5/1 G5/2 | F5/1.5 A5/.5 C6/2 | B5/1 G5/.5 B5/.5 D6/2 | C6/1 A5/1 E5/1 A5/1 | G5/2 -/2' } },
  jardin: { bpm: 200, temps: 6, ton: -5, chant: ['flute', 'harpe', 'accordeon'], acc: 'harpe', nappe: 0.8, arp: [[0, 0, 0.5], [1, 1, 0.35], [2, 2, 0.4], [3, 3, 0.45], [4, 2, 0.35], [5, 1, 0.35]], basse: [[0, 0, 0.9], [3, 2, 0.6]], perc: { shaker: [2, 5] },
    A: { ac: 'C F C G7 C F G7 C', me: 'G5/2 E5/1 C5/2 E5/1 | F5/2 A5/1 C6/3 | G5/2 E5/1 G5/2 C6/1 | B5/1 A5/1 G5/1 D5/3 | G5/2 E5/1 C5/2 E5/1 | F5/1 G5/1 A5/1 C6/2 A5/1 | G5/1 F5/1 D5/1 B4/2 D5/1 | C5/5 -/1' },
    B: { ac: 'Am Em F C Dm C F G7', me: 'C6/2 B5/1 A5/3 | G5/2 B5/1 E5/3 | A5/2 C6/1 F5/2 A5/1 | G5/5 -/1 | F5/2 D5/1 A5/2 F5/1 | E5/2 G5/1 C6/3 | A5/1 G5/1 F5/1 C5/2 F5/1 | D5/2 G5/1 B5/2 -/1' } },
};
// l’ordre des morceaux d’un tour : [partie, qui chante (0, 1, 2 ; -1 : personne, on respire), rythme ?]
export const FORMES = [
  [['A', -1, 0], ['A', 0, 1], ['A', 1, 1], ['B', 2, 1], ['A', 0, 1], ['B', -1, 1]],
  [['B', -1, 0], ['A', 1, 1], ['B', 0, 1], ['A', 2, 1], ['A', -1, 0]],
  [['A', -1, 1], ['A', 2, 0], ['B', 1, 1], ['A', 0, 1], ['B', 2, 1], ['A', -1, 0]],
];
const QUAL = { '': [0, 4, 7], m: [0, 3, 7], 7: [0, 4, 7, 10], m7: [0, 3, 7, 10], maj7: [0, 4, 7, 11] }, PC = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
export const midi = (s) => { const m = s.match(/^([A-G])(#|b)?(\d)$/); return PC[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) + 12 * (+m[3] + 1); };
export const accord = (s) => { const m = s.match(/^([A-G])(#|b)?(.*)$/), r = PC[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0); return { r, n: QUAL[m[3]].map((q) => (r + q) % 12) }; };
// une partie, prête à jouer : { mesures, accords: [{ t, d, r, n }], chant: [{ t, d, m }] } en temps
export function lis(P, k) {
  const S = P[k]; if (S.pret) return S.pret; const T = P.temps, ac = [], ch = [];
  S.ac.split(' ').forEach((c, i) => { const L = c.split('+'); L.forEach((q, j) => ac.push({ t: i * T + j * T / L.length, d: T / L.length, ...accord(q) })); });
  S.me.split('|').forEach((b, i) => { let t = i * T; for (const q of b.trim().split(/\s+/)) { const [n, d] = q.split('/'); if (n !== '-') ch.push({ t, d: +d, m: midi(n) }); t += +d; } });
  return (S.pret = { mesures: S.ac.split(' ').length, accords: ac, chant: ch });
}
