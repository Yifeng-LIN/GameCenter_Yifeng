// Décor, lumière et canetons : tout ce qu’il faut avant de jouer.
import * as THREE from 'three';
import { settings } from '../js/audio.js';
import { Duck, loadDuck } from '../js/duck.js';
import { Renderer } from '../js/render.js';
import { U } from '../js/gfx/shared.js';
import { Grass } from '../js/gfx/land.js';
import { loadHabitants, setHabitantsQuality } from '../js/npc.js';
import { loadKit, updateFlora, setFloraQuality } from '../js/gfx/flora.js';
import { construit } from './monde.js';

export async function charge(canvas, avance = () => {}) {
  const scene = new THREE.Scene(); scene.fog = new THREE.Fog(0xc9dbe6, 140, 520);
  const camera = new THREE.PerspectiveCamera(50, innerWidth / innerHeight, 0.3, 3000);
  const R = new Renderer(canvas, scene, camera); // puce graphique intégrée : on commence en qualité moyenne, le menu permet de changer
  let puce = ''; try { const gl = R.r.getContext(), x = gl.getExtension('WEBGL_debug_renderer_info'); puce = x ? gl.getParameter(x.UNMASKED_RENDERER_WEBGL) : ''; } catch (e) { /* inconnue */ }
  R.setQuality(settings.quality || (/Intel/i.test(puce) && !/Arc/i.test(puce) ? 'medium' : 'high')); R.scale = 0.8; R.build(); // l’image s’affine ensuite toute seule si l’ordinateur suit
  const cadre = { fov: 50 }, fit = () => { camera.aspect = innerWidth / innerHeight; camera.fov = cadre.fov + (camera.aspect < 1 ? 16 : 0); camera.updateProjectionMatrix(); }; addEventListener('resize', fit); fit();
  scene.add(new THREE.HemisphereLight(0xdff3ff, 0x6f9a52, 0.12));
  const sun = new THREE.DirectionalLight(0xffe9c4, 3.7), S = 46; sun.castShadow = true; sun.shadow.mapSize.set(1536, 1536);
  Object.assign(sun.shadow.camera, { left: -S, right: S, top: S, bottom: -S, near: 1, far: 280 }); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.06; sun.shadow.radius = 2.2; scene.add(sun, sun.target);
  const off = R.sunDir.clone().multiplyScalar(130), pas = S * 2 / 1536 * 6;
  U.uFogCol.value.set(0x9cc6ea); U.uFogSun.value.set(0xffdfa8); U.uFogP.value.fromArray([0.0009, 0.006, 40, 0.92]);
  R.rays = 0.4; R.envGround.material.color.set(0x8f9f78); R.envI = 0.95; scene.environmentIntensity = 0.95; R.r.toneMappingExposure = 0.92; R.saturation = 1.1;
  let n = 0; const T = [loadKit('nature', 'ville', 'lieux', 'faune', '../vacances/loisirs', '../vacances/sapins'), loadHabitants(), loadDuck()]; T.forEach((p) => p.then(() => avance(++n / 5)));
  await Promise.all(T); await new Promise((r) => setTimeout(r, 20));
  const W = construit(scene, R); avance(0.85); await new Promise((r) => setTimeout(r, 20));
  const grass = new Grass(scene); grass.use(W.land);
  const q = (v) => { grass.setQuality(v); for (const m of [grass.tuft, grass.flower]) m.geometry.instanceCount = Math.floor(m.geometry.instanceCount * 0.62); // la carte est grande : herbe un peu moins serrée, image plus fluide
    setFloraQuality(v); setHabitantsQuality(v); }; q(R.quality); R.onQuality = q;
  const bleuet = new Duck({ shell: 0x4fa9ea, beak: 0xffb21a, eye: 0xff7d1a, feet: 0xffb21a, sole: 0x2456c9, name: 'Bleuet' }), citron = new Duck({ shell: 0xffc92e, beak: 0xf2571d, eye: 0x7a5cff, feet: 0xf2571d, sole: 0x6a4be0, name: 'Citron' });
  for (const d of [bleuet, citron]) { scene.add(d.root); d.ring.visible = false; }
  // l’ombre suit ce que l’on regarde, par petits pas pour ne pas trembler
  const f = new THREE.Vector3(), soleil = (p) => { f.set(Math.round(p.x / pas) * pas, Math.round(p.y / pas) * pas, Math.round(p.z / pas) * pas); sun.target.position.copy(f); sun.position.copy(f).add(off); };
  const image = (dt, t, focus, libre = true) => { U.uTime.value = t; if (libre) U.uHero.value.copy(focus); else U.uHero.value.set(focus.x, -999, focus.z); for (const a of W.anim) a(dt, t); soleil(focus); grass.update(camera, [bleuet, citron], focus); updateFlora(camera); };
  return { scene, camera, R, W, sun, grass, bleuet, citron, image, cadre, fit };
}
