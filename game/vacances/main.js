// La Base de Vacances : boucle du jeu, promenade, menus et commandes.
import * as THREE from 'three';
import { charge, eteint, lampe } from './scene.js';
import { Fantome, Baleine, podium, Ballon } from './surprises.js';
import { Particules, Etoiles, posture, mix, doux, ecart, clamp, confetti, reveilleSon, son, note as air } from './effets.js';
import { ski, auto, bateau } from './jeux.js';
import { acro } from './arbres.js';
import { iles, grotte, singes } from './mondes.js';
import { train, tampon, roue } from './fete.js';
import { luge, parapente, boules } from './neige.js';
import { VILLAGE } from './monde.js';
import { pollInput, players, keyLabel, initKeyLabels } from '../js/input.js';
import { touchState, IS_TOUCH } from '../js/touch.js';
import { sfx, settings, saveSettings, unlockAudio } from '../js/audio.js';
import { makeNPC } from '../js/npc.js';
import { repere, pleinEcran, photoCiel, touche } from '../js/repere.js';
import { conduis, vaVers } from '../js/derriere.js';
import { U } from '../js/gfx/shared.js';
import { updateFlora } from '../js/gfx/flora.js';

const $ = (id) => document.getElementById(id), V3 = THREE.Vector3, body = document.body;
if (IS_TOUCH) body.classList.add('tactile');
body.classList.add('ecran');
let sauve = { med: {}, temps: {}, etoiles: {}, cachees: [], niv: {} }; try { sauve = { ...sauve, ...JSON.parse(localStorage.getItem('vacances.save') || '{}') }; } catch (e) { /* première partie */ }
if (!sauve.niv || !Object.keys(sauve.niv).length) { sauve.niv = {}; for (const k in sauve.med) sauve.niv[k] = [sauve.med[k], 0, 0]; } // anciennes parties : un seul niveau
const garde = () => { try { localStorage.setItem('vacances.save', JSON.stringify(sauve)); } catch (e) { /* rien */ } };

const G = await charge($('view'), (k) => { $('voile').querySelector('u').style.width = 6 + k * 90 + '%'; });
const { W, R, camera, bleuet: B, citron: C, scene } = G;

// ---------- caméra : suit le caneton ; la souris ou le doigt la tourne ----------
const cam = { yaw: Math.PI, pitch: 0.3, zoom: 1, dy: 0, dp: 0, calme: 9, pos: new V3(0, 30, 90), but: new V3(), saute: true, ro: 0,
  suit(p, yaw, { dist = 12, haut = 5, regard = 2.4, avant = 0, fov = 50, vite = 6, roulis = 0, libre = false } = {}, dt = pas) {
    this.calme += dt; if (this.calme > 1.6) { this.dy *= Math.exp(-dt * 2.2); this.dp *= Math.exp(-dt * 2.2); }
    const a = yaw + this.dy, d = dist * this.zoom, h = clamp(haut * this.zoom + this.dp * d, -1, d * 1.6), s = Math.sin(a), k = Math.cos(a), f = 1 - Math.min(1, Math.abs(this.dy));
    // l’angle tourne en douceur, la distance reste ferme : pas d’image qui traîne
    if (this.saute) { this.ya = a; this.hc = h; this.dc = d; this.py = p.y; } this.ya += ecart(a - this.ya) * doux(vite, dt); this.hc = mix(this.hc, h, doux(8, dt)); this.dc = mix(this.dc, d, doux(5, dt)); this.py = mix(this.py, p.y, doux(14, dt)); void s; void k;
    const S = Math.sin(this.ya), K = Math.cos(this.ya); this.pos.set(p.x - S * this.dc, this.py + this.hc, p.z - K * this.dc); const sol = libre ? -1e9 : Math.max(0.4, W.y(this.pos.x, this.pos.z)) + 1.1; if (this.pos.y < sol) this.pos.y = sol;
    const b = new V3(p.x + S * avant * f, this.py + regard, p.z + K * avant * f); if (this.saute) this.but.copy(b); this.but.lerp(b, doux(18, dt)); if (this.saute) this.but.copy(b); this.saute = false;
    camera.position.copy(this.pos); camera.lookAt(this.but); this.ro = mix(this.ro, roulis, doux(5, dt)); camera.rotateZ(this.ro); G.cadre.fov = mix(G.cadre.fov, fov, doux(4, dt)); const F = G.cadre.fov + (camera.aspect < 1 ? 16 : 0); if (Math.abs(F - camera.fov) > 0.05) { camera.fov = F; camera.updateProjectionMatrix(); }
  } };
let pas = 0.016;

// ---------- affichage ----------
let msgT = 0, fin = false; const J = {
  G, W, camera: cam, P: new Particules(scene), E: new Etoiles(scene, 90), cible: new V3(0, -99, 0), get tactile() { return IS_TOUCH || souris.mode; }, temps: 0, chrono: false, score: 0, niv: 0, jauge: 0, tour: '', place: 0,
  msg(t, s = 1.6) { $('msg').textContent = t; $('msg').classList.add('on'); msgT = s; },
  gros(t) { const e = $('gros'); e.textContent = t; e.classList.remove('on'); void e.offsetWidth; e.classList.add('on'); },
  gagne(p) { this.score++; this.suite = t - this.vu < 2.8 ? this.suite + 1 : 1; this.vu = t; air(this.suite); if (this.suite % 10 === 0) { this.bonus(2); this.msg(`${this.suite} étoiles d’affilée ! +2 ⭐`, 1.4); } this.P.boum(p.x, p.y, p.z, 10, { vie: 0.6, taille: 0.4, croit: 0, g: 4, c: [1, 0.8, 0.15], a: 1 }, 6); if (IS_TOUCH && this.score % 5 === 0) this.msg(`⭐ ${this.score}`, 0.8); },
  suite: 0, vu: -9, froleT: -9, // une série d’étoiles fait monter la musique ; passer tout près d’un obstacle rapporte
  frole(m = 'Frôlé ! +1 ⭐') { if (t - this.froleT < 1.2) return; this.froleT = t; this.score++; sfx.open(); this.msg(m, 0.9); },
  bonus(n) { this.score += n; if (n > 1) this.msg(`Bonus : +${n} ⭐`, 1.6); },
  fondu(f) { $('voile').classList.add('vide'); $('voile').classList.remove('non'); setTimeout(() => { f(); setTimeout(() => $('voile').classList.add('non'), 80); }, 360); },
  fini(r) { if (fin) return; fin = true; resultat(r); }, get baleine() { return baleine; },
};
const A = { ski: ski(J), auto: auto(J), bateau: bateau(J), acro: acro(J), iles: iles(J), grotte: grotte(J), singes: singes(J), luge: luge(J), parapente: parapente(J), boules: boules(J), train: train(J), tampon: tampon(J), roue: roue(J) };
const LIEUX = [
  { id: 'ski', niv: ['La piste des sapins, le jour', 'La combe à bosses, au coucher du soleil', 'La piste noire, la nuit, avec une boule géante'], ic: '⛷️', nom: 'La Descente', x: -4, z: -47, np: 'penguin', nx: -7.5, nz: -44, arr: [-1, -38, Math.PI], sais: 'Accroupi en boule, tu vas plus vite : l’air glisse mieux autour de toi. Les champions de ski font pareil !', best: 0 },
  { id: 'luge', niv: ['Deux pistes de glace, le jour', 'Troncs et tas de neige, le soir', 'Trois pistes très rapides, la nuit'], ic: '🛷', nom: 'La Luge', x: -34, z: -52, np: 'rabbit', nx: -38, nz: -50, arr: [-36, -42, 3], sais: 'Dans un virage serré, la luge monte toute seule sur le bord : c’est pour ça que les pistes de glace sont creuses.', best: 6 },
  { id: 'parapente', niv: ['De la montagne à la plage', 'Jusqu’à l’île au phare, le soir', 'La nuit, avec du vent, sur un radeau'], ic: '🪂', nom: 'Le Parapente', x: 26, z: -50, np: 'owl', nx: 30, nz: -48, arr: [24, -40, 3], sais: 'Au-dessus d’un sol chaud, l’air monte. Les parapentes et les aigles tournent dedans pour gagner de la hauteur.', best: 6 },
  { id: 'boules', niv: ['Contre le bonhomme de neige', 'Bombes à eau sur la plage', 'La grande bataille, la nuit'], ic: '❄️', nom: 'Les Boules de neige', x: 66, z: -62, np: 'penguin', nx: 70, nz: -59.5, arr: [58, -54, 2.2], sais: 'Une boule lancée retombe toujours : plus la cible est loin, plus il faut lancer haut.', best: 0 },
  { id: 'auto', niv: ['Le circuit du village', 'La forêt et la plage, le soir', 'Le col enneigé, la nuit'], ic: '🏎️', nom: 'La Course de 4x4', x: 108, z: 7, np: 'fox', nx: 104, nz: 11, arr: [98, 11, Math.PI / 2], sais: 'Les gros crampons des pneus s’enfoncent dans la terre et la poussent en arrière. C’est comme ça que le 4x4 avance !', best: 5 },
  { id: 'train', niv: ['Le serpent rouge, sur la plage', 'Le grand huit des vagues, le soir', 'La montagne de la lune, la nuit'], ic: '🎢', nom: 'Les Montagnes russes', x: 77, z: 77.5, np: 'giraffe', nx: 72, nz: 79, arr: [78, 72, 0], sais: 'Le train n’a pas de moteur dans les descentes : il prend de la vitesse en tombant, et elle lui sert à remonter.', best: 0 },
  { id: 'tampon', niv: ['Quatre autos pour s’amuser', 'Six autos, le soir', 'Sept autos très rapides, la nuit'], ic: '💥', nom: 'Les Autos tamponneuses', x: 67, z: 45, np: 'pig', nx: 62, nz: 45.5, arr: [70, 40, -0.4], sais: 'Dans un choc, ton auto donne son élan à l’autre : c’est pour ça que tu t’arrêtes et qu’elle part.', best: 0 },
  { id: 'roue', niv: ['Dix photos, le jour', 'Douze photos, au coucher du soleil', 'Quinze photos et un feu d’artifice'], ic: '🎡', nom: 'La Grande Roue', x: 88, z: 68, np: 'koala', nx: 86, nz: 72, arr: [84, 62, 0.6], sais: 'Plus tu montes, plus tu vois loin : la Terre est ronde, et l’horizon recule.', best: 4 },
  { id: 'bateau', niv: ['Le tour de l’île', 'Les rochers, au coucher du soleil', 'La mer agitée, sous la lune'], ic: '🚤', nom: 'La Balade en vedette', x: 0, z: 134, np: 'seal', nx: -1.4, nz: 137.6, arr: [0, 112, 0], sais: 'Dans un virage, la bouée part vers l’extérieur : elle voudrait continuer tout droit, et la corde la retient.', best: 16 },
  { id: 'acro', niv: ['Le parcours du village', 'Au-dessus de la forêt, le soir', 'Au-dessus de la mer, la nuit'], ic: '🌲', nom: 'Le Grand Parcours', x: -69, z: 10, np: 'squirrel', nx: -66, nz: 14.5, arr: [-58, 15, -Math.PI / 2], sais: 'Sur un pont qui bouge, écarte les bras : tu tournes moins vite, et tu as le temps de te rattraper.', best: 6 },
  { id: 'singes', niv: ['Mes premières lianes', 'Le grand tour, au coucher du soleil', 'La jungle, la nuit'], ic: '🐒', nom: 'L’Île aux singes', x: 60, z: 107, np: 'koala', nx: 64.5, nz: 109, arr: [56, 98, 0.5], sais: 'Les singes lâchent la liane quand elle remonte vers l’avant : c’est là qu’elle les lance le plus loin.', best: 2 },
  { id: 'grotte', niv: ['La galerie bleue', 'La rivière violette', 'La rivière de feu'], ic: '💎', nom: 'La Grotte aux cristaux', x: -98, z: -56, np: 'mole', nx: -93, nz: -54, arr: [-90, -46, -2.4], sais: 'Un cristal grandit tout doucement, goutte après goutte. Les plus grands du monde sont plus longs qu’un autobus !', best: 6 },
  { id: 'iles', niv: ['Les îles vertes', 'Le pays des bonbons', 'Les cubes de lumière'], ic: '☁️', nom: 'Les Îles du ciel', x: -20, z: 83, np: 'owl', nx: -16.5, nz: 80, arr: [-14, 90, -2.4], sais: 'L’air chaud est plus léger que l’air froid : c’est lui qui fait monter la montgolfière.', best: 4 },
];
const baleine = new Baleine(J), fantome = new Fantome(scene), ballon = new Ballon(J, 9, 40), POD = podium(G, W);
const MED = ['', '🥉', '🥈', '🥇'];

// panneaux ronds qui flottent au-dessus de chaque activité
const rond = (ic) => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); g.beginPath(); g.arc(64, 64, 58, 0, 7); g.fillStyle = '#fffdf7'; g.fill(); g.lineWidth = 9; g.strokeStyle = '#ffd23f'; g.stroke(); g.font = '66px "Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(ic, 64, 70); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false, transparent: true, sizeAttenuation: false, toneMapped: false })); s.renderOrder = 20; scene.add(s); return s; };
for (const l of LIEUX) { l.s = rond(l.ic); l.y = W.marche(l.x, l.z); l.n = makeNPC(l.np); l.n.position.set(l.nx, W.marche(l.nx, l.nz), l.nz); scene.add(l.n); }
const fleche = new THREE.Mesh(new THREE.ConeGeometry(1.3, 2.8, 5), new THREE.MeshBasicMaterial({ color: 0xffc21a, toneMapped: false })); fleche.rotation.x = Math.PI; fleche.visible = false; scene.add(fleche);
const anneau = new THREE.Mesh(new THREE.RingGeometry(2.3, 2.9, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffd23f, transparent: true, opacity: 0.8, depthWrite: false, toneMapped: false })); const anneaux = LIEUX.map((l) => { const m = anneau.clone(); m.position.set(l.x, l.y + 0.14, l.z); scene.add(m); return m; });
// les vacanciers
const GENS = [['cow', 15.4, 33, -2.4], ['rabbit', -9, 27, 1.8], ['panda', -7, 29.5, 2.4], ['pig', 24, 104.5, 2.9], ['koala', -30, 104, 0.2], ['giraffe', 8, 6, 0.6], ['bear', 92, 22, 1.3], ['deer', -20, 32, 1.2], ['beaver', 8, -50, -0.3], ['goose', -14, 110.5, 0.3]].map(([k, x, z, a]) => { const n = makeNPC(k); n.position.set(x, W.marche(x, z), z); n.rotation.y = a; scene.add(n); W.pousse && 0; return n; });
// étoiles cachées dans le village et aux alentours
const CACHEES = [[-31, -22], [30, -20], [38, 38], [-30, 56], [58, 22], [-46, 34], [22, 60], [-52, -4], [86, 57], [-70, 40], [0, -30], [103, 46], [30, 92], [-24, 96], [66, 103], [0, 114], [-100, 30], [40, -36], [-34, -44], [12, 84]].map(([x, z], i) => ({ x, z, y: W.marche(x, z) + 2, i, h: 5 }));
const EC = new Etoiles(scene, 24); const poseCachees = () => EC.pose(CACHEES.filter((p) => !sauve.cachees.includes(p.i)));

// ---------- états ----------
let etat = 'titre', jeu = null, t = 0, vert = 0, cible = null, pres = null, fete = 0; const ducks = [B, C]; ducks.forEach((d) => { d.ground = 0; });
const place = (x, z, a) => { B.pos.set(x, W.marche(x, z), z); C.pos.set(x - Math.sin(a) * 1.2 + Math.cos(a) * 3, 0, z - Math.cos(a) * 1.2 - Math.sin(a) * 3); C.pos.y = W.marche(C.pos.x, C.pos.z); for (const d of ducks) { d.root.rotation.set(0, a, 0, 'XYZ'); d.facing = a; d.vel.set(0, 0, 0); d.y = d.vy = 0; d.onGround = true; d.torso.position.z = 0; d.torso.rotation.set(0, 0, 0); d.legs.forEach((L) => { L.hip.rotation.z = 0; }); d.ring.visible = false; } cam.yaw = a; cam.pitch = 0.3; cam.saute = true; cam.dy = cam.dp = 0; cible = null; };
place(1, 47, -0.25);
const va = (e) => { etat = e; body.classList.toggle('ecran', e === 'titre' || e === 'menu' || e === 'fin'); body.classList.toggle('jeu', e === 'marche' || e === 'jeu'); $('jauge').classList.remove('on'); };
function carte(html, cls = '') { const c = $('carte'); c.className = 'on ' + cls; c.innerHTML = `<div class="c">${html}</div>`; (c.querySelector('button.p') || c.querySelector('button')).focus({ preventScroll: true }); }
const ferme = () => { $('carte').className = ''; $('carte').innerHTML = ''; document.activeElement?.blur?.(); };
$('carte').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; sfx.click(); FAIS[b.dataset.f]?.(b.dataset.v); });
const FAIS = {
  reprendre() { ferme(); const q = sauve.encours; lance(q.id, q.niv, q); },
  jouer() { ferme(); const q = sauve.ici; if (q && W.marche(q.x, q.z) > -0.9) place(q.x, q.z, q.a); else place(0, 44, Math.PI); va('marche'); if (!Object.keys(sauve.med).length) J.msg('Suis les flèches jaunes !', 5); },
  retour() { ferme(); va('marche'); pres = null; },
  reprend() { ferme(); va(jeu ? 'jeu' : 'marche'); },
  aller(id) { ferme(); J.fondu(() => { quitte(); const l = LIEUX.find((q) => q.id === id); place(...l.arr); va('marche'); }); },
  village() { ferme(); J.fondu(() => { quitte(); place(0, 44, Math.PI); va('marche'); }); },
  encore(v) { const [id, n] = v.split(':'); ferme(); lance(id, +n); },
  suite() { ferme(); J.fondu(() => { const f = A[jeu].fin; quitte(); place(f.x, f.z, f.yaw); va('marche'); if (LIEUX.every((l) => sauve.med[l.id]) && !sauve.fete) { sauve.fete = 1; garde(); place(0, 44, Math.PI); fete = 14; J.gros('Bravo !'); J.msg('Une médaille partout ! Le village fait la fête !', 6); sfx.win(); } }); },
  son() { settings.sound = !settings.sound; saveSettings(); menu(); }, qualite() { const o = ['high', 'medium', 'low'], q = o[(o.indexOf(R.quality) + 1) % 3]; R.setQuality(q); settings.quality = q; saveSettings(); menu(); }, aide, menu, accueil() { location.href = '../'; },
};
function menu() { va('menu'); son(); carte(`<button class="x" data-f="reprend" aria-label="Fermer">✕</button><h2>${jeu ? A[jeu].nom : 'Où veux-tu aller ?'}</h2><div class="lieux">${LIEUX.map((l) => `<button data-f="aller" data-v="${l.id}"><i>${l.ic}</i>${l.nom}<em>${(sauve.niv[l.id] || []).map((q) => MED[q] || '').join('')}</em></button>`).join('')}</div><div class="b"><button class="p" data-f="reprend">Continuer</button><button data-f="village">Le village</button><button data-f="aide">Commandes</button><button data-f="son">${settings.sound ? '🔊 Son' : '🔇 Son coupé'}</button><button data-f="qualite">Image : ${{ high: 'belle', medium: 'moyenne', low: 'rapide' }[R.quality]}</button><button data-f="accueil">Carrefour des jeux</button></div>`); }
function aide() { if (etat === 'titre') FAIS.jouer(); ferme(); if (etat === 'menu') va(jeu ? 'jeu' : 'marche'); RP.aide(true); }
const NIV = [['🟢', 'Facile'], ['🔵', 'Moyen'], ['🔴', 'Difficile']], MOMENT = ['jour', 'soir', 'nuit'];
function choix(id) { const l = LIEUX.find((q) => q.id === id), m = sauve.niv[id] || []; va('menu'); carte(`<button class="x" data-f="retour" aria-label="Retour">✕</button><h2>${l.ic} ${l.nom}</h2><div class="niv">${NIV.map(([ic, nom], n) => `<button data-f="encore" data-v="${id}:${n}"${n === (m.length ? Math.max(0, m.findIndex((q) => !q)) : 0) ? ' class="p"' : ''}><i>${ic}</i><span><b>${nom}</b>${l.niv[n]}</span><em>${MED[m[n] || 0]}</em></button>`).join('')}</div><div class="b"><button data-f="retour">Retour</button></div>`); }
function lance(id, n = 0, rep = null) { quitte(); J.fondu(() => { jeu = id; J.niv = n; G.ambiance((A[id].moments || MOMENT)[n]); fin = false; J.score = 0; J.temps = 0; J.chrono = false; J.tour = ''; J.place = 0; J.jauge = 0; J.cible.y = -99; EC.im.visible = false; pres = null; $('tA').classList.remove('ici'); va('jeu'); J.reprise = rep && rep.point; A[id].debut(); J.reprise = null; J.E.total ||= 1; J.suite = 0; J.vu = -9; fantome.debut(rep && rep.point ? null : id + n, id); if (rep && rep.point) { J.score = rep.score; J.temps = rep.temps; J.E.L.forEach((q, i) => { if (rep.pris.includes(i)) q.pris = true; }); J.msg('Tu repars d’où tu étais !', 2.5); } note(); $('tA').textContent = { ski: '⤴', auto: '↪', bateau: '⚡', train: '🙌', tampon: '⚡', roue: '📷' }[id] || '⤴'; }); }
function quitte() { G.ambiance('jour'); eteint(); fantome.cache(); finPodium(); if (!jeu) return; sauve.encours = null; A[jeu].arrete(); jeu = null; J.E.pose([]); J.cible.y = -99; J.jauge = 0; son(); EC.im.visible = true; $('hud').textContent = ''; $('tA').textContent = '⤴'; J.chrono = false; G.cadre.fov = 50; }
// sauvegarde automatique : l’endroit où l’on se promène, ou la partie en cours (étape, étoiles, temps)
function note() {
  if (etat === 'titre' || etat === 'fin') return; const r1 = (x) => Math.round(x * 10) / 10;
  if (!jeu) { sauve.encours = null; sauve.ici = { x: r1(B.pos.x), z: r1(B.pos.z), a: r1(cam.yaw) }; }
  else { const p = A[jeu].point && A[jeu].point(); if (A[jeu].point && !p) return; sauve.encours = { id: jeu, niv: J.niv, ...(p ? { point: p, score: J.score, temps: r1(J.temps), pris: J.E.L.map((q, i) => (q.pris ? i : -1)).filter((i) => i >= 0) } : {}) }; }
  garde();
}
addEventListener('pagehide', note); document.addEventListener('visibilitychange', () => { if (document.hidden) note(); }); let noteT = 0;
function resultat(r) {
  const l = LIEUX.find((q) => q.id === jeu), tot = J.E.total + l.best, k = J.score / tot, m = k >= 0.72 ? 3 : k >= 0.42 ? 2 : 1, kt = J.niv ? jeu + J.niv : jeu, bat = !sauve.temps[kt] || J.temps < sauve.temps[kt]; if (bat) sauve.temps[kt] = Math.round(J.temps * 10) / 10; sauve.med[jeu] = Math.max(sauve.med[jeu] || 0, m); (sauve.niv[jeu] ||= [0, 0, 0])[J.niv] = Math.max(sauve.niv[jeu][J.niv] || 0, m); sauve.encours = null; const lf = A[jeu].fin; sauve.ici = { x: lf.x, z: lf.z, a: lf.yaw }; garde(); sfx.win(); va('fin'); son(); fantome.garde(jeu + J.niv, bat);
  const s = m < 3 ? Math.ceil(tot * (m === 2 ? 0.72 : 0.42)) - J.score : 0;
  J.fondu(() => { if (etat !== 'fin' || !jeu) return; monte(r, l); carte(`<div class="med"><b>${MED[m]}</b><div><h2>${['', 'Médaille de bronze', 'Médaille d’argent', 'Médaille d’or !'][m]}</h2>⭐ ${J.score} étoiles<br>⏱ ${duree(J.temps)}${bat ? ', ton record !' : `, record ${duree(sauve.temps[kt])}`}${r.premier ? '<br>🏁 Tu arrives premier !' : r.premier === false ? '<br>🏁 Citron est arrivé premier.' : ''}</div></div><p class="sais">💡 ${l.sais}</p>${s > 0 ? `<p>Encore ${s} étoiles pour la médaille d’${m === 2 ? 'or' : 'argent'}.</p>` : ''}<div class="b">${J.niv < 2 ? `<button class="p" data-f="encore" data-v="${jeu}:${J.niv + 1}">Niveau suivant ${NIV[J.niv + 1][0]}</button>` : ''}<button${J.niv < 2 ? '' : ' class="p"'} data-f="suite">Continuer</button><button data-f="encore" data-v="${jeu}:${J.niv}">Rejouer</button></div>`, 'fin'); });
}
// le podium : tout le monde fête la fin de l’activité sur la place du village
let pod = null;
function monte(r, l) { $('msg').classList.remove('on'); msgT = 0; const nuit = G.moment !== 'jour', q = { l, n: l.n.position.clone(), x: 0.5, t: 0, c: 0 }; A[jeu].arrete(); J.E.pose([]); J.cible.y = -99; fantome.cache(); if (G.moment === 'grotte') G.ambiance('nuit'); pod = q; POD.montre(true); POD.pose(B, r.premier === false ? 1 : 0); POD.pose(C, r.premier === false ? 0 : 1); POD.pose(l.n, 2); if (G.moment === 'nuit') lampe(POD.lampe, null, 34, 0xffd9a0, 1.5); else eteint(); void nuit; }
function finPodium() { if (!pod) return; pod.l.n.position.copy(pod.n); POD.montre(false); pod = null; for (const d of ducks) d.model.position.y = 0; }
function fetePodium(dt) { if (!pod) return; pod.t += dt; pod.c -= dt; POD.maj(pod.t, [B, C], posture); if (pod.c < 0) { pod.c = 1.1; const a = Math.random() * 6.28; J.P.boum(POD.x + Math.sin(a) * 4, POD.y + 7 + Math.random() * 2, POD.z + Math.cos(a) * 2, 34, confetti, 8); } camera.fov = camera.aspect < 1 ? 62 : 46; camera.updateProjectionMatrix(); POD.camera(camera, pod.t); }
const duree = (s) => (s >= 60 ? Math.floor(s / 60) + ' min ' : '') + (s % 60).toFixed(s >= 60 ? 0 : 1).replace('.', ',') + ' s';

// ---------- souris, doigts, boutons ----------
const souris = { bas: false, mode: false, x: 0, y: 0, a: false }; const cv = $('view'); let drag = null; const doigts = new Map(); let ecartD = 0;
cv.addEventListener('contextmenu', (e) => e.preventDefault());
cv.addEventListener('pointerdown', (e) => { cv.setPointerCapture(e.pointerId); if (e.pointerType === 'touch') { doigts.set(e.pointerId, [e.clientX, e.clientY]); ecartD = 0; } if (e.pointerType === 'mouse' && etat === 'jeu') { if (e.button === 2) souris.a = true; else if (e.button === 0) { souris.bas = souris.mode = true; souris.x = e.clientX; souris.y = e.clientY; } else drag = { id: e.pointerId, x: e.clientX, y: e.clientY, d: 0 }; return; } drag = { id: e.pointerId, x: e.clientX, y: e.clientY, d: 0, b: e.button }; });
cv.addEventListener('pointermove', (e) => {
  if (souris.bas) { souris.x = e.clientX; souris.y = e.clientY; }
  if (doigts.has(e.pointerId)) { doigts.set(e.pointerId, [e.clientX, e.clientY]); if (doigts.size === 2) { const [a, b] = [...doigts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (ecartD) cam.zoom = clamp(cam.zoom * (1 + (ecartD - d) * 0.004), 0.5, 2.2); ecartD = d; drag = null; return; } }
  if (!drag || drag.id !== e.pointerId) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.x = e.clientX; drag.y = e.clientY; drag.d += Math.abs(dx) + Math.abs(dy); if (drag.d < 7) return; const k = e.pointerType === 'touch' ? 0.0075 : 0.005; cam.calme = 0; if (etat === 'marche') { cam.yaw -= dx * k; cam.pitch = clamp(cam.pitch + dy * k * 0.6, -0.12, 1.2); } else { cam.dy = clamp(cam.dy - dx * k, -3.1, 3.1); cam.dp = clamp(cam.dp + dy * k * 0.6, -0.4, 1); }
});
const leve = (e) => { doigts.delete(e.pointerId); if (e.pointerType === 'mouse' && e.button === 0) souris.bas = false; if (drag && drag.id === e.pointerId) { if (drag.d < 7 && e.pointerType === 'mouse' && drag.b === 0 && etat === 'marche') vise(e.clientX, e.clientY); drag = null; } };
cv.addEventListener('pointerup', leve); cv.addEventListener('pointercancel', leve);
cv.addEventListener('wheel', (e) => { e.preventDefault(); cam.zoom = clamp(cam.zoom * (1 + Math.sign(e.deltaY) * 0.1), 0.5, 2.2); }, { passive: false });
const ray = new THREE.Raycaster(); // clic : le caneton marche jusque-là
function vise(x, y) { ray.setFromCamera(new THREE.Vector2(x / innerWidth * 2 - 1, 1 - y / innerHeight * 2), camera); const o = ray.ray.origin, d = ray.ray.direction; for (let s = 2; s < 160; s += 0.5) { const X = o.x + d.x * s, Z = o.z + d.z * s; if (o.y + d.y * s < W.marche(X, Z)) { cible = { x: X, z: Z, t: 0 }; J.P.boum(X, W.marche(X, Z) + 0.3, Z, 8, { vie: 0.5, taille: 0.35, croit: 0, g: 5, c: [1, 0.85, 0.2], a: 1 }, 3); return; } } }
addEventListener('keydown', (e) => { souris.mode = false; if (e.code === 'KeyM' && !e.repeat) RP.carte(); });
$('bPlein').onclick = () => { $('bPlein').blur(); pleinEcran(); }; $('bMenu').onclick = () => { sfx.click(); menu(); }; if (!document.documentElement.requestFullscreen) $('bPlein').style.display = 'none';
for (const n of ['pointerdown', 'keydown']) addEventListener(n, () => { unlockAudio(); reveilleSon(); }, { passive: true });
{ // joystick : il apparaît sous le pouce
  const j = $('joy'), b = $('bouton'); let id = null, cx, cy; const bouge = (x, y) => { let dx = (x - cx) / 46, dy = (y - cy) / 46; const l = Math.hypot(dx, dy); if (l > 1) { dx /= l; dy /= l; } b.style.transform = `translate(${dx * 42}px,${dy * 42}px)`; const m = Math.hypot(dx, dy) < 0.14; touchState.x = m ? 0 : dx; touchState.y = m ? 0 : dy; };
  j.addEventListener('pointerdown', (e) => { e.preventDefault(); id = e.pointerId; j.setPointerCapture(id); const r = j.getBoundingClientRect(); cx = clamp(e.clientX, r.left + 62, r.right - 60); cy = clamp(e.clientY, r.top + 60, r.bottom - 66); j.style.setProperty('--jx', cx - r.left - 58 + 'px'); j.style.setProperty('--jy', cy - r.top - 58 + 'px'); bouge(e.clientX, e.clientY); }); j.addEventListener('pointermove', (e) => { if (e.pointerId === id) bouge(e.clientX, e.clientY); });
  const fin2 = (e) => { if (e.pointerId !== id) return; id = null; touchState.x = touchState.y = 0; b.style.transform = ''; j.style.removeProperty('--jx'); j.style.removeProperty('--jy'); }; j.addEventListener('pointerup', fin2); j.addEventListener('pointercancel', fin2);
  const a = $('tA'); a.addEventListener('pointerdown', (e) => { e.preventDefault(); a.setPointerCapture(e.pointerId); touchState.pressed.confirm = true; tenuT = true; }); for (const n of ['pointerup', 'pointercancel']) a.addEventListener(n, () => { tenuT = false; });
  document.addEventListener('touchmove', (e) => { if (!e.target.closest?.('.c')) e.preventDefault(); }, { passive: false }); document.addEventListener('gesturestart', (e) => e.preventDefault());
} var tenuT;
const touches = new Set(); addEventListener('keydown', (e) => touches.add(e.code)); addEventListener('keyup', (e) => touches.delete(e.code)); addEventListener('blur', () => { touches.clear(); souris.bas = false; });
initKeyLabels().then(() => barreDe(true)).catch(() => {});

// commandes réunies : clavier, manette, écran tactile, souris
const I = { x: 0, y: 0, a: false, tenu: false, remet: false };
function commandes(dt) {
  pollInput(dt); const p = players[0], q = players[1]; let x = p.x || q.x, y = p.y || q.y; if (p.usingPad) souris.mode = false;
  if (souris.bas && etat === 'jeu') { x = clamp((souris.x - innerWidth / 2) / (innerWidth * 0.22), -1, 1); y = clamp((souris.y - innerHeight * 0.62) / (innerHeight * 0.26), -1, 1); if (Math.abs(x) < 0.08) x = 0; }
  I.x = x; I.y = y; I.a = p.pressed.confirm || p.pressed.jump || q.pressed.confirm || q.pressed.jump || souris.a; I.saute = p.pressed.jump || q.pressed.jump; I.ok = p.pressed.confirm || q.pressed.confirm; I.tenu = p.held.confirm || p.held.jump || q.held.confirm || tenuT || false; souris.a = false; I.remet = touches.has('KeyR') && !I.r0; I.r0 = touches.has('KeyR'); I.menu = p.pressed.back || p.pressed.start || p.pressed.book || q.pressed.back;
  I.rot = (p.usingPad || players[0].padIndex !== null ? p.rot : (touches.has('KeyR') ? 1 : 0) - (touches.has('KeyQ') ? 1 : 0)); if (etat !== 'jeu' && I.rot) { cam.yaw -= I.rot * dt * 2.1; cam.calme = 0; } else if (I.rot && p.usingPad) { cam.dy -= I.rot * dt * 2.4; cam.calme = 0; } if (p.zoom) cam.zoom = clamp(cam.zoom * (1 + p.zoom * dt), 0.5, 2.2);
  if (etat === 'titre' || etat === 'menu' || etat === 'fin') { const L = [...$('carte').querySelectorAll('button')], i = L.indexOf(document.activeElement), d = (n) => p.pressed[n] || q.pressed[n]; if (d('down') || d('right')) L[(i + 1) % L.length]?.focus(); if (d('up') || d('left')) L[(i - 1 + L.length) % L.length]?.focus(); const cl = touches.has('Enter') || touches.has('Space'); if ((p.pressed.confirm || p.pressed.start) && !cl) document.activeElement?.click?.(); else if (I.menu && etat === 'menu') FAIS.reprend(); }
  else if (I.menu && !RP.ouvert) menu();
  if (window.__vac?.pilote) { [I.x, I.y] = window.__vac.pilote; I.tenu = !!window.__vac.pilote[3]; } // tests
  if (RP.ouvert) { I.x = I.y = 0; I.a = I.saute = I.ok = I.tenu = false; }
}

// ---------- promenade ----------
const mur = (d, dx, dz) => { const p = d.pos, x0 = p.x, z0 = p.z, h0 = W.marche(x0, z0), ok = (x, z) => { const h = W.marche(x, z); return h > -0.9 && Math.abs(x) < 385 && z > -560 && z < 140 && h - h0 < Math.hypot(x - x0, z - z0) * 1.15 + 0.12; }; if (ok(x0 + dx, z0 + dz)) { p.x += dx; p.z += dz; } else if (ok(x0 + dx, z0)) p.x += dx; else if (ok(x0, z0 + dz)) p.z += dz; W.pousse(p, 0.85); };
const vue = { yaw: 0, tour: 0 }; // la direction du regard, tournée seulement par le joueur
let cote = 1; // Citron marche à côté, sans cacher Bleuet
function marche(dt) {
  let mx = 0, mz = 0; const q0 = vue; q0.yaw = cam.yaw + Math.PI; B.cap = null; const garde1 = (m) => { mx = m.x; mz = m.z; B.cap = m.cap; };
  if (Math.hypot(I.x, I.y) > 0.1 || q0.tour) { cible = null; garde1(conduis(q0, I, dt)); }
  else if (cible) { const dx = cible.x - B.pos.x, dz = cible.z - B.pos.z; cible.t += dt; if (Math.hypot(dx, dz) < 0.7 || cible.t > 14) cible = null; else garde1(vaVers(q0, dx, dz, dt)); }
  cam.yaw = q0.yaw - Math.PI;
  if (I.saute && !pres && B.jump()) { sfx.jump(); apprisT = Math.min(apprisT, 0.6); }
  B.update(dt, mx, mz, t, mur);
  const cx = B.pos.x - Math.sin(B.facing) * 1.2 + Math.cos(B.facing) * 3.3 * cote, cz = B.pos.z - Math.cos(B.facing) * 1.2 - Math.sin(B.facing) * 3.3 * cote, dx = cx - C.pos.x, dz = cz - C.pos.z, d = Math.hypot(dx, dz), f = Math.hypot(B.pos.x - C.pos.x, B.pos.z - C.pos.z); if (f > 30) { C.pos.x = cx; C.pos.z = cz; } if (f > 9) { const s1 = (C.pos.x - B.pos.x) * Math.cos(B.facing) - (C.pos.z - B.pos.z) * Math.sin(B.facing); cote = s1 < 0 ? -1 : 1; } const v = f > 3.9 || B.speed > 1 && d > 0.8 ? clamp(d / 3, 0, 1.25) : 0; C.update(dt, d > 0.1 ? dx / d * v : 0, d > 0.1 ? dz / d * v : 0, t + 1.7, mur); if (!B.onGround && C.onGround && Math.random() < dt * 5) C.jump();
  for (const q of ducks) { q.ring.visible = false; q.ground = mix(q.ground, W.marche(q.pos.x, q.pos.z), q.saute ? 1 : doux(18, dt)); if (Math.abs(q.ground - W.marche(q.pos.x, q.pos.z)) > 2) q.ground = W.marche(q.pos.x, q.pos.z); q.root.position.set(q.pos.x, q.ground, q.pos.z); }
  cam.suit(V.copy(B.root.position), cam.yaw, { dist: 13, haut: 1 + cam.pitch * 13, regard: 3, vite: 14 }); cam.dy = cam.dp = 0;
  EC.maj(dt, [B.root.position], 2.2, (p) => { sauve.cachees.push(p.i); garde(); sfx.win(); J.P.boum(p.x, p.y, p.z, 26, confetti, 7); J.msg(`Étoile cachée : ${sauve.cachees.length} / ${CACHEES.length}`, 2); });
  let q = null; for (const l of LIEUX) if (Math.hypot(l.x - B.pos.x, l.z - B.pos.z) < 5) q = l; if (q !== pres) { pres = q; $('tA').classList.toggle('ici', !!q); if (q) { msgT = Math.min(msgT, 0.01); $('tA').textContent = q.ic; sfx.move(); } else $('tA').textContent = '⤴'; } if (pres && I.ok) choix(pres.id);
}
const V = new V3();
// ---------- flèches au sol, boussole, touches, GPS et pause : les mêmes que dans tous les autres jeux ----------
const ES = { c: '<kbd>Espace</kbd>', m: '<kbd class="a">A</kbd>', d: '👆' }, GD = { c: `<kbd>←</kbd><kbd>→</kbd>`, m: '<kbd>stick gauche</kbd>', d: '🕹️' }, HB = { c: '<kbd>↑</kbd><kbd>↓</kbd>', m: '<kbd>stick gauche</kbd>', d: '🕹️' };
const suivant = () => LIEUX.find((l) => !sauve.med[l.id]) || LIEUX.find((l) => (sauve.niv[l.id] || []).filter(Boolean).length < 3);
const marchable = (x, z) => { const h = W.marche(x, z); if (h < -0.85 || Math.abs(x) > 383 || z < -558 || z > 138 || Math.abs(W.marche(x + 1.5, z) - h) > 1.7 || Math.abs(W.marche(x, z + 1.5) - h) > 1.7) return false; return !W.pousse({ x, z }, 1); };
const RP = repere({ THREE, scene, camera, k: 1, sol: W.marche, libre: marchable, pas: 2, metre: 0.5, touches: [], perso: { agir: { nom: 'commencer' }, sauter: { nom: 'sauter' }, gd: { ...GD, nom: 'tourner' }, hb: { ...HB, nom: 'avancer, freiner' }, action: { ...ES, nom: '' }, piste: { c: '<kbd>R</kbd>', m: '', d: '', nom: 'revenir sur la piste' } },
  gps: { vue: 130, lieux: () => LIEUX.map((l) => ({ x: l.x, z: l.z, ic: l.ic, nom: l.nom, fait: !!sauve.med[l.id] })), fond: () => { const p = U.uFogP.value.w; try { return photoCiel(THREE, R.r, scene, [-200, -190, 200, 150], { haut: 420, taille: 1200, gain: 0.95, avant: (c) => { U.uFogP.value.w = 0; U.uHero.value.y = -999; G.grass.group.visible = false; for (const l of LIEUX) l.s.visible = false; RP.voir(false); updateFlora(c); }, apres: () => { U.uFogP.value.w = p; G.grass.group.visible = true; RP.voir(true); updateFlora(camera); } }); } finally { U.uFogP.value.w = p; } } },
  aide: { titre: () => (jeu ? A[jeu].nom : 'La Base de Vacances'), montre: () => etat === 'marche' || etat === 'jeu', retour: '../', plus: () => (jeu ? [['💡', GESTES[jeu][3]]] : []) } });
// chaque activité : ce que font les côtés, haut et bas, et l’action
const GESTES = {
  ski: ['tourner', 'se mettre en boule, freiner', 'sauter, salto en l’air', 'Passe entre les portes. En l’air, appuie encore : salto !'], luge: ['se pencher', 'freiner', 'sauter, vrille en l’air', 'Saute par-dessus les troncs. En l’air, appuie encore : vrille !'], parapente: ['tourner', 'descendre vite, planer', '', 'Vole à travers les anneaux.'], boules: ['bouger', 'bouger', 'lancer', 'Lance quand la cible est devant toi.'],
  auto: ['tourner', 'accélérer, freiner', 'déraper', 'Garde la touche dans un virage : tu dérapes et tu gagnes un turbo.'], bateau: ['tourner', 'accélérer, freiner', 'turbo', 'Le turbo se recharge tout seul.'], train: ['se pencher', '', 'lever les bras', 'Lève les bras dans les descentes !'], tampon: ['tourner', 'avancer, reculer', 'turbo', 'Fonce sur les autres autos !'], roue: ['regarder', 'regarder', 'prendre la photo', 'Prends la photo quand le modèle est au milieu.'],
  acro: ['se balancer', 'avancer, reculer', 'sauter, lâcher', 'Saute, ou lâche la corde quand elle est tout devant.'], singes: ['aller sur les côtés', 'avancer, reculer', 'sauter, changer de liane', 'Appuie quand la liane va vers l’avant.'], grotte: ['aller sur les côtés', 'avancer, reculer', 'sauter', 'Appuie deux fois pour sauter plus loin.'], iles: ['aller sur les côtés', 'avancer, reculer', 'sauter', 'Appuie deux fois pour sauter plus loin.'],
};
let barreAv = '', appris = '', apprisT = 0;
function barreDe(force) { const c = jeu || 'marche'; if (c === barreAv && !force) return; barreAv = c; if (!jeu) { RP.barre(['avancer', 'tourner', 'sauter', 'agir', 'regarder', 'carte', 'plein', 'aide']); return; } const [gd, hb, a] = GESTES[jeu]; RP.barre(['gd', ...(hb ? ['hb'] : []), ...(a ? ['action'] : []), ...(jeu === 'auto' ? ['piste'] : []), 'plein', 'aide'], { gd: { ...GD, nom: gd }, hb: { ...HB, nom: hb }, action: { ...ES, nom: a } }); }
const maj1 = (s) => s[0].toUpperCase() + s.slice(1);
function reperes(dt) {
  const joue = etat === 'marche' || etat === 'jeu', m = etat === 'marche', n = m ? suivant() : null, c = J.cible; barreDe(); document.body.classList.toggle('course', etat === 'jeu'); if (RP.ouvert && !m) RP.carte(false);
  const but = n ? { x: n.x, z: n.z, y: n.y, ic: n.ic, nom: n.nom, r: 4.6 } : etat === 'jeu' && c.y > -50 ? { x: c.x, z: c.z, y: c.y, ic: '🎯', nom: 'Par ici !', r: 3 } : null;
  RP.maj(dt, { de: B.root.position, cap: m ? cam.yaw : B.root.rotation.y, but, via: m ? null : [], joue, yeux: !m });
  const u = m ? (pres ? '' : 'sauter') : etat === 'jeu' && GESTES[jeu][2] ? 'action' : '', cle = u && (jeu || u); if (cle !== appris) { appris = cle; apprisT = u ? 10 : 0; } if (apprisT > 0 && joue) { apprisT -= dt; if (I.a && jeu) apprisT = Math.min(apprisT, 0.6); }
  RP.action(!joue ? null : m && pres ? { touche: 'agir', txt: `${pres.ic} ${pres.nom}`, fait: () => pres && choix(pres.id) } : u && apprisT > 0 ? { touche: u, txt: maj1(jeu ? GESTES[jeu][2] : 'sauter') } : null);
}
function decor(dt) {
  LIEUX.forEach((l, i) => { const m = etat === 'marche', d = Math.hypot(l.x - camera.position.x, l.z - camera.position.z), on = m && d > 9; l.s.visible = on; anneaux[i].visible = m; if (on) { const k = clamp(0.115 - d * 0.0003, 0.062, 0.1) * (camera.aspect < 1 ? 0.8 : 1); l.s.position.set(l.x, l.y + 7.4 + Math.sin(t * 2 + i) * 0.3, l.z); l.s.scale.set(k, k, 1); l.s.material.opacity = sauve.med[l.id] ? 0.72 : 1; } anneaux[i].scale.setScalar(1 + Math.sin(t * 3) * 0.06);
    const n = l.n, dc = n.position.distanceTo(camera.position); n.visible = dc < 190; if (n.visible) { const a = Math.atan2(B.root.position.x - n.position.x, B.root.position.z - n.position.z); n.rotation.y += ecart(a - n.rotation.y) * doux(4, dt); n.userData.tick(dt, t, false, { duck: B.root.position, cam: dc, solved: false }); } });
  // les animaux saluent Bleuet quand il passe
  if (etat === 'marche') for (const n of GENS) { const d = Math.hypot(n.position.x - B.pos.x, n.position.z - B.pos.z); n.userData.sol ??= n.position.y; if (d < 4.6 && !(n.userData.dit > t)) { n.userData.dit = t + 40; n.userData.hop = 1.2; sfx.quack(0.7 + (GENS.indexOf(n) % 5) * 0.18); J.P.boum(n.position.x, n.userData.sol + 4.4, n.position.z, 12, { vie: 0.9, taille: 0.4, croit: 0, g: -1, c: [1, 0.45, 0.6], a: 1 }, 2.4); } n.userData.hop = Math.max(0, (n.userData.hop || 0) - dt); n.position.y = n.userData.sol + Math.abs(Math.sin(n.userData.hop * 7.85)) * 1.1; }
  for (const n of GENS) { const dc = n.position.distanceTo(camera.position); n.visible = dc < 95; if (n.visible) n.userData.tick(dt, t, false, { duck: B.root.position, cam: dc, solved: fete > 0 }); }
  fleche.visible = J.cible.y > -50; if (fleche.visible) { fleche.position.set(J.cible.x, J.cible.y + 2.5 + Math.sin(t * 5) * 0.6, J.cible.z); fleche.rotation.y = t * 2; }
  if (fete > 0) { fete -= dt; if (Math.random() < dt * 2.2) { const a = Math.random() * 6.28; J.P.boum(VILLAGE.x + Math.sin(a) * 14, 16 + Math.random() * 9, VILLAGE.z + Math.cos(a) * 14, 60, confetti, 14); sfx.good(); } }
}

// ---------- boucle ----------
let hudT = 0; function affiche(dt) {
  if (msgT > 0 && (msgT -= dt) <= 0) $('msg').classList.remove('on'); if (J.chrono && etat === 'jeu') J.temps += dt;
  if (etat === 'jeu' && !IS_TOUCH && (hudT += dt) > 0.12) { hudT = 0; $('hud').innerHTML = `<span>⭐ ${J.score}</span><span>⏱ ${J.temps.toFixed(1).replace('.', ',')}</span>${J.tour ? `<span>${{ bateau: '🛟', auto: 'Tour', luge: 'Piste', parapente: '⭕', boules: '⏳', train: '🎢', tampon: '⏳', roue: '📷' }[jeu] || '🚩'} ${J.tour}</span>` : ''}${J.suite > 2 && t - J.vu < 2.8 ? `<span class="serie">✨ ${J.suite}</span>` : ''}${J.place ? `<span>${J.place === 1 ? '1<sup>er</sup>' : '2<sup>e</sup>'}</span>` : ''}`; }
  reperes(dt); const j = $('jauge'), on = jeu === 'acro' && etat === 'jeu' && J.jauge !== 0; j.classList.toggle('on', on); if (on) j.firstChild.style.left = 50 - J.jauge * 46 + '%';
}
function image(dt) {
  if (RP.pause(dt)) { son(); return; } pas = dt; t += dt; commandes(dt); if ((noteT += dt) > 2) { noteT = 0; if (etat === 'marche' || etat === 'jeu') note(); }
  if (etat === 'titre') { const a = Math.sin(t * 0.2) * 1.6; camera.position.set(-3 + a, 7.6, 62); camera.lookAt(-4 + a * 0.4, 8.2, 20); C.root.rotation.y = 0.1; posture(B, { hanche: 0.15, genou: 0.3 }, t); B.root.position.set(B.pos.x, W.marche(B.pos.x, B.pos.z), B.pos.z); C.root.position.set(C.pos.x, W.marche(C.pos.x, C.pos.z), C.pos.z); }
  else if (etat === 'marche') marche(dt); else if (etat === 'jeu' && jeu) A[jeu].maj(dt, t, I); else if (jeu && etat === 'fin') fetePodium(dt);
  if (etat === 'jeu' && jeu) fantome.maj(J, B.root.position); baleine.maj(dt, etat === 'marche'); ballon.maj(dt, t, etat === 'marche', B, GENS);
  decor(dt); affiche(dt); J.P.maj(dt, R.r.domElement.height * R.scale); G.image(etat === 'menu' ? 0 : dt, t, etat === 'titre' ? V.set(0, 2.7, 20) : B.root.position, etat === 'marche' || !!jeu && A[jeu].voir);
}
R.fusion.prepare(); poseCachees(); image(0.016); R.render();
carte('<h1>La Base de Vacances</h1><p>Treize activités, trois niveaux chacune : ski, luge, fête foraine, grotte, îles du ciel… En route avec Bleuet et Citron !</p><div class="b">' + (sauve.encours && A[sauve.encours.id] ? `<button class="p" data-f="reprendre">Reprendre : ${A[sauve.encours.id].nom} ${NIV[sauve.encours.niv][0]}</button><button data-f="jouer">Le village</button>` : `<button class="p" data-f="jouer">${sauve.ici ? 'Continuer' : 'Jouer'}</button>`) + '<button data-f="aide0">Commandes</button><button data-f="accueil">Carrefour des jeux</button></div>', 'titre'); FAIS.aide0 = aide;
// arrivée directe dans une activité (?jeu=ski), par exemple depuis le GPS du Jeu du 95 : au premier niveau sans médaille
{ const id = new URLSearchParams(location.search).get('jeu'), l = LIEUX.find((q) => q.id === id); if (l) { history.replaceState(null, '', location.pathname); const m = sauve.niv[id] || [], q = sauve.encours; ferme(); place(...l.arr); if (q && q.id === id) lance(id, q.niv, q); else lance(id, m.length ? Math.max(0, [0, 1, 2].findIndex((n) => !m[n])) : 0); } }
$('voile').querySelector('u').style.width = '100%'; setTimeout(() => $('voile').classList.add('non'), 250);
const h = new THREE.Timer(); let arret = false;
window.__vac = { J, A, G, cam, ballon, image, B, C, I, lance, get etat() { return etat; }, get t() { return t; }, set arret(v) { arret = v; }, get jeu() { return jeu; }, FAIS, RP, marchable, suivant, souris, place, menu, get cible() { return cible; } };
(function boucle() { requestAnimationFrame(boucle); if (arret) return; h.update(); const d = h.getDelta(); R.rythme(d); image(Math.min(0.05, d)); R.render(); })();
void VILLAGE;
