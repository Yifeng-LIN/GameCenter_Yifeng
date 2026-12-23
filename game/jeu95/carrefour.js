// Le Carrefour des jeux : d’ici partent tous les jeux de la page d’accueil, chacun avec son moyen de transport.
// Les positions sont dans un fichier fermé par le mot de passe (data/carrefour.enc) ; ce fichier-ci ne contient que les règles.
import * as THREE from 'three';
import { posture, POSE, confetti, son, clamp, mix, doux, ecart } from './effets.js';
import { place } from '../js/gfx/flora.js';
import { U } from '../js/gfx/shared.js';
import { sfx } from '../js/audio.js';
import { peinture } from './monde.js';
import { chargeVol, AXE } from './vol.js';

const V3 = THREE.Vector3, v = new V3(), w = new V3(), PI = Math.PI, monteT = (k) => k * k * (3 - 2 * k);
const BRUME = { vie: 0.6, taille: 0.5, croit: 1.6, g: -0.5, c: [1, 1, 1], a: 0.4 }, FEU = { vie: 0.5, taille: 1.3, croit: 1.4, g: 2, c: [1, 0.55, 0.12], a: 0.9 }, BULLE = { vie: 1.4, taille: 0.35, croit: 0.5, g: -7, c: [0.85, 0.97, 1], a: 0.75 };
// jeu où l’on arrive, image de l’affiche
export const DEPARTS = {
  drone: { ic: '🚁', nom: 'Le Drone : Le Campus de l’énergie', jeu: 'Le Campus de l’énergie', url: '../campus/', img: 'campus' },
  dirigeable: { ic: '🗼', nom: 'Le Dirigeable : la tour Eiffel', jeu: 'Construis la tour Eiffel', url: '../eiffel/', img: 'eiffel', attend: true },
  ballon: { ic: '🎈', nom: 'La Montgolfière : La Base de Vacances', jeu: 'La Base de Vacances', url: '../vacances/', img: 'vacances' },
  fusee: { ic: '🚀', nom: 'La Fusée : La Cité des Canetons', jeu: 'La Cité des Canetons', url: '../cite.html?world=city&go', img: 'ville' },
  sousmarin: { ic: '🐠', nom: 'Le Sous-marin : Le Monde sous-marin', jeu: 'Le Monde sous-marin', url: '../cite.html?world=ocean&go', img: 'mer' },
  jeep: { ic: '🌲', nom: 'Le 4x4 : La Grande Forêt', jeu: 'La Grande Forêt', url: '../cite.html?world=forest&go', img: 'foret' },
  tracteur: { ic: '🚜', nom: 'Le Tracteur : Le Potager de Bleuet', jeu: 'Le Potager de Bleuet', url: '../demo/', img: 'potager' },
};

// étoiles et médailles déjà gagnées dans chaque jeu : elles sont écrites sur son affiche
const lis = (k) => { try { return JSON.parse(localStorage.getItem(k) || '{}') || {}; } catch (e) { return {}; } };
function progres(url) {
  const m = lis('duckcity.mondes'), monde = (k, t) => (m[k] ? `⭐ ${m[k]} / ${t}` : ''), n = /world=(\w+)/.exec(url)?.[1]; if (n) return monde(n, { city: 19, ocean: 20, forest: 20 }[n]);
  if (/vacances\/$/.test(url)) { const k = Object.values(lis('vacances.save').med || {}).length; return k ? `🏅 ${k} / 13` : ''; }
  if (/eiffel/.test(url)) { const k = (lis('eiffel.save').notes || []).filter(Boolean).length; return k ? `🔬 ${k} / 10` : ''; }
  if (/demo/.test(url)) { const o = lis('duckcity.potager'); return o.max ? `⭐ ${o.max} / ${o.total}` : ''; }
  if (/campus/.test(url)) { const o = lis('campus.save'), k = Math.max(0, ...[0, 1, 2].map((i) => lis('duckcity.bureau-' + i).max || 0)); return k ? `🧮 ${Math.min(8, k)} / 8` : o.max ? `⭐ ${o.max} / ${o.total}` : ''; } return '';
}

export function carrefour(J, { sauve, garde, pose, monture, part, carte }, P) {
  const { G, W } = J, B = G.bleuet, C = G.citron, D = [B, C], E = J.E, scene = G.scene, A = [], N = {}; if (!P) return { A, lieux: [], monte() {}, arrete() {}, actif: false, maj() {}, decor() {} };
  let a = null, e = null, ph = '', T = 0, pts = 0, moi = null, vol = null; const horsVol = { far: G.camera.far, brume: U.uFogP.value.clone(), col: U.uFogCol.value.clone() };
  const gros = new THREE.Group(); scene.add(gros); const met = (d, x, y, z, ry, rx = 0, rz = 0) => { d.root.position.set(x, y, z); d.root.rotation.set(rx, ry, rz, 'YXZ'); };
  // ---------- affiches : l’image du jeu et son nom ----------
  const affiche = (d) => {
    const c = document.createElement('canvas'); c.width = 768; c.height = 480; const g = c.getContext('2d'), t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    const ecrit = () => { g.fillStyle = '#14243de0'; g.fillRect(0, 372, 768, 108); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; let p = 62; do { g.font = `900 ${p}px Nunito, "Segoe UI", sans-serif`; p -= 3; } while (g.measureText(d.jeu).width > 720); g.fillText(d.jeu, 384, 428); const fait = progres(d.url); if (fait) { g.font = '900 46px Nunito, "Segoe UI", "Segoe UI Emoji", "Noto Color Emoji", sans-serif'; const w = g.measureText(fait).width + 44; g.fillStyle = '#fffdf7'; g.beginPath(); g.roundRect(22, 22, w, 74, 37); g.fill(); g.fillStyle = '#14243d'; g.fillText(fait, 22 + w / 2, 61); } t.needsUpdate = true; };
    const f = g.createLinearGradient(0, 0, 0, 480); f.addColorStop(0, '#8ec9f2'); f.addColorStop(1, '#ffe3b0'); g.fillStyle = f; g.fillRect(0, 0, 768, 480); if (d.img) { const i = new Image(); i.onload = () => { const k = Math.max(768 / i.width, 480 / i.height); g.drawImage(i, (768 - i.width * k) / 2, (480 - i.height * k) / 2, i.width * k, i.height * k); ecrit(); }; i.src = new URL(`../assets/accueil/${d.img}.jpg`, import.meta.url).href; } else { g.font = '250px "Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(d.ic, 384, 200); } ecrit();
    const m = new THREE.Mesh(new THREE.PlaneGeometry(7.2, 4.5), new THREE.MeshStandardMaterial({ map: t, roughness: 0.6, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0.22 })); m.userData.seul = true; return m;
  };
  const vernis = { drone: 0xe5383b, sousmarin: 0xffc21a, jeep: 0x3f9b4f, tracteur: 0xd2342c, fusee: 0xf3f4f6 }, hel = [];
  for (const id in P.places) {
    const s = P.places[id], [x, z, ry] = s.p, d = DEPARTS[id]; let y = -1e9; for (let i = 0; i < 9; i++) y = Math.max(y, W.y(x + Math.sin(i) * (i ? Math.min(6, s.r) : 0), z + Math.cos(i) * (i ? Math.min(6, s.r) : 0)));
    const q = N[id] = { x, y, z, ry, id, d }; let haut = 0.42; const mats = vernis[id] ? { carros: peinture(vernis[id]) } : {};
    if (id === 'fusee') { place('rampe95', gros, x, y - 0.1, z, { ry }); haut = 0.1; } else if (id === 'sousmarin') { place('bassin', gros, x, y - 0.1, z, { ry }); haut = 1.05; } else if (id === 'jeep' || id === 'tracteur') haut = 0; else place('aire', gros, x, y - 0.1, z, { ry });
    q.g = place({ drone: 'drone95', dirigeable: 'dirigeable', ballon: 'ballon95', fusee: 'fusee95', sousmarin: 'sousmarin', jeep: 'jeep', tracteur: 'tracteur95' }[id], gros, x, y + haut, z, { ry, s: { dirigeable: 1, jeep: 0.92, tracteur: 0.95, drone: 0.95, fusee: 0.95 }[id] || 1, mats }); q.g.rotation.order = 'YXZ'; q.haut = y + haut;
    if (id === 'drone') q.hel = [[-1, -1], [-1, 1], [1, -1], [1, 1]].map(([i, j]) => place('helice95', q.g, i * 3.6, 3.12, j * 3.2)); if (q.hel) hel.push(...q.hel);
    if (id === 'jeep') q.roues = [[-1.72, 2.15], [1.72, 2.15], [-1.72, -2.15], [1.72, -2.15]].map(([i, j]) => { const o = place('roue4', q.g, i, 1.02, j); o.rotation.order = 'YXZ'; o.r = 1.02; o.av = j > 0; return o; });
    if (id === 'tracteur') q.roues = [['rouetg', -1.95, 1.75, -1.3], ['rouetg', 1.95, 1.75, -1.3], ['rouetp', -1.35, 1.05, 2.3], ['rouetp', 1.35, 1.05, 2.3]].map(([n, i, h, j]) => { const o = place(n, q.g, i, h, j); o.rotation.order = 'YXZ'; o.r = h; o.av = j > 0; return o; });
    W.mur.ajoute(x, z, x, z, s.r - 0.6); const [ax, az, ar] = s.af, ay = W.y(ax, az); place('affiche', gros, ax, ay, az, { ry: ar }); const m = affiche(d); m.position.set(ax + Math.sin(ar) * 0.17, ay + 4.55, az + Math.cos(ar) * 0.17); m.rotation.y = ar; gros.add(m); W.mur.ajoute(ax + Math.cos(ar) * 3.6, az - Math.sin(ar) * 3.6, ax - Math.cos(ar) * 3.6, az + Math.sin(ar) * 3.6, 0.5);
    const p = W.place(...s.m, 2); A.push({ id: 'va_' + id, type: id, x: p.x, z: p.z, y: W.y(p.x, p.z), a: Math.atan2(x - p.x, z - p.z), ic: d.ic, nom: d.nom, fo: true, hub: true });
  }
  { const [x, z, ry] = P.arche, y = W.y(x, z); place('entree', gros, x, y, z, { ry }); for (const s of [-1, 1]) W.mur.ajoute(x + Math.cos(ry) * 8 * s, z - Math.sin(ry) * 8 * s, x + Math.cos(ry) * 8 * s, z - Math.sin(ry) * 8 * s, 1.2); }
  // eau du bassin
  const eau = new THREE.Mesh(new THREE.CircleGeometry(6.85, 40).rotateX(-PI / 2), new THREE.MeshPhysicalMaterial({ color: 0x1b8fb0, roughness: 0.08, transparent: true, opacity: 0.82 })); eau.position.set(N.sousmarin.x, N.sousmarin.y + 1.32, N.sousmarin.z); eau.userData.seul = true; gros.add(eau);

  // ---------- la salle de classe : une vraie porte dehors, une grande salle dedans ----------
  const K = P.classe, SALLE = { x: K.x, y: 1400, z: K.z, l: 13, p: 10 }; let salle = null; {
    const y = W.y(K.x, K.z), g = place('portail95', gros, K.x + Math.sin(K.a) * 0.5, y, K.z + Math.cos(K.a) * 0.5, { ry: K.a, s: 0.62 }); void g; const f = new THREE.Mesh(new THREE.PlaneGeometry(3.7, 4.2), lueur()); f.position.set(K.x + Math.sin(K.a) * 0.42, y + 2.05, K.z + Math.cos(K.a) * 0.42); f.rotation.y = K.a; gros.add(f); SALLE.livre = place('livre95', gros, K.x + Math.sin(K.a) * 1.2, y + 7.4, K.z + Math.cos(K.a) * 1.2, { ry: K.a, s: 1 }); SALLE.livre.rotation.order = 'YXZ'; SALLE.livre.rotation.x = 0.7; SALLE.ly = y + 7.4;
    const p = W.place(...K.m, 1.9); A.push({ id: 'classe', type: 'classe', x: p.x, z: p.z, y: W.y(p.x, p.z), a: Math.atan2(K.x - p.x, K.z - p.z), ic: '📚', nom: 'La Classe des jeux d’étude', fo: true, hub: true });
  }
  function lueur() { return new THREE.ShaderMaterial({ transparent: true, side: THREE.DoubleSide, uniforms: { t: U.uTime }, vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'varying vec2 u; uniform float t; void main(){ vec2 p = u - .5; float r = length(p), a = atan(p.y, p.x); float s = .5 + .5 * sin(a * 3. + r * 18. - t * 3.); vec3 c = mix(vec3(.05, .35, .95), vec3(.35, .95, 1.), s) + smoothstep(.5, 0., r) * .5; gl_FragColor = vec4(c, .92); }' }); }
  function faisSalle() {
    if (salle) return; const g = salle = new THREE.Group(), { x, y, z, l, p } = SALLE; g.position.set(x, y, z); scene.add(g); const toile = (L2, H2, f) => { const c = document.createElement('canvas'); c.width = L2; c.height = H2; f(c.getContext('2d')); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }, pan = (w2, h2, m, X, Y, Z, ry, rx = 0) => { const o = new THREE.Mesh(new THREE.PlaneGeometry(w2, h2), m); o.position.set(X, Y, Z); o.rotation.set(rx, ry, 0, 'YXZ'); o.receiveShadow = true; g.add(o); return o; }, mat = (o) => { const m = new THREE.MeshStandardMaterial({ roughness: 0.85, ...o }); m.defines = { ...m.defines, NO_FADE: 1 }; return m; };
    const sol = toile(512, 512, (c) => { for (let i = 0; i < 8; i++) for (let j = 0; j < 4; j++) { c.fillStyle = ['#d9a868', '#cf9b5b', '#e0b276', '#d3a262'][(i * 3 + j * 5) % 4]; c.fillRect(i * 64, j * 128 + (i % 2) * 64 - 64, 63, 127); c.fillRect(i * 64, j * 128 + (i % 2) * 64 + 448, 63, 127); } }); sol.wrapS = sol.wrapT = THREE.RepeatWrapping; sol.repeat.set(3, 2.4); pan(l * 2, p * 2, mat({ map: sol, roughness: 0.6 }), 0, 0, 0, 0, -PI / 2);
    const m1 = mat({ color: 0xf6e7c1 }), m2 = mat({ color: 0xbfe3ee }); pan(l * 2, 10, m1, 0, 5, -p, 0); pan(l * 2, 10, m1, 0, 5, p, PI); for (const s of [-1, 1]) { pan(p * 2, 10, m2, s * l, 5, 0, -s * PI / 2); for (const k of [-6, 0, 6]) { pan(4.6, 4.4, new THREE.MeshBasicMaterial({ color: 0xcfeaff }), s * (l - 0.05), 5.4, k, -s * PI / 2); for (const [a2, b2, c2, d2] of [[4.9, 0.3, 0, 2.3], [4.9, 0.3, 0, -2.3], [0.3, 4.6, 0, 0], [0.3, 4.6, 2.35, 0], [0.3, 4.6, -2.35, 0]]) pan(a2, b2, mat({ color: 0xffffff }), s * (l - 0.09), 5.4 + d2, k + c2, -s * PI / 2); } }
    const tab = toile(1536, 512, (c) => { c.fillStyle = '#1f5b45'; c.fillRect(0, 0, 1536, 512); c.strokeStyle = '#b98a4e'; c.lineWidth = 26; c.strokeRect(0, 0, 1536, 512); c.fillStyle = '#fffdf0'; c.textAlign = 'center'; c.font = '900 84px Nunito, "Segoe UI", sans-serif'; c.fillText('Les jeux', 270, 200); c.fillText('d’étude', 270, 300); c.fillText('2 + 3 = 5', 1262, 200); c.fillText('A  B  C', 1262, 300); c.strokeStyle = '#ffd23f'; c.lineWidth = 10; c.beginPath(); c.moveTo(120, 400); c.lineTo(430, 400); c.lineTo(390, 370); c.moveTo(430, 400); c.lineTo(390, 430); c.stroke(); }); pan(20, 6.6, mat({ map: tab, roughness: 0.9 }), 0, 4.9, -p + 0.06, 0);
    place('portail95', g, 0, 0, -p + 0.7); const f = pan(5.9, 6.9, lueur(), 0, 3.4, -p + 0.5, 0); f.receiveShadow = false; const L = SALLE.gl = place('livre95', g, 0, 4.1, -p + 1.3, { s: 0.8 }); L.rotation.order = 'YXZ'; L.rotation.x = 0.9;
    SALLE.tables = []; for (const i of [-8.2, -4.4, 4.4, 8.2]) for (const j of [-1.6, 3]) { place('pupitre', g, i, 0, j, { ry: PI }); SALLE.tables.push([i, j + 0.6]); } place('etagere', g, -l + 0.8, 0, -7, { ry: PI / 2 }); place('etagere', g, l - 0.8, 0, -7, { ry: -PI / 2 }); g.traverse((o) => { if (o.isMesh) { o.castShadow = false; o.userData.seul = true; } });
  }

  // ---------- outils communs ----------
  const va = (p) => { ph = p; T = 0; }, gagne = (p, n = 8) => { pts++; sfx.good(); J.P.boum(p.x, p.y, p.z, n, { vie: 0.7, taille: n > 9 ? 1.6 : 0.4, croit: 0, g: 4, c: [1, 0.8, 0.15], a: 1 }, n > 9 ? 12 : 6); J.msg(`⭐ ${pts}`, 0.8); };
  const assis = (q, places, t, o = {}) => { q.g.updateMatrixWorld(true); D.forEach((d, i) => { v.set(...places[i]).applyMatrix4(q.g.matrixWorld); d.root.position.copy(v); d.root.rotation.set(q.g.rotation.x, q.g.rotation.y, q.g.rotation.z, 'YXZ'); posture(d, { ...POSE.assis, regard: i ? Math.sin(t * 0.7) * 0.5 : 0, ...o }, t + i); }); };
  const SIEGE = { drone: [[-0.7, 1.4, -0.25], [0.7, 1.4, -0.25]], dirigeable: [[-0.6, 0.86, 0], [0.6, 0.86, 0]], ballon: [[-0.68, 0.28, 0], [0.68, 0.28, 0]], fusee: [[-0.68, 10.35, 0.1], [0.68, 10.35, 0.1]], sousmarin: [[-0.62, 1.15, -0.2], [0.62, 1.15, -0.2]], jeep: [[-0.58, 1.95, -0.65], [0.58, 1.95, -0.65]], tracteur: [[-0.62, 1.78, -1.35], [0.62, 1.78, -1.35]] };
  // un chemin dans le ciel ou sur la route : position et cap à la distance s
  function chemin(L, n = 260) { const c = new THREE.CatmullRomCurve3(L.map(([x, z]) => new V3(x, 0, z)), false, 'centripetal'), Q = c.getPoints(n), S = [0]; for (let i = 1; i < Q.length; i++) S.push(S[i - 1] + Q[i].distanceTo(Q[i - 1])); const l = S[n]; return { l, at(s, o = {}) { s = clamp(s, 0, l - 0.01); let i = 0, j = n; while (j - i > 1) { const m = i + j >> 1; if (S[m] <= s) i = m; else j = m; } const f = (s - S[i]) / (S[j] - S[i] || 1), A2 = Q[i], B2 = Q[j]; o.x = mix(A2.x, B2.x, f); o.z = mix(A2.z, B2.z, f); const p = Q[Math.max(0, i - 2)], r = Q[Math.min(n, j + 2)]; o.a = Math.atan2(r.x - p.x, r.z - p.z); return o; } }; }
  // chaque trajet dure 20 secondes : 5 pour partir, 10 en route, 5 pour arriver ; n = douceur du départ. Renvoie la distance parcourue.
  const DEPART = 5, ROUTE = 10, DUREE = DEPART * 2 + ROUTE;
  const allure = (tt, l, n = 1) => { const V = l / (ROUTE + 2 * DEPART / (n + 1)), bout = (u) => V * DEPART / (n + 1) * Math.pow(clamp(u, 0, DEPART) / DEPART, n + 1); return tt < DEPART ? bout(tt) : tt < DEPART + ROUTE ? bout(DEPART) + V * (tt - DEPART) : l - bout(DUREE - tt); };
  const avance = (dt, l, n, k = 1) => { e.tt = Math.min(DUREE, (e.tt || 0) + dt * k); const s = allure(e.tt, l, n); e.v = k ? Math.max(0, s - e.s) / dt : 0; e.s = s; return e.tt >= DUREE; };
  const pt = {}, lat = (p, o) => [p.x + Math.cos(p.a) * o, p.z - Math.sin(p.a) * o];
  const sonde = (q) => { q.g.position.set(q.x, q.haut, q.z); q.g.rotation.set(0, q.ry, 0); q.g.visible = true; q.roues?.forEach((r) => { r.rotation.set(0, 0, 0); }); };
  const existe = async (d) => { if (!d.attend || d.ok) return true; try { const r = await fetch(new URL(d.url, location.href), { method: 'HEAD', cache: 'no-store' }); d.ok = r.ok; } catch (x) { d.ok = false; } return d.ok; };

  let vise = null; // la destination choisie sur le GPS
  function monte(q, d2 = null) {
    vise = d2 || (DEPARTS[q.type] ? DEPARTS[q.type] : null);
    a = q; T = 0; pts = 0; ph = 'monte'; moi = { x: q.x, z: q.z, a: q.a + PI }; monture(null); D.forEach((d) => { d.root.visible = true; }); J.camera.saute = true; J.camera.dy = J.camera.dp = 0; E.pose([]); J.vus = []; J.cible.y = -99; sfx.open(); e = { x: q.x, y: q.y, z: q.z, yaw: q.a, v: 0, o: 0, h: 0, s: 0, dir: 0 }; if (DEPARTS[q.type]) { const n = N[q.type]; e.ok = null; existe(vise).then((r) => { if (e) e.ok = r; }); TOURS[q.type].debut(n); } else TOURS.classe.debut();
  }
  function range() { if (!a) return; const q = N[a.type]; a = null; if (q) sonde(q); E.pose([]); fin3(); if (salle) salle.visible = false; if (tunnel) tunnel.visible = false; G.cadre.fov = 54; son(); }
  function fin3() { vol?.montre(false); G.grass.group.visible = true; if (G.camera.far !== horsVol.far) { G.camera.far = horsVol.far; G.camera.updateProjectionMatrix(); } U.uFogP.value.copy(horsVol.brume); U.uFogCol.value.copy(horsVol.col); U.uCaust.value = 0; }
  function descend(mot) { const m = moi, p = pts, id = a.id; range(); sauve.carr ||= {}; if (p > (sauve.carr[id] || 0)) sauve.carr[id] = p; pose(m.x - Math.sin(m.a + PI) * 5, m.z - Math.cos(m.a + PI) * 5, m.a + PI); garde(); if (mot) J.msg(mot, 4); }
  // arrivée : on entre dans l’autre jeu, ou l’on revient si sa page n’est pas encore là
  // la carte du ciel du drone se charge dès que le GPS s’ouvre
  let charge = null; const prepare = (type) => (type !== 'drone' ? null : charge ||= chargeVol(scene, W.sol, J.loin).then((V) => { vol = V; pisteBureau(V); }).catch((x) => { charge = null; throw x; }));
  function arrive() { if (ph === 'parti') return; const d = vise; if (e.ok === false) { J.fondu(() => descend('Le chantier n’est pas encore ouvert. Reviens bientôt !')); va('parti'); return; } sauve.carr ||= {}; if (pts > (sauve.carr[a.id] || 0)) sauve.carr[a.id] = pts; garde(); va('parti'); sfx.win(); J.gros(d.jeu); try { sessionStorage.setItem('jeu95.par', a.id); } catch (x) { /* rien */ } setTimeout(() => part(d.url), 900); }

  // ---------- vol en couloir : dirigeable, montgolfière, drone ----------
  function envol(q, L, k) { const c = e.c = chemin(L, k.n || 260), S = []; for (let s = k.s0 || 60, i = 0; s < c.l - 50 && S.length < 110; s += k.pas * (i % 6 === 5 ? 2.2 : 1), i++) { c.at(s, pt); const [x, z] = lat(pt, Math.sin(i * 0.42) * k.large * 0.62); S.push({ x, z, y: q.y + k.alt(s, c.l) + Math.sin(i * 0.31 + 1) * k.bande * 0.6, h: k.prise || 5, t: k.gros || 1.7 }); } E.pose(S); e.sy = q.haut; e.yaw = c.at(0, pt).a; e.y0 = q.ry; va('decolle'); }
  const TOURS = {
    ballon: {
      debut(q) { envol(q, [[q.x, q.z], [q.x + 70, q.z + 80], [q.x + 190, q.z + 230], [q.x + 330, q.z + 330]], { pas: 15, large: 26, bande: 16, alt: (s) => 30 + Math.min(55, s * 0.18) }); J.msg(J.tactile ? 'Garde le doigt appuyé pour chauffer l’air : ça monte !' : 'Garde Espace appuyé pour chauffer l’air : ça monte !', 5); },
      maj(dt, t, I, q) {
        const chauffe = I.tenu || I.y < -0.4; e.vy = mix(e.vy || 0, chauffe ? 14 : ph === 'decolle' ? 0 : -4.5, doux(1.1, dt)); if (chauffe) { if (Math.random() < dt * 30) J.P.jette(e.x, e.y + 5.6, e.z, 0, 9, 0, FEU); } const fini = avance(dt, e.c.l - 6, 1); const mn = q.haut - q.y + Math.min(24, e.s * 0.35); e.h = clamp((e.h || q.haut - q.y) + e.vy * dt, mn, 110); if (e.h <= mn && !chauffe) e.vy = Math.max(e.vy, 0); if (ph === 'decolle' && e.h > 6) va('vole');
        e.dir = mix(e.dir, I.x, doux(1.4, dt)); e.o = clamp(e.o - e.dir * 13 * dt, -34, 34); e.c.at(e.s, pt); const [x, z] = lat(pt, e.o); e.x = x; e.z = z; e.y = q.y + e.h; e.yaw += ecart(pt.a - e.yaw) * doux(0.8, dt); q.g.position.set(x, e.y, z); q.g.rotation.set(Math.sin(t * 0.8) * 0.02, e.yaw, -e.dir * 0.05 + Math.sin(t * 0.9) * 0.02); assis(q, SIEGE.ballon, t, { hanche: 0, genou: 0, assis: false });
        touche(dt, v.set(x, e.y + 4, z), 7, 9); J.camera.suit(v.set(x, e.y, z), e.yaw, { dist: 27, haut: 11, regard: 9, avant: 10, fov: 58, vite: 1.6 }, dt); son(0.15, chauffe ? 0.5 : 0, 0.1); if (fini) arrive();
      } },
    dirigeable: {
      debut(q) { envol(q, [[q.x, q.z], [q.x + 6, q.z + 90], [q.x + 30, q.z + 320], [q.x + 50, q.z + 520]], { pas: 17, large: 40, bande: 22, alt: (s) => 45 + Math.min(60, s * 0.3) }); J.msg(J.tactile ? 'Glisse le pouce pour piloter le dirigeable !' : 'Flèches : piloter. Garde le cap !', 5); },
      maj(dt, t, I, q) { vaisseau(dt, t, I, q, { n: 1, base: (s) => Math.min(70, s * 0.5), haut: 78, large: 52, lent: 0.9, cam: { dist: 34, haut: 14, regard: 8, avant: 16 }, siege: SIEGE.dirigeable, bruit: 0.18 }); if (e.tt >= DUREE) arrive(); } },
    // la vraie route : la ville du jeu, puis 11 km de vraies villes, la Seine, et le bureau
    drone: {
      debut(q) { envol(q, [[q.x, q.z], [q.x + 4, q.z + 60], [560, 820], ...AXE], { n: 900, s0: 700, pas: 340, large: 70, bande: 34, alt: (s) => 180, prise: 11, gros: 4.2 }); e.pret = false; prepare('drone').then(() => { e && (e.pret = true); }).catch(() => { if (e) e.rate = true; }); J.msg(J.tactile ? 'Glisse le pouce pour piloter. Garde le bouton : turbo !' : 'Flèches : piloter. Espace : turbo !', 5); },
      maj(dt, t, I, q) {
        if (e.rate) { descend('La carte du ciel n’a pas pu se charger. Vérifie la connexion.'); return; }
        if (e.pret && !vol.G.visible && e.s > 60) { vol.montre(true); G.camera.far = 6200; G.camera.updateProjectionMatrix(); }
        const loin = clamp((e.s - 700) / 900, 0, 1); if (vol?.G.visible) { vol.maj(G.camera); U.uFogP.value.set(mix(horsVol.brume.x, 0.00062, loin), horsVol.brume.y, mix(horsVol.brume.z, 260, loin), horsVol.brume.w); } G.grass.group.visible = e.z < W.sol.lz - 60;
        // sans la carte du ciel, on attend au-dessus de la ville
        const reste = e.c.l - e.s, turbo = I.tenu, attend = !e.pret && e.tt > 3; if (attend && !e.dit) { e.dit = true; J.msg('La carte du ciel arrive…', 3); }
        vaisseau(dt, t, I, q, { n: 2, pas: attend ? 0 : turbo ? 1.25 : 1, base: (s) => 150 * monteT(clamp(Math.min(reste, s) / 700, 0, 1)), haut: 110 * clamp(reste / 700, 0, 1), large: mix(40, 190, loin) * clamp(reste / 900, 0, 1), lent: 1.8, k: mix(1, 2.2, loin), cam: { dist: 16, haut: 6, regard: 1.5, avant: 9 }, siege: SIEGE.drone, bruit: 0.35, rapide: turbo || e.v > 700, reste });
        for (const o of q.hel) o.rotation.y = t * (38 + e.v * 0.1);
        for (const [s, m] of ETAPES) if (e.s0 < e.c.l * s && e.s >= e.c.l * s) J.msg(m, 2); e.s0 = e.s; if (e.tt >= DUREE) { va('pose2'); arrive(); }
      } },
    fusee: {
      debut(q) { e.p = 0; e.x = q.x; e.z = q.z; e.y = q.haut; e.yaw = q.ry; const S = []; for (let i = 0; i < 46; i++) S.push({ x: q.x + Math.sin(i * 0.5) * 17, z: q.z + Math.cos(i * 0.37) * 10 - 4, y: q.y + 90 + i * 24, h: 8, t: 2 }); E.pose(S); va('plein'); J.msg(J.tactile ? 'Garde le doigt appuyé pour faire le plein !' : 'Garde Espace appuyé pour faire le plein !', 5); },
      maj(dt, t, I, q) {
        if (ph === 'plein') { if (I.tenu || T > 2) e.p = Math.min(1, e.p + dt * 0.45); if (e.p > 0 && Math.random() < dt * 40 * e.p) J.P.jette(q.x + (Math.random() - 0.5) * 6, q.y + 1, q.z + (Math.random() - 0.5) * 6, (Math.random() - 0.5) * 9, 1, (Math.random() - 0.5) * 9, { ...BRUME, taille: 1.6 }); const n = Math.ceil((1 - e.p) * 3); if (e.p > 0 && n !== e.nb) { e.nb = n; if (n) { J.gros(String(n)); sfx.move(); } } if (e.p >= 1) { va('vole'); J.gros('Décollage !'); sfx.win(); B.quack(); J.camera.dy = J.camera.dp = 0; } }
        else { e.v = Math.min(185, e.v + (24 + e.v * 0.35) * dt); e.y += e.v * dt; e.dir = mix(e.dir, I.x, doux(3, dt)); e.dz = mix(e.dz || 0, I.y, doux(3, dt)); e.x = clamp(e.x - e.dir * 26 * dt, q.x - 30, q.x + 30); e.z = clamp(e.z - e.dz * 26 * dt, q.z - 24, q.z + 24); for (let i = 0; i < 3; i++) if (Math.random() < dt * 60) J.P.jette(e.x + (Math.random() - 0.5) * 2, e.y + 0.5, e.z + (Math.random() - 0.5) * 2, (Math.random() - 0.5) * 6, e.v * 0.6 - 22, (Math.random() - 0.5) * 6, i ? FEU : { ...BRUME, taille: 2 }); touche(dt, v.set(e.x, e.y + 8, e.z), 7, 11); if (e.y - q.y > 1150) arrive(); }
        const tr = ph === 'plein' ? e.p : 0.35; q.g.position.set(e.x + (Math.random() - 0.5) * 0.09 * tr, e.y, e.z + (Math.random() - 0.5) * 0.09 * tr); q.g.rotation.set((e.dz || 0) * -0.16, q.ry, e.dir * 0.16); assis(q, SIEGE.fusee, t, { bec: ph === 'vole' ? 0.35 : 0 });
        const h = clamp((e.y - q.haut) / 60, 0, 1); J.camera.suit(v.set(e.x, e.y + 8, e.z), q.ry + 0.25 * (1 - h), { dist: mix(19, 24, h), haut: mix(1, 13, h), regard: 1, avant: 0, fov: 60, vite: 3, colle: 200 }, dt); son(clamp(e.v / 160, 0.1, 1), 0.5 * tr + 0.1, clamp(e.v / 180, 0, 1));
      } },
    sousmarin: {
      debut(q) { e.x = q.x; e.z = q.z; e.y = q.haut; e.yaw = q.ry; va('flotte'); J.msg(J.tactile ? 'Appuie pour plonger !' : 'Espace : plonger !', 6); },
      maj(dt, t, I, q) {
        if (ph === 'flotte') { q.g.position.set(q.x, q.haut + Math.sin(t * 1.6) * 0.12, q.z); e.yaw -= I.x * dt; q.g.rotation.set(Math.sin(t * 1.1) * 0.03, e.yaw, Math.sin(t * 1.4) * 0.04); assis(q, SIEGE.sousmarin, t); J.camera.suit(v.set(q.x, q.haut, q.z), e.yaw, { dist: 14, haut: 6, regard: 1.6, avant: 2, fov: 54, vite: 3 }, dt); son(0.05, 0.1, 0.1); if (I.a && T > 0.4 || T > 2.5) { va('plonge'); sfx.jump(); B.quack(); } return; }
        if (ph === 'plonge') { const k = clamp(T / 1.7, 0, 1); q.g.position.y = q.haut - monteT(k) * 7; q.g.rotation.x = 0.25 * Math.sin(k * PI); for (let i = 0; i < 4; i++) if (Math.random() < dt * 40) J.P.jette(q.x + (Math.random() - 0.5) * 8, q.y + 1.5, q.z + (Math.random() - 0.5) * 8, 0, 4 + Math.random() * 4, 0, BULLE); assis(q, SIEGE.sousmarin, t); J.camera.suit(v.set(q.x, q.haut, q.z), e.yaw, { dist: 14, haut: 7, regard: 1, avant: 2, fov: 54, vite: 3 }, dt); if (k >= 1 && !e.fondu) { e.fondu = true; J.fondu(() => { if (a && ph === 'plonge') entreTunnel(); }); } return; }
        // le tunnel : un grand tube de verre au fond de l’eau
        e.v = mix(e.v, I.tenu ? 62 : 48, doux(1.5, dt)); e.s += e.v * dt; e.dir = mix(e.dir, I.x, doux(4, dt)); e.dz = mix(e.dz || 0, I.y, doux(4, dt)); e.o -= e.dir * 15 * dt; e.h -= e.dz * 13 * dt; const r = Math.hypot(e.o, e.h); if (r > 9) { e.o *= 9 / r; e.h *= 9 / r; }
        e.c.at(e.s, pt); const [x, z] = lat(pt, e.o), y = TY + ondule(e.s) + e.h; e.x = x; e.y = y; e.z = z; q.g.position.set(x, y, z); q.g.rotation.set(-e.dz * -0.3, pt.a - e.dir * 0.3, e.dir * 0.35); assis(q, SIEGE.sousmarin, t, { regard: 0 }); if (Math.random() < dt * 26) J.P.jette(x - Math.sin(pt.a) * 5, y, z - Math.cos(pt.a) * 5, (Math.random() - 0.5) * 3, 1, (Math.random() - 0.5) * 3, BULLE);
        touche(dt, v.set(x, y + 0.6, z), 3.6, 3.6); J.camera.suit(v.set(mix(pt.x, x, 0.7), TY + ondule(e.s) + e.h * 0.7, mix(pt.z, z, 0.7)), pt.a, { dist: 15, haut: 4, regard: 1, avant: 6, fov: 62, vite: 6 }, dt); son(0.25, 0.25, 0.3); if (e.s > e.c.l - 60) arrive();
      } },
    jeep: { debut(q) { route(q, P.trav[0], 500); J.msg(J.tactile ? 'Guide le 4x4 avec le pouce. Le bouton : sauter !' : '← → : guider. ↑ : accélérer. Espace : sauter !', 5); }, maj(dt, t, I, q) { roule(dt, t, I, q, SIEGE.jeep); } },
    tracteur: { debut(q) { route(q, P.trav[1], 390); J.msg(J.tactile ? 'Guide le tracteur avec le pouce. Le bouton : sauter !' : '← → : guider. ↑ : accélérer. Espace : sauter !', 5); }, maj(dt, t, I, q) { roule(dt, t, I, q, SIEGE.tracteur); } },
    classe: {
      debut() { faisSalle(); salle.visible = true; e.x = 0; e.z = SALLE.p - 3; e.yaw = PI; e.cx = 2.4; e.cz = SALLE.p - 3.4; e.cy = PI; e.ph = 0; ph = 'classe'; J.msg('Va jusqu’à la porte bleue du tableau !', 4); G.grass.group.visible = false; },
      maj(dt, t, I) {
        T += dt; e.no = Math.max(0, (e.no || 0) - dt); const S = SALLE, avance = clamp(-I.y, -1, 1), tact = J.tactile && Math.hypot(I.x, I.y) > 0.2, g = tact ? (I.y > 0.55 ? -1 : Math.max(avance, 0.6)) : avance; e.yaw -= I.x * 2.6 * dt; e.v = mix(e.v, g * (g < 0 ? 4 : 8.5), doux(6, dt)); e.x += Math.sin(e.yaw) * e.v * dt; e.z += Math.cos(e.yaw) * e.v * dt; const pousse = (o, c = 1.1) => { for (const [i, j] of S.tables) { const dx = e[o] - i, k = o === 'x' ? 'z' : 'cz', dz = e[k] - j, px = 1.5 + c - Math.abs(dx), pz = 1.75 + c - Math.abs(dz); if (px > 0 && pz > 0) { if (px < pz) e[o] += Math.sign(dx) * px; else e[k] += Math.sign(dz) * pz; } } }; pousse('x'); e.x = clamp(e.x, -S.l + 1.6, S.l - 1.6); e.z = clamp(e.z, -S.p + 2.1, S.p - 1.2); if (Math.abs(e.x) > S.l - 3 && e.z < -4) e.x = Math.sign(e.x) * (S.l - 3);
        { const bx = e.x + (e.x > 0 ? -2.3 : 2.3), bz = Math.min(S.p - 1.3, e.z - 0.4), dx = bx - e.cx, dz = bz - e.cz, d = Math.hypot(dx, dz); e.cv = d > 0.6 ? Math.min(9, d * 3.4) : 0; if (e.cv) { e.cx += dx / d * e.cv * dt; e.cz += dz / d * e.cv * dt; e.cy += ecart(Math.atan2(dx, dz) - e.cy) * doux(8, dt); } pousse('cx', 0.9); e.cz = clamp(e.cz, -S.p + 1.9, S.p - 1.2); }
        const marche = (d, x, z, ry, vit, k) => { met(d, S.x + x, S.y + Math.abs(Math.sin(k)) * 0.12 * Math.min(1, Math.abs(vit)), S.z + z, ry); posture(d, { hanche: 0.12, genou: 0.2, penche: Math.sin(k) * 0.06 }, t); const am = Math.min(0.75, Math.abs(vit) * 0.1); d.legs.forEach((L, i) => { const s = Math.sin(k + (i ? PI : 0)) * am; L.hip.rotation.x -= s; L.knee.rotation.x += Math.max(0, -s) * 1.4; }); }; e.ph += e.v * dt * 1.7; e.pc = (e.pc || 0) + e.cv * dt * 1.7; marche(B, e.x, e.z, e.yaw, e.v, e.ph); marche(C, e.cx, e.cz, e.cy, e.cv, e.pc); S.gl.rotation.y = Math.sin(t * 0.9) * 0.4; S.gl.position.y = 4.1 + Math.sin(t * 1.7) * 0.2;
        J.camera.suit(v.set(S.x + e.x, S.y, S.z + e.z), e.yaw, { dist: 9.5, haut: 4.4, regard: 2.4, avant: 3, fov: 58, vite: 5 }, dt); son(); if (Math.abs(e.x) < 2.9 && e.z < -S.p + 3.2 && e.no <= 0) { e.no = 1.5; e.z = -S.p + 5; e.v = 0; sfx.open(); carte('etude'); }
      } },
  };
  const ETAPES = [[0.09, 'Tu quittes la ville !'], [0.36, 'Là-bas, des collines et leurs bois.'], [0.68, 'Regarde, la Seine !'], [0.86, 'À l’horizon, les tours de la Défense.'], [0.95, 'Le bureau est là. On se pose !']];
  // devant le bureau : une vraie piste ronde, ses lampes et le panneau du jeu
  function pisteBureau(V) {
    if (V.piste) return; const { x, y, z, r, a: ap } = V.fin, g = V.piste = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ap; V.G.add(g);
    const c = document.createElement('canvas'); c.width = c.height = 1024; const k = c.getContext('2d'); k.fillStyle = '#b9b2a4'; k.fillRect(0, 0, 1024, 1024); for (let i = 0; i < 32; i++) for (let j = 0; j < 32; j++) { const n = 172 + ((i * 7 + j * 13 + i * j) % 9) * 4; k.fillStyle = `rgb(${n + 8},${n + 2},${n - 8})`; k.fillRect(i * 32 + 1, j * 32 + 1, 30, 30); }
    k.fillStyle = '#3d4654'; k.beginPath(); k.arc(512, 512, 270, 0, 7); k.fill(); k.lineWidth = 18; k.strokeStyle = '#ffffff'; k.beginPath(); k.arc(512, 512, 236, 0, 7); k.stroke(); k.strokeStyle = '#ffd23f'; k.beginPath(); k.arc(512, 512, 272, 0, 7); k.stroke(); k.fillStyle = '#ffffff'; k.fillRect(420, 400, 44, 224); k.fillRect(560, 400, 44, 224); k.fillRect(420, 490, 184, 44);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; const dalle = new THREE.Mesh(new THREE.CircleGeometry(r, 56).rotateX(-PI / 2).rotateY(PI), new THREE.MeshStandardMaterial({ map: t, roughness: 0.9 })), bord = new THREE.Mesh(new THREE.CylinderGeometry(r, r + 1.5, 7, 56, 1, true), new THREE.MeshStandardMaterial({ color: 0x9a9488, roughness: 0.95 })); bord.position.y = -3.5; dalle.receiveShadow = true; g.add(dalle, bord);
    const lampe = new THREE.InstancedMesh(new THREE.SphereGeometry(0.34, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffe08a }), 20), M = new THREE.Matrix4(); for (let i = 0; i < 20; i++) lampe.setMatrixAt(i, M.makeTranslation(Math.sin(i / 20 * PI * 2) * r * 0.57, 0.3, Math.cos(i / 20 * PI * 2) * r * 0.57)); g.add(lampe);
    place('affiche', g, 0, 0, r * 0.68, { ry: PI, s: 1.3 }); const m = affiche(DEPARTS.drone); m.position.set(0, 5.92, r * 0.68 - 0.23); m.rotation.y = PI; m.scale.setScalar(1.3); g.add(m); g.traverse((o) => { o.userData.seul = true; });
  }
  const touche = (dt, p, r, h) => { E.maj(dt, [p], r, (s) => gagne(s, 14)); void h; };
  const solVol = (x, z) => (vol?.G.visible && z > W.sol.lz ? vol.at(x, z) : W.y(x, z));
  function vaisseau(dt, t, I, q, k) {
    const m = k.k || 1; avance(dt, e.c.l, k.n, k.pas ?? 1); e.dir = mix(e.dir, clamp(I.x, -1, 1), doux(k.lent * 1.6, dt)); e.dz = mix(e.dz || 0, clamp(I.y, -1, 1), doux(k.lent * 1.6, dt)); e.o = clamp(e.o - e.dir * 30 * m * dt, -k.large, k.large); e.h = clamp(e.h - e.dz * 22 * m * dt, -k.haut * 0.25, k.haut * 0.75); e.c.at(e.s, pt);
    const [x, z] = lat(pt, e.o), sol = vol?.G.visible && z > W.sol.lz ? vol.at(x, z) : W.sol.at(x, z); e.sol = mix(e.sol ?? sol, sol, doux(e.v > 300 ? 1.6 : 3, dt)); const f = clamp(e.s / 200, 0, 1), y = Math.max(e.sol + (q.haut - q.y) + k.base(e.s) + e.h * f, sol + Math.min(26, k.base(e.s)) + (q.haut - q.y)); e.x = x; e.z = z; e.y = k.reste < 60 ? mix(sol + 0.4, y, clamp(k.reste / 60, 0, 1)) : y;
    e.yaw += ecart(pt.a - e.yaw) * doux(e.s < 60 ? 0.7 : 2 + e.v * 0.006, dt); q.g.position.set(x, e.y + (k.reste < 20 ? 0 : Math.sin(t * 1.3) * 0.25), z); q.g.rotation.set(e.dz * -0.14 + Math.min(0.2, e.v * 0.001), e.yaw - e.dir * 0.22, e.dir * 0.22); assis(q, k.siege, t, { bec: k.rapide ? 0.3 : 0 });
    if (k.rapide && Math.random() < dt * 40) J.P.jette(x + Math.sin(pt.a) * 14 + (Math.random() - 0.5) * 18, e.y + (Math.random() - 0.4) * 10, z + Math.cos(pt.a) * 14 + (Math.random() - 0.5) * 18, 0, 0, 0, { vie: 0.35, taille: 0.3, croit: 0, g: 0, c: [1, 1, 1], a: 0.5 });
    E.maj(dt, [v.set(x, e.y + 2, z)], 4 + Math.max(4, e.v * dt * 1.2) + (m > 1.2 ? 9 : 3), (s) => gagne(s, 14)); J.camera.suit(v.set(x, e.y, z), e.yaw, { ...k.cam, fov: 56 + Math.min(16, e.v * 0.045), vite: 3, colle: 90, sol: solVol }, dt); if (e.v > 60) { J.camera.saute = false; } son(clamp(e.v / 260, 0.08, 1), k.bruit, clamp(e.v / 300, 0, 1));
  }
  // ---------- 4x4 et tracteur : sur la vraie route, jusqu’à une grande arche ----------
  let porte = null;
  function route(q, sens, long) {
    let i0 = 0, bd = 1e9; W.trav.forEach((p, i) => { const d = Math.hypot(p.x - q.x, p.z - q.z); if (d < bd) { bd = d; i0 = i; } }); const L = [[q.x, q.z]], p0 = W.trav[i0]; for (let i = i0 + sens * 6, l = 0, p = p0; l < long && W.trav[i]; i += sens) { const r = W.trav[i]; l += Math.hypot(r.x - p.x, r.z - p.z); p = r; if (L.length === 1 || Math.hypot(r.x - L[L.length - 1][0], r.z - L[L.length - 1][1]) > 12) L.push([r.x + Math.cos(r.a) * 0, r.z]); }
    const c = e.c = chemin(L, 400), S = []; for (let s = 34, i = 0; s < c.l - 60; s += i % 5 === 4 ? 24 : 8, i++) { c.at(s, pt); const saut = i % 15 === 7, [x, z] = lat(pt, Math.sin(i * 0.5) * 2.3); S.push({ x, z, y: W.y(x, z) + (saut ? 4.2 : 1.6), h: 2.4, t: 0.85 }); } E.pose(S); e.yaw = q.ry; e.y = q.haut; va('roule');
    if (!porte) { porte = place('arche', scene, 0, -99, 0, { mats: { carros: peinture(0x3f9b4f) } }); porte.traverse((o) => { o.userData.seul = true; }); } if (porte.af) porte.remove(porte.af); porte.af = affiche(vise); porte.af.position.set(0, 9.2, -1.35); porte.af.rotation.y = PI; porte.af.scale.setScalar(0.9); porte.add(porte.af); c.at(c.l - 26, pt); porte.position.set(pt.x, W.y(pt.x, pt.z), pt.z); porte.rotation.y = pt.a; porte.scale.setScalar(0.8); porte.visible = true;
  }
  function roule(dt, t, I, q, siege) {
    const fini = avance(dt, e.c.l - 24, 1, I.y > 0.4 ? 0.75 : I.y < -0.3 || I.tenu ? 1.2 : 1); e.dir = mix(e.dir, I.x, doux(6, dt)); e.o = clamp(e.o - e.dir * 6.5 * dt * clamp(e.v / 14, 0, 1), -3, 3); e.c.at(e.s, pt); const [x, z] = lat(pt, e.o), s = Math.sin(e.yaw), k = Math.cos(e.yaw), H = (a2, b2) => W.y(x + s * a2 + k * b2, z + k * a2 - s * b2), sol = (H(2.2, 0) + H(-2.2, 0)) / 2; e.yaw += ecart(pt.a - e.dir * 0.2 - e.yaw) * doux(6, dt);
    if (I.a && !(e.vy > 0) && (e.saut || 0) <= 0) { e.vy = 11; e.saut = 0.01; sfx.jump(); } if (e.saut > 0) { e.vy -= 24 * dt; e.saut += e.vy * dt; if (e.saut <= 0) { e.saut = 0; e.vy = 0; J.P.boum(x, sol + 0.3, z, 12, { ...BRUME, c: [0.7, 0.62, 0.5] }, 4); sfx.move(); } } e.x = x; e.z = z; e.y = sol + (e.saut || 0); e.rx = mix(e.rx || 0, Math.atan2(H(-2.2, 0) - H(2.2, 0), 4.4), doux(10, dt)); e.rz = mix(e.rz || 0, Math.atan2(H(0, 1.5) - H(0, -1.5), 3), doux(10, dt));
    q.g.position.set(x, e.y, z); q.g.rotation.set(e.rx - (e.vy || 0) * 0.012, e.yaw, e.rz - e.dir * 0.03); e.rou = (e.rou || 0) + e.v * dt; q.roues.forEach((r) => { r.rotation.x = e.rou / r.r; r.rotation.y = r.av ? -e.dir * 0.4 : 0; }); assis(q, siege, t, { hanche: 1.42, genou: 0.7, penche: e.dir * 0.1 }); if (Math.random() < dt * 12) J.P.jette(x - s * 3, e.y + 0.4, z - k * 3, 0, 1, 0, { ...BRUME, c: [0.75, 0.7, 0.62] });
    E.maj(dt, [v.set(x, e.y + 1.4, z)], 2.5, (p) => gagne(p)); J.camera.suit(v.set(x, sol + (e.saut || 0) * 0.5, z), pt.a, { dist: 14, haut: 6, regard: 2.4, avant: 5, fov: 56, vite: 4 }, dt); son(0.12, 0.45, clamp(e.v / 45, 0, 1)); if (fini) arrive();
  }
  // ---------- tunnel de la mer ----------
  let tunnel = null; const TY = 1400, ondule = (s) => Math.sin(s * 0.012) * 14 * clamp(s / 80, 0, 1);
  function entreTunnel() {
    const q = N.sousmarin, L = []; for (let i = 0; i <= 11; i++) L.push([q.x + Math.sin(i * 0.8) * 60, q.z + i * 58]); e.c = chemin(L, 300); if (!tunnel) {
      tunnel = new THREE.Group(); scene.add(tunnel); const P2 = []; for (let i = 0; i <= 90; i++) { const s = e.c.l * i / 90; e.c.at(s, pt); P2.push(new V3(pt.x, TY + ondule(s), pt.z)); } const cu = new THREE.CatmullRomCurve3(P2), m = new THREE.ShaderMaterial({ side: THREE.BackSide, uniforms: { t: U.uTime }, vertexShader: 'varying vec2 u; varying vec3 p; varying float d; void main(){ u = uv; p = position; vec4 q = modelViewMatrix * vec4(position, 1.); d = -q.z; gl_Position = projectionMatrix * q; }', fragmentShader: 'varying vec2 u; varying vec3 p; varying float d; uniform float t; float ca(vec2 q){ float v = 1.; mat2 m = mat2(-.67,-.74,.74,-.67) * 1.35; for (int i = 0; i < 3; i++) { q = m * q + vec2(t * .21, -t * .17); v = min(v, length(.5 - fract(q))); } return pow(v * 1.55, 5.) * 6.; } void main(){ float h = .5 + .5 * sin(u.y * 6.2832); vec3 c = mix(vec3(.01, .11, .27), vec3(.05, .55, .72), h); c += vec3(.35, .75, .8) * ca(vec2(u.x * 150., u.y * 12.)) * (.15 + .5 * h); float r = abs(fract(u.x * 26.) - .5); c = mix(c, vec3(.95, .82, .4), smoothstep(.022, .012, r)); float f = 1. - exp(-max(0., d - 30.) * .011); gl_FragColor = vec4(mix(c, vec3(.03, .32, .5), f), 1.); }' });
      const o = new THREE.Mesh(new THREE.TubeGeometry(cu, 200, 15, 28), m); o.userData.seul = true; o.frustumCulled = false; tunnel.add(o); const K2 = [0xff7a4d, 0xffd23f, 0xff8fc0, 0x7fe0c0]; // poissons derrière la vitre
      const corps = new THREE.SphereGeometry(1, 10, 7).scale(0.35, 0.7, 1.2), queue = new THREE.ConeGeometry(0.6, 0.9, 4).rotateX(PI / 2).scale(0.25, 1, 1).translate(0, 0, -1.5); tunnel.p = []; for (let i = 0; i < 34; i++) { const g = new THREE.Group(), mt = new THREE.MeshStandardMaterial({ color: K2[i % 4], roughness: 0.5, emissive: K2[i % 4], emissiveIntensity: 0.25 }); g.add(new THREE.Mesh(corps, mt), new THREE.Mesh(queue, mt)); g.userData = { s: 60 + i * 19, a: i * 2.4, r: 8 + (i * 5 % 5), v: 4 + (i % 4) * 3 }; tunnel.add(g); tunnel.p.push(g); }
    } tunnel.visible = true; const S = []; for (let s = 50, i = 0; s < e.c.l - 80; s += i % 6 === 5 ? 24 : 9, i++) { e.c.at(s, pt); const an = i * 0.33, [x, z] = lat(pt, Math.cos(an) * 6); S.push({ x, z, y: TY + ondule(s) + Math.sin(an) * 5.5, h: 3, t: 1.1 }); } E.pose(S); e.s = 12; e.v = 20; e.o = e.h = 0; e.dir = e.dz = 0; va('tunnel'); J.camera.saute = true; J.camera.dy = J.camera.dp = 0; G.grass.group.visible = false; U.uFogCol.value.set(0x0b567f); J.msg(J.tactile ? 'Attrape les étoiles !' : 'Flèches : nager. Espace : plus vite !', 3); }

  return {
    A, N, lieux: [], monte, prepare, arrete: range, get actif() { return !!a; }, get cur() { return a; }, get etat() { return { ph, T, e, pts, vol }; },
    // retour d’un autre jeu par le bouton « précédent »
    revient() { if (a) descend(); },
    maj(dt, t, I) { if (I.remet && ph !== 'parti') { const c = a.type === 'classe'; descend(c ? '' : 'Retour au Carrefour'); return; } T += a.type === 'classe' ? 0 : dt; const q = N[a.type]; if (ph === 'parti') { J.camera.suit(v.set(e.x, e.y, e.z).add(a.type === 'classe' ? w.set(0, 0, 0) : w.set(0, a.type === 'fusee' ? 8 : 0, 0)), J.camera.cy, { dist: J.camera.dc / J.camera.zoom, haut: 9, fov: 58, sol: solVol }, dt); son(); return; } TOURS[a.type].maj(dt, t, I, q); if (a) J.moi = a.type === 'classe' ? { x: K.x, z: K.z, yaw: J.camera.ya ?? 0 } : { x: e.x, z: e.z, yaw: J.camera.ya ?? 0 }; },
    decor(dt, t) {
      const c = G.camera.position, d = Math.hypot(c.x - P.G.x, c.z - P.G.z); gros.visible = true; for (const o of gros.children) o.visible = o === (a && N[a.type]?.g) || Math.hypot(c.x - o.position.x, c.z - o.position.z) < 900; if (!(a?.type === 'drone')) for (const o of N.drone.hel) o.rotation.y = t * 2; if (d < 900) { const b = N.sousmarin; if (a?.type !== 'sousmarin') b.g.position.y = b.haut + Math.sin(t * 1.4) * 0.1; if (a?.type !== 'dirigeable') { N.dirigeable.g.position.y = N.dirigeable.haut + 0.25 + Math.sin(t * 0.8) * 0.2; N.dirigeable.g.rotation.z = Math.sin(t * 0.6) * 0.015; } if (a?.type !== 'ballon') N.ballon.g.rotation.z = Math.sin(t * 0.7) * 0.02; }
      SALLE.livre.rotation.y = K.a + Math.sin(t * 0.8) * 0.5; SALLE.livre.position.y = SALLE.ly + Math.sin(t * 1.6) * 0.3; if (porte) porte.visible = a?.type === 'jeep' || a?.type === 'tracteur'; if (tunnel?.visible) for (const g of tunnel.p) { const u = g.userData, s = (u.s + t * u.v) % 640; e?.c?.at && e.c.at(s, pt); const [x, z] = lat(pt, Math.cos(u.a) * u.r * 1.3); g.position.set(x, TY + ondule(s) + Math.sin(u.a + t * 0.3) * u.r, z); g.rotation.y = pt.a + Math.sin(t * 5 + u.a) * 0.2; }
    },
  };
}
