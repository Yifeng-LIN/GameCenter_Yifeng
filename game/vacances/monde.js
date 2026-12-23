// La Base de Vacances : une seule grande carte. Au nord la montagne et sa piste de ski, au milieu le village,
// à l’est le circuit de 4x4, à l’ouest les tyroliennes, au sud la plage, la mer et l’île au phare.
// Le moteur (rendu, terrain, eau, végétation) est celui de La Cité des Canetons, dans ../js/gfx/.
import * as THREE from 'three';
import { Land, makeWater, makeRoad } from '../js/gfx/land.js';
import { ridge, noise, fbm, smooth, lerp, rng, tex, matTex, share } from '../js/gfx/shared.js';
import { scatter, place, batch, addMats, material } from '../js/gfx/flora.js';
import { FETE, parc, pres as presFete, presTrain } from './manege.js';
import '../js/gfx/town.js';

const V3 = THREE.Vector3, TAU = Math.PI * 2;
const col = (h) => new THREE.Color(h);

// ---------- matières propres aux vacances ----------
const verni = (color, r = 0.28, cc = 0.8) => new THREE.MeshPhysicalMaterial({ color, roughness: r, clearcoat: cc, clearcoatRoughness: 0.12, vertexColors: true });
export const peinture = (color) => { const m = verni(color); m.name = 'carros'; m.defines.NO_FADE = 1; return m; };
addMats({
  carros: () => verni(0xe2342c),
  neige: () => new THREE.MeshStandardMaterial({ color: 0xf6f9ff, roughness: 0.72, vertexColors: true }),
  glace: () => new THREE.MeshStandardMaterial({ color: 0xd9f1ff, roughness: 0.08, metalness: 0.1, vertexColors: true, envMapIntensity: 1.5 }),
  gonfle: () => new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.38, clearcoat: 0.4, clearcoatRoughness: 0.2, vertexColors: true }),
  sablem: () => new THREE.MeshStandardMaterial({ color: 0xe3c58c, roughness: 0.95, vertexColors: true }),
  feuillage: () => { const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6, side: THREE.DoubleSide, vertexColors: true }); return m; },
  metalr: () => new THREE.MeshStandardMaterial({ color: 0xa8542c, roughness: 0.55, metalness: 0.35, vertexColors: true }),
  lueur: () => { const m = new THREE.MeshStandardMaterial({ color: 0xffe9a8, emissive: 0xffc861, emissiveIntensity: 1.7, roughness: 0.5 }); return m; },
  cristal: () => new THREE.MeshPhysicalMaterial({ color: 0x7ad7ff, emissive: 0x2a9dff, emissiveIntensity: 0.55, roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.08, flatShading: true }),
  tissu2: () => new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.95, vertexColors: true }),
  etoile: () => new THREE.MeshStandardMaterial({ color: 0xffc21a, roughness: 0.25, metalness: 0.35, emissive: 0xff9500, emissiveIntensity: 0.55, vertexColors: true }),
  fanion: () => new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.8, side: THREE.DoubleSide, vertexColors: true }),
  palme: () => {
    const m = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide, vertexColors: true });
    m.onBeforeCompile = (sh) => { share(sh); sh.vertexShader = 'uniform float uTime;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      { vec2 ip = vec2(0.);\n#ifdef USE_INSTANCING\n ip = instanceMatrix[3].xz;\n#endif
        float a = length(position.xz) * .2; transformed.y += sin(uTime * 1.7 + ip.x + position.x * .8) * .22 * a; transformed.x += sin(uTime * 1.1 + ip.y + position.z * .5) * .2 * a; }`);
      sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>', 'float faceDirection = 1.; vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;'); };
    m.customProgramCacheKey = () => 'palme'; return m;
  },
  // les sapins de la forêt, avec la neige posée sur le dessus des branches
  feuilleneige: () => {
    const o = material('feuille'), m = o.clone();
    m.onBeforeCompile = (sh) => { o.onBeforeCompile(sh); sh.fragmentShader = sh.fragmentShader.replace('#include <alphatest_fragment>', `#include <alphatest_fragment>
      { float n = clamp(vColor.g * 1.7 - .22, 0., 1.); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.86, .91, 1.) * (.62 + .45 * vColor.g), n * .86); }`); };
    m.customProgramCacheKey = () => 'feuilleneige'; return m;
  },
});

// ---------- plan de la carte ----------
export const VILLAGE = { x: 0, z: 20 };
export const PISTE = { haut: -545, bas: -66 };
export const RIVAGE = 118;
export const ILE = { x: 118, z: 224 };
export const SINGES = { x: 345, z: 262, r: 74 };  // l’île aux singes et ses arbres géants
export const pisteX = (z) => 58 * Math.sin((z - PISTE.bas) * 0.0172) * smooth(0, -60, z - PISTE.bas);
export const pisteY = (z) => { const t = (PISTE.bas - z) / (PISTE.bas - PISTE.haut), u = Math.max(0, Math.min(1, t)); return 3 + 142 * (u + 0.017 * Math.sin(u * TAU * 4)) * smooth(-0.02, 0.06, t); };
export const pisteDir = (z) => Math.atan2(pisteX(z + 2) - pisteX(z - 2), 4);
// trois pistes : elles partent du même sommet, s’écartent dans la montagne et se retrouvent en bas
const ecartP = (z) => { const t = (PISTE.bas - z) / (PISTE.bas - PISTE.haut); return smooth(0.03, 0.38, t) * smooth(0.985, 0.62, t); };
const branche = (x0, a, w) => (z) => { const b = ecartP(z); return pisteX(z) * (1 - b) + (x0 + a * Math.sin(z * w)) * b; };
const dirDe = (f) => (z) => Math.atan2(f(z + 2) - f(z - 2), 4);
export const PISTES = [{ x: pisteX, dir: pisteDir }, { x: branche(-128, 26, 0.040) }, { x: branche(122, 24, 0.047) }]; for (const q of PISTES) q.dir ||= dirDe(q.x);
const bosse = (k, x, z) => { const b = ecartP(z); return k === 1 ? b * smooth(-330, -300, z) * smooth(-190, -220, z) * Math.sin(x * 0.42) * Math.sin(z * 0.30) * 0.75 : k === 2 ? b * 3.4 * Math.sin((PISTE.bas - z) * 0.082) : 0; };
const presPiste = (x, z) => { let d = 1e9, k = 0; const Z = Math.max(z, PISTE.haut); for (let i = 0; i < 3; i++) { const e = Math.abs(x - PISTES[i].x(Z)); if (e < d) { d = e; k = i; } } return [d, k]; };
// trois pistes de luge, côte à côte sur la montagne de l’ouest
const LG = [[-226, 17, 0.060], [-296, 21, 0.071], [-368, 22, 0.083]];
export const LUGE = { haut: -500, bas: -104 };
const lx = (k, z) => LG[k][0] + LG[k][1] * Math.sin((z - LUGE.bas) * LG[k][2]) * smooth(LUGE.bas - 8, LUGE.bas - 60, z) * smooth(LUGE.haut + 6, LUGE.haut + 50, z), ly = (k, z) => { const t = Math.max(0, Math.min(1, (LUGE.bas - 26 - z) / (LUGE.bas - 26 - LUGE.haut))); return 9 + (104 + k * 14) * Math.pow(t, 1.12); };
export const LUGES = LG.map((_, k) => { const P = []; for (let z = LUGE.haut; z <= LUGE.bas; z += 1.5) P.push(new V3(lx(k, z), ly(k, z), z)); return P; });
const presLuge = (x, z) => { let d = 1e9, k = 0; if (z > LUGE.haut - 12 && z < LUGE.bas + 12 && x < -180) { const Z = Math.max(LUGE.haut, Math.min(LUGE.bas, z)); for (let i = 0; i < 3; i++) { const f = (lx(i, Z + 1) - lx(i, Z - 1)) / 2, e = Math.hypot(Math.abs(x - lx(i, Z)) / Math.hypot(1, f), z - Z); if (e < d) { d = e; k = i; } } } return [d, k]; };
const CIRC = [[122, 14], [128, -34], [156, -84], [206, -108], [252, -92], [272, -54], [318, -40], [346, 0], [330, 48], [282, 66], [244, 40], [206, 28], [180, 56], [146, 58]];
const BOSSES = [0.13, 0.42, 0.50, 0.76];       // sauts, en fraction du tour
export const circuit = new THREE.CatmullRomCurve3(CIRC.map(([x, z]) => new V3(x, 0, z)), true, 'centripetal');
export const CS = circuit.getSpacedPoints(420); CS.pop();
export const CL = circuit.getLength();
// les deux autres circuits : la forêt et la plage à l’ouest, le col enneigé au nord-est
const fermeC = (pts, bosses, sol, neige) => { const c = new THREE.CatmullRomCurve3(pts.map(([x, z]) => new V3(x, 0, z)), true, 'centripetal'), S = c.getSpacedPoints(420); S.pop(); const X = S.map((p) => p.x), Z = S.map((p) => p.z); return { CS: S, CL: c.getLength(), bosses, sol, neige, box: [Math.min(...X), Math.min(...Z), Math.max(...X), Math.max(...Z)] }; };
export const CIRCUITS = [
  { CS, CL, bosses: BOSSES, sol: (x, z) => 3.2 + 9 * smooth(0.25, 0.75, noise(x * 0.013 + 2, z * 0.013 + 5)), box: [118, -112, 350, 70] },
  fermeC([[-112, 34], [-128, 62], [-166, 56], [-212, 36], [-262, 44], [-306, 76], [-350, 88], [-384, 56], [-372, 4], [-330, -34], [-318, -70], [-272, -84], [-226, -34], [-186, -52], [-146, -78], [-112, -48], [-122, -4]], [0.10, 0.33, 0.47, 0.63, 0.80, 0.92], (x, z) => 3.2 + 10 * smooth(0.3, 0.72, noise(x * 0.015 + 7, z * 0.015 + 1)) * smooth(84, 40, z), false),
  fermeC([[196, -178], [252, -166], [318, -178], [366, -220], [340, -268], [286, -262], [262, -296], [304, -330], [366, -350], [376, -412], [326, -448], [264, -430], [226, -392], [240, -340], [206, -300], [214, -246], [184, -214]], [0.08, 0.27, 0.45, 0.60, 0.74, 0.90], (x, z) => 17 + 60 * smooth(-160, -450, z) + 6 * noise(x * 0.02, z * 0.02), true),
];
const presDe = (C, x, z) => { let d = 1e9, k = 0; const S = C.CS; for (let i = 0; i < S.length; i++) { const p = S[i], q = (p.x - x) ** 2 + (p.z - z) ** 2; if (q < d) { d = q; k = i; } } return [Math.sqrt(d), k]; };
const presCirc = (x, z, m = 44) => { let b = [99, 0, 0]; CIRCUITS.forEach((C, i) => { if (x < C.box[0] - m || x > C.box[2] + m || z < C.box[1] - m || z > C.box[3] + m) return; const q = presDe(C, x, z); if (q[0] < b[0]) b = [q[0], q[1], i]; }); return b; };
// parcours dans les arbres : trois tyroliennes et deux ponts de singe
export const ACRO = {
  tours: [{ x: -78, z: 2, y: 60 }, { x: -238, z: -66, y: 36 }, { x: -262, z: -8, y: 36 }, { x: -206, z: 74, y: 21 }, { x: -168, z: 98, y: 21 }, { x: -136, z: 104, y: 21 }, { x: -110, z: 101, y: 21 }],
  fin: { x: -52, z: 102, y: 6.2 },
};
const enCirc = (x, z) => x > 90 && x < 380 && z > -145 && z < 100;

export function construit(scene, R) {
  const W = { col: [], anim: [] }, root = new THREE.Group(); scene.add(root); W.root = root;
  const collide = (x, z, r) => W.col.push({ x, z, r });
  const chemin = (pts) => new THREE.CatmullRomCurve3(pts.map(([x, z]) => new V3(x, 0, z)), false, 'centripetal').getSpacedPoints(Math.max(20, Math.round(pts.reduce((s, p, i) => s + (i ? Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]) : 0), 0) / 1.2)));
  const routes = [chemin([[0, 4], [2, -16], [-3, -34], [0, -50]]), chemin([[16, 18], [44, 10], [76, 16], [106, 8]]), chemin([[0, 36], [-3, 54], [3, 74], [0, 94]]), chemin([[-16, 20], [-34, 26], [-54, 16], [-68, 12]]), chemin([[60, 13], [63, 22], [69, 33], [76, 46]])];

  // ---------- terrain ----------
  const relief = (x, z, clear) => {
    const base = 2.6 * smooth(104, 72, z);
    let h = base + smooth(6, 42, clear) * (fbm(x * 0.016 + 3, z * 0.016 + 8, 4) * 15 - 4) * smooth(112, 70, z) + smooth(4, 14, clear) * (fbm(x * 0.06, z * 0.06, 3) - 0.42) * smooth(100, 80, z);
    // montagne : elle suit la piste, puis s’élève en pics derrière
    const m = smooth(-44, -96, z);
    if (m > 0) {
      const [d, kp] = presPiste(x, z), py = pisteY(z) + bosse(kp, x, z) * smooth(40, 24, d), side = smooth(30, 250, d), wild = smooth(28, 90, d) * smooth(-70, -210, z - Math.max(0, d - 120) * 0.35);
      let y = lerp(py, py * 0.32, side) + wild * (ridge(x * 0.0075 + 4, z * 0.0075 + 2, 4) * 74 - 22) + smooth(26, 40, d) * (fbm(x * 0.05, z * 0.05, 3) - 0.35) * 5;
      if (d < 40) y += (Math.min(d, 24) / 24) ** 2 * 2.6 + smooth(20, 27, d) * 1.6 - smooth(28, 40, d) * 2.5;
      y += smooth(PISTE.haut - 25, PISTE.haut - 210, z) * (60 + ridge(x * 0.005, z * 0.005 + 7, 4) * 210);
      h = lerp(h, y, m * (enCirc(x, z) ? smooth(-100, -145, z) : 1) * (1 - smooth(60, 120, Math.abs(x)) * smooth(-150, -90, z)));
    }
    { const [d, k, i] = presCirc(x, z), C = CIRCUITS[i], R1 = i ? 38 : 26; if (d < R1) { const t = k / C.CS.length; let y = C.sol(x, z); for (const b of C.bosses) y += 2.7 * Math.exp(-((((t - b) * C.CL) / 6.5) ** 2)); h = lerp(y, h, smooth(8.5, R1, d)); } }
    { const [d, k] = presLuge(x, z); if (d < 26) h = lerp(ly(k, Math.max(LUGE.haut, Math.min(LUGE.bas, z))) - 3, h, smooth(8, 26, d)); }
    for (const [cx, cz, r, y] of PLATS) { const d = Math.hypot(x - cx, z - cz); if (d < r * 1.7) h = lerp(y, h, smooth(r, r * 1.7, d)); }
    // pics lointains tout autour, sauf vers la mer
    const e = Math.max(Math.abs(x), -z - 150), f = smooth(330, 760, e) * smooth(150, -30, z);
    h += f * (30 + ridge(x * 0.0034 + 4.2, z * 0.0034 + 1.7, 3) * 300) * (1 - smooth(900, 1250, e)) * smooth(12, 70, presLuge(x, z)[0]);
    // plage puis fond de la mer, et l’île
    const s = z - RIVAGE + (noise(x * 0.03, 4) - 0.5) * 12 + (noise(x * 0.11, z * 0.05) - 0.5) * 2;
    if (s > -34) h = lerp(h, Math.max(-7, s < 0 ? -0.35 - s * 0.055 : -0.35 - s * 0.075), smooth(-34, -16, s));
    const i = Math.hypot(x - ILE.x, z - ILE.z) + (noise(x * 0.07, z * 0.07) - 0.5) * 7; if (i < 46) h = Math.max(h, lerp(3.4, -3.2, smooth(8, 42, i)));
    { const j = Math.hypot(x - SINGES.x, z - SINGES.z) + (noise(x * 0.04 + 3, z * 0.04) - 0.5) * 16; if (j < SINGES.r + 6) h = Math.max(h, lerp(6.5, -5, smooth(18, SINGES.r + 4, j)) + (fbm(x * 0.05, z * 0.05, 3) - 0.4) * 5 * smooth(SINGES.r, 40, j)); }
    return h;
  };
  const PLATS = [[0, 20, 24, 2.6], [0, -52, 13, 3], [0, PISTE.haut - 8, 15, 145], [112, 8, 13, 3.2], [-78, 6, 11, 2.7], [84, -80, 17, 4], [FETE.x, FETE.z, FETE.r, FETE.y]];
  const land = W.land = new Land(root, {
    cx: 0, cz: -150, half: 420, step: 2.8, far: 1500, roads: routes, roadW: 3.4, keep: PLATS.map(([x, z, r]) => [x, z, r]), details: ['herbe', 'sable', 'roche'], tall: 0.85, height: relief,
    color(x, z, h, ny, clear, road, o) {
      const n1 = fbm(x * 0.021 + 40, z * 0.021, 3), n2 = noise(x * 0.13, z * 0.13), c = o.c, T = (r, g, b) => TMP.setRGB(r, g, b);
      c.setRGB(0.105, 0.245, 0.042).lerp(T(0.215, 0.315, 0.052), smooth(0.38, 0.66, n1)).lerp(T(0.055, 0.18, 0.045), smooth(0.52, 0.3, n1) * 0.7); c.multiplyScalar(0.88 + n2 * 0.24);
      let dirt = (1 - smooth(0.1, 1.5 + n2 * 1.6, road)) * 0.85, piste = 0; const [cz, , ci] = presCirc(x, z, 20), glacee = cz < 14 && CIRCUITS[ci].neige; if (cz < 14) { piste = 1 - smooth(7.2, 9.4 + n2, cz); dirt = Math.max(dirt, piste); }
      c.lerp(T(0.36, 0.235, 0.125).multiplyScalar(1 - 0.22 * Math.exp(-(((cz - 2.6) / 1.1) ** 2)) - 0.12 * n2), dirt);
      const s = z - RIVAGE + (noise(x * 0.03, 4) - 0.5) * 12, i = Math.hypot(x - ILE.x, z - ILE.z);
      let sand = Math.max(smooth(-36, -29, s + n2 * 6 - (1 - smooth(4, 9, clear)) * 0), smooth(0.1, -0.2, h)); if (i < 50 || Math.hypot(x - SINGES.x, z - SINGES.z) < SINGES.r + 14) sand = smooth(1.9, 1.2, h + n2 * 0.5);
      c.lerp(T(0.74, 0.60, 0.385), sand); const wet = smooth(-0.1, -0.42, h); c.multiplyScalar(1 - wet * 0.4);
      const nl = Math.max(smooth(-38, -56, z + (n1 - 0.5) * 34 + Math.max(0, Math.abs(x) - 60) * 0.95), smooth(34, 50, h + (n1 - 0.5) * 24)) * (1 - sand), enp = (presPiste(x, z)[0] < 27 || presLuge(x, z)[0] < 12) && z < -50 && z > PISTE.haut - 22 || Math.hypot(x - 84, z + 80) < 18;
      const rock = Math.max(smooth(0.84, 0.64, ny) * smooth(4, 12, h), 0) * (enp ? 0 : 1 - piste); c.lerp(T(0.30, 0.285, 0.275), rock);
      const snow = (enp ? 1 : nl * smooth(0.42, 0.72, ny + (n2 - 0.5) * 0.2)) * (cz < 14 && !glacee ? 1 - piste : 1); c.lerp(T(0.83, 0.89, 0.99), snow); if (glacee) c.lerp(T(0.50, 0.60, 0.74).multiplyScalar(1 - 0.16 * Math.exp(-(((cz - 2.6) / 1.1) ** 2))), piste * 0.85);
      o.m[1] = Math.max(sand, dirt * 0.8, snow); o.m[2] = rock * (1 - snow); o.m[3] = wet; o.neige = snow;
      o.g = Math.min(road - 0.5 - n2 * 0.5, cz - 9.6 - n2, (0.2 - Math.max(sand, snow)) * 14, rock > 0.3 ? -1 : 5, Math.hypot(x - VILLAGE.x, z - VILLAGE.z) - 19.5); if (h < -0.05) o.g = -1;
      o.flower = smooth(0.48, 0.7, fbm(x * 0.045 + 9, z * 0.045 + 70, 2)) * 0.85 + 0.06;
    },
  });
  W.y = (x, z) => land.at(x, z);
  W.enNeige = (x, z) => z < -56 && Math.abs(x) < 90 || land.at(x, z) > 44;
  W.pentes = PISTES.map((q) => ({ ...q, portes: [], tremplins: [], bonshommes: [] }));

  // ---------- eau et chemins ----------
  W.water = makeWater(root, land, R, { size: 3000, x: 0, z: 900, shallow: 0x4fd0c2, deep: 0x0a5f96 });
  const pave = new THREE.MeshStandardMaterial({ color: 0xfff2dd, roughness: 0.86, ...matTex('pave', 1, 1.1) }), pierres = [];
  for (const r of routes) pierres.push(...makeRoad(root, r, 3.0, pave, land, {}).stones);
  scatter(root, 'bordure', pierres.filter(([x, , z]) => Math.hypot(x - VILLAGE.x, z - VILLAGE.z) > 18.6).map(([x, y, z, ry, sx, sy]) => ({ x, y: y - 0.06, z, ry, s: sx, sy })), { near: 75, far: 84, cast: false });

  // ---------- village ----------
  const T = {}, put = (n, o) => (T[n] ||= []).push(o), P = (n, x, z, o = {}) => { const g = place(n, root, x, (o.y ?? land.at(x, z)) + (o.dy || 0), z, o); if (o.r) collide(x, z, o.r); return g; };
  {
    const g = new THREE.CircleGeometry(18.5, 72); g.rotateX(-Math.PI / 2); const u = g.attributes.uv, p = g.attributes.position; for (let i = 0; i < u.count; i++) u.setXY(i, p.getX(i) / 6, p.getZ(i) / 6);
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: 0xf3e4cc, roughness: 0.85, ...matTex('dalle', 1, 1) })); m.position.set(VILLAGE.x, 2.72, VILLAGE.z); m.receiveShadow = true; m.material.defines.NO_FADE = 1; root.add(m);
    const b = []; for (let i = 0; i < 96; i++) { const a = i / 96 * TAU, x = Math.sin(a) * 18.7, z = 20 + Math.cos(a) * 18.7; if (routes.some((r) => r.some((q) => Math.hypot(q.x - x, q.z - z) < 3))) continue; b.push({ x, y: 2.55, z, ry: a + Math.PI / 2, s: 1.1 }); } scatter(root, 'bordure', b, { near: 90, far: 115, cast: false });
  }
  W.fontaine = P('fontaine', 0, 20, { y: 2.72, s: 0.95, r: 4.2 });
  const regarde = (x, z) => Math.atan2(VILLAGE.x - x, VILLAGE.z - z);
  for (const [n, x, z, r] of [['hotel', -25, -10, 9], ['chalet1', 24, -9, 6], ['chalet2', 31, 31, 6.5], ['chalet1', 20, 49, 6], ['chalet2', -22, 47, 6.5], ['chalet1', -36, 8, 6], ['chalet2', 46, -12, 6.5], ['chalet1', -48, -14, 6]]) P(n, x, z, { ry: regarde(x, z), r, y: 2.45 });
  P('glacier', 11.5, 31, { ry: regarde(11.5, 31), r: 3.2, y: 2.72 }); P('panneau', -6.5, 5.5, { r: 0.6, y: 2.72, ry: 0.4 });
  for (const a of [0.5, 1.3, 2.2, 4.0, 4.6, 5.5]) { const x = Math.sin(a) * 16.6, z = 20 + Math.cos(a) * 16.6; put('banc', { x, y: 2.72, z, s: 1, ry: a + Math.PI }); collide(x, z, 1.1); const q = a + 0.22, X = Math.sin(q) * 16.9, Z = 20 + Math.cos(q) * 16.9; put('lampadaire', { x: X, y: 2.72, z: Z, s: 1, ry: q }); collide(X, Z, 0.4); const w = a - 0.24, X2 = Math.sin(w) * 16.4, Z2 = 20 + Math.cos(w) * 16.4; put('jardiniere', { x: X2, y: 2.72, z: Z2, s: 1, ry: w }); collide(X2, Z2, 1); }
  // guirlandes de fanions entre les lampadaires
  const FAN = [0xe5383b, 0xffb703, 0x2a9df4, 0x3fae5a, 0xffffff];
  { const items = [], L = [0.72, 1.52, 2.42, 4.22, 4.82, 5.72]; const g = new THREE.BufferGeometry(); const pos = [], colr = [], corde = [];
    L.forEach((a, i) => { const b = L[(i + 1) % L.length]; const A = new V3(Math.sin(a) * 16.9, 7.4, 20 + Math.cos(a) * 16.9), B = new V3(Math.sin(b) * 16.9, 7.4, 20 + Math.cos(b) * 16.9), n = Math.round(A.distanceTo(B) / 1.1); const at = (t) => new V3().lerpVectors(A, B, t).setY(7.4 - Math.sin(t * Math.PI) * 1.5);
      for (let k = 0; k < n; k++) { const p = at((k + 0.1) / n), q = at((k + 0.9) / n), c = col(FAN[k % 5]), m = p.clone().add(q).multiplyScalar(0.5); m.y -= 0.95; for (const v of [p, q, m]) { pos.push(v.x, v.y, v.z); colr.push(c.r, c.g, c.b); } const r0 = at(k / n), r1 = at((k + 1) / n); corde.push(r0, r1); } });
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(colr, 3)); g.computeVertexNormals(); const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })); m.castShadow = true; root.add(m); void items;
    root.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(corde), new THREE.LineBasicMaterial({ color: 0x3a3a3a }))); }

  // ---------- montagne : télésiège, piste ----------
  const L0 = new V3(-13, 0, -56), L1 = new V3(-13 + 6, 0, PISTE.haut + 4); L0.y = 3 + 7.75; L1.y = 145 + 7.75;
  P('garelift', L0.x, L0.z, { ry: Math.PI, y: 3, r: 3.4 }); P('garelift', L1.x, L1.z, { ry: 0, y: 145 });
  { // câble : longe les pylônes ; les sièges montent d’un côté et redescendent de l’autre
    const N = 9, pts = [L0.clone()]; for (let i = 1; i < N; i++) { const t = i / N, x = lerp(L0.x, L1.x, t), z = lerp(L0.z, L1.z, t), g = land.at(x, z), y = Math.max(g + 14.2, lerp(L0.y, L1.y, t) * 0.4 + (g + 14.2) * 0.6); const py = place('pylone', root, x, y - 13.9, z); if (y - 13.9 > g + 0.5) { const b = place('pylone', root, x, y - 27, z); b.scale.set(1.3, 1, 1.3); } void py; pts.push(new V3(x, y, z)); } pts.push(L1.clone());
    const d = new V3(L1.x - L0.x, 0, L1.z - L0.z).normalize(), nx = -d.z * 3, nz = d.x * 3, up = [], dn = [];
    for (let i = 0; i < N; i++) for (let k = 0; k < 8; k++) { const t = k / 8, p = new V3().lerpVectors(pts[i], pts[i + 1], t); p.y -= Math.sin(t * Math.PI) * 0.9; up.push(p.clone().add(new V3(nx, 0, nz))); dn.push(p.clone().add(new V3(-nx, 0, -nz))); }
    up.push(L1.clone().add(new V3(nx, 0, nz))); dn.push(L1.clone().add(new V3(-nx, 0, -nz)));
    const arc = (c, a0) => Array.from({ length: 9 }, (_, i) => { const a = a0 + i / 8 * Math.PI; return new V3(c.x + Math.cos(a) * 3, c.y, c.z + Math.sin(a) * 3); });
    const th = Math.atan2(nz, nx), boucle = [...up, ...arc(L1, th).slice(1, -1).map((p, i) => { const a = th - (i + 1) / 8 * Math.PI * Math.sign(1); return new V3(L1.x + Math.cos(a) * 3, L1.y, L1.z + Math.sin(a) * 3); }), ...dn.reverse(), ...arc(L0, th).slice(1, -1).map((p, i) => { const a = th + Math.PI - (i + 1) / 8 * Math.PI; return new V3(L0.x + Math.cos(a) * 3, L0.y, L0.z + Math.sin(a) * 3); })];
    const cum = [0]; for (let i = 1; i <= boucle.length; i++) cum.push(cum[i - 1] + boucle[i % boucle.length].distanceTo(boucle[i - 1])); const LEN = cum[cum.length - 1]; let montee = 0; montee = cum[up.length - 1];
    const cur = new THREE.CatmullRomCurve3(boucle, true, 'catmullrom', 0.01); const cable = new THREE.Mesh(new THREE.TubeGeometry(cur, boucle.length * 2, 0.06, 5, true), new THREE.MeshStandardMaterial({ color: 0x20252b, roughness: 0.5, metalness: 0.6 })); cable.userData.seul = true; root.add(cable);
    const pt = (s, o) => { s = ((s % LEN) + LEN) % LEN; let a = 0, b = boucle.length; while (b - a > 1) { const m = (a + b) >> 1; cum[m] <= s ? a = m : b = m; } const p = boucle[a], q = boucle[(a + 1) % boucle.length], t = (s - cum[a]) / (cum[a + 1] - cum[a]); o.lerpVectors(p, q, t); return Math.atan2(q.x - p.x, q.z - p.z); };
    const n = 26, sieges = []; for (let i = 0; i < n; i++) sieges.push({ g: place('siege', root, 0, 0, 0), s: i * LEN / n });
    const lift = W.lift = { v: 7, sieges, pt, montee, LEN, base: L0, dir: d, n: new V3(nx, 0, nz) };
    W.anim.push((dt, t) => { for (const c of sieges) { c.s = (c.s + dt * lift.v) % LEN; c.g.rotation.y = pt(c.s, c.g.position); c.g.rotation.x = Math.sin(t * 1.3 + c.s) * 0.02; } });
    for (let z = -80; z > -540; z -= 6) { const t = (z - L0.z) / (L1.z - L0.z), x = lerp(L0.x, L1.x, t); W.ligne = (W.ligne || []); W.ligne.push([x, z]); }
  }
  // portes de slalom
  const rouge = peinture(0xe02b2b), bleu = peinture(0x2368d8), vertp = peinture(0x22a052), noirp = peinture(0x23262e), PC = [[vertp, bleu], [bleu, peinture(0xf2b51d)], [rouge, noirp]];
  W.pentes.forEach((Q, n) => { const pas = [27, 24, 22][n], larg = [5.2, 4.7, 4.3][n]; for (let i = 0, z = PISTE.haut + 42; z < PISTE.bas - 26; i++, z += pas) { if (n && ecartP(z) < 0.35) continue; const d = Q.dir(z), off = (i % 2 ? 1 : -1) * [8, 8.5, 10][n], c = Math.cos(d), s = Math.sin(d), x = Q.x(z) + off * c, zz = z - off * s, m = { carros: PC[n][i % 2] }, gs = []; for (const k of [-1, 1]) { const X = x + k * larg * c, Z = zz - k * larg * s; gs.push(place('porte', root, X, land.at(X, Z), Z, { ry: d, mats: m })); } Q.portes.push({ x, z: zz, d, gs, larg }); } });
  W.portes = W.pentes[0].portes;
  const arche = (x, z, ry, m, s = 1) => { const g = place('arche', root, x, land.at(x, z) - 0.3, z, { ry, s, mats: m }); return g; };
  arche(pisteX(PISTE.haut + 14), PISTE.haut + 14, Math.PI, { carros: rouge }); arche(pisteX(PISTE.bas - 8), PISTE.bas - 8, pisteDir(PISTE.bas - 8) + Math.PI, { carros: bleu });
  // tremplins
  const PR = [[-7, -0.2], [-3, 0.15], [1, 0.8], [4.5, 1.75], [7, 2.3]]; W.tremplins = [];
  W.pentes.forEach((Q, n) => { for (const z of [[-452, -290, -152], [-408, -278, -164], [-420, -352, -270, -196]][n]) { const x = Q.x(z), d = Q.dir(z), g = place('tremplin', root, x, land.at(x, z), z, { mats: { carros: PC[n][0] } }), a = Math.atan2(land.at(x + Math.sin(d) * 6, z + Math.cos(d) * 6) - land.at(x - Math.sin(d) * 6, z - Math.cos(d) * 6), 12); g.rotation.set(a, d + Math.PI, 0, 'YXZ'); const t = { x, z, c: Math.cos(d), s: Math.sin(d) }; Q.tremplins.push(t); W.tremplins.push(t); } });
  W.rampe = (x, z) => { let h = -9; for (const t of W.tremplins) { const dx = x - t.x, dz = z - t.z, u = dx * t.s + dz * t.c, v = dx * t.c - dz * t.s; if (Math.abs(v) > 4 || u < -7 || u > 7) continue; let i = 0; while (i < 3 && u > PR[i + 1][0]) i++; h = lerp(PR[i][1], PR[i + 1][1], (u - PR[i][0]) / (PR[i + 1][0] - PR[i][0])); } return h; };
  W.yPiste = (x, z) => { const r = W.rampe(x, z); return land.at(x, z) + Math.max(0, r); };
  // bonshommes de neige sur la piste
  W.bonshommes = []; W.pentes.forEach((Q, n) => { for (const [z, o] of [[[-425, 13], [-372, -13], [-318, 12], [-238, -14], [-196, 3], [-120, 14]], [[-430, -11], [-388, 12], [-352, -4], [-318, 9], [-258, -12], [-226, 5], [-140, -11]], [[-444, 10], [-392, -9], [-376, 11], [-322, 0], [-300, 12], [-240, -10], [-222, 9], [-168, 2], [-134, -11]]][n]) { const x = Q.x(z) + o, b = { x, z, g: P('bonhomme', x, z, { ry: Math.PI + o * 0.02, s: 0.8 }), vivant: true }; b.g.userData.vif = () => b.vivant; Q.bonshommes.push(b); W.bonshommes.push(b); } });
  P('bonhomme', 14, -58, { r: 1.2, ry: -0.5 }); P('bonhomme', -33, -58, { s: 0.7, r: 0.9, ry: 0.4 });
  for (const [z, o] of [[-490, 27], [-400, -28], [-265, 28], [-175, -28]]) { const x = pisteX(z) + o; P('canonneige', x, z, { ry: -Math.sign(o) * 1.2 }); }

  // ---------- circuits ----------
  const FM = FAN.slice(0, 4).map((c) => { const m = new THREE.MeshStandardMaterial({ color: c, roughness: 0.8, side: THREE.DoubleSide, vertexColors: true }); m.name = 'fanion'; return m; });
  W.pneus = []; CIRCUITS.forEach((C, ci) => { const S = C.CS, N = S.length, p = S[0], q = S[2], ry = Math.atan2(q.x - p.x, q.z - p.z), libreC = (x, z, m) => presCirc(x, z)[0] > m; arche(p.x, p.z, ry + Math.PI, { carros: PC[ci][0] }, 1.05);
    // pneus dans les virages, flèches, drapeaux
    const tn = new V3(), cv = [];
    for (let i = 0; i < N; i++) { const a = S[(i + N - 6) % N], b = S[i], c = S[(i + 6) % N]; const k = Math.atan2(c.x - b.x, c.z - b.z) - Math.atan2(b.x - a.x, b.z - a.z); cv.push(Math.atan2(Math.sin(k), Math.cos(k))); }
    for (let i = 0; i < N; i += 3) { if (Math.abs(cv[i]) < 0.3) continue; const s = Math.sign(cv[i]), b = S[i]; tn.subVectors(S[(i + 1) % N], b).normalize(); const x = b.x - tn.z * s * 10.6, z = b.z + tn.x * s * 10.6; if (!libreC(x, z, 10)) continue; W.pneus.push({ x, z, r: 1.15 }); put('pneus', { x, y: land.at(x, z) - 0.1, z, s: 1, ry: i }); collide(x, z, 1.2); }
    let der = -99; for (let i = 0; i < N; i++) if (Math.abs(cv[i]) > 0.5 && i - der > 26) { der = i; const s = Math.sign(cv[i]), j = (i + 2) % N, b = S[j]; tn.subVectors(S[(j + 1) % N], b).normalize(); const x = b.x - tn.z * s * 13.6, z = b.z + tn.x * s * 13.6; if (!libreC(x, z, 12)) continue; P('flechevirage', x, z, { ry: Math.atan2(-tn.x, -tn.z) }).scale.x = -s; }
    for (let i = 6; i < N; i += 24) { const b = S[i]; tn.subVectors(S[(i + 1) % N], b).normalize(); const s = i % 48 ? 1 : -1, x = b.x + tn.z * s * 12.4, z = b.z - tn.x * s * 12.4; if (!libreC(x, z, 11.5)) continue; P('fanion', x, z, { ry: i, mats: { fanion: FM[i % 4] } }); } });
  { P('tribune', 101, 30, { ry: Math.PI / 2 - 0.1, r: 0 }); for (const dz of [-5, 0, 5]) collide(99, 30 + dz, 3.4);
    for (const [x, z] of [[232, -20], [236, -23], [228, -24], [290, 14], [294, 10], [172, -30]]) { put('foin', { x, y: land.at(x, z), z, s: 1, ry: x }); collide(x, z, 1.6); } }

  land.mow([[FETE.piste.x, FETE.piste.z, 16], [FETE.manege.x, FETE.manege.z, 7.5], [FETE.roue.x, FETE.roue.z, 9], [70, 83, 5], [79, 83, 5], [88, 83, 5]].map(([x, z, r]) => ({ box: [x - r, z - r, x + r, z + r], in: (a, b) => Math.hypot(a - x, b - z) < r })));
  W.fete = parc(root, { P, collide, sol: (x, z) => land.at(x, z), anim: W.anim, peinture });

  // ---------- plage, mer, île ----------
  W.ponton = P('embarcadere', 0, 122, { y: 0 }); const surPonton = W.surPonton = (x, z) => Math.abs(x) < 2.5 && z > 100 && z < 139.6;
  W.marche = (x, z) => surPonton(x, z) ? Math.max(1.65, land.at(x, z)) : Math.abs(x) < 2.5 && z > 98.4 && z <= 100 ? land.at(x, z) + (1.65 - land.at(x, z)) * (z - 98.4) / 1.6 : land.at(x, z); // une petite marche pour monter sur le ponton
  const r = rng(31), libre = (x, z, m) => !presFete(x, z, 1) && !presTrain(x, z) && routes.every((R2) => R2.every((q) => (q.x - x) ** 2 + (q.z - z) ** 2 > m * m)) && W.col.every((c) => (c.x - x) ** 2 + (c.z - z) ** 2 > (c.r + m * 0.6) ** 2);
  for (let i = 0, n = 0; i < 900 && n < 54; i++) { const x = r() * 560 - 280, z = 74 + r() * 22 + (r() < 0.2 ? 8 : 0); if (!libre(x, z, 5) || presCirc(x, z, 14)[0] < 14 || Math.abs(x) < 7 || Math.hypot(x - ACRO.fin.x, z - ACRO.fin.z) < 16 || x < -40 && x > -180 && z > 92) continue; const s = 0.85 + r() * 0.4; put('palmier' + (1 + Math.floor(r() * 3)), { x, y: land.at(x, z) - 0.15, z, s, ry: r() * TAU }); collide(x, z, 0.6); n++; }
  for (let i = 0, n = 0; i < 400 && n < 17; i++) { const x = (r() < 0.5 ? -1 : 1) * (10 + r() * 105), z = 99 + r() * 10; if (!libre(x, z, 5.5) || Math.hypot(x - ACRO.fin.x, z - ACRO.fin.z) < 15 || x > -170 && x < -60) continue; const k = 1 + n % 3; P('parasol' + k, x, z, { ry: r() * 6 }); P('transat', x + 2.6, z + 0.6, { ry: Math.PI + Math.PI + 0.2 }); P('serviette' + (1 + n % 2), x - 2.7, z + 0.8, { ry: 0.3 - r() * 0.6, dy: 0.02 }).rotation.x = 0.055; collide(x, z, 0.5); collide(x + 2.6, z + 0.6, 1.1); n++; }
  P('montgolfiere', -27, 80, { ry: 0.6, r: 1.8 }); P('radeau', 66, 121, { y: 0.1, ry: 0.4 }); { const y = land.at(-102, -63); P('portailroc', -102, -63, { y: y - 0.4, ry: 0.6, s: 1.25 }); const m = P('meule', -106.5, -60.5, { y: y + 3.4, ry: 0.6, s: 1.1 }); void m; for (const [x, z, k, h] of [[-109, -68, 5.2, 0], [-103, -72, 6, 0], [-97, -70, 4.6, 0], [-112, -61, 3.4, 0], [-94, -65, 2.6, 0], [-105, -67, 3, 8]]) { P('roche' + (1 + (Math.round(-x) % 3)), x, z, { dy: h - 1, s: k, ry: x, r: h ? 0 : k * 1.05 }); } const n = new THREE.Mesh(new THREE.CircleGeometry(4.4, 24), new THREE.MeshBasicMaterial({ color: 0x070a16 })); n.position.set(-102.6, y + 3.6, -63.9); n.rotation.y = 0.6; root.add(n); collide(-102, -64, 3.4); P('lanterne', -96.5, -60, { ry: 2.4 }); P('cristal', -107.5, -57.5, { s: 0.9 }); }
  P('chateau', 14, 109, { r: 2 }); P('ballon', -11, 106, { dy: 0.8 }); [[0xf26a2a, 34], [0x20a0c8, 36.2], [0xf2c02a, 38.4]].forEach(([c, x], i) => { const g = P('surf', x, 96, { mats: { carros: peinture(c) } }); g.rotation.set(-0.12, 0.1 * i, 0.05 * i); });
  ['cabineplage', 'cabineplage', 'cabineplage'].forEach((n, i) => P(n, 36 + i * 6, 89, { ry: Math.PI * 0 + 0.0, r: 2.4 }));
  const iy = land.at(ILE.x, ILE.z); P('phare', ILE.x, ILE.z, { y: iy, s: 1.7 }); for (let i = 0; i < 9; i++) { const a = i * 0.7 + 0.4, d = 11 + (i % 3) * 3.4, x = ILE.x + Math.cos(a) * d, z = ILE.z + Math.sin(a) * d; put('palmier' + (1 + i % 3), { x, y: land.at(x, z) - 0.1, z, s: 0.9 + (i % 3) * 0.15, ry: a }); }
  for (let i = 0; i < 12; i++) { const a = i * 0.55, d = 24 + (i % 4) * 2.4, x = ILE.x + Math.cos(a) * d, z = ILE.z + Math.sin(a) * d; put('rochem' + (1 + i % 3), { x, y: land.at(x, z) - 0.4, z, s: 0.6 + (i % 3) * 0.4, ry: a }); }
  W.chalut = P('chalutier', -92, 330, { y: -0.5, ry: 1 }); W.barque = P('barque', 8, 122, { y: -0.3, ry: 0.2 });
  W.anim.push((dt, t) => { const k = t * 0.018; W.chalut.position.set(Math.cos(k) * 190, -0.5 + Math.sin(t) * 0.12, 420 + Math.sin(k) * 60); W.chalut.rotation.set(Math.sin(t * 0.8) * 0.03, Math.atan2(-Math.sin(k) * 190, Math.cos(k) * 60), Math.sin(t * 0.9) * 0.05); W.barque.position.y = -0.3 + Math.sin(t * 1.2) * 0.08; W.barque.rotation.z = Math.sin(t) * 0.05; });

  // ---------- tyroliennes ----------
  const A = ACRO.tours, corde = new THREE.MeshStandardMaterial({ color: 0x2a2d31, roughness: 0.5, metalness: 0.5 }); W.zips = []; W.ponts = [];
  const vers = [Math.atan2(A[1].x - A[0].x, A[1].z - A[0].z), 0, 0, 0, 0];
  vers[1] = Math.atan2(A[2].x - A[1].x, A[2].z - A[1].z); vers[2] = Math.atan2(A[3].x - A[2].x, A[3].z - A[2].z); vers[3] = Math.atan2(A[4].x - A[3].x, A[4].z - A[3].z); for (const i of [4, 5]) vers[i] = Math.atan2(A[i + 1].x - A[i].x, A[i + 1].z - A[i].z); vers[6] = Math.atan2(ACRO.fin.x - A[6].x, ACRO.fin.z - A[6].z);
  A.forEach((t, i) => { const g = land.at(t.x, t.z), n = Math.max(1, Math.round((t.y - g) / 6)), h = (t.y - 0.5 - g + 0.6) / n; t.ry = i === 1 ? (vers[0] + vers[1]) / 2 : i === 3 ? (vers[2] + vers[3]) / 2 : vers[i]; for (let k = 0; k < n; k++) { const q = place('pieds', root, t.x, g - 0.6 + k * h, t.z, { ry: t.ry }); q.scale.y = h / 6; } place('perchoir', root, t.x, t.y, t.z, { ry: t.ry }); collide(t.x, t.z, 4); });
  const HC = 7.4;                                  // hauteur du câble au-dessus du plancher
  const zip = (a, b, sag, nom) => { const p0 = new V3(a.x, a.y + HC, a.z), p1 = new V3(b.x, b.y + (b === ACRO.fin ? 0 : HC), b.z), L = p0.distanceTo(p1), at = (t, o) => o.set(lerp(p0.x, p1.x, t), lerp(p0.y, p1.y, t) - sag * 4 * t * (1 - t), lerp(p0.z, p1.z, t)), pts = Array.from({ length: 33 }, (_, i) => at(i / 32, new V3())); const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 64, 0.07, 5), corde); m.userData.seul = true; root.add(m); W.zips.push({ p0, p1, L, sag, at, nom, yaw: Math.atan2(p1.x - p0.x, p1.z - p0.z) }); };
  zip(A[0], A[1], 6, 'La Grande Descente'); zip(A[2], A[3], 4, 'La Forêt'); zip(A[6], ACRO.fin, 1.5, 'La Plage');
  { const f = ACRO.fin, g = land.at(f.x + 6, f.z), ry = Math.atan2(f.x - A[6].x, f.z - A[6].z), k = 5.5, X = f.x + Math.sin(ry) * k, Z = f.z + Math.cos(ry) * k; for (const s of [-1, 1]) { const q = place('pieds', root, X + Math.cos(ry) * s * 4.4, g - 0.4, Z - Math.sin(ry) * s * 4.4, { ry }); q.scale.set(0.16, 1.5, 0.16); } const b = place('pieds', root, X, g, Z, { ry }); b.visible = false; P('matelas', X - Math.sin(ry) * 1.4, Z - Math.cos(ry) * 1.4, { ry: ry + Math.PI }); collide(X, Z, 3.6); const c = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 11, 10), material('rondin')); c.rotation.set(0, ry, Math.PI / 2, 'YXZ'); c.position.set(f.x + Math.sin(ry) * 5, g + 8.4, f.z + Math.cos(ry) * 5); root.add(c); }
  const pont = (a, b) => { const y = a.y, d = Math.atan2(b.x - a.x, b.z - a.z), L = Math.hypot(b.x - a.x, b.z - a.z), s = Math.sin(d), c = Math.cos(d), n = Math.floor((L - 8.4) / 1.05), at = (u, o) => o.set(a.x + s * u, y - 0.15 - Math.sin(Math.max(0, Math.min(1, (u - 4.2) / (L - 8.4))) * Math.PI) * 2.2, a.z + c * u), its = [], v = new V3(); for (let i = 0; i < n; i++) { const u = 4.7 + i * (L - 9.4) / (n - 1); at(u, v); its.push({ x: v.x, y: v.y, z: v.z, ry: d }); } const B = batch('planchette', root, its); for (const k of [-1, 1]) for (const h of [0, 2.1]) { const pts = Array.from({ length: 15 }, (_, i) => { at(4 + i / 14 * (L - 8), v); return new V3(v.x + c * k * 1.35, v.y + h, v.z - s * k * 1.35); }); const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 28, 0.06, 5), material('corde')); m.castShadow = true; root.add(m); }
    { const pos = []; for (let i = 0; i < n; i += 2) { const u = 4.7 + i * (L - 9.4) / (n - 1); at(u, v); for (const k of [-1, 1]) pos.push(new V3(v.x + c * k * 1.35, v.y, v.z - s * k * 1.35), new V3(v.x + c * k * 1.35, v.y + 2.1, v.z - s * k * 1.35)); } root.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(pos), new THREE.LineBasicMaterial({ color: 0xb89a68 }))); }
    W.ponts.push({ a, b, L, d, at, y, B, its }); };
  pont(A[1], A[2]); pont(A[3], A[4]);
  { const t = A[0], ry = t.ry, x = t.x - Math.sin(ry) * 6.6, z = t.z - Math.cos(ry) * 6.6; W.nacelle = place('nacelle', root, x, land.at(x, z), z, { ry }); W.nacelle.bas = land.at(x, z) + 0.05; W.nacelle.haut = t.y; const c = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, t.y + 6, 6), corde); c.position.set(x, (t.y + 9) / 2 + 2, z); root.add(c); const po = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.5, 8), material('rondin')); po.position.set(t.x - Math.sin(ry) * 4.6, t.y + 8.5, t.z - Math.cos(ry) * 4.6); po.rotation.y = ry; po.castShadow = true; root.add(po); }

  // ---------- arbres, buissons, rochers ----------
  {
    const c = () => new THREE.Color(), ligne = (x, z) => W.ligne.some(([a, b]) => Math.abs(b - z) < 5 && Math.abs(a - x) < 9), zipLibre = (x, z, y) => W.zips.every((q) => { const dx = q.p1.x - q.p0.x, dz = q.p1.z - q.p0.z, u = ((x - q.p0.x) * dx + (z - q.p0.z) * dz) / (dx * dx + dz * dz); if (u < -0.05 || u > 1.05) return true; const d = Math.hypot(q.p0.x + dx * u - x, q.p0.z + dz * u - z); return d > 9 || lerp(q.p0.y, q.p1.y, u) - y > 24; });
    let n = 0;
    for (let i = 0; i < 30000 && n < 1350; i++) {
      const x = r() * 800 - 400, z = r() * 690 - 565, y = land.at(x, z), sn = W.enNeige(x, z) || z < -52 + Math.max(0, Math.abs(x) - 60) * 0.9 * 0.6 - 8, k = noise(x * 0.024 + 7, z * 0.024);
      const dp = presPiste(x, z)[0], bord = z < -80 && Math.abs(dp - 35) < 7; if (r() > (bord ? 0.9 : smooth(0.4, 0.62, k) + 0.05)) continue;
      if (z > 82 || y > 150 || Math.hypot(x, z - 20) < 58 && r() < 0.8 || Math.hypot(x, z - 20) < 30 || z < -48 && dp < 29 && z > PISTE.haut - 24 || presLuge(x, z)[0] < 13 || Math.hypot(x - 84, z + 80) < 24 || ligne(x, z) || Math.abs(x) < 30 && z < -44 && z > -80) continue;
      if (presCirc(x, z, 18)[0] < 17 || !libre(x, z, 8) || !zipLibre(x, z, y)) continue; const g = Math.abs(land.at(x + 2, z) - y) + Math.abs(land.at(x, z + 2) - y); if (g > 4) continue;
      const s = 0.8 + r() * 0.55, q = r();
      if (sn) put(q < 0.55 ? 'neigesapin1' : 'neigesapin2', { x, y: y - 0.15, z, s: s * 1.05, ry: r() * TAU, cols: { feuilleneige: c().setHSL(0.38, 0.25, 0.3) } });
      else if (q < 0.45) put(q < 0.22 ? 'sapin1' : 'sapin2', { x, y: y - 0.1, z, s, ry: r() * TAU, c: c().setHSL(0.33 + r() * 0.05, 0.34, 0.24 + r() * 0.08) });
      else if (q < 0.58) put('bouleau', { x, y: y - 0.1, z, s, ry: r() * TAU, c: c().setHSL(0.19 + r() * 0.05, 0.55, 0.36 + r() * 0.1) });
      else put('chene' + (1 + Math.floor(r() * 3)), { x, y: y - 0.1, z, s, ry: r() * TAU, c: c().setHSL(0.225 + r() * 0.07, 0.5, 0.25 + r() * 0.12) });
      collide(x, z, 0.65 * s); n++;
    }
    for (let i = 0, m = 0; i < 6000 && m < 190; i++) { const x = r() * 720 - 360, z = r() * 200 - 115; if (z > 84 || Math.hypot(x, z - 20) < 22 || !libre(x, z, 5) || presCirc(x, z, 14)[0] < 13 || z < -44 && Math.abs(x) < 104) continue; put(r() < 0.5 ? 'buisson1' : 'buisson2', { x, y: land.at(x, z) - 0.1, z, s: 0.7 + r() * 0.6, ry: r() * TAU, c: c().setHSL(0.24 + r() * 0.08, 0.45, 0.24 + r() * 0.1) }); collide(x, z, 0.6); m++; }
    for (let i = 0, m = 0; i < 6000 && m < 170; i++) { const x = r() * 760 - 380, z = r() * 680 - 560, y = land.at(x, z); if (z > 110 || Math.hypot(x, z - 20) < 34 || !libre(x, z, 6) || presCirc(x, z, 15)[0] < 14 || presLuge(x, z)[0] < 13 || Math.hypot(x - 84, z + 80) < 24 || z < -44 && presPiste(x, z)[0] < 30 || y < 6 && r() < 0.7) continue; const s = 0.6 + r() * 1.6; put('rochem' + (1 + Math.floor(r() * 3)), { x, y: y - 0.2 * s, z, s, ry: r() * TAU }); collide(x, z, 1.4 * s); m++; }
    for (const k in T) scatter(root, k, T[k], { near: /neige/.test(k) ? 40 : /palmier/.test(k) ? 200 : /banc|jardin|lampa/.test(k) ? 62 : 46, far: /banc|jardin|lampa/.test(k) ? 170 : 700 });
  }
  // jungle de l’île aux singes
  { const N = {}, r2 = rng(77), pl = (n, o) => (N[n] ||= []).push(o); for (let i = 0; i < 260; i++) { const a = r2() * TAU, d = Math.sqrt(r2()) * 66, x = SINGES.x + Math.sin(a) * d, z = SINGES.z + Math.cos(a) * d, y = land.at(x, z); if (y < 0.7) continue; const q = r2(); if (y < 2.4) { if (q < 0.5) pl('palmier' + (1 + i % 3), { x, y: y - 0.1, z, s: 0.8 + r2() * 0.5, ry: r2() * TAU }); else pl('rochem' + (1 + i % 3), { x, y: y - 0.3, z, s: 0.5 + r2(), ry: r2() * TAU }); } else if (q < 0.2) pl('palmier' + (1 + i % 3), { x, y: y - 0.1, z, s: 0.7 + r2() * 0.5, ry: r2() * TAU }); else pl('fougeant', { x, y: y - 0.1, z, s: 0.7 + r2() * 0.9, ry: r2() * TAU }); }
    const g = [], h = []; for (const [a, d, s] of [[0.4, 67, 1], [1.5, 66, 0.9], [2.7, 68, 1.05], [3.9, 67, 0.95], [5.2, 66, 1], [4.6, 12, 1.1], [1.2, 8, 1]]) { const x = SINGES.x + Math.sin(a) * d, z = SINGES.z + Math.cos(a) * d, y = land.at(x, z); g.push({ x, y: y - 0.5, z, s, sy: 1.45, ry: a * 3 }); h.push({ x, y: y + 48 * s, z, s: 2.3 * s, ry: a, c: col(0x000000).setHSL(0.27, 0.5, 0.26) }); } N.geant = g; N.chene2 = h; for (const k in N) scatter(root, k, N[k], { near: 160, far: 700, cast: k !== 'chene2' }); W.geants = g; }
  // obstacles rangés par carrés de 12 m, pour des collisions rapides
  const G = new Map(), key = (i, j) => i * 4096 + j; for (const c of W.col) { const e = c.r + 2; for (let i = Math.floor((c.x - e) / 12); i <= Math.floor((c.x + e) / 12); i++) for (let j = Math.floor((c.z - e) / 12); j <= Math.floor((c.z + e) / 12); j++) { const k = key(i + 999, j + 999); if (!G.has(k)) G.set(k, []); G.get(k).push(c); } }
  // repousse un cercle hors des obstacles ; renvoie vrai s’il a touché
  W.murs2 = (x, z, r) => { const L = G.get(key(Math.floor(x / 12) + 999, Math.floor(z / 12) + 999)); return !!L && L.some((c) => c.r > 2.2 && Math.hypot(x - c.x, z - c.z) < c.r + r); };
  W.pousse = (p, rad) => { const L = G.get(key(Math.floor(p.x / 12) + 999, Math.floor(p.z / 12) + 999)); let hit = null; if (L) for (const c of L) { const dx = p.x - c.x, dz = p.z - c.z, d = Math.hypot(dx, dz), m = c.r + rad; if (d < m && d > 1e-4) { p.x = c.x + dx / d * m; p.z = c.z + dz / d * m; hit = { x: dx / d, z: dz / d }; } } return hit; };
  W.presCircuit = (x, z, i = 0) => presDe(CIRCUITS[i], x, z); void tex; return W;
}
const TMP = new THREE.Color();
