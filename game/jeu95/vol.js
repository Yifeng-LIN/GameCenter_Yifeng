// La vraie route du ciel, du bord de la ville jusqu’au bureau (11 km) : sol, toits et relief de l’IGN, arbres mesurés au laser.
// Chargée seulement quand on monte dans le drone. Tout est à sa vraie place : 1,6 unité par mètre, comme la ville.
import * as THREE from 'three';
import { share, rng } from '../js/gfx/shared.js';

const V3 = THREE.Vector3, url = (f) => new URL('./vol/' + f, import.meta.url).href;
export const AXE = [[96, 1536], [-304, 3616], [-1024, 6336], [-1744, 9056], [-2464, 11936], [-3184, 14976], [-3760, 17536], [-3894, 18840]];
let V = null, enCours = null;

export function chargeVol(scene, sol, loin) {
  return (enCours ||= (async () => {
    const D = await (await fetch(url('vol.json'))).json(), L = new THREE.TextureLoader(), img = (f) => L.loadAsync(url(f)).then((t) => { t.colorSpace = THREE.SRGBColorSpace; t.flipY = false; t.anisotropy = 4; return t; });
    const [large, ...fins] = await Promise.all([img('large.webp'), ...D.t.map((_, i) => img(`f${i}.webp`))]);
    V = await construit(scene, sol, D, large, fins, loin); return V;
  })().catch((e) => { enCours = null; throw e; }));
}

async function construit(scene, sol, D, large, fins, loin) {
  const G = new THREE.Group(); G.name = 'vol'; G.visible = false; scene.add(G); const souffle = () => new Promise((r) => setTimeout(r, 0)), carres = [];
  // la photo du ciel est déjà éclairée : on la rend un peu plus vive et à peine ombrée
  const matiere = (t) => { const m = new THREE.MeshLambertMaterial({ map: t }); m.color.setScalar(1.18); m.defines = { NO_FADE: 1 }; return m; };
  const mets = (g, m, ombre) => { g.computeBoundingSphere(); const o = new THREE.Mesh(g, m); o.userData.seul = true; o.receiveShadow = !!ombre; o.matrixAutoUpdate = false; G.add(o); carres.push(o); return o; };
  const [x0, z0, x1, z1] = D.large, { n, m, a } = D.h, gx = (x1 - x0) / n, gz = (z1 - z0) / m, H = (i, j) => a[Math.min(m - 1, Math.max(0, j)) * n + Math.min(n - 1, Math.max(0, i))] / 10;
  const bil = (F, w, h, u, v) => { u = Math.min(w - 1.001, Math.max(0, u)); v = Math.min(h - 1.001, Math.max(0, v)); const i = Math.floor(u), j = Math.floor(v), p = u - i, q = v - j, k = j * w + i; return ((F[k] * (1 - p) + F[k + 1] * p) * (1 - q) + (F[k + w] * (1 - p) + F[k + w + 1] * p) * q) / 10; };
  const T = D.t, dansFin = (x, z, b = 0) => T.find(({ b: q }) => x > q[0] + b && x < q[2] - b && z > q[1] - 0.01 && z <= q[3] + 0.01);
  const nu = (x, z) => { const t = dansFin(x, z); return t ? bil(t.h, t.n, t.n, (x - t.b[0]) / (t.b[2] - t.b[0]) * (t.n - 1), (z - t.b[1]) / (t.b[3] - t.b[1]) * (t.n - 1)) : bil(a, n, m, (x - x0) / gx - 0.5, (z - z0) / gz - 0.5); };
  // place du bureau : bien plate, un peu au-dessus du sol
  const [fx, fz] = AXE[7], PR = 30, FY = Math.max(...[0, 1, 2, 3, 4, 5, 6, 7].map((i) => nu(fx + Math.sin(i * 0.785) * PR, fz + Math.cos(i * 0.785) * PR)), nu(fx, fz)) + 0.6, at = (x, z) => (Math.hypot(x - fx, z - fz) < PR ? FY : nu(x, z));
  const grille = (nx, nz, X0, Z0, dx, dz, h, uv, garde) => { const p = [], u = [], ix = []; for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const x = X0 + i * dx, z = Z0 + j * dz; p.push(x, h(x, z, i, j), z); u.push(...uv(x, z)); } for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { if (garde && !garde(X0 + i * dx, Z0 + j * dz)) continue; const k = j * (nx + 1) + i; ix.push(k, k + nx + 1, k + 1, k + 1, k + nx + 1, k + nx + 2); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setIndex(ix); g.computeVertexNormals(); return g; };
  // grand fond : plus bas sous la bande précise, et rien sous la ville du jeu
  const mL = matiere(large), P = 34; for (let j = 0; j < m; j += P) for (let i = 0; i < n; i += P) { const nx = Math.min(P, n - i), nz = Math.min(P, m - j), g = grille(nx, nz, x0 + i * gx, z0 + j * gz, gx, gz, (x, z) => nu(x, z) - (dansFin(x, z, -20) ? 5 : 0), (x, z) => [(x - x0) / (x1 - x0), (z - z0) / (z1 - z0)], (x, z) => (z > sol.lz - 4 || Math.abs(x + gx / 2) > sol.lx + gx) && !(dansFin(x, z, 4) && dansFin(x + gx, z + gz, 4))); if (g.index.count) mets(g, mL); if (!(i % (P * 3))) await souffle(); }
  T.forEach((t, k) => { const [a0, b0, a1, b1] = t.b, w = t.n - 1; mets(grille(w, w, a0, b0, (a1 - a0) / w, (b1 - b0) / w, (x, z, i, j) => t.h[j * t.n + i] / 10, (x, z) => [(x - a0) / (a1 - a0), (z - b0) / (b1 - b0)]), matiere(fins[k]), true); }); await souffle();
  // immeubles et maisons : murs avec fenêtres dessinées, toit pris dans la photo
  const mur = new THREE.MeshLambertMaterial({ vertexColors: true }); mur.defines = { NO_FADE: 1 };
  mur.onBeforeCompile = (sh) => { share(sh); sh.vertexShader = 'attribute vec2 aM; varying vec2 vM;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vM = aM;'); sh.fragmentShader = 'varying vec2 vM;\n' + sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n { vec2 c = vM / vec2(4.2, 4.6), f = fract(c), d = fwidth(c); float n = max(d.x, d.y), w = smoothstep(.28 - d.x, .28 + d.x, f.x) * smoothstep(.72 + d.x, .72 - d.x, f.x) * smoothstep(.3 - d.y, .3 + d.y, f.y) * smoothstep(.76 + d.y, .76 - d.y, f.y); w = mix(w, .2, smoothstep(.35, .9, n)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.09, .12, .16), w * .82); }'); };
  const COUL = [0xe9e2d3, 0xd9cdb8, 0xf1ede4, 0xc9b79c, 0xb9a48c, 0xdcd8d0, 0xc4b8aa, 0xb07f63].map((c) => new THREE.Color(c)), R = rng(77), tas = new Map(), VX = new THREE.Vector2(), I0 = D.bat.length - D.tours;
  D.bat.forEach((b, i) => {
    let x = 0, z = 0; const C = []; for (let k = 2; k < b.length; k += 2) { x += b[k]; z += b[k + 1]; C.push(new THREE.Vector2(x / 10, z / 10)); } if (THREE.ShapeUtils.area(C) < 0) C.reverse(); const y = b[0] / 10, h = y + b[1] / 10, tour = i >= I0, t = tour ? null : dansFin(C[0].x, C[0].y), id = tour ? 'T' : t ? T.indexOf(t) : 'L', q = tas.get(id) || { p: [], c: [], m: [], i: [], tp: [], tu: [], ti: [], t }; tas.set(id, q); const c = tour ? VX && new THREE.Color(0x9fb3c4) : COUL[Math.floor(R() * 8)], v = 0.86 + R() * 0.2; let l = 0;
    for (let k = 0; k < C.length; k++) { const A = C[k], B = C[(k + 1) % C.length], d = A.distanceTo(B), o = q.p.length / 3; q.p.push(A.x, y - 4, A.y, B.x, y - 4, B.y, B.x, h, B.y, A.x, h, A.y); for (let s = 0; s < 4; s++) q.c.push(c.r * v, c.g * v, c.b * v); q.m.push(l, -4, l + d, -4, l + d, h - y, l, h - y); l += d; q.i.push(o, o + 2, o + 1, o, o + 3, o + 2); }
    const o = q.tp.length / 3, B = t ? t.b : D.large; for (const p of C) { q.tp.push(p.x, h, p.y); q.tu.push((p.x - B[0]) / (B[2] - B[0]), (p.y - B[1]) / (B[3] - B[1])); } for (const f of THREE.ShapeUtils.triangulateShape(C, [])) q.ti.push(o + f[0], o + f[2], o + f[1]);
  }); await souffle();
  const geo = (p, i) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(i); return g; };
  for (const [id, q] of tas) { const g = geo(q.p, q.i); g.setAttribute('color', new THREE.Float32BufferAttribute(q.c, 3)); g.setAttribute('aM', new THREE.Float32BufferAttribute(q.m, 2)); g.computeVertexNormals(); mets(g, mur, true).castShadow = id !== 'T' && id !== 'L'; const r = geo(q.tp, q.ti); r.setAttribute('uv', new THREE.Float32BufferAttribute(q.tu, 2)); r.computeVertexNormals(); mets(r, matiere(id === 'T' || id === 'L' ? large : fins[id]), true); }
  await souffle();
  // arbres : boules de feuillage à leur vraie place et à leur vraie hauteur
  const boule = new THREE.IcosahedronGeometry(1, 1), feu = new THREE.MeshLambertMaterial({ color: 0xffffff }), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), c = new THREE.Color(); feu.defines = { NO_FADE: 1 }; { const p = boule.attributes.position; for (let i = 0; i < p.count; i++) { const k = 0.86 + 0.24 * Math.sin(p.getX(i) * 9.1 + p.getY(i) * 7.3 + p.getZ(i) * 8.7); p.setXYZ(i, p.getX(i) * k, p.getY(i) * k, p.getZ(i) * k); } boule.computeVertexNormals(); }
  const lots = T.map(() => []); for (let i = 0; i < D.arb.length; i += 4) { const x = D.arb[i] / 10, z = D.arb[i + 1] / 10, k = T.findIndex(({ b }) => z >= b[1] && z < b[3]); if (k >= 0) lots[k].push([x, D.arb[i + 2] / 10, z, D.arb[i + 3] / 10]); }
  for (const L of lots) { if (!L.length) continue; const im = new THREE.InstancedMesh(boule, feu, L.length); L.forEach(([x, y, z, h], i) => { const r = Math.min(7.5, h * 0.36) * (0.9 + R() * 0.25); im.setMatrixAt(i, M.compose(new V3(x, y + h * 0.58, z), Q.setFromAxisAngle(new V3(0, 1, 0), R() * 6), new V3(r, h * 0.46, r))); im.setColorAt(i, c.setHSL(0.22 + R() * 0.09, 0.42, 0.19 + R() * 0.1)); }); im.computeBoundingSphere(); im.castShadow = true; im.userData.seul = true; G.add(im); carres.push(im); }
  // au loin, une plaine de la couleur de la brume : on ne voit jamais le bord du monde
  { const g = new THREE.PlaneGeometry(46000, 46000).rotateX(-Math.PI / 2), o = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ color: 0x5b6b52 })); o.material.defines = { NO_FADE: 1 }; o.position.set(-1500, -46, 13000 + 23000 * 0.44); o.userData.seul = true; G.add(o); }
  // la campagne simple du bord de la ville laisse la place à la vraie
  const plein = loin.geometry.index.clone(), p = loin.geometry.attributes.position, coupe = []; for (let i = 0; i < plein.count; i += 3) { let s = 0; for (let k = 0; k < 3; k++) { const v = plein.getX(i + k); if (p.getZ(v) > sol.lz + 1) s++; } if (!s) coupe.push(plein.getX(i), plein.getX(i + 1), plein.getX(i + 2)); }
  const F = { G, at, fin: { x: fx, y: FY, z: fz, r: PR, a: Math.atan2(fx - AXE[6][0], fz - AXE[6][1]) }, montre(v) { G.visible = v; loin.geometry.setIndex(v ? coupe : plein); }, maj(cam) { for (const o of carres) { const s = o.isInstancedMesh ? o.boundingSphere : o.geometry.boundingSphere; o.visible = s.center.distanceTo(cam.position) < s.radius + (o.isInstancedMesh ? 1500 : 5200); } } };
  return F;
}
