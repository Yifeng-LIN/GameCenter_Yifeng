// Entre deux défis, la balade : canards de bain à trouver, trampolines, petits animaux qui réagissent,
// et la fête quand un quartier est réparé. Rien n’est obligatoire, rien ne bloque le chemin.
// Les trouvailles s’enregistrent toutes seules dans localStorage « duckcity.tresors ».
import * as THREE from '../lib/three.module.js';
import { FORMES, matiere, lueur } from './gfx/decor.js';
import { rng } from './gfx/shared.js';

const CLE = 'duckcity.tresors', PAR = 20, MONDES = ['city', 'forest', 'ocean'];
const PAD = { city: 'toilepad', forest: 'champipad', ocean: 'anempad' }, BETE = { city: 'poussin', forest: 'lapin', ocean: 'crabe' };
const m4 = new THREE.Matrix4(), P = new THREE.Vector3(), Q = new THREE.Quaternion(), S3 = new THREE.Vector3(), E = new THREE.Euler();

export function balade({ scene, W, S, ducks, camera, dehors, sfx, toast, change }) {
  let pris = {}; try { pris = JSON.parse(localStorage.getItem(CLE) || '{}') || {}; } catch (e) { /* rien */ }
  for (const w of MONDES) pris[w] = new Set((Array.isArray(pris[w]) ? pris[w] : []).filter((i) => Number.isInteger(i) && i >= 0 && i < PAR));
  const garde = () => { try { localStorage.setItem(CLE, JSON.stringify(Object.fromEntries(MONDES.map((w) => [w, [...pris[w]]])))); } catch (e) { /* sans mémoire */ } };

  // ---------- où poser : toujours à côté du chemin, et rejoint en ligne droite depuis lui ----------
  const grille = new Map(), cl = (a, b) => a * 4096 + b;
  for (const c of W.colliders) for (let i = Math.floor((c.x - c.r - 3) / 8); i <= Math.floor((c.x + c.r + 3) / 8); i++) for (let j = Math.floor((c.z - c.r - 3) / 8); j <= Math.floor((c.z + c.r + 3) / 8); j++) { const k = cl(i, j); (grille.get(k) || grille.set(k, []).get(k)).push(c); }
  const touche = (x, z, m) => (grille.get(cl(Math.floor(x / 8), Math.floor(z / 8))) || []).some((c) => (x - c.x) ** 2 + (z - c.z) ** 2 < (c.r + m) ** 2);
  const libre = (x, z, m = 1.8) => !dehors(x, z) && !touche(x, z, m), monde = {};
  for (const [wi, w] of MONDES.entries()) {
    const r = rng(31 + wi * 7), st = S.filter((s) => s.st.world === w), R = st[0].st.road, pads = [], tres = [], betes = [], pris2 = [];
    const loin = (x, z, d) => pris2.every((p) => (p.x - x) ** 2 + (p.z - z) ** 2 > d * d) && st.every((s) => (s.anchor.x - x) ** 2 + (s.anchor.z - z) ** 2 > 81) && W.portals.every((o) => o.world !== w || (o.pos.x - x) ** 2 + (o.pos.z - z) ** 2 > 100);
    const cherche = (t, d0, d1, ecart, abri) => {
      for (let k = 0; k < 160; k++) {
        const i = Math.round(12 + Math.min(1, Math.max(0, t + (r() - 0.5) * (0.03 + k * 0.0012))) * (R.length - 30)), p = R[i], q = R[i + 3], l = Math.hypot(q.x - p.x, q.z - p.z) || 1, sd = r() < 0.5 ? -1 : 1, d = d0 + r() * (d1 - d0), ux = -(q.z - p.z) / l * sd, uz = (q.x - p.x) / l * sd, x = p.x + ux * d, z = p.z + uz * d;
        if (!libre(x, z, 2.3) || !loin(x, z, ecart) || W.lands[w].road(x, z) < d0 - 3.8 || Math.abs(W.heightAt(x, z)) > 6 || (w === 'city' && W.bridgeY(p.x, p.z) > 0)) continue;
        if (abri && k < 110 && !touche(x + ux * 2.5, z + uz * 2.5, 2) && !touche(x, z, 4)) continue; // à demi caché près d’un arbre ou d’un rocher
        let ok = true; for (let s = 0; ok && s < d; s += 0.7) ok = libre(p.x + ux * s, p.z + uz * s); if (!ok) continue;
        const o = { x, y: W.heightAt(x, z), z, ry: Math.atan2(-ux, -uz) }; pris2.push(o); return o;
      } return null;
    };
    for (let i = 0; i < 9; i++) { const o = cherche((i + 0.55) / 9, 6.2, 8, 9); if (o) pads.push({ ...o, e: 0 }); }
    for (let i = 0; i < PAR; i++) { const pad = i % 3 === 1 ? pads[(i - 1) / 3] : null, o = pad ? { x: pad.x, y: pad.y, z: pad.z, haut: w === 'ocean' ? 7.6 : 6.6 } : cherche((i + 0.5) / PAR, i % 3 ? 9 : 5, i % 3 ? 13 : 7, 5, i % 3 === 2); if (o) tres.push({ i, haut: 0, ...o, t: 0 }); }
    for (let i = 0; i < 16; i++) { const o = cherche((i + 0.3) / 16, 5, 8.5, 3.4); if (o) betes.push({ x0: o.x, z0: o.z, x: o.x, z: o.z, y: o.y, ry: r() * 6.3, h: 0, vh: 0, vx: 0, vz: 0, t: r() * 3, s: 0.85 + r() * 0.35, peur: 0 }); }
    monde[w] = { pads, tres, betes };
  }

  // ---------- une seule commande de dessin par famille ----------
  const MAT = matiere(), G = {}; for (const n of ['canardbain', 'fleurfete', 'corailfete', ...Object.values(PAD), ...Object.values(BETE)]) G[n] = FORMES[n]();
  const nuee = (geo, max, mat = MAT, ombre = true) => { const im = new THREE.InstancedMesh(geo, mat, max); im.castShadow = ombre; im.receiveShadow = true; im.frustumCulled = false; im.count = 0; im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); scene.add(im); return im; };
  const iPad = nuee(G.toilepad, 12, MAT, false), iTre = nuee(G.canardbain, PAR, matiere({ roughness: 0.22, emissive: 0xff9a00, emissiveIntensity: 0.14 }), false), iBet = nuee(G.lapin, 16), iFle = nuee(G.fleurfete, 260); iFle.setColorAt(0, new THREE.Color(1, 1, 1)); iFle.castShadow = false;
  const halo = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: lueur(), color: 0xffd76a, transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending }), PAR); halo.frustumCulled = false; halo.count = 0; halo.renderOrder = 5; scene.add(halo);
  const pose = (im, n, x, y, z, ry, sx, sy = sx, rx = 0, rz = 0) => im.setMatrixAt(n, m4.compose(P.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz, 'YXZ')), S3.set(sx, sy, sx)));
  // l’onde de couleur qui part du quartier réparé
  const onde = new THREE.Mesh(new THREE.RingGeometry(0.93, 1, 80).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffe27a, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide })); onde.visible = false; onde.renderOrder = 5; scene.add(onde);

  // ---------- jardins de fête autour des quartiers réparés ----------
  const TEINTES = { city: [0xff5d6c, 0xffc928, 0xff8ad0, 0xffffff, 0x9d7bff], forest: [0xffffff, 0xff7ab8, 0xffb52e, 0x7ab8ff, 0xff6b4a], ocean: [0xff5f8a, 0x2fe0e8, 0xffc928, 0xb46bff, 0xff8a3c] };
  const jardins = S.map(() => null), fini = S.map(() => -1); // fini : moment où le quartier a été réparé (−1 : pas encore)
  const jardin = (i) => jardins[i] ||= (() => { const s = S[i], w = s.st.world, r = rng(500 + i), L = [], T = TEINTES[w]; for (let k = 0; k < 90 && L.length < 24; k++) { const a = r() * 6.3, d = 3 + r() * 9, x = s.anchor.x + Math.cos(a) * d, z = s.anchor.z + Math.sin(a) * d; if (W.lands[w].road(x, z) < 0.7 || dehors(x, z) || touche(x, z, 0.35) || L.some((o) => Math.hypot(o.x - x, o.z - z) < 1.1)) continue; L.push({ x, y: W.heightAt(x, z) - 0.05, z, s: 0.8 + r() * 0.7, ry: r() * 6.3, d, c: new THREE.Color(T[Math.floor(r() * T.length)]) }); } return L; })();

  let t = 0, w0 = '', sigF = '', nT = 0, fete = null, dernier = 0, indice = 0, saute = false; const API = {
    get fete() { return fete; }, monde, combien: (w) => [pris[w].size, monde[w].tres.length], total: () => MONDES.reduce((s, w) => s + pris[w].size, 0),
    // à partir de 12 trouvés, le GPS montre ceux qui restent
    lieux: (w) => (pris[w].size < 12 ? [] : monde[w].tres.filter((o) => !pris[w].has(o.i)).map((o) => ({ x: o.x, z: o.z, w, ic: '🦆', nom: 'Canard de bain', muet: true }))),
    repare(i) { fini[i] = t; fete = { i, x: S[i].anchor.x, z: S[i].anchor.z, t: 9 }; onde.position.set(fete.x, W.heightAt(fete.x, fete.z) + 0.6, fete.z); sigF = ''; for (const b of monde[S[i].st.world].betes) b.joie = 9; },
    // quartiers déjà réparés quand on reprend une partie
    charge(n) { fini.forEach((_, i) => { fini[i] = i < n ? -100 : -1; }); fete = null; sigF = ''; },
    joie: (p) => !!fete && Math.hypot(p.x - fete.x, p.z - fete.z) < 75,
    proche: 0, // 0 à 1 : tout près d’un canard pas encore trouvé
    maj(dt, w, joue) {
      t += dt; const M = monde[w], h = ducks[0], D = ducks; if (w !== w0) { w0 = w; iPad.geometry = G[PAD[w]]; iBet.geometry = G[BETE[w]]; iFle.geometry = G[w === 'ocean' ? 'corailfete' : 'fleurfete']; sigF = ''; }
      // trampolines : on marche dessus, on s’envole ; Espace au bon moment = encore plus haut
      let n = 0; for (const p of M.pads) {
        if (joue) for (const d of D) { const dd = Math.hypot(d.pos.x - p.x, d.pos.z - p.z); if (dd < 1.9 && d.y < 0.35 && d.vy <= 0.01) { d.vy = w === 'ocean' ? 12.4 : 17.5; d.y = 0.4; d.onGround = false; d.talk = 0.35; p.e = 1; if (d === h || Math.hypot(h.pos.x - p.x, h.pos.z - p.z) < 20) sfx.jump(); if (d === D[1] && ++p.c > 2) { d.vy *= 0.5; } if (d === h) p.c = 0; } }
        if (Math.hypot(p.x - h.pos.x, p.z - h.pos.z) > 90) continue; p.e = Math.max(0, p.e - dt * 1.4); const k = Math.sin(p.e * 18) * p.e * 0.32; pose(iPad, n++, p.x, p.y - 0.05, p.z, p.ry, 1 + k * 0.5, 1 - k);
      } iPad.count = n; iPad.visible = n > 0; iPad.instanceMatrix.needsUpdate = true;
      // canards de bain
      n = 0; let pres = 99; for (const o of M.tres) {
        if (pris[w].has(o.i) && !o.t) continue; const dx = o.x - h.pos.x, dz = o.z - h.pos.z, dh = Math.hypot(dx, dz); if (dh > 85) continue; let y = o.y + 0.25 + o.haut + Math.abs(Math.sin(t * 2.4 + o.i)) * 0.35, s = 1.05, ry = t * 1.3 + o.i;
        if (o.t) { o.t -= dt; const k = 1 - Math.max(0, o.t) / 0.7; y += k * 4; ry += k * 14; s *= 1.2 - k; if (o.t <= 0) { o.t = 0; continue; } }
        else { pres = Math.min(pres, dh); if (joue && dh < 2.3 && Math.abs(h.y + 1.6 - (o.haut + 1)) < 2.5) { o.t = 0.7; prends(w, o); } }
        pose(iTre, n, o.x, y, o.z, ry, s); P.set(o.x, y + 0.7, o.z); Q.copy(camera.quaternion); halo.setMatrixAt(n++, m4.compose(P, Q, S3.setScalar(3.6 + Math.sin(t * 4 + o.i) * 0.6)));
      } iTre.count = halo.count = n; iTre.visible = halo.visible = n > 0; iTre.instanceMatrix.needsUpdate = halo.instanceMatrix.needsUpdate = true;
      API.proche = Math.max(0, 1 - pres / 14); if (joue && pres < 13 && (indice -= dt) < 0) { indice = 3.5; if (D[1].onGround) { D[1].jump(); D[1].quack(); } sfx.move(); } // Citron a vu quelque chose !
      // petits animaux : curieux, un peu peureux ; ils sautent quand le caneton saute
      const bond = !h.onGround && h.vy > 4 && !saute; saute = !h.onGround; n = 0; for (const b of M.betes) {
        const dx = b.x - h.pos.x, dz = b.z - h.pos.z, dh = Math.hypot(dx, dz) || 1; if (dh > 75) continue; b.joie = Math.max(0, (b.joie || 0) - dt); b.t -= dt; let vx = 0, vz = 0, face = null;
        if (dh < 4.6) { if (!b.peur) { b.vh = Math.max(b.vh, 4.4); if (t - dernier > 1.2) { dernier = t; sfx.quack(1.9); } } b.peur = 1.1; } else b.peur = Math.max(0, b.peur - dt);
        if (b.peur > 0) { const k = w === 'ocean' ? [dz, -dx] : [dx, dz], v = 6.2 / dh; vx = (k[0] * 0.8 + dx * 0.5) * v; vz = (k[1] * 0.8 + dz * 0.5) * v; }
        else if (dh < 15) { face = Math.atan2(-dx, -dz); if (bond && dh < 13) b.vh = 5.6; if (w === 'city' && dh > 5.4) { vx = -dx / dh * 3.4; vz = -dz / dh * 3.4; } } // les poussins viennent voir
        else { const ox = b.x0 - b.x, oz = b.z0 - b.z, l = Math.hypot(ox, oz); if (l > 0.8) { vx = ox / l * 2.4; vz = oz / l * 2.4; } else if (b.t < 0) { b.t = 1.5 + Math.random() * 3; b.ry += (Math.random() - 0.5) * 2.4; if (Math.random() < 0.6) b.vh = 2.4; } }
        if (Math.hypot(b.x + vx * dt - b.x0, b.z + vz * dt - b.z0) > 9 && (vx * (b.x - b.x0) + vz * (b.z - b.z0)) > 0) vx = vz = 0;
        if (vx || vz) { const X = b.x + vx * dt, Z = b.z + vz * dt; if (!touche(X, Z, 0.5) && !dehors(X, Z)) { b.x = X; b.z = Z; b.y = W.heightAt(X, Z); } if (w !== 'ocean') face = Math.atan2(vx, vz); if (b.h <= 0) b.vh = w === 'ocean' ? 0.9 : 2.7; }
        if (b.joie > 0 && b.h <= 0) b.vh = 4 + Math.random() * 1.5; b.vh -= 15 * dt; b.h += b.vh * dt; if (b.h <= 0) { b.h = 0; b.vh = Math.max(0, b.vh); }
        if (face !== null) { let d = face - b.ry; d = Math.atan2(Math.sin(d), Math.cos(d)); b.ry += d * Math.min(1, dt * 8); } const q = b.h > 0 ? 1 + Math.min(0.14, Math.abs(b.vh) * 0.025) : 1 + Math.sin(t * 3 + b.x) * 0.025;
        pose(iBet, n++, b.x, b.y + b.h, b.z, b.ry, b.s * 1.12 / Math.sqrt(q), b.s * 1.12 * q, b.h > 0 && w !== 'ocean' ? -b.vh * 0.05 : 0, w === 'ocean' ? Math.sin(t * 9 + b.x) * (b.peur || b.joie ? 0.14 : 0.02) : 0);
      } iBet.count = n; iBet.visible = n > 0; iBet.instanceMatrix.needsUpdate = true;
      // jardins : ils poussent du centre vers le bord
      const L = []; let anime = false; S.forEach((s, i) => { if (fini[i] === -1 || s.st.world !== w || L.length > 9 || Math.hypot(s.anchor.x - h.pos.x, s.anchor.z - h.pos.z) > 72) return; L.push(i); if (t - fini[i] < 4) anime = true; }); const sig = w + L.join();
      if (sig !== sigF || anime) { sigF = anime ? '' : sig; n = 0; for (const i of L) for (const o of jardin(i)) { if (n >= 260) break; const k = Math.min(1, Math.max(0, (t - fini[i] - o.d * 0.16) / 0.9)), g = k >= 1 ? 1 : k <= 0 ? 0 : 1 + 2.4 * (k - 1) ** 3 + 1.4 * (k - 1) ** 2; if (g <= 0) continue; iFle.setColorAt(n, o.c); pose(iFle, n++, o.x, o.y, o.z, o.ry, o.s * Math.min(1, g), o.s * g); } iFle.count = n; iFle.visible = n > 0; iFle.instanceMatrix.needsUpdate = iFle.instanceColor.needsUpdate = true; }
      if (fete) { fete.t -= dt; const k = (9 - fete.t) / 2.2; onde.visible = k < 1; onde.scale.setScalar(1 + k * 46); onde.material.opacity = Math.max(0, 0.5 * (1 - k)); if (fete.t <= 0) fete = null; }
    },
  };
  function prends(w, o) {
    pris[w].add(o.i); garde(); sfx.good(); nT = pris[w].size; const tot = monde[w].tres.length; change(w, nT, tot, o);
    if (nT === tot) { sfx.win(); toast('🦆 Tous les canards de bain sont retrouvés ! 👑', 4200); } else if (nT === 5) toast('🦆 5 canards ! Bleuet gagne un chapeau de fête 🥳', 3200); else if (nT === 12) toast('🦆 Les derniers canards sont sur le GPS !', 3200);
  }
  return API;
}
