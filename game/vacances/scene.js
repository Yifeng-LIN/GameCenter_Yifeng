// Décor, lumière et canetons : tout ce qu’il faut avant de jouer.
import * as THREE from 'three';
import { settings } from '../js/audio.js';
import { Duck, loadDuck } from '../js/duck.js';
import { Renderer } from '../js/render.js';
import { U } from '../js/gfx/shared.js';
import { coupe, entier } from '../js/coupe.js';
import { Grass } from '../js/gfx/land.js';
import { loadHabitants, setHabitantsQuality } from '../js/npc.js';
import { loadKit, updateFlora, setFloraQuality } from '../js/gfx/flora.js';
import { jourP } from './effets.js';
import { construit } from './monde.js';

// ---------- la lampe de Bleuet : phares, lampe frontale ou lanterne. Une petite lumière calculée dans les matériaux, sans ombre ----------
U.uLampe = { value: new THREE.Vector4(0, -999, 0, 0) }; U.uLampeD = { value: new THREE.Vector4(0, 0, 1, -1) }; U.uLampeC = { value: new THREE.Color(0) }; // place et portée ; direction et bord du cône (-2 : tout autour) ; couleur
{ const SC = THREE.ShaderChunk; SC.fog_pars_fragment = SC.fog_pars_fragment.replace('uniform vec4 uFogP;', 'uniform vec4 uFogP; uniform vec4 uLampe, uLampeD; uniform vec3 uLampeC;');
  SC.lights_fragment_end += `
#if defined(USE_FOG) && defined(STANDARD)
 if (uLampe.w > 0.) { vec3 lv = uLampe.xyz - vFogW; float ld = length(lv); if (ld < uLampe.w) { lv /= ld; float lk = 1. - ld / uLampe.w; lk *= lk * smoothstep(.5, 7., ld) * smoothstep(uLampeD.w, uLampeD.w + .22, dot(-lv, uLampeD.xyz)) * (.35 + .65 * max(0., dot(normal, (viewMatrix * vec4(lv, 0.)).xyz)));
   reflectedLight.directDiffuse += material.diffuseColor * uLampeC * lk; } }
#endif`; }
const N0 = new THREE.Vector3(); export const lampe = (p, dir, portee, couleur, force = 1, cone = -2) => { U.uLampe.value.set(p.x, p.y, p.z, portee); N0.copy(dir || p).normalize(); U.uLampeD.value.set(N0.x, N0.y, N0.z, cone); U.uLampeC.value.set(couleur).multiplyScalar(force); }; export const eteint = () => { U.uLampe.value.w = 0; };
// matériau qui s’ouvre en cône devant la caméra : un gros tronc ou une île ne cachent plus jamais Bleuet
const PERCES = new Map(); export const perce = (m) => { if (PERCES.has(m)) return PERCES.get(m); const c = m.clone(), av = m.onBeforeCompile; c.name = m.name; c.defines = { ...m.defines }; delete c.defines.NO_FADE; c.onBeforeCompile = function (sh, r) { av.call(this, sh, r); const t = THREE.ShaderChunk.clipping_planes_fragment, a = 'float R = mix(1.1, 2.7, t / L); if (smoothstep(R * .55, R,'; if (!t.includes(a)) return; sh.fragmentShader = sh.fragmentShader.replace('#include <clipping_planes_fragment>', t.replace(a, 'float R = min(1.7 + .4 * (L - t), 6.5); if (smoothstep(R * .7, R,')); }; c.customProgramCacheKey = () => 'perce' + m.customProgramCacheKey(); PERCES.set(m, c); return c; };

export async function charge(canvas, avance = () => {}) {
  const scene = new THREE.Scene(); scene.fog = new THREE.Fog(0xc9dbe6, 140, 520);
  const camera = new THREE.PerspectiveCamera(50, innerWidth / innerHeight, 0.3, 3000);
  const R = new Renderer(canvas, scene, camera); // puce graphique intégrée : on commence en qualité moyenne, le menu permet de changer
  let puce = ''; try { const gl = R.r.getContext(), x = gl.getExtension('WEBGL_debug_renderer_info'); puce = x ? gl.getParameter(x.UNMASKED_RENDERER_WEBGL) : ''; } catch (e) { /* inconnue */ }
  R.setQuality(settings.quality || (/Intel/i.test(puce) && !/Arc/i.test(puce) ? 'medium' : 'high')); R.scale = 0.8; R.build(); // l’image s’affine ensuite toute seule si l’ordinateur suit
  const cadre = { fov: 50 }, fit = () => { camera.aspect = innerWidth / innerHeight; camera.fov = cadre.fov + (camera.aspect < 1 ? 16 : 0); camera.updateProjectionMatrix(); }; addEventListener('resize', fit); fit();
  const hemi = new THREE.HemisphereLight(0xdff3ff, 0x6f9a52, 0.12); scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xffe9c4, 3.7), S = 46; sun.castShadow = true; sun.shadow.mapSize.set(1536, 1536);
  Object.assign(sun.shadow.camera, { left: -S, right: S, top: S, bottom: -S, near: 1, far: 280 }); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.06; sun.shadow.radius = 2.2; scene.add(sun, sun.target);
  const off = R.sunDir.clone().multiplyScalar(130), pas = S * 2 / 1536 * 6;
  U.uFogCol.value.set(0x9cc6ea); U.uFogSun.value.set(0xffdfa8); U.uFogP.value.fromArray([0.0009, 0.006, 40, 0.92]);
  R.rays = 0.4; R.envGround.material.color.set(0x8f9f78); R.envI = 0.95; scene.environmentIntensity = 0.95; R.r.toneMappingExposure = 0.92; R.saturation = 1.1;
  // ---------- moments de la journée : le même décor, le jour, au coucher du soleil, la nuit, ou au fond d’une grotte ----------
  const JOUR = R.skyU.tSky.value, CIELS = { jour: JOUR };
  const ciel = (nom, haut, bas, etoiles) => { if (CIELS[nom]) return CIELS[nom]; const im = JOUR.image, c = document.createElement('canvas'), w = c.width = 1024, h = c.height = 520, g = c.getContext('2d'); g.drawImage(im, 0, 0, w, h); g.globalCompositeOperation = 'multiply'; const d = g.createLinearGradient(0, 0, 0, h); d.addColorStop(0, haut); d.addColorStop(0.72, bas); d.addColorStop(1, bas); g.fillStyle = d; g.fillRect(0, 0, w, h); g.globalCompositeOperation = 'lighter';
    if (etoiles) for (let i = 0; i < 520; i++) { const y = Math.pow(Math.random(), 1.4) * h * 0.86, r = 0.55 + Math.random() ** 3 * 1.3; g.fillStyle = `rgba(${200 + Math.random() * 55 | 0},${215 + Math.random() * 40 | 0},255,${0.6 + Math.random() * 0.4})`; g.beginPath(); g.ellipse(Math.random() * w, y, r / Math.max(0.25, Math.sin(Math.max(0.12, y / h * Math.PI / 2))), r, 0, 0, 7); g.fill(); } else { g.fillStyle = d2(g, h); g.fillRect(0, 0, w, h); }
    const t = new THREE.CanvasTexture(c); for (const k of ['wrapS', 'wrapT', 'minFilter', 'magFilter', 'colorSpace', 'flipY', 'anisotropy', 'generateMipmaps']) t[k] = JOUR[k]; return CIELS[nom] = t; };
  const d2 = (g, h) => { const d = g.createLinearGradient(0, h * 0.4, 0, h); d.addColorStop(0, 'rgba(0,0,0,0)'); d.addColorStop(1, 'rgba(120,46,10,.75)'); return d; };
  const AMB = {
    jour: { soleil: [43, 215], c: 0xffe9c4, i: 3.7, h: [0xdff3ff, 0x6f9a52, 0.12], f: 0x9cc6ea, fs: 0xffdfa8, p: [0.0009, 0.006, 40, 0.92], env: 0.95, exp: 0.92, rayons: 0.4, sat: 1.1, sol: 0x8f9f78, halo: 1, gain: 1 },
    soir: { soleil: [21, 236], c: 0xffa862, i: 4.6, h: [0xffd9c4, 0x9a7a5c, 0.6], f: 0xe9a98c, fs: 0xffa04e, p: [0.0012, 0.006, 40, 0.92], env: 0.95, exp: 1.0, rayons: 0.75, sat: 1.14, sol: 0x9a7a62, halo: 1.1, gain: 1, ciel: ['soir', '#9d9ad8', '#ffb48c', false] },
    nuit: { soleil: [46, 168], c: 0xb9d0ff, i: 2.9, h: [0x9db8ff, 0x46588a, 1.65], f: 0x2b467c, fs: 0x4a6cb0, p: [0.0011, 0.006, 40, 0.92], env: 1.6, exp: 1.22, rayons: 0.12, sat: 1.06, sol: 0x33425e, halo: 0.34, gain: 1, ciel: ['nuit', '#17265c', '#3d62ad', true] },
    grotte: { soleil: [62, 200], c: 0xbcd4ff, i: 1.5, h: [0x9ab8ff, 0x5a4a78, 1.15], f: 0x0d1226, fs: 0x141c3a, p: [0.009, 0.0001, 6, 0.97], env: 0.5, exp: 1.15, rayons: 0, sat: 1.12, sol: 0x33425e, halo: 0, gain: 0.02, ciel: ['nuit', '#101a44', '#2a4680', true] },
  };
  let actuelle = 'jour'; const ambiance = (nom = 'jour') => { if (nom === actuelle) return; actuelle = nom; const a = AMB[nom]; R.setSun(...a.soleil); off.copy(R.sunDir).multiplyScalar(130); sun.color.set(a.c); sun.intensity = a.i; hemi.color.set(a.h[0]); hemi.groundColor.set(a.h[1]); hemi.intensity = a.h[2]; U.uFogCol.value.set(a.f); U.uFogSun.value.set(a.fs); U.uFogP.value.fromArray(a.p); R.skyU.tSky.value = a.ciel ? ciel(...a.ciel) : JOUR; R.skyU.uGain.value = a.gain; R.skyU.uHaze.value = a.halo; R.envGround.material.color.set(a.sol); R.envI = a.env; R.updateEnv(); scene.environmentIntensity = a.env; R.r.toneMappingExposure = a.exp; R.rays = a.rayons; R.saturation = a.sat; jourP.value = { jour: 1, soir: 0.85, nuit: 0.5, grotte: 0.5 }[nom]; };
  let n = 0; const T = [loadKit('nature', 'ville', 'lieux', 'faune', '../vacances/loisirs', '../vacances/parc', '../vacances/sapins'), loadHabitants(), loadDuck()]; T.forEach((p) => p.then(() => avance(++n / 5)));
  await Promise.all(T); await new Promise((r) => setTimeout(r, 20));
  const W = construit(scene, R);
  // de loin, les petits objets ne se voient plus : on ne les dessine pas (règle selon leur taille)
  const PETITS = []; { const b = new THREE.Box3(), s = new THREE.Sphere(); W.root.updateMatrixWorld(true); for (const c of W.root.children) { if (!c.isGroup || !c.visible || !c.children.length) continue; let ok = true; c.traverse((o) => { if (o.isInstancedMesh) ok = false; }); if (!ok) continue; b.setFromObject(c).getBoundingSphere(s); if (s.radius > 34 || !(s.radius > 0)) continue; const m = 78 + s.radius * 28; PETITS.push({ c, m, h: 0 }); } }
  const loin = () => { const p = camera.position; for (const q of PETITS) { const o = q.c.position, x = o.x - p.x, y = o.y - p.y, z = o.z - p.z, d = x * x + y * y + z * z, m = q.m * (q.h ? 0.95 : 1.02); if (d > m * m) { if (q.c.visible) { q.c.visible = false; q.h = 1; } } else if (q.h) { q.c.visible = q.c.userData.vif ? q.c.userData.vif() : true; q.h = 0; } } }; avance(0.85); await new Promise((r) => setTimeout(r, 20));
  const grass = new Grass(scene); grass.use(W.land);
  const q = (v) => { grass.setQuality(v); for (const m of [grass.tuft, grass.flower]) m.geometry.instanceCount = Math.floor(m.geometry.instanceCount * 0.52); // la carte est grande : herbe un peu moins serrée, image plus fluide
    setFloraQuality(v); setHabitantsQuality(v); }; q(R.quality); R.onQuality = q;
  const bleuet = new Duck({ shell: 0x4fa9ea, beak: 0xffb21a, eye: 0xff7d1a, feet: 0xffb21a, sole: 0x2456c9, name: 'Bleuet' }), citron = new Duck({ shell: 0xffc92e, beak: 0xf2571d, eye: 0x7a5cff, feet: 0xf2571d, sole: 0x6a4be0, name: 'Citron' });
  for (const d of [bleuet, citron]) { if (d === bleuet) entier(d.root); scene.add(d.root); d.ring.visible = false; }
  // l’ombre suit ce que l’on regarde, par petits pas pour ne pas trembler
  const f = new THREE.Vector3(), soleil = (p) => { f.set(Math.round(p.x / pas) * pas, Math.round(p.y / pas) * pas, Math.round(p.z / pas) * pas); sun.target.position.copy(f); sun.position.copy(f).add(off); };
  const image = (dt, t, focus, libre = true) => { U.uTime.value = t; if (libre) { U.uHero.value.copy(focus); if (libre === 'haut') U.uHero.value.y += 2.2; } else U.uHero.value.copy(camera.position).setY(camera.position.y - 0.5); coupe(camera, U.uHero.value, (x, z, r) => libre === true && focus.y < W.marche(x, z) + 9 && !!W.murs2(x, z, r), dt, 1, -0.35); for (const a of W.anim) a(dt, t); soleil(focus); loin(); grass.update(camera, [bleuet, citron], focus); updateFlora(camera); };
  return { ambiance, get moment() { return actuelle; }, scene, camera, R, W, sun, grass, bleuet, citron, image, cadre, fit };
}
