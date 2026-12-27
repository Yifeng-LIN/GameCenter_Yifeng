// Les six lanternes de Brumeval : une aventure pour chacune.
import { IS_TOUCH } from '../js/touch.js';
import * as THREE from 'three';
import { CAMP, ARCHE, MOULIN, PONTON } from './monde.js';
import { clamp, mix } from '../vacances/effets.js';

const V3 = THREE.Vector3, TAU = Math.PI * 2;
const VITE = IS_TOUCH ? 'Pousse le pouce droit tout en haut' : 'Garde Maj';
export const M = [
  { id: 'racines', ic: '🐾', nom: 'La Course des racines', dit: `Traverse tous les cercles avant la fin du temps. ${VITE} pour courir vite !`, dep: [-182, 56, 2.6], t: 'course', sais: 'Quand il court vite, un chat a ses quatre pattes en l’air à chaque foulée. Il peut dépasser 40 km/h, mais pas longtemps.' },
  { id: 'toits', ic: '🔔', nom: 'Les Toits engloutis', dit: 'Saute de toit en toit et fais sonner la cloche. Appuie deux fois sur sauter pour un grand bond.', dep: [-20, 170, Math.PI], t: 'toits', sais: 'De vrais villages ont disparu sous l’eau quand on a construit un barrage. Parfois, seul le clocher dépasse encore du lac.' },
  { id: 'glisse', ic: '🛹', nom: 'Le Tour du lac', dit: `Suis les cercles sur l’eau en jet-planche. ${VITE} pour le turbo !`, dep: [-46, 170, Math.PI], t: 'glisse', sais: 'La jet-planche avance parce que ses réacteurs poussent l’air vers l’arrière. L’air la pousse alors vers l’avant : action et réaction.' },
  { id: 'ombres', ic: '🌫️', nom: 'Les Ombres de brume', dit: 'Les ombres veulent éteindre la lanterne du camp. Fonce dessus, ou donne un coup de patte !', dep: [-196, 32, 0.6], t: 'ombres', sais: 'La brume est faite de gouttes d’eau minuscules. Quand le soleil réchauffe l’air, elles s’évaporent et la brume disparaît.' },
  { id: 'vol', ic: '🪁', nom: 'Le Vol du cerf-volant', dit: 'Traverse les anneaux jusqu’au moulin. Avancer : piquer. Reculer : planer.', dep: [60, -276, 0], t: 'vol', sais: 'Le soleil chauffe le sol, l’air chaud monte, et les oiseaux tournent dedans pour gagner de la hauteur sans battre des ailes.' },
  { id: 'grande', ic: '🏮', nom: 'La Grande Traversée', dit: 'Porte la flamme du moulin jusqu’au camp. À toi de choisir : pattes, planche ou cerf-volant !', dep: [236, 34, -2.0], t: 'grande', sais: 'Avant les téléphones, on allumait des feux de colline en colline pour envoyer un message très loin, très vite.' },
];
export function missions(J, G, S) {
  const { W, scene } = G, gr = new THREE.Group(); scene.add(gr); let en = null; const v = new V3();
  // ---------- cercles à traverser ----------
  const or = new THREE.MeshBasicMaterial({ color: 0xffd23f, transparent: true, opacity: 0.95 }), pale = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.42 }), geo = new THREE.TorusGeometry(1, 0.055, 10, 54), voile = new THREE.CircleGeometry(0.98, 40), vm = new THREE.MeshBasicMaterial({ color: 0xffe9a0, transparent: true, opacity: 0.13, side: 2, depthWrite: false });
  const cercles = (P, r) => P.map((p, i) => { const g = new THREE.Group(), a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)]; g.position.set(p.x, p.y, p.z); g.rotation.y = Math.atan2(b.x - a.x, b.z - a.z); g.scale.setScalar(r); const o = new THREE.Mesh(geo, pale), q = new THREE.Mesh(voile, vm); for (const m of [o, q]) { m.userData.seul = true; g.add(m); } gr.add(g); return { ...p, g, o, r, n: new V3(Math.sin(g.rotation.y), 0, Math.cos(g.rotation.y)) }; });
  const vide = () => { for (const c of gr.children.slice()) gr.remove(c); };
  const sol = (x, z, h = 0) => ({ x, z, y: Math.max(0, W.y(x, z)) + h }), courbe = (L, n) => new THREE.CatmullRomCurve3(L.map((p) => new V3(...p)), false, 'centripetal').getSpacedPoints(n);
  const longueur = (P) => P.reduce((s, p, i) => (i ? s + Math.hypot(p.x - P[i - 1].x, p.y - P[i - 1].y, p.z - P[i - 1].z) : 0), 0);
  const TRACES = {
    course: () => courbe([[-182, 0, 78], [-196, 0, 112], [-232, 0, 128], [-276, 0, 112], [-304, 0, 72], [-314, 0, 20], [-300, 0, -34], [-262, 0, -66], [-216, 0, -62], [-178, 0, -34], [-176, 0, 8], [-190, 0, 34]], 17).map((p) => sol(p.x, p.z, 1.6)),
    glisse: () => courbe([[-46, 0, 140], [-86, 0, 108], [-108, 0, 62], [-104, 0, 10], [-70, 0, -30], [-20, 0, -44], [40, 0, -42], [88, 0, -22], [116, 0, 22], [112, 0, 72], [84, 0, 112], [48, 0, 134], [10, 0, 146]], 20).map((p) => ({ x: p.x, z: p.z, y: 2 })),
    vol: () => courbe([[60, 116, -236], [70, 108, -196], [112, 98, -150], [152, 88, -112], [176, 82, -60], [150, 74, -6], [120, 65, 40], [140, 56, 84], [190, 47, 92], [226, 39, 62], [W.piste.x + 4, 33, W.piste.z + 14]], 14),
    grande: () => courbe([[214, 0, 46], [178, 0, 84], [140, 0, 96], [98, 0, 84], [74, 0, 40], [30, 0, 8], [-24, 0, 8], [-74, 0, 36], [-112, 0, 58], [-150, 0, 62], [-180, 0, 48]], 13).map((p) => sol(p.x, p.z, 2.2)),
  };
  // ---------- les ombres de brume ----------
  const oeil = new THREE.MeshBasicMaterial({ color: 0xd8f4ff }), corpsO = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uT: { value: 0 } }, vertexShader: 'uniform float uT; varying vec3 vN, vV; varying float vY; void main(){ vec3 p = position; vY = p.y; p.x += sin(p.y * 3. + uT * 3.) * .16 * (1.4 - p.y * .4); p.z += cos(p.y * 2.6 + uT * 2.4) * .12; vec4 q = modelViewMatrix * vec4(p, 1.); vN = normalize(normalMatrix * normal); vV = normalize(-q.xyz); gl_Position = projectionMatrix * q; }', fragmentShader: 'varying vec3 vN, vV; varying float vY; void main(){ float f = pow(1. - abs(dot(vN, vV)), 1.6); gl_FragColor = vec4(mix(vec3(.13, .12, .24), vec3(.62, .7, .95), f), (.62 + f * .3) * smoothstep(-.1, .7, vY)); }' });
  const formeO = new THREE.LatheGeometry([[0, 2.3], [0.4, 2.2], [0.78, 1.85], [0.92, 1.4], [0.86, 1], [1.05, 0.55], [1.25, 0.15], [1.3, 0]].map((p) => new THREE.Vector2(...p)).reverse(), 26);
  const ombre = (a, d, vit) => { const g = new THREE.Group(), m = new THREE.Mesh(formeO, corpsO); m.userData.seul = true; m.renderOrder = 4; g.add(m); for (const i of [-1, 1]) { const o = new THREE.Mesh(new THREE.SphereGeometry(0.15, 10, 8).scale(0.8, 1.2, 0.5), oeil); o.position.set(i * 0.3, 1.62, 0.76); o.userData.seul = true; g.add(o); const e = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.6, 8), corpsO); e.position.set(i * 0.42, 2.3, 0); e.rotation.z = -i * 0.35; e.userData.seul = true; g.add(e); } gr.add(g); const f = W.foyer; return { g, x: f.x + Math.sin(a) * d, z: f.z + Math.cos(a) * d, vit, vie: 1, ph: a * 5 }; };

  const medaille = (t, L, v0) => { const o = L / v0; return t < o * [1.5, 1.2, 1][S.niv] ? 3 : t < o * [2.2, 1.7, 1.4][S.niv] ? 2 : 1; };
  function finit(m, plus = {}) { if (!en || en.fini) return; en.fini = true; S.aide = null; J.fini({ m, ...plus }); }
  const API = {
    M, get en() { return en; }, trouve: (id) => M.find((m) => m.id === id),
    lance(m) {
      API.arrete(); en = { m, t: 0, i: 0, k: 0 }; J.temps = 0; J.chrono = true; J.score = J.total = 0; J.but = null; const f = TRACES[m.t];
      if (f) { const P = f(), r = m.t === 'vol' ? [9, 7.5, 6][S.niv] : m.t === 'glisse' ? [6.5, 5.5, 4.6][S.niv] : 4.6; en.C = cercles(P, r); en.L = longueur(P); J.total = P.length; if (m.t === 'glisse') S.planche = true; }
      if (m.t === 'toits') { en.P = [...W.toits, ...W.marches, W.clocher]; en.garde = null; J.total = en.P.length; }
      if (m.t === 'ombres') { en.O = []; en.reste = [9, 14, 20][S.niv]; en.total = en.reste; en.lum = 5; en.dans = 1.5; J.chrono = false; J.total = en.total; }
    },
    arrete() { en = null; S.aide = null; vide(); J.but = null; J.chrono = false; J.jauge(); },
    maj(dt) {
      if (!en || en.fini) return; en.t += dt; const m = en.m;
      if (en.C) {
        const c = en.C[en.i]; en.C.forEach((q, i) => { q.g.visible = i >= en.i && i < en.i + (m.t === 'vol' ? 6 : 4); q.o.material = i === en.i ? or : pale; q.g.scale.setScalar(q.r * (i === en.i ? 1 + Math.sin(en.t * 5) * 0.035 : 1)); });
        v.set(S.x - c.x, S.y + 1.2 - c.y, S.z - c.z); const pr = v.dot(c.n), lat = Math.sqrt(Math.max(0, v.lengthSq() - pr * pr)), passe = Math.abs(pr) < 3.2 && lat < c.r + 1.2 || m.t !== 'vol' && Math.hypot(v.x, v.z) < c.r + 0.8 && Math.abs(v.y) < 9, rate = m.t === 'vol' && pr > 5 && v.length() < 70;
        if (passe || rate) { if (passe) { J.score++; J.note(en.k++); J.P.boum(c.x, c.y, c.z, 14, J.OR, 9); } else en.k = 0; en.i++; if (en.i >= en.C.length) { en.C.forEach((q) => { q.g.visible = false; }); if (m.t === 'vol') { const p = J.score / J.total; finit(p > 0.92 ? 3 : p > 0.6 ? 2 : 1); } else finit(medaille(en.t, en.L, { course: 17, glisse: 34, grande: 17 }[m.t])); return; } }
        if (m.t === 'vol' && en.t > 4 && S.mode !== 'vol' && S.mode !== 'air') { const p = J.score / J.total; if (en.i < 4) { J.msg('On recommence depuis l’Arche !', 2.4); J.refais(m); return; } finit(p > 0.92 ? 3 : p > 0.6 ? 2 : 1); return; }
        const n = en.C[en.i]; J.but = { x: n.x, y: m.t === 'vol' ? n.y : undefined, z: n.z, nom: `${en.i + 1} / ${en.C.length}`, ic: m.ic, r: 2 };
      } else if (m.t === 'toits') {
        const n = en.P[en.i]; S.aide = n; if (S.mode === 'sol' && S.appui) { for (let k = en.P.length - 1; k >= 0; k--) { const q = en.P[k]; if (k === en.i - 1) { if (Math.hypot(S.x - q.x, S.z - q.z) < 7 && Math.abs(S.y - q.y) < 2) { en.garde = q; break; } continue; } if (Math.hypot(S.x - q.x, S.z - q.z) < 7 && Math.abs(S.y - q.y) < 3.4) { en.garde = q; if (k < en.i) { en.i = k + 1; break; } J.score = Math.max(J.score, k + 1); J.note(k); J.P.boum(q.x, S.y + 1, q.z, 10, J.OR, 6); en.i = k + 1; break; } } }
        if (en.i >= en.P.length) { J.cloche(); finit(medaille(en.t, 190, 4.2)); return; }
        if (S.mode === 'nage' && en.garde) { en.mouille = (en.mouille || 0) + dt; if (en.mouille > 0.7) { en.mouille = 0; const q = en.garde, b = en.P[en.i]; S.pose(q.x, q.z, Math.atan2(b.x - q.x, b.z - q.z), q.y + 0.3); J.msg('Plouf ! On repart du dernier toit.', 2); } } J.but = { x: n.x, y: n.y, z: n.z, nom: en.i === en.P.length - 1 ? 'La cloche' : `Saut ${en.i + 1} / ${en.P.length}`, ic: '🔔', r: 2 };
      } else {
        corpsO.uniforms.uT.value = en.t; const f = W.foyer; if ((en.dans -= dt) < 0 && en.reste > 0 && en.O.length < [3, 4, 6][S.niv]) { en.dans = [2.6, 1.9, 1.35][S.niv]; en.reste--; en.O.push(ombre(Math.random() * TAU, 40 + Math.random() * 8, [2.7, 3.5, 4.3][S.niv] * (0.85 + Math.random() * 0.3))); }
        let pres = null, d0 = 1e9; for (const o of en.O.slice()) { const dx = f.x - o.x, dz = f.z - o.z, d = Math.hypot(dx, dz); if (o.vie === 1) { const w = Math.sin(en.t * 1.7 + o.ph) * 0.5; o.x += (dx / d - dz / d * w) * o.vit * dt; o.z += (dz / d + dx / d * w) * o.vit * dt; W.pousse(o, W.y(o.x, o.z), 1); const c = Math.hypot(S.x - o.x, S.z - o.z); if (c < d0) { d0 = c; pres = o; } if (c < 5.6 && S.patte > 0 || c < 3 && (S.v > 13 || S.mode === 'air')) { o.vie = 0.99; J.score++; J.note(J.score % 9); J.P.boum(o.x, S.y + 1.4, o.z, 26, { vie: 0.9, taille: 1.1, croit: 1.6, g: -2, c: [0.72, 0.8, 1], a: 0.7 }, 8); } else if (d < 3.4) { o.vie = 0.99; en.lum--; J.sfx.bad(); J.msg('Une ombre a soufflé sur la lanterne !', 1.6); } } else if ((o.vie -= dt * 3) <= 0) { gr.remove(o.g); en.O.splice(en.O.indexOf(o), 1); continue; } o.g.position.set(o.x, W.y(o.x, o.z) + 0.25 + Math.sin(en.t * 2 + o.ph) * 0.15, o.z); o.g.rotation.y = Math.atan2(dx, dz); o.g.scale.setScalar(1.35 * o.vie); }
        J.jauge('🏮', en.lum / 5); W.foyer.m.scale.setScalar(mix(0.35, 1, clamp(en.lum / 5, 0, 1))); J.but = pres ? { x: pres.x, z: pres.z, nom: 'Une ombre !', ic: '🌫️', r: 1.5 } : null;
        if (en.lum <= 0) { J.msg('La lanterne s’est éteinte. On la rallume et on recommence !', 3); J.refais(m); return; } if (!en.reste && !en.O.length) { W.foyer.m.scale.setScalar(1); finit(en.lum === 5 ? 3 : en.lum >= 3 ? 2 : 1); }
      }
    },
  }; void CAMP; void ARCHE; void MOULIN; void PONTON; return API;
}
