// Petites surprises : le fantôme de ton record, la baleine, le ballon du village et le podium.
import * as THREE from 'three';
import { place } from '../js/gfx/flora.js';
import { sfx } from '../js/audio.js';
import { clamp, mix, doux, ecart, confetti, ECUME } from './effets.js';

// ---------- fantôme : la meilleure partie, enregistrée quatre fois par seconde ----------
const COURSES = ['ski', 'luge', 'auto', 'bateau', 'parapente'], cle = (k) => 'vacances.fantome.' + k;
export class Fantome {
  constructor(scene) {
    const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), d = g.createLinearGradient(0, 8, 0, 120); d.addColorStop(0, '#eaf8ff'); d.addColorStop(1, '#7cc8ff'); g.fillStyle = d; g.beginPath(); g.moveTo(24, 112); g.lineTo(24, 58); g.arc(64, 54, 40, Math.PI, 0); g.lineTo(104, 112); for (let i = 0; i < 4; i++) g.quadraticCurveTo(94 - i * 20, 94, 84 - i * 20, 112); g.fill();
    g.fillStyle = '#14243d'; g.beginPath(); g.ellipse(50, 50, 6, 9, 0, 0, 7); g.ellipse(78, 50, 6, 9, 0, 0, 7); g.fill(); g.fillStyle = '#ffb21a'; g.beginPath(); g.ellipse(64, 69, 17, 7, 0, 0, 7); g.fill();
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; this.s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, opacity: 0.6, depthWrite: false, toneMapped: false, fog: false })); this.s.scale.set(3.4, 3.4, 1); this.s.visible = false; this.s.renderOrder = 8; scene.add(this.s); this.R = null; this.L = null;
  }
  debut(k, id) { this.cache(); if (!k || !COURSES.includes(id)) return; this.R = []; this.dit = false; try { const l = JSON.parse(localStorage.getItem(cle(k)) || 'null'); this.L = Array.isArray(l) && l.length > 6 ? l : null; } catch (e) { /* pas de fantôme */ } }
  cache() { this.s.visible = false; this.R = this.L = null; }
  maj(J, p) {
    if (!J.chrono || !this.R) { this.s.visible = false; return; } const T = J.temps * 4, i = Math.floor(T), r = (x) => Math.round(x * 10) / 10; if (this.R.length <= i * 3 && i < 1200) while (this.R.length <= i * 3) this.R.push(r(p.x), r(p.y), r(p.z));
    const L = this.L; if (!L || i * 3 + 5 >= L.length) { this.s.visible = false; return; } const k = T - i, a = i * 3; this.s.position.set(mix(L[a], L[a + 3], k), mix(L[a + 1], L[a + 4], k) + 2.6 + Math.sin(T) * 0.2, mix(L[a + 2], L[a + 5], k)); const d = this.s.position.distanceTo(p); this.s.visible = d < 160 && J.temps > 0.8; this.s.material.opacity = clamp((d - 3) / 8, 0, 1) * 0.62;
    if (!this.dit && J.temps > 3.5) { this.dit = true; J.msg('Voilà le fantôme de ton record : bats-le !', 2.2); }
  }
  garde(k, bat) { if (this.R && this.R.length > 9 && (bat || !this.L)) try { localStorage.setItem(cle(k), JSON.stringify(this.R)); } catch (e) { /* plus de place */ } }
}

// ---------- baleine : elle bondit hors de l’eau ----------
export class Baleine {
  constructor(J) { this.J = J; this.g = place('baleine', J.G.scene, 0, -60, 0); this.g.rotation.order = 'YXZ'; this.g.visible = false; const b = new THREE.Box3().setFromObject(this.g), s = b.getSize(new THREE.Vector3()); this.k = 13 / Math.max(s.x, s.y, s.z); this.g.scale.setScalar(this.k); this.t = 9; this.att = 12; }
  saute(x, z, a) { Object.assign(this, { x, z, a, t: 0, ec: 0 }); this.g.visible = true; }
  maj(dt, village) {
    if (village && (this.att -= dt) < 0) { this.att = 24 + Math.random() * 22; this.saute(-40 + Math.random() * 70, 176 + Math.random() * 20, Math.random() < 0.5 ? 1.5 : -1.5); }
    if (!this.g.visible) return; this.t += dt; const u = this.t / 2.7, s = Math.sin(this.a), c = Math.cos(this.a), d = (u - 0.5) * 24, y = Math.sin(clamp(u, 0, 1) * Math.PI) * 11 - 5; this.g.position.set(this.x + s * d, y, this.z + c * d); this.g.rotation.set((u - 0.5) * 2, this.a, Math.sin(u * 3) * 0.2);
    if (this.ec === 0 && y > -1.5 || this.ec === 1 && u > 0.8 && y < 0) { this.ec++; this.J.P.boum(this.x + s * d, 0.5, this.z + c * d, 90, { ...ECUME, taille: 1.4, vie: 1.3 }, 14); sfx.jump(); } if (u > 1.05) this.g.visible = false;
  }
}

// ---------- ballon de plage : on le pousse, les animaux le renvoient ----------
export class Ballon {
  constructor(J, x, z) { this.J = J; this.W = J.G.W; this.o = place('ballon', J.G.scene, x, 0, z); const b = new THREE.Box3().setFromObject(this.o), s = b.getSize(new THREE.Vector3()); this.r = 1.05; this.g = new THREE.Group(); J.G.scene.add(this.g); this.g.add(this.o); const k = 2.1 / Math.max(s.x, s.y, s.z), c = b.getCenter(new THREE.Vector3()); this.o.scale.setScalar(k); this.o.position.set((x - c.x) * k, -c.y * k, (z - c.z) * k); this.p = new THREE.Vector3(x, this.W.marche(x, z) + this.r, z); this.d = this.p.clone(); this.v = new THREE.Vector3(); this.n = 0; this.q = new THREE.Quaternion(); this.ax = new THREE.Vector3(); }
  maj(dt, t, on, B, gens) {
    const { p, v, g, r, J, W } = this; g.visible = on && p.distanceTo(J.G.camera.position) < 90; if (!on) return; const b = B.root.position, dx = p.x - b.x, dz = p.z - b.z, d = Math.hypot(dx, dz) || 1;
    if (d < 2.5 && p.y - b.y < 4 && t > (this.att || 0)) { const f = 7 + B.speed * 1.15; v.set(dx / d * f, 5.5 + B.speed * 0.25, dz / d * f); this.att = t + 0.25; this.joue = true; sfx.move(); }
    for (const n of gens) { const x = p.x - n.position.x, z = p.z - n.position.z; if (this.joue && Math.hypot(x, z) < 2.6 && t > (n.userData.passe || 0)) { n.userData.passe = t + 1.5; n.userData.hop = 0.8; const l = Math.max(3, d), T = 1.25; v.set((b.x - p.x) / T * Math.min(1, 14 / l), 11, (b.z - p.z) / T * Math.min(1, 14 / l)); this.n++; sfx.quack(1.1); J.msg(this.n % 3 ? `Belle passe ! ${this.n}` : `${this.n} passes, champion !`, 1.4); J.P.boum(p.x, p.y + 1, p.z, this.n % 3 ? 12 : 60, confetti, 7); } }
    v.y -= 20 * dt; const x0 = p.x, z0 = p.z; p.addScaledVector(v, dt); const q = { x: p.x, z: p.z }, h = W.pousse(q, r); if (h) { const k = v.x * h.x + v.z * h.z; if (k < 0) { v.x -= 1.7 * k * h.x; v.z -= 1.7 * k * h.z; } p.x = q.x; p.z = q.z; }
    const sol = W.marche(p.x, p.z), s0 = W.marche(x0, z0); if (sol < -0.6 || sol - s0 > 1.2 || p.distanceTo(this.d) > 75) { if (sol < -0.6 || p.distanceTo(this.d) > 75) { p.copy(this.d).setY(this.d.y + 9); v.set(0, 0, 0); this.joue = false; } else { p.x = x0; p.z = z0; v.x *= -0.6; v.z *= -0.6; } }
    if (p.y < sol + r) { p.y = sol + r; if (v.y < -3) { v.y *= -0.55; } else v.y = 0; const f = Math.exp(-dt * 0.9); v.x *= f; v.z *= f; }
    const vh = Math.hypot(v.x, v.z); if (vh > 0.05) g.quaternion.premultiply(this.q.setFromAxisAngle(this.ax.set(v.z / vh, 0, -v.x / vh), vh * dt / r)); g.position.copy(p);
  }
}

// ---------- podium, sur la place du village ----------
export function podium(G, W) {
  const X = 0, Z = 40, Y = W.marche(X, Z), H = [2.3, 1.5, 0.95], PX = [0, -3.9, 3.9], gr = new THREE.Group(); gr.position.set(X, Y, Z); gr.visible = false; G.scene.add(gr);
  const im = new THREE.InstancedMesh(new THREE.BoxGeometry(3.8, 1, 3.4).translate(0, 0.5, 0), new THREE.MeshStandardMaterial({ roughness: 0.45 }), 3), m = new THREE.Matrix4(), c = new THREE.Color(); [0xffc21a, 0xcfd8e4, 0xe08a45].forEach((k, i) => { im.setMatrixAt(i, m.makeScale(1.04, H[i] + 0.4, 1).setPosition(PX[i], -0.4, 0)); im.setColorAt(i, c.set(k)); }); im.castShadow = im.receiveShadow = true; gr.add(im);
  const cv = document.createElement('canvas'); cv.width = 768; cv.height = 128; const g = cv.getContext('2d'); g.font = '900 118px "Nunito","Segoe UI",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fffdf7'; ['2', '1', '3'].forEach((n, i) => g.fillText(n, 128 + i * 256, 70)); const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace;
  const pg = []; [1, 0, 2].forEach((i, j) => { const h = Math.min(1.5, H[i] * 0.85), q = new THREE.PlaneGeometry(h * 2, h); q.translate(PX[i], H[i] / 2, 1.72); const u = q.attributes.uv; for (let k = 0; k < 4; k++) u.setX(k, (j + u.getX(k)) / 3); pg.push(q); }); for (const q of pg) gr.add(new THREE.Mesh(q, new THREE.MeshBasicMaterial({ map: tx, transparent: true })));
  return { x: X, y: Y, z: Z, lampe: new THREE.Vector3(X, Y + 9, Z + 8), montre(on) { gr.visible = on; },
    pose(d, i) { const o = d.root || d; o.position.set(X + PX[i], Y + H[i], Z); o.rotation.set(0, 0, 0, 'YXZ'); },
    maj(t, L, posture) { L.forEach((d, i) => { const s = Math.sin(t * (i ? 5 : 6) + i * 1.3), h = Math.abs(s); posture(d, { hanche: 0.15 + (1 - h) * 0.35, genou: 0.3 + (1 - h) * 0.6, bec: h * 0.35, penche: Math.sin(t * 3 + i) * 0.12, regard: Math.sin(t * 1.5 + i) * 0.3 }, t + i); d.model.position.y = h * (i ? 0.7 : 1); d.root.rotation.y = i ? 0 : Math.sin(t * 1.1) * 0.35; }); },
    camera(cam, t) { const l = cam.aspect < 1, a = 0.12 + Math.sin(t * 0.35) * 0.1, D = l ? 27 : 21 - Math.min(2, t * 0.5), dc = l ? 0 : D * 0.3 * Math.min(1.8, cam.aspect) / 1.78; cam.position.set(X + Math.sin(a) * D + dc, Y + 5.2, Z + Math.cos(a) * D); cam.lookAt(X + dc, Y + (l ? 0 : 3.1), Z); } };
}
void doux; void ecart;
