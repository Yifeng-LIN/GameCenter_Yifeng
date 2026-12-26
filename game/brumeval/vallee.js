// La vie de la vallée, hors des aventures : les souris à attraper, les chats noirs à chasser, les amis qui suivent et la maison.
import * as THREE from 'three';
import { mergeGeometries } from '../lib/addons/utils/BufferGeometryUtils.js';
import { Chat, planche, cerfVolant } from './chat.js';
import { CAMP, CARREFOURS, TERRIERS, REPAIRES, MAISON } from './monde.js';
import { clamp, mix, doux, ecart, confetti } from '../vacances/effets.js';

const TAU = Math.PI * 2, C = (h) => new THREE.Color(h), hasard = (a, b) => a + Math.random() * (b - a);
const AMIS = { noisette: ['Noisette', 0x64a844, 'Merci ! Je cours vite, tu vas voir.'], biscuit: ['Biscuit', 0x3d8fd1, 'Libre ! Je viens avec toi, et j’ai faim.'], perle: ['Perle', 0xe0574a, 'Tu m’as sauvée ! À nous les souris.'], abricot: ['Abricot', 0x8c5fb0, 'Les chats noirs ne me font plus peur.'], flanelle: ['Flanelle', 0xf2b632, 'Tu es fort ! Je te suis partout.'] };
const PALIERS = [[10, 'une guirlande de lampions'], [25, 'des coussins'], [50, 'un arbre à griffes'], [90, 'un bassin à poissons'], [150, 'une souris en or']];

const lisse = (color, o = {}) => { const m = new THREE.MeshStandardMaterial({ color, roughness: 0.85, ...o }); m.defines = { NO_FADE: 1 }; return m; };
const toile = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
const lutin = (map, l, h) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map, transparent: true, depthWrite: false, fog: false })); s.scale.set(l, h, 1); s.renderOrder = 9; s.userData.seul = true; return s; };
// une pastille ronde : la tête d’un chat noir, une souris, une maison
const pastille = (fond, dessin) => toile(128, 128, (g) => { g.beginPath(); g.arc(64, 64, 58, 0, 7); g.fillStyle = fond; g.fill(); g.lineWidth = 8; g.strokeStyle = '#fff'; g.stroke(); if (typeof dessin === 'string') { g.font = '68px "Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(dessin, 64, 70); } else dessin(g); });
const teteNoire = (g) => { g.fillStyle = '#1c1a24'; g.beginPath(); g.ellipse(64, 72, 33, 28, 0, 0, 7); g.fill(); for (const s of [-1, 1]) { g.beginPath(); g.moveTo(64 + s * 32, 70); g.lineTo(64 + s * 30, 28); g.lineTo(64 + s * 6, 48); g.fill(); } g.fillStyle = '#ff5a3c'; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(64 + s * 5, 72); g.lineTo(64 + s * 23, 60); g.lineTo(64 + s * 20, 77); g.fill(); } };

function formeSouris() {
  const L = [], met = (g, c) => { const n = g.index ? g.toNonIndexed() : g; n.deleteAttribute('uv'); const k = C(c), a = new Float32Array(n.attributes.position.count * 3); for (let i = 0; i < a.length; i += 3) k.toArray(a, i); n.setAttribute('color', new THREE.BufferAttribute(a, 3)); L.push(n); };
  met(new THREE.SphereGeometry(1, 14, 10).scale(0.23, 0.22, 0.36).translate(0, 0.22, -0.05), 0xffffff); met(new THREE.SphereGeometry(1, 12, 9).scale(0.15, 0.145, 0.21).translate(0, 0.25, 0.32), 0xffffff); met(new THREE.SphereGeometry(0.035, 6, 5).translate(0, 0.24, 0.53), 0xe88a94);
  for (const s of [-1, 1]) { met(new THREE.SphereGeometry(1, 10, 8).scale(0.12, 0.13, 0.035).translate(s * 0.14, 0.42, 0.2), 0xffffff); met(new THREE.SphereGeometry(1, 8, 6).scale(0.08, 0.09, 0.03).translate(s * 0.14, 0.42, 0.225), 0xf0a4a8); met(new THREE.SphereGeometry(0.033, 7, 6).translate(s * 0.085, 0.3, 0.46), 0x14121a); for (const z of [-0.18, 0.16]) met(new THREE.SphereGeometry(1, 6, 5).scale(0.05, 0.04, 0.08).translate(s * 0.13, 0.03, z), 0xf0a4a8); }
  met(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0, 0.18, -0.36], [0.06, 0.08, -0.58], [-0.05, 0.08, -0.8], [0.04, 0.16, -1]].map((p) => new THREE.Vector3(...p))), 12, 0.022, 5), 0xe88a94); return mergeGeometries(L);
}

export function vallee({ G, S, J, sauve, garde, habille, sfx, confirme }) {
  const { W, scene, camera } = G, gr = new THREE.Group(); scene.add(gr); let t = 0, libre = false;
  sauve.sac ??= 0; sauve.reserve ??= 0; sauve.jour ??= 1; sauve.amis ??= []; sauve.suite ??= [];
  const sol = (x, z, y) => Math.max(-0.4, W.sol(x, z, y)), pente = (x, z) => Math.hypot(W.y(x + 2, z) - W.y(x - 2, z), W.y(x, z + 2) - W.y(x, z - 2)) / 4;
  // l’endroit dégagé le plus proche : ni eau, ni arbre, ni pente raide
  const place = (x, z, r) => { for (let i = 0; i < 260; i++) { const a = i * 2.4, d = Math.sqrt(i) * 2.2, X = x + Math.sin(a) * d, Z = z + Math.cos(a) * d; if (W.y(X, Z) > 1 && pente(X, Z) < 0.3 && ![0, 1, 2, 3, 4, 5].some((k) => W.mur(X + Math.sin(k) * r * 0.7, Z + Math.cos(k) * r * 0.7, r * 0.45, W.y(X, Z)))) return [X, Z]; } return [x, z]; };
  const M = (g, m, x, y, z, dans = gr) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; o.userData.seul = true; dans.add(o); return o; };
  const bois = lisse(0x8a6242), boisN = lisse(0x4a3a34), terre = lisse(0x7c6044), noir = new THREE.MeshBasicMaterial({ color: 0x120e10 }), violet = lisse(0x5d3f7c, { side: 2 }), paille = lisse(0xd9b566), mousse = lisse(0x7c9a4e);
  const IC = { souris: pastille('#8fd16a', '🐭'), noir: pastille('#ffb0a0', teteNoire), maison: pastille('#8fc8ff', '🏠') };

  // ---------- les souris ----------
  const TER = TERRIERS.map(([x, z, nom]) => { const [X, Z] = place(x, z, 3); const y = W.y(X, Z), g = new THREE.Group(); g.position.set(X, y, Z); g.rotation.y = Math.atan2(-X, 40 - Z); gr.add(g); M(new THREE.SphereGeometry(1, 20, 12).scale(1.9, 1.15, 1.7), terre, 0, -0.1, 0, g); M(new THREE.SphereGeometry(1, 20, 12).scale(1.75, 0.7, 1.6), mousse, 0, 0.42, -0.2, g); M(new THREE.CircleGeometry(0.52, 20), noir, 0, 0.45, 1.68, g).rotation.x = -0.25; M(new THREE.TorusGeometry(0.54, 0.09, 8, 20), bois, 0, 0.45, 1.68, g).rotation.x = -0.25; const s = lutin(IC.souris, 3, 3); s.position.set(X, y + 7, Z); gr.add(s); return { x: X, z: Z, y, nom, s }; });
  const NB = 5, MAX = TER.length * NB + 1 + 24, im = new THREE.InstancedMesh(formeSouris(), lisse(0xffffff, { vertexColors: true }), MAX), TEINTES = [0xb8aea4, 0x9b7e66, 0xd8cbb8, 0x8b8a90].map(C); im.castShadow = true; im.frustumCulled = false; scene.add(im);
  const souris = []; for (let i = 0; i < MAX; i++) { const o = { i, t: 0, a: Math.random() * TAU, v: 0, x: 0, y: 0, z: 0, peur: 0, souffle: 5, attend: 0, vif: false }; souris.push(o); if (i === 0) o.or = true; else if (i <= TER.length * NB) o.ter = TER[(i - 1) % TER.length]; else o.temp = true; im.setColorAt(i, o.or ? C(0xffc62e) : TEINTES[i % 4]); }
  const pose = (o, x, z, d) => { for (let k = 0; k < 9; k++) { const a = Math.random() * TAU, r = d * (0.3 + Math.random() * 0.7); o.x = x + Math.sin(a) * r; o.z = z + Math.cos(a) * r; if (W.y(o.x, o.z) > 0.4 && !W.mur(o.x, o.z, 0.5, W.y(o.x, o.z))) break; } o.y = sol(o.x, o.z); o.vif = true; o.souffle = 5; o.peur = 0; };
  for (const o of souris) if (o.ter) pose(o, o.ter.x, o.ter.z, 9); { const q = TER[Math.random() * TER.length | 0]; pose(souris[0], q.x, q.z, 14); }
  const eclate = (x, z, n) => { for (const o of souris) if (o.temp && !o.vif && n-- > 0) { pose(o, x, z, 3); o.a = Math.random() * TAU; o.peur = 1.5; o.dure = 60; } };
  let compte = 0; function attrape(o, par) {
    o.vif = false; o.attend = o.or ? 70 : 22; const n = o.or ? 5 : 1; sauve.sac += n; compte++; sfx.star(compte % 9); J.P.boum(o.x, o.y + 0.5, o.z, o.or ? 26 : 12, J.OR, 6); J.msg(o.or ? `La souris dorée ! 🐭 ${sauve.sac}` : `${par ? par + ' en a attrapé une ! ' : ''}🐭 ${sauve.sac}`, 1.5); garde(); if (!sauve.dit1 && sauve.sac >= 5) { sauve.dit1 = 1; J.msg('Rapporte tes souris à la maison, au camp : elle grandira !', 4); }
  }
  const mat = new THREE.Matrix4(), q4 = new THREE.Quaternion(), eu = new THREE.Euler(), ech = new THREE.Vector3(), pp = new THREE.Vector3();
  function majSouris(dt) {
    const vit = [8.5, 11.5, 14.5][S.niv]; for (const o of souris) {
      if (!o.vif) { if (!o.temp && (o.attend -= dt) < 0) { const q = o.or ? TER[Math.random() * TER.length | 0] : o.ter; if (Math.hypot(q.x - S.x, q.z - S.z) > (o.or ? 60 : 5)) o.or ? pose(o, q.x, q.z, 14) : (pose(o, q.x, q.z, 2.5), o.peur = 0.6); } im.setMatrixAt(o.i, mat.makeScale(0, 0, 0)); continue; }
      const dx = o.x - S.x, dz = o.z - S.z, d = Math.hypot(dx, dz); if (o.temp && (o.dure -= dt) < 0 && d > 30) { o.vif = false; continue; }
      if (d < 95) {
        const bas = Math.abs(o.y - S.y) < 3, vu = libre && bas && d < (S.v > 14 ? 15 : S.v > 3 ? 11 : 5); if (vu) { if (o.peur <= 0) J.P.boum(o.x, o.y + 0.9, o.z, 2, J.OR, 2); o.peur = 1.3; } o.t += dt; let cible;
        if (o.peur > 0) { o.peur -= dt; o.souffle = Math.max(0, o.souffle - dt); const las = o.souffle <= 0; cible = las ? vit * 0.42 : vit * (o.or ? 1.2 : 1); if (las && o.peur <= 0) o.souffle = 3; o.a += ecart(Math.atan2(dx, dz) + Math.sin(t * 3.1 + o.i * 1.7) * 0.95 - o.a) * doux(7, dt); }
        else { o.souffle = Math.min(5, o.souffle + dt); const k = (t * 0.35 + o.i * 0.37) % 1; cible = k < 0.4 ? 2.6 : 0; const h = o.ter; if (k < 0.05) o.a += hasard(-1, 1) * 0.6; if (h && Math.hypot(h.x - o.x, h.z - o.z) > 15) o.a += ecart(Math.atan2(h.x - o.x, h.z - o.z) - o.a) * doux(2, dt); }
        o.v = mix(o.v, cible, doux(8, dt)); const nx = o.x + Math.sin(o.a) * o.v * dt, nz = o.z + Math.cos(o.a) * o.v * dt, ax = o.x + Math.sin(o.a) * 1.6, az = o.z + Math.cos(o.a) * 1.6;
        if (W.y(ax, az) < 0.35 || Math.hypot(ax, az) > 372 || pente(ax, az) > 1.1) o.a += dt * 9; else { o.x = nx; o.z = nz; W.pousse(o, o.y, 0.35); } o.y = sol(o.x, o.z, o.y);
        if (libre && d < (S.patte > 0 ? 4.4 : 2.5) && Math.abs(o.y - S.y) < 2.6) { attrape(o); im.setMatrixAt(o.i, mat.makeScale(0, 0, 0)); continue; }
        for (const f of suite) if (libre && t > f.prise && Math.hypot(f.x - o.x, f.z - o.z) < 2) { f.prise = t + 9; attrape(o, f.nom); break; } if (!o.vif) { im.setMatrixAt(o.i, mat.makeScale(0, 0, 0)); continue; }
      }
      const saut = Math.abs(Math.sin(o.t * 13)) * clamp(o.v / 9, 0, 1), s = o.or ? 1.9 : 1.55; im.setMatrixAt(o.i, mat.compose(pp.set(o.x, o.y + saut * 0.32, o.z), q4.setFromEuler(eu.set(-saut * 0.25 + (o.v < 0.4 ? -0.28 - Math.sin(t * 9 + o.i) * 0.05 : 0), o.a, 0, 'YXZ')), ech.setScalar(s)));
    } im.instanceMatrix.needsUpdate = true;
  }

  // ---------- les cœurs au-dessus des têtes ----------
  const COEURS = new Map(), coeurs = (n, max, ic = '❤️') => { const k = ic + n + '/' + max; if (!COEURS.has(k)) COEURS.set(k, toile(max * 40, 40, (g) => { g.font = '30px "Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; for (let i = 0; i < max; i++) { g.globalAlpha = i < n ? 1 : 0.35; g.fillText(i < n ? ic : '🤍', i * 40 + 20, 23); } })); return COEURS.get(k); };
  const barre = (o, n, max, ic, k = 0.62) => { o.material.map = coeurs(Math.max(0, n), max, ic); o.scale.set(max * k, k, 1); }, alerte = toile(64, 96, (g) => { g.font = '900 92px system-ui,sans-serif'; g.textAlign = 'center'; g.lineWidth = 12; g.strokeStyle = '#fff'; g.strokeText('!', 32, 80); g.fillStyle = '#e8402a'; g.fillText('!', 32, 80); }), etoiles = toile(192, 64, (g) => { g.font = '44px "Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",sans-serif'; g.fillText('💫💫', 34, 48); });
  const HE = { pv: 5, inv: 0, bande: lutin(coeurs(5, 5), 3, 0.6), montre: 0 }; gr.add(HE.bande); HE.bande.material.depthTest = false; const pvMax = () => 5 + Math.min(3, niveauMaison());

  // ---------- les repaires et leurs chats noirs ----------
  const REP = REPAIRES.map((d) => {
    const [x, z] = place(d.x, d.z, 6), y = W.y(x, z), g = new THREE.Group(); g.position.set(x, y, z); gr.add(g); const ici = (X, Z) => W.y(x + X, z + Z) - y;
    for (let i = 0; i < 7; i++) { const a = i / 7 * TAU, X = Math.sin(a) * 9.5, Z = Math.cos(a) * 9.5, h = ici(X, Z), p = M(new THREE.ConeGeometry(0.28, 4.4, 7), boisN, X, h + 1.8, Z, g); p.rotation.set(Math.cos(a) * 0.22, 0, -Math.sin(a) * 0.22); if (i % 2) M(new THREE.PlaneGeometry(0.9, 1.3), violet, X * 0.97, h + 2.4, Z * 0.97 + 0.3, g).rotation.y = a; }
    const cage = new THREE.Group(); cage.position.set(-3, ici(-3, -3), -3); g.add(cage); for (const Y of [0.12, 3]) M(new THREE.CylinderGeometry(1.85, 1.85, 0.2, 18), bois, 0, Y, 0, cage); const porte = new THREE.Group(); cage.add(porte); for (let i = 0; i < 14; i++) { const a = i / 14 * TAU; M(new THREE.CylinderGeometry(0.075, 0.075, 2.9, 6), bois, Math.sin(a) * 1.7, 1.55, Math.cos(a) * 1.7, Math.cos(a) > 0.4 ? porte : cage); }
    const panier = M(new THREE.CylinderGeometry(1.25, 0.95, 1.3, 18, 1, true), lisse(0xc89a55, { side: 2 }), 3.2, ici(3.2, -2.6) + 0.65, -2.6, g); M(new THREE.TorusGeometry(1.25, 0.12, 8, 22).rotateX(Math.PI / 2), bois, 0, 0.65, 0, panier); const tas = M(new THREE.SphereGeometry(1.1, 14, 8).scale(1, 0.4, 1), paille, 0, 0.45, 0, panier); void tas;
    W.disque(x - 3, z - 3, 1.9, y + 3.1); W.disque(x + 3.2, z - 2.6, 1.3, y + 1.3); const s = lutin(IC.noir, 3.6, 3.6); s.position.set(x, y + 9, z); gr.add(s);
    const R = { ...d, x, z, y, s, porte, gagne: false, tour: 1.5, captif: null, n: d.chats.length };
    R.mechants = d.chats.map(([nom, pv, chef], i) => { const c = new Chat(scene, 'noiraud', chef ? 0x7a2230 : 0x5d3f7c, { couches: 3, s: chef ? 2.25 : 1.6 }), b = lutin(coeurs(pv, pv), 1, 1), m = lutin(alerte, 0.9, 1.35); gr.add(b, m); return { c, b, m, nom, max: pv, pv, chef: !!chef, i, x: x + Math.sin(i * 2 + 1) * 4, z: z + Math.cos(i * 2 + 1) * 4, y, a: i, v: 0, st: 'garde', t: 0, R }; });
    return R;
  }), tous = REP.flatMap((r) => r.mechants);
  let assaut = null, combat = null;
  const proche = () => { let m = null, d0 = 28; for (const b of tous) { if (b.st === 'fuite' || b.st === 'parti') continue; const d = Math.hypot(b.x - S.x, b.z - S.z) - (b.st === 'sonne' ? 3 : 0); if (d < d0 && Math.abs(b.y - S.y) < 14) { d0 = d; m = b; } } return m; };
  const va = (b, x, z, v, dt) => { const a = Math.atan2(x - b.x, z - b.z), d = Math.hypot(x - b.x, z - b.z), w = Math.min(v, d * 4); b.a += ecart(a - b.a) * doux(9, dt); b.v = mix(b.v, w, doux(8, dt)); if (d > 0.3) { const nx = b.x + (x - b.x) / d * b.v * dt, nz = b.z + (z - b.z) / d * b.v * dt; if (W.y(nx, nz) > -0.4) { b.x = nx; b.z = nz; } } W.pousse(b, b.y, 0.7); };
  function touche(b, force = 1, par) {
    if (b.pv <= 0) return; if (b.abri > 0 && b.st !== 'sonne') { if (!par) { sfx.close(); J.P.boum(b.x, b.y + 1.4, b.z, 4, { vie: 0.35, taille: 0.5, croit: 1, g: 0, c: [0.8, 0.85, 1], a: 0.7 }, 4); if (!sauve.dit3) { sauve.dit3 = 1; J.msg('Il se protège ! Guette le « ! », esquive, puis tape.', 3); } } return; } if (S.niv === 2 && !par && b.st === 'guet' && Math.random() < 0.15) { J.msg('Paré ! Attends qu’il rate son bond.', 1.3); sfx.close(); return; }
    b.pv -= b.st === 'sonne' ? force * 2 : force; const a = Math.atan2(b.x - S.x, b.z - S.z); b.x += Math.sin(a) * 2.2; b.z += Math.cos(a) * 2.2; b.recul = 0.3; if (b.st !== 'sonne') { b.abri = [0.9, 1.3, 1.6][S.niv]; b.R.tour = Math.min(b.R.tour, 0.5); } J.note(Math.max(0, b.max - b.pv)); sfx.land(0.7); J.P.boum(b.x, b.y + 1.4, b.z, 14, { vie: 0.5, taille: 0.8, croit: 1.6, g: 0, c: [1, 0.95, 0.75], a: 0.8 }, 8);
    if (b.st === 'guet' || b.st === 'vise' || b.st === 'garde') { b.st = 'guet'; b.t = 0; } if (b.pv <= 0) { b.st = 'fuite'; b.t = 0; sfx.quack(0.6); if (b.R.mechants.every((m) => m.pv <= 0)) gagne(b.R); else J.msg(`${b.nom} s’enfuit !`, 1.6); }
  }
  function gagne(R) {
    R.gagne = true; R.porte.visible = false; combat = null; sfx.win(); J.gros('Gagné !'); for (let i = 0; i < 40; i++) J.P.boum(R.x, R.y + 4, R.z, 1, confetti(i), 10); eclate(R.x + 3, R.z + 2, R.n * 4 + 4); HE.pv = pvMax();
    if (R.captif) { const id = R.ami, A = AMIS[id]; R.captif.root.visible = false; scene.remove(R.captif.root); R.captif = null; if (!sauve.amis.includes(id)) sauve.amis.push(id); rejoint(id, R.x - 3, R.z + 1); setTimeout(() => J.msg(`${A[0]} : « ${A[2]} »`, 4), 1500); } else J.msg('Le panier s’ouvre : plein de souris !', 3); garde();
  }
  function frappe() { // le bouton : de loin on bondit dessus, de près on donne un coup de patte
    const b = proche(); if (!b || S.patte > 0.25) return; const d = Math.hypot(b.x - S.x, b.z - S.z); if (S.planche) S.bascule(); combat = b.R; S.patte = 1; sfx.move(); if (d < 5.2) touche(b); else if (!assaut) { assaut = { b, t: 0 }; S.mode = 'air'; S.bond = 1; S.y += 0.3; S.vy = clamp(d / 38, 0.2, 0.7) * 14 + 2; sfx.jump(); }
  }
  function majAssaut(dt) { if (!assaut) return; const { b } = assaut, dx = b.x - S.x, dz = b.z - S.z, d = Math.hypot(dx, dz); assaut.t += dt; S.vx = dx / (d || 1) * 38; S.vz = dz / (d || 1) * 38; if (d < 3.6) { S.vx *= 0.1; S.vz *= 0.1; S.patte = 1; touche(b); assaut = null; } else if (assaut.t > 1 || b.pv <= 0) { S.vx *= 0.3; S.vz *= 0.3; assaut = null; } }
  function aie(b) {
    if (HE.inv > 0) return; HE.inv = 1.3; HE.pv--; HE.montre = 4; sfx.bad(); const a = Math.atan2(S.x - b.x, S.z - b.z); S.vx = Math.sin(a) * 16; S.vz = Math.cos(a) * 16; S.vy = 6; S.y += 0.2; S.mode = 'air'; S.bond = 1; J.P.boum(S.x, S.y + 1.5, S.z, 10, { vie: 0.5, taille: 0.7, croit: 1.4, g: 0, c: [1, 0.7, 0.6], a: 0.7 }, 7);
    if (HE.pv <= 0) { const p = Math.min(3, sauve.sac); sauve.sac -= p; calme(); J.fondu(() => { rentre(); HE.pv = pvMax(); J.msg(p ? `Ouille ! Les chats noirs ont pris ${p} souris. Repose-toi et retente !` : 'Ouille ! Repose-toi à la maison et retente !', 4.5); garde(); }); }
  }
  const calme = () => { assaut = combat = null; for (const b of tous) if (b.pv > 0) { b.st = 'garde'; b.pv = b.max; } };
  function majNoirs(dt) {
    HE.inv = Math.max(0, HE.inv - dt); let lutte = null; for (const R of REP) {
      const dR = Math.hypot(R.x - S.x, R.z - S.z); R.s.visible = !R.gagne && libre && dR > 14 && dR < 190; if (dR > 130) { for (const b of R.mechants) b.c.root.visible = b.b.visible = b.m.visible = false; if (R.captif) R.captif.root.visible = false; continue; }
      if (!R.gagne && R.ami && !sauve.amis.includes(R.ami) && !R.captif) { R.captif = new Chat(scene, R.ami, null, { couches: 3, s: 1.35 }); R.captif.root.position.set(R.x - 3, W.y(R.x - 3, R.z - 3) + 0.25, R.z - 3); } if (R.captif) { R.captif.root.visible = dR < 90; R.captif.root.rotation.y = Math.atan2(S.x - R.x + 3, S.z - R.z + 3); R.captif.maj(dt, { mode: 'assis', v: 0 }); }
      const ouvert = libre && !R.gagne && dR < 42 && Math.abs(S.y - R.y) < 16; R.tour -= dt; const vise = R.mechants.some((b) => b.st === 'vise' || b.st === 'bond');
      for (const b of R.mechants) {
        const dx = S.x - b.x, dz = S.z - b.z, d = Math.hypot(dx, dz), A = Math.atan2(dx, dz); let mode = 'sol', patte = 0, h = 0; b.t += dt; b.recul = Math.max(0, (b.recul || 0) - dt); b.abri = Math.max(0, (b.abri || 0) - dt);
        if (b.st === 'parti') { b.c.root.visible = b.b.visible = b.m.visible = false; continue; }
        if (b.st === 'fuite') { const f = A + Math.PI; va(b, b.x + Math.sin(f) * 9, b.z + Math.cos(f) * 9, 25, dt); if (b.t > 2.4) { b.st = 'parti'; J.P.boum(b.x, b.y + 1, b.z, 16, { vie: 0.9, taille: 1.2, croit: 1.8, g: -1, c: [0.45, 0.4, 0.55], a: 0.5 }, 5); } }
        else if (!ouvert) { if (b.st !== 'garde') { b.st = 'garde'; b.pv = b.max; } const k = t * 0.12 + b.i * 2.1, loin = Math.sin(t * 0.3 + b.i * 2) > 0.2; if (loin) va(b, R.x + Math.sin(k) * 5.5, R.z + 2 + Math.cos(k) * 4.5, 3.4, dt); else { b.v = 0; mode = 'assis'; } }
        else if (b.st === 'garde') { b.a += ecart(A - b.a) * doux(5, dt); b.v = 0; if (d < 21) { b.st = 'guet'; b.t = 0; combat ||= R; sfx.quack(0.5); J.msg(`${b.nom} : « ${['Dégage, c’est chez nous !', 'Les souris sont à nous !', 'Pfff… Tu n’oseras pas !'][b.i % 3]} »`, 2.2); R.tour = 1.6; } }
        else if (b.st === 'guet') { const o = S.a + 0.75 * Math.sin(t * 0.7 + b.i * 2.4) + [0, -0.75, 0.75][b.i % 3], r = 7 + b.i * 1.5; /* toujours devant le joueur */ va(b, S.x + Math.sin(o) * r, S.z + Math.cos(o) * r, b.recul ? 3 : [8, 10.5, 13][S.niv], dt); b.a += ecart(A - b.a) * doux(12, dt); if (!vise && R.tour < 0 && d < 13 && HE.inv <= 0 && !assaut) { b.st = 'vise'; b.t = 0; R.tour = [3.4, 2.5, 2][S.niv]; } }
        else if (b.st === 'vise') { b.v = 0; b.a += ecart(A - b.a) * doux(12, dt); h = -0.22; if (b.t > [1, 0.75, 0.52][S.niv]) { b.st = 'bond'; b.t = 0; const l = Math.min(d, 12); b.de = [b.x, b.z]; b.vers = [b.x + dx / (d || 1) * l, b.z + dz / (d || 1) * l]; sfx.jump(); } }
        else if (b.st === 'bond') { const k = Math.min(1, b.t / 0.42); b.x = mix(b.de[0], b.vers[0], k); b.z = mix(b.de[1], b.vers[1], k); W.pousse(b, b.y, 0.7); mode = 'air'; h = Math.sin(k * Math.PI) * 1.8; patte = 1; if (k > 0.55 && d < 2.7 && S.y - b.y < 1.9 && !assaut && S.mode !== 'vol') { aie(b); b.st = 'guet'; b.t = 0; } else if (k >= 1) { b.st = 'sonne'; b.t = 0; if (!sauve.dit2) { sauve.dit2 = 1; J.msg('Raté ! Il est sonné : tape maintenant, ça compte double.', 3); } } }
        else if (b.st === 'sonne') { b.v = 0; h = -0.15; if (b.t > [2.4, 1.8, 1.3][S.niv]) { b.st = 'guet'; b.t = 0; } }
        b.y = mix(b.y, sol(b.x, b.z, b.y + 1), doux(16, dt)); const o = b.c.root; o.visible = d < 110; o.position.set(b.x, b.y + h * b.c.root.scale.x, b.z); o.rotation.y = b.a; b.c.maj(dt, { mode, v: b.v, vy: mode === 'air' ? 6 : 0, patte }); const haut = b.y + (b.chef ? 4.6 : 3.5), act = ouvert && b.pv > 0 && b.st !== 'garde'; b.b.visible = act; if (act) { lutte = R; barre(b.b, b.pv, b.max, '💜', 0.48); b.b.position.set(b.x, haut, b.z); } b.m.visible = act && (b.st === 'vise' || b.st === 'sonne'); if (b.m.visible) { const s = b.st === 'sonne'; b.m.material.map = s ? etoiles : alerte; b.m.scale.set(s ? 2.4 : 0.9, s ? 0.8 : 1.35, 1); b.m.position.set(b.x, haut + 1.1, b.z); }
      }
    }
    combat = lutte || assaut?.b.R || null; if (combat) HE.montre = 3; else { HE.montre -= dt; if ((HE.soin = (HE.soin || 0) + dt) > 3) { HE.soin = 0; HE.pv = Math.min(pvMax(), HE.pv + 1); } } HE.bande.visible = libre && HE.montre > 0; if (HE.bande.visible) { barre(HE.bande, HE.pv, pvMax()); HE.bande.position.set(S.x, S.y + 3.5, S.z); }
  }

  // ---------- les amis : trois au plus suivent le héros, les autres restent à la maison ----------
  const suite = [], maisonnee = []; let fil = [], lon = 0;
  const ami = (id, x, z) => { const [nom, coul] = AMIS[id], c = new Chat(scene, id, coul, { couches: 3, s: 1.42 }); return { id, nom, c, x, z, y: sol(x, z), a: 0, v: 0, prise: 0, coup: 3 + Math.random() * 4, patte: 0, pl: planche(scene, 0xf4efe4, coul), cv: cerfVolant(scene, coul, 0xfff1cf) }; };
  const enleve = (f) => scene.remove(f.c.root, f.pl, f.cv), note = () => { sauve.suite = suite.map((f) => f.id); garde(); };
  function rejoint(id, x, z) { const i = maisonnee.findIndex((f) => f.id === id), f = i >= 0 ? maisonnee.splice(i, 1)[0] : ami(id, x, z); suite.push(f); if (suite.length > 3) range(suite.shift()); note(); }
  function range(f) { f.pl.visible = f.cv.visible = false; maisonnee.push(f); maisonnee.forEach((q, i) => { const a = MAI.a + 0.9 + i * 0.75; q.x = MAI.x + Math.sin(a) * 8.5; q.z = MAI.z + Math.cos(a) * 8.5; q.y = sol(q.x, q.z); }); }
  function majAmis(dt) {
    const d0 = fil[0]; if (!d0 || Math.hypot(d0.x - S.x, d0.z - S.z) > 0.5 || d0.m !== S.mode && S.mode !== 'air') { const l = d0 ? Math.hypot(d0.x - S.x, d0.z - S.z) : 0; if (l > 25) { fil = []; suite.forEach((f, i) => { f.x = S.x - Math.sin(S.a + (i - 1) * 0.6) * 5; f.z = S.z - Math.cos(S.a + (i - 1) * 0.6) * 5; f.y = sol(f.x, f.z, S.y + 1); }); } else lon += l; fil.unshift({ x: S.x, y: S.y, z: S.z, a: S.a, m: S.mode, pl: S.planche, tour: S.tour, vy: S.vy, l: lon }); if (fil.length > 90) fil.length = 90; }
    suite.forEach((f, i) => {
      const b = combat && (assaut?.b || proche()); let e, x, y, z; f.patte = Math.max(0, f.patte - dt * 3);
      if (b && S.mode !== 'vol') { const o = t * 0.5 + i * 2.1; x = b.x + Math.sin(o) * 5; z = b.z + Math.cos(o) * 5; y = null; e = { m: 'sol', tour: 0, vy: 0 }; if ((f.coup -= dt) < 0 && Math.hypot(f.x - b.x, f.z - b.z) < 7) { f.coup = 6 + Math.random() * 3; f.patte = 1; touche(b, 1, f); } }
      else { const but = lon - [1.2, 2.6, 0.2][i]; let k = fil.findIndex((p) => p.l <= but); if (k < 0) k = fil.length - 1; e = fil[k]; const l = [3.2, -4.4, 5.8][i] * (e.m === 'vol' ? 2.6 : e.pl ? 1.5 : 1); x = e.x + Math.cos(e.a) * l; z = e.z - Math.sin(e.a) * l; y = e.m === 'sol' && !e.pl ? null : e.y; if (y === null && Math.abs(sol(x, z, e.y + 0.8) - e.y) > 2.2) { x = e.x; z = e.z; } if (y === null) y = Math.max(sol(x, z, e.y + 0.8), -0.55); }
      const d = Math.hypot(x - f.x, z - f.z), vm = e.pl ? 60 : e.m === 'vol' ? 45 : 32, p = Math.min(d, vm * dt, d * doux(9, dt) + 0.02), ax = f.x, az = f.z; if (d > 0.05) { f.x += (x - f.x) / d * p; f.z += (z - f.z) / d * p; } if (d > 55) { f.x = x; f.z = z; f.y = y ?? sol(x, z); } y ??= sol(f.x, f.z, f.y + 1); f.y = mix(f.y, y, doux(12, dt)); if (e.m === 'sol' && !e.pl) W.pousse(f, f.y, 0.6);
      const v = Math.hypot(f.x - ax, f.z - az) / Math.max(dt, 1e-3); f.v = mix(f.v, Math.min(v, 45), doux(8, dt)); const reg = b ? Math.atan2(b.x - f.x, b.z - f.z) : f.v > 0.8 ? Math.atan2(x - f.x, z - f.z) : f.a; f.a += ecart(reg - f.a) * doux(9, dt); const m = e.m === 'nage' && W.y(f.x, f.z) > -0.5 ? 'sol' : e.m === 'air' && S.mode === 'sol' && f.v < 1 ? 'sol' : e.m;
      habille([f.c, f.pl, f.cv], { x: f.x, y: f.y, z: f.z, a: f.a, v: f.v > 0.6 ? f.v : 0, vy: e.vy, m, pl: e.pl, tour: e.tour }, dt, f.patte);
    });
    for (const f of maisonnee) { const d = Math.hypot(f.x - S.x, f.z - S.z); f.c.root.visible = d < 80; if (d > 80) continue; f.c.root.position.set(f.x, f.y, f.z); f.a += ecart((d < 16 ? Math.atan2(S.x - f.x, S.z - f.z) : MAI.a) - f.a) * doux(3, dt); f.c.root.rotation.set(0, f.a, 0); f.c.maj(dt, { mode: 'assis', v: 0 }); }
  }

  // ---------- la maison ----------
  const niveauMaison = () => PALIERS.filter(([n]) => sauve.reserve >= n).length;
  const MAI = (() => {
    const [x, z] = place(MAISON[0], MAISON[1], 8), y = W.y(x, z), a = Math.atan2(CAMP.x + 32 - x, CAMP.z + 4 - z), g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = a; gr.add(g); const mur = lisse(0xa9825c), toitM = lisse(0x6f9350), clair = lisse(0xffd98a, { emissive: 0xffb545, emissiveIntensity: 1.6 });
    M(new THREE.CylinderGeometry(3.5, 4.1, 4.6, 26, 3), mur, 0, 1.6, 0, g); for (let i = 0; i < 13; i++) { const b = i / 13 * TAU + 0.24; if (Math.cos(b) > 0.88) continue; M(new THREE.CylinderGeometry(0.3, 0.55, 4.4, 8), bois, Math.sin(b) * 3.75, 1.4, Math.cos(b) * 3.75, g); }
    M(new THREE.SphereGeometry(5.1, 30, 12, 0, TAU, 0, Math.PI / 2).scale(1, 0.72, 1), toitM, 0, 3.6, 0, g); M(new THREE.TorusGeometry(5, 0.35, 10, 34).rotateX(Math.PI / 2), mousse, 0, 3.6, 0, g); for (const s of [-1, 1]) M(new THREE.ConeGeometry(1.15, 2.5, 18), toitM, s * 2.3, 7, 0.4, g).rotation.z = -s * 0.3; // deux oreilles sur le toit
    M(new THREE.CircleGeometry(1.35, 28), noir, 0, 1.45, 4, g); M(new THREE.TorusGeometry(1.4, 0.2, 10, 28), bois, 0, 1.45, 3.98, g); for (const s of [-1, 1]) { const f = M(new THREE.CircleGeometry(0.5, 20), clair, s * 2.35, 2.35, 3.05, g); f.rotation.y = s * 0.66; } for (let i = 0; i < 4; i++) M(new THREE.CylinderGeometry(0.75, 0.85, 0.16, 12), lisse(0xa9a59b), (i % 2 ? 0.35 : -0.35), W.y(x + Math.sin(a) * (5.2 + i * 1.7), z + Math.cos(a) * (5.2 + i * 1.7)) - y + 0.04, 5.2 + i * 1.7, g);
    W.disque(x, z, 4.5, y + 30); const deco = PALIERS.map(() => { const d = new THREE.Group(); g.add(d); return d; }), h = (X, Z) => W.y(x + X * Math.cos(a) + Z * Math.sin(a), z - X * Math.sin(a) + Z * Math.cos(a)) - y, TB = [0xe9573f, 0xf6b93b, 0x3aa6a0, 0x6b6fc4, 0xf4efe2];
    for (const s of [-1, 1]) M(new THREE.CylinderGeometry(0.12, 0.16, 5, 8), bois, s * 6, h(s * 6, 6) + 2.3, 6, deco[0]); for (let i = 0; i < 11; i++) { const u = i / 10; M(new THREE.SphereGeometry(0.27, 12, 10), lisse(TB[i % 5], { emissive: TB[i % 5], emissiveIntensity: 0.9 }), -6 + u * 12, mix(h(-6, 6), h(6, 6), u) + 4.7 - Math.sin(u * Math.PI) * 1.1, 6, deco[0]); }
    [[-3.6, 6.4], [3.4, 6.8], [-5, 8.6]].forEach(([X, Z], i) => M(new THREE.SphereGeometry(1, 18, 12).scale(1.15, 0.38, 1.15), lisse(TB[i]), X, h(X, Z) + 0.28, Z, deco[1])); { const X = 7.5, Z = 2.5, y0 = h(X, Z); M(new THREE.CylinderGeometry(0.42, 0.42, 4.6, 14), paille, X, y0 + 2.2, Z, deco[2]); for (const [Y, r] of [[0.1, 1.3], [2.5, 1.1], [4.5, 1.35]]) M(new THREE.CylinderGeometry(r, r, 0.26, 20), lisse(0x3d8fd1), X + (Y === 2.5 ? 0.7 : 0), y0 + Y, Z, deco[2]); }
    { const X = -7.6, Z = 2.6, y0 = h(X, Z); M(new THREE.TorusGeometry(1.9, 0.38, 10, 26).rotateX(Math.PI / 2), lisse(0xa9a59b), X, y0 + 0.15, Z, deco[3]); M(new THREE.CircleGeometry(1.8, 26).rotateX(-Math.PI / 2), lisse(0x43c9c4, { roughness: 0.1 }), X, y0 + 0.26, Z, deco[3]); deco[3].poissons = [0, 1, 2].map((i) => M(new THREE.SphereGeometry(1, 10, 8).scale(0.14, 0.09, 0.34), lisse(0xff8a3c), X, y0 + 0.31, Z, deco[3])); deco[3].c = [X, Z]; }
    { const o = new THREE.Mesh(formeSouris(), lisse(0xffc62e, { metalness: 0.6, roughness: 0.3, emissive: 0xffa400, emissiveIntensity: 0.25 })); o.scale.setScalar(2.4); o.position.set(0, 7.2, 0.2); o.castShadow = true; o.userData.seul = true; deco[4].add(o); }
    const s = lutin(IC.maison, 3.4, 3.4); s.position.set(x, y + 12, z); gr.add(s); return { x, z, y, a, deco, s, px: x + Math.sin(a) * 7.5, pz: z + Math.cos(a) * 7.5 };
  })(); const decore = () => { const n = niveauMaison(); MAI.deco.forEach((d, i) => { d.visible = i < n; }); }; decore(); HE.pv = pvMax();
  const rentre = () => S.pose(MAI.px, MAI.pz, MAI.a + Math.PI);
  function depose() { const av = niveauMaison(), n = sauve.sac; sauve.reserve += n; sauve.sac = 0; decore(); sfx.good(); J.P.boum(S.x, S.y + 2, S.z, 24, J.OR, 7); const ap = niveauMaison(); if (ap > av) { sfx.win(); J.gros('La maison grandit !'); for (let i = 0; i < 40; i++) J.P.boum(MAI.x, MAI.y + 8, MAI.z, 1, confetti(i), 10); J.msg(`Nouveau : ${PALIERS[ap - 1][1]}${ap <= 3 ? ', et un cœur de plus' : ''} !`, 4.5); } else { const p = PALIERS[ap]; J.msg(p ? `${n} souris au garde-manger. Encore ${p[0] - sauve.reserve} pour ${p[1]} !` : `Garde-manger : ${sauve.reserve} souris !`, 3.5); } garde(); }
  function dors() { J.fondu(() => { sauve.jour++; HE.pv = pvMax(); for (const R of REP) { R.gagne = false; R.porte.visible = true; for (const b of R.mechants) { b.pv = b.max; b.st = 'garde'; b.x = R.x + Math.sin(b.i * 2 + 1) * 4; b.z = R.z + Math.cos(b.i * 2 + 1) * 4; } } for (const o of souris) if (!o.vif && !o.temp) o.attend = 0; rentre(); S.a = MAI.a; S.pose(MAI.px, MAI.pz, MAI.a); J.msg(`Jour ${sauve.jour}. Bien dormi ! Les chats noirs sont revenus rôder…`, 4); garde(); }); }
  sauve.suite.filter((id) => AMIS[id]).slice(0, 3).forEach((id) => suite.push(ami(id, S.x, S.z))); sauve.amis.filter((id) => AMIS[id] && !sauve.suite.includes(id)).forEach((id) => range(ami(id, MAI.x, MAI.z)));

  // ---------- les panneaux aux carrefours ----------
  for (const [cx, cz, ...dirs] of CARREFOURS) { const [x, z] = place(cx, cz, 1.2), y = W.y(x, z); M(new THREE.CylinderGeometry(0.15, 0.19, 4.2, 8), bois, x, y + 1.9, z); W.disque(x, z, 0.3, y + 4); dirs.forEach(([vx, vz, txt], i) => { const pan = (fin) => new THREE.MeshStandardMaterial({ roughness: 0.9, map: toile(512, 112, (g, w, h) => { g.fillStyle = '#a87c50'; g.fillRect(0, 0, w, h); g.fillStyle = '#c99c6a'; g.fillRect(6, 6, w - 12, h - 12); g.fillStyle = '#3a2618'; g.font = '900 50px "Nunito","Segoe UI","Segoe UI Emoji","Noto Color Emoji",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(fin ? `${txt} ➤` : txt, w / 2, h / 2 + 3); if (!fin) { g.save(); g.translate(30, h / 2); g.scale(-1, 1); g.fillText('➤', 0, 3); g.restore(); } }) }), a = Math.atan2(-(vz - z), vx - x), o = M(new THREE.BoxGeometry(3.6, 0.78, 0.12), [bois, bois, bois, bois, pan(true), pan(false)], x + Math.cos(a) * 1.3, y + 3.5 - i * 0.95, z - Math.sin(a) * 1.3); o.rotation.y = a; }); }

  // ---------- les petites flèches autour du chat : tout ce qu’on peut faire près d’ici ----------
  const fl = new THREE.Shape([[0, 1], [0.62, 0.1], [0.24, 0.1], [0.24, -0.5], [-0.24, -0.5], [-0.24, 0.1], [-0.62, 0.1]].map((p) => new THREE.Vector2(...p))), geoF = new THREE.ShapeGeometry(fl).rotateX(Math.PI / 2), idees = [['souris', 0x6cc24a], ['noir', 0xe8543a], ['maison', 0x4a9ff0]].map(([k, c]) => { const g = new THREE.Group(), f = new THREE.Mesh(geoF, new THREE.MeshBasicMaterial({ color: c, side: 2, transparent: true, opacity: 0.92, depthWrite: false })), s = lutin(IC[k], 0.95, 0.95); f.renderOrder = 8; f.userData.seul = true; f.material.fog = false; s.position.set(0, 0.75, -0.1); g.add(f, s); gr.add(g); g.visible = false; return { k, g }; });
  const plusPres = (L, f) => { let m = null, d0 = 1e9; for (const q of L) { if (f && !f(q)) continue; const d = Math.hypot(q.x - S.x, q.z - S.z); if (d < d0) { d0 = d; m = q; } } return m && { x: m.x, z: m.z, d: d0 }; }; let tI = 0;
  function majIdees(dt) {
    if ((tI -= dt) < 0) { tI = 0.4; for (const o of idees) o.but = o.k === 'souris' ? plusPres(souris, (q) => q.vif) : o.k === 'noir' ? plusPres(REP, (r) => !r.gagne) : sauve.sac >= 5 ? { x: MAI.px, z: MAI.pz, d: Math.hypot(MAI.px - S.x, MAI.pz - S.z) } : null; }
    for (const o of idees) { const b = o.but; o.g.visible = libre && !!b && !combat && S.mode !== 'vol' && b.d > (o.k === 'noir' ? 24 : 9); if (!o.g.visible) continue; const a = Math.atan2(b.x - S.x, b.z - S.z), X = S.x + Math.sin(a) * 4.4, Z = S.z + Math.cos(a) * 4.4; o.g.position.set(X, Math.max(S.y, W.y(X, Z)) + 0.3 + Math.sin(t * 4) * 0.06, Z); o.g.rotation.y = a; }
    for (const q of TER) { const d = Math.hypot(q.x - S.x, q.z - S.z); q.s.visible = libre && d > 18 && d < 150; } { const d = Math.hypot(MAI.x - S.x, MAI.z - S.z); MAI.s.visible = libre && d > 24 && d < 220; }
  }
  void camera; void confirme;
  return {
    REP, TER, MAI, HE, souris, suite, maisonnee, tous, PALIERS, niveauMaison, frappe, eclate, depose, dors, get combat() { return combat; }, amisN: () => sauve.amis.length,
    maj(dt, etat) { t += dt; const l = etat === 'libre'; if (libre && !l && etat === 'jeu') calme(); libre = l; if (l) majAssaut(dt); majSouris(dt); majNoirs(dt); majAmis(dt); majIdees(dt); const d = MAI.deco[3]; if (d.visible) d.poissons.forEach((p, i) => { const a = t * 0.7 + i * 2.1; p.position.x = d.c[0] + Math.sin(a) * (0.8 + i * 0.25); p.position.z = d.c[1] + Math.cos(a) * (0.8 + i * 0.25); p.rotation.y = a + Math.PI / 2; }); },
    // ce que fait la touche d’action ici, ou null
    action() { if (S.mode === 'vol') return null; const b = proche(); if (b) return { ic: '🐾', txt: Math.hypot(b.x - S.x, b.z - S.z) < 5.2 ? `Coup de patte à ${b.nom} !` : `Bondir sur ${b.nom} !`, fait: frappe }; if (S.mode !== 'sol') return null; if (Math.hypot(MAI.px - S.x, MAI.pz - S.z) < 6) return sauve.sac ? { ic: '🏠', txt: `Ranger ${sauve.sac} souris`, fait: depose } : { ic: '💤', txt: 'Dormir jusqu’à demain', fait: dors }; const f = maisonnee.find((q) => Math.hypot(q.x - S.x, q.z - S.z) < 4.5); if (f) return { ic: '🐈', txt: `Viens avec moi, ${f.nom} !`, fait: () => { rejoint(f.id); sfx.good(); J.msg(`${f.nom} : « En route ! »`, 2); } }; return null; },
    lieux: () => [{ x: MAI.px, z: MAI.pz, ic: '🏠', nom: 'La maison' }, ...REP.map((r) => ({ x: r.x, z: r.z, ic: '😾', nom: r.ami ? `Le repaire ${/^[AEIOU]/.test(r.chats[0][0]) ? 'd’' : 'de '}${r.chats[0][0]}` : 'Le Grand Minuit', fait: r.gagne })), ...TER.map((q) => ({ x: q.x, z: q.z, ic: '🐭', nom: `Le terrier ${q.nom}` }))],
  };
}
