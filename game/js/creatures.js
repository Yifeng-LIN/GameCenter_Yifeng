// 真实的 3D 动物模型（glTF，带骨骼 / 变形动画），见 models/CREDITS.md
import * as THREE from '../lib/three.module.js';
import { GLTFLoader } from '../lib/addons/loaders/GLTFLoader.js';
import * as SkeletonUtils from '../lib/addons/utils/SkeletonUtils.js';
import { isWater, riverX } from './world.js';
import FOX from '../models/Fox.js';
import HORSE from '../models/Horse.js';
import FLAMINGO from '../models/Flamingo.js';
import PARROT from '../models/Parrot.js';
import STORK from '../models/Stork.js';

function b64ToBuf(b64) {
  const bin = atob(b64); const u = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
  return u.buffer;
}

export async function loadCreatures() {
  const loader = new GLTFLoader();
  const parse = (b64) => new Promise((res, rej) => loader.parse(b64ToBuf(b64), '', res, rej));
  const out = {};
  await Promise.all(Object.entries({ fox: FOX, horse: HORSE, flamingo: FLAMINGO, parrot: PARROT, stork: STORK }).map(async ([k, v]) => {
    try { out[k] = await parse(v); } catch (e) { console.warn('model failed', k, e); }
  }));
  return out;
}

// 复制一只动物，按“身长”缩放，脚放到地面 y=0
export function spawn(gltf, size, { clip = 0, speed = 1, axis = 'max' } = {}) {
  const src = gltf.scene;
  const obj = SkeletonUtils.clone(src);
  obj.traverse((o) => {
    if (o.isMesh) {
      o.castShadow = true; o.receiveShadow = true;
      // 原模型是顶点色 / 无光照材质的，换成有光照的 PBR 材质让它融进场景
      const m = o.material;
      if (m && !m.isMeshStandardMaterial) {
        o.material = new THREE.MeshStandardMaterial({ color: m.color, map: m.map || null, vertexColors: !!m.vertexColors, roughness: 0.8 });
      } else if (m) { o.material = m.clone(); o.material.roughness = Math.max(0.55, m.roughness ?? 0.8); o.material.metalness = 0; }
    }
  });
  const box = new THREE.Box3().setFromObject(obj);
  const sz = box.getSize(new THREE.Vector3());
  const ref = axis === 'y' ? sz.y : Math.max(sz.x, sz.y, sz.z);
  const s = size / ref;
  const wrap = new THREE.Group();
  obj.scale.multiplyScalar(s);
  obj.position.set(-(box.min.x + box.max.x) / 2 * s, -box.min.y * s, -(box.min.z + box.max.z) / 2 * s);
  wrap.add(obj);
  const mixer = new THREE.AnimationMixer(obj);
  const actions = gltf.animations.map((a) => mixer.clipAction(a));
  if (actions[clip]) { actions[clip].play(); actions[clip].timeScale = speed; actions[clip].time = Math.random() * actions[clip].getClip().duration; }
  wrap.userData.mixer = mixer; wrap.userData.actions = actions;
  return wrap;
}

// 城市里的“野生动物”：天上的鸟群，草地上奔跑的马
export function addWildlife(scene, W, C) {
  const birds = [];
  const fly = (g, n, size, h, R, speed, cx, cz) => {
    if (!g) return;
    for (let i = 0; i < n; i++) {
      const b = spawn(g, size, { speed: 0.9 + Math.random() * 0.3 });
      b.userData.fly = { a: i / n * Math.PI * 2 + Math.random() * 0.3, R: R * (0.85 + Math.random() * 0.3), h: h + Math.random() * 6, speed: speed * (0.9 + Math.random() * 0.2), cx, cz, bob: Math.random() * 6 };
      scene.add(b); birds.push(b);
    }
  };
  // 河上飞的火烈鸟、鹳鸟；城市上空的鹦鹉
  fly(C.flamingo, 4, 4.2, 26, 70, 0.11, 30, 0);
  fly(C.stork, 3, 4.6, 34, 110, -0.08, 0, 20);
  fly(C.parrot, 5, 2.6, 20, 55, 0.16, -40, -30);
  W.anim.push((dt) => {
    for (const b of birds) {
      const f = b.userData.fly; f.a += f.speed * dt; f.bob += dt;
      const x = f.cx + Math.cos(f.a) * f.R, z = f.cz + Math.sin(f.a) * f.R;
      b.position.set(x, f.h + Math.sin(f.bob * 0.7) * 2, z);
      // 朝飞行方向（模型的前方是 +z）
      const dir = Math.sign(f.speed);
      b.rotation.y = Math.atan2(-Math.sin(f.a) * dir, Math.cos(f.a) * dir);
      b.rotation.z = -0.25 * dir;
      b.userData.mixer.update(dt);
    }
  });

  // 草地上找一块空地让马绕圈跑
  if (C.horse) {
    const R = 11;
    let spot = null;
    for (let k = 0; k < 400 && !spot; k++) {
      const x = (Math.random() - 0.5) * 300, z = (Math.random() - 0.5) * 300;
      let ok = !W.nearRoad(x, z, R + 9) && W.nearRoad(x, z, R + 30) && Math.abs(x) < 170 && Math.abs(z) < 170;
      if (ok) for (const st of W.stations) if ((st.pos.x - x) ** 2 + (st.pos.z - z) ** 2 < (R + 34) ** 2) { ok = false; break; }
      for (let dx = -R; ok && dx <= R; dx += R) for (let dz = -R; ok && dz <= R; dz += R) if (isWater(x + dx, z + dz) || Math.abs(x + dx - riverX(z + dz)) < 12) ok = false;
      if (ok) for (const c of W.colliders) if ((c.x - x) ** 2 + (c.z - z) ** 2 < (R + c.r + 4) ** 2) { ok = false; break; }
      if (ok) spot = { x, z };
    }
    if (spot) {
      for (let i = 0; i < 2; i++) {
        const h = spawn(C.horse, 7, { speed: 1.05 });
        h.userData.run = { a: i * Math.PI, cx: spot.x, cz: spot.z, R: R - i * 2.5 };
        scene.add(h);
        W.anim.push((dt) => {
          const r = h.userData.run; r.a += dt * 0.55 * (R / r.R) * 0.9;
          h.position.set(r.cx + Math.cos(r.a) * r.R, 0, r.cz + Math.sin(r.a) * r.R);
          h.rotation.y = Math.atan2(-Math.sin(r.a), Math.cos(r.a));
          h.userData.mixer.update(dt);
        });
      }
      W.horseSpot = spot;
    }
  }
}
