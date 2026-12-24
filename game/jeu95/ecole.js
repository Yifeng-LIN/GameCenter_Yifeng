// Décor détaillé : fichier chiffré (AES-GCM), ouvert avec le mot de passe donné à l’entrée du jeu.
import * as THREE from 'three';
import { share } from '../js/gfx/shared.js';

const ITER = 150000, N = 256, NL = 32, CLE = 'gcy_cle', VERSION = '?v=2'; // VERSION change avec le mot de passe
const F = {}, lis = (nom) => (F[nom] ||= fetch(new URL(`./data/${nom}.enc${VERSION}`, import.meta.url)).then((r) => { if (!r.ok) throw new Error('réseau'); return r.arrayBuffer(); }).catch((e) => { F[nom] = null; throw e; })); let MOT = '';

// 'PRV1' + sel (16) + iv (12) + données compressées et chiffrées
async function dechiffre(mot, nom = 'decor') {
  const b = new Uint8Array(await lis(nom)), k0 = await crypto.subtle.importKey('raw', new TextEncoder().encode(mot), 'PBKDF2', false, ['deriveKey']);
  const k = await crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt: b.slice(4, 20), iterations: ITER }, k0, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
  let z; try { z = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b.slice(20, 32) }, k, b.slice(32)); } catch (e) { return null; } MOT = mot;
  return new Response(new Blob([z]).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer();
}

// Demande le mot de passe (une seule fois par navigateur), puis rend le décor déchiffré.
export async function ouvre(titre = 'Game Center Yifeng') {
  let m = ''; try { m = localStorage.getItem(CLE) || ''; } catch (e) { /* navigation privée */ }
  let res; if (m) try { res = await dechiffre(m); } catch (e) { /* on redemandera */ } if (res) return res;
  const d = document.createElement('form'); d.id = 'porte'; d.innerHTML = `<b>${titre}</b><label for="mdp">Mot de passe</label><input id="mdp" type="password" autocomplete="current-password" autocapitalize="off" spellcheck="false"><small>Indice : dxmingziyoubian</small><button>Entrer</button><p role="alert"></p>`; document.body.append(d);
  const i = d.querySelector('input'), p = d.querySelector('p'), b = d.querySelector('button'); i.focus();
  return new Promise((ok) => { d.onsubmit = async (e) => {
    e.preventDefault(); const v = i.value.trim(); if (!v || b.disabled) return; b.disabled = true; p.textContent = 'Un instant…'; let r = null, err = 'Ce n’est pas le bon mot de passe.';
    try { r = await dechiffre(v) || (v !== v.toUpperCase() ? await dechiffre(v.toUpperCase()) : null); } catch (x) { err = 'Le jeu n’a pas pu se charger. Vérifie la connexion, puis réessaie.'; }
    b.disabled = false; if (!r) { p.textContent = err; i.select(); return; }
    try { localStorage.setItem(CLE, (v !== v.toUpperCase() && await dechiffre(v)) ? v : v.toUpperCase()); } catch (x) { /* rien */ } d.remove(); ok(r);
  }; });
}

const dans = (P, x, z) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i][1] > z) !== (P[j][1] > z) && x < (P[j][0] - P[i][0]) * (z - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) c = !c; return c; };

// Autre fichier fermé par le même mot de passe (après « ouvre »)
export async function prive(nom) { try { const r = await dechiffre(MOT, nom); return r && JSON.parse(new TextDecoder().decode(r)); } catch (e) { return null; } }

// En-tête du décor : ce qu’il remplace sur la carte
export function entete(b) {
  const n = new DataView(b).getUint32(0, true), E = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))); E.o = 4 + n; E.b = b;
  E.dedans = (x, z) => dans(E.site, x, z) && !E.garde.some(([x0, z0, x1, z1]) => x > x0 && x < x1 && z > z0 && z < z1); return E;
}
// Retire de la carte les bâtiments, clôtures, arbres et voitures que le décor remplace
export function degage(D, E) {
  // le long des rues relevées : couleurs vraies des maisons, clôtures à leur vraie place
  const Q = E.rue; if (Q) { for (const i in Q.pas) D.pas_[i] = Q.pas[i]; for (const i in Q.bat) D.bat[i][7] = Q.bat[i]; if (Q.ote) { const o = new Set(Q.ote); D.bat = D.bat.filter((b, i) => !o.has(i)); } const L = [], d = (x, z) => Q.zones.some((P) => dans(P, x, z)) && !Q.trous.some((P) => dans(P, x, z)); for (let i = 0; i < D.clo.length; i += 6) if (!d((D.clo[i] + D.clo[i + 2]) / 20, (D.clo[i + 1] + D.clo[i + 3]) / 20)) L.push(...D.clo.slice(i, i + 6)); D.clo = L.concat(Q.clo); D.bui = D.bui.concat(Q.bui); }
  D.bat = D.bat.filter(([o, rel]) => { let x = o[0], z = o[1], n = 1; for (let i = 0; i < rel.length; i += 2) { x += o[0] + rel[i]; z += o[1] + rel[i + 1]; n++; } return !E.dedans(x / n / 10, z / n / 10); });
  const C = []; for (let i = 0; i < D.clo.length; i += 6) if (!E.dedans((D.clo[i] + D.clo[i + 2]) / 20, (D.clo[i + 1] + D.clo[i + 3]) / 20)) C.push(...D.clo.slice(i, i + 6)); D.clo = C;
  const d = (x, z, r) => E.obs.some(([a, b, c, e, q, plein]) => { const u = c - a, v = e - b, l = u * u + v * v, t = l ? Math.min(1, Math.max(0, ((x - a) * u + (z - b) * v) / l)) : 0; return Math.hypot(x - a - u * t, z - b - v * t) < r + q; }) || E.pleins.some((P) => dans(P, x, z)) || E.libre.some(([a, b, q]) => Math.hypot(x - a, z - b) < q);
  for (const [k, pas, r] of [['arb', 5, 0.9], ['bui', 3, 1.2]]) { const L = [], A = D[k]; for (let i = 0; i < A.length; i += pas) { const x = A[i] / 10, z = A[i + 1] / 10; if (!(E.dedans(x, z) && d(x, z, r)) && !Q?.sols?.some((P) => dans(P, x, z))) L.push(...A.slice(i, i + pas)); } D[k] = L.concat(E[k].flat()); }
  D.voi = D.voi.filter(([x, z]) => !(E.dedans(x / 10, z / 10) && d(x / 10, z / 10, 2.6))); D.lam = D.lam.filter(([x, z]) => !(E.dedans(x / 10, z / 10) && d(x / 10, z / 10, 0.8)));
}

const ALPHA = 'vec4 px = texture(tE, vE); ';
async function matiere(b) {
  const im = await createImageBitmap(new Blob([b], { type: 'image/webp' }), { premultiplyAlpha: 'none' }), c = document.createElement('canvas'); c.width = N; c.height = N * NL; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0);
  const p = new Uint32Array(g.getImageData(0, 0, N, N * NL).data.buffer), d = new Uint32Array(N * N * NL); for (let l = 0; l < NL; l++) for (let y = 0; y < N; y++) d.set(p.subarray((l * N + N - 1 - y) * N, (l * N + N - y) * N), (l * N + y) * N);
  const t = new THREE.DataArrayTexture(new Uint8Array(d.buffer), N, N, NL); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true;
  const v = (sh) => { sh.vertexShader = 'attribute vec2 aE; attribute vec4 aT; varying vec3 vE; varying vec3 vT;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vE = vec3(aE, aT.w); vT = aT.xyz / 110.;'); };
  const m = new THREE.MeshStandardMaterial({ roughness: 0.9 }); m.name = 'ecole';
  m.onBeforeCompile = (sh) => { share(sh, { tE: { value: t } }); v(sh); sh.fragmentShader = 'precision highp sampler2DArray; uniform sampler2DArray tE; varying vec3 vE; varying vec3 vT; float cE = 0.;\n' + sh.fragmentShader
    .replace('#include <color_fragment>', `${ALPHA} cE = floor(vE.z + .5); if (px.a < mix(.45, .22, smoothstep(12., 70., length(vFogW - cameraPosition)))) discard; diffuseColor.rgb *= px.rgb * vT;`)
    .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n if (cE == 12.) roughnessFactor = .09; else if (cE == 6. || cE == 8. || cE == 18. || cE == 19.) roughnessFactor = .5; else if (cE == 5.) roughnessFactor = .62;')
    .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n if (cE == 12.) metalnessFactor = .35;'); };
  const o = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }); o.onBeforeCompile = (sh) => { sh.uniforms.tE = { value: t }; v(sh); sh.fragmentShader = 'precision highp sampler2DArray; uniform sampler2DArray tE; varying vec3 vE; varying vec3 vT;\n' + sh.fragmentShader.replace('#include <map_fragment>', ALPHA + 'if (px.a < .4) discard;'); };
  return [m, o];
}

// Pose le décor : maillages, obstacles, perron et terrasse où l’on peut monter
export async function pose(W, scene, E) {
  const { b, o } = E, [mat, ombre] = await matiere(new Uint8Array(b, o + E.im[0], E.im[1])), G = new THREE.Group(); G.name = 'ecole'; const ec = {};
  for (const m of E.m) {
    const g = new THREE.BufferGeometry(), n = m.v; g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(b, o + m.p, n * 3), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(b, o + m.q, n * 4), 4, true)); g.setAttribute('aE', new THREE.BufferAttribute(new Float32Array(b, o + m.u, n * 2), 2)); g.setAttribute('aT', new THREE.BufferAttribute(new Uint8Array(b, o + m.c, n * 4), 4)); g.setIndex(new THREE.BufferAttribute(n < 65536 ? Uint16Array.from(new Uint32Array(b, o + m.i, m.t)) : new Uint32Array(b, o + m.i, m.t), 1));
    const q = new THREE.Mesh(g, mat); q.name = m.n; q.customDepthMaterial = ombre; q.castShadow = q.receiveShadow = true; q.position.set(m.a[0], m.z - 64, m.a[1]); q.updateMatrix(); q.matrixAutoUpdate = false; q.userData.seul = true; ec[m.n] = +(W.sol.at(...m.a) - m.z + 64).toFixed(2); G.add(q);
  }
  scene.add(G); W.ecole = { G, ec, E };
  // clôtures et bâtiments lointains : inutile de les dessiner
  for (const q of G.children) { q.geometry.computeBoundingSphere(); q.loin = q.geometry.boundingSphere.radius + (q.name[0] === 'q' ? 520 : 1000); }
  W.ecole.maj = (c) => { for (const q of G.children) q.visible = Math.hypot(q.position.x - c.position.x, q.position.z - c.position.z) < q.loin; };
  for (const [x, z, X, Z, r, cam] of E.obs) { W.mur.ajoute(x, z, X, Z, r); if (cam) W.bat.ajoute(x, z, X, Z, r); }
  const T = E.etages.map(([x, z, X, Z, w, a, c]) => { const l = Math.hypot(X - x, Z - z); return { x, z, l, u: (X - x) / l, v: (Z - z) / l, w: w / 2, a: a - 64, c: c - 64 }; }), x0 = Math.min(...T.map((t) => t.x)) - 60, x1 = Math.max(...T.map((t) => t.x)) + 60, z0 = Math.min(...T.map((t) => t.z)) - 60, z1 = Math.max(...T.map((t) => t.z)) + 60, y = W.y;
  W.y = (x, z) => { let h = y(x, z); if (x < x0 || x > x1 || z < z0 || z > z1) return h; for (const t of T) { const a = x - t.x, c = z - t.z, s = a * t.u + c * t.v; if (s < 0 || s > t.l || Math.abs(a * t.v - c * t.u) > t.w) continue; h = Math.max(h, t.a + (t.c - t.a) * s / t.l); } return h; };
}
