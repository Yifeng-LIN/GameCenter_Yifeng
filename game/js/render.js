// 高画质渲染：物理天空 + 天空光照反射(IBL) + 柔和阴影 + 环境光遮蔽(GTAO) + 泛光(Bloom) + 抗锯齿(SMAA) + 调色
// 画质分三档：高 / 中 / 低，会根据电脑速度自动调整，也可以手动切换。
import * as THREE from 'three';
import { Sky } from './../lib/addons/objects/Sky.js';
import { EffectComposer } from './../lib/addons/postprocessing/EffectComposer.js';
import { RenderPass } from './../lib/addons/postprocessing/RenderPass.js';
import { ShaderPass } from './../lib/addons/postprocessing/ShaderPass.js';
import { UnrealBloomPass } from './../lib/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from './../lib/addons/postprocessing/OutputPass.js';

// 调色：饱和度（城市越有活力越鲜艳）+ 暗角 + 一点点暖色
const GradeShader = {
  uniforms: { tDiffuse: { value: null }, saturation: { value: 0.6 }, vignette: { value: 0.28 }, warmth: { value: 0.02 } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
  fragmentShader: `uniform sampler2D tDiffuse; uniform float saturation; uniform float vignette; uniform float warmth; varying vec2 vUv;
    void main(){
      vec4 c = texture2D(tDiffuse, vUv);
      float l = dot(c.rgb, vec3(0.2126, 0.7152, 0.0722));
      c.rgb = mix(vec3(l), c.rgb, saturation);
      c.rgb += vec3(warmth, warmth * 0.4, -warmth);
      vec2 d = vUv - 0.5; c.rgb *= 1.0 - vignette * dot(d, d) * 2.2;
      gl_FragColor = c;
    }`,
};

export class Renderer {
  constructor(canvas, scene, camera) {
    this.scene = scene; this.camera = camera;
    const r = this.r = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', stencil: false });
    r.setSize(innerWidth, innerHeight);
    r.shadowMap.enabled = true;
    r.shadowMap.type = THREE.PCFShadowMap;
    r.toneMapping = THREE.ACESFilmicToneMapping;
    r.toneMappingExposure = 0.78;

    // ---- 物理天空 ----
    const sky = this.sky = new Sky();
    sky.scale.setScalar(900);
    // 天空本身很亮（HDR 约 8），镜头放平时会被泛光“糊”满屏幕：把可见天空压暗，只让太阳本身发光
    sky.material.fragmentShader = sky.material.fragmentShader.replace('gl_FragColor = vec4( texColor, 1.0 );', 'gl_FragColor = vec4( texColor * 0.3, 1.0 );');
    scene.add(sky);
    const u = sky.material.uniforms;
    u.turbidity.value = 3.2; u.rayleigh.value = 1.4; u.mieCoefficient.value = 0.004; u.mieDirectionalG.value = 0.86;
    this.sunDir = new THREE.Vector3();
    this.setSun(38, 135);

    // ---- 用天空生成环境光照（物体会反射天空，阴影里也有天空的蓝色） ----
    this.pmrem = new THREE.PMREMGenerator(r);
    const envScene = new THREE.Scene();
    const sky2 = new Sky(); sky2.scale.setScalar(100); envScene.add(sky2);
    Object.keys(u).forEach((k) => { if (sky2.material.uniforms[k]) sky2.material.uniforms[k].value = u[k].value; });
    // 地面反光，让环境光下半球是草绿色
    const gnd = new THREE.Mesh(new THREE.CircleGeometry(60, 32), new THREE.MeshBasicMaterial({ color: 0x5f8a45 }));
    gnd.rotation.x = -Math.PI / 2; gnd.position.y = -2; envScene.add(gnd);
    this.envScene = envScene; this.sky2 = sky2;
    this.updateEnv();

    // ---- 后期处理 ----
    this.quality = 'high';
    this.build();
    addEventListener('resize', () => this.resize());
    this.saturation = 0.6;
  }

  setSun(elevDeg, azDeg) {
    const phi = THREE.MathUtils.degToRad(90 - elevDeg), theta = THREE.MathUtils.degToRad(azDeg);
    this.sunDir.setFromSphericalCoords(1, phi, theta);
    this.sky.material.uniforms.sunPosition.value.copy(this.sunDir);
    if (this.sky2) this.sky2.material.uniforms.sunPosition.value.copy(this.sunDir);
  }

  updateEnv() {
    if (this.envRT) this.envRT.dispose();
    this.envRT = this.pmrem.fromScene(this.envScene, 0.02);
    this.scene.environment = this.envRT.texture;
    this.scene.environmentIntensity = this.envI ?? 0.35;
  }

  build() {
    const r = this.r, w = innerWidth, h = innerHeight;
    if (this.composer) { this.composer.dispose(); this.composer = null; }
    const q = this.quality;
    const pr = q === 'high' ? Math.min(devicePixelRatio, 1.5) : q === 'medium' ? 1 : Math.min(devicePixelRatio, 1) * 0.85;
    r.setPixelRatio(pr);
    r.setSize(w, h);
    if (q === 'low') { this.grade = null; return; }
    const rt = new THREE.WebGLRenderTarget(w * pr, h * pr, { type: THREE.HalfFloatType, samples: 4 });
    const c = this.composer = new EffectComposer(r, rt);
    c.setPixelRatio(pr); c.setSize(w, h);
    c.addPass(new RenderPass(this.scene, this.camera));
    this.ao = null;
    const bloom = this.bloom = new UnrealBloomPass(new THREE.Vector2(w, h), 0.3, 0.5, 2.6);
    c.addPass(bloom);
    c.addPass(new OutputPass());
    this.grade = new ShaderPass(GradeShader);
    c.addPass(this.grade);
  }

  setQuality(q) { if (q === this.quality) return; this.quality = q; this.build(); }

  resize() {
    this.r.setSize(innerWidth, innerHeight);
    if (this.composer) this.composer.setSize(innerWidth, innerHeight);
  }

  render(cam) {
    if (cam) this.sky.position.copy(cam.position);
    if (this.composer) {
      this.grade.uniforms.saturation.value = this.saturation;
      this.composer.render();
    } else this.r.render(this.scene, this.camera);
  }
}

// ---------- 程序生成的贴图（不用下载图片） ----------
function noiseCanvas(size, fn) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  const x = c.getContext('2d'); const img = x.createImageData(size, size);
  for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) { const k = (j * size + i) * 4; const [r, g, b] = fn(i, j); img.data[k] = r; img.data[k + 1] = g; img.data[k + 2] = b; img.data[k + 3] = 255; }
  x.putImageData(img, 0, 0); return c;
}
// 可平铺的值噪声
function tileNoise(size, cells, seed) {
  const g = []; let s = seed;
  const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  for (let i = 0; i < cells * cells; i++) g.push(rnd());
  const at = (x, y) => g[((y % cells + cells) % cells) * cells + ((x % cells + cells) % cells)];
  return (px, py) => {
    const fx = px / size * cells, fy = py / size * cells;
    const x0 = Math.floor(fx), y0 = Math.floor(fy), tx = fx - x0, ty = fy - y0;
    const sx = tx * tx * (3 - 2 * tx), sy = ty * ty * (3 - 2 * ty);
    const a = at(x0, y0), b = at(x0 + 1, y0), c = at(x0, y0 + 1), d = at(x0 + 1, y0 + 1);
    return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
  };
}
function fbm(size, seed) {
  const o = [tileNoise(size, 4, seed), tileNoise(size, 8, seed + 1), tileNoise(size, 16, seed + 2), tileNoise(size, 32, seed + 3), tileNoise(size, 64, seed + 4)];
  return (x, y) => o[0](x, y) * 0.35 + o[1](x, y) * 0.25 + o[2](x, y) * 0.18 + o[3](x, y) * 0.12 + o[4](x, y) * 0.1;
}
function tex(canvas, repeat, srgb = true) {
  const t = new THREE.CanvasTexture(canvas);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat, repeat);
  t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
function normalFromHeight(size, h, strength) {
  return noiseCanvas(size, (i, j) => {
    const dx = (h((i + 1) % size, j) - h((i - 1 + size) % size, j)) * strength;
    const dy = (h(i, (j + 1) % size) - h(i, (j - 1 + size) % size)) * strength;
    const n = new THREE.Vector3(-dx, -dy, 1).normalize();
    return [(n.x * 0.5 + 0.5) * 255, (n.y * 0.5 + 0.5) * 255, (n.z * 0.5 + 0.5) * 255];
  });
}

export function makeTextures() {
  const S = 256;
  const g = fbm(S, 7), g2 = tileNoise(S, 128, 99);
  const grass = noiseCanvas(S, (i, j) => { const n = g(i, j), f = g2(i, j); const v = 0.75 + n * 0.45 + (f - 0.5) * 0.18; return [255 * v * 0.92, 255 * v, 255 * v * 0.85]; });
  const grassH = (i, j) => g(i, j) * 0.6 + g2(i, j) * 0.4;
  // 石板路
  const r = fbm(S, 21);
  const road = noiseCanvas(S, (i, j) => {
    const bw = 64, bh = 32; const row = Math.floor(j / bh); const ox = (row % 2) * bw / 2;
    const lx = (i + ox) % bw, ly = j % bh; const edge = Math.min(lx, bw - lx, ly, bh - ly);
    const stone = 0.86 + (r(i, j) - 0.5) * 0.25 + ((Math.floor((i + ox) / bw) * 7 + row * 13) % 5) * 0.025;
    const v = edge < 2 ? 0.62 : stone;
    return [255 * v, 240 * v, 214 * v];
  });
  const roadH = (i, j) => { const bw = 64, bh = 32; const row = Math.floor(j / bh); const ox = (row % 2) * bw / 2; const lx = (i + ox) % bw, ly = j % bh; const edge = Math.min(lx, bw - lx, ly, bh - ly); return Math.min(1, edge / 4) * 0.8 + r(i, j) * 0.2; };
  // 水面法线（会流动）
  const w1 = fbm(S, 41);
  return {
    grass: tex(grass, 90), grassN: tex(normalFromHeight(S, grassH, 3), 90, false),
    road: tex(road, 1), roadN: tex(normalFromHeight(S, roadH, 4), 1, false),
    waterN: tex(normalFromHeight(S, w1, 6), 30, false),
  };
}

// Textures photo CC0 de Poly Haven (assets/ph), chargées après le démarrage : le jeu s’affiche tout de suite
// avec les textures dessinées, puis le sol, les chemins et le sable deviennent plus réalistes.
export function upgradeTextures(scene, TX) {
  const L = new THREE.TextureLoader();
  const load = (name, like, srgb) => new Promise((res) => L.load(`assets/ph/${name}.jpg`, (t) => {
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.copy(like.repeat); t.anisotropy = 8;
    if (srgb) t.colorSpace = THREE.SRGBColorSpace; res(t);
  }, undefined, () => res(null)));
  const white = new THREE.Color(0xffffff);
  const jobs = [];
  scene.traverse((o) => {
    const m = o.material; if (!m || !m.isMeshStandardMaterial) return;
    let kind = null;
    if (m.map === TX.grass) kind = ['leafy_grass', 0xb8f070];
    else if (m.map && m.map !== TX.grass && m.map.source === TX.grass.source) kind = ['forest_ground_04', 0xa6cf78];
    else if (m.map === TX.road && m.color.r > 0.9) kind = ['cobblestone_floor_08', 0.2];
    else if (!m.map && m.normalMap === TX.roadN) kind = ['coast_sand_01', 0.35, 40];
    if (kind) jobs.push([m, kind]);
  });
  const cache = {};
  const get = (n, like, srgb) => (cache[n + srgb] ||= load(n, like, srgb));
  for (const [m, [name, lighten, rep]] of jobs) {
    const like = m.map || { repeat: new THREE.Vector2(rep, rep) };
    Promise.all([get(name + '_diff', like, true), get(name + '_nor_gl', like, false)]).then(([d, n]) => {
      if (!d) return;
      m.map = d; if (n) { m.normalMap = n; m.normalScale.set(0.9, 0.9); }
      if (lighten > 1) m.color.set(lighten); else m.color.lerp(white, lighten); m.needsUpdate = true;
    });
  }
}
