// 主角：两只 Micro Duck 小鸭子（原创造型）——蓝色“小蓝”和黄色“小黄”
import * as THREE from '../lib/three.module.js';
import { G } from './world.js';

function m(color, opts = {}) { return new THREE.MeshPhysicalMaterial({ color, roughness: opts.r ?? 0.55, metalness: 0, emissive: opts.e || 0, emissiveIntensity: opts.ei ?? 1, sheen: opts.sheen ?? 0, sheenRoughness: 0.45, sheenColor: 0xffffff, clearcoat: opts.cc ?? 0, clearcoatRoughness: 0.08 }); }
function part(geo, mt, x, y, z, sx, sy, sz, parent) {
  const o = new THREE.Mesh(geo, mt); o.position.set(x, y, z); o.scale.set(sx, sy, sz); o.castShadow = true; parent.add(o); return o;
}

export class Duck {
  constructor({ body, belly, accent, name }) {
    this.name = name;
    this.root = new THREE.Group();
    this.model = new THREE.Group(); this.root.add(this.model);
    const B = m(body, { r: 0.7, sheen: 1 }), Be = m(belly, { r: 0.75, sheen: 1 }), O = m(0xff9a1f, { r: 0.35, cc: 0.6 }), W = m(0xffffff, { r: 0.1, cc: 1 }), K = m(0x10141d, { r: 0.05, cc: 1 });
    const A = m(accent, { e: accent, ei: 0.9, cc: 1 });
    const md = this.model;
    // 身体
    this.body = part(G.sph, B, 0, 1.15, 0, 1.05, 0.9, 1.2, md);
    part(G.sph, Be, 0, 1.0, 0.45, 0.8, 0.7, 0.8, md);
    const tail = part(G.cone, B, 0, 1.55, -1.15, 0.35, 0.7, 0.35, md); tail.rotation.x = -1.0;
    // 头
    this.head = new THREE.Group(); this.head.position.set(0, 2.35, 0.45); md.add(this.head);
    part(G.sph, B, 0, 0, 0, 0.78, 0.74, 0.74, this.head);
    // 嘴巴
    part(G.sph, O, 0, -0.18, 0.72, 0.42, 0.13, 0.32, this.head);
    part(G.sph, O, 0, -0.3, 0.66, 0.34, 0.08, 0.26, this.head);
    // 大眼睛
    for (const s of [-1, 1]) {
      part(G.sph, W, s * 0.3, 0.12, 0.58, 0.22, 0.26, 0.14, this.head);
      part(G.sph, K, s * 0.3, 0.1, 0.69, 0.13, 0.17, 0.07, this.head);
      part(G.sph, W, s * 0.26, 0.17, 0.75, 0.045, 0.05, 0.02, this.head);
      part(G.sph, m(0xff9aa2), s * 0.55, -0.12, 0.45, 0.14, 0.08, 0.06, this.head);
    }
    // Micro 科技小天线 + 发光灯泡
    part(G.cyl, K, 0, 0.85, -0.05, 0.035, 0.45, 0.035, this.head);
    this.bulb = part(G.sph, A, 0, 1.12, -0.05, 0.15, 0.15, 0.15, this.head);
    // 小围巾
    const scarf = part(G.tor, A, 0, 1.85, 0.25, 0.62, 0.62, 0.62, md); scarf.rotation.x = Math.PI / 2 + 0.2;
    // 翅膀
    this.wings = [-1, 1].map((s) => { const g = new THREE.Group(); g.position.set(s * 0.95, 1.3, 0); md.add(g); part(G.sph, B, s * 0.12, -0.15, 0, 0.18, 0.5, 0.7, g); return g; });
    // 脚
    this.feet = [-1, 1].map((s) => { const g = new THREE.Group(); g.position.set(s * 0.4, 0.3, 0.1); md.add(g); part(G.sph, O, 0, -0.22, 0.25, 0.28, 0.08, 0.42, g); part(G.cyl, O, 0, 0, 0, 0.07, 0.4, 0.07, g); return g; });
    // 脚下的光圈（分辨玩家）
    const ring = new THREE.Mesh(new THREE.RingGeometry(1.1, 1.35, 32), new THREE.MeshBasicMaterial({ color: accent === 0xffd23f ? body : body, transparent: true, opacity: 0.55 }));
    ring.rotation.x = -Math.PI / 2; ring.position.y = 0.07; this.root.add(ring); this.ring = ring;

    this.pos = this.root.position;
    this.vel = new THREE.Vector3();
    this.vy = 0; this.y = 0; this.facing = 0; this.walk = 0; this.speed = 0;
    this.onGround = true; this.quackT = 0;
  }

  jump() { if (this.onGround) { this.vy = 11; this.onGround = false; return true; } return false; }

  // mx,mz：想要移动的方向（世界坐标），canMove：碰撞检测函数
  update(dt, mx, mz, t, tryMove) {
    const maxSp = 9.5;
    const tx = mx * maxSp, tz = mz * maxSp;
    const k = Math.min(1, dt * 10);
    this.vel.x += (tx - this.vel.x) * k; this.vel.z += (tz - this.vel.z) * k;
    const sp = Math.hypot(this.vel.x, this.vel.z);
    this.speed = sp;
    if (sp > 0.05) tryMove(this, this.vel.x * dt, this.vel.z * dt);
    if (Math.hypot(mx, mz) > 0.1) {
      const target = Math.atan2(mx, mz);
      let d = target - this.facing; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2;
      this.facing += d * Math.min(1, dt * 12);
    }
    this.root.rotation.y = this.facing;
    // 跳跃
    this.vy -= 30 * dt; this.y += this.vy * dt;
    if (this.y <= 0) { this.y = 0; this.vy = 0; this.onGround = true; }
    this.model.position.y = this.y;
    // 摇摇摆摆走路动画
    const moving = sp > 0.6;
    this.walk += dt * (moving ? 4 + sp * 1.1 : 0);
    const w = this.walk;
    const amp = moving ? Math.min(1, sp / 6) : 0;
    this.model.rotation.z = Math.sin(w) * 0.14 * amp;
    this.feet[0].rotation.x = Math.sin(w) * 0.7 * amp; this.feet[1].rotation.x = -Math.sin(w) * 0.7 * amp;
    this.feet[0].position.y = 0.3 + Math.max(0, Math.sin(w)) * 0.2 * amp; this.feet[1].position.y = 0.3 + Math.max(0, -Math.sin(w)) * 0.2 * amp;
    const flap = this.onGround ? Math.sin(t * 2) * 0.05 + amp * Math.sin(w * 2) * 0.15 : Math.sin(t * 30) * 0.7;
    this.wings[0].rotation.z = -0.1 - flap; this.wings[1].rotation.z = 0.1 + flap;
    this.head.rotation.x = Math.sin(t * 1.5) * 0.04 + (moving ? Math.sin(w * 2) * 0.05 : 0);
    this.body.scale.y = 0.9 + (this.onGround ? Math.abs(Math.sin(w)) * 0.03 * amp : 0.05);
    this.bulb.material.emissiveIntensity = 0.5 + Math.sin(t * 4) * 0.3;
    this.ring.material.opacity = 0.35 + Math.sin(t * 3) * 0.15;
  }
}
