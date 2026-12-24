// Le lieu : le Champ-de-Mars, la Seine, Paris autour (dessin simplifié), le chantier, la météo et les canetons.
import * as THREE from 'three';
import { GLTFLoader } from '../lib/addons/loaders/GLTFLoader.js';
import { dehors, dedans, NIVEAUX } from './structure.js';
import { hauteurJ } from './tour.js';
import { paris, UD } from './paris.js';
import { vie, foule } from './vie.js';

const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), E = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0);
const alea = (s) => () => ((s = s * 16807 % 2147483647) / 2147483647);
const lam = (c, o) => new THREE.MeshLambertMaterial({ color: c, ...o });
const SX = [-1, 1, 1, -1], SZ = [-1, -1, 1, 1]; // les quatre piliers ; la Seine est du côté z +

export function site(scene) {
  const r = alea(11), S = {};
  // ---------- ciel ----------
  const ciel = new THREE.Mesh(new THREE.SphereGeometry(3000, 40, 20), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { t: { value: null }, h: { value: new THREE.Color(0xa3c8ea) }, g: { value: 1 } },
    vertexShader: 'varying vec3 d; void main(){ d = normalize(position); vec4 p = projectionMatrix * mat4(mat3(viewMatrix)) * vec4(position, 1.); gl_Position = p.xyww; }',
    fragmentShader: `varying vec3 d; uniform sampler2D t; uniform vec3 h; uniform float g; void main(){ vec3 n = normalize(d); float u = atan(n.z, n.x) / 6.2831853 + .5; float v = clamp(asin(clamp(n.y, -1., 1.)) / 1.5707963, .004, .996); vec3 c = textureGrad(t, vec2(u, v), vec2(.0004, 0.), vec2(0., .0008)).rgb; 
#ifdef TONE_MAPPING
 vec3 hh = toneMapping(h);
#else
 vec3 hh = h;
#endif
 c = mix(c, hh, smoothstep(.15, .005, n.y)); gl_FragColor = vec4(mix(hh * .8, c, g), 1.);
#include <colorspace_fragment>
 }` })); ciel.frustumCulled = false; ciel.renderOrder = -1; scene.add(ciel); S.ciel = ciel;
  S.pret = new THREE.TextureLoader().loadAsync('../assets/monde/ciel.webp').then((t) => { t.wrapS = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; ciel.material.uniforms.t.value = t; });

  // ---------- Paris ----------
  const P0 = paris(scene, { uCiel: ciel.material.uniforms.h }), col = new THREE.Color(); S.paris = P0; S.pret = Promise.all([S.pret, P0.pret]); S.epoque = P0.epoque;
  const boite = (w, h, p, x, y, z, m) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, p), m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; return o; };

  // ---------- fondations ----------
  const terre = lam(0x7a5a3a), terreF = lam(0x8a6844, { side: THREE.BackSide }), terreN = lam(0x5c4630, { side: THREE.BackSide }), beton = lam(0xb9b2a4), taille = lam(0xd8ccb2), fer = lam(0x54606a), bois = lam(0xa07f56), F = []; S.fond = new THREE.Group(); scene.add(S.fond);
  for (let p = 0; p < 4; p++) {
    const cx = SX[p] * 49.8, cz = SZ[p] * 49.8, seine = SZ[p] > 0, G = new THREE.Group(); G.position.set(cx, 0, cz); S.fond.add(G);
    const trou = new THREE.Mesh(new THREE.BoxGeometry(32, 1, 32).translate(0, -0.5, 0), [terreF, terreF, terreF, terreN, terreF, terreF].map((m) => m)); // les parois vues de l’intérieur
    G.add(trou);
    const tas = []; for (let i = 0; i < 5; i++) { const o = new THREE.Mesh(new THREE.ConeGeometry(5 + r() * 2, 4 + r() * 1.5, 9), terre); o.position.set(SX[p] * (22 + r() * 3), 1.8, -14 + i * 7); o.castShadow = true; tas.push(o); G.add(o); }
    const blocs = [], cais = []; for (let i = 0; i < 4; i++) { const sx = i % 2 ? 1 : -1, sz = i > 1 ? 1 : -1, b = boite(7.5, 10, 7.5, sx * 12.67, 0, sz * 12.67, beton), h = boite(4.6, 1.6, 4.6, sx * 12.67, 0, sz * 12.67, taille); blocs.push(b, h); G.add(b, h); if (seine) { const q = new THREE.Group(); q.add(boite(9, 6, 9, 0, 0, 0, fer)); const ch = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 0.8, 9, 10), fer); ch.position.y = 6; ch.castShadow = true; q.add(ch); q.position.set(sx * 12.67, 0, sz * 12.67); cais.push(q); G.add(q); } }
    const murs = new THREE.Group(); for (const [w, q, x, z] of [[26, 1.4, 0, 13], [26, 1.4, 0, -13], [1.4, 26, 13, 0], [1.4, 26, -13, 0]]) murs.add(boite(w, 4, q, x, 2, z, taille)); G.add(murs);
    F.push({ trou, tas, blocs, cais, murs });
  }
  const echafauds = new THREE.Group(); scene.add(echafauds); const geoE = [];
  const charpente = (w0, w1, h, dx, dz) => { const P = [], n = Math.max(3, Math.round(h / 7)), co = [[-1, -1], [1, -1], [1, 1], [-1, 1]]; for (let i = 0; i <= n; i++) { const t = i / n, w = w0 + (w1 - w0) * t; for (let q = 0; q < 4; q++) { const a = co[q], b = co[(q + 1) % 4], p = (u, y, ww) => [u[0] * ww * dx, y, u[1] * ww * dz]; if (i) { const wa = w0 + (w1 - w0) * (i - 1) / n, y0 = h * (i - 1) / n, y1 = h * t; P.push([p(a, y0, wa), p(a, y1, w)], [p(a, y0, wa), p(b, y1, w)], [p(b, y0, wa), p(a, y1, w)]); } P.push([p(a, h * t, w), p(b, h * t, w)]); } } return P; };
  const poutres = (L, ep, m) => { const o = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), m, L.length); L.forEach(([a, b], i) => { V.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]); const l = V.length(); Q.setFromUnitVectors(Y, V.normalize()); o.setMatrixAt(i, M4.compose(E.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2), Q, V.set(ep, l, ep))); }); o.castShadow = true; return o; };
  const pose = (L, x, z) => L.map((s) => s.map((p) => [p[0] + x, p[1], p[2] + z]));
  for (let p = 0; p < 4; p++) for (const [a, b] of [[1, 0], [1, 1], [0, 1]]) { const h = 28, o = dehors(h), i = dedans(h), x = SX[p] * (a ? i : o), z = SZ[p] * (b ? i : o); geoE.push(...pose(charpente(5, 2.4, h, 1, 1), x - SX[p] * a * 1.5, z - SZ[p] * b * 1.5)); }
  const petits = poutres(geoE, 0.55, bois), grands = poutres([[0, 25.4], [0, -25.4], [25.4, 0], [-25.4, 0]].flatMap(([x, z]) => pose(charpente(1, 1, 45, x ? 5 : 13, x ? 13 : 5), x, z)), 0.6, bois); echafauds.add(petits, grands); S.petits = petits; S.grands = grands; S.echafauds = echafauds;

  // ---------- grues ----------
  const jaune = lam(0x3d4650), grue = (h, f) => { const G = new THREE.Group(), t = new THREE.Group(); G.add(poutres(charpente(1, 1, h, 1, 1), 0.28, jaune)); t.position.y = h; const bras = poutres(charpente(1.1, 0.3, f, 1, 1), 0.24, jaune); bras.rotation.x = 1.15; t.add(bras); const cable = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1, 0.16).translate(0, -0.5, 0), jaune), charge = new THREE.Mesh(new THREE.BoxGeometry(5, 0.8, 0.8), lam(0x7b4a34)); const bx = Math.sin(1.15) * f, by = Math.cos(1.15) * f; cable.position.set(0, by, bx); charge.position.set(0, 0, bx); t.add(cable, charge, boite(2.4, 2.2, 3, 0, 0.6, -1.6, lam(0x8a5a3a))); G.add(t); G.userData = { t, cable, charge, by }; G.traverse((o) => { o.castShadow = true; }); return G; };
  const bouge = (G, t, i, prof) => { const u = G.userData, c = (t * 0.22 + i * 0.27) % 1, d = c < 0.45 ? prof * (1 - c / 0.45) + 3 : 3; u.t.rotation.y = i * 1.7 + (c < 0.45 ? 0 : Math.sin((c - 0.45) / 0.55 * Math.PI) * 1.6); u.cable.scale.y = u.by + d; u.charge.position.y = -d; };
  const derricks = [], rampes = []; for (let p = 0; p < 4; p++) { const G = grue(20, 20); G.position.set(SX[p] * 82, 0, SZ[p] * 40); derricks.push(G); const H = grue(4, 12); rampes.push(H); scene.add(G, H); }

  // ---------- ouvriers / visiteurs ----------
  const gens = foule(900); gens.count = 0; scene.add(gens); S.foule = gens; const V1 = vie(scene, dehors); S.vie = V1;
  const PF = []; for (let i = 0; i < 900; i++) { const q = i % 20, e = q < 10 ? 0 : q < 17 ? 1 : 2, o = [33.5, 19, 8.6][e], n = [16.5, 6.8, 5.2][e]; let x, z; do { x = (r() * 2 - 1) * o; z = (r() * 2 - 1) * o; } while (Math.abs(x) < n && Math.abs(z) < n); PF.push([x, [58.8, 116.8, e === 2 && r() < 0.5 ? 280.1 : 276.4][e], z, e, r() * 6]); gens.setColorAt(i, col.setHSL(r(), 0.55, 0.35 + r() * 0.35)); }
  // un personnage pour 11 visiteurs : une partie attend en bas, les autres sont sur les étages
  S.majFoule = (n, dep, t) => { gens.count = Math.min(900, Math.round(n * 0.09)); for (let i = 0; i < gens.count; i++) { const p = PF[i], u = dep[p[3]]; if (i % 5 === 4) { const a = i * 1.7 + t * 0.02 * (i % 3 ? 1 : -1), d = 20 + (i * 7.3) % 62; gens.userData.met(i, Math.sin(a) * d, 0, 92 + Math.cos(a) * d * 0.45, a + (i % 3 ? 1.57 : -1.57), p[4], 6, 0.55, 0, 1.15); } else gens.userData.met(i, p[0] + u[0] + Math.sin(t * 0.3 + p[4]) * 0.8, p[1] + u[1] + Math.abs(Math.sin(t * 3 + p[4])) * 0.12, p[2] + u[2], p[4], p[4], 5, 0.3, i % 4 === 0 ? 0.9 : 0, 1.15); } gens.userData.maj(t); };

  // ---------- avant le chantier : tracé à la craie et panneau ----------
  const trace = new THREE.Group(), craie = new THREE.MeshBasicMaterial({ color: 0xffffff }); for (let p = 0; p < 4; p++) for (const [w, d2, x, z] of [[25.3, 0.7, 0, 12.67], [25.3, 0.7, 0, -12.67], [0.7, 25.3, 12.67, 0], [0.7, 25.3, -12.67, 0]]) { const o = new THREE.Mesh(new THREE.PlaneGeometry(w, d2).rotateX(-Math.PI / 2), craie); o.position.set(SX[p] * 49.8 + x, 0.1, SZ[p] * 49.8 + z); trace.add(o); } scene.add(trace);
  const pc = document.createElement('canvas'); pc.width = 1024; pc.height = 512; { const q = pc.getContext('2d'); q.fillStyle = '#fffdf4'; q.fillRect(0, 0, 1024, 512); q.lineWidth = 22; q.strokeStyle = '#1b3f73'; q.strokeRect(11, 11, 1002, 490); q.fillStyle = '#1b3f73'; q.textAlign = 'center'; q.font = '900 104px Nunito,Arial'; q.fillText('CHANTIER', 512, 150); q.font = '800 66px Nunito,Arial'; q.fillText('Une tour de 300 mètres', 512, 270); q.font = '700 50px Nunito,Arial'; q.fillText('Paris, 28 janvier 1887', 512, 370); } const pt = new THREE.CanvasTexture(pc); pt.colorSpace = THREE.SRGBColorSpace; pt.anisotropy = 4;
  const panneau = new THREE.Group(), face = new THREE.Mesh(new THREE.BoxGeometry(9, 4.5, 0.25), [bois, bois, bois, bois, lam(0xffffff, { map: pt }), bois]); face.position.y = 4.6; face.castShadow = true; panneau.add(face, boite(0.35, 4.6, 0.35, -3.4, 1.2, -0.1, bois), boite(0.35, 4.6, 0.35, 3.4, 1.2, -0.1, bois)); panneau.position.set(-6, 0, 118); scene.add(panneau); S.panneau = panneau;
  // les deux canetons, chefs de chantier
  S.fosses = F; S.canards = []; const pal = (sh, b) => ({ shell: sh, beak: b, feet: b, eye: 0xff7d1a, face: 0xc9ced6, sole: 0x2456c9, metal: 0xc4c9d0, lens: 0x05070c, optique: 0x101114, servo2: 0x0c0d0f, led: 0x33ff99, etiq: 0xc9ced6, fil: 0xb3372a, vis: 0x3a3d42, glint: 0xffffff });
  S.canardsPrets = new GLTFLoader().loadAsync('../assets/monde/canard.glb').then((o) => { [[pal(0x4fa9ea, 0xffb21a), 1.5], [pal(0xffc92e, 0xf2571d), 5]].forEach(([c, x], i) => { const d = o.scene.clone(true), mm = {}; d.traverse((q) => { if (q.isMesh) { const n = q.material.name; q.material = mm[n] ||= new THREE.MeshStandardMaterial({ color: c[n] ?? 0x1b1d21, roughness: 0.4, vertexColors: !!q.geometry.attributes.color }); q.castShadow = true; } }); const G = new THREE.Group(); G.add(d); const head = d.getObjectByName('head'), casque = new THREE.Mesh(new THREE.SphereGeometry(0.62, 20, 10, 0, 7, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: i ? 0xffffff : 0xffd23f, roughness: 0.35 })), bord = new THREE.Mesh(new THREE.CylinderGeometry(0.74, 0.74, 0.07, 24), casque.material); const b = new THREE.Box3().setFromObject(head); d.updateMatrixWorld(true); b.setFromObject(head); const haut = head.worldToLocal(V.set((b.min.x + b.max.x) / 2, b.max.y, (b.min.z + b.max.z) / 2)).clone(); casque.position.copy(haut).y -= 0.16; bord.position.copy(casque.position); head.add(casque, bord); G.position.set(x, 0, 120); G.rotation.y = 0; scene.add(G); S.canards.push({ G, head, i }); }); });

  // ---------- état du chantier au jour j ----------
  S.chantier = (j, t, actif, plein) => {
    const cl = (a, b) => Math.min(1, Math.max(0, (j - a) / (b - a))), h = hauteurJ(j);
    trace.visible = j < 12; panneau.visible = j <= 0; for (const c of S.canards) c.G.visible = j <= 0;
    F.forEach((f, p) => { const e = p * 5, cr = cl(4 + e, 60 + e), m = cl(75 + e, 150); const pf = 6.5 * cr * (1 - cl(158 + e, 236)), la = Math.min(1, cr * 2.4); f.prof = pf; f.trou.visible = pf > 0.04; f.trou.scale.set(la, Math.max(0.01, pf), la); UD.uFosse.value.setComponent(p, pf > 0.04 ? 16 * la : 0); f.tas.forEach((o, i) => { const v = Math.min(1, Math.max(0, cr * 5 - i)) * (1 - cl(420 + i * 12, 470 + i * 12)); o.visible = v > 0.02; o.scale.setScalar(Math.max(0.01, v)); });
      f.blocs.forEach((b, i) => { const v = Math.min(1, Math.max(0, m * 1.4 - (i % 2) * 0.4)); b.visible = v > 0.01; b.position.y = i % 2 ? 1.8 + v * 2 - 1.2 : -12 + v * 9.9; }); f.cais.forEach((q, i) => { const v = Math.min(1, Math.max(0, cl(10 + i * 6, 70 + i * 6))); q.visible = v > 0 && v < 1; q.position.y = 9 * (1 - v) - 6 + (v < 0.12 ? 12 * (1 - v / 0.12) : 0); }); const mu = cl(580 + p * 12, 690 + p * 8); f.murs.visible = mu > 0; f.murs.scale.y = Math.max(0.01, mu); });
    const po = (o, a, b) => { o.visible = a > 0 && b < 1; o.scale.y = Math.max(0.01, Math.min(a, 1 - b)); }; po(petits, cl(245, 268), cl(405, 425)); po(grands, cl(262, 288), cl(410, 429));
    derricks.forEach((G, p) => { G.visible = actif && j > 140 && j < 262; if (G.visible) bouge(G, t, p, 14); });
    rampes.forEach((G, p) => { const deux = j > 575; G.visible = actif && j > 240 && j < 774 && (!deux || p < 2); if (!G.visible) return; if (deux) G.position.set((p ? 1 : -1) * 2.4, Math.min(276, h) + 1, 0); else { const m = (dehors(h) + dedans(h)) / 2; G.position.set(SX[p] * m, h + 1, SZ[p] * m); } bouge(G, t, p, Math.min(h, 46)); });
  };
  // ---------- météo ----------
  const rc = document.createElement('canvas'); rc.width = rc.height = 32; { const q = rc.getContext('2d'); q.fillStyle = '#fff'; q.beginPath(); q.arc(16, 16, 14, 0, 7); q.fill(); } const rond = new THREE.CanvasTexture(rc);
  const nN = 2600, np = new Float32Array(nN * 3); for (let i = 0; i < nN; i++) { np[i * 3] = (r() - 0.5) * 460; np[i * 3 + 1] = r() * 340; np[i * 3 + 2] = (r() - 0.5) * 460; } const ng = new THREE.BufferGeometry(); ng.setAttribute('position', new THREE.BufferAttribute(np, 3)); const neige = new THREE.Points(ng, new THREE.PointsMaterial({ color: 0xffffff, size: 2.1, map: rond, alphaTest: 0.3, transparent: true, depthWrite: false })); neige.frustumCulled = false; scene.add(neige);
  const manteau = new THREE.Group(), blanc = lam(0xffffff); for (const [k, o, i, y] of [[0, 34.6, 15, 58.72], [1, 19.8, 6, 116.72], [2, 9.4, 0, 280.02]]) for (const s of [[-o, o, i, o], [-o, o, -o, -i], [i, o, -i, i], [-o, -i, -i, i]]) { const w = s[1] - s[0], q = s[3] - s[2]; if (w <= 0 || q <= 0) continue; const m = new THREE.Mesh(new THREE.BoxGeometry(w, 1, q).translate(0, 0.5, 0), blanc); m.position.set((s[0] + s[1]) / 2, y, (s[2] + s[3]) / 2); m.userData = { k, x: m.position.x, y, z: m.position.z }; m.receiveShadow = true; manteau.add(m); } scene.add(manteau);
  const nV = 150, vp = []; for (let i = 0; i < nV; i++) vp.push([(r() - 0.5) * 420, 4 + r() ** 0.8 * 320, (r() - 0.5) * 360, 0.7 + r() * 0.6]); const vent = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 0.3, 0.3), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.55, depthWrite: false }), nV); vent.frustumCulled = false; scene.add(vent);
  S.meteo = (dt, t, { v, dir, neige: ne }, dep) => { UD.uVent.value.set(Math.cos(dir) * v, 0, Math.sin(dir) * v); UD.uNeige.value += (Math.min(1, ne / 60) - UD.uNeige.value) * Math.min(1, dt * 1.6); if (v > 14 && Math.random() < dt * v * 0.5) V1.feuille((Math.random() - 0.5) * 240, 5 + Math.random() * 12, (Math.random() - 0.5) * 240, [Math.cos(dir) * v * 0.8, 2 + Math.random() * 4, Math.sin(dir) * v * 0.8]);
    neige.visible = ne > 0.02; if (neige.visible) { ng.setDrawRange(0, Math.round(nN * Math.min(1, 0.25 + ne / 200))); const wx = Math.cos(dir) * v * 0.4, wz = Math.sin(dir) * v * 0.4; for (let i = 0; i < nN; i++) { let x = np[i * 3] + wx * dt, y = np[i * 3 + 1] - (9 + i % 5) * dt, z = np[i * 3 + 2] + wz * dt; if (y < 0) y += 340; if (x > 230) x -= 460; if (x < -230) x += 460; if (z > 230) z -= 460; if (z < -230) z += 460; np[i * 3] = x; np[i * 3 + 1] = y; np[i * 3 + 2] = z; } ng.attributes.position.needsUpdate = true; }
    manteau.visible = neige.visible; if (manteau.visible) for (const m of manteau.children) { const u = m.userData, q = dep[u.k]; m.scale.y = 0.05 + ne / 200 * 1.2; m.position.set(u.x + q[0], u.y + q[1], u.z + q[2]); }
    vent.visible = v > 6; if (vent.visible) { const n = vent.count = Math.round(nV * Math.min(1, v / 60)); Q.setFromAxisAngle(Y, -dir); const cx = Math.cos(dir), sz = Math.sin(dir); for (let i = 0; i < n; i++) { const p = vp[i]; p[0] += v * p[3] * 1.5 * dt; if (p[0] > 210) p[0] -= 420; vent.setMatrixAt(i, M4.compose(V.set(p[0] * cx - p[2] * sz, p[1], p[0] * sz + p[2] * cx), Q, E.set(5 + v * 0.22, 1, 1))); } vent.instanceMatrix.needsUpdate = true; }
  };
  S.neutre = () => { UD.uNeige.value = 0; UD.uVent.value.set(4, 0, 1.5); UD.uFosse.value.set(0, 0, 0, 0); };
  S.anime = (t, sol2) => { for (const { G, head, i } of S.canards) if (G.visible) { G.position.y = Math.max(0, Math.sin(t * 2.2 + i * 2)) * 0.12; head.rotation.y = Math.sin(t * 0.9 + i * 1.3) * 0.35; } };
  S.monde = [ciel, P0.groupe, S.fond, trace];
  return S;
}
