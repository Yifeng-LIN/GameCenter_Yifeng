// Lumière, ciel, vallée et chats : tout ce qu’il faut avant de jouer.
import * as THREE from 'three';
import { settings } from '../js/audio.js';
import { Renderer } from '../js/render.js';
import { U } from '../js/gfx/shared.js';
import { coupe } from '../js/coupe.js';
import { loadKit, updateFlora, setFloraQuality } from '../js/gfx/flora.js';
import { construit } from './monde.js';

export async function charge(canvas, avance = () => {}) {
  const scene = new THREE.Scene(); scene.fog = new THREE.Fog(0xc9dbe6, 140, 520);
  const camera = new THREE.PerspectiveCamera(56, innerWidth / innerHeight, 0.4, 3600), R = new Renderer(canvas, scene, camera);
  let puce = ''; try { const gl = R.r.getContext(), x = gl.getExtension('WEBGL_debug_renderer_info'); puce = x ? gl.getParameter(x.UNMASKED_RENDERER_WEBGL) : ''; } catch (e) { /* inconnue */ }
  const faible = /Intel/i.test(puce) && !/Arc/i.test(puce); R.setQuality(settings.quality || (faible ? 'medium' : 'high')); R.scale = 0.8; R.build();
  const cadre = { fov: 56 }, fit = () => { camera.aspect = innerWidth / innerHeight; camera.fov = cadre.fov + (camera.aspect < 1 ? 15 : 0); camera.updateProjectionMatrix(); }; addEventListener('resize', fit); fit();
  R.setSun(27, 128); const hemi = new THREE.HemisphereLight(0xd3e4f2, 0x6d7d58, 0.45); scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xffdcae, 3.9), S = 50; sun.castShadow = true; sun.shadow.mapSize.set(1536, 1536); Object.assign(sun.shadow.camera, { left: -S, right: S, top: S, bottom: -S, near: 1, far: 380 }); sun.shadow.bias = -0.0007; sun.shadow.normalBias = 0.08; sun.shadow.radius = 2.2; scene.add(sun, sun.target);
  U.uFogCol.value.set(0xb9cdd2); U.uFogSun.value.set(0xffdcaa); R.rays = 0.5; R.envGround.material.color.set(0x7c8a66); R.envI = 0.8; R.updateEnv(); scene.environmentIntensity = 0.8; R.r.toneMappingExposure = 0.9; R.saturation = 1.1; R.vig = 0.42;
  avance(0.1); await loadKit('nature'); avance(0.45); await new Promise((r) => setTimeout(r, 20));
  const W = construit(scene, R); avance(0.95); await new Promise((r) => setTimeout(r, 20));
  const q = (v) => { W.herbe.setQuality(v); for (const m of [W.herbe.tuft, W.herbe.flower]) m.geometry.instanceCount = Math.floor(m.geometry.instanceCount * 0.52); setFloraQuality(v); }; q(R.quality); R.onQuality = q;
  // la brume : épaisse au début, elle se lève à chaque lanterne rallumée (n : 0 à 6)
  let bn = -1; const brume = (n, dt = 0) => { bn = bn < 0 || !dt ? n : bn + (n - bn) * Math.min(1, dt * 0.5); U.uFogP.value.set(0.0037 - 0.00042 * bn, 0.011, 24 + bn * 5, 0.94); };
  const off = R.sunDir.clone().multiplyScalar(180), pas = S * 2 / 1536 * 6, f = new THREE.Vector3();
  const image = (dt, t, p, chats, joue = true) => {
    U.uTime.value = t; if (joue) U.uHero.value.set(p.x, p.y + 1.2, p.z); else U.uHero.value.copy(camera.position).setY(camera.position.y - 0.5);
    coupe(camera, U.uHero.value, (x, z, r) => joue && W.mur(x, z, r, Math.max(p.y, camera.position.y - 1.5)), dt, 1.5, 1.2);
    for (const a of W.anim) a(dt, t); f.set(Math.round(p.x / pas) * pas, Math.round(p.y / pas) * pas, Math.round(p.z / pas) * pas); sun.target.position.copy(f); sun.position.copy(f).add(off); W.herbe.update(camera, chats, p); updateFlora(camera);
  };
  return { scene, camera, R, W, cadre, image, brume, faible };
}
