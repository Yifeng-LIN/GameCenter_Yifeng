// Petit sac à dos pour les canetons (accroché au nœud « Body » : il suit la marche).
// Il les distingue du robot d'origine.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export function addBackpack(model, color = 0xe8553d) {
  const body = model.getObjectByName('Body');
  if (!body) return null;
  model.updateMatrixWorld(true);
  // dos du corps = plus petit z des maillages du corps (repère local du corps)
  const inv = new THREE.Matrix4().copy(body.matrixWorld).invert();
  const bb = new THREE.Box3(), tmp = new THREE.Box3();
  for (const m of body.children) if (m.isMesh) { m.geometry.computeBoundingBox(); tmp.copy(m.geometry.boundingBox).applyMatrix4(m.matrix); bb.union(tmp); }
  void inv;
  const W = (bb.max.x - bb.min.x) * 0.62, H = (bb.max.y - bb.min.y) * 0.9 || 0.5, D = 0.26;
  const main = new THREE.MeshStandardMaterial({ color, roughness: 0.75 });
  const dark = new THREE.MeshStandardMaterial({ color: new THREE.Color(color).multiplyScalar(0.6), roughness: 0.8 });
  const strap = new THREE.MeshStandardMaterial({ color: 0x2b2f38, roughness: 0.6 });
  const g = new THREE.Group(); g.name = 'SacADos';
  const bag = new THREE.Mesh(new RoundedBoxGeometry(W, H, D, 3, 0.08), main);
  const flap = new THREE.Mesh(new RoundedBoxGeometry(W * 1.02, H * 0.38, D * 1.04, 3, 0.07), dark); flap.position.y = H * 0.33;
  const pocket = new THREE.Mesh(new RoundedBoxGeometry(W * 0.66, H * 0.36, 0.1, 3, 0.04), dark); pocket.position.set(0, -H * 0.18, -D / 2 - 0.03);
  const handle = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.018, 8, 16, Math.PI), strap); handle.position.y = H / 2 + 0.01;
  const badge = new THREE.Mesh(new THREE.CircleGeometry(0.06, 20), new THREE.MeshStandardMaterial({ color: 0xffd23f, emissive: 0x664400, emissiveIntensity: 0.3 }));
  badge.position.set(0, -H * 0.18, -D / 2 - 0.085); badge.rotation.y = Math.PI;
  g.add(bag, flap, pocket, handle, badge);
  for (const s of [-1, 1]) { // bretelles
    const st = new THREE.Mesh(new THREE.BoxGeometry(0.05, H * 0.95, 0.03), strap); st.position.set(s * W * 0.3, 0, D / 2 + 0.01); g.add(st);
  }
  g.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  g.position.set((bb.min.x + bb.max.x) / 2, (bb.min.y + bb.max.y) / 2 + H * 0.1, bb.min.z - D / 2 + 0.03);
  body.add(g);
  return g;
}
