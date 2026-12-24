// Moteur de parcours à plateformes : marcher, sauter (deux fois), se balancer aux lianes, rouler en wagonnet.
// Un parcours s’écrit comme une suite d’éléments posés l’un après l’autre : { n: 'ile', g: 4, y: 1, a: 20, … }
//   g : vide à franchir, y : différence de hauteur, a : virage en degrés. Les écarts restent toujours franchissables.
// Une chute ne punit jamais : une bulle ramène Bleuet, et après trois chutes au même endroit elle le dépose plus loin.
import * as THREE from 'three';
import { pieces, place, material } from '../js/gfx/flora.js';
import { sfx } from '../js/audio.js';
import { rng } from '../js/gfx/shared.js';
import { peinture } from './monde.js';
import { perce, lampe } from './scene.js';
import { posture, POSE, clamp, mix, doux, ecart, confetti, son, NEIGE, ECUME } from './effets.js';

const V3 = THREE.Vector3, v = new V3(), w = new V3(), TAU = Math.PI * 2, PASSE = Math.PI;
const G0 = 38, SAUT = 15.4, SAUT2 = 13.2, VIT = 9.6;
// taille utile de chaque plateforme : r (ronde) ou w × d (demi-largeur, demi-longueur) ; dy : du dessus à l’origine du modèle
export const FORMES = {
  ile: { r: 2.95 }, ilel: { w: 2.1, d: 4.35 }, gateau: { r: 2.9 }, biscuit: { w: 2.2, d: 4.5 }, guimauve: { r: 1.75, dy: 1.2, ressort: 0.72 }, cubelum: { w: 2.2, d: 2.2 }, nuage: { r: 2.3 }, champi: { r: 1.9, dy: 1.9, ressort: 1 },
  dalleroc: { r: 2.65 }, plancherm: { w: 2.1, d: 4.4 }, plateaub: { r: 3.4 }, rondinl: { w: 0.85, d: 4.4 }, nenuphar: { r: 2.15 }, wagonnet: { w: 1.4, d: 1.7 }, radeau: { w: 1.8, d: 2.2, dy: 0.4 },
};
// objets répétés, dessinés ensemble ; .set(i, it) en déplace un (rotation dans l’ordre lacet, tangage, roulis)
export const PERCE = {}; // à donner comme « mats » : l’objet s’efface largement quand il passe entre la caméra et Bleuet
export function lot(nom, parent, items, mats = {}, ombre = true) {
  const g = new THREE.Group(), m = new THREE.Matrix4(), M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(0, 0, 0, 'YXZ'), p = new V3(), s = new V3(); parent.add(g);
  const L = pieces(nom).map((o) => { const im = new THREE.InstancedMesh(o.geo, mats[o.mat] || (mats === PERCE ? perce(material(o.mat)) : material(o.mat)), items.length); im.castShadow = ombre && o.mat !== 'lueur'; im.receiveShadow = true; im.userData.mx = o.matrix; im.frustumCulled = items.length > 1 && items.every((q) => q.y > -350 && (q.y || q.x || q.z) && q.y !== -99); g.add(im); return im; });
  g.set = (i, it) => { q.setFromEuler(e.set(it.rx || 0, it.ry || 0, it.rz || 0, 'YXZ')); const k = it.s ?? 1; m.compose(p.set(it.x, it.y || 0, it.z), q, s.set(k * (it.sx ?? 1), k * (it.sy ?? 1), k)); for (const im of L) { im.setMatrixAt(i, M.multiplyMatrices(m, im.userData.mx)); im.instanceMatrix.needsUpdate = true; } };
  items.forEach((it, i) => g.set(i, it)); L.forEach((im) => { im.computeBoundingSphere(); im.boundingSphere.radius += 12; }); return g;
}
export const MARCHE = (d, m, a) => d.legs.forEach((L, j) => { const f = m + (j ? Math.PI : 0); L.hip.rotation.x = -Math.sin(f) * 0.55 * a - Math.max(0, Math.cos(f)) * 0.3 * a; L.knee.rotation.x = Math.max(0, Math.cos(f)) * 0.8 * a + 0.15; L.ankle.rotation.x = -(L.hip.rotation.x + L.knee.rotation.x); });

// ---------- du texte du parcours aux positions ----------
export function trace(def) {
  const P = [], X = []; let [x, y, z, a] = def.dep, der = null, iv = 0; a *= PASSE / 180; const av = (d) => { x += Math.sin(a) * d; z += Math.cos(a) * d; };
  def.suite.forEach((o, i) => {
    a += (o.a || 0) * PASSE / 180; y += o.y || 0;
    if (o.n === 'liane') { av(der ? der.sortie + (o.g ?? 8) : 0); const L = o.L || 12, p = { i, liane: true, x, y: y + 2.6 + L, z, L, a, sol: y, sortie: 0, ph: iv++ * 1.7, th: 0, w: 0, am: o.am ?? 0.5 }; P.push(p); X.push(p); der = p; return; }
    const F = FORMES[o.n], s = o.s || 1, ext = (F.r || F.d) * s; av(der ? der.sortie + (o.g ?? 3) + ext : 0);
    const p = { ...o, i, forme: o.n, F, s, x, y, z, x0: x, y0: y, z0: z, a, r: F.r && F.r * s, w: F.w && F.w * s, d: F.d && F.d * s, sortie: ext, etat: 0, t: 0, px: 0, py: 0, pz: 0, ens: 0 };
    if (o.via) { // plateforme qui voyage : on y monte, elle part toute seule
      const pts = [new V3(x, y, z)]; let c = a; for (const [f, da, dy] of o.via) { c += da * PASSE / 180; const q = pts[pts.length - 1]; pts.push(new V3(q.x + Math.sin(c) * f, q.y + dy, q.z + Math.cos(c) * f)); }
      p.cr = new THREE.CatmullRomCurve3(pts, false, 'centripetal'); p.LG = p.cr.getLength(); p.s0 = 0; const q = pts[pts.length - 1]; const t = p.cr.getTangentAt(1); a = Math.atan2(t.x, t.z); p.fin = { x: q.x, y: q.y, z: q.z, a }; x = q.x; y = q.y; z = q.z; }
    P.push(p); der = p;
  });
  return { P, L: X };
}

export function aventure(J, cfg) {
  const { G } = J, B = G.bleuet, C = G.citron, NIV = [];
  const ombre = new THREE.Mesh(new THREE.CircleGeometry(1.15, 28).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x0a1630, transparent: true, opacity: 0.42, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, fog: false })); ombre.visible = false; ombre.renderOrder = 4; G.scene.add(ombre);
  const bulles = [B, C].map(() => { const m = new THREE.Mesh(new THREE.SphereGeometry(3.1, 28, 20), new THREE.MeshPhysicalMaterial({ color: 0xdff6ff, roughness: 0.03, transparent: true, opacity: 0.28, envMapIntensity: 2.2, clearcoat: 1, depthWrite: false })); m.material.defines = { ...m.material.defines, NO_FADE: 1 }; m.visible = false; m.renderOrder = 6; G.scene.add(m); return m; });
  const percee = (k) => { const m = peinture(k); delete m.defines.NO_FADE; return perce(m); };
  let N, P, e, c, T, phase, camA, yc, vb = 0;

  // ---------- construction d’un niveau (une seule fois) ----------
  const construit = (n) => {
    const def = cfg.niveaux[n](G.W), { P: Q, L } = trace(def), gr = new THREE.Group(), R = rng(n * 7 + 3); G.scene.add(gr); const K = { def, P: Q, L, gr, etoiles: [], jalons: [], ennemis: [], barres: [], portes: [], cles: [], murs: [], maj: [] };
    // plateformes d’une même forme : un seul dessin
    const lots = new Map(); Q.forEach((p) => { if (p.liane) return; const k = p.forme + (p.coul ?? ''); if (!lots.has(k)) lots.set(k, []); lots.get(k).push(p); });
    for (const [k, l] of lots) { const p0 = l[0]; const b = lot(p0.forme, gr, l.map((p) => ({ x: p.x, y: p.y - (p.F.dy || 0) * p.s, z: p.z, ry: p.a + (p.rot || 0), s: p.s })), p0.coul !== undefined ? { carros: percee(def.couleurs[p0.coul]) } : PERCE); l.forEach((p, i) => { p.lot = b; p.li = i; }); void k; }
    Q.forEach((p, i) => {
      if (p.liane) { if (p.i % 2 === 0) K.etoiles.push({ x: p.x, y: p.sol + 3.6, z: p.z, h: 4 }); return; }
      const f = Math.sin(p.a), g = Math.cos(p.a), sur = (av, la, dy = 0) => ({ x: p.x + f * av - g * la, y: p.y + dy, z: p.z + g * av + f * la }), der = i === Q.length - 1, pr = Q[i - 1];
      p.fixe = !p.va && !p.via && !p.tombe && !p.F.ressort && !p.tourne;
      if (p.jalon || der) { const q = sur(der ? 0 : -0.3, p.r ? p.r * 0.72 : p.w * 0.8), m = peinture(der ? 0xffc21a : 0x9aa5ae), o = place('jalon', gr, q.x, q.y, q.z, { ry: p.a + Math.PI / 2, s: der ? 1.4 : 1, mats: { carros: m } }); K.jalons.push({ p, m, o, vu: der }); }
      if (p.ennemi) K.ennemis.push({ p, u: R() * 6, n: p.ennemi, vie: true, t: 0, x: p.x, y: p.y, z: p.z });
      if (p.tourne) K.barres.push({ p, a: R() * 6 });
      if (p.porte) { const o = place('portailroc', gr, p.x, p.y, p.z, { ry: p.a, s: 0.95 }), m = place('meule', gr, p.x, p.y + 3.4, p.z, { ry: p.a, s: 1 }); K.portes.push({ p, m, k: 0, o, att: 0, n: 0 }); }
      if (p.cle) { K.cles.push({ x: p.x, y: p.y + 2.4, z: p.z, p, pris: false }); }
      // étoiles : une sur la plateforme, une en l’air au milieu du saut
      if (i && !der && !p.cle && p.etoile !== 0 && (p.fixe || p.tombe) && (i % 2 || p.etoile)) K.etoiles.push({ ...sur(p.d ? p.d * 0.3 : 0, 0, 2.2), h: 4 });
      if (p.va && p.etoile !== 0) K.etoiles.push({ ...sur(0, 0, 4.6), h: 4.5 });
      if (p.via) { const nb = Math.floor(p.LG / 9); for (let k = 1; k < nb; k++) { p.cr.getPointAt(k / nb, v); K.etoiles.push({ x: v.x, y: v.y + (k % 3 === 0 ? 5.4 : 2.6), z: v.z, h: 2.6 }); } }
      if (p.F.ressort) K.etoiles.push({ ...sur(0, 0, 9 * p.F.ressort + 1.5), h: 4 });
      if (pr && !pr.liane && (p.g ?? 3) >= 3.4 && !p.va && !pr.va && !pr.via && i % 3 === 0) K.etoiles.push({ x: p.x - f * (p.sortie + (p.g ?? 3) / 2), z: p.z - g * (p.sortie + (p.g ?? 3) / 2), y: Math.max(p.y, pr.y) + 4.2, h: 4 });
      if (p.deco) for (const [nom, av, la, s = 1, ry = 0] of p.deco) (K.dec ||= new Map()).set(nom, [...(K.dec.get(nom) || []), { ...sur(av, la, -0.05), s, ry: p.a + ry }]);
    });
    if (K.dec) for (const [nom, l] of K.dec) lot(nom, gr, l);
    if (L.length) { K.bl = lot('lianeg', gr, L.map((q) => ({ x: q.x, y: q.y, z: q.z, s: 1, sy: q.L }))); K.bn = lot('noeud', gr, L.map((q) => ({ x: q.x, y: q.y - q.L, z: q.z, s: 1 }))); }
    const E1 = K.ennemis.filter((q) => q.n === 'noix'), E2 = K.ennemis.filter((q) => q.n === 'chauve'); if (E1.length) K.bE = lot('noix', gr, E1); if (E2.length) { K.bC = lot('chauve', gr, E2); K.bA = lot('aile', gr, [...E2, ...E2]); } K.E1 = E1; K.E2 = E2;
    if (K.barres.length) K.bB = lot('sucre', gr, K.barres.map((q) => ({ x: q.p.x, y: q.p.y, z: q.p.z, s: 1 })));
    if (K.cles.length) K.bK = lot('cristal', gr, K.cles.map((q) => ({ x: q.x, y: q.y, z: q.z, s: 0.8 })), { cristal: (() => { const m = material('cristal').clone(); m.color.set(0xffd23f); m.emissive.set(0xff9a1f); m.emissiveIntensity = 0.9; m.onBeforeCompile = material('cristal').onBeforeCompile; return m; })() });
    for (const p of Q) if (p.via && p.rail !== false) rails(p, gr);
    K.bas = Math.min(...Q.map((p) => p.liane ? p.sol : p.y)); def.decor && def.decor(gr, Q, K, R); K.etoiles = K.etoiles.slice(0, 90); return K;
  };
  const rails = (p, gr) => { const n = Math.round(p.LG / 1.6), M = [], pos = []; for (const s of [-1, 1]) { const pts = []; for (let i = 0; i <= n; i++) { p.cr.getPointAt(i / n, v); p.cr.getTangentAt(i / n, w); const l = Math.hypot(w.x, w.z); pts.push(new V3(v.x - w.z / l * s, v.y - 1.32, v.z + w.x / l * s)); } M.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), n * 2, 0.11, 5)); } for (const g of M) { const m = new THREE.Mesh(g, material('fer')); m.castShadow = true; gr.add(m); } for (let i = 0; i <= n; i++) { p.cr.getPointAt(i / n, v); p.cr.getTangentAt(i / n, w); pos.push({ x: v.x, y: v.y - 1.5, z: v.z, ry: Math.atan2(w.x, w.z), s: 0.95 }); } lot('planchette', gr, pos); };

  // ---------- plateformes : position à l’instant t ----------
  const bouge = (dt, t) => {
    for (const p of P) { if (p.liane) continue; const x = p.x, y = p.y, z = p.z; let rx = 0, rz = 0, s = p.s, dy = 0;
      if (p.va) { const k = Math.sin(t * TAU / (p.T || 5) + (p.ph || p.i)), [av, la, h] = p.va, f = Math.sin(p.a), g = Math.cos(p.a); p.x = p.x0 + (f * av - g * la) * k; p.z = p.z0 + (g * av + f * la) * k; p.y = p.y0 + h * k; }
      if (p.via) { const sur = e && e.sol === p; if (sur) { p.att = 0; if (p.s0 < p.LG) { p.vv = mix(p.vv || 0, p.vit || 13, doux(1.1, dt)); if (p.pente) { p.cr.getTangentAt(clamp(p.s0 / p.LG, 0, 1), w); p.vv = clamp(p.vv - w.y * 26 * dt, 7, 26); } p.vv = Math.min(p.vv, 3 + (p.LG - p.s0) * 1.3); p.s0 = Math.min(p.LG, p.s0 + p.vv * dt); if (p.s0 >= p.LG - 0.2) { p.s0 = p.LG; } } } else if (p.s0 > 0) { p.att = (p.att || 0) + dt; if (p.att > 1.2 && idx() <= p.i) { p.s0 = 0; p.vv = 0; } }
        const u = p.s0 / p.LG; p.cr.getPointAt(u, v); p.cr.getTangentAt(u, w); p.x = v.x; p.y = v.y; p.z = v.z; p.a = Math.atan2(w.x, w.z); rx = -Math.asin(clamp(w.y, -1, 1)); }
      if (p.tombe) { if (p.etat === 1) { p.t += dt; rz = Math.sin(p.t * 42) * 0.045; if (p.t > (p.tombe || 1)) { p.etat = 2; p.t = 0; p.vy = 0; } } else if (p.etat === 2) { p.t += dt; p.vy -= 26 * dt; p.y += p.vy * dt; if (p.t > 2.4) { p.etat = 3; p.t = 0; p.y = p.y0; } } if (p.etat === 3) { p.t += dt; s = p.s * clamp(p.t * 2.5, 0.01, 1); if (p.t > 0.4) p.etat = 0; } }
      p.ens = Math.max(0, p.ens - dt * 3); if (p.F.ressort) dy = -p.ens * 0.25; else dy = -Math.sin(p.ens * 3.14) * 0.22; p.px = p.x - x; p.py = p.y - y; p.pz = p.z - z;
      if (p.lot && (p.va || p.via || p.tombe || p.ens > 0 || p.sale)) { p.sale = p.ens > 0; p.lot.set(p.li, { x: p.x, y: p.y - (p.F.dy || 0) * s + dy, z: p.z, ry: p.a + (p.rot || 0), rx, rz, s, sy: p.F.ressort ? 1 - p.ens * 0.35 : 1 }); } }
  };
  const idx = () => e ? e.i : 0;
  const dedans = (p, x, z, m) => { const dx = x - p.x, dz = z - p.z; if (p.r) return Math.hypot(dx, dz) < p.r + m; const f = Math.sin(p.a), g = Math.cos(p.a); return Math.abs(dx * f + dz * g) < p.d + m && Math.abs(dx * g - dz * f) < p.w + m; };
  const libre = (p) => !(p.etat >= 2) && !p.liane;

  const pose = (d, i, x, y, z, yaw) => { d.root.position.set(x, y, z); d.root.rotation.set(0, yaw, 0, 'YXZ'); void i; };
  const surPlace = (p, k = 0) => { const f = Math.sin(p.a), g = Math.cos(p.a), av = (p.d ? p.d * 0.45 : p.r * 0.45) * (k && p.i !== P.length - 1 ? 1 : 0), la = k ? (p.r ? p.r * (p.i === P.length - 1 ? 0.68 : 0.55) : p.w * 0.6) : 0; return [p.x + f * av - g * la, p.y, p.z + g * av + f * la]; };
  const vers = (p) => { const q = P[p.i + 1] || p; return Math.atan2(q.x - p.x, q.z - p.z); };

  const reviens = () => { // la bulle : retour à la dernière plateforme sûre, ou plus loin si c’est trop dur
    e.chutes = e.der === e.sur.i ? (e.chutes || 0) + 1 : 1; e.der = e.sur.i; let b = e.sur; if (e.chutes >= 3) { b = P.find((p, i) => i > e.sur.i && p.fixe && !p.porte) || b; e.chutes = 0; J.msg('Citron t’aide à passer !', 2); } else sfx.bad();
    if (e.liane) e.liane = null; e.bulle = { t: 0, x: e.x, y: e.y, z: e.z, b }; e.sol = null; J.temps += J.niv; };

  const etat0 = () => { const p = P[0]; e = { x: p.x, y: p.y, z: p.z, vx: 0, vy: 0, vz: 0, sol: p, sur: p, i: 0, coy: 0, buf: 0, dbl: 0, yaw: p.a, m: 0, kx: 0, kz: 0, liane: null, repos: 0, chutes: 0 }; const [x, y, z] = surPlace(p, 1); c = { x, y, z, i: 0, but: null, u: 1, yaw: p.a, m: 0 }; camA = vers(p); yc = p.y; };

  return {
    point: () => phase === 'jeu' && e && { i: e.sur.i, cles: N.cles.map((q) => +!!q.pris) },
    nom: cfg.nom, fin: cfg.fin, voir: 'haut', moments: cfg.moments, niv: NIV,
    debut() {
      N = NIV[J.niv] ||= construit(J.niv); P = N.P; N.gr.visible = true; T = 0; phase = 'jeu'; J.temps = 0; J.chrono = true; e = null; if (cfg.entre) cfg.entre(G, J.niv, true);
      for (const p of P) { if (p.liane) { p.th = 0; continue; } p.etat = 0; p.t = 0; p.s0 = 0; p.vv = 0; p.x = p.x0; p.y = p.y0; p.z = p.z0; p.sale = true; } N.ennemis.forEach((q) => { q.vie = true; }); N.cles.forEach((q) => { q.pris = false; }); N.portes.forEach((q) => { q.k = 0; q.att = 0; }); N.jalons.forEach((q) => { if (q.p.i < P.length - 1) { q.vu = false; q.m.color.set(0x9aa5ae); } });
      etat0(); if (J.reprise && P[J.reprise.i]) { // partie reprise : on repart de la dernière plateforme sûre
        const p = P[J.reprise.i]; Object.assign(e, { x: p.x, y: p.y, z: p.z, sol: p, sur: p, i: p.i, yaw: p.a }); const [x, y, z] = surPlace(p, 1); Object.assign(c, { x, y, z, i: p.i, yaw: p.a }); camA = vers(p); yc = p.y; N.cles.forEach((q, i) => { q.pris = !!J.reprise.cles[i]; }); N.jalons.forEach((q) => { if (q.p.i <= p.i) { q.vu = true; q.m.color.set(0x2fb457); } }); }
      J.E.pose(N.etoiles); ombre.visible = true; J.camera.saute = true; sfx.open(); J.msg(N.def.mot || (J.tactile ? 'Saute d’une île à l’autre ! Appuie deux fois pour sauter plus loin.' : 'Espace : sauter. Encore Espace en l’air : sauter plus loin !'), 4.5);
    },
    arrete() { if (N) N.gr.visible = false; ombre.visible = false; bulles.forEach((b) => { b.visible = false; }); if (cfg.entre) cfg.entre(G, J.niv, false); for (const d of [B, C]) d.model.position.y = 0; },
    maj(dt, t, I) {
      T += dt; bouge(dt, t); for (const f of N.maj) f(dt, t, e);
      N.L.forEach((q, i) => { // lianes : elles se balancent toutes seules, plus fort quand Bleuet pousse
        if (e.liane === q) { const L = q.L; q.w += (-G0 * 0.62 / L * Math.sin(q.th) + I0(I) * 1.5) * dt; q.w *= Math.exp(-dt * 0.12); q.th = clamp(q.th + q.w * dt, -1.05, 1.05); if (Math.abs(q.th) > 1.04) q.w *= -0.3; } else { const b = q.am * Math.sin(t * Math.sqrt(G0 * 0.62 / q.L) + q.ph), a = q.th; q.th = mix(q.th, b, doux(2, dt)); q.w = (q.th - a) / Math.max(dt, 1e-3); }
        N.bl.set(i, { x: q.x, y: q.y, z: q.z, s: 1, sy: q.L, rx: -q.th, ry: q.a }); const f = Math.sin(q.th) * q.L; q.bx = q.x + Math.sin(q.a) * f; q.bz = q.z + Math.cos(q.a) * f; q.by = q.y - Math.cos(q.th) * q.L; N.bn.set(i, { x: q.bx, y: q.by, z: q.bz, ry: q.a, rx: -q.th, s: 1 }); });
      // ---------- Bleuet ----------
      const ya = J.camera.ya ?? camA, s = Math.sin(ya), k = Math.cos(ya); let mx = 0, mz = 0; if (phase === 'jeu' && !e.bulle) { mx = -k * I.x - s * I.y; mz = s * I.x - k * I.y; const l = Math.hypot(mx, mz); if (l > 1) { mx /= l; mz /= l; } }
      if (e.bulle) {
        const b = e.bulle, q = b.b; b.t += dt; const D = 1.5, u = clamp((b.t - 0.1) / D, 0, 1), ss = (k) => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); }, m = ss((u - 0.38) / 0.62), h = ss(u / 0.6), [X, Y, Z] = surPlace(q); e.x = mix(b.x, X, m); e.z = mix(b.z, Z, m); e.y = mix(Math.max(b.y, q.y - 16), Y + 3.4, h) + Math.sin(ss((u - 0.3) / 0.7) * PASSE) * 2.6; e.yaw += ecart(vers(q) - e.yaw) * doux(4, dt); bulles[0].visible = true; bulles[0].position.set(e.x, e.y + 2.1, e.z); bulles[0].scale.setScalar(clamp(b.t * 5, 0.2, 1) * (1 + Math.sin(t * 5) * 0.03));
        if (u >= 1) { e.bulle = null; bulles[0].visible = false; e.vx = e.vy = e.vz = 0; e.sur = q; e.i = Math.max(e.i, q.i); if (q.i < e.i) e.i = q.i; e.dbl = 0; J.P.boum(e.x, e.y + 2, e.z, 16, { vie: 0.5, taille: 0.35, croit: 0, g: 4, c: [0.85, 0.96, 1], a: 0.9 }, 6); }
      } else if (e.liane) {
        const q = e.liane; e.m = 0; e.x = mix(e.x, q.bx, doux(16, dt)); e.z = mix(e.z, q.bz, doux(16, dt)); e.y = mix(e.y, q.by - 3.5, doux(16, dt)); e.yaw += ecart(q.a - e.yaw) * doux(8, dt); e.tl += dt;
        if (I.a && e.tl > 0.12) { const vt = q.w * q.L; e.vx = Math.sin(q.a) * Math.max(6, Math.cos(q.th) * vt * 1.05 + 4.5); e.vz = Math.cos(q.a) * Math.max(6, Math.cos(q.th) * vt * 1.05 + 4.5); e.vy = clamp(Math.sin(q.th) * vt * 0.7 + 11, 9, 17); e.liane = null; e.repos = 0.55; e.libre = q; e.dbl = 0; e.vol = 1; sfx.jump(); }
      } else {
        const p = e.sol, wag = p && p.via; if (p) { e.x += p.px; e.y = p.y; e.z += p.pz; if (p.etat >= 2) { e.sol = null; e.vy = 0; } }
        if (wag && p.s0 < p.LG && p.s0 > 0) { e.x = mix(e.x, p.x, doux(9, dt)); e.z = mix(e.z, p.z, doux(9, dt)); e.vx = e.vz = 0; e.yaw += ecart(p.a - e.yaw) * doux(8, dt); mx = mz = 0; }
        const ac = doux(e.sol ? 13 : e.vol ? 1.6 : 5.5, dt); if (!e.vol || Math.hypot(mx, mz) > 0.3) { e.vx += (mx * VIT - e.vx) * ac; e.vz += (mz * VIT - e.vz) * ac; } e.kx *= Math.exp(-dt * 4); e.kz *= Math.exp(-dt * 4); e.x += (e.vx + e.kx) * dt; e.z += (e.vz + e.kz) * dt; const vit = Math.hypot(e.vx, e.vz); if (Math.hypot(mx, mz) > 0.12) e.yaw += ecart(Math.atan2(mx, mz) - e.yaw) * doux(13, dt); e.m += dt * vit * 1.45;
        if (I.a) e.buf = 0.14; else e.buf -= dt; e.coy = e.sol ? 0.13 : e.coy - dt;
        const wagS = e.wagon && !e.sol; // en wagonnet, un saut retombe dans le wagonnet
        if (e.buf > 0 && e.coy > 0) { e.vy = SAUT; if (wag && p.s0 < p.LG && p.s0 > 0) e.wagon = p; e.sol = null; e.coy = 0; e.buf = 0; e.dbl = 0; e.vol = 0; sfx.jump(); J.P.boum(e.x, e.y + 0.2, e.z, 6, { ...NEIGE, a: 0.5, taille: 0.45 }, 3); } else if (e.buf > 0 && !e.sol && e.dbl < 1 && !wagS) { e.dbl = 1; e.vy = Math.max(e.vy, SAUT2); e.buf = 0; e.vol = 0; e.tour = 1; sfx.jump(); J.P.boum(e.x, e.y + 0.4, e.z, 12, { vie: 0.5, taille: 0.4, croit: 0.6, g: 3, c: [1, 1, 1], a: 0.7 }, 4); }
        if (!e.sol) {
          const y0 = e.y; e.vy = Math.max(-30, e.vy - G0 * dt); e.y += e.vy * dt; if (wagS) { const q = e.wagon; q.s0 = Math.min(q.LG, q.s0 + (q.vv || 10) * dt); e.x = q.x; e.z = q.z; }
          for (const q of P) { if (!libre(q)) continue; const dy = q.y - e.y; if (Math.abs(dy) > 4 || !dedans(q, e.x, e.z, 0.42)) continue; // on se pose, ou on se hisse si le bord est tout proche
            if (e.vy <= 0 && y0 >= q.y - 0.5 - Math.abs(q.py) && e.y <= q.y || e.vy < 5 && dy > 0 && dy < 1.7) { atterrit(q); break; } }
        } else if (!dedans(e.sol, e.x, e.z, 0.5)) { e.sol = null; e.vy = 0; const q = P.find((r) => libre(r) && Math.abs(r.y - e.y) < 0.9 && dedans(r, e.x, e.z, 0.4)); if (q) { e.sol = q; e.y = q.y; e.i = q.i; if (q.fixe) e.sur = q; } }
        for (const m of N.murs) { const dx = e.x - m.x, dz = e.z - m.z, d = Math.hypot(dx, dz), r = m.r + 0.8; if (d < r && e.y < m.h) { e.x = m.x + dx / d * r; e.z = m.z + dz / d * r; } }
        // lianes : on s’accroche tout seul
        e.repos -= dt; if (!e.sol && !e.liane) for (const q of N.L) { if (q === e.libre && e.repos > 0) continue; if (e.repos > 0.3) continue; const h = e.y + 3.4 - q.by; if (h > -1.6 && h < 5 && Math.hypot(q.bx - e.x, q.bz - e.z) < 2.3) { e.liane = q; e.tl = 0; e.libre = q; q.w = Math.max(q.w, (e.vx * Math.sin(q.a) + e.vz * Math.cos(q.a)) / q.L * 0.9); e.i = q.i; sfx.move(); if (!e.dit) { e.dit = 1; J.msg(J.tactile ? 'Appuie quand la liane va vers l’avant !' : 'Espace quand la liane va vers l’avant !', 3); } break; } }
        const bas = Math.min(e.sur.y, (P[e.i + 1]?.sol ?? P[e.i + 1]?.y0) ?? e.sur.y) - 7, eau = !e.sol && !e.liane && N.eau ? N.eau(e.x, e.z) + 0.4 : -1e9; if (e.y < Math.max(bas, eau)) { if (e.y < eau) J.P.boum(e.x, eau, e.z, 34, { ...ECUME, c: N.gerbe || ECUME.c }, 8); reviens(); }
      }
      // ---------- portes, clés, ennemis, barres ----------
      N.cles.forEach((q, i) => { if (!q.pris && Math.hypot(q.x - e.x, q.z - e.z) < 3 && Math.abs(q.y - e.y - 2) < 4.5) { q.pris = true; J.bonus(2); sfx.good(); J.P.boum(q.x, q.y, q.z, 30, { vie: 0.8, taille: 0.5, croit: 0, g: 4, c: [1, 0.75, 0.2], a: 1 }, 7); const r = N.cles.filter((o) => !o.pris).length; J.msg(r ? `Cristal doré ! Encore ${r}.` : 'Tous les cristaux dorés ! La porte s’ouvre.', 2); } N.bK.set(i, { x: q.x, y: q.y - 1 + Math.sin(t * 2 + i) * 0.2, z: q.z, ry: t * 1.5, s: q.pris ? 0.001 : 0.75 }); });
      J.cible.y = -99; for (const q of N.portes) { const av = N.cles.filter((o) => o.p.i < q.p.i), r = av.find((o) => !o.pris), f = Math.sin(q.p.a), g = Math.cos(q.p.a), u = (e.x - q.p.x) * f + (e.z - q.p.z) * g; if (!r || q.att > 9) q.k = Math.min(1, q.k + dt * 0.8); q.m.position.set(q.p.x - g * q.k * 7.4, q.p.y + 3.4 - q.k * q.k * 0.2, q.p.z + f * q.k * 7.4); q.m.rotation.set(0, q.p.a, q.k * 2, 'YXZ'); if (q.k < 0.75 && Math.abs(u) < 1.7 && Math.abs(e.y - q.p.y) < 9 && Math.hypot(e.x - q.p.x, e.z - q.p.z) < 6) { e.x += f * (-1.7 - u); e.z += g * (-1.7 - u); if (r) { q.att += dt; J.cible.set(r.x, r.y + 1.5, r.z); if (!q.dit || t - q.dit > 6) { q.dit = t; J.msg('Il manque un cristal doré !', 2.4); } } } }
      N.E1.forEach((q, i) => { const p = q.p; if (q.vie) { q.u += dt * (1.1 + J.niv * 0.25); const l = Math.sin(q.u), R2 = p.r ? p.r * 0.62 : p.d * 0.68, f = Math.sin(p.a), g = Math.cos(p.a), la = p.r ? l * R2 : Math.sin(q.u * 1.7) * p.w * 0.4, av = p.r ? Math.cos(q.u) * R2 * 0.55 : l * R2, x = p.x + f * av - g * la, z = p.z + g * av + f * la; q.ry = Math.atan2(x - q.x, z - q.z); q.x = x; q.z = z; q.y = p.y; touche(q, 1.75, 2.1); } else q.t += dt; N.bE.set(i, { x: q.x, y: q.y + (q.vie ? Math.abs(Math.sin(q.u * 6)) * 0.16 : 0), z: q.z, ry: q.ry || 0, rz: q.vie ? Math.sin(q.u * 6) * 0.1 : 0, s: q.vie ? 0.92 : 0.92 * clamp(1 - q.t * 3, 0.001, 1), sy: q.vie ? 1 : 0.35 }); });
      N.E2.forEach((q, i) => { const p = q.p, f = Math.sin(p.a), g = Math.cos(p.a); if (q.vie) { q.u += dt * (1 + J.niv * 0.2); const la = Math.sin(q.u) * ((p.r || p.w) + 1.6), av = Math.sin(q.u * 0.5) * 1.2; q.x = p.x + f * av - g * la; q.z = p.z + g * av + f * la; q.y = p.y + 2.1 + Math.sin(q.u * 3) * 0.4; touche(q, 1.5, 0.9, 1.1); } else q.t += dt; const S = q.vie ? 1.25 : 1.25 * clamp(1 - q.t * 3, 0.001, 1), ry = Math.atan2(e.x - q.x, e.z - q.z), b = Math.sin(t * 14 + i) * 0.7; N.bC.set(i, { x: q.x, y: q.y, z: q.z, ry, s: S }); const o = N.E2.length; for (const j of [0, 1]) { const sg = j ? -1 : 1; N.bA.set(i + j * o, { x: q.x + Math.cos(ry) * 0.42 * sg * S, y: q.y, z: q.z - Math.sin(ry) * 0.42 * sg * S, ry: ry + (j ? PASSE : 0), rz: b, s: S * 1.1 }); } });
      N.barres.forEach((q, i) => { const p = q.p; q.a += dt * (p.tourne || 1.4); const L = (p.r || p.d) * 1.02; N.bB.set(i, { x: p.x, y: p.y + 0.62, z: p.z, ry: q.a - PASSE / 2, rz: -PASSE / 2, s: L / 4.1 }); const dx = e.x - p.x, dz = e.z - p.z, d = Math.hypot(dx, dz), da = ecart(Math.atan2(dx, dz) - q.a); if (!e.bulle && d < L && e.y - p.y < 0.95 && e.y - p.y > -0.4 && Math.abs(Math.sin(da)) * d < 0.95 && Math.cos(da) > 0 && !(q.c > 0)) { q.c = 0.6; const sg = Math.sign(p.tourne || 1); e.kx = Math.cos(q.a) * 11 * sg; e.kz = -Math.sin(q.a) * 11 * sg; e.vy = 9; e.sol = null; sfx.bad(); J.camera.tremble = 0.25; } q.c = (q.c || 0) - dt; });
      for (const q of N.jalons) if (!q.vu && e.i >= q.p.i) { q.vu = true; q.m.color.set(0x2fb457); sfx.good(); J.P.boum(q.o.position.x, q.o.position.y + 3, q.o.position.z, 24, confetti, 6); }
      // ---------- Citron ouvre le chemin, un pas devant ----------
      { const vise = () => { let i = Math.min(P.length - 1, e.i + 1); while (P[i] && (P[i].liane || P[i].via || P[i].tombe) && i < P.length - 1) i++; return i; }; if (c.u >= 1) { const i = vise(); if (i > c.i) { c.but = P[c.i + 1].liane || P[c.i + 1].via || P[c.i + 1].tombe ? P[i] : P[c.i + 1]; c.x0 = c.x; c.y0 = c.y; c.z0 = c.z; c.u = 0; } else { const [x, y, z] = surPlace(P[c.i], 1); c.x = x; c.y = y; c.z = z; c.yaw += ecart(Math.atan2(e.x - c.x, e.z - c.z) - c.yaw) * doux(4, dt); } } if (c.u < 1 && c.but) { const [x, y, z] = surPlace(c.but, 1), d = Math.hypot(x - c.x0, z - c.z0); c.u = Math.min(1, c.u + dt / (0.45 + d * 0.035)); c.x = mix(c.x0, x, c.u); c.z = mix(c.z0, z, c.u); c.y = mix(c.y0, y, c.u) + Math.sin(c.u * PASSE) * (2.5 + d * 0.13); c.yaw += ecart(Math.atan2(x - c.x0, z - c.z0) - c.yaw) * doux(9, dt); if (c.u >= 1) c.i = c.but.i; }
        pose(C, 1, c.x, c.y, c.z, c.yaw); posture(C, c.u < 1 ? { hanche: 0.7, genou: 1.1, bec: 0.3 } : { hanche: 0.15, genou: 0.3, bec: phase === 'fin' ? Math.abs(Math.sin(t * 8)) * 0.3 : 0, regard: Math.sin(t * 0.9) * 0.3 }, t + 2); if (phase === 'fin') C.model.position.y = Math.abs(Math.sin(T * 6 + 1)) * 0.9; }
      // ---------- posture, ombre, caméra ----------
      pose(B, 0, e.x, e.y, e.z, e.yaw); const vit = Math.hypot(e.vx, e.vz) / VIT; e.tour = Math.max(0, (e.tour || 0) - dt * 2.4);
      if (e.liane) { posture(B, { ...POSE.pend, regard: 0 }, t); B.root.rotation.x = -e.liane.th * 0.8; } else if (e.bulle) posture(B, { hanche: 0.6, genou: 1.0, balance: true }, t); else if (!e.sol) { posture(B, { hanche: e.vy > 0 ? 0.35 : 0.7, genou: e.vy > 0 ? 0.6 : 1.1, avant: 0.12, bec: 0.25 }, t); if (e.tour > 0.02) { const f = (1 - e.tour) * TAU; B.root.rotation.x = f; B.root.position.set(e.x - Math.sin(e.yaw) * 2 * Math.sin(f), e.y + 2 - 2 * Math.cos(f), e.z - Math.cos(e.yaw) * 2 * Math.sin(f)); } } else { posture(B, { hanche: 0.18 + (e.ecr || 0) * 0.6, genou: 0.32 + (e.ecr || 0) * 1.1, avant: vit * 0.1 }, t); if (vit > 0.12) MARCHE(B, e.m, Math.min(1, vit)); } e.ecr = Math.max(0, (e.ecr || 0) - dt * 5); if (phase === 'fin') B.model.position.y = Math.abs(Math.sin(T * 6)) * 0.9;
      { let y = -1e9, q0 = null; for (const q of P) if (libre(q) && q.y <= e.y + 0.6 && q.y > y && dedans(q, e.x, e.z, 0.3)) { y = q.y; q0 = q; } ombre.visible = !!q0 && !e.bulle; if (q0) { ombre.position.set(e.x, y + 0.05, e.z); const h = clamp((e.y - y) / 14, 0, 1); ombre.scale.setScalar(1 - h * 0.35); } }
      { const p = P[e.i], q = P[Math.min(P.length - 1, e.i + 1)], q2 = P[Math.min(P.length - 1, e.i + 2)]; let a = e.sol && e.sol.via ? e.sol.a : e.i >= P.length - 1 ? p.a + (phase === 'fin' ? 2.6 : 0) : Math.atan2((q.x0 ?? q.x) * 0.7 + (q2.x0 ?? q2.x) * 0.3 - (e.x * 0.5 + (p.x0 ?? p.x) * 0.5), (q.z0 ?? q.z) * 0.7 + (q2.z0 ?? q2.z) * 0.3 - (e.z * 0.5 + (p.z0 ?? p.z) * 0.5)); if (e.sol && e.sol.via && e.sol.s0 <= 0) a = p.a; camA += ecart(a - camA) * doux(2.2, dt); yc = mix(yc, e.y, doux(e.sol || e.liane ? 7 : e.vy < -14 ? 6 : 2.4, dt)); yc = clamp(yc, e.y - 4.5, e.y + 5); const O = cfg.cam || {}; // une chute : la caméra reste en haut et regarde Bleuet d’en haut, elle ne plonge jamais sous une île
        if (e.bulle || !e.sol && !e.liane && e.y < e.sur.y - 1.5) { yc = Math.max(yc, Math.min(e.sur.y, e.bulle ? e.bulle.b.y : 1e9) - 2.5); } const bas2 = clamp(yc - e.y - 2, 0, 9); vb = mix(vb, bas2, doux(9, dt));
        J.camera.suit(v.set(e.x, yc, e.z), camA, { dist: (O.dist || 15) - vb * 0.35, haut: (O.haut || 8.6) + vb * 0.4, regard: 2.2 - vb * 0.75, avant: 5.5 - vb * 0.5, fov: 52 + (e.sol && e.sol.via ? clamp((e.sol.vv || 0) - 8, 0, 14) : 0), vite: 4.5, libre: true }); }
      son(e.sol && e.sol.via ? clamp((e.sol.vv || 0) / 24, 0, 1) : e.liane ? Math.abs(e.liane.w) * 0.3 : 0.05, 0);
      { const m = J.G.moment; if (m === 'nuit' || m === 'grotte') lampe(v.set(e.x, e.y + 4.4, e.z), null, 24, 0xffcf8a, m === 'nuit' ? (cfg.lampe ?? 3) : 2); }
      w.set(e.x, e.y + 2.2, e.z); J.E.maj(dt, [w], 2.5, (q) => J.gagne(q));
      J.tour = `${Math.min(P.length, e.i + 1)}/${P.length}`;
      if (phase === 'jeu' && e.sol && e.i === P.length - 1) { phase = 'fin'; T = 0; J.chrono = false; sfx.win(); J.gros('Bravo !'); J.P.boum(e.x, e.y + 5, e.z, 110, confetti, 12); B.quack(); } if (phase === 'fin' && T > 2.8) J.fini({});
    },
    _etat: () => ({ e, P, N, phase, c }),
  };
  function I0(I) { return clamp(-I.y, -1, 1) || (J.tactile ? 0.5 : 0); }
  function atterrit(q) {
    e.y = q.y; e.vol = 0; e.wagon = null; const dur = e.vy < -17; if (q.F.ressort) { e.vy = 25 * Math.sqrt(q.F.ressort); e.sol = null; e.dbl = 0; q.ens = 1; q.sale = true; e.i = q.i; sfx.good(); J.P.boum(e.x, e.y + 0.3, e.z, 14, { vie: 0.5, taille: 0.4, croit: 0, g: 5, c: [1, 0.9, 0.5], a: 0.9 }, 5); return; }
    e.sol = q; e.vy = 0; e.i = q.i; q.ens = 0.6; q.sale = true; e.ecr = dur ? 1 : 0.5; if (q.tombe && q.etat === 0) { q.etat = 1; q.t = 0; } if (q.fixe) e.sur = q; if (dur) J.P.boum(e.x, e.y + 0.2, e.z, 10, { ...NEIGE, a: 0.5 }, 4); }
  function touche(q, r, haut, bas = 0) { // sauter dessus fait gagner une étoile, se cogner repousse
    if (e.bulle || e.liane || !q.vie) return; const dx = e.x - q.x, dz = e.z - q.z, d = Math.hypot(dx, dz), dy = e.y - q.y; if (d > r + 0.35 || dy < -3.6 || dy > haut + 0.4) return; if (e.vy < -2 && dy > haut * 0.35 - bas) { q.vie = false; q.t = 0; e.vy = 15; e.dbl = 0; e.sol = null; J.bonus(2); sfx.good(); J.P.boum(q.x, q.y + 1, q.z, 26, { vie: 0.7, taille: 0.5, croit: 0, g: 8, c: [1, 0.85, 0.35], a: 1 }, 7); return; }
    if (q.c > performance.now()) return; q.c = performance.now() + 700; const l = d || 1; e.kx = dx / l * 9; e.kz = dz / l * 9; e.vy = 8; e.sol = null; sfx.bad(); J.camera.tremble = 0.2; }
}
