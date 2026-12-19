// 主角：两只 Microduck 风格的机器人小鸭（参考 Pollen Robotics 的 Microduck 两足机器人外形，自己用代码建模）
// 长头盔壳 + 正面一只摄像头大眼 + 两片薄扁嘴 + 叠舵机脖子 + 舵机腿 + 双色大脚（对照官方照片）
import * as THREE from '../lib/three.module.js';
import { RoundedBoxGeometry } from '../lib/addons/geometries/RoundedBoxGeometry.js';

const geo = {
  rb: (w, h, d, r) => new RoundedBoxGeometry(w, h, d, 4, r),
  cyl: new THREE.CylinderGeometry(1, 1, 1, 32),
  tor: new THREE.TorusGeometry(1, 0.32, 16, 40),
  sph: new THREE.SphereGeometry(1, 24, 16),
};
function plastic(color, o = {}) { return new THREE.MeshPhysicalMaterial({ color, roughness: o.r ?? 0.42, metalness: 0, clearcoat: o.cc ?? 0.35, clearcoatRoughness: 0.25, emissive: o.e || 0, emissiveIntensity: o.ei ?? 1 }); }
function part(g, m, x, y, z, parent, sx = 1, sy = 1, sz = 1) {
  const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.scale.set(sx, sy, sz); o.castShadow = true; o.receiveShadow = true; parent.add(o); return o;
}
// 一个舵机：黑色外壳 + 金属舵盘
function servo(parent, x, y, z, w, h, d, M, horn = 'x') {
  const s = part(geo.rb(w, h, d, 0.05), M.servo, x, y, z, parent);
  if (horn === 'x') for (const sgn of [-1, 1]) {
    const r = Math.min(h, d) * 0.32;
    const hz = part(geo.cyl, M.metal, x + sgn * (w / 2 + 0.02), y, z, parent, r, 0.05, r);
    hz.rotation.z = Math.PI / 2;
    for (let k = 0; k < 4; k++) { const b = part(geo.cyl, M.screw, hz.position.x + sgn * 0.03, y + Math.cos(k * 1.57) * r * 0.55, z + Math.sin(k * 1.57) * r * 0.55, parent, 0.025, 0.04, 0.025); b.rotation.z = Math.PI / 2; }
  }
  return s;
}

export class Duck {
  constructor({ shell, beak, eye, feet, sole, name }) {
    this.name = name;
    this.root = new THREE.Group();
    this.model = new THREE.Group(); this.root.add(this.model);
    const M = {
      shell: plastic(shell), beak: plastic(beak, { r: 0.55, cc: 0.05 }), eye: plastic(eye, { r: 0.3, cc: 0.8 }), feet: plastic(feet, { r: 0.6, cc: 0.1 }),
      face: plastic(0xd9dde2, { r: 0.6, cc: 0.1 }), servo: new THREE.MeshStandardMaterial({ color: 0x24272c, roughness: 0.55, metalness: 0.15 }),
      metal: new THREE.MeshStandardMaterial({ color: 0xd8dde3, roughness: 0.28, metalness: 1 }), screw: new THREE.MeshStandardMaterial({ color: 0x9aa0a6, roughness: 0.3, metalness: 1 }),
      lens: new THREE.MeshPhysicalMaterial({ color: 0x050608, roughness: 0.05, clearcoat: 1, metalness: 0.2 }),
      glint: new THREE.MeshBasicMaterial({ color: 0xffffff }), sole: plastic(sole ?? 0x2b2b2e, { r: 0.55, cc: 0.15 }), seam: new THREE.MeshStandardMaterial({ color: 0x1b1d20, roughness: 0.7 }),
      lensRim: new THREE.MeshStandardMaterial({ color: 0x15171a, roughness: 0.4, metalness: 0.4 }),
    };
    this.M = M;
    const md = this.model;

    // 身体：彩色圆角盒子（和真 Microduck 一样，壳色），下面是一排黑色髋舵机
    this.torso = new THREE.Group(); this.torso.position.set(0, 1.7, 0); md.add(this.torso);
    part(geo.rb(1.12, 0.6, 0.86, 0.2), M.shell, 0, 0.08, -0.02, this.torso);
    part(geo.rb(0.06, 0.5, 0.7, 0.03), M.seam, 0, 0.08, -0.02, this.torso);
    servo(this.torso, 0, -0.36, 0, 1.0, 0.3, 0.6, M);
    for (const s of [-1, 1]) { part(geo.cyl, M.screw, s * 0.34, 0.12, 0.41, this.torso, 0.045, 0.03, 0.045).rotation.x = Math.PI / 2; }

    // 两条腿：髋舵机（金属舵盘朝外）→ 大块彩色梯形护板 → 膝 → 金属连杆 → 踝 → 双色大脚
    this.legs = [-1, 1].map((s) => {
      const hip = new THREE.Group(); hip.position.set(s * 0.56, -0.44, 0); this.torso.add(hip);
      servo(hip, s * 0.05, -0.06, 0, 0.36, 0.36, 0.46, M);
      const cover = new THREE.Shape(); cover.moveTo(-0.34, 0.16); cover.lineTo(0.3, 0.16); cover.quadraticCurveTo(0.4, 0.14, 0.3, -0.5); cover.quadraticCurveTo(0.26, -0.66, 0.08, -0.68); cover.lineTo(-0.06, -0.66); cover.quadraticCurveTo(-0.4, -0.3, -0.34, 0.16);
      const cg = new THREE.ExtrudeGeometry(cover, { depth: 0.08, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.05, bevelSegments: 4, curveSegments: 10 });
      cg.rotateY(Math.PI / 2); cg.translate(s * 0.3 - (s < 0 ? 0.08 : 0), -0.12, 0);
      part(cg, M.shell, 0, 0, 0, hip);
      for (const k of [0, 1]) part(geo.cyl, M.screw, s * (0.42 - (s < 0 ? 0.08 : 0) + (s < 0 ? -0.0 : 0.08)), -0.05 - k * 0.42, 0.12 - k * 0.12, hip, 0.035, 0.02, 0.035).rotation.z = Math.PI / 2;
      servo(hip, s * 0.04, -0.32, 0.02, 0.26, 0.3, 0.3, M, 'none');
      const knee = new THREE.Group(); knee.position.set(s * 0.04, -0.54, 0); hip.add(knee);
      servo(knee, 0, -0.02, 0, 0.3, 0.3, 0.36, M);
      // 金属连杆（小腿两侧的银色长片）
      for (const q of [-1, 1]) part(geo.rb(0.03, 0.48, 0.1, 0.01), M.metal, q * 0.17, -0.24, 0.04, knee);
      servo(knee, 0, -0.28, -0.04, 0.24, 0.26, 0.28, M, 'none');
      const ankle = new THREE.Group(); ankle.position.set(0, -0.52, 0); knee.add(ankle);
      servo(ankle, 0, 0.08, -0.04, 0.26, 0.26, 0.32, M);
      const foot = new THREE.Group(); ankle.add(foot);
      // 双色脚：上面一层亮色，下面一层对比色的鞋底，后跟有个小坡
      part(geo.rb(0.6, 0.16, 0.92, 0.07), M.feet, 0, -0.12, 0.16, foot);
      part(geo.rb(0.5, 0.18, 0.34, 0.07), M.feet, 0, -0.02, -0.12, foot);
      part(geo.rb(0.62, 0.12, 0.96, 0.06), M.sole, 0, -0.25, 0.16, foot);
      for (let k = 0; k < 2; k++) part(geo.sph, M.servo, s * 0.29, -0.11, 0.1 + k * 0.22, foot, 0.03, 0.03, 0.03);
      return { hip, knee, ankle, foot, s };
    });

    // 脖子：三个叠起来的黑色舵机 + 线缆，从身体后上方立起来
    this.neck = new THREE.Group(); this.neck.position.set(0, 0.36, -0.12); this.torso.add(this.neck);
    servo(this.neck, 0, 0.2, 0, 0.32, 0.36, 0.34, M);
    servo(this.neck, 0, 0.55, 0.03, 0.28, 0.34, 0.3, M, 'none');
    servo(this.neck, 0, 0.88, 0.05, 0.3, 0.32, 0.32, M);
    const cable = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(0.12, 0.05, -0.2), new THREE.Vector3(0.24, 0.45, -0.26), new THREE.Vector3(0.16, 0.85, -0.22), new THREE.Vector3(0.06, 1.1, -0.12)]), 20, 0.025, 6), M.servo);
    this.neck.add(cable);

    // 脑袋：一个长长的“头盔”壳（前后很长、顶部圆拱），前面是平平的灰色脸，
    // 脸上只有一只大摄像头眼睛（粗彩色圈 + 黑镜头）和旁边一个小椭圆传感器；
    // 下面是两片薄薄的扁鸭嘴（上片固定，下片能张开当夹子），两侧后面有铰链舵机。
    this.head = new THREE.Group(); this.head.position.set(0, 1.12, 0.32); this.neck.add(this.head);
    const W2 = 0.66, H = 0.9, L = 1.55, front = 0.62;
    const arch = (w, h) => { const sh = new THREE.Shape(); sh.moveTo(-w, 0); sh.lineTo(-w, h * 0.42); sh.bezierCurveTo(-w, h * 1.02, w, h * 1.02, w, h * 0.42); sh.lineTo(w, 0); sh.lineTo(-w, 0); return sh; };
    const outer = arch(W2, H);
    { const ih = arch(W2 - 0.07, H - 0.1); const hp = new THREE.Path(ih.getPoints(24).map((v) => new THREE.Vector2(v.x, v.y + 0.07))); outer.holes.push(hp); }
    const sg = new THREE.ExtrudeGeometry(outer, { depth: L, bevelEnabled: true, bevelThickness: 0.06, bevelSize: 0.05, bevelSegments: 6, curveSegments: 24 });
    sg.translate(0, 0, front - L);
    part(sg, M.shell, 0, 0, 0, this.head);
    // 后脑勺：圆圆地收进去
    part(new THREE.SphereGeometry(1, 28, 12, Math.PI, Math.PI, 0, Math.PI / 2), M.shell, 0, 0, front - L + 0.01, this.head, W2 + 0.05, H * 0.86 + 0.05, 0.42);
    // 灰色的脸，比壳缩进去一点（壳在前面形成帽檐）
    const fg = new THREE.ShapeGeometry(arch(W2 - 0.04, H - 0.05), 24); fg.translate(0, 0.0, front - 0.1);
    part(fg, M.face, 0, 0, 0, this.head);
    // 唯一的一只摄像头眼睛
    const eyeG = new THREE.Group(); eyeG.position.set(-0.1, 0.44, front - 0.08); this.head.add(eyeG);
    part(geo.cyl, M.eye, 0, 0, 0.07, eyeG, 0.24, 0.14, 0.24).rotation.x = Math.PI / 2;
    part(geo.tor, M.eye, 0, 0, 0.14, eyeG, 0.19, 0.19, 0.2);
    part(geo.cyl, M.lensRim, 0, 0, 0.15, eyeG, 0.12, 0.03, 0.12).rotation.x = Math.PI / 2;
    part(geo.sph, M.lens, 0, 0, 0.16, eyeG, 0.1, 0.1, 0.05);
    part(geo.sph, M.glint, 0.035, 0.04, 0.205, eyeG, 0.025, 0.025, 0.01);
    this.eyes = [eyeG];
    // 旁边的小椭圆传感器
    part(geo.sph, M.lens, 0.3, 0.47, front - 0.09, this.head, 0.07, 0.045, 0.02);
    this.led = part(geo.sph, new THREE.MeshStandardMaterial({ color: 0x111111, emissive: 0x33ff99, emissiveIntensity: 1.2 }), 0.3, 0.3, front - 0.09, this.head, 0.025, 0.025, 0.015);
    // 扁鸭嘴：两片薄板，前角圆圆的，伸出脸一点
    const bill = (w, l) => { const sh = new THREE.Shape(); sh.moveTo(-w, 0); sh.lineTo(-w, l - 0.12); sh.quadraticCurveTo(-w, l, -w + 0.12, l); sh.lineTo(w - 0.12, l); sh.quadraticCurveTo(w, l, w, l - 0.12); sh.lineTo(w, 0); sh.lineTo(-w, 0); return sh; };
    const bg = new THREE.ExtrudeGeometry(bill(W2 + 0.04, 1.2), { depth: 0.08, bevelEnabled: true, bevelThickness: 0.025, bevelSize: 0.025, bevelSegments: 3 });
    bg.rotateX(-Math.PI / 2); // 形状的 y → -z ，翻成朝前
    bg.scale(1, 1, -1);
    part(bg, M.beak, 0, -0.06, front - 0.85, this.head);
    // 上嘴片两侧的“耳朵”铰链板
    for (const s of [-1, 1]) {
      const ear = part(geo.rb(0.04, 0.3, 0.3, 0.03), M.beak, s * (W2 + 0.07), -0.06, -0.3, this.head);
      ear.rotation.x = 0.785;
      part(geo.cyl, M.servo, s * (W2 + 0.1), -0.08, -0.3, this.head, 0.04, 0.02, 0.04).rotation.z = Math.PI / 2;
    }
    this.jaw = new THREE.Group(); this.jaw.position.set(0, -0.2, -0.3); this.head.add(this.jaw);
    const jg = new THREE.ExtrudeGeometry(bill(W2 - 0.03, 1.12), { depth: 0.07, bevelEnabled: true, bevelThickness: 0.025, bevelSize: 0.025, bevelSegments: 3 });
    jg.rotateX(-Math.PI / 2); jg.scale(1, 1, -1);
    part(jg, M.beak, 0, -0.02, 0.0, this.jaw);
    servo(this.head, 0, -0.2, -0.45, 0.5, 0.18, 0.3, M, 'none');

    const ring = new THREE.Mesh(new THREE.RingGeometry(1.0, 1.22, 40), new THREE.MeshBasicMaterial({ color: shell, transparent: true, opacity: 0.5, depthWrite: false }));
    ring.rotation.x = -Math.PI / 2; ring.position.y = 0.06; this.root.add(ring); this.ring = ring;
    const blob = new THREE.Mesh(new THREE.CircleGeometry(0.9, 32), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.18, depthWrite: false }));
    blob.rotation.x = -Math.PI / 2; blob.position.y = 0.05; this.root.add(blob);

    this.model.scale.setScalar(1.25);
    this.pos = this.root.position;
    this.vel = new THREE.Vector3();
    this.vy = 0; this.y = 0; this.facing = 0; this.walk = 0; this.speed = 0;
    this.onGround = true; this.talk = 0; this.look = 0;
  }

  // sous l’eau : casque-bulle de plongée, sauts plus lents (on flotte !)
  setUnderwater(on) {
    if (on && !this.helmet) {
      const hm = new THREE.MeshPhysicalMaterial({ color: 0xe6fbff, roughness: 0.02, transmission: 0.8, transparent: true, opacity: 0.28, thickness: 0.2, depthWrite: false });
      this.helmet = new THREE.Mesh(new THREE.SphereGeometry(1.15, 28, 20), hm); this.helmet.position.set(0, 0.3, -0.15); this.helmet.scale.set(0.95, 0.9, 1.1); this.head.add(this.helmet);
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.85, 0.09, 10, 28), new THREE.MeshStandardMaterial({ color: 0xffc107, metalness: 0.6, roughness: 0.3 }));
      rim.rotation.x = Math.PI / 2; rim.position.set(0, -0.62, -0.15); this.head.add(rim); this.rim = rim;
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
    if (Math.hypot(mx, mz) > 0.1) {
      const target = Math.atan2(mx, mz);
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
    this.walk += dt * (moving ? 5 + sp * 0.9 : 0);
    const w = this.walk;
    this.legs.forEach((L, i) => {
      const ph = w + (i ? Math.PI : 0);
      const swing = Math.sin(ph) * 0.55 * amp;
      const lift = Math.max(0, Math.cos(ph)) * 0.9 * amp;
      const air = this.onGround ? 0 : 0.6;
      L.hip.rotation.x = -swing - lift * 0.5 - air;
      L.knee.rotation.x = lift + air * 1.4 + (moving ? 0.12 : 0.18);
      L.ankle.rotation.x = -(L.hip.rotation.x + L.knee.rotation.x);
    });
    const idle = 1 - amp;
    this.torso.position.y = 1.7 - 0.08 * amp + Math.sin(w * 2) * 0.04 * amp + Math.sin(t * 2) * 0.015 * idle - (this.onGround ? 0 : 0.05);
    // 重心左右换脚 + 胯部扭动 + 转弯侧倾，像真的小机器人鸭
    this.torso.rotation.z = Math.sin(w) * 0.1 * amp - this.lean;
    this.torso.rotation.y = Math.sin(w) * 0.12 * amp;
    this.torso.position.x = Math.sin(w) * 0.06 * amp;
    this.torso.rotation.x = 0.06 * amp + (this.onGround ? 0 : -0.12);
    // 空闲时偶尔低头啄一下地面
    const peck = idle > 0.9 ? Math.max(0, Math.sin(t * 0.9 + this.facing * 3) - 0.93) * 12 : 0;
    const sq = this.squash > 0 ? Math.sin(this.squash / 0.25 * Math.PI) * 0.12 : 0;
    this.model.scale.set(1.25 * (1 + sq * 0.6), 1.25 * (1 - sq), 1.25 * (1 + sq * 0.6));
    this.look += ((Math.sin(t * 0.7) * 0.5 + Math.sin(t * 1.9) * 0.15) * idle - this.look) * Math.min(1, dt * 2);
    this.neck.rotation.x = -0.1 * amp + Math.sin(w * 2 + 0.6) * 0.05 * amp + peck * 0.5;
    this.head.rotation.z = -Math.sin(w) * 0.06 * amp;
    this.head.rotation.y = this.look;
    this.head.rotation.x = Math.sin(t * 1.3) * 0.04 * idle - Math.sin(w * 2 + 1.2) * 0.06 * amp;
    this.talk = Math.max(0, this.talk - dt);
    this.jaw.rotation.x = this.talk > 0 ? Math.abs(Math.sin(this.talk * 25)) * 0.35 : 0;
    this.model.position.y = this.y;
    this.led.material.emissiveIntensity = 0.8 + Math.sin(t * 4) * 0.5;
    this.ring.material.opacity = 0.3 + Math.sin(t * 3) * 0.15;
  }
}
