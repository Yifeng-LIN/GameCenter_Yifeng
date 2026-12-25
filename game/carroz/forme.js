// Petit atelier de formes : des boîtes, des tubes et des panneaux rassemblés en un seul maillage (un seul dessin par groupe).
import * as THREE from 'three';

const c0 = new THREE.Color(), v = Array.from({ length: 8 }, () => new THREE.Vector3()), e1 = new THREE.Vector3(), e2 = new THREE.Vector3(), nn = new THREE.Vector3();
export class Tas {
  constructor() { this.P = []; this.N = []; this.C = []; this.U = []; this.F = []; this.fin = 0; this.m = new THREE.Matrix4(); }
  // repère local : origine o, +z vers l’avant selon l’angle a (0 = +z, tourne vers +x)
  pose(x, y, z, a = 0, s = 1) { this.m.makeRotationY(a).setPosition(x, y, z); if (s !== 1) this.m.scale(e1.setScalar(s)); return this; }
  face(pts, col, uv) { // polygone plat convexe, sens direct vu de l’extérieur
    const n = pts.length, Q = []; for (let i = 0; i < n; i++) { const q = v[i] || (v[i] = new THREE.Vector3()); q.set(...pts[i]).applyMatrix4(this.m); Q.push(q); }
    nn.set(0, 0, 0); for (let i = 1; i < n - 1; i++) { e1.subVectors(Q[i], Q[0]); e2.subVectors(Q[i + 1], Q[0]); nn.add(e1.cross(e2)); } nn.normalize(); c0.set(col);
    for (let i = 1; i < n - 1; i++) for (const k of [0, i, i + 1]) { this.P.push(Q[k].x, Q[k].y, Q[k].z); this.N.push(nn.x, nn.y, nn.z); this.C.push(c0.r, c0.g, c0.b); if (uv) this.U.push(...uv[k]); else this.U.push(0, 0); }
    for (let i = 1; i < n - 1; i++) this.F.push(this.fin); return this;
  }
  boite(x, y, z, w, h, d, col, haut = col) { const a = x - w / 2, b = x + w / 2, c = z - d / 2, f = z + d / 2, t = y + h;
    this.face([[a, t, f], [b, t, f], [b, t, c], [a, t, c]], haut); this.face([[a, y, c], [b, y, c], [b, y, f], [a, y, f]], col); this.face([[a, y, f], [b, y, f], [b, t, f], [a, t, f]], col); this.face([[b, y, c], [a, y, c], [a, t, c], [b, t, c]], col); this.face([[b, y, f], [b, y, c], [b, t, c], [b, t, f]], col); this.face([[a, y, c], [a, y, f], [a, t, f], [a, t, c]], col); return this; }
  tube(a, b, r0, r1, n, col, bout = false) { // cylindre ou cône de a vers b
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A).normalize(), u = Math.abs(d.y) > 0.9 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0); u.cross(d).normalize(); const w = d.clone().cross(u), p = (o, r, i) => { const t = i / n * 6.2832; return [o.x + (u.x * Math.cos(t) + w.x * Math.sin(t)) * r, o.y + (u.y * Math.cos(t) + w.y * Math.sin(t)) * r, o.z + (u.z * Math.cos(t) + w.z * Math.sin(t)) * r]; };
    for (let i = 0; i < n; i++) this.face([p(A, r0, i), p(A, r0, i + 1), p(B, r1, i + 1), p(B, r1, i)], col);
    if (bout) { const h = [], k = []; for (let i = 0; i < n; i++) { h.push(p(B, r1, i)); k.push(p(A, r0, n - i)); } this.face(h, col); this.face(k, col); } return this; }
  // peau tendue sur des profils successifs : S = [z, [[x, y]…]] ; cols = couleur de chaque bande
  peau(S, cols, ferme = true) { for (let s = 0; s < S.length - 1; s++) { const [z0, a] = S[s], [z1, b] = S[s + 1], n = a.length; for (let i = 0; i < (ferme ? n : n - 1); i++) { const j = (i + 1) % n; this.face([[...a[i], z0], [...a[j], z0], [...b[j], z1], [...b[i], z1]], cols[i]); } }
    if (ferme) { const a = S[0], b = S[S.length - 1]; this.face(a[1].map((p) => [...p, a[0]]).reverse(), cols[0]); this.face(b[1].map((p) => [...p, b[0]]), cols[0]); } return this; }
  // toit à deux pentes avec sa couche de neige ; faîtage selon z
  toit(x, y, z, w, d, h, ep, bois = 0x5a4030) { const a = w / 2, t = d / 2, N = 0xf1f5fb, P = [[-a, 0], [0, h], [a, 0]].map((p) => [x + p[0], y + p[1]]), Q = [[-a - 0.06, ep], [-a * 0.5, h * 0.5 + ep * 1.12], [0, h + ep * 1.02], [a * 0.5, h * 0.5 + ep * 1.12], [a + 0.06, ep]].map((p) => [x + p[0], y + p[1]]);
    for (const [i, j] of [[0, 1], [1, 2]]) this.face([[...P[i], z - t], [...P[j], z - t], [...P[j], z + t], [...P[i], z + t]], bois);
    for (let i = 0; i < 4; i++) this.face([[...Q[i], z + t], [...Q[i + 1], z + t], [...Q[i + 1], z - t], [...Q[i], z - t]], N);
    for (const s of [1, -1]) { const f = [[...P[0], z + t * s], [...P[1], z + t * s], [...Q[2], z + t * s], [...Q[1], z + t * s], [...Q[0], z + t * s]], g = [[...P[1], z + t * s], [...P[2], z + t * s], [...Q[4], z + t * s], [...Q[3], z + t * s], [...Q[2], z + t * s]]; this.face(s > 0 ? f : f.reverse(), N); this.face(s > 0 ? g : g.reverse(), N); }
    this.face([[...P[0], z - t], [...P[0], z + t], [...Q[0], z + t], [...Q[0], z - t]], N); this.face([[...P[2], z + t], [...P[2], z - t], [...Q[4], z - t], [...Q[4], z + t]], N); return this; }
  // découpe en carrés : on ne dessine que ce qui est devant et assez près ; « fin » : les petits détails, montrés seulement de près
  tuiles(mat, uv, T, L) { const B = new Map(), P = this.P; for (let i = 0; i < this.F.length; i++) { const k = `${Math.floor(P[i * 9] / T)},${Math.floor(P[i * 9 + 2] / T)},${this.F[i]}`; if (!B.has(k)) B.set(k, []); B.get(k).push(i); }
    return [...B].map(([k, l]) => { const t = new Tas(); for (const i of l) { for (let j = 0; j < 9; j++) { t.P.push(P[i * 9 + j]); t.N.push(this.N[i * 9 + j]); t.C.push(this.C[i * 9 + j]); } for (let j = 0; j < 6; j++) t.U.push(this.U[i * 6 + j]); } const m = t.maille(mat, uv); m.geometry.computeBoundingSphere(); m.userData.lim = L[+k.split(',')[2]]; return m; }); }
  geo(uv = false) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.C, 3)); if (uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(this.U, 2)); return g; }
  maille(mat, uv = false) { const m = new THREE.Mesh(this.geo(uv), mat); m.userData.seul = true; m.castShadow = m.receiveShadow = true; m.matrixAutoUpdate = false; return m; }
}
export const matCouleur = () => { const m = new THREE.MeshLambertMaterial({ vertexColors: true }); m.defines = { NO_FADE: 1 }; return m; };

// ---------- des écriteaux : tous les textes dans une seule image ----------
export class Ecriteaux {
  constructor(l = 2048, h = 2048, cw = 512, ch = 64) { this.c = document.createElement('canvas'); this.c.width = l; this.c.height = h; this.g = this.c.getContext('2d'); this.cw = cw; this.ch = ch; this.n = 0; this.t = new Tas(); this.vus = new Map(); }
  case(txt, fond, encre = '#fff', bord = null) { const k = txt + fond; if (this.vus.has(k)) return this.vus.get(k); const { g, cw, ch, c } = this, i = this.n++, nx = c.width / cw, x = (i % nx) * cw, y = (i / nx | 0) * ch; g.fillStyle = fond; g.fillRect(x, y, cw, ch); if (bord) { g.strokeStyle = bord; g.lineWidth = 5; g.strokeRect(x + 5, y + 5, cw - 10, ch - 10); }
    let s = ch * 0.62; g.font = `800 ${s}px system-ui, sans-serif`; const l = g.measureText(txt).width; if (l > cw - 34) { s *= (cw - 34) / l; g.font = `800 ${s}px system-ui, sans-serif`; } g.fillStyle = encre; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, x + cw / 2, y + ch / 2 + 2);
    const u0 = (x + 1.5) / c.width, u1 = (x + cw - 1.5) / c.width, v0 = 1 - (y + ch - 1.5) / c.height, v1 = 1 - (y + 1.5) / c.height, r = [[u0, v0], [u1, v0], [u1, v1], [u0, v1]]; this.vus.set(k, r); return r; }
  // panneau vertical centré en (x, y, z) du repère de « t », tourné vers +z (ou −z si dos)
  pose(m, x, y, z, w, h, uv, dos = false) { this.t.m.copy(m); const a = x - w / 2, b = x + w / 2; if (dos) this.t.face([[b, y, z], [a, y, z], [a, y + h, z], [b, y + h, z]], 0xffffff, uv); else this.t.face([[a, y, z], [b, y, z], [b, y + h, z], [a, y + h, z]], 0xffffff, uv); }
  mailles() { const tx = new THREE.CanvasTexture(this.c); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 8; const m = new THREE.MeshLambertMaterial({ map: tx, emissive: 0xffffff, emissiveMap: tx, emissiveIntensity: 0.22 }); m.defines = { NO_FADE: 1 }; const l = this.t.tuiles(m, true, 500, [1300, 1300]); l.forEach((k) => { k.castShadow = false; }); return l; }
}

// ---------- câbles : toujours visibles, jamais en pointillés, même de loin ----------
export function cables(L) { // L = [{ p: [[x, y, z]…], r }]
  const P = [], D = [], S = [], I = []; let k = 0;
  for (const { p, r } of L) for (let i = 0; i < p.length; i++) { const a = p[Math.max(0, i - 1)], b = p[Math.min(p.length - 1, i + 1)], d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]]; for (const s of [-r, r]) { P.push(...p[i]); D.push(...d); S.push(s); } if (i) I.push(k - 2, k - 1, k, k, k - 1, k + 1); k += 2; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aD', new THREE.Float32BufferAttribute(D, 3)); g.setAttribute('aS', new THREE.Float32BufferAttribute(S, 1)); g.setIndex(I);
  const m = new THREE.ShaderMaterial({ side: THREE.DoubleSide, transparent: true, depthWrite: false, uniforms: { uPx: { value: 0.0016 } }, vertexShader: `attribute vec3 aD; attribute float aS; uniform float uPx; varying float vA; varying float vS; void main(){ vec3 v = position - cameraPosition; float d = length(v); vec3 l = normalize(cross(aD, v)); float r = abs(aS), w = max(r, d * uPx); vA = clamp(r / w * 3., .0, 1.) * smoothstep(3200., 1200., d); vS = sign(aS); gl_Position = projectionMatrix * viewMatrix * vec4(position + l * w * vS, 1.); }`,
    fragmentShader: 'varying float vA, vS; void main(){ gl_FragColor = vec4(mix(vec3(.035, .038, .045), vec3(.12, .13, .15), smoothstep(-.2, .9, vS)), vA); }' });
  const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.userData.seul = true; o.castShadow = false; o.renderOrder = 2; return o;
}
