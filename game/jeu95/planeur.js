// Le grand cerf-volant du carrefour : une voile, une nacelle d’osier à deux places. Il emmène à Brumeval. Nez vers +z, posé à y = 0.
import * as THREE from 'three';

const M = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.75, ...o });

export function planeur(gros, x, y, z, ry) {
  const g = new THREE.Group(), bois = M(0x9a6a42), osier = M(0xc79a5c, { roughness: 0.95 }), brun = M(0x6f4526), toile = new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.75, emissive: 0xffffff, emissiveIntensity: 0.04 });
  const pose = (geo, m, X = 0, Y = 0, Z = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(X, Y, Z); o.castShadow = true; o.userData.seul = true; g.add(o); return o; };
  const tige = (a, b, r = 0.07, m = bois) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), o = pose(new THREE.CylinderGeometry(r, r, A.distanceTo(B), 8), m); o.position.copy(A).add(B).multiplyScalar(0.5); o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.sub(A).normalize()); };
  // la nacelle
  pose(new THREE.CylinderGeometry(1.5, 1.25, 1.1, 26, 1, true).scale(1, 1, 1.25), Object.assign(osier.clone(), { side: THREE.DoubleSide }), 0, 0.72, 0); pose(new THREE.CylinderGeometry(1.25, 1.25, 0.12, 26).scale(1, 1, 1.25), brun, 0, 0.2, 0);
  for (const h of [0.35, 0.8, 1.28]) pose(new THREE.TorusGeometry(1.27 + h * 0.18, h > 1 ? 0.12 : 0.06, 8, 36).rotateX(Math.PI / 2).scale(1, 1, 1.25), brun, 0, h, 0);
  // la voile : un losange bombé, deux couleurs, un bord crème
  const S = 5.4, H = 6.3, at = (u, w) => { const l = 1 - Math.abs(w); return [u * l * S, H - (u * l) ** 2 * 1.3 + w * 0.7, w > 0 ? w * S * 0.7 : w * S * 1.05]; }, P = [], C = [], n = 12, A = new THREE.Color(0x2aa198), B = new THREE.Color(0xf26b4e), K = new THREE.Color(0xfff3dc);
  for (let i = 0; i < n; i++) for (let j = 0; j < n * 2; j++) { const u = [i / n * 2 - 1, (i + 1) / n * 2 - 1], w = [j / n - 1, (j + 1) / n - 1], q = [at(u[0], w[0]), at(u[1], w[0]), at(u[1], w[1]), at(u[0], w[1])], a = (u[0] + u[1]) / 2, b = (w[0] + w[1]) / 2, c = Math.abs(a) > 0.83 || Math.abs(b) > 0.88 ? K : (a > 0) === (b > 0) ? A : B; for (const k of [0, 1, 2, 0, 2, 3]) { P.push(...q[k]); C.push(c.r, c.g, c.b); } }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); geo.computeVertexNormals(); pose(geo, toile);
  tige(at(0, 1), at(0, -1), 0.09); for (const s of [-1, 1]) { tige(at(0, 0), at(s, 0), 0.07); for (const k of [-1, 1]) tige([s * 1.35, 1.3, k * 0.95], at(s * 0.42, k * 0.3), 0.05); }
  // la queue de rubans, qui flotte
  const rub = [0, 1, 2, 3, 4, 5].map((i) => pose(new THREE.PlaneGeometry(1.1, 0.5), M([0xf26b4e, 0xffd23f, 0x2aa198][i % 3], { side: THREE.DoubleSide })));
  let t = 0; g.tourne = (dt, k) => { t += dt * (0.5 + k * 1.2); rub.forEach((o, i) => { o.position.set(Math.sin(t * 3 - i * 0.8) * 0.12 * (i + 1), H - 0.8 - i * 0.28 * (1 - k * 0.5), -S * 1.05 - 0.4 - i * 0.75); o.rotation.set(Math.PI / 2 + 0.35, 0, Math.sin(t * 4 - i) * 0.4); }); }; g.tourne(0.01, 0);
  g.position.set(x, y, z); g.rotation.set(0, ry, 0, 'YXZ'); gros.add(g); return g;
}
