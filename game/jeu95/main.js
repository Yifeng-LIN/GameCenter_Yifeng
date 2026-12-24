// Le Jeu du 95 : boucle du jeu, balade libre en kart ou en patins, menus et commandes.
import * as THREE from 'three';
import { charge } from './scene.js';
import { Particules, Etoiles, posture, mix, doux, ecart, clamp, confetti, reveilleSon, son, klaxonTrain } from './effets.js';
import { flotte, course, skate, anneau, conv } from './jeux.js';
import { depart, conduis, remets, choc2, poseKart, assieds, posePatin } from './conduite.js';
import { pollInput, players, keyLabel, initKeyLabels } from '../js/input.js';
import { touchState, IS_TOUCH } from '../js/touch.js';
import { sfx, settings, saveSettings, unlockAudio } from '../js/audio.js';
import { makeNPC } from '../js/npc.js';
import { place } from '../js/gfx/flora.js';
import { peinture } from './monde.js';
import { reseau } from './guide.js';
import { ouvre, entete, prive } from './ecole.js';
import { foire } from './foire.js';
import { ajoutePrive } from './foire_modeles.js';
import { carrefour } from './carrefour.js';
import { gps } from './gps.js';
import { repere, pleinEcran } from '../js/repere.js';

const $ = (id) => document.getElementById(id), V3 = THREE.Vector3, body = document.body;
if (IS_TOUCH) body.classList.add('tactile');
body.classList.add('ecran');
let sauve = { med: {}, temps: {}, etoiles: {}, cachees: [], fete: 0 }; try { sauve = { ...sauve, ...JSON.parse(localStorage.getItem('jeu95.save') || '{}') }; } catch (e) { /* première partie */ }
const garde = () => { try { localStorage.setItem('jeu95.save', JSON.stringify(sauve)); } catch (e) { /* rien */ } };

const ENTREE = new URLSearchParams(location.search).has('entree'); let AVANT = null; if (ENTREE) { document.title = 'Game Center Yifeng'; $('voile').querySelector('b').textContent = document.title; }
const E = entete(await ouvre(ENTREE ? 'Game Center Yifeng' : undefined)), HUBP = await prive('carrefour'); if (HUBP) ajoutePrive(HUBP);
const G = await charge($('view'), (k) => { $('voile').querySelector('u').style.width = 6 + k * 90 + '%'; }, E);
const { W, R, camera, bleuet: B, citron: C, scene } = G;

// ---------- caméra : suit le caneton ; la souris ou le doigt la tourne ----------
const cam = { yaw: Math.PI, pitch: 0.3, zoom: 1, dy: 0, dp: 0, pos: new V3(0, 30, 90), but: new V3(), saute: true, frein: 0, ro: 0,
  suit(p, yaw, { dist = 12, haut = 5, regard = 2.4, avant = 0, fov = 50, vite = 6, roulis = 0, colle = 14, sol: solDe = W.y } = {}, dt = pas) {
    // la vue reste derrière le caneton ; seul le joueur la tourne (souris, doigt, manette), et son réglage reste
    if (this.saute) this.cy = yaw; this.frein = Math.max(0, (this.frein || 0) - dt); this.cy += ecart(yaw - this.cy) * doux(this.frein > 0 ? 1.1 : vite, dt);
    const a = this.cy + this.dy, d = dist * this.zoom, h = clamp(haut * this.zoom + this.dp * d, 0.6, d * 1.6), f = 1 - Math.min(1, Math.abs(this.dy));
    this.ya = a; this.hc = this.saute ? h : mix(this.hc, h, doux(12, dt)); this.dc = this.saute ? d : mix(this.dc, d, doux(8, dt)); this.py = this.saute ? p.y : mix(this.py, p.y, doux(colle, dt));
    const S = Math.sin(a), K = Math.cos(a); this.pos.set(p.x - S * this.dc, this.py + this.hc, p.z - K * this.dc); const sol = solDe(this.pos.x, this.pos.z) + 0.8; if (this.pos.y < sol) this.pos.y = sol;
    const b = new V3(p.x + S * avant * f, this.py + regard, p.z + K * avant * f); if (this.saute) this.but.copy(b); this.but.lerp(b, doux(Math.max(18, colle), dt)); if (this.dy) this.but.copy(b); this.saute = false;
    camera.position.copy(this.pos); camera.lookAt(this.but); this.ro = mix(this.ro, roulis, doux(5, dt)); camera.rotateZ(this.ro); G.cadre.fov = mix(G.cadre.fov, fov, doux(4, dt)); const F = G.cadre.fov + (camera.aspect < 1 ? 16 : 0); if (Math.abs(F - camera.fov) > 0.05) { camera.fov = F; camera.updateProjectionMatrix(); }
  } };
let pas = 0.016;

// ---------- affichage ----------
let msgT = 0, fin = false; const J = {
  G, W, camera: cam, P: new Particules(scene), E: new Etoiles(scene, 120), cible: new V3(0, -99, 0), get tactile() { return IS_TOUCH || souris.mode; }, temps: 0, chrono: false, score: 0, tour: '', place: 0, vus: [], moi: null,
  msg(t, s = 1.6) { $('msg').textContent = t; $('msg').classList.add('on'); msgT = s; },
  gros(t) { const e = $('gros'); e.textContent = t; e.classList.remove('on'); void e.offsetWidth; e.classList.add('on'); },
  gagne(p) { this.score++; sfx.good(); this.P.boum(p.x, p.y, p.z, 10, { vie: 0.6, taille: 0.4, croit: 0, g: 4, c: [1, 0.8, 0.15], a: 1 }, 6); if (IS_TOUCH && this.score % 5 === 0) this.msg(`⭐ ${this.score}`, 0.8); },
  bonus(n) { this.score += n; if (n > 1) this.msg(`Bonus : +${n} ⭐`, 1.6); },
  fondu(f) { $('voile').classList.add('vide'); $('voile').classList.remove('non'); setTimeout(() => { f(); setTimeout(() => $('voile').classList.add('non'), 80); }, 360); },
  fini(r) { if (fin) return; fin = true; resultat(r); },
};
J.F = flotte(J); const F = J.F, arr = (P, i, q = 0) => { const p = P[i]; return [p.x + Math.cos(p.a) * q, p.z - Math.sin(p.a) * q, p.a]; };
const cour = conv(644881, 6879629.5), ovale = [[647384, 6878208], [647391, 6878190], [647402, 6878184], [647452, 6878232], [647460, 6878250], [647453, 6878262], [647440, 6878266], [647424, 6878255]].map((p) => conv(...p)), Ci = W.circ;
const A = {
  gp: course(J, { id: 'gp', nom: 'Le Grand Prix du village', P: Ci.village, tours: 2, rivaux: 3, vite: 1, arr: arr(Ci.village, 6) }),
  chateau: course(J, { id: 'chateau', nom: 'Le Tour du château', P: Ci.chateau, tours: 2, rivaux: 3, vite: 0.93, arr: arr(Ci.chateau, 6) }),
  etangs: course(J, { id: 'etangs', nom: 'La Course de l’étang', P: Ci.etangs, tours: 2, rivaux: 3, vite: 0.93, arr: arr(Ci.etangs, 6) }),
  skate: skate(J, { nom: 'Le Skatepark de la cour', C: cour, u: [36, 25], arr: [cour[0] - 24, cour[1] - 16, 0.96] }),
  anneau: anneau(J, { nom: 'L’Anneau des patineurs', pts: ovale, arr: [ovale[4][0], ovale[4][1], 2.5] }),
  trav: course(J, { id: 'trav', nom: 'La Grande Traversée', P: W.trav, tours: 1, rivaux: 1, vite: 0.97, arr: arr(W.trav, W.trav.length - 8) }),
};
const LIEUX = [
  { id: 'chateau', ic: '🏎️', nom: 'Le Tour du château', p: arr(Ci.chateau, 10, 9), np: 'fox', sais: 'Un kart n’a pas de ressorts : c’est son cadre en tubes qui se plie un tout petit peu dans les virages.', best: 10 },
  { id: 'skate', ic: '🛼', nom: 'Le Skatepark de la cour', p: [cour[0] - 27, cour[1] - 10, 0.96], np: 'rabbit', type: 'patin', sais: 'En l’air, serre les bras contre toi et tu tournes plus vite. Les patineurs font pareil sur la glace !', best: 0 },
  { id: 'trav', ic: '🗺️', nom: 'La Grande Traversée', p: arr(W.trav, 2, 7), np: 'goose', sais: 'Cette route existe vraiment : les pentes, les maisons et les arbres viennent de mesures faites en avion au laser.', best: 10 },
  { id: 'etangs', ic: '🏎️', nom: 'La Course de l’étang', p: arr(Ci.etangs, 10, 9), np: 'beaver', sais: 'Sur l’herbe, les pneus lisses d’un kart glissent. Ils sont faits pour coller au bitume bien sec.', best: 10 },
  { id: 'anneau', ic: '🛼', nom: 'L’Anneau des patineurs', p: [ovale[3][0] + 5, ovale[3][1] + 7, -0.6], np: 'koala', type: 'patin', sais: 'Pour avancer en patins, on pousse sur le côté, pas vers l’arrière. Une poussée longue va plus loin que deux petites.', best: 10 },
  { id: 'gp', ic: '🏁', nom: 'Le Grand Prix du village', p: arr(Ci.village, 12, 7.5), np: 'cow', sais: 'Ce village est construit sur une colline. Beaucoup de vieilles maisons y sont en pierre meulière, une pierre pleine de petits trous.', best: 10 },
];
for (const l of LIEUX) { const q = W.place(l.p[0], l.p[1], 2.4); l.x = q.x; l.z = q.z; const m = W.place(q.x + Math.cos(l.p[2]) * 3.4, q.z - Math.sin(l.p[2]) * 3.4, 0.9); l.nx = m.x; l.nz = m.z; const r = W.place(q.x - Math.sin(l.p[2]) * 9, q.z - Math.cos(l.p[2]) * 9, 1.9); l.arr = [r.x, r.z, Math.atan2(q.x - r.x, q.z - r.z)]; }
// jeu conseillé : le premier sans médaille, en partant de l’école de départ
// au carrefour, la flèche montre une entrée pas encore essayée ; ailleurs, le prochain jeu de la ville
const suivant = () => { const l = LIEUX.find((q) => !sauve.med[q.id]); if (CARR && Math.hypot(moi.x - CARR.x, moi.z - CARR.z) < 110) { const q = ENTREES.find((e) => !sauve.carr?.[e.id] && !sauve.essais?.includes(e.id)); if (q) return q; } return l && MUR && l === LIEUX[0] && Math.hypot(moi.x - MUR.x, moi.z - MUR.z) < 260 ? MUR : l; };
const fleche1 = () => { const l = suivant(); if (l && !Object.keys(sauve.med).length) J.msg(l === MUR ? 'Suis la flèche jaune : grimpe au Grand Mur, puis file en tyrolienne !' : `Suis la flèche jaune : ${l.nom} !`, 5); };
const accueille = () => { const e = $('enseigne') || document.body.appendChild(Object.assign(document.createElement('div'), { id: 'enseigne' })); e.textContent = 'Game Center Yifeng'; e.classList.remove('fini'); setTimeout(() => e.classList.add('fini'), 3500); };
const MED = ['', '🥉', '🥈', '🥇'];

// panneaux ronds qui flottent au-dessus de chaque activité
const rond = (ic) => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); g.beginPath(); g.arc(64, 64, 58, 0, 7); g.fillStyle = '#fffdf7'; g.fill(); g.lineWidth = 9; g.strokeStyle = '#ffd23f'; g.stroke(); g.font = '66px "Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(ic, 64, 70); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false, transparent: true, sizeAttenuation: false, toneMapped: false })); s.renderOrder = 20; scene.add(s); return s; };
for (const l of LIEUX) { l.s = rond(l.ic); l.y = W.y(l.x, l.z); l.n = makeNPC(l.np); l.n.scale.multiplyScalar(0.62); l.n.position.set(l.nx, W.y(l.nx, l.nz), l.nz); scene.add(l.n); }
const fleche = new THREE.Mesh(new THREE.ConeGeometry(0.8, 1.8, 5), new THREE.MeshBasicMaterial({ color: 0xffc21a, toneMapped: false })); fleche.rotation.x = Math.PI; fleche.visible = false; scene.add(fleche);
const cercle = new THREE.Mesh(new THREE.RingGeometry(2.5, 3, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffd23f, transparent: true, opacity: 0.8, depthWrite: false, toneMapped: false })); const anneaux = LIEUX.map((l) => { const m = cercle.clone(); m.position.set(l.x, l.y + 0.14, l.z); scene.add(m); return m; });
// habitants, élèves et public au bord des circuits
const GENS = []; { const N = ['cow', 'rabbit', 'panda', 'pig', 'koala', 'giraffe', 'bear', 'deer', 'beaver', 'goose', 'fox', 'squirrel'], met = (x, z, a) => { const q = W.place(x, z, 0.8); if (Math.hypot(q.x - x, q.z - z) > 5) return; const n = makeNPC(N[GENS.length % N.length]); n.scale.multiplyScalar(0.56 + (GENS.length % 3) * 0.06); n.position.set(q.x, W.y(q.x, q.z), q.z); n.rotation.y = n.a0 = a; n.visible = false; scene.add(n); GENS.push(n); };
  for (const k of ['village', 'chateau', 'etangs']) { const P = Ci[k]; for (let i = 3; i < P.length; i += Math.round(P.length / 9)) for (const o of [0, 1]) { const p = P[(i + o) % P.length], q = (P.w / 2 + 1.7) * (o || i % 2 ? 1 : -1); met(p.x + Math.cos(p.a) * q, p.z - Math.sin(p.a) * q, p.a - Math.PI / 2 * Math.sign(q)); } } for (let i = 0; i < 6; i++) met(cour[0] + Math.sin(i * 1.05) * 41, cour[1] + Math.cos(i * 1.05) * 30, i * 1.05 + Math.PI); for (let i = 60; i < W.trav.length - 40; i += 130) { const p = W.trav[i]; met(p.x + Math.cos(p.a) * 6.4, p.z - Math.sin(p.a) * 6.4, p.a - 1.57); } }
{ // arches et barrières de départ
  const toile = (txt, c) => { const e = document.createElement('canvas'); e.width = 1024; e.height = 128; const g = e.getContext('2d'); g.fillStyle = c; g.fillRect(0, 0, 1024, 128); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) if ((i + j) % 2) { g.fillStyle = '#fff'; g.fillRect(i * 32, j * 32, 32, 32); g.fillRect(1024 - 128 + i * 32, j * 32, 32, 32); } g.fillStyle = '#fff'; let tp = 84; do { g.font = `900 ${tp}px Nunito, "Segoe UI", sans-serif`; tp -= 4; } while (g.measureText(txt).width > 730); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, 512, 70); const t = new THREE.CanvasTexture(e); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }, metal = new THREE.MeshStandardMaterial({ color: 0xd8dde2, metalness: 0.7, roughness: 0.35 });
  for (const [p, w, txt, c] of [[Ci.village[0], 12, 'GRAND PRIX DU VILLAGE', '#c8262c'], [Ci.chateau[0], 10, 'LE TOUR DU CHÂTEAU', '#1f62b8'], [Ci.etangs[0], 10, 'LA COURSE DE L’ÉTANG', '#1c8458'], [W.trav[4], 9, 'LA GRANDE TRAVERSÉE', '#e07b12'], [W.trav[W.trav.length - 6], 9, 'ARRIVÉE', '#e07b12']]) { const y = W.y(p.x, p.z), g = new THREE.Group(); g.position.set(p.x, y, p.z); g.rotation.y = p.a; scene.add(g); const b = new THREE.Mesh(new THREE.BoxGeometry(w + 0.5, 1.5, 0.3), new THREE.MeshStandardMaterial({ map: toile(txt, c), roughness: 0.7 })); b.position.y = 6.4; b.castShadow = true; g.add(b); for (const s of [-1, 1]) { const x = p.x + Math.cos(p.a) * s * w / 2, z = p.z - Math.sin(p.a) * s * w / 2, h = W.y(x, z) - y - 0.5, m = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 7.1 - h, 10), metal); m.position.set(s * w / 2, (7.1 + h) / 2, 0); m.castShadow = true; g.add(m); W.mur.ajoute(x, z, x, z, 0.2); } b.userData.seul = metal.userData.seul = true; }
}
// étoiles cachées dans le village et aux alentours
const CACHEES = []; { let s = 7; const h = () => (s = (s * 16807) % 2147483647) / 2147483647, ax = W.D.axes; for (let n = 0; n < 4000 && CACHEES.length < 30; n++) { const a = ax[Math.floor(h() * ax.length)][2], i = Math.floor(h() * a.length / 2) * 2, x = a[i] / 10, z = a[i + 1] / 10; if (Math.abs(x) > W.lx - 60 || Math.abs(z) > W.lz - 60 || CACHEES.some((p) => Math.hypot(p.x - x, p.z - z) < 420) || !W.mur.libre(x, z, 1.8)) continue; CACHEES.push({ x, z, y: W.y(x, z) + 1.5, i: CACHEES.length, h: 4, t: 0.8 }); } }
const EC = new Etoiles(scene, 32); const poseCachees = () => EC.pose(CACHEES.filter((p) => !sauve.cachees.includes(p.i)));

// ---------- états ----------
let trace = null, but = null, iT = 9;
let etat = 'titre', jeu = null, t = 0, vert = 0, cible = null, pres = null, fete = 0; const ducks = [B, C]; let moi, ami, genre = 'kart';
const pose = (x, z, a, g = genre) => { if (typeof fetes === 'function') fetes(); genre = g; const q = W.place(x, z, 1.7); moi = depart(W, q.x, q.z, a, g); const r = W.place(q.x + Math.cos(a) * 3.2, q.z - Math.sin(a) * 3.2, 1.5); ami = depart(W, r.x, r.z, a, g); habille(); cam.saute = true; cam.dy = cam.dp = 0; cible = null; trace = null; iT = 9; montre(0.016); };
const habille = () => { for (let i = 0; i < 4; i++) F.monte(i, i < 2 ? genre : null); $('bRoue').textContent = genre === 'kart' ? '🛼' : '🏎️'; $('tA').textContent = genre === 'kart' ? '↪' : '⤴'; };
const montre = (dt) => { [moi, ami].forEach((o, i) => { if (genre === 'kart') { poseKart(W, F.karts[i], o, dt); assieds(ducks[i], F.karts[i], o, t + i); } else posePatin(W, ducks[i], o, dt, t + i); }); };
function change() { if (etat !== 'marche' || FO.actif) return; const g = genre === 'kart' ? 'patin' : 'kart', a = moi.yaw, v = Math.min(moi.v, 16), s = moi.surs; pose(moi.x, moi.z, a, g); moi.v = v; moi.surs = s; cam.saute = false; sfx.open(); J.P.boum(moi.x, moi.y + 0.6, moi.z, 16, confetti, 3); }
// fêtes foraines sur les parkings : on y monte pendant la balade
const OPT = { sauve, garde, pose: (...a) => pose(...a), monture: (g) => { for (let i = 0; i < 4; i++) F.monte(i, g); } }, FOIRE = foire(J, OPT); J.loin = FOIRE.F.loin;
// ... et le Carrefour des jeux, d’où partent tous les autres jeux
const part = (u) => { note(); $('voile').classList.add('vide'); $('voile').classList.remove('non'); setTimeout(() => { location.href = u; }, 420); };
const HUB = carrefour(J, { ...OPT, part, carte: (n) => FAIS[n]() }, HUBP); addEventListener('pageshow', (ev) => { if (ev.persisted) { HUB.revient(); $('voile').classList.add('non'); if (etat === 'menu') FAIS.reprend(); } });
const FO = { A: [...FOIRE.A, ...HUB.A], lieux: FOIRE.lieux, F: FOIRE.F, get q() { return HUB.actif ? HUB : FOIRE; }, get actif() { return FOIRE.actif || HUB.actif; }, get cur() { return this.q.cur; }, get etat() { return this.q.etat; }, monte(l, d) { (l.hub ? HUB : FOIRE).monte(l, d); }, arrete() { FOIRE.arrete(); HUB.arrete(); }, maj(...a) { this.q.maj(...a); }, decor(...a) { FOIRE.decor(...a); HUB.decor(...a); } };
const RONDS = FO.A.map((q) => { const m = cercle.clone(); m.position.set(q.x, q.y + 0.14, q.z); scene.add(m); q.s = rond(q.ic); return m; }), TOUS = [...LIEUX, ...FO.lieux], monteA = (l, d) => { pres = null; sauve.essais ||= []; if (l.hub || l === MUR) { if (!sauve.essais.includes(l.id)) sauve.essais.push(l.id); garde(); } $('tA').classList.remove('ici'); $('tA').textContent = '👆'; msgT = Math.min(msgT, 0.01); FO.monte(l, d); }, entre = (l) => (l.fo ? (l.id.startsWith('va_') && GPS ? FAIS.gps(l.type) : monteA(l)) : lance(l.id));
const maison = [W.trav[1].x, W.trav[1].z, W.trav[6].a]; { const q = Ci.chateau[Ci.chateau.length - 12]; maison.splice(0, 3, q.x, q.z, q.a); }
// une nouvelle partie commence au carrefour des jeux, là où chaque véhicule mène à un autre jeu
for (const l of FO.lieux) Object.assign(l, W.place(l.x, l.z, 2)); // le but du GPS est toujours un endroit où l’on peut rouler
const CARR = TOUS.find((l) => l.id === 'feteG'), MUR = FO.A.find((q) => q.id === 'zipGH'); if (CARR) maison.splice(0, 3, ...CARR.arr);
const ENTREES = [MUR, ...['va_avion', 'va_fusee', 'va_ballon', 'va_dirigeable', 'va_drone', 'va_sousmarin', 'va_jeep', 'va_tracteur'].map((id) => FO.A.find((q) => q.id === id))].filter(Boolean);
pose(...maison, 'kart');
// la place du caneton est gardée toute seule ; un jeu quitté en route reprend devant son départ
let parti = false, gardeT = 0; const note = () => { if (!parti) return; const l = jeu && etat !== 'fin' && LIEUX.find((q) => q.id === jeu), f = jeu && etat === 'fin' && A[jeu].fin, n = (v) => Math.round(v * 100) / 100; sauve.pos = (l ? [...l.arr, l.type || 'kart'] : f ? [f[0], f[1], f[2], genre] : [moi.x, moi.z, moi.yaw, genre]).map((v) => (typeof v === 'number' ? n(v) : v)); garde(); };
addEventListener('pagehide', note); document.addEventListener('visibilitychange', () => { if (document.hidden) note(); });
const retour = () => { const p = sauve.pos; return Array.isArray(p) && p.slice(0, 3).every(Number.isFinite) && Math.abs(p[0]) < W.lx && Math.abs(p[1]) < W.lz ? [p[0], p[1], p[2], p[3] === 'patin' ? 'patin' : 'kart'] : null; };
const va = (e) => { etat = e; if (e !== 'marche') $('enseigne')?.classList.add('fini'); body.classList.toggle('ecran', e === 'titre' || e === 'menu' || e === 'fin'); body.classList.toggle('jeu', e === 'marche' || e === 'jeu'); };
function carte(html, cls = '') { const c = $('carte'); c.className = 'on ' + cls; c.innerHTML = `<div class="c">${html}</div>`; (c.querySelector('button.p') || c.querySelector('button')).focus({ preventScroll: true }); }
const ferme = () => { $('carte').className = ''; $('carte').innerHTML = ''; document.activeElement?.blur?.(); };
$('carte').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; sfx.click(); FAIS[b.dataset.f]?.(b.dataset.v); });
const FAIS = {
  jouer() { ferme(); parti = true; const p = retour(); pose(...(p || [...maison, 'kart'])); va('marche'); note(); if (!p && CARR) { accueille(); return; } fleche1(); },
  depart() { sauve.pos = null; FAIS.jouer(); },
  ici() { const p = AVANT; ferme(); J.fondu(() => { quitte(); pose(...p); va('marche'); note(); }); },
  carrefour() { if (!CARR) return; ferme(); J.fondu(() => { quitte(); pose(...CARR.arr, genre); va('marche'); note(); }); },
  reprend() { if (!parti) { FAIS.jouer(); return; } ferme(); va(jeu ? 'jeu' : 'marche'); },
  aller(id) { ferme(); J.fondu(() => { quitte(); const l = TOUS.find((q) => q.id === id); pose(...l.arr, l.type || (l.fo ? genre : 'kart')); va('marche'); }); },
  encore(id) { ferme(); lance(id); },
  suite() { ferme(); J.fondu(() => { const l = LIEUX.find((q) => q.id === jeu), f = A[jeu].fin; quitte(); pose(f[0], f[1], f[2], l.type || 'kart'); va('marche'); if (LIEUX.every((q) => sauve.med[q.id]) && !sauve.fete) { sauve.fete = 1; garde(); fete = 14; J.gros('Bravo !'); J.msg('Six médailles ! Toute la ville fait la fête !', 6); sfx.win(); } else { const n = suivant(); if (n) J.msg(`Prochain jeu : ${n.nom}`, 3.5); } note(); }); },
  change() { ferme(); va('marche'); change(); },
  son() { settings.sound = !settings.sound; saveSettings(); menu(); }, qualite() { const o = ['high', 'medium', 'low'], q = o[(o.indexOf(R.quality) + 1) % 3]; R.setQuality(q); settings.quality = q; saveSettings(); menu(); }, aide, sources, menu,
};
function menu() { va('menu'); son(); carte(`<h2>${jeu ? A[jeu].nom : 'Où veux-tu aller ?'}</h2><div class="duo"><canvas class="grand" width="1160" height="710"></canvas><div class="lieux">${LIEUX.map((l) => `<button data-f="aller" data-v="${l.id}"><i>${l.ic}</i>${l.nom}<em>${MED[sauve.med[l.id] || 0]}</em></button>`).join('')}</div></div><div class="b"><button class="p" data-f="reprend">Continuer</button>${jeu ? '' : `<button data-f="change">${genre === 'kart' ? '🛼 Mettre les patins' : '🏎️ Prendre le kart'}</button>`}${jeu ? '' : '<button data-f="foires">🎡 Fêtes foraines</button>'}${jeu || !HUBP ? '' : '<button data-f="carrefour">🧭 Carrefour des jeux</button>'}${jeu || !GPS ? '' : '<button data-f="gps">🗺️ GPS</button>'}${jeu || !AVANT ? '' : '<button data-f="ici">📍 Où j’étais</button>'}<button data-f="aide">Commandes</button><button data-f="son">${settings.sound ? '🔊 Son' : '🔇 Son coupé'}</button><button data-f="qualite">Image : ${{ high: 'belle', medium: 'moyenne', low: 'rapide' }[R.quality]}</button><button data-f="sources">Sources</button></div>`, 'large'); grandPlan(document.querySelector('.grand')); }
FAIS.foires = () => { va('menu'); carte(`<h2>Fêtes foraines</h2><div class="lieux">${FO.lieux.filter((l) => !l.prive).map((l) => `<button data-f="aller" data-v="${l.id}"><i>${l.ic}</i>${l.nom}</button>`).join('')}</div><div class="b"><button class="p" data-f="menu">Retour</button></div>`); };
FAIS.etude = () => { va('menu'); carte('<h2>Les jeux d’étude</h2><p>Cette porte ouvre un autre site, avec son propre mot de passe.</p><div class="b"><button class="p" data-f="etudeva">Entrer</button><button data-f="reprend">Rester ici</button></div>'); }; FAIS.etudeva = () => { ferme(); part(HUBP.etude); };
// au bout du vol en drone : deux jeux au même endroit
// le GPS s’ouvre avant chaque départ : la route sur la carte, puis « Départ ! »
const GPS = HUBP?.geo ? gps(HUBP.geo, { carte: (h, c) => { va('menu'); carte(h, c); }, tactile: () => IS_TOUCH }) : null; let gpsDe = '';
FAIS.gps = (v) => { if (!v || v === 'drone') HUB.prepare('drone').catch(() => {}); gpsDe = etat === 'menu' ? 'menu' : 'reprend'; GPS.ouvre(v || null); }; FAIS.gpsva = (id) => GPS.choisit(id); FAIS.gpsnon = () => FAIS[gpsDe]();
FAIS.gpspart = () => { const d = GPS.d, q = FO.A.find((l) => l.id === 'va_' + d.veh); ferme(); J.fondu(() => { quitte(); pose(q.x, q.z, q.a, genre); va('marche'); note(); monteA(q, d); }); };
function aide() { if (etat === 'titre') { FAIS.jouer(); return RP.aide(true); } ferme(); if (etat === 'menu') va(jeu ? 'jeu' : 'marche'); RP.aide(true); }
function sources() { va('menu'); carte(`<h2>Sources</h2><p class="credit">Relief, bâtiments, arbres et couleurs : IGN (BD TOPO, LiDAR HD, BD ORTHO), licence ouverte Etalab 2.0. Rues : © les contributeurs d’OpenStreetMap, licence ODbL. Vues de rue : Panoramax, Licence Ouverte 2.0. Parcelles : cadastre Etalab.</p><div class="b"><button class="p" data-f="menu">Retour</button></div>`); }
function lance(id) { quitte(); J.fondu(() => { jeu = id; fin = false; J.score = 0; J.temps = 0; J.chrono = false; J.tour = ''; J.place = 0; J.cible.y = -99; EC.im.visible = false; pres = null; $('tA').classList.remove('ici'); va('jeu'); A[id].debut(); $('bRoue').classList.add('non'); $('tA').textContent = { skate: '⤴', anneau: '👟' }[id] || '↪'; }); }
function quitte() { if (!jeu) return; const e = A[jeu]._etat().e; A[jeu].arrete(); jeu = null; J.E.pose([]); J.cible.y = -99; son(); EC.im.visible = true; $('hud').textContent = ''; $('tA').textContent = '↪'; $('bRoue').classList.remove('non'); J.chrono = false; G.cadre.fov = 52; if (e) pose(e.x, e.z, e.yaw, e.type); }
function resultat(r) {
  const l = LIEUX.find((q) => q.id === jeu), tot = J.E.total + l.best, k = J.score / tot, m = k >= 0.72 ? 3 : k >= 0.42 ? 2 : 1, bat = !sauve.temps[jeu] || J.temps < sauve.temps[jeu]; if (bat) sauve.temps[jeu] = Math.round(J.temps * 10) / 10; sauve.med[jeu] = Math.max(sauve.med[jeu] || 0, m); sauve.etoiles[jeu] = Math.max(sauve.etoiles[jeu] || 0, J.score); garde(); sfx.win(); va('fin'); son();
  const s = m < 3 ? Math.ceil(tot * (m === 2 ? 0.72 : 0.42)) - J.score : 0;
  carte(`<div class="med"><b>${MED[m]}</b><div><h2>${['', 'Médaille de bronze', 'Médaille d’argent', 'Médaille d’or !'][m]}</h2>⭐ ${J.score} étoiles<br>⏱ ${duree(J.temps)}${bat ? ', ton record !' : `, record ${duree(sauve.temps[jeu])}`}${r.place === 1 ? '<br>🏁 Tu arrives premier !' : r.place ? `<br>🏁 Tu arrives ${r.place}<sup>e</sup>.` : ''}</div></div><p class="sais">💡 ${l.sais}</p>${s > 0 ? `<p>Encore ${s} étoiles pour la médaille d’${m === 2 ? 'or' : 'argent'}.</p>` : ''}<div class="b"><button class="p" data-f="suite">Continuer</button><button data-f="encore" data-v="${jeu}">Rejouer</button></div>`);
}
const duree = (s) => (s >= 60 ? Math.floor(s / 60) + ' min ' : '') + (s % 60).toFixed(s >= 60 ? 0 : 1).replace('.', ',') + ' s';

// ---------- souris, doigts, boutons ----------
const souris = { bas: false, mode: false, x: 0, y: 0, a: false }; const cv = $('view'); let drag = null; const doigts = new Map(); let ecartD = 0;
cv.addEventListener('contextmenu', (e) => e.preventDefault());
cv.addEventListener('pointerdown', (e) => { cv.setPointerCapture(e.pointerId); if (e.pointerType === 'touch') { doigts.set(e.pointerId, [e.clientX, e.clientY]); ecartD = 0; } if (e.pointerType === 'mouse' && (etat === 'jeu' || etat === 'marche')) { if (e.button === 2) souris.a = true; else if (e.button === 0) { souris.bas = souris.mode = true; souris.x = e.clientX; souris.y = e.clientY; } else drag = { id: e.pointerId, x: e.clientX, y: e.clientY, d: 0 }; return; } drag = { id: e.pointerId, x: e.clientX, y: e.clientY, d: 0, b: e.button }; });
cv.addEventListener('pointermove', (e) => {
  if (souris.bas) { souris.x = e.clientX; souris.y = e.clientY; }
  if (doigts.has(e.pointerId)) { doigts.set(e.pointerId, [e.clientX, e.clientY]); if (doigts.size === 2) { const [a, b] = [...doigts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (ecartD) cam.zoom = clamp(cam.zoom * (1 + (ecartD - d) * 0.004), 0.5, 2.2); ecartD = d; drag = null; return; } }
  if (!drag || drag.id !== e.pointerId) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.x = e.clientX; drag.y = e.clientY; drag.d += Math.abs(dx) + Math.abs(dy); if (drag.d < 7) return; const k = e.pointerType === 'touch' ? 0.0075 : 0.005; { cam.dy = ecart(cam.dy - dx * k); cam.dp = clamp(cam.dp + dy * k * 0.6, -0.4, 1); }
});
const leve = (e) => { doigts.delete(e.pointerId); if (e.pointerType === 'mouse' && e.button === 0) souris.bas = false; if (drag && drag.id === e.pointerId) { drag = null; } };
cv.addEventListener('pointerup', leve); cv.addEventListener('pointercancel', leve);
cv.addEventListener('wheel', (e) => { e.preventDefault(); cam.zoom = clamp(cam.zoom * (1 + Math.sign(e.deltaY) * 0.1), 0.5, 2.2); }, { passive: false });
addEventListener('keydown', (e) => { souris.mode = false; if (e.code === 'KeyC' && !e.repeat) change(); if (e.code === 'KeyV' && !e.repeat) cam.dy = cam.dp = 0; if (e.code === 'KeyM' && !e.repeat) (jeu ? grandit : RP.carte)(); });
$('bPlein').onclick = () => { $('bPlein').blur(); pleinEcran(); }; $('plan').onclick = () => grandit(); $('bRoue').onclick = () => { $('bRoue').blur(); change(); }; $('bMenu').onclick = () => { sfx.click(); menu(); }; if (!document.documentElement.requestFullscreen) $('bPlein').style.display = 'none';
for (const n of ['pointerdown', 'keydown']) addEventListener(n, () => { unlockAudio(); reveilleSon(); }, { passive: true });
{ // joystick : il apparaît sous le pouce
  const j = $('joy'), b = $('bouton'); let id = null, cx, cy; const bouge = (x, y) => { let dx = (x - cx) / 46, dy = (y - cy) / 46; const l = Math.hypot(dx, dy); if (l > 1) { dx /= l; dy /= l; } b.style.transform = `translate(${dx * 42}px,${dy * 42}px)`; const m = Math.hypot(dx, dy) < 0.14; touchState.x = m ? 0 : dx; touchState.y = m ? 0 : dy; };
  j.addEventListener('pointerdown', (e) => { e.preventDefault(); id = e.pointerId; j.setPointerCapture(id); const r = j.getBoundingClientRect(); cx = clamp(e.clientX, r.left + 62, r.right - 60); cy = clamp(e.clientY, r.top + 60, r.bottom - 66); j.style.setProperty('--jx', cx - r.left - 58 + 'px'); j.style.setProperty('--jy', cy - r.top - 58 + 'px'); bouge(e.clientX, e.clientY); }); j.addEventListener('pointermove', (e) => { if (e.pointerId === id) bouge(e.clientX, e.clientY); });
  const fin2 = (e) => { if (e.pointerId !== id) return; id = null; touchState.x = touchState.y = 0; b.style.transform = ''; j.style.removeProperty('--jx'); j.style.removeProperty('--jy'); }; j.addEventListener('pointerup', fin2); j.addEventListener('pointercancel', fin2);
  const a = $('tA'); a.addEventListener('pointerdown', (e) => { e.preventDefault(); a.setPointerCapture(e.pointerId); touchState.pressed.confirm = true; tenuT = true; }); for (const n of ['pointerup', 'pointercancel']) a.addEventListener(n, () => { tenuT = false; });
  document.addEventListener('touchmove', (e) => { if (!e.target.closest?.('.c')) e.preventDefault(); }, { passive: false }); document.addEventListener('gesturestart', (e) => e.preventDefault());
} var tenuT;
const touches = new Set(); addEventListener('keydown', (e) => touches.add(e.code)); addEventListener('keyup', (e) => touches.delete(e.code)); addEventListener('blur', () => { touches.clear(); souris.bas = false; });
initKeyLabels().then(() => barreDe()).catch(() => {});

// commandes réunies : clavier, manette, écran tactile, souris
const I = { x: 0, y: 0, a: false, tenu: false, remet: false };
function commandes(dt) {
  pollInput(dt); const p = players[0], q = players[1]; let x = p.x || q.x, y = p.y || q.y; if (p.usingPad) souris.mode = false;
  if (souris.bas && (etat === 'jeu' || etat === 'marche')) { x = clamp((souris.x - innerWidth / 2) / (innerWidth * 0.22), -1, 1); y = clamp((souris.y - innerHeight * 0.62) / (innerHeight * 0.26), -1, 1); if (Math.abs(x) < 0.08) x = 0; }
  I.x = x; I.y = y; I.a = p.pressed.confirm || p.pressed.jump || q.pressed.confirm || q.pressed.jump || souris.a; I.saute = p.pressed.jump || q.pressed.jump; I.ok = p.pressed.confirm || q.pressed.confirm; I.tenu = p.held.confirm || p.held.jump || q.held.confirm || tenuT || false; souris.a = false; I.remet = touches.has('KeyR') && !I.r0 || remettre; remettre = false; I.r0 = touches.has('KeyR'); if (p.usingPad && p.pressed.book) change(); I.menu = p.pressed.back || p.pressed.start || q.pressed.back;
  I.rot = (p.usingPad || players[0].padIndex !== null ? p.rot : (touches.has('KeyR') ? 1 : 0) - (touches.has('KeyQ') ? 1 : 0)); if (I.rot && p.usingPad) { cam.dy = ecart(cam.dy - I.rot * dt * 2.4); } if (p.zoom) cam.zoom = clamp(cam.zoom * (1 + p.zoom * dt), 0.5, 2.2);
  if (etat === 'titre' || etat === 'menu' || etat === 'fin') { const L = [...$('carte').querySelectorAll('button')], i = L.indexOf(document.activeElement), d = (n) => p.pressed[n] || q.pressed[n]; if (d('down') || d('right')) L[(i + 1) % L.length]?.focus(); if (d('up') || d('left')) L[(i - 1 + L.length) % L.length]?.focus(); const cl = touches.has('Enter') || touches.has('Space'); if ((p.pressed.confirm || p.pressed.start) && !cl) document.activeElement?.click?.(); else if (I.menu && etat === 'menu') FAIS.reprend(); }
  else if (I.menu && !RP.ouvert) menu();
  if (RP.ouvert) { I.x = I.y = 0; I.a = I.saute = I.ok = I.tenu = false; }
  if (robot) robot(I);
}
let remettre = false; // la bulle « revenir sur la route », quand on n’avance plus
let robot = null; // pilote automatique des tests

// ---------- balade libre ----------
function fetes() { try { FO.arrete(); } catch (e) { /* pas encore prêtes */ } }
function marche(dt) {
  if (FO.actif) { FO.maj(dt, t, I); return; }
  const gaz = clamp(-I.y, -1, 1), tact = IS_TOUCH && Math.hypot(I.x, I.y) > 0.2, g = tact ? (I.y > 0.55 ? -1 : Math.max(gaz, 0.75)) : gaz, kart = genre === 'kart';
  if (!kart && (I.saute || I.a && !pres)) { if (!moi.air) { moi.air = true; moi.vol = 0; moi.vy = Math.max(0, moi.vy) + 7.4; sfx.jump(); } else if (!(moi.tour > 0)) moi.tour = 1; }
  F.choc(moi, conduis(W, moi, { main: true, gaz: g, x: I.x, der: I.tenu && kart }, dt)); moi.pousse = mix(moi.pousse ?? 0, g > 0.1 ? 1 : 0, doux(6, dt)); if (I.remet) { remets(W, moi); cam.saute = true; J.P.boum(moi.x, moi.y + 0.6, moi.z, 14, confetti, 3); }
  // Citron roule à côté ; s’il est trop loin, il réapparaît derrière
  { const s = Math.sin(moi.yaw), k = Math.cos(moi.yaw), av = clamp(moi.v * 0.35, 2, 9), bx = moi.x + k * 3 * cote + s * av, bz = moi.z - s * 3 * cote + k * av, d = Math.hypot(bx - ami.x, bz - ami.z), dm = Math.hypot(moi.x - ami.x, moi.z - ami.z), ec = ecart(Math.atan2(bx - ami.x, bz - ami.z) - ami.yaw), loin = dm > 5.5 || moi.v > 2; ami.chasse = loin ? 1 : 0; conduis(W, ami, { gaz: !loin ? 0 : ami.v < moi.v + clamp((d - av) * 0.9, -7, 9) ? 1 : -0.4, x: loin ? clamp(-ec * 2.2, -1, 1) : 0, vite: 1.15 }, dt); if (!loin) ami.v *= Math.exp(-dt * 3); ami.pousse = loin ? 1 : 0; choc2(moi, ami, kart ? 2.2 : 1.5); if (dm > 38 || ami.coince > 1.5) { const q = W.place(moi.x - s * 9 + k * 2.4 * cote, moi.z - k * 9 - s * 2.4 * cote, 1.4), a = moi.yaw; ami = Object.assign(depart(W, q.x, q.z, a, genre), { v: moi.v * 0.9 }); cote = -cote; } }
  montre(dt); F.effets(moi, dt, g); F.camera(moi, dt, { gaz: g }); J.moi = moi; J.vus = [ami];
  J.cible.y = -99; if ((gardeT += dt) > 3) { gardeT = 0; note(); }
  EC.maj(dt, [V.set(moi.x, moi.y + 1, moi.z)], 2.6, (p) => { sauve.cachees.push(p.i); garde(); sfx.win(); J.P.boum(p.x, p.y, p.z, 26, confetti, 6); J.msg(`Étoile cachée : ${sauve.cachees.length} / ${CACHEES.length}`, 2); });
  let q = null; for (const l of [...LIEUX, ...FO.A]) if (Math.hypot(l.x - moi.x, l.z - moi.z) < 4.6) q = l; if (q !== pres) { pres = q; $('tA').classList.toggle('ici', !!q); if (q) { msgT = Math.min(msgT, 0.01); $('tA').textContent = q.ic; sfx.move(); } else $('tA').textContent = kart ? '↪' : '⤴'; } if (pres && I.ok && !I.saute) { const l = pres; entre(l); } else if (pres && I.ok && IS_TOUCH) entre(pres);
}
let cote = 1;
// ---------- petit plan rond et grand plan du menu ----------
const PL = document.createElement('canvas'), pk = 0.36; { PL.width = Math.round(W.sol.lx * 2 * pk); PL.height = Math.round(W.sol.lz * 2 * pk); const g = PL.getContext('2d'), X = (x) => (x / 10 + W.sol.lx) * pk, Z = (z) => (z / 10 + W.sol.lz) * pk; g.fillStyle = '#d5dfc4'; g.fillRect(0, 0, PL.width, PL.height); g.fillStyle = '#a9c795'; const A5 = W.D.arb; for (let i = 0; i < A5.length; i += 5) { g.beginPath(); g.arc(X(A5[i]), Z(A5[i + 1]), 3.2, 0, 7); g.fill(); } g.fillStyle = '#7fb4d8'; for (const [, a] of W.D.eau) { g.beginPath(); for (let i = 0; i < a.length; i += 2) g.lineTo(X(a[i]), Z(a[i + 1])); g.fill(); } g.fillStyle = '#b9aa9a'; for (const b of W.D.bat) { g.beginPath(); g.moveTo(X(b[0][0]), Z(b[0][1])); for (let i = 0; i < b[1].length; i += 2) g.lineTo(X(b[0][0] + b[1][i]), Z(b[0][1] + b[1][i + 1])); g.fill(); } for (const P of W.ecole?.E.pleins || []) { g.beginPath(); for (const [x, z] of P) g.lineTo(X(x * 10), Z(z * 10)); g.fill(); } g.lineCap = g.lineJoin = 'round'; for (const [c, e] of [['#8d95a0', 1.4], ['#fffdf7', 0]]) for (const [w, , a] of W.D.axes) { g.strokeStyle = c; g.lineWidth = w / 10 * pk + e; g.beginPath(); for (let i = 0; i < a.length; i += 2) g.lineTo(X(a[i]), Z(a[i + 1])); g.stroke(); } g.setLineDash([5, 4]); g.strokeStyle = '#6b6f78'; g.lineWidth = 1.4; for (const a of W.D.rail) { g.beginPath(); for (let i = 0; i < a.length; i += 3) g.lineTo(X(a[i]), Z(a[i + 1])); g.stroke(); } }
const pc = $('plan').getContext('2d'); let planT = 0; const point = (g, x, z, r, c, b = '#fff') => { g.beginPath(); g.arc(x, z, r, 0, 7); g.fillStyle = c; g.fill(); g.lineWidth = 2.5; g.strokeStyle = b; g.stroke(); }, fl = (g, x, z, a, r) => { g.save(); g.translate(x, z); g.rotate(Math.PI - a); g.beginPath(); g.moveTo(0, -r * 1.35); g.lineTo(r, r); g.lineTo(0, r * 0.5); g.lineTo(-r, r); g.closePath(); g.fillStyle = '#1f78d6'; g.fill(); g.lineWidth = 3; g.strokeStyle = '#fff'; g.stroke(); g.restore(); };
// itinéraire vers le prochain jeu : recalculé quand on s’en écarte ou quand le but change
const serre = (L) => L && L.flatMap((p, i) => { const q = L[i + 1]; if (!q) return [p]; const n = Math.max(1, Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / 14)); return Array.from({ length: n }, (_, k) => [p[0] + (q[0] - p[0]) * k / n, p[1] + (q[1] - p[1]) * k / n]); }), chemin = reseau(W); const itineraire = (b) => {
  const n = b || RP.but || suivant(); if (!n) { trace = but = null; return; } const e = moi; let i = 0, m = 1e9; if (trace) for (let k = 0; k < Math.min(trace.length, 60); k++) { const d = Math.hypot(trace[k][0] - e.x, trace[k][1] - e.z); if (d < m) { m = d; i = k; } }
  if (!but || Math.hypot(n.x - but.x, n.z - but.z) > 0.5 || m > 40) { trace = serre(chemin(e.x, e.z, n.x, n.z)); but = { x: n.x, z: n.z }; } else if (i) trace.splice(0, i); };
// flèches au sol, balise, boussole, touches et GPS : les mêmes que dans tous les autres jeux
const LISTE = () => TOUS.map((l) => ({ l, x: l.x, z: l.z, ic: l.ic, nom: l.nom, fait: !!(sauve.med[l.id] || sauve.essais?.includes(l.id)) }));
const SAUT = { c: '<kbd>Espace</kbd>', m: '<kbd class="a">A</kbd>', d: '👆' }, RP = repere({ THREE, scene, camera, k: 1, sol: W.y, metre: 1 / 1.6, touches: [], perso: { deraper: { ...SAUT, nom: 'déraper' }, sauter: { nom: 'sauter' }, agir: { nom: 'commencer' }, avancer: { nom: 'rouler, freiner' }, roues: { c: '<kbd>C</kbd>', m: '<kbd>Y</kbd>', d: '', nom: 'kart ou patins' }, route: { c: '<kbd>R</kbd>', m: '↩️', d: '↩️', nom: 'revenir sur la route' }, turbo: { ...SAUT, nom: 'aller plus vite' }, monter: { ...SAUT, nom: 'chauffer l’air, monter' }, plonger: { ...SAUT, nom: 'plonger' }, lancer: { ...SAUT, nom: 's’élancer' }, tendre: { ...SAUT, nom: 'tendre, puis lâcher' }, tomber: { ...SAUT, nom: 'tomber' }, jumelles: { ...SAUT, nom: 'jumelles' } }, gps: { fond: () => ({ img: PL, x0: -W.sol.lx, z0: -W.sol.lz, x1: W.sol.lx, z1: W.sol.lz }), lieux: LISTE, vue: 300 }, aide: { titre: () => (jeu ? A[jeu].nom : FO.actif ? FO.cur.nom : 'Game Center Yifeng'), montre: () => etat === 'marche' || etat === 'jeu', retour: '../', plus: () => (FO.actif ? [['💡', 'Le trajet dure une vingtaine de secondes. Ramasse les étoiles en route !']] : jeu ? [] : [['💡', 'Au carrefour, chaque véhicule mène à un jeu : approche-toi, puis choisis ta destination sur la carte.']]) } });
// la route jusqu’au but : on reprend l’itinéraire un peu plus loin devant
const via = (b) => { if (!but || Math.hypot(b.x - but.x, b.z - but.z) > 0.5) itineraire(b); if (!trace || Math.hypot(b.x - moi.x, b.z - moi.z) < 40 && chemin.ouvert(moi.x, moi.z, b.x, b.z)) return []; let i = 0, m = 1e9; trace.forEach((p, k) => { const d = Math.hypot(p[0] - moi.x, p[1] - moi.z); if (d < m) { m = d; i = k; } }); while (i < trace.length - 1 && Math.hypot(trace[i][0] - moi.x, trace[i][1] - moi.z) < 7) i++; return trace.slice(i); };
// ce que montre la barre des touches, selon ce que l’on fait ; et une bulle pour la touche utile, jusqu’à ce qu’on l’ait essayée
const VOLS = { zip: ['lancer'], ballon: ['monter'], drone: ['turbo'], sousmarin: ['plonger'], jeep: ['sauter'], tracteur: ['sauter'], trampo: ['sauter'], propulse: ['tendre'], tour: ['tomber'], roue: ['jumelles'] }; const touchesVol = () => (FO.cur?.type === 'sousmarin' && FO.etat.ph !== 'flotte' ? [] : VOLS[FO.cur?.type] || []); let barreAv = '', apprisT = 0, appris = '';
function barreDe() { const v = FO.actif ? touchesVol() : null, c = v ? ['avancer', 'tourner', ...v, 'plein', 'aide'] : ['avancer', 'tourner', (jeu ? J.moi?.type : genre) === 'kart' ? 'deraper' : 'sauter', ...(jeu ? ['route'] : ['agir', 'roues', 'carte']), 'plein', 'aide'], s = c.join() + (v ? FO.cur?.type : ''); if (s !== barreAv) { barreAv = s; RP.barre(c, { avancer: { nom: !v ? 'rouler, freiner' : /jeep|tracteur/.test(FO.cur?.type) ? 'accélérer, ralentir' : 'monter, descendre' } }); } }
function reperes(dt) {
  const joue = etat === 'marche' || etat === 'jeu', vol = FO.actif, n = etat === 'marche' && !vol ? suivant() : null; W.enVol = vol; barreDe(); document.body.classList.toggle('course', etat === 'jeu'); if (RP.ouvert && (vol || etat !== 'marche')) RP.carte(false);
  if (joue && !vol && etat === 'marche') { const loin = Math.hypot(ami.x - camera.position.x, ami.z - camera.position.z) > 4.2; C.root.visible = loin; F.karts[1].visible = loin && genre === 'kart'; } // Citron ne bouche jamais la vue
  RP.maj(dt, { de: vol ? B.root.position : etat === 'jeu' ? J.moi || moi : moi, cap: vol ? B.root.rotation.y : (J.moi || moi).yaw, but: n && { l: n, x: n.x, z: n.z, y: n.y, ic: n.ic, nom: n.nom, r: 5 }, via, joue });
  const u = vol ? touchesVol()[0] : etat === 'marche' && !pres && genre === 'patin' ? 'sauter' : '', cle = u && (vol ? FO.cur.type : u); if (cle !== appris) { appris = cle; apprisT = u ? 9 : 0; } if (apprisT > 0) { apprisT -= dt; if (I.a || I.tenu && vol) apprisT = Math.min(apprisT, 0.6); }
  const TX = { lancer: 'S’élancer', monter: 'Chauffer l’air : ça monte', turbo: 'Aller plus vite', plonger: 'Plonger', sauter: 'Sauter', tendre: 'Garde appuyé, puis lâche', tomber: 'Tomber', jumelles: 'Jumelles' };
  RP.action(!joue ? null : pres && etat === 'marche' && !vol ? { touche: 'agir', txt: `${pres.ic} ${pres.nom}`, fait: () => entre(pres) } : etat === 'marche' && !vol && moi.coince > 2.5 ? { touche: 'route', txt: 'Revenir sur la route', fait: () => { remettre = true; } } : u && apprisT > 0 ? { touche: u, txt: TX[u] } : null);
}
// petit plan en haut à droite : le nord est toujours en haut, seule la flèche tourne ; un appui l’agrandit
let grand = false; const grandit = () => { grand = !grand; $('plan').classList.toggle('grand', grand); sfx.click(); planT = 9; };
function plan(dt) { if (etat === 'marche' && (iT += dt) > 0.4) { iT = 0; itineraire(); } if ((planT += dt) < 0.07 || !J.moi) return; planT = 0; const e = J.moi, S = grand ? 640 : 220, k = (IS_TOUCH ? 1.25 : 1.5) * (grand ? 1.15 : 1), q = pk * k, g = pc; if (pc.canvas.width !== S) pc.canvas.width = pc.canvas.height = S;
  const P = (x, z) => [S / 2 + (x - e.x) * q, S / 2 + (z - e.z) * q];
  g.fillStyle = '#c3cfb2'; g.fillRect(0, 0, S, S); { const px = (e.x + W.sol.lx) * pk, pz = (e.z + W.sol.lz) * pk, r = S / 2 / k; g.drawImage(PL, px - r, pz - r, r * 2, r * 2, 0, 0, S, S); }
  const fil = (L, col, w) => { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); for (const p of L) g.lineTo(...P(p.x ?? p[0], p.z ?? p[1])); if (L.ferme) g.closePath(); g.stroke(); }; g.lineCap = g.lineJoin = 'round'; const L = jeu ? A[jeu].P : trace; if (L) { fil(L, '#ffffff', 10); fil(L, jeu ? '#ff8a1a' : '#1f78d6', 6); }
  if (!jeu) { for (const o of CACHEES) if (!sauve.cachees.includes(o.i)) point(g, ...P(o.x, o.z), 4, '#ffc21a'); const sv = suivant(); g.font = '24px "Segoe UI Emoji","Noto Color Emoji",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; for (const l of TOUS) { let [x, z] = P(l.x, l.z); x -= S / 2; z -= S / 2; const d = Math.hypot(x, z), m = S / 2 - 20; if (d > m) { if (l !== sv) continue; x *= m / d; z *= m / d; } if (l === sv) point(g, S / 2 + x, S / 2 + z, 18, '#ffd23f'); g.fillStyle = '#000'; g.fillText(l.ic, S / 2 + x, S / 2 + z + 1); } }
  J.vus.forEach((o) => point(g, ...P(o.x, o.z), 6, ['#f2b51d', '#e85a86', '#3fae78'][(o.i || 1) - 1])); fl(g, S / 2, S / 2, e.yaw, grand ? 17 : 12); { const x = S / 2, r = grand ? 20 : 13; g.font = `900 ${r * 1.3}px sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 5; g.strokeStyle = '#fff'; g.strokeText('N', x, r + 3); g.fillStyle = '#c8262c'; g.fillText('N', x, r + 3); } }
function grandPlan(c) { if (!c) return; const g = c.getContext('2d'), k = Math.min(c.width / PL.width, c.height / PL.height), h = c.height / k, z0 = 0; g.drawImage(PL, 0, z0, PL.width, h, 0, 0, PL.width * k, c.height); const X = (x) => (x + W.sol.lx) * pk * k, Z = (z) => ((z + W.sol.lz) * pk - z0) * k; for (const p of CACHEES) if (!sauve.cachees.includes(p.i)) point(g, X(p.x), Z(p.z), 6, '#ffc21a'); g.font = '34px "Segoe UI Emoji","Noto Color Emoji",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; const vus = []; for (const l of TOUS) { let x = X(l.x), z = Z(l.z); for (const v2 of vus) if (Math.hypot(v2[0] - x, v2[1] - z) < 46) { x = v2[0] + 50; } vus.push([x, z]); point(g, x, z, 24, l === suivant() ? '#ffd23f' : '#fffdf7', '#ffb703'); g.fillStyle = '#000'; g.fillText(l.ic, x, z + 3); } const e = J.moi || moi; fl(g, X(e.x), Z(e.z), e.yaw, 15); c.onclick = (ev) => { const r = c.getBoundingClientRect(), x = (ev.clientX - r.left) / r.width * c.width, z = (ev.clientY - r.top) / r.height * c.height, X2 = x / k / pk - W.sol.lx, Z2 = (z / k + z0) / pk - W.sol.lz; let i = vus.findIndex((v2) => Math.hypot(v2[0] - x, v2[1] - z) < 28); if (i >= 0) { sfx.click(); FAIS.aller(TOUS[i].id); return; } const p = W.route(X2, Z2); sfx.click(); ferme(); J.fondu(() => { quitte(); pose(p.x, p.z, p.a); va('marche'); }); }; }
const V = new V3();
function decor(dt) {
  FO.decor(etat === 'menu' ? 0 : dt, t); FO.A.forEach((q, i) => { const d = Math.hypot(q.x - camera.position.x, q.z - camera.position.z), m = etat === 'marche' && !FO.actif && d < 230; q.s.visible = m && d > 9; RONDS[i].visible = m; if (q.s.visible) { const k = clamp(0.085 - d * 0.0002, 0.036, 0.08) * (camera.aspect < 1 ? 0.8 : 1); q.s.position.set(q.x, q.y + 4.6, q.z); q.s.scale.set(k, k, 1); } });
  LIEUX.forEach((l, i) => { const m = etat === 'marche', d = Math.hypot(l.x - camera.position.x, l.z - camera.position.z), on = m && d > 9; l.s.visible = on; anneaux[i].visible = m; if (on) { const k = clamp(0.1 - d * 0.0001, 0.034, 0.085) * (camera.aspect < 1 ? 0.8 : 1); l.s.position.set(l.x, l.y + 5, l.z); l.s.scale.set(k, k, 1); l.s.material.opacity = sauve.med[l.id] ? 0.72 : 1; } anneaux[i].scale.setScalar(1 + Math.sin(t * 3) * 0.06);
    const n = l.n, dc = n.position.distanceTo(camera.position); n.visible = dc < 130; if (n.visible) { const a = Math.atan2(B.root.position.x - n.position.x, B.root.position.z - n.position.z); n.rotation.y += ecart(a - n.rotation.y) * doux(4, dt); n.userData.tick(dt, t, false, { duck: B.root.position, cam: dc, solved: false }); } });
  for (const n of GENS) { const dc = n.position.distanceTo(camera.position); n.visible = dc < 85 && dc > 3.6; if (n.visible) n.userData.tick(dt, t, false, { duck: B.root.position, cam: dc, solved: fete > 0 || etat === 'jeu' && dc < 26 }); }
  fleche.visible = J.cible.y > -50; if (fleche.visible) { fleche.position.set(J.cible.x, J.cible.y + 1.8 + Math.sin(t * 5) * 0.6, J.cible.z); fleche.rotation.set(Math.PI, t * 2, 0); fleche.scale.setScalar(1);
  }
  if (fete > 0) { fete -= dt; if (Math.random() < dt * 2.2) { const a = Math.random() * 6.28; J.P.boum(moi.x + Math.sin(a) * 14, moi.y + 8 + Math.random() * 8, moi.z + Math.cos(a) * 14, 60, confetti, 14); sfx.good(); } }
}

// ---------- boucle ----------
let hudT = 0; function affiche(dt) {
  if (msgT > 0 && (msgT -= dt) <= 0) $('msg').classList.remove('on'); if (J.chrono && etat === 'jeu') J.temps += dt;
  if (etat === 'jeu' && !IS_TOUCH && (hudT += dt) > 0.12) { hudT = 0; $('hud').innerHTML = `<span>⭐ ${J.score}</span><span>⏱ ${J.temps.toFixed(1).replace('.', ',')}</span>${J.tour ? `<span>${J.tour}</span>` : ''}${J.place ? `<span>${J.place === 1 ? '1<sup>er</sup>' : J.place + '<sup>e</sup>'}</span>` : ''}`; } if (etat === 'jeu' || etat === 'marche') plan(dt); reperes(dt);
}
const klaxon = () => { const T = W.train; if (T && T.klaxon > 0 && T.klaxon < 1) { T.klaxon = 1; klaxonTrain(); setTimeout(() => { T.klaxon = 0; }, 4000); } };
function image(dt) {
  if (RP.pause(dt)) { son(); return; } pas = dt; t += dt; commandes(dt);
  if (etat === 'titre') { const a = Math.sin(t * 0.16) * 0.35 + moi.yaw + 0.35; montre(dt); V.set(moi.x, moi.y, moi.z); camera.position.set(moi.x + Math.sin(a) * 6.4, W.y(moi.x + Math.sin(a) * 6.4, moi.z + Math.cos(a) * 6.4) + 2, moi.z + Math.cos(a) * 6.4); const d = Math.sin(a - Math.PI / 2), e = Math.cos(a - Math.PI / 2); camera.lookAt(moi.x + d * 0.9 * (camera.aspect > 1 ? 1 : 0), moi.y + 1.7, moi.z + e * 0.9 * (camera.aspect > 1 ? 1 : 0)); }
  else if (etat === 'marche') marche(dt); else if (etat === 'jeu' && jeu) A[jeu].maj(dt, t, I); else if (jeu && etat === 'fin') { /* image arrêtée derrière la carte */ }
  if (W.train) W.train.joueur = J.moi || moi; klaxon(); GPS?.dessine(dt); decor(dt); affiche(dt); J.P.maj(dt, R.r.domElement.height * R.scale); G.image(etat === 'menu' ? 0 : dt, t, V.set(B.root.position.x, B.root.position.y + 1.4, B.root.position.z), etat !== 'fin' && etat !== 'titre');
}
R.fusion.prepare(); poseCachees(); image(0.016); R.render();
carte('<h1>Le Jeu du 95</h1><p>Deux écoles, un village et toute la ville entre les deux. En kart ou en patins, à toi de rouler&nbsp;!</p><div class="b"><button class="p" data-f="jouer">' + (retour() ? 'Continuer' : 'Jouer') + '</button>' + (retour() ? '<button data-f="depart">Revenir au départ</button>' : '') + '<button data-f="aide0">Commandes</button></div>', 'titre'); FAIS.aide0 = aide;
$('voile').querySelector('u').style.width = '100%'; setTimeout(() => $('voile').classList.add('non'), 250);
// entrée du site (?entree) : pas de page de titre, on est tout de suite au carrefour, près du véhicule dont on revient
if (ENTREE && CARR) {
  AVANT = retour(); if (AVANT && Math.hypot(AVANT[0] - CARR.x, AVANT[1] - CARR.z) < 130) AVANT = null; if (AVANT) sauve.avant = AVANT; else AVANT = sauve.avant || null; let q = null; try { q = FO.A.find((l) => l.id === sessionStorage.getItem('jeu95.par')); sessionStorage.removeItem('jeu95.par'); } catch (e) { /* rien */ }
  ferme(); parti = true; if (q) pose(q.x - Math.sin(q.a) * 9, q.z - Math.cos(q.a) * 9, q.a, 'kart'); else pose(...CARR.arr, 'kart'); va('marche'); note(); accueille();
}
const h = new THREE.Timer(); let arret = false;
window.__95 = { J, A, G, cam, image, B, C, I, lance, get etat() { return etat; }, set arret(v) { arret = v; }, get jeu() { return jeu; }, FAIS, RP, chemin, souris, pose, set robot(f) { robot = f; }, sauve, menu, F, LIEUX, CACHEES, change, note, suivant, get trace() { return trace; }, FO, HUB, GPS, get moi() { return moi; }, get ami() { return ami; }, get genre() { return genre; } };
(function boucle() { requestAnimationFrame(boucle); if (arret) return; h.update(); const d = h.getDelta(); R.rythme(d); image(Math.min(0.05, d)); R.render(); })();
void place; void peinture; void posture;
