// Les héros : deux canetons robots. Le modèle vient de la chaîne de modélisation (tools/monde/canard.py) :
// même construction que le vrai robot Microduck (servos, équerres, biellettes, coque imprimée, bec articulé).
import * as THREE from 'three';
import { GLTFLoader } from '../lib/addons/loaders/GLTFLoader.js';
import { BASE } from './gfx/shared.js';

let SRC = null;
export async function loadDuck() { if (!SRC) SRC = (await new GLTFLoader().loadAsync(BASE + 'canard.glb')).scene; return SRC; }

const phys = (color, r, cc, o = {}) => new THREE.MeshPhysicalMaterial({ color, roughness: r, clearcoat: cc, clearcoatRoughness: 0.18, vertexColors: true, ...o });
const std = (color, r, m = 0, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: r, metalness: m, vertexColors: true, ...o });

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

    const ring = this.ring = new THREE.Mesh(new THREE.RingGeometry(1.12, 1.24, 48), new THREE.MeshBasicMaterial({ color: shell, transparent: true, opacity: 0.4, depthWrite: false }));
    ring.rotation.x = -Math.PI / 2; ring.position.y = 0.16; this.root.add(ring);

    this.model.scale.setScalar(1.2);
    this.pos = this.root.position;
    this.vel = new THREE.Vector3();
    this.vy = 0; this.y = 0; this.facing = 0; this.walk = 0; this.speed = 0;
    this.onGround = true; this.talk = 0; this.look = 0;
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
  jump() { if (this.onGround) { this.vy = this.water ? 8 : 11; this.onGround = false; this.talk = 0.4; return true; } return false; }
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
    if (this.y <= 0) { if (!this.onGround && this.vy < -6) this.squash = 0.25; this.y = 0; this.vy = 0; this.onGround = true; }
    this.squash = Math.max(0, (this.squash || 0) - dt);

    // 两足走路：抬腿、弯膝盖、脚掌保持水平
    const moving = sp > 0.6;
    const amp = moving ? Math.min(1, sp / 7) : 0;
    this.walk += dt * (moving ? 5 + sp * 0.9 : 0) * (this.cap != null && this.vel.x * Math.sin(this.cap) + this.vel.z * Math.cos(this.cap) < 0 ? -1 : 1);
    const w = this.walk;
    this.legs.forEach((L, i) => {
      const ph = w + (i ? Math.PI : 0);
      const swing = Math.sin(ph) * 0.55 * amp;
      const lift = Math.max(0, Math.cos(ph)) * 0.9 * amp;
      const air = this.onGround ? 0 : 0.6;
      L.hip.rotation.x = -swing - lift * 0.5 - air - (moving ? 0.08 : 0.15);
      L.knee.rotation.x = lift + air * 1.4 + (moving ? 0.16 : 0.3);
      L.ankle.rotation.x = -(L.hip.rotation.x + L.knee.rotation.x);
    });
    const idle = 1 - amp;
    this.torso.position.y = 1.78 - 0.035 * idle - 0.09 * amp + Math.sin(w * 2) * 0.04 * amp + Math.sin(t * 2) * 0.015 * idle - (this.onGround ? 0 : 0.05);
    // 重心左右换脚 + 胯部扭动 + 转弯侧倾，像真的小机器人鸭
    this.torso.rotation.z = Math.sin(w) * 0.1 * amp - this.lean;
    this.torso.rotation.y = Math.sin(w) * 0.12 * amp;
    this.torso.position.x = Math.sin(w) * 0.06 * amp;
    this.torso.rotation.x = 0.06 * amp + (this.onGround ? 0 : -0.12);
    // 空闲时偶尔低头啄一下地面
    const peck = idle > 0.9 ? Math.max(0, Math.sin(t * 0.9 + this.facing * 3) - 0.93) * 12 : 0;
    const sq = this.squash > 0 ? Math.sin(this.squash / 0.25 * Math.PI) * 0.12 : 0;
    this.model.scale.set(1.2 * (1 + sq * 0.6), 1.2 * (1 - sq), 1.2 * (1 + sq * 0.6));
    this.look += ((Math.sin(t * 0.7) * 0.5 + Math.sin(t * 1.9) * 0.15) * idle - this.look) * Math.min(1, dt * 2);
    this.neck.rotation.x = -0.06 - 0.1 * amp + Math.sin(w * 2 + 0.6) * 0.05 * amp + peck * 0.5;
    this.head.rotation.z = -Math.sin(w) * 0.06 * amp;
    this.head.rotation.y = this.look;
    this.head.rotation.x = 0.06 + Math.sin(t * 1.3) * 0.04 * idle - Math.sin(w * 2 + 1.2) * 0.06 * amp;
    this.talk = Math.max(0, this.talk - dt);
    this.jaw.rotation.x = this.talk > 0 ? Math.abs(Math.sin(this.talk * 25)) * 0.35 : 0;
    this.model.position.y = this.y;
    this.led.material.emissiveIntensity = 1.8 + Math.sin(t * 4);
    this.ring.material.opacity = 0.3 + Math.sin(t * 3) * 0.15;
  }
}
