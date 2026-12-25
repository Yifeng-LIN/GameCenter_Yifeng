// L’hélicoptère du carrefour : il emmène à la station de ski des Carroz. Nez vers +z, patins posés à y = 0.
import * as THREE from 'three';

const M = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.42, metalness: 0.1, ...o });

export function helico(gros, x, y, z, ry) {
  const g = new THREE.Group(), rouge = M(0xd9232e), jaune = M(0xffc21a), noir = M(0x20242c, { roughness: 0.6 }), gris = M(0xb9c0c8, { metalness: 0.6 }), verre = M(0x9fd4f2, { transparent: true, opacity: 0.32, roughness: 0.06, depthWrite: false });
  const pose = (geo, m, X, Y, Z, dans = g) => { const o = new THREE.Mesh(geo, m); o.position.set(X, Y, Z); o.castShadow = m !== verre; o.userData.seul = true; dans.add(o); return o; };
  const tube = (a, b, r, m, r2 = r, dans = g) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), o = pose(new THREE.CylinderGeometry(r2, r, A.distanceTo(B), 12), m, 0, 0, 0, dans); o.position.copy(A).add(B).multiplyScalar(0.5); o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.sub(A).normalize()); return o; };
  // la coque : un plancher en cuve, une bulle de verre devant, le moteur derrière
  pose(new THREE.SphereGeometry(1, 28, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2).scale(1.5, 0.95, 2.7), rouge, 0, 1.55, 0.5);
  pose(new THREE.TorusGeometry(1, 0.045, 8, 40).rotateX(Math.PI / 2).scale(1.5, 1.6, 2.7), jaune, 0, 1.55, 0.5);
  pose(new THREE.SphereGeometry(1, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2).scale(1.48, 2.35, 2.66), verre, 0, 1.56, 0.5);
  pose(new THREE.SphereGeometry(1, 22, 16).scale(1.2, 1.15, 1.75), rouge, 0, 2.55, -1.75);
  pose(new THREE.CylinderGeometry(0.4, 0.55, 0.7, 16), noir, 0, 3.98, -0.3); pose(new THREE.BoxGeometry(0.9, 0.42, 2.3), rouge, 0, 3.82, -0.95);
  for (const s of [-1, 1]) { tube([s * 1.42, 1.6, -0.3], [s * 0.5, 3.8, -0.3], 0.06, rouge); tube([s * 0.45, 3.1, -2.6], [s * 0.6, 3.1, -3.5], 0.18, noir, 0.22); }
  // la queue, sa dérive et sa petite hélice
  tube([0, 2.7, -2.9], [0, 3.1, -6.6], 0.42, rouge, 0.17); tube([0, 2.93, -5], [0, 2.98, -5.45], 0.29, jaune, 0.25);
  const der = pose(new THREE.BoxGeometry(0.12, 1.7, 0.75), rouge, 0, 3.65, -6.75); der.rotation.x = -0.35; pose(new THREE.BoxGeometry(2, 0.08, 0.5), jaune, 0, 3.02, -5.9);
  const petit = new THREE.Group(); petit.position.set(0.22, 3.45, -6.75); g.add(petit); for (const a of [0, Math.PI / 2]) pose(new THREE.BoxGeometry(0.05, 1.7, 0.14), noir, 0, 0, 0, petit).rotation.x = a;
  // les patins
  for (const s of [-1, 1]) { tube([s * 1.45, 0.1, -1.9], [s * 1.45, 0.1, 2.3], 0.09, gris); tube([s * 1.45, 0.1, 2.3], [s * 1.45, 0.42, 2.75], 0.09, gris); for (const k of [-1, 1.3]) tube([s * 1.45, 0.1, k], [s * 0.7, 1, k], 0.07, gris); }
  // le grand rotor : trois pales
  const rotor = new THREE.Group(); rotor.position.set(0, 4.5, -0.3); g.add(rotor); tube([0, 4.2, -0.3], [0, 4.6, -0.3], 0.12, gris); pose(new THREE.CylinderGeometry(0.3, 0.3, 0.18, 14), gris, 0, 0, 0, rotor);
  for (let i = 0; i < 3; i++) { const p = new THREE.Group(); p.rotation.y = i * Math.PI * 2 / 3; rotor.add(p); pose(new THREE.BoxGeometry(4.6, 0.06, 0.34), noir, 2.5, 0, 0, p); pose(new THREE.BoxGeometry(0.5, 0.065, 0.345), jaune, 4.6, 0, 0, p); }
  g.tourne = (dt, k) => { rotor.rotation.y += dt * 26 * k; petit.rotation.x += dt * 40 * k; };
  g.position.set(x, y, z); g.rotation.set(0, ry, 0, 'YXZ'); gros.add(g); return g;
}
