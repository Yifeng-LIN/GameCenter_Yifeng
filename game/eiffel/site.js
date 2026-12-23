// Le lieu : le Champ-de-Mars, la Seine, Paris autour (dessin simplifié), le chantier, la météo et les canetons.
import * as THREE from 'three';
import { GLTFLoader } from '../lib/addons/loaders/GLTFLoader.js';
import { dehors, dedans, NIVEAUX } from './structure.js';
import { hauteurJ } from './tour.js';

const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), E = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0);
const alea = (s) => () => ((s = s * 16807 % 2147483647) / 2147483647);
const lam = (c, o) => new THREE.MeshLambertMaterial({ color: c, ...o });
const SX = [-1, 1, 1, -1], SZ = [-1, -1, 1, 1]; // les quatre piliers ; la Seine est du côté z +

export function site(scene) {
  const r = alea(11), S = {};
  // ---------- ciel ----------
  const ciel = new THREE.Mesh(new THREE.SphereGeometry(3000, 40, 20), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { t: { value: null }, h: { value: new THREE.Color(0xc4d8e6) }, g: { value: 1 } },
    vertexShader: 'varying vec3 d; void main(){ d = normalize(position); vec4 p = projectionMatrix * mat4(mat3(viewMatrix)) * vec4(position, 1.); gl_Position = p.xyww; }',
    fragmentShader: `varying vec3 d; uniform sampler2D t; uniform vec3 h; uniform float g; void main(){ vec3 n = normalize(d); float u = atan(n.z, n.x) / 6.2831853 + .5; float v = clamp(asin(clamp(n.y, -1., 1.)) / 1.5707963, .004, .996); vec3 c = textureGrad(t, vec2(u, v), vec2(.0004, 0.), vec2(0., .0008)).rgb; c = mix(c, h, smoothstep(.2, 0., n.y)); gl_FragColor = vec4(mix(h * .78, c, g), 1.);
#include <colorspace_fragment>
 }` })); ciel.frustumCulled = false; ciel.renderOrder = -1; scene.add(ciel); S.ciel = ciel;
  S.pret = new THREE.TextureLoader().loadAsync('../assets/monde/ciel.webp').then((t) => { t.wrapS = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; ciel.material.uniforms.t.value = t; });

  // ---------- sol peint ----------
  const T = 2048, D = 1500, c = document.createElement('canvas'); c.width = c.height = T; const g = c.getContext('2d'), k = T / D, X = (x) => (x + D / 2) * k, R = (x0, z0, x1, z1, col) => { g.fillStyle = col; g.fillRect(X(x0), X(z0), (x1 - x0) * k, (z1 - z0) * k); };
  R(-750, -750, 750, 750, '#a9a294'); // rues
  for (let x = -750; x < 750; x += 74) for (let z = -750; z < 750; z += 58) R(x + 7, z + 6, x + 69, z + 53, r() < 0.2 ? '#8fa070' : '#bcb29f');
  R(-150, -750, 150, 160, '#d6c8a6'); // Champ-de-Mars : allées de sable
  R(-46, -740, 46, -110, '#7fa552'); R(-120, -740, -62, -110, '#749a4b'); R(62, -740, 120, -110, '#749a4b'); for (const z of [-250, -400, -560]) R(-150, z, 150, z + 16, '#d6c8a6');
  R(-140, -95, -78, 120, '#779d4e'); R(78, -95, 140, 120, '#779d4e');
  R(-150, 330, 150, 560, '#86aa58'); R(-30, 330, 30, 560, '#7fb5cc'); R(-36, 326, 36, 332, '#d6c8a6');
  R(-750, 158, 750, 172, '#8d8a84'); R(-750, 318, 750, 330, '#8d8a84'); R(-750, 172, 750, 180, '#c9bfae'); R(-750, 310, 750, 318, '#c9bfae'); R(-750, 180, 750, 310, '#5d8a92'); // quais et Seine
  const im = g.getImageData(0, 0, T, T), d = im.data; for (let i = 0; i < d.length; i += 4) { const n = (r() - 0.5) * 16; d[i] += n; d[i + 1] += n; d[i + 2] += n; } g.putImageData(im, 0, 0);
  const st = new THREE.CanvasTexture(c); st.colorSpace = THREE.SRGBColorSpace; st.anisotropy = 8;
  const sol = new THREE.Mesh(new THREE.PlaneGeometry(D, D).rotateX(-Math.PI / 2), lam(0xffffff, { map: st })); sol.receiveShadow = true; const loin = new THREE.Mesh(new THREE.CircleGeometry(3200, 48).rotateX(-Math.PI / 2), lam(0xaaa596)); loin.position.y = -1.2; scene.add(sol, loin);
  const eau = new THREE.Mesh(new THREE.PlaneGeometry(6000, 130).rotateX(-Math.PI / 2).translate(0, 0.12, 245), new THREE.MeshStandardMaterial({ color: 0x3f6f78, roughness: 0.25, metalness: 0.1 })); eau.receiveShadow = true; scene.add(eau);
  const boite = (w, h, p, x, y, z, m) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, p), m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; return o; };
  const pierre = lam(0xcfc3aa), pont = new THREE.Group(); pont.add(boite(34, 2.4, 150, 0, 5.2, 245, pierre)); for (const z of [198, 222, 245, 268, 292]) pont.add(boite(36, 5, 5, 0, 2.2, z, pierre)); pont.traverse((o) => { o.castShadow = false; }); scene.add(pont);

  // ---------- immeubles : une seule forme répétée ----------
  const L = []; for (let x = -1240; x < 1240; x += 74) for (let z = -1180; z < 1180; z += 58) { const cx = x + 38, cz = z + 29.5; if (Math.abs(cx) < 185 && cz < 620) continue; if (cz > 120 && cz < 362) continue; if (Math.hypot(cx, cz) > 1220 || r() < 0.06) continue; L.push([cx, cz, 50 + r() * 10, 36 + r() * 8, 15 + r() * 7]); }
  const fc = document.createElement('canvas'); fc.width = 64; fc.height = 64; { const q = fc.getContext('2d'); q.fillStyle = '#fff'; q.fillRect(0, 0, 64, 64); q.fillStyle = '#e4ddcf'; q.fillRect(0, 56, 64, 4); q.fillStyle = '#66707c'; q.fillRect(20, 14, 24, 38); q.fillStyle = '#d9d2c4'; q.fillRect(31, 14, 2, 38); q.fillStyle = '#4a4a4c'; q.fillRect(16, 44, 32, 8); } const ft = new THREE.CanvasTexture(fc); ft.wrapS = ft.wrapT = THREE.RepeatWrapping; ft.colorSpace = THREE.SRGBColorSpace; ft.anisotropy = 4;
  const mf = lam(0xffffff, { map: ft }); mf.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\n { vec3 e = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz)); vec3 q = position * e; vMapUv = abs(normal.x) > .5 ? vec2(q.z / 3.2, q.y / 3.4) : vec2(q.x / 3.2, q.y / 3.4); }'); };
  const mur = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), mf, L.length), toit = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.58, 0.7071, 1, 4, 1).rotateY(Math.PI / 4).translate(0, 0.5, 0), lam(0xffffff, { flatShading: true }), L.length), col = new THREE.Color();
  L.forEach(([x, z, w, p, h], i) => { mur.setMatrixAt(i, M4.compose(V.set(x, 0, z), Q.identity(), E.set(w, h, p))); mur.setColorAt(i, col.setHSL(0.1 + r() * 0.03, 0.22 + r() * 0.1, 0.72 + r() * 0.12)); toit.setMatrixAt(i, M4.compose(V.set(x, h, z), Q, E.set(w + 0.6, 4.6, p + 0.6))); toit.setColorAt(i, col.setHSL(0.58, 0.08, 0.36 + r() * 0.12)); }); scene.add(mur, toit);
  // ---------- arbres ----------
  const A = []; for (let z = -730; z < 130; z += 11) for (const x of [-140, -128, 128, 140]) if (r() > 0.08) A.push([x + r() * 3, z + r() * 3]); for (let x = -730; x < 730; x += 13) if (Math.abs(x) > 26) for (const z of [176, 314]) if (r() > 0.1) A.push([x, z]); for (let i = 0; i < 60; i++) A.push([(r() < 0.5 ? -1 : 1) * (86 + r() * 50), -90 + r() * 200]); for (let i = 0; i < 50; i++) A.push([(r() < 0.5 ? -1 : 1) * (45 + r() * 100), 345 + r() * 200]);
  const ag = new THREE.IcosahedronGeometry(1, 1), ap = ag.attributes.position; for (let i = 0; i < ap.count; i++) { V.fromBufferAttribute(ap, i); const n = 1 + 0.16 * Math.sin(V.x * 7 + V.y * 5) * Math.cos(V.z * 6); ap.setXYZ(i, V.x * n, V.y * n, V.z * n); } ag.computeVertexNormals();
  const feuille = new THREE.InstancedMesh(ag, lam(0xffffff), A.length), tronc = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.3, 0.45, 5, 5).translate(0, 2.5, 0), lam(0x5d4a38), A.length);
  A.forEach(([x, z], i) => { const t = 3.2 + r() * 1.8; feuille.setMatrixAt(i, M4.compose(V.set(x, 5 + t * 0.7, z), Q.setFromAxisAngle(Y, r() * 6), E.set(t, t * 1.15, t))); feuille.setColorAt(i, col.setHSL(0.24 + r() * 0.05, 0.4, 0.27 + r() * 0.1)); tronc.setMatrixAt(i, M4.makeTranslation(x, 0, z)); }); scene.add(feuille, tronc);

  // ---------- fondations ----------
  const terre = lam(0x6f5238), beton = lam(0xb9b2a4), taille = lam(0xd8ccb2), fer = lam(0x54606a), bois = lam(0xb98a52), F = []; S.fond = new THREE.Group(); scene.add(S.fond);
  for (let p = 0; p < 4; p++) {
    const cx = SX[p] * 49.8, cz = SZ[p] * 49.8, seine = SZ[p] > 0, G = new THREE.Group(); G.position.set(cx, 0, cz); S.fond.add(G);
    const trou = new THREE.Mesh(new THREE.PlaneGeometry(34, 34).rotateX(-Math.PI / 2), terre); trou.position.y = 0.08; trou.receiveShadow = true; const fondN = new THREE.Mesh(new THREE.PlaneGeometry(27, 27).rotateX(-Math.PI / 2), lam(0x2c2119)); fondN.position.y = 0.14; G.add(trou, fondN);
    const tas = []; for (let i = 0; i < 5; i++) { const o = new THREE.Mesh(new THREE.ConeGeometry(5 + r() * 2, 4 + r() * 1.5, 9), terre); o.position.set(SX[p] * (22 + r() * 3), 1.8, -14 + i * 7); o.castShadow = true; tas.push(o); G.add(o); }
    const blocs = [], cais = []; for (let i = 0; i < 4; i++) { const sx = i % 2 ? 1 : -1, sz = i > 1 ? 1 : -1, b = boite(7.5, 3.6, 7.5, sx * 12.67, 0, sz * 12.67, beton), h = boite(4.6, 1.6, 4.6, sx * 12.67, 0, sz * 12.67, taille); blocs.push(b, h); G.add(b, h); if (seine) { const q = new THREE.Group(); q.add(boite(9, 6, 9, 0, 0, 0, fer)); const ch = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 0.8, 9, 10), fer); ch.position.y = 6; ch.castShadow = true; q.add(ch); q.position.set(sx * 12.67, 0, sz * 12.67); cais.push(q); G.add(q); } }
    const murs = new THREE.Group(); for (const [w, q, x, z] of [[26, 1.4, 0, 13], [26, 1.4, 0, -13], [1.4, 26, 13, 0], [1.4, 26, -13, 0]]) murs.add(boite(w, 4, q, x, 2, z, taille)); G.add(murs);
    F.push({ trou, fondN, tas, blocs, cais, murs });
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
  const pg = new THREE.CapsuleGeometry(0.36, 1.0, 2, 6).translate(0, 0.86, 0), foule = new THREE.InstancedMesh(pg, lam(0xffffff), 900); foule.count = 0; foule.frustumCulled = false; scene.add(foule); S.foule = foule;
  const PF = []; for (let i = 0; i < 900; i++) { const q = i % 20, e = q < 10 ? 0 : q < 17 ? 1 : 2, o = [33.5, 19, 8.6][e], n = [16.5, 6.8, 5.2][e]; let x, z; do { x = (r() * 2 - 1) * o; z = (r() * 2 - 1) * o; } while (Math.abs(x) < n && Math.abs(z) < n); PF.push([x, [58.8, 116.8, e === 2 && r() < 0.5 ? 280.1 : 276.4][e], z, e, r() * 6]); foule.setColorAt(i, col.setHSL(r(), 0.55, 0.35 + r() * 0.35)); }
  S.majFoule = (n, dep, t) => { foule.count = Math.min(900, Math.round(n * 0.09)); for (let i = 0; i < foule.count; i++) { const p = PF[i], u = dep[p[3]]; foule.setMatrixAt(i, M4.makeTranslation(p[0] + u[0] + Math.sin(t * 0.3 + p[4]) * 0.8, p[1] + u[1] + Math.abs(Math.sin(t * 3 + p[4])) * 0.12, p[2] + u[2])); } foule.instanceMatrix.needsUpdate = true; };
  const nO = 90, ouv = new THREE.InstancedMesh(pg, lam(0xffffff), nO); ouv.frustumCulled = false; scene.add(ouv); const PO = []; for (let i = 0; i < nO; i++) { const p = i % 4; PO.push([SX[p] * (30 + r() * 52), SZ[p] * (30 + r() * 52), r() * 6, 1 + r() * 2]); ouv.setColorAt(i, col.setHSL(0.6 * r(), 0.3, 0.3 + r() * 0.3)); }

  // ---------- avant le chantier : tracé à la craie et panneau ----------
  const trace = new THREE.Group(), craie = new THREE.MeshBasicMaterial({ color: 0xffffff }); for (let p = 0; p < 4; p++) for (const [w, d2, x, z] of [[25.3, 0.7, 0, 12.67], [25.3, 0.7, 0, -12.67], [0.7, 25.3, 12.67, 0], [0.7, 25.3, -12.67, 0]]) { const o = new THREE.Mesh(new THREE.PlaneGeometry(w, d2).rotateX(-Math.PI / 2), craie); o.position.set(SX[p] * 49.8 + x, 0.1, SZ[p] * 49.8 + z); trace.add(o); } scene.add(trace);
  const pc = document.createElement('canvas'); pc.width = 1024; pc.height = 512; { const q = pc.getContext('2d'); q.fillStyle = '#fffdf4'; q.fillRect(0, 0, 1024, 512); q.lineWidth = 22; q.strokeStyle = '#1b3f73'; q.strokeRect(11, 11, 1002, 490); q.fillStyle = '#1b3f73'; q.textAlign = 'center'; q.font = '900 104px Nunito,Arial'; q.fillText('CHANTIER', 512, 150); q.font = '800 66px Nunito,Arial'; q.fillText('Une tour de 300 mètres', 512, 270); q.font = '700 50px Nunito,Arial'; q.fillText('Paris, 28 janvier 1887', 512, 370); } const pt = new THREE.CanvasTexture(pc); pt.colorSpace = THREE.SRGBColorSpace; pt.anisotropy = 4;
  const panneau = new THREE.Group(), face = new THREE.Mesh(new THREE.BoxGeometry(9, 4.5, 0.25), [bois, bois, bois, bois, lam(0xffffff, { map: pt }), bois]); face.position.y = 4.6; face.castShadow = true; panneau.add(face, boite(0.35, 4.6, 0.35, -3.4, 1.2, -0.1, bois), boite(0.35, 4.6, 0.35, 3.4, 1.2, -0.1, bois)); panneau.position.set(-6, 0, 118); scene.add(panneau); S.panneau = panneau;
  // les deux canetons, chefs de chantier
  S.canards = []; const pal = (sh, b) => ({ shell: sh, beak: b, feet: b, eye: 0xff7d1a, face: 0xc9ced6, sole: 0x2456c9, metal: 0xc4c9d0, lens: 0x05070c, optique: 0x101114, servo2: 0x0c0d0f, led: 0x33ff99, etiq: 0xc9ced6, fil: 0xb3372a, vis: 0x3a3d42, glint: 0xffffff });
  S.canardsPrets = new GLTFLoader().loadAsync('../assets/monde/canard.glb').then((o) => { [[pal(0x4fa9ea, 0xffb21a), 1.5], [pal(0xffc92e, 0xf2571d), 5]].forEach(([c, x], i) => { const d = o.scene.clone(true), mm = {}; d.traverse((q) => { if (q.isMesh) { const n = q.material.name; q.material = mm[n] ||= new THREE.MeshStandardMaterial({ color: c[n] ?? 0x1b1d21, roughness: 0.4, vertexColors: !!q.geometry.attributes.color }); q.castShadow = true; } }); const G = new THREE.Group(); G.add(d); const head = d.getObjectByName('head'), casque = new THREE.Mesh(new THREE.SphereGeometry(0.62, 20, 10, 0, 7, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: i ? 0xffffff : 0xffd23f, roughness: 0.35 })), bord = new THREE.Mesh(new THREE.CylinderGeometry(0.74, 0.74, 0.07, 24), casque.material); const b = new THREE.Box3().setFromObject(head); d.updateMatrixWorld(true); b.setFromObject(head); const haut = head.worldToLocal(V.set((b.min.x + b.max.x) / 2, b.max.y, (b.min.z + b.max.z) / 2)).clone(); casque.position.copy(haut).y -= 0.16; bord.position.copy(casque.position); head.add(casque, bord); G.position.set(x, 0, 120); G.rotation.y = 0; scene.add(G); S.canards.push({ G, head, i }); }); });

  // ---------- état du chantier au jour j ----------
  S.chantier = (j, t, actif, plein) => {
    const cl = (a, b) => Math.min(1, Math.max(0, (j - a) / (b - a))), h = hauteurJ(j);
    trace.visible = j < 12; panneau.visible = j <= 0; for (const c of S.canards) c.G.visible = j <= 0;
    F.forEach((f, p) => { const e = p * 5, cr = cl(4 + e, 60 + e), m = cl(75 + e, 150); f.trou.visible = cr > 0 && j < 700; f.fondN.visible = cr > 0.1 && j < 600; f.trou.scale.setScalar(Math.max(0.01, Math.min(1, cr * 1.6))); f.fondN.scale.setScalar(Math.max(0.01, cr)); f.tas.forEach((o, i) => { const v = Math.min(1, Math.max(0, cr * 5 - i)) * (1 - cl(420 + i * 12, 470 + i * 12)); o.visible = v > 0.02; o.scale.setScalar(Math.max(0.01, v)); });
      f.blocs.forEach((b, i) => { const v = Math.min(1, Math.max(0, m * 1.4 - (i % 2) * 0.4)); b.visible = v > 0.01; b.position.y = i % 2 ? 1.8 + v * 2 - 1.2 : -1.9 + v * 3; }); f.cais.forEach((q, i) => { const v = Math.min(1, Math.max(0, cl(10 + i * 6, 70 + i * 6))); q.visible = v > 0 && v < 1; q.position.y = 9 * (1 - v) - 4 + (v < 0.12 ? 12 * (1 - v / 0.12) : 0); }); const mu = cl(580 + p * 12, 690 + p * 8); f.murs.visible = mu > 0; f.murs.scale.y = Math.max(0.01, mu); });
    const po = (o, a, b) => { o.visible = a > 0 && b < 1; o.scale.y = Math.max(0.01, Math.min(a, 1 - b)); }; po(petits, cl(245, 268), cl(405, 425)); po(grands, cl(262, 288), cl(410, 429));
    derricks.forEach((G, p) => { G.visible = actif && j > 140 && j < 262; if (G.visible) bouge(G, t, p, 14); });
    rampes.forEach((G, p) => { const deux = j > 575; G.visible = actif && j > 240 && j < 774 && (!deux || p < 2); if (!G.visible) return; if (deux) G.position.set((p ? 1 : -1) * 2.4, Math.min(276, h) + 1, 0); else { const m = (dehors(h) + dedans(h)) / 2; G.position.set(SX[p] * m, h + 1, SZ[p] * m); } bouge(G, t, p, Math.min(h, 46)); });
    ouv.visible = actif && j > 0 && j < 790; if (ouv.visible) { PO.forEach(([x, z, f, v], i) => { const a = t * 0.25 * v + f; ouv.setMatrixAt(i, M4.makeTranslation(x + Math.sin(a) * 6, 0.1, z + Math.cos(a * 0.7) * 6)); }); ouv.instanceMatrix.needsUpdate = true; }
  };
  // ---------- météo ----------
  const rc = document.createElement('canvas'); rc.width = rc.height = 32; { const q = rc.getContext('2d'); q.fillStyle = '#fff'; q.beginPath(); q.arc(16, 16, 14, 0, 7); q.fill(); } const rond = new THREE.CanvasTexture(rc);
  const nN = 2600, np = new Float32Array(nN * 3); for (let i = 0; i < nN; i++) { np[i * 3] = (r() - 0.5) * 460; np[i * 3 + 1] = r() * 340; np[i * 3 + 2] = (r() - 0.5) * 460; } const ng = new THREE.BufferGeometry(); ng.setAttribute('position', new THREE.BufferAttribute(np, 3)); const neige = new THREE.Points(ng, new THREE.PointsMaterial({ color: 0xffffff, size: 2.1, map: rond, alphaTest: 0.3, transparent: true, depthWrite: false })); neige.frustumCulled = false; scene.add(neige);
  const manteau = new THREE.Group(), blanc = lam(0xffffff); for (const [k, o, i, y] of [[0, 34.6, 15, 58.72], [1, 19.8, 6, 116.72], [2, 9.4, 0, 280.02]]) for (const s of [[-o, o, i, o], [-o, o, -o, -i], [i, o, -i, i], [-o, -i, -i, i]]) { const w = s[1] - s[0], q = s[3] - s[2]; if (w <= 0 || q <= 0) continue; const m = new THREE.Mesh(new THREE.BoxGeometry(w, 1, q).translate(0, 0.5, 0), blanc); m.position.set((s[0] + s[1]) / 2, y, (s[2] + s[3]) / 2); m.userData = { k, x: m.position.x, y, z: m.position.z }; m.receiveShadow = true; manteau.add(m); } scene.add(manteau);
  const nV = 150, vp = []; for (let i = 0; i < nV; i++) vp.push([(r() - 0.5) * 420, 4 + r() ** 0.8 * 320, (r() - 0.5) * 360, 0.7 + r() * 0.6]); const vent = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 0.3, 0.3), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.55, depthWrite: false }), nV); vent.frustumCulled = false; scene.add(vent);
  S.meteo = (dt, t, { v, dir, neige: ne }, dep) => {
    neige.visible = ne > 0.02; if (neige.visible) { ng.setDrawRange(0, Math.round(nN * Math.min(1, 0.25 + ne / 200))); const wx = Math.cos(dir) * v * 0.4, wz = Math.sin(dir) * v * 0.4; for (let i = 0; i < nN; i++) { let x = np[i * 3] + wx * dt, y = np[i * 3 + 1] - (9 + i % 5) * dt, z = np[i * 3 + 2] + wz * dt; if (y < 0) y += 340; if (x > 230) x -= 460; if (x < -230) x += 460; if (z > 230) z -= 460; if (z < -230) z += 460; np[i * 3] = x; np[i * 3 + 1] = y; np[i * 3 + 2] = z; } ng.attributes.position.needsUpdate = true; }
    manteau.visible = neige.visible; if (manteau.visible) for (const m of manteau.children) { const u = m.userData, q = dep[u.k]; m.scale.y = 0.05 + ne / 200 * 1.2; m.position.set(u.x + q[0], u.y + q[1], u.z + q[2]); }
    vent.visible = v > 6; if (vent.visible) { const n = vent.count = Math.round(nV * Math.min(1, v / 60)); Q.setFromAxisAngle(Y, -dir); const cx = Math.cos(dir), sz = Math.sin(dir); for (let i = 0; i < n; i++) { const p = vp[i]; p[0] += v * p[3] * 1.5 * dt; if (p[0] > 210) p[0] -= 420; vent.setMatrixAt(i, M4.compose(V.set(p[0] * cx - p[2] * sz, p[1], p[0] * sz + p[2] * cx), Q, E.set(5 + v * 0.22, 1, 1))); } vent.instanceMatrix.needsUpdate = true; }
  };
  S.anime = (t, sol2) => { for (const { G, head, i } of S.canards) if (G.visible) { G.position.y = Math.max(0, Math.sin(t * 2.2 + i * 2)) * 0.12; head.rotation.y = Math.sin(t * 0.9 + i * 1.3) * 0.35; } };
  S.monde = [ciel, sol, loin, eau, pont, mur, toit, feuille, tronc, S.fond, trace];
  return S;
}
