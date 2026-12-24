// Les héros : deux canetons robots. Le modèle vient de la chaîne de modélisation (tools/monde/canard.py) :
// même construction que le vrai robot Microduck (servos, équerres, biellettes, coque imprimée, bec articulé).
import * as THREE from 'three';
import { GLTFLoader } from '../lib/addons/loaders/GLTFLoader.js';
import { BASE } from './gfx/shared.js';
import { vie } from './vie.js';
import { sfx } from './audio.js';

let SRC = null;
export async function loadDuck() { if (!SRC) SRC = (await new GLTFLoader().loadAsync(BASE + 'canard.glb')).scene; return SRC; }

const phys = (color, r, cc, o = {}) => new THREE.MeshPhysicalMaterial({ color, roughness: r, clearcoat: cc, clearcoatRoughness: 0.18, vertexColors: true, ...o });
const std = (color, r, m = 0, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: r, metalness: m, vertexColors: true, ...o });

// L’œil : deux paupières (haut et bas), cachées quand il est ouvert : elles ne coûtent rien le reste du temps.
// Elles bougent toutes seules à chaque image, même dans les activités qui imposent une posture au caneton.
const EY = 0.455, ER = 0.2, dome = (s) => { // un volet bombé, juste devant l’objectif, à l’intérieur de l’anneau
  const g = new THREE.RingGeometry(0.001, ER, 24, 4), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, 0.05 * (1 - (p.getX(i) ** 2 + p.getY(i) ** 2) / ER ** 2)); g.computeVertexNormals(); g.translate(0, -s * ER, 0); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(p.count * 3).fill(1), 3)); g.deleteAttribute('uv'); return g; };
let LID = null;
const cligne = (u) => { // au hasard, toutes les 2 à 6 s ; parfois deux fois de suite
  const t = performance.now() / 1000; if (t > u.fin) { u.t0 = t + (Math.random() < 0.16 ? 0.12 : 1.8 + Math.random() * 4); u.fin = u.t0 + 0.2; } const x = (t - u.t0) / 0.2, f = x > 0 && x < 1 ? Math.sin(Math.PI * Math.min(1, x < 0.4 ? x * 1.25 : 0.5 + (x - 0.4) / 1.2)) : 0;
  u.joie = Math.max(0, u.joie - Math.min(0.1, t - u.av)); u.av = t; const j = Math.min(1, u.joie * 3) * 0.42; const h = f; u.haut.visible = h > 0.03; u.haut.scale.y = h; u.bas.visible = j > 0.03 && f < 0.6; u.bas.scale.y = j;
};
const TAU = Math.PI * 2, doux = (x) => x * x * (3 - 2 * x), cloche = (x) => (x <= 0 || x >= 1 ? 0 : doux(Math.min(1, Math.min(x, 1 - x) * 3.2)));

export class Duck {
  constructor({ shell, beak, eye, feet, sole, name }) {
    this.name = name;
    this.root = new THREE.Group();
    this.model = new THREE.Group(); this.root.add(this.model);
    const M = this.M = {
      shell: phys(shell, 0.34, 0.55), beak: phys(beak, 0.42, 0.35), eye: phys(eye, 0.3, 0.7), feet: phys(feet, 0.5, 0.2), sole: phys(sole, 0.6, 0.1),
      face: std(0xc9ced6, 0.55), servo: std(0x1b1d21, 0.42), servo2: std(0x0c0d0f, 0.6), etiq: std(0xc9ced6, 0.6), metal: std(0xc4c9d0, 0.32, 0.85), vis: std(0x3a3d42, 0.35, 0.8),
      fil: std(0xb3372a, 0.5), optique: std(0x101114, 0.35, 0.3), lens: phys(0x05070c, 0.04, 1, { envMapIntensity: 1.6 }), glint: new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 2.3, 2.4) }),
      led: new THREE.MeshStandardMaterial({ color: 0x0a2a18, emissive: 0x33ff99, emissiveIntensity: 2 }),
    };
    for (const k in M) (M[k].defines ||= {}).NO_FADE = 1;
    const src = SRC.clone(true), at = (n) => src.getObjectByName(n);
    src.traverse((o) => { if (o.isMesh) { o.material = M[o.material.name] || M.servo; o.castShadow = !['glint', 'vis', 'led', 'etiq'].includes(o.material.name) && o.material !== M.vis && o.material !== M.glint && o.material !== M.etiq; o.receiveShadow = true; } });
    this.model.add(src);
    this.torso = at('torso'); this.neck = at('neck'); this.head = at('head'); this.jaw = at('jaw');
    this.legs = [-1, 1].map((s) => { const S = s < 0 ? 'L' : 'R'; return { hip: at('hip' + S), knee: at('knee' + S), ankle: at('ankle' + S), s }; });
    this.led = { material: M.led };
    const oeil = this.oeil = { t0: 0, fin: 0, av: 0, joie: 0 };
    if (name) {
      LID ||= [dome(1), dome(-1)]; [oeil.haut, oeil.bas] = LID.map((g, i) => { const m = new THREE.Mesh(g, M.shell); m.position.set(-0.13, EY + (i ? -ER : ER), 0.785); m.visible = false; m.receiveShadow = true; this.head.add(m); return m; });
      const maj = this.head.updateMatrix; this.head.updateMatrix = function () { cligne(oeil); maj.call(this); };
    }

    const ring = this.ring = new THREE.Mesh(new THREE.RingGeometry(1.12, 1.24, 48), new THREE.MeshBasicMaterial({ color: shell, transparent: true, opacity: 0.4, depthWrite: false }));
    ring.rotation.x = -Math.PI / 2; ring.position.y = 0.16; this.root.add(ring);

    this.model.scale.setScalar(1.2);
    this.pos = this.root.position;
    this.vel = new THREE.Vector3();
    this.vy = 0; this.y = 0; this.facing = 0; this.walk = 0; this.speed = 0;
    this.onGround = true; this.talk = 0; this.look = 0;
    this.bravo = vie.bravo; this.joie = 0; this.res = 0; this.vres = 0; this.elan = 0; this.repos = 0; this.geste = 0; this.gT = 0; this.phase = Math.random() * 9; this.pasAv = 0; // ressort du corps, élan, gestes d’attente
  }

  // sous l’eau : casque-bulle de plongée, sauts plus lents (on flotte !)
  setUnderwater(on) {
    if (on && !this.helmet) {
      const hm = new THREE.MeshPhysicalMaterial({ color: 0xe6fbff, roughness: 0.02, transparent: true, opacity: 0.16, envMapIntensity: 2.5, clearcoat: 1, depthWrite: false });
      this.helmet = new THREE.Mesh(new THREE.SphereGeometry(1.3, 40, 28), hm); this.helmet.position.set(0, 0.36, -0.1); this.helmet.scale.set(0.95, 0.9, 1.08); this.head.add(this.helmet);
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.1, 14, 40), new THREE.MeshStandardMaterial({ color: 0xffc107, metalness: 0.6, roughness: 0.3 }));
      rim.rotation.x = Math.PI / 2; rim.position.set(0, -0.72, -0.05); this.head.add(rim); this.rim = rim;
    }
    if (this.helmet) { this.helmet.visible = on; this.rim.visible = on; }
    this.water = on;
  }
  jump() { if (this.onGround) { this.vy = this.water ? 8 : 11; this.onGround = false; this.vres -= 1.2; this.joie = 0; this.talk = 0.4; return true; } return false; }
  quack() { this.talk = 0.5; }

  update(dt, mx, mz, t, tryMove) {
    const maxSp = 9.5;
    const k = Math.min(1, dt * 10);
    this.vel.x += (mx * maxSp - this.vel.x) * k; this.vel.z += (mz * maxSp - this.vel.z) * k;
    const sp = Math.hypot(this.vel.x, this.vel.z);
    this.speed = sp;
    if (sp > 0.05) tryMove(this, this.vel.x * dt, this.vel.z * dt);
    if (this.cap != null || Math.hypot(mx, mz) > 0.1) { // cap : donné par le joueur, il ne change pas quand on glisse le long d’un mur
      const target = this.cap ?? Math.atan2(mx, mz);
      let d = target - this.facing; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2;
      this.facing += d * Math.min(1, dt * 10);
      this.turn = d;
    } else this.turn = 0;
    this.lean = (this.lean || 0) + (Math.max(-0.5, Math.min(0.5, this.turn || 0)) * 0.35 - (this.lean || 0)) * Math.min(1, dt * 6);
    this.root.rotation.y = this.facing;
    this.vy -= (this.water ? 11 : 30) * dt; this.y += this.vy * dt;
    if (this.y <= 0) { if (!this.onGround) { const f = Math.min(1, -this.vy / 12); if (f > 0.3) { this.vres += 3.6 * f; if (this.name === 'Bleuet') sfx.land(f * 0.8); } } this.y = 0; this.vy = 0; this.onGround = true; }
    // le corps est un ressort : il s’écrase à l’atterrissage, s’étire en l’air, puis revient
    const h1 = Math.min(dt, 0.034) / 2; for (let i = 0; i < 2; i++) { this.vres += (-this.res * 210 - this.vres * 15) * h1; this.res += this.vres * h1; }
    const etire = this.onGround ? 0 : Math.max(-0.05, Math.min(0.09, this.vy * 0.008)), sq = Math.max(-0.12, Math.min(0.26, this.res)) - etire;
    // élan : penché en avant quand il part, en arrière quand il freine
    const av = this.vel.x * Math.sin(this.facing) + this.vel.z * Math.cos(this.facing), acc = Math.max(-1, Math.min(1, ((av - (this.avAv ?? av)) / Math.max(dt, 0.008)) / 34)); this.avAv = av; this.elan += (acc - this.elan) * Math.min(1, dt * 7);
    if (vie.bravo !== this.bravo) { this.bravo = vie.bravo; this.joie = 1.5; this.oeil.joie = 2.6; } this.joie = Math.max(0, this.joie - dt);

    // marche à deux pattes : lever la patte, plier le genou, garder le pied à plat
    const moving = sp > 0.6;
    const amp = moving ? Math.min(1, sp / 7) : 0;
    this.walk += dt * (moving ? 5 + sp * 0.9 : 0) * (this.cap != null && this.vel.x * Math.sin(this.cap) + this.vel.z * Math.cos(this.cap) < 0 ? -1 : 1);
    const w = this.walk, pose = Math.floor(w / Math.PI - 0.12); if (pose !== this.pasAv) { this.pasAv = pose; if (moving && this.onGround) { this.vres += 0.42 * amp; if (this.name === 'Bleuet') sfx.step(null, 0.45 + 0.55 * amp); } } // chaque pas pèse un peu
    const idle = 1 - amp, saut = this.joie > 0 && this.onGround ? Math.abs(Math.sin((1.5 - this.joie) / 1.5 * Math.PI * 3)) * Math.min(1, this.joie * 1.6) * idle : 0; // trois petits bonds de joie
    // gestes d’attente : 1 se secoue, 2 regarde autour, 3 picore, 4 s’étire, 5 penche la tête
    this.repos = moving || !this.onGround || this.joie > 0 ? 0 : this.repos + dt; if (this.repos < 0.1) { this.gT = 0; this.prochain = 2.5 + (this.phase * 7.3 % 1) * 2; } else if (this.gT <= 0 && this.repos > this.prochain) { this.phase = (this.phase * 1.618 + 0.37) % 9; this.geste = 1 + Math.floor(this.phase * 7.7) % 5; this.gT = this.gD = [0, 0.9, 2.6, 1.5, 1.7, 1.9][this.geste]; this.prochain = this.repos + this.gD + 2.2 + (this.phase * 3.1 % 1) * 3.5; }
    this.gT = Math.max(0, this.gT - dt); const gx = this.gT > 0 ? 1 - this.gT / this.gD : 0, ge = this.gT > 0 ? cloche(gx) * idle : 0, G = (n) => (this.geste === n ? ge : 0), G1 = G(1), G2 = G(2), G3 = G(3), G4 = G(4), G5 = G(5);
    const crb = Math.max(0, sq) * 1.5 + G4 * 0.12; // genoux pliés sous le poids
    this.legs.forEach((L, i) => {
      const ph = w + (i ? Math.PI : 0);
      const swing = Math.sin(ph) * 0.58 * amp;
      const lift = Math.max(0, Math.cos(ph)) * 0.95 * amp;
      const air = Math.max(this.onGround ? 0 : 0.6, saut * 0.45), ecart = i ? G4 * 0.5 : 0;
      L.hip.rotation.x = -swing - lift * 0.5 - air - (moving ? 0.08 : 0.15) - crb + ecart;
      L.knee.rotation.x = lift + air * 1.4 + (moving ? 0.16 : 0.3) + crb * 2 + ecart * 0.3;
      L.ankle.rotation.x = -(L.hip.rotation.x + L.knee.rotation.x);
      L.hip.rotation.z = 0;
    });
    const roule = Math.sin(w);
    this.torso.position.y = 1.78 - 0.035 * idle - 0.09 * amp + Math.sin(w * 2) * 0.05 * amp + Math.sin(t * 2) * 0.015 * idle - (this.onGround ? 0 : 0.05) - crb * 0.35;
    // le poids passe d’une patte sur l’autre, le bassin se dandine, et il se penche dans les virages : un vrai canard
    this.torso.rotation.z = roule * 0.13 * amp - this.lean + Math.sin(gx * 50) * 0.09 * G1;
    this.torso.rotation.y = roule * 0.14 * amp + Math.sin(gx * 50 + 1) * 0.16 * G1;
    this.torso.position.x = roule * 0.08 * amp + Math.sin(t * 0.6 + this.phase) * 0.03 * idle; this.torso.position.z = 0;
    this.torso.rotation.x = 0.06 * amp + this.elan * 0.2 + (this.onGround ? 0 : -0.12) + G3 * 0.2 - G4 * 0.1;
    this.model.scale.set(1.2 * (1 + sq * 0.55), 1.2 * (1 - sq), 1.2 * (1 + sq * 0.55));
    // la tête : elle regarde un peu autour, et surtout vers le but
    let vers = 0, k2 = 0; if (this.name === 'Bleuet' && vie.but) { const a = Math.atan2(vie.but.x - this.pos.x, vie.but.z - this.pos.z) - this.facing, e = Math.atan2(Math.sin(a), Math.cos(a)); vers = Math.max(-0.75, Math.min(0.75, e)); k2 = moving ? 0.45 : 0.35 + 0.65 * Math.max(0, Math.sin(t * 0.8)); }
    const flane = (Math.sin(t * 0.7) * 0.5 + Math.sin(t * 1.9) * 0.15) * idle * (1 - k2) + vers * k2 + Math.sin(gx * TAU) * 0.8 * G2 + Math.sin(gx * 62) * 0.22 * G1; this.look += (flane - this.look) * Math.min(1, dt * (ge ? 9 : 4));
    this.neck.rotation.x = -0.06 - 0.1 * amp + Math.sin(w * 2 + 0.6) * 0.07 * amp + G3 * 0.26 + sq * 0.7 - this.elan * 0.12 - G4 * 0.18;
    this.head.rotation.z = -roule * 0.09 * amp + this.lean * 0.5 + G5 * 0.36;
    this.head.rotation.y = this.look;
    this.head.rotation.x = 0.06 + Math.sin(t * 1.3) * 0.04 * idle - Math.sin(w * 2 + 1.2) * 0.07 * amp + G3 * (0.08 + 0.12 * Math.sin(gx * 34)) - saut * 0.25 + sq * 0.5;
    this.talk = Math.max(0, this.talk - dt);
    this.jaw.rotation.x = this.talk > 0 ? Math.abs(Math.sin(this.talk * 25)) * 0.35 : saut > 0 ? saut * 0.4 : G4 * 0.3;
    this.model.position.y = this.y + saut * 0.55;
    this.led.material.emissiveIntensity = 1.8 + Math.sin(t * 4);
    this.ring.material.opacity = 0.3 + Math.sin(t * 3) * 0.15;
  }
}
