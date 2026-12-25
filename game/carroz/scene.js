// Lumière d’un matin de février, relief, forêt, station et canetons.
import * as THREE from 'three';
import { settings } from '../js/audio.js';
import { Duck, loadDuck } from '../js/duck.js';
import { Renderer } from '../js/render.js';
import { U } from '../js/gfx/shared.js';
import { entier } from '../js/coupe.js';
import { loadKit } from '../js/gfx/flora.js';
import * as RE from './relief.js';
import { station } from './station.js';

export const ECH = 0.6; // le caneton mesure 1,75 m
export async function charge(canvas, avance = () => {}) {
  const scene = new THREE.Scene(); scene.fog = new THREE.Fog(0xc9dbe6, 140, 520);
  const camera = new THREE.PerspectiveCamera(55, innerWidth / innerHeight, 0.5, 60000), R = new Renderer(canvas, scene, camera);
  let puce = ''; try { const gl = R.r.getContext(), x = gl.getExtension('WEBGL_debug_renderer_info'); puce = x ? gl.getParameter(x.UNMASKED_RENDERER_WEBGL) : ''; } catch (e) { /* inconnue */ }
  const faible = /Intel/i.test(puce) && !/Arc/i.test(puce); R.setQuality(settings.quality || (faible ? 'medium' : 'high')); R.scale = 0.8; R.build(); // l’image s’affine ensuite toute seule si l’ordinateur suit
  const cadre = { fov: 55 }, fit = () => { camera.aspect = innerWidth / innerHeight; camera.fov = cadre.fov + (camera.aspect < 1 ? 14 : 0); camera.updateProjectionMatrix(); }; addEventListener('resize', fit); fit();
  R.setSun(30, -48); const hemi = new THREE.HemisphereLight(0xb9d6ff, 0x9fb4d2, 0.35); scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xffeed6, 3.1), S = 46; sun.castShadow = true; sun.shadow.mapSize.set(1536, 1536); Object.assign(sun.shadow.camera, { left: -S, right: S, top: S, bottom: -S, near: 1, far: 420 }); sun.shadow.bias = -0.0008; sun.shadow.normalBias = 0.08; sun.shadow.radius = 2; scene.add(sun, sun.target);
  U.uFogCol.value.set(0xa9c6e6); U.uFogSun.value.set(0xfff0d8); U.uFogP.value.set(0.000075, 0, 500, 0.9); U.uHero.value.set(0, -999, 0);
  R.envGround.material.color.set(0xb4c4dc); R.envI = 0.62; R.updateEnv(); scene.environmentIntensity = 0.62; R.r.toneMappingExposure = 0.74; R.rays = 0.22; R.saturation = 1.08; R.skyU.uGain.value = 0.86; R.bloomK = 0.28; R.vig = 0.35;
  let n = 0; const plus = () => avance(++n / 11); const [W] = await Promise.all([RE.charge(plus), loadDuck().then(plus), loadKit('../vacances/loisirs').then(plus)]); const pause = () => { plus(); return new Promise((r) => setTimeout(r, 0)); };
  W.ter = RE.terrain(scene, W); await pause(); W.loi = RE.lointain(scene, W); W.for = RE.foret(scene, W, R); W.for.ub.tL.value = W.ter.u.tL.value; await pause();
  for (const u of [W.for.ub, W.loi.mat.uniforms]) { u.uSol.value.copy(sun.color).multiplyScalar(sun.intensity / Math.PI); u.uCiel.value.setRGB(0.3, 0.42, 0.64); }
  W.st = station(scene, W, R); W.for.regle(faible ? 0.75 : 1);
  const caneton = (shell, beak, eye, feet, sole, name) => { const d = new Duck({ shell, beak, eye, feet, sole, name }); d.ring.visible = false; d.root.scale.setScalar(ECH); entier(d.root); scene.add(d.root); return d; };
  const bleuet = caneton(0x4fa9ea, 0xffb21a, 0xff7d1a, 0xffb21a, 0x2456c9, 'Bleuet'), citron = caneton(0xffc92e, 0xf2571d, 0x7a5cff, 0xf2571d, 0x6a4be0, 'Citron');
  const off = R.sunDir.clone().multiplyScalar(200), pas = S * 2 / 1536 * 6, f = new THREE.Vector3();
  const image = (dt, t, focus) => { U.uTime.value = t; camera.updateMatrixWorld(); f.set(Math.round(focus.x / pas) * pas, Math.round(focus.y / pas) * pas, Math.round(focus.z / pas) * pas); sun.target.position.copy(f); sun.position.copy(f).add(off); W.ter.maj(camera); W.for.maj(camera); W.st.maj(dt, t, camera); };
  return { scene, camera, R, W, sun, bleuet, citron, image, cadre, fit, faible };
}
