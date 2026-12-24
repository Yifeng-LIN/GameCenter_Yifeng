// Le Chantier de la tour Eiffel : plans et essais, chantier en une minute, puis jumeau numérique.
import { pointAide, pleinEcran, preparePlein } from '../js/repere.js';
import * as THREE from 'three';
import * as C from './structure.js';
import { tour, JOURS, jourH, hauteurJ } from './tour.js';
import { site } from './site.js';
import { bruits } from './vie.js';
import { missions } from './defis.js';
import { settings, saveSettings } from '../js/audio.js';

const $ = (i) => document.getElementById(i), pause = () => new Promise((r) => setTimeout(r, 12)), avance = (v) => { document.querySelector('#voile u').style.width = v * 100 + '%'; };
const nf = (v, d = 0) => v.toLocaleString('fr-FR', { minimumFractionDigits: d, maximumFractionDigits: d }).replace('-', '−'), serre = (v, a, b) => Math.min(b, Math.max(a, v));
const CLE = 'eiffel.save'; let sv = {}; try { sv = JSON.parse(localStorage.getItem(CLE) || '{}') || {}; } catch (e) { /* rien */ }

// ---------- image ----------
const canvas = $('vue'), R = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFShadowMap; R.shadowMap.autoUpdate = false; R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 1.12;
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(42, 1, 1, 6000), brume = new THREE.Fog(0xa3c8ea, 420, 5200), BLEU = new THREE.Color(0x12365f); scene.fog = brume;
const hemi = new THREE.HemisphereLight(0xd2e4ff, 0x9a9078, 1.35), sun = new THREE.DirectionalLight(0xffe8c4, 3.3), OS = 215; scene.add(hemi, sun, sun.target); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -OS, right: OS, top: OS, bottom: -OS, near: 50, far: 900 }); sun.shadow.bias = -0.0008; sun.shadow.normalBias = 0.35;
sun.target.position.set(-60, 95, -40); sun.position.set(-60 + 250, 95 + 300, -40 + 210);

avance(0.1); await pause();
const mod = C.modele(); avance(0.2); await pause(); const sys = C.assemble(mod); avance(0.4); await pause();
const MO = C.modes(mod, sys, 14); avance(0.6); await pause();
const Up = sys.resout(C.forcePoids(mod)), Sp = C.efforts(mod, Up, sys), ME = MO.map((o) => C.efforts(mod, o.phi, sys)), TOP = mod.niv.at(-1).c;
const t3 = tour(mod); scene.add(t3.mesh, t3.traits); t3.mesh.add(t3.drapeau); avance(0.75); await pause();
const S = site(scene); await Promise.all([S.pret, S.canardsPrets]).catch(() => {}); avance(0.95);
const U = t3.U;

// ---------- décor des plans ----------
const plans = new THREE.Group(); scene.add(plans); const grille = new THREE.GridHelper(1600, 80, 0x4f83b8, 0x2b588c); plans.add(grille);
const COTES = [], Lc = []; const cote = (a, b, txt, al = 0.5) => { Lc.push(...a, ...b); const s = document.createElement('span'); s.textContent = txt; $('cotes').append(s); COTES.push({ s, p: new THREE.Vector3(...a).lerp(new THREE.Vector3(...b), al) }); };
for (const [h, x, t] of [[57.63, 86, '1er étage : 57,63 m'], [115.73, 100, '2e étage : 115,73 m'], [276.13, 114, '3e étage : 276,13 m'], [300, 128, 'Campanile : 300 m']]) { cote([x, 0, 0], [x, h, 0], t, 0.97); Lc.push(x + 4, h, 0, C.dehors(h) + 2, h, 0); }
cote([-62.45, -9, 62.45], [62.45, -9, 62.45], '124,90 m', 0.92); cote([-37.12, -3, 62.45], [37.12, -3, 62.45], '74,24 m', 0.3); cote([-35.35, 66, 35.35], [35.35, 66, 35.35], '70,69 m'); cote([-20.48, 123, 20.48], [20.48, 123, 20.48], '40,96 m');
{ const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(Lc, 3)); plans.add(new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: 0xffd23f, fog: false }))); }

// ---------- jumeau : charges, dynamique ----------
const NN = mod.N.length, NB = mod.B.length, ZU = new Float64Array(NN * 6), ZS = new Float32Array(NB * 5);
const J = { vent: 0, dir: 20, neige: 0, foule: 0, temp: 15, g: 0.1, amp: 60, ...(sv.J || {}) };
let mode = sv.mode ?? 0; const D = { Ut: ZU, St: Sp, U: new Float64Array(NN * 6), S: Float32Array.from(Sp), q: MO.map(() => 0), v: MO.map(() => 0), Fm: null, seisme: null, ts: 0, g: 0, max: 0, imax: 0, haut: 0, trace: [], gmax: 0 };
const alpha = 12e-6, rad = (d) => d * Math.PI / 180;
function charges(o) {
  const F = new Float64Array(NN * 6), plus = (G) => { for (let i = 0; i < F.length; i++) F[i] += G[i]; }; D.Fm = null;
  if (o.vent > 1) { const W = C.forceVent(mod, [Math.cos(rad(o.dir)), Math.sin(rad(o.dir))], o.vent / 3.6); plus(W); D.Fm = MO.map((m) => { let v = 0; for (let i = 0; i < W.length; i++) v += W[i] * m.phi[i]; return v; }); }
  if (o.neige) plus(C.forceVerticale(mod, C.DALLES.map((a) => a * o.neige * C.G0))); if (o.foule) plus(C.forceVerticale(mod, [0.5, 0.35, 0.15].map((p) => p * o.foule * 75 * C.G0)));
  const dil = alpha * ((o.temp ?? 15) - 15); if (dil) plus(C.forceChaleur(mod, dil));
  D.Ut = sys.resout(F); const E = C.efforts(mod, D.Ut, sys, dil); D.St = E.map((v, i) => v + Sp[i]);
}
const secoue = (g) => { D.seisme = C.seisme(14, 0.01, 5 + (Math.random() * 40 | 0)); D.ts = 0; D.g = g; ombre = 14; };
const son = bruits(), faites = new Set(sv.defis || []); let bruit = 0;
function dynamique(dt, t) {
  const k = 1 - Math.exp(-dt * 3.2); for (let i = 0; i < D.U.length; i++) D.U[i] += (D.Ut[i] - D.U[i]) * k; for (let i = 0; i < D.S.length; i++) D.S[i] += (D.St[i] - D.S[i]) * k;
  const n = Math.min(12, Math.ceil(dt / 0.008)), h = dt / n; let actif = false;
  for (let s = 0; s < n; s++) { let ax = 0, az = 0; if (D.seisme) { const i = D.ts / D.seisme.pas | 0; if (i >= D.seisme.x.length) D.seisme = null; else { ax = D.seisme.x[i] * D.g; az = D.seisme.z[i] * D.g * 0.7; } D.ts += h; }
    bruit = 0.16 * Math.sin(t * 0.9) + 0.12 * Math.sin(t * 2.13 + 1) + 0.09 * Math.sin(t * 2.46 + 2); // rafales
    for (let j = 0; j < MO.length; j++) { const o = MO[j], f = (D.Fm ? D.Fm[j] * bruit : 0) - o.gam[0] * ax - o.gam[2] * az; D.v[j] += h * (f - 2 * 0.02 * o.w * D.v[j] - o.w * o.w * D.q[j]); D.q[j] += h * D.v[j]; } }
  if (D.Fm || D.seisme || D.q.some((q, j) => Math.abs(q * MO[j].w) > 0.5)) actif = true; D.actif = actif;
  // déplacements puis contraintes, envoyés à la carte graphique
  for (let i = 0; i < NN; i++) for (let c = 0; c < 3; c++) { let v = D.U[i * 6 + c]; for (let j = 0; j < MO.length; j++) v += D.q[j] * MO[j].phi[i * 6 + c]; t3.dU[i * 4 + c] = v; }
  const e = D.e ||= new Float32Array(NB * 5); e.set(D.S); for (let j = 0; j < MO.length; j++) { const q = D.q[j]; if (Math.abs(q * MO[j].w) < 0.05) continue; const m = ME[j]; for (let i = 0; i < e.length; i++) e[i] += q * m[i]; }
  let mx = 0, im = 0; for (let i = 0; i < NB; i++) { if (D.vus && !D.vus(mod.B[i])) { t3.dS[i * 4] = t3.dS[i * 4 + 1] = 0; continue; } for (let q = 0; q < 2; q++) { const v = C.principale(mod.B[i], e, i * 5, q); t3.dS[i * 4 + q] = v; if (Math.abs(v) > mx) { mx = Math.abs(v); im = i; } } } D.max = mx; D.imax = im;
  let u = 0; for (let i = 0; i < NN; i++) u = Math.max(u, Math.hypot(t3.dU[i * 4], t3.dU[i * 4 + 1], t3.dU[i * 4 + 2])); D.umax = u; const m = (c) => TOP.reduce((s, i) => s + t3.dU[i * 4 + c] / 4, 0); D.top = [m(0), m(1), m(2)]; D.haut = Math.hypot(D.top[0], D.top[2]); if (D.seisme || D.ts) D.gmax = Math.max(D.gmax, D.max);
  t3.envoie();
}
const etageDep = () => mod.plancher.map((L) => { const e = U.uE.value, u = [0, 0, 0]; for (const i of L) for (let c = 0; c < 3; c++) u[c] += t3.dU[i * 4 + c] * e / L.length; return u; });

// ---------- essais sur plans ----------
const partiel = (l, appui) => { const g = (b) => b.l <= l && b.type !== 'c', ap = appui ? mod.niv[2].flatMap((p) => p.slice(1)) : [], s = C.assemble(mod, g, ap), F = C.forcePoids(mod, s.vus); mod.plancher.forEach((L, k) => { if (C.NIVEAUX.indexOf(C.ETAGES[k]) <= l) L.forEach((i) => { F[i * 6 + 1] += [1.4e6, 0.65e6, 0.35e6][k] / L.length * C.G0; }); }); const Ux = s.resout(F), E = C.efforts(mod, Ux, s); let arr = 0; mod.B.forEach((b, i) => { if (b.l === 1 && b.type === 'a' && s.idx.includes(i)) arr = Math.max(arr, E[i * 5]); }); return { U: Ux, S: E, g, l, arr }; };
const ESSAIS = [
  { n: 'Son propre poids', d: 'La Tour doit d’abord se porter elle-même : 7 300 tonnes de fer et les planchers. Tout le poids descend dans les quatre piliers.', poids: 1, amp: 300 },
  { n: 'Tempête de 214 km/h', d: 'C’est la rafale mesurée au sommet en décembre 1999. Le côté face au vent est tiré, l’autre est écrasé.', c: { vent: 214, dir: 0 }, amp: 100 },
  { n: 'Vent extrême, 300 km/h', d: 'Plus fort que tout ce que Paris a connu, et de travers. La force du vent grandit avec le carré de sa vitesse.', c: { vent: 300, dir: 45 }, amp: 80 },
  { n: '10 000 visiteurs', d: 'Tous en même temps : 750 tonnes. Pour la Tour, c’est à peine un dixième de son poids.', c: { foule: 10000 }, amp: 900 },
  { n: 'Neige, 100 kg par m²', d: 'Une couche très épaisse, sur les trois étages. Le vent traverse la Tour et la neige aussi : seuls les planchers la retiennent.', c: { neige: 100 }, amp: 1500 },
  { n: 'Canicule, +30 °C', d: 'Le fer chaud s’allonge : la Tour grandit de plus de dix centimètres.', c: { temp: 45 }, amp: 250 },
  { n: 'Séisme, 0,1 g', d: 'Le sol bouge d’un coup. La Tour est souple et se balance lentement, donc elle suit mal les secousses rapides.', c: {}, seisme: 0.1, amp: 700 },
  { n: 'Chantier : pilier de 25 m', d: 'Les piliers sont penchés. À 25 m, chacun tient encore debout tout seul.', p: [2, 0], amp: 1200 },
  { n: 'Chantier : 50 m sans soutien', d: '', p: [4, 0], amp: 400 },
  { n: 'Chantier : 50 m avec échafaudages', d: 'Des tours en bois tiennent l’intérieur des piliers : plus rien ne se soulève. C’est ce que les ouvriers ont fait en 1887.', p: [4, 1], amp: 400 },
];
let essai = -1, tE = 0, suite = false; const notes = sv.notes || [];
function lance(i) {
  essai = i; tE = 0; const e = ESSAIS[i]; if (!e) return; D.q.fill(0); D.v.fill(0); D.seisme = null; D.ts = 0; D.gmax = 0; D.Fm = null; D.vus = null; D.S.fill(0); D.U.fill(0); D.arr = null; U.uE.value = e.amp; U.uSel.value = -9; $('bulle').classList.remove('on');
  U.uYm.value = 999; U.uJ.value = JOURS; S.echafauds.visible = false; choisitMode(mode || 1, true); U.uMax.value = 0.002;
  if (e.poids) { D.Ut = Up; D.St = Sp; } else if (e.p) { const p = partiel(...e.p); D.Ut = p.U; D.St = p.S; D.vus = p.g; D.arr = p.arr; U.uJ.value = -1; } else { D.S.set(Sp); charges({ temp: 15, ...e.c }); } if (e.seisme) secoue(e.seisme);
  panneau(); if (petit()) ouvre(false);
}
// pendant un essai de chantier, on ne montre que les premiers niveaux
const jourPartiel = (l) => (U.uYm.value = C.NIVEAUX[l] + 0.8, jourH(C.NIVEAUX[l]) + 4.4);
function finEssai() { const e = ESSAIS[essai], v = e.seisme ? D.gmax : D.max, ok = v < C.FER.limite && !(D.arr > 2e5); notes[essai] = { ok, v: Math.round(v) }; panneau(); garde(); if (suite) { if (essai < ESSAIS.length - 1) lance(essai + 1); else { suite = false; panneau(); } } }

// ---------- chantier ----------
const PH = [
  { n: 'Fondations', a: 0, b: 154, c: '#c98b4b', d: 'On creuse sous chaque pilier, puis on coule du béton et on pose des pierres. Côté Seine, le sol est plein d’eau : les ouvriers creusent dans des caissons en fer remplis d’air comprimé.' },
  { n: 'Départ des piliers', a: 154, b: 245, c: '#e2604a', d: 'Quatre piliers penchés montent sans soutien jusqu’à 26 m. Les pièces arrivent déjà percées de l’usine : on les assemble avec des boulons, puis des rivets posés à chaud.' },
  { n: 'Échafaudages', a: 245, b: 429, c: '#d9a441', d: 'Au-dessus, les piliers basculeraient vers l’intérieur. On monte 12 tours en bois de 30 m et 4 grandes de 45 m. Des grues grimpent dans les piliers.' },
  { n: 'Premier étage', a: 313, b: 429, c: '#5fb573', d: 'Les poutres relient les quatre piliers. Pour tomber juste au millimètre, on laisse couler le sable des boîtes (le pilier descend) ou on pousse avec des vérins (il remonte).' },
  { n: 'Arches', a: 432, b: 482, c: '#7cc5c0', d: 'Les grandes arches servent surtout à décorer et à rassurer les visiteurs : ce ne sont pas elles qui portent la Tour.' },
  { n: 'Deuxième étage', a: 429, b: 565, c: '#4aa3df', d: 'Reliés, les piliers se tiennent entre eux : plus besoin d’échafaudages. Les grues montent avec la Tour jusqu’à 115 m.' },
  { n: 'Vers le sommet', a: 565, b: 764, c: '#8d7be0', d: 'Il ne reste que deux grues, au centre. Les quatre piliers se rejoignent en une seule colonne.' },
  { n: 'Campanile et drapeau', a: 764, b: 793, c: '#e06fa6', d: 'Le campanile est posé en mars. Le 31 mars 1889, Gustave Eiffel monte à pied hisser le drapeau, après 2 ans, 2 mois et 5 jours.' },
];
let jour = sv.jour ?? 0, joue = false, vit = 1, tFin = 0; const DUREE = 60;
$('segs').innerHTML = [[0, 154, 0], [154, 245, 1], [245, 313, 2], [313, 429, 3], [429, 565, 5], [565, 764, 6], [764, 793, 7]].map(([a, b, i]) => `<i style="flex:${b - a};background:${PH[i].c}"></i>`).join('');
const phase = (j) => (j < 154 ? 0 : j < 245 ? 1 : j < 313 ? 2 : j < 429 ? 3 : j < 565 ? 5 : j < 764 ? 6 : 7);
const dateJ = (j) => new Date(Date.UTC(1887, 0, 28 + Math.floor(j))).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
let phV = -1; function vaJour(j) { jour = serre(j, 0, JOURS); const p = jour / JOURS * 100; $('plein').style.width = $('tete').style.left = p + '%'; $('date').textContent = dateJ(jour); const c = $('cur'); if (c) { c.style.left = `calc(136px + (100% - 136px) * ${p / 100})`; document.querySelectorAll('.lig').forEach((l, i) => { const h = PH[i]; l.classList.toggle('on', jour >= h.a && jour < h.b); l.querySelector('s').style.width = serre((jour - h.a) / (h.b - h.a), 0, 1) * (h.b - h.a) / JOURS * 100 + '%'; }); const f = phase(jour); if (f !== phV) { phV = f; $('dit').innerHTML = `<h2>${PH[f].n}</h2><p>${PH[f].d}</p>${f === 3 ? SABLE : ''}`; } $('hj').textContent = nf(jour >= 785 ? 312 : jour >= 764 ? 300 : hauteurJ(jour)) + ' m'; } ombre = Math.max(ombre, 0.2); }
const SABLE = `<svg class="sable" viewBox="40 0 340 120" role="img" aria-label="Boîte à sable : le sable coule, le pilier descend"><g><rect x="60" y="8" width="60" height="34" fill="#9a6a4c"><animate attributeName="y" values="8;22;22;8" keyTimes="0;.45;.6;1" dur="5s" repeatCount="indefinite"/></rect><rect x="66" y="42" width="48" height="48" fill="#e6c277"><animate attributeName="y" values="42;56;56;42" keyTimes="0;.45;.6;1" dur="5s" repeatCount="indefinite"/><animate attributeName="height" values="48;34;34;48" keyTimes="0;.45;.6;1" dur="5s" repeatCount="indefinite"/></rect></g><path d="M58 46V92H122V46" fill="none" stroke="#cfd9e6" stroke-width="5"/><path d="M122 86l26 12" stroke="#e6c277" stroke-width="5" stroke-dasharray="4 5"><animate attributeName="stroke-dashoffset" values="18;0" dur=".5s" repeatCount="indefinite"/><animate attributeName="opacity" values="1;1;0;0" keyTimes="0;.45;.5;1" dur="5s" repeatCount="indefinite"/></path><text x="170" y="50" fill="#fff" font-size="15" font-weight="800">Le sable coule :</text><text x="170" y="70" fill="#d3deec" font-size="15">le pilier descend,</text><text x="170" y="90" fill="#d3deec" font-size="15">puis un vérin le remonte.</text></svg>`;
function lecture(v) { if (v && jour >= JOURS) vaJour(0); if (v) { main0 = 0; plan = -1; } joue = v; $('bJouer').textContent = v ? '❚❚' : '▶'; }

// ---------- écrans ----------
let dx = 0, dy = 0, tInfo = 0;
let etape = 'arrivee', ombre = 2; const petit = () => document.body.classList.contains('petit'), ouvre = (v) => document.body.classList.toggle('ouvert', v);
function va(e, garder) {
  etape = e; document.body.classList.remove('arrivee', 'plans', 'chantier', 'jumeau'); document.body.classList.add(e); document.querySelectorAll('#etapes button').forEach((b) => b.classList.toggle('on', b.dataset.e === e)); $('bulle').classList.remove('on'); $('alerte').classList.remove('on'); U.uSel.value = -9; suite = false; lecture(false); ouvre(false);
  const pl = e === 'plans'; for (const o of S.monde) o.visible = !pl; plans.visible = pl; scene.background = pl ? BLEU : null; scene.fog = pl ? null : brume; S.epoque(e !== 'jumeau'); MI?.quitte(); S.neutre(); S.vie.groupe.visible = false; plan = -1; titre(''); U.uPlan.value = pl ? 1 : 0; $('cotes').style.display = pl ? '' : 'none'; S.meteo(0.016, 0, { v: 0, dir: 0, neige: 0 }, etageDep()); S.majFoule(0, [[0, 0, 0], [0, 0, 0], [0, 0, 0]], 0);
  D.vus = null; D.q.fill(0); D.v.fill(0); D.seisme = null; D.ts = 0; essai = -1; U.uYm.value = 999; t3.traits.visible = pl; t3.mesh.visible = !pl; U.uM.value = 0;
  if (e === 'arrivee') { U.uJ.value = -1; U.uE.value = 1; S.chantier(0, 0, false, true); vue(innerWidth < innerHeight ? { th: 0.3, ph: 1.5, d: 40, y: 4, x: 0, z: 112 } : { th: 0.42, ph: 1.5, d: 44, y: 7, x: -13, z: 110 }); }
  if (pl) { S.chantier(1, 0, false, false); U.uJ.value = JOURS; vue({ th: 0.32, ph: 1.47, d: 540, y: 140 }); }
  if (e === 'chantier') { D.Ut = ZU; D.St = Sp; D.U.fill(0); t3.dU.fill(0); t3.envoie(); U.uE.value = 1; phV = -1; if (!garder) jour = jour >= JOURS ? 0 : jour; vue({ th: 0.62, ph: 1.36, d: 330, y: 52 }); }
  if (e === 'jumeau') { sv.vu = 1; U.uJ.value = JOURS; S.chantier(JOURS, 0, false, false); D.S.set(Sp); D.U.fill(0); charges(J); D.trace.length = 0; vue({ th: 0.7, ph: 1.4, d: 560, y: 140 }); }
  choisitMode(e === 'jumeau' || pl ? mode : 0, true); panneau(); if (e === 'chantier') { vaJour(jour); lecture(!garder); } ombre = 2; garde();
}
function panneau() {
  const p = $('pan'), y = p.scrollTop;
  if (etape === 'plans') { const e = ESSAIS[essai], r = notes[essai], fait = ESSAIS.every((_, i) => notes[i]);
    p.innerHTML = `<h2>${e ? e.n : 'Les plans de la Tour'}</h2><p>${e ? (essai === 8 ? `À presque 50 m, le pilier bascule vers l’intérieur : son pied arrière est tiré vers le haut avec la force de ${nf(D.arr / 9810)} tonnes. Il faut un soutien.` : e.d) : 'Avant de construire, on essaie la Tour sur ordinateur. Chaque essai calcule les efforts dans 1 680 barres.'}</p>${e ? `<div class="nb"><div>${e.p ? 'Déplacement maximal' : essai === 5 ? 'Allongement' : 'Déplacement au sommet'}<b id="nT"></b></div><div>Contrainte maximale<b id="nS"></b></div></div><div class="jauge"><i id="nJ"></i></div><p id="nL"></p>` : ''}${ESSAIS.map((q, i) => `<button class="essai${i === essai ? ' on' : ''}" data-i="${i}"><i class="${notes[i] ? (notes[i].ok ? 'ok' : 'non') : ''}">${notes[i] ? (notes[i].ok ? '✓' : '✗') : ''}</i>${q.n}<b>${notes[i] ? notes[i].v + ' MPa' : ''}</b></button>`).join('')}<button class="gros${fait ? ' doux' : ''}" id="bTout">${suite ? 'Arrêter les essais' : 'Lancer tous les essais'}</button><button class="gros${fait ? '' : ' doux'}" id="bCons">Construire la Tour</button>${METHODE}`;
    p.querySelectorAll('.essai').forEach((b) => { b.onclick = () => { suite = false; lance(+b.dataset.i); }; }); $('bTout').onclick = () => { suite = !suite; if (suite) lance(0); else panneau(); }; $('bCons').onclick = () => { jour = 0; va('chantier'); }; }
  if (etape === 'chantier') { phV = -1; p.innerHTML = `<div class="nb"><div>Hauteur<b id="hj"></b></div><div>Sur le chantier<b>250</b>personnes au plus</div></div><div id="gantt">${PH.map((h, i) => `<button class="lig" data-i="${i}">${h.n}<div><u style="left:${h.a / JOURS * 100}%;width:${(h.b - h.a) / JOURS * 100}%;background:${h.c}"></u><s style="left:${h.a / JOURS * 100}%;width:0;background:${h.c}"></s></div></button>`).join('')}<div id="cur"></div><div id="ans"><span style="left:0">1887</span><span style="left:${338 / JOURS * 100}%">1888</span><span style="left:${704 / JOURS * 100}%">1889</span></div></div><div id="dit"></div><button class="gros doux" id="bJum">Tester la vraie Tour</button>`; p.querySelectorAll('.lig').forEach((b) => { b.onclick = () => { vaJour(PH[b.dataset.i].a + 0.5); lecture(true); }; }); $('bJum').onclick = () => va('jumeau'); vaJour(jour); }
  if (etape === 'jumeau') { const gl = (k, n, a, b, s) => `<label class="gl"><span>${n}<em id="v_${k}"></em></span><input type="range" id="g_${k}" min="${a}" max="${b}" step="${s}" value="${J[k]}"></label>`;
    p.innerHTML = `${MI.boutons()}<h2 class="sep">Essais libres</h2><div class="nb"><div>Sommet déplacé de<b id="nT"></b></div><div>Contrainte maximale<b id="nS"></b></div></div><div class="jauge"><i id="nJ"></i></div><p id="nL"></p><canvas id="trace" width="668" height="184" role="img" aria-label="Mouvement du sommet"></canvas>${gl('vent', 'Vent au sommet', 0, 400, 5)}${gl('dir', 'Direction du vent', 0, 360, 5)}${gl('neige', 'Neige', 0, 200, 5)}${gl('foule', 'Visiteurs', 0, 10000, 100)}${gl('temp', 'Température du fer', -20, 60, 1)}${gl('g', 'Force du séisme', 0.02, 0.5, 0.01)}<button class="gros" id="bSei">Déclencher le séisme</button>${gl('amp', 'Mouvements amplifiés', 1, 300, 1)}<div class="rang"><button data-p="t">Tempête de 1999</button><button data-p="c">Canicule</button><button data-p="n">Tempête de neige</button><button data-p="0">Tout enlever</button></div><p>Touche une barre de la Tour pour lire ses efforts.</p>${METHODE}`;
    for (const k of Object.keys(TX)) $('g_' + k).oninput = (e) => { J[k] = +e.target.value; maj(); if (k !== 'g' && k !== 'amp') charges(J); ombre = 3; }; $('bSei').onclick = () => { D.gmax = 0; secoue(J.g); if (petit()) ouvre(false); };
    p.querySelectorAll('[data-p]').forEach((b) => { b.onclick = () => { Object.assign(J, { vent: 0, neige: 0, foule: 0, temp: 15 }, { t: { vent: 214 }, c: { temp: 45 }, n: { vent: 90, neige: 120, temp: -5 }, 0: {} }[b.dataset.p]); for (const k in TX) $('g_' + k).value = J[k]; maj(); charges(J); ombre = 3; }; }); maj(); }
  if (etape === 'jumeau') MI.lie(p); p.scrollTop = y; if (D.top) chiffres();
}
const TX = { vent: (v) => nf(v) + ' km/h', dir: (v) => nf(v) + '°', neige: (v) => nf(v) + ' kg/m²', foule: (v) => nf(v), temp: (v) => nf(v) + ' °C', g: (v) => nf(v, 2) + ' g', amp: (v) => '×' + v }, maj = () => { for (const k in TX) $('v_' + k).textContent = TX[k](J[k]); garde(); };
const METHODE = `<details><summary>Comment c’est calculé ?</summary><p>Un modèle en 3D de 376 nœuds et 1 680 barres est résolu dans ton navigateur. Les hauteurs et largeurs sont celles de la Tour. L’épaisseur des barres est estimée, avec 7 300 t de fer au total, et la prise au vent est réglée sur les mouvements observés.</p><p>Le modèle se balance ${nf(MO[0].f, 2)} fois par seconde ; la vraie Tour, environ 0,32 fois. La limite du fer est prise à 240 MPa. Le flambage, l’usure et le sol ne sont pas calculés : c’est un jeu pour comprendre, pas une étude de sécurité.</p></details>`;
function chiffres() {
  const s = $('nS'); if (!s) return; const e = ESSAIS[essai], v = etape === 'plans' && e?.seisme ? D.gmax : D.max, u = etape === 'plans' && e ? (e.p ? D.umax : essai === 5 ? D.top[1] : e.c?.vent || e.seisme ? D.haut : D.umax) : D.haut; s.textContent = nf(v) + ' MPa'; $('nT').textContent = nf(u * 100, 1) + ' cm'; const p = v / C.FER.limite * 100; $('nJ').style.cssText = `width:${Math.min(100, p)}%;background:${p > 100 ? '#e5533b' : p > 66 ? '#f0b429' : '#35b36b'}`; $('nL').textContent = `${nf(p)} % de ce que le fer peut supporter`;
  if (p > 100 || performance.now() > tInfo) { $('alerte').classList.toggle('on', p > 100); if (p > 100) $('alerte').classList.remove('info'); } if (p > 100) $('alerte').textContent = 'Trop fort ! Les barres qui clignotent dépassent la limite du fer.'; if (mode) legende();
}
function legende() { const l = $('legende'), on = mode > 0 && (etape === 'jumeau' || (etape === 'plans' && essai >= 0)); l.classList.toggle('on', on); if (!on) return; l.innerHTML = mode === 1 ? `Déplacement, amplifié ×${U.uE.value}<i style="background:linear-gradient(90deg,#5a8fe0,#5fd3cc,#ffe96b)"></i><div><span>0</span><span>${nf(U.uMax.value * 100, 1)} cm</span></div>` : `Contrainte principale<i style="background:linear-gradient(90deg,#1c33e0,#4aa0ff 35%,#c9c9c4,#ffa03c 65%,#e01818)"></i><div><span>−120 écrasé</span><span>0</span><span>tiré +120 MPa</span></div>`; }
function choisitMode(m, muet) { mode = m; document.querySelectorAll('#modes button').forEach((b) => b.classList.toggle('on', +b.dataset.m === m)); const actif = etape === 'jumeau' || (etape === 'plans' && essai >= 0); U.uM.value = actif ? m : 0; if (etape === 'plans') { t3.traits.visible = essai < 0; t3.mesh.visible = essai >= 0; document.body.classList.toggle('dessin', essai < 0); $('cotes').style.visibility = essai < 0 ? '' : 'hidden'; plans.children[1].visible = essai < 0; } legende(); ombre = 2; if (!muet) { garde(); if (petit() && actif && m) { const a = $('alerte'); a.className = 'on info'; a.textContent = m === 1 ? 'Bleu : bouge peu. Jaune : bouge le plus.' : 'Bleu : écrasé. Rouge : tiré. Gris : peu d’effort.'; tInfo = performance.now() + 4000; } } }
function trace() { const c = $('trace'); if (!c || petit() && !document.body.classList.contains('ouvert')) return; const g = c.getContext('2d'), w = c.width, h = c.height, T = D.trace; g.clearRect(0, 0, w, h); let m = 1; for (const q of T) m = Math.max(m, Math.abs(q[1])); g.strokeStyle = '#fff4'; g.lineWidth = 2; g.beginPath(); g.moveTo(0, h / 2); g.lineTo(w, h / 2); g.stroke(); g.fillStyle = '#c4d3e5'; g.font = '700 24px Nunito,Segoe UI,sans-serif'; g.fillText(`Mouvement du sommet (±${nf(m, m < 10 ? 1 : 0)} cm)`, 14, 30); g.strokeStyle = '#ffd23f'; g.lineWidth = 4; g.beginPath(); const t1 = T.at(-1)?.[0] || 0; T.forEach(([t, v], i) => { const x = w - (t1 - t) / 20 * w, y = h / 2 - v / m * (h / 2 - 40); i ? g.lineTo(x, y) : g.moveTo(x, y); }); g.stroke(); }

// ---------- le film du chantier : un cadrage par étape, pour bien voir ce qui se passe ----------
// [jour, titre, cadrage(h)] ; th : autour, ph : hauteur de l’œil, d : distance, x y z : ce qu’on regarde
const FILM = [
  [0, '⛏️ On creuse sous chaque pilier', () => ({ th: 0.9, ph: 1.08, d: 96, x: 50, y: 0, z: -50 })],
  [42, '🌊 Près de la Seine, on descend des caissons en fer', () => ({ th: 0.75, ph: 1.14, d: 92, x: 50, y: 1, z: 50 })],
  [98, '🧱 Le béton et la pierre portent les quatre piliers', () => ({ th: 0.5, ph: 1.12, d: 235, x: 0, y: 0, z: 6 })],
  [154, '🔩 Les piliers penchés montent tout seuls', (h) => ({ th: 1.0, ph: 1.4, d: 100 + h, x: 48, y: 8 + h * 0.4, z: 48 })],
  [246, '🪵 Des tours en bois tiennent les piliers', () => ({ th: 0.42, ph: 1.47, d: 205, x: 0, y: 26, z: 20 })],
  [313, '📏 Les poutres du premier étage se rejoignent', () => ({ th: 0.7, ph: 1.12, d: 190, x: 0, y: 46, z: 0 })],
  [431, '🌉 Les grandes arches décorent la façade', () => ({ th: 0.12, ph: 1.5, d: 190, x: 0, y: 34, z: 50 })],
  [486, '🏗️ Les grues grimpent avec la Tour', (h) => ({ th: 0.95, ph: 1.3, d: 175, x: 0, y: h * 0.86, z: 0 })],
  [566, '🔥 Rivets posés à chaud, étage par étage', (h) => ({ th: 0.6, ph: 1.32, d: 105, x: 0, y: h - 8, z: 0 })],
  [632, '🗼 La Tour dépasse tout Paris', (h) => ({ th: 0.3, ph: 1.42, d: 250 + h, x: 0, y: h * 0.52, z: 0 })],
  [704, '🏗️ Les deux dernières grues, tout en haut', (h) => ({ th: 2.5, ph: 1.28, d: 95, x: 0, y: h - 6, z: 0 })],
  [764, '🔭 On pose le campanile', () => ({ th: 0.8, ph: 1.42, d: 82, x: 0, y: 288, z: 0 })],
  [785, '🚩 31 mars 1889 : le drapeau est hissé !', () => ({ th: 0.35, ph: 1.47, d: 540, x: 0, y: 140, z: 0 })],
];
let plan = -1, tP = 0, tTi = 0, fete = 0, tFus = 0, tBr = 0; const titre = (t, s = 3.6) => { const e = $('titre'); if (!t) { e.classList.remove('on'); tTi = 0; return; } e.textContent = t; e.classList.add('on'); tTi = s; };
function realise(dt) {
  let i = 0; while (i < FILM.length - 1 && jour >= FILM[i + 1][0]) i++; const neuf = i !== plan; if (neuf) { plan = i; tP = 0; titre(FILM[i][1]); if (joue) son.etape(); } tP += dt * (joue ? 1 : 0.25);
  const o = FILM[i][2](hauteurJ(jour)), f = innerWidth < innerHeight ? 1.45 : 1; o.d *= f; o.th += tP * 0.045; Object.assign(KC, o);
}
const feu = () => { const a = Math.random() * 6.3, d = 40 + Math.random() * 70; S.vie.fusee(Math.sin(a) * d, 150 + Math.random() * 150, Math.cos(a) * d); son.boum(); };
function bruitage(dt) { if (!joue || (tBr -= dt) > 0) return; tBr = 0.16 + Math.random() * 0.3; if (jour < 100) son.pelle(); else if (jour < 154 || (jour > 245 && jour < 290)) son.bois(); else if (jour < 785) (Math.random() < 0.8 ? son.marteau : son.cliquet)(); }
let MI = null;

// ---------- caméra ----------
const K = { th: 0.6, ph: 1.4, d: 500, x: 0, y: 140, z: 0 }, KC = { ...K }; let main0 = 0; const vue = (o) => { Object.assign(KC, { x: 0, z: 0 }, o); main0 = 0; if (innerWidth < innerHeight) KC.d *= 1.35; };
function camera(dt, t) {
  const k = 1 - Math.exp(-dt * 3); let d = KC.th - K.th; for (const c in K) K[c] += (c === 'th' ? d : KC[c] - K[c]) * k; const s = Math.sin(K.ph); let trem = D.seisme ? Math.min(1.6, D.g * 6) * Math.exp(-Math.max(0, D.ts - 5) * 0.4) : 0;
  cam.position.set(K.x + Math.sin(K.th) * s * K.d, Math.max(1.8, K.y + Math.cos(K.ph) * K.d), K.z + Math.cos(K.th) * s * K.d); cam.lookAt(K.x, K.y, K.z); if (trem) { cam.position.x += Math.sin(t * 41) * trem * 0.5; cam.position.y += Math.sin(t * 53) * trem * 0.35; }
}
const P = new Map(); let pinc = 0, bougeP = 0, depuis = null;
canvas.addEventListener('pointerdown', (e) => { canvas.setPointerCapture(e.pointerId); P.set(e.pointerId, [e.clientX, e.clientY]); bougeP = 0; depuis = performance.now(); pinc = 0; if (petit()) ouvre(false); });
canvas.addEventListener('pointermove', (e) => { const p = P.get(e.pointerId); if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; bougeP += Math.abs(dx) + Math.abs(dy); if (P.size === 1) { main0 = 1; if (e.buttons & 2 || e.shiftKey) KC.y = serre(KC.y + dy * K.d * 0.0011, 0, 300); else { KC.th -= dx * 0.0055; KC.ph = serre(KC.ph - dy * 0.004, 0.25, 1.56); } } P.set(e.pointerId, [e.clientX, e.clientY]); if (P.size === 2) { main0 = 1; const [a, b] = [...P.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinc) KC.d = serre(KC.d * pinc / d, 30, 1100); pinc = d; KC.y = serre(KC.y + dy * K.d * 0.0006, 0, 300); } });
for (const n of ['pointerup', 'pointercancel']) canvas.addEventListener(n, (e) => { if (P.size === 1 && n === 'pointerup' && bougeP < 8 && performance.now() - depuis < 500) touche(e.clientX, e.clientY); P.delete(e.pointerId); pinc = 0; });
canvas.addEventListener('contextmenu', (e) => e.preventDefault()); canvas.addEventListener('wheel', (e) => { e.preventDefault(); main0 = 1; KC.d = serre(KC.d * Math.exp(e.deltaY * 0.0009), 30, 1100); }, { passive: false });

// toucher une barre : ses efforts
const NOMS = { a: 'Montant de pilier', d: 'Diagonale', h: 'Traverse', i: 'Traverse intérieure', c: 'Grande poutre', e: 'Croisillon' }, ray = new THREE.Raycaster(), va3 = new THREE.Vector3(), vb3 = new THREE.Vector3(), q3 = new THREE.Vector3(); let choix = -1;
function touche(x, y) {
  choix = -1; if (etape === 'jumeau' || (etape === 'plans' && essai >= 0)) { ray.setFromCamera({ x: x / innerWidth * 2 - 1, y: 1 - y / innerHeight * 2 }, cam); let m = 1e9; const e = U.uE.value, pt = (v, i) => v.set(mod.N[i][0] + t3.dU[i * 4] * e, mod.N[i][1] + t3.dU[i * 4 + 1] * e, mod.N[i][2] + t3.dU[i * 4 + 2] * e); mod.B.forEach((b, i) => { if (D.vus && !D.vus(b)) return; const d = Math.sqrt(ray.ray.distanceSqToSegment(pt(va3, b.a), pt(vb3, b.b), q3)), l = q3.distanceTo(cam.position), s = Math.max(0.7, l * 0.006); if (d < s && l + d * 6 < m) { m = l + d * 6; choix = i; } }); }
  U.uSel.value = choix < 0 ? -9 : choix; if (choix >= 0 && MI.M?.id === 'barre') { MI.touche(Math.max(Math.abs(t3.dS[choix * 4]), Math.abs(t3.dS[choix * 4 + 1])) / D.max * 100); son.clic(); } const b = $('bulle'); b.classList.toggle('on', choix >= 0); if (choix >= 0) { b.style.left = serre(x + 18, 8, innerWidth - 280 - dec * 2.2) + 'px'; b.style.top = serre(y - 60, 70, innerHeight - 250) + 'px'; ditBarre(); }
}
function ditBarre() { const b = mod.B[choix]; if (!b || !D.e) return; const n = D.e[choix * 5], M = Math.max(Math.hypot(D.e[choix * 5 + 1], D.e[choix * 5 + 2]), Math.hypot(D.e[choix * 5 + 3], D.e[choix * 5 + 4])), a = t3.dS[choix * 4], c = t3.dS[choix * 4 + 1], s = Math.abs(a) > Math.abs(c) ? a : c; $('bulle').innerHTML = `<b>${NOMS[b.type]}</b><br>à ${nf((mod.N[b.a][1] + mod.N[b.b][1]) / 2)} m de haut, ${n < 0 ? 'écrasé' : 'tiré'}<div><span>Effort normal</span><b>${nf(n / 1e3)} kN</b></div><div><span>soit</span><b>${nf(Math.abs(n) / 9810)} tonnes</b></div><div><span>Moment de flexion</span><b>${nf(M / 1e3)} kN·m</b></div><div><span>Contrainte principale</span><b>${nf(s)} MPa</b></div>`; }

// ---------- commandes ----------
$('bGo').onclick = () => va('plans'); $('bSuite').onclick = () => { va(sv.etape, true); }; document.querySelectorAll('#etapes button').forEach((b) => { b.onclick = () => va(b.dataset.e); }); document.querySelectorAll('#modes button').forEach((b) => { b.onclick = () => choisitMode(+b.dataset.m); });
$('bJouer').onclick = () => lecture(!joue); const vitesse = () => { vit = { 1: 2, 2: 0.5, 0.5: 1 }[vit]; $('bVit').textContent = '×' + nf(vit, vit < 1 ? 1 : 0); }; $('bVit').onclick = vitesse; $('bPan').onclick = () => ouvre(!document.body.classList.contains('ouvert'));
{ const pi = $('piste'); let tire = false, av = false; const g = (e) => { const r = pi.getBoundingClientRect(); vaJour((e.clientX - r.left) / r.width * JOURS); }; pi.addEventListener('pointerdown', (e) => { pi.setPointerCapture(e.pointerId); av = joue; joue = false; tire = true; g(e); }); pi.addEventListener('pointermove', (e) => { if (tire) g(e); }); for (const n of ['pointerup', 'pointercancel']) pi.addEventListener(n, () => { if (tire && av && jour < JOURS) joue = true; tire = false; $('bJouer').textContent = joue ? '❚❚' : '▶'; }); }
const cycle = () => { const L = etape === 'plans' ? [1, 2] : [0, 1, 2]; choisitMode(L[(L.indexOf(mode) + 1) % L.length]); }, tch = {};
addEventListener('keydown', (e) => { if (e.code === 'KeyF' && !e.repeat) pleinEcran(); if (e.target.matches?.('input') && e.key.startsWith('Arrow')) return; tch[e.code] = 1; if (e.code === 'Space') { e.preventDefault(); if (e.repeat) return; if (e.target.matches?.('button,summary')) e.target.click(); else if (MI.M && $('mB')) $('mB').click(); else if (etape === 'chantier') lecture(!joue); } if (e.key === 'v' || e.key === 'V') cycle(); if ((e.key === 's' || e.key === 'S') && !MI.M && etape === 'jumeau') $('bSei').click(); if (e.key === 'Escape') { if (MI.M) MI.quitte(); else location.href = '../'; } if (etape === 'chantier' && (e.key === ',' || e.key === '.')) vaJour(jour + (e.key === '.' ? 13 : -13)); }); addEventListener('keyup', (e) => { tch[e.code] = 0; }); addEventListener('blur', () => { for (const k in tch) tch[k] = 0; });
let pb = [], tNav = 0, foc = null; const vise = () => [...document.querySelectorAll('#intro button,#mis button,#mis input,#haut a,#etapes button,#pan button,#pan input,#pan summary')].filter((e) => e.offsetParent);
function manette(dt, t) {
  let x = (tch.ArrowRight || 0) - (tch.ArrowLeft || 0), y = (tch.ArrowDown || 0) - (tch.ArrowUp || 0), z = (tch.Minus || tch.PageDown || 0) - (tch.Equal || tch.PageUp || 0);
  const g = [...(navigator.getGamepads?.() || [])].find((q) => q && q.connected); if (g) { const b = g.buttons.map((q) => q.pressed), ap = (i) => b[i] && !pb[i], a = (i) => (Math.abs(g.axes[i] || 0) > 0.18 ? g.axes[i] : 0); x += a(2) || a(0); y += a(3) || a(1); z += (g.buttons[6]?.value || 0) - (g.buttons[7]?.value || 0);
    const L = vise(), bouge = (d) => { const i = L.indexOf(foc); foc?.classList.remove('foc'); foc = L[(i + d + L.length) % L.length]; if (petit() && foc.closest('#pan')) ouvre(true); foc.classList.add('foc'); foc.scrollIntoView({ block: 'nearest' }); }; if (foc && !foc.isConnected) foc = null;
    if (ap(13)) bouge(foc ? 1 : 0 + (L.indexOf(foc) < 0 ? 1 : 0)); if (ap(12)) bouge(-1); if ((b[14] || b[15]) && t > tNav) { tNav = t + (ap(14) || ap(15) ? 0.3 : 0.06); if (foc?.type === 'range') { foc.value = +foc.value + (b[15] ? 1 : -1) * Math.max(+foc.step, (foc.max - foc.min) / 60); foc.dispatchEvent(new Event('input')); } }
    if (ap(0)) { if (etape === 'arrivee' && !foc) $('bGo').click(); else if (foc && foc.type !== 'range') foc.click(); else if (etape === 'chantier') lecture(!joue); } if (ap(2)) cycle(); if (ap(3) && !MI.M && etape === 'jumeau') $('bSei').click(); if (ap(1)) { foc?.classList.remove('foc'); foc = null; if (petit()) ouvre(false); } if (ap(8)) location.href = '../'; if (ap(9) && etape === 'chantier') lecture(!joue); if (etape === 'chantier' && (b[4] || b[5])) vaJour(jour + (b[5] ? 1 : -1) * dt * 90); pb = b; }
  if (x || y || z) { main0 = 1; KC.th += x * dt * 1.5; KC.ph = serre(KC.ph - y * dt * 0.9, 0.25, 1.56); KC.d = serre(KC.d * Math.exp(z * dt * 1.2), 30, 1100); }
}
function garde() { try { localStorage.setItem(CLE, JSON.stringify({ etape: etape === 'arrivee' ? sv.etape : etape, jour: Math.round(jour), J: MI?.avant || J, defis: [...faites], mode, notes, vu: sv.vu })); } catch (e) { /* rien */ } }
addEventListener('pagehide', garde); document.addEventListener('visibilitychange', () => { if (document.hidden) garde(); });

// ---------- « ? », pause et plein écran, comme dans les autres jeux ----------
preparePlein(); $('bPlein').onclick = () => { pleinEcran(); $('bPlein').blur(); }; if (!document.documentElement.requestFullscreen) $('bPlein').hidden = true;
const QUOI = { plans: '1 · Essaie les charges sur les plans', chantier: '2 · Construis la Tour et regarde le calendrier', jumeau: '3 · Teste la Tour : vent, neige, visiteurs, séisme' }, k = (...c) => c.map((q) => `<kbd>${q}</kbd>`).join('');
const AIDE = pointAide({
  titre: 'Le Chantier de la tour Eiffel', montre: () => etape !== 'arrivee', but: () => QUOI[etape],
  lignes: () => {
    const m = [...(navigator.getGamepads?.() || [])].some((q) => q && q.connected), d = matchMedia('(pointer: coarse)').matches, L = d ? [['☝️', 'glisser : tourner autour de la Tour'], ['☝️☝️', 'écarter deux doigts : zoomer'], ['🎛️', 'ouvrir les réglages']] : [['🖱️', 'glisser : tourner autour de la Tour ; molette : zoomer'], [k('↑', '↓', '←', '→'), 'tourner la vue'], [k('+', '−'), 'zoomer'], [k('V'), 'vue réelle, déformation, contrainte'], [k('F'), 'plein écran']];
    if (!d && etape === 'chantier') L.push([k('Espace'), 'lancer ou arrêter le chantier'], [k(',', '.'), 'reculer ou avancer le temps']); if (!d && etape === 'jumeau') L.push([k('S'), 'faire trembler la terre']);
    if (m) L.push(['🎮', 'sticks : tourner ; gâchettes : zoomer ; croix et A : choisir un bouton']); return L;
  },
});

// ---------- boucle ----------
let ech = Math.min(devicePixelRatio, 1.5), dec = 0; function taille() { const w = innerWidth, h = innerHeight, p = w < 980 || h < 560 || matchMedia('(pointer: coarse)').matches; document.body.classList.toggle('petit', p); document.body.classList.toggle('couche', w > h); R.setPixelRatio(ech); R.setSize(w, h, false); S.vie.HAUT.value = h * ech; cam.aspect = w / h; cam.fov = w < h ? 52 : 42; dec = p ? 0 : 185; cam.updateProjectionMatrix(); decale(); ombre = Math.max(ombre, 0.3); } const decale = () => { const o = document.body.classList.contains('ouvert') && petit(), co = innerWidth > innerHeight, d = etape === 'arrivee' ? 0 : o && co ? Math.min(370, innerWidth * 0.52) / 2 : dec, e = o && !co ? innerHeight * 0.27 : MI?.M && petit() ? innerHeight * 0.14 : 0; dx += (d - dx) * 0.15; dy += (e - dy) * 0.15; if (Math.abs(dx) + Math.abs(dy) > 0.5) cam.setViewOffset(innerWidth, innerHeight, dx, dy, innerWidth, innerHeight); else cam.clearViewOffset(); }; addEventListener('resize', taille);
let T = 0, nI = 0, tR = 0, nR = 0; const pv = new THREE.Vector3();
function image(dt) {
  if (AIDE.pause(dt)) return;
  T += dt; nI++; manette(dt, T);
  if (etape === 'plans' && essai >= 0) { const e = ESSAIS[essai]; tE += dt; if (e.p) { U.uJ.value = jourPartiel(e.p[0]); S.echafauds.visible = !!e.p[1]; if (e.p[1]) { S.petits.visible = true; S.petits.scale.y = 1; S.grands.visible = false; } } dynamique(dt, T); U.uMax.value = mode === 2 ? 120 : Math.max(0.002, D.umax, (U.uMax.value === 120 ? 0 : U.uMax.value) * 0.995); if (nI % 6 === 0) chiffres(); if (tE > (e.seisme ? 11 : 3.2) && !e.note) { e.note = 1; finEssai(); e.note = 0; if (!suite || tE > 3) tE = tE < 5 || e.seisme ? -1e9 : tE; } }
  if (etape === 'chantier') { if (joue) { vaJour(jour + dt * vit * JOURS / DUREE); if (jour >= JOURS) { joue = false; fete = 9; son.gagne(); titre('🎉 La Tour est finie : 300 mètres, la plus haute du monde en 1889 !', 8); $('bJouer').textContent = '▶'; $('bJum')?.classList.remove('doux'); garde(); } } U.uJ.value = jour - 0.001; S.chantier(jour, T, true, false); S.vie.chantier(jour, T, dt, hauteurJ(jour), true, S.fosses.map((f) => f.prof || 0)); bruitage(dt); if (jour >= JOURS && fete > 0) { fete -= dt; if ((tFus -= dt) < 0) { tFus = 0.4; feu(); } } if (!main0) realise(dt);  if (joue) ombre = Math.max(ombre, 0.1); }
  if (etape === 'jumeau') { dynamique(dt, T); U.uE.value = mode === 0 && !MI.M ? 1 : J.amp; MI.image(dt, T); if (fete > 0) { fete -= dt; if ((tFus -= dt) < 0) { tFus = 0.35; feu(); } } son.vent(J.vent, D.seisme ? Math.min(0.9, D.g * 4) : 0); if (D.seisme && Math.random() < dt * 14) { const a = Math.random() * 6.3; S.vie.poussiere(Math.sin(a) * 66, 0.4, Math.cos(a) * 66, 3, 1 + D.g * 5); } U.uMax.value = mode === 2 ? 120 : Math.max(0.02, D.umax, (U.uMax.value === 120 ? 0 : U.uMax.value) * 0.995); const d = etageDep(); S.meteo(dt, T, { v: J.vent / 3.6, dir: rad(J.dir), neige: J.neige }, d); if (J.foule || S.foule.count) S.majFoule(J.foule, d, T); if (nI % 3 === 0) { D.trace.push([T, (D.top[0] * Math.cos(rad(J.dir)) + D.top[2] * Math.sin(rad(J.dir))) * 100]); while (D.trace[0][0] < T - 20) D.trace.shift(); trace(); } if (nI % 8 === 0) { chiffres(); if (choix >= 0) ditBarre(); } if (D.actif && mode) ombre = Math.max(ombre, 0.1); const o = serre(J.vent / 300 + J.neige / 300, 0, 0.75); S.ciel.material.uniforms.g.value += (1 - o - S.ciel.material.uniforms.g.value) * dt * 2; sun.intensity = 3.3 * (1 - o * 0.7); } else { S.ciel.material.uniforms.g.value = 1; sun.intensity = 3.3; }
  S.paris.anime(T); if (etape === 'arrivee') S.anime(T);
  t3.majDrapeau(T, rad(etape === 'jumeau' ? J.dir : 20), etape === 'jumeau' ? serre(J.vent / 150, 0.15, 1) : 0.35);
  if (etape !== 'plans') S.vie.grains(dt); if (etape !== 'jumeau' && nI % 30 === 0) son.vent(0, 0); if (tTi > 0 && (tTi -= dt) <= 0) $('titre').classList.remove('on'); camera(dt, T); decale();
  if (etape === 'plans' && essai < 0) for (const c of COTES) { pv.copy(c.p).project(cam); c.s.style.transform = `translate(${((pv.x + 1) / 2 * innerWidth).toFixed(1)}px,${((1 - pv.y) / 2 * innerHeight).toFixed(1)}px) translate(-50%,-50%)`; }
  if (ombre > 0 && etape !== 'plans') { ombre -= dt; if (nI % 3 === 0 || ombre <= 0) R.shadowMap.needsUpdate = true; } U.uT.value = T;
}
let arret = false, der = performance.now();
function boucle(n) { requestAnimationFrame(boucle); if (arret) return; const dt = Math.min(0.05, (n - der) / 1000), r = n - der; der = n; image(dt); R.render(scene, cam);
  if (r < 200) { tR += r; nR++; } if (nR >= 50) { const m = tR / nR; tR = nR = 0; const mn = Math.min(0.75, devicePixelRatio), mx = Math.min(devicePixelRatio, 1.5); if (m > 25 && ech > mn) { ech = Math.max(mn, ech * 0.85); taille(); } else if (m < 13 && ech < mx) { ech = Math.min(mx, ech * 1.06); taille(); } } }
MI = missions({ mode: () => mode, J, D, MO, TOP, U, charges, choisitMode, garde, son, faites, vue, panneau: () => { if (etape === 'jumeau') panneau(); if (petit()) ouvre(false); }, fete: () => { fete = 2.4; tFus = 0; }, foyer: (e) => { foc?.classList.remove('foc'); foc = e; }, souffle: () => { for (let i = 0; i < 5; i++) S.vie.fumee(-14, 262 + i * 5, 0); }, dit: (t) => { const a = $('alerte'); a.className = 'on info'; a.textContent = t; tInfo = performance.now() + 5000; } });
taille(); $('bSon').onclick = () => { settings.sound = !settings.sound; saveSettings(); bSon(); $('bSon').blur(); }; const bSon = () => { $('bSon').textContent = settings.sound ? '🔊' : '🔇'; }; bSon(); va('arrivee'); Object.assign(K, KC); if (sv.etape && sv.etape !== 'arrivee') $('bSuite').hidden = false; const dem = new URLSearchParams(location.search).get('etape'); if (['plans', 'chantier', 'jumeau'].includes(dem)) va(dem);
window.__eiffel = { get arret() { return arret; }, set arret(v) { arret = v; }, image, rend: () => R.render(scene, cam), va, vaJour, lance, lecture, choisitMode, charges, secoue, J, D, K, KC, U, S, R, touche, ESSAIS, notes, MO, t3, MI, son, projette: (w) => { pv.set(...w).project(cam); return [(pv.x + 1) / 2 * innerWidth, (1 - pv.y) / 2 * innerHeight]; }, realise, get plan() { return plan; }, C, mod, sys, ajuste: () => Object.assign(K, KC), get etat() { return { etape, jour, joue, essai, mode, ech }; } };
avance(1); image(0.016); R.shadowMap.needsUpdate = true; R.render(scene, cam); $('voile').classList.add('fin'); document.body.classList.add('pret'); requestAnimationFrame(boucle);
