// Rendu du jeu : ciel photo + lumière du ciel, puis en post-traitement ombres de contact (SSAO),
// halo lumineux, rayons du soleil, courbe de couleurs « film » et léger vignettage.
// Trois qualités (haute / moyenne / basse), réglées automatiquement selon la vitesse de l’ordinateur.
import * as THREE from 'three';
import { U, tex } from './gfx/shared.js';
import { Fusion } from './gfx/fusion.js';

const VS = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }';
const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2));
quad.frustumCulled = false;
const quadScene = new THREE.Scene(); quadScene.add(quad); quadScene.matrixAutoUpdate = false;
const quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
const pass = (fs, uniforms, defines) => new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: fs, uniforms, defines, depthTest: false, depthWrite: false, toneMapped: false });

// ombres de contact : là où deux surfaces se rejoignent, la lumière du ciel arrive moins
const AO_FS = `varying vec2 vUv; uniform sampler2D tDepth; uniform vec2 uRes; uniform mat4 uProj; uniform float uR;
 vec3 P(vec2 uv){ float z = -uProj[3][2] / (texture2D(tDepth, uv).x * 2. - 1. + uProj[2][2]); return vec3((uv * 2. - 1.) * -z / vec2(uProj[0][0], uProj[1][1]), z); }
 void main(){
  float z0 = texture2D(tDepth, vUv).x; if (z0 >= .99999) { gl_FragColor = vec4(1.); return; }
  vec3 p = P(vUv); vec2 e = 1. / uRes;
  vec3 r = P(vUv + vec2(e.x,0.)) - p, l = p - P(vUv - vec2(e.x,0.)), u = P(vUv + vec2(0.,e.y)) - p, d = p - P(vUv - vec2(0.,e.y));
  vec3 n = normalize(cross(abs(r.z) < abs(l.z) ? r : l, abs(u.z) < abs(d.z) ? u : d));
  float a0 = 6.2832 * fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056,.00583715))));
  float rad = min(uR * uProj[1][1] / -p.z * .5, .12); float occ = 0.;
  for (int i = 0; i < NS; i++) {
    float k = (float(i) + .5) / float(NS), a = a0 + float(i) * 2.39996;
    vec3 v = P(vUv + vec2(cos(a) * uRes.y / uRes.x, sin(a)) * rad * sqrt(k)) - p; float dd = dot(v, v);
    occ += max(0., dot(n, v) - .02 * -p.z * .06 - .03) / (dd + .08) * smoothstep(uR * uR * 2.2, 0., dd);
  }
  float ao = clamp(1. - occ * uR * .95 / float(NS), 0., 1.);
  gl_FragColor = vec4(mix(ao, 1., smoothstep(60., 130., -p.z)), 0., 0., 1.);
 }`;
const DOWN_FS = `varying vec2 vUv; uniform sampler2D t; uniform vec2 px; uniform float cut;
 void main(){ vec3 c = (texture2D(t, vUv + px*vec2(-1.,-1.)).rgb + texture2D(t, vUv + px*vec2(1.,-1.)).rgb + texture2D(t, vUv + px*vec2(-1.,1.)).rgb + texture2D(t, vUv + px).rgb) * .25;
  if (cut > 0.) { c = min(c, vec3(12.)); float l = max(c.r, max(c.g, c.b)); c *= smoothstep(cut, cut * 2.2, l); } gl_FragColor = vec4(c, 1.); }`;
const UP_FS = `varying vec2 vUv; uniform sampler2D t; uniform vec2 px; uniform float k;
 void main(){ vec3 c = texture2D(t, vUv).rgb * 4.;
  c += (texture2D(t, vUv + px*vec2(-1.,0.)).rgb + texture2D(t, vUv + px*vec2(1.,0.)).rgb + texture2D(t, vUv + px*vec2(0.,-1.)).rgb + texture2D(t, vUv + px*vec2(0.,1.)).rgb) * 2.;
  c += texture2D(t, vUv + px*vec2(-1.,-1.)).rgb + texture2D(t, vUv + px*vec2(1.,-1.)).rgb + texture2D(t, vUv + px*vec2(-1.,1.)).rgb + texture2D(t, vUv + px).rgb; gl_FragColor = vec4(c / 16. * k, 1.); }`;
// rayons du soleil : calculés en petit (ils sont flous de toute façon) et ajoutés au halo
const RAYS_FS = `varying vec2 vUv; uniform sampler2D tDepth; uniform vec2 uSun; uniform float uK; uniform vec3 uRayCol;
 void main(){ vec2 d = (uSun - vUv) / 22.; vec2 p = vUv + d * fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056,.00583715)))); float s = 0., w = 1.;
  for (int i = 0; i < 20; i++) { s += step(.99999, texture2D(tDepth, p).x) * w; w *= .955; p += d; }
  gl_FragColor = vec4(uRayCol * s / 20. * uK * smoothstep(1.1, .0, length((uSun - vUv) * vec2(1.6, 1.))), 1.); }`;
const FINAL_FS = `varying vec2 vUv; uniform sampler2D tC, tAO, tB; uniform vec2 aoPx, uPx; uniform float uExp, uSat, uVig, uBloom; uniform vec3 uTint, uShade;
 // courbe filmique qui garde des couleurs vives (AgX simplifié + contraste doux)
 vec3 film(vec3 c){ c = max(c, 0.); float l = dot(c, vec3(.2126,.7152,.0722)); vec3 a = c * (2.51 * c + .03) / (c * (2.43 * c + .59) + .14); float m = l * (2.51 * l + .03) / (l * (2.43 * l + .59) + .14); return clamp(mix(a, c * (m / max(l, 1e-4)), .28), 0., 1.); }
 void main(){
  vec3 c = texture2D(tC, vUv).rgb;
  #ifdef NET
   // image calculée un peu plus petite puis agrandie : on rend leur netteté aux contours, sans créer de halo
   vec3 n1 = texture2D(tC, vUv + vec2(uPx.x, 0.)).rgb, n2 = texture2D(tC, vUv - vec2(uPx.x, 0.)).rgb, n3 = texture2D(tC, vUv + vec2(0., uPx.y)).rgb, n4 = texture2D(tC, vUv - vec2(0., uPx.y)).rgb;
   vec3 lo = min(c, min(min(n1, n2), min(n3, n4))), hi = max(c, max(max(n1, n2), max(n3, n4)));
   c = clamp(c + (c - (n1 + n2 + n3 + n4) * .25) * NET, lo, hi);
  #endif
  #ifdef AO
   float ao = (texture2D(tAO, vUv + aoPx * vec2(-1., -1.)).r + texture2D(tAO, vUv + aoPx * vec2(1., -1.)).r + texture2D(tAO, vUv + aoPx * vec2(-1., 1.)).r + texture2D(tAO, vUv + aoPx).r) * .25; // 4 lectures entre les pixels = moyenne de 16
   c *= mix(uShade, vec3(1.), ao);
  #endif
  #ifdef BLOOM
   c += texture2D(tB, vUv).rgb * uBloom;
  #endif
  c = film(c * uExp);
  float l = dot(c, vec3(.2126,.7152,.0722)); c = mix(vec3(l), c, uSat);
  c = mix(c, c * c * (3. - 2. * c), .22);
  c *= mix(uTint, vec3(1.02, 1.0, .97), smoothstep(.1, .8, l));
  vec2 q = vUv - .5; c *= 1. - uVig * dot(q, q) * 1.6;
  c = mix(c * 12.92, 1.055 * pow(max(c, 1e-5), vec3(1./2.4)) - .055, step(.0031308, c));
  c += (fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056,.00583715)))) - .5) / 255.;
  gl_FragColor = vec4(c, 1.); }`;

export class Renderer {
  constructor(canvas, scene, camera) {
    this.scene = scene; this.camera = camera;
    const r = this.r = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', stencil: false, depth: false });
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap;
    r.toneMapping = THREE.NoToneMapping; r.toneMappingExposure = 1;
    r.info.autoReset = false;

    // ---- ciel : panorama photo (nuages réels) + disque du soleil ----
    this.sunDir = U.uSunDir.value;
    this.skyU = { tSky: { value: tex('ciel', { wrap: true }) }, uRot: { value: 0 }, uGain: { value: 1 }, uSunDir: U.uSunDir, uFogCol: U.uFogCol, uFogSun: U.uFogSun, uHaze: { value: 1 } };
    const skyM = this.skyM = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, depthTest: true, uniforms: this.skyU, toneMapped: false,
      vertexShader: 'varying vec3 vD; void main(){ vD = position; vec4 p = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.); gl_Position = p.xyww; }',
      fragmentShader: `varying vec3 vD; uniform sampler2D tSky; uniform float uRot, uGain, uHaze; uniform vec3 uSunDir, uFogCol, uFogSun;
       void main(){ vec3 d = normalize(vD); float u = atan(d.z, d.x) / 6.283185 + uRot, v = acos(clamp(d.y, -1., 1.)) / 3.14159265;
        vec3 c = textureGrad(tSky, vec2(u, clamp(1. - v * 2048. / 1040., .004, .996)), vec2(length(dFdx(d)) * .16, 0.), vec2(0., length(dFdy(d)) * .5)).rgb;
        c = c * c * 1.5 + c * .25; c *= uGain;                       // hautes lumières des nuages
        float s = max(dot(d, uSunDir), 0.);
        c += vec3(1., .86, .62) * (pow(s, 1800.) * 26. + pow(s, 90.) * .55 + pow(s, 9.) * .16) * uHaze;
        float h = smoothstep(.17, -.015, d.y); c = mix(c, mix(uFogCol, uFogSun, pow(s * .5 + .5, 5.) * .75), h * h * uHaze);
        gl_FragColor = vec4(c, 1.); }` });
    const sky = this.sky = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), skyM); sky.frustumCulled = false; sky.renderOrder = 2; scene.add(sky);
    this.setSun(43, 215);

    // ---- lumière d’ambiance calculée depuis ce ciel ----
    this.pmrem = new THREE.PMREMGenerator(r);
    const envScene = this.envScene = new THREE.Scene();
    const m2 = skyM.clone(); m2.uniforms = { ...this.skyU, uHaze: { value: 0.0 } }; m2.vertexShader = 'varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix * viewMatrix * vec4(position * 50., 1.); }';
    const dome = new THREE.Mesh(sky.geometry, m2); envScene.add(dome);
    this.envGround = new THREE.Mesh(new THREE.SphereGeometry(40, 24, 12, 0, 7, Math.PI / 2, 2), new THREE.MeshBasicMaterial({ color: 0x7f9a4c, side: THREE.BackSide })); envScene.add(this.envGround);
    this.envI = 0.9;
    this.updateEnv();
    tex('ciel').image || 0;
    const wait = () => { if (this.skyU.tSky.value.image) this.updateEnv(); else setTimeout(wait, 60); }; wait();

    // ---- post-traitement ----
    this.saturation = 1; this.rays = 0.5; this.tint = new THREE.Color(0.97, 0.99, 1.05); this.shade = new THREE.Color(0.30, 0.33, 0.45); this.bloomK = 0.55; this.vig = 0.5;
    const v2 = () => ({ value: new THREE.Vector2() }), n = () => ({ value: null });
    this.mAO = pass(AO_FS, { tDepth: n(), uRes: v2(), uProj: { value: new THREE.Matrix4() }, uR: { value: 1.5 } }, { NS: 10 });
    this.mDown = pass(DOWN_FS, { t: n(), px: v2(), cut: { value: 0 } });
    this.mUp = pass(UP_FS, { t: n(), px: v2(), k: { value: 1 } }); this.mUp.blending = THREE.AdditiveBlending; this.mUp.transparent = true;
    this.mRays = pass(RAYS_FS, { tDepth: n(), uSun: v2(), uK: { value: 0 }, uRayCol: { value: new THREE.Color(1, 0.84, 0.55) } }); this.mRays.blending = THREE.AdditiveBlending; this.mRays.transparent = true;
    this.mFinal = pass(FINAL_FS, { tC: n(), tAO: n(), tB: n(), aoPx: v2(), uPx: v2(), uExp: { value: 1 }, uSat: { value: 1 }, uVig: { value: 0.5 }, uBloom: { value: 0.5 }, uTint: { value: this.tint }, uShade: { value: this.shade } }, {});
    this.fusion = new Fusion(scene); scene.matrixWorldAutoUpdate = false;
    this.quality = 'high'; this.scale = 1; this.build();
    addEventListener('resize', () => this.build());
  }

  setSun(elevDeg, azDeg) {
    this.sunDir.setFromSphericalCoords(1, THREE.MathUtils.degToRad(90 - elevDeg), THREE.MathUtils.degToRad(azDeg));
    // le soleil de la photo est à u = 0,592 : on tourne le ciel pour qu’il soit dans la bonne direction
    this.skyU.uRot.value = 0.592 - Math.atan2(this.sunDir.z, this.sunDir.x) / (Math.PI * 2);
  }
  updateEnv() {
    const old = this.envRT;
    this.envRT = this.pmrem.fromScene(this.envScene, 0.03, 0.1, 100);
    this.scene.environment = this.envRT.texture; this.scene.environmentIntensity = this.envI;
    if (old) old.dispose();
  }

  build() {
    const r = this.r, q = this.quality, w = innerWidth, h = innerHeight;
    // pas plus de ~2,6 millions de pixels en haute qualité : fluide aussi sur un ordinateur portable
    const cap = { high: this.lent ? 2.05e6 : 2.6e6, medium: 1.3e6, low: 0.75e6 }[q]; // ordinateur lent : image de la taille d’un écran ordinaire
    const pr = this.pr = Math.min(devicePixelRatio, 2, Math.sqrt(cap / (w * h)));
    r.setPixelRatio(pr); r.setSize(w, h);
    const k = this.scale, W = Math.max(2, Math.round(w * pr * k)), H = Math.max(2, Math.round(h * pr * k));
    for (const t of this.rts || []) t.dispose();
    const dt = new THREE.DepthTexture(W, H, THREE.UnsignedIntType);
    this.main = new THREE.WebGLRenderTarget(W, H, { type: THREE.UnsignedInt101111Type, format: THREE.RGBFormat, samples: q === 'low' ? 0 : q === 'high' && k > 0.9 ? 4 : 2, depthTexture: dt });
    this.rts = [this.main];
    const half = (d, type = THREE.HalfFloatType) => { const t = new THREE.WebGLRenderTarget(Math.max(1, W >> d), Math.max(1, H >> d), { type, depthBuffer: false }); this.rts.push(t); return t; };
    this.ao = q === 'low' ? null : half(1, THREE.UnsignedByteType);
    this.mAO.defines.NS = q === 'high' && !this.eco ? 11 : 7; this.mAO.needsUpdate = true;
    this.bl = q === 'low' ? null : [1, 2, 3, 4, 5].map((d) => half(d));
    const D = this.mFinal.defines; delete D.AO; delete D.BLOOM; if (this.ao) D.AO = 1; if (this.bl) D.BLOOM = 1; delete D.NET; if (k < 0.99) D.NET = (0.35 + (1 - k) * 0.9).toFixed(2); this.mFinal.uniforms.uPx.value.set(1 / W, 1 / H); this.mFinal.needsUpdate = true;
  }
  setQuality(q) { if (q === this.quality) return; this.quality = q; this.eco = false; this.build(); if (this.onQuality) this.onQuality(q); }
  resize() { this.build(); }
  // Fluidité : la finesse de l’image s’ajuste toute seule (de 100 % à 60 %) pour garder un mouvement régulier.
  rythme(dt) {
    const a = this._a || (this._a = { t: 0, n: 0, haut: 0, essai: 6 }); if (dt > 0.9 || document.hidden) return; a.t += dt; a.n++; if (a.t < 0.8 || a.n < 4) return;
    const ms = a.t / a.n * 1000; a.t = a.n = 0; this.ms = ms; this.demi = ms > 15; const k = this.scale; let v = k;
    if (ms > 25 && k > 0.6) { v = Math.max(0.6, k * Math.max(0.75, Math.sqrt(21 / ms))); a.haut = 0; if (a.monte) { a.essai = Math.min(60, a.essai * 2); a.monte = false; } }
    else if (ms < 17.8 && k < 1) { a.haut += 0.8; if (a.haut > a.essai) { v = Math.min(1, k * 1.12); a.haut = 0; a.monte = true; } } else a.haut = 0;
    v = Math.round(v * 50) / 50; if (v <= 0.7 && ms > 25 && !this.lent) { this.lent = true; this.build(); }
    if (v !== k) { this.scale = v; this.build(); }
    // encore trop lent au plus petit réglage : un peu moins d’herbe et de feuilles au loin
    if (this.lent && !this.eco && v <= 0.62 && ms > 21 && this.quality === 'high') { if (++this.lourd > 3) { this.eco = true; this.build(); if (this.onQuality) this.onQuality('medium'); } } else this.lourd = 0;
  }

  blit(m, target) { quad.material = m; this.r.setRenderTarget(target); this.r.render(quadScene, quadCam); }
  render() {
    const r = this.r, cam = this.camera, F = this.mFinal.uniforms; r.info.reset(); if (cam.parent === null) cam.updateMatrixWorld(); this.fusion.update();
    // les ombres sont recalculées une image sur deux (le décor ne bouge pas : cela ne se voit pas)
    const sm = r.shadowMap; sm.autoUpdate = !this.demi || !(this.tour = !this.tour);
    r.setRenderTarget(this.main); r.autoClear = true; r.render(this.scene, cam); sm.autoUpdate = true;
    r.autoClear = false; const sh = r.shadowMap.autoUpdate; r.shadowMap.autoUpdate = false;
    const dt = this.main.depthTexture;
    if (this.ao) {
      const u = this.mAO.uniforms; u.tDepth.value = dt; u.uRes.value.set(this.ao.width, this.ao.height); u.uProj.value.copy(cam.projectionMatrix);
      this.blit(this.mAO, this.ao); F.tAO.value = this.ao.texture; F.aoPx.value.set(1 / this.ao.width, 1 / this.ao.height);
    }
    if (this.bl) {
      const d = this.mDown.uniforms, u = this.mUp.uniforms; let src = this.main;
      this.bl.forEach((t, i) => { d.t.value = src.texture; d.px.value.set(0.5 / src.width, 0.5 / src.height); d.cut.value = i ? 0 : 1.25; this.blit(this.mDown, t); src = t; });
      const p = this._p || (this._p = new THREE.Vector3()); p.copy(this.sunDir).multiplyScalar(500).add(cam.position).project(cam);
      const front = this._f || (this._f = new THREE.Vector3()); cam.getWorldDirection(front); const y = this.mRays.uniforms;
      y.uSun.value.set(p.x * 0.5 + 0.5, p.y * 0.5 + 0.5); y.uK.value = this.sky.visible ? this.rays * THREE.MathUtils.smoothstep(front.dot(this.sunDir), 0.25, 0.7) / (0.85 * Math.max(0.05, this.bloomK)) : 0;
      if (y.uK.value > 0.002) { y.tDepth.value = dt; this.blit(this.mRays, this.bl[1]); }
      for (let i = this.bl.length - 1; i > 0; i--) { const s = this.bl[i]; u.t.value = s.texture; u.px.value.set(1 / s.width, 1 / s.height); u.k.value = 0.85; this.blit(this.mUp, this.bl[i - 1]); }
      F.tB.value = this.bl[0].texture;
    }
    F.tC.value = this.main.texture; F.uExp.value = r.toneMappingExposure; F.uSat.value = this.saturation; F.uBloom.value = this.bloomK; F.uVig.value = this.vig;
    this.blit(this.mFinal, null); r.autoClear = true; r.shadowMap.autoUpdate = sh;
  }
}
