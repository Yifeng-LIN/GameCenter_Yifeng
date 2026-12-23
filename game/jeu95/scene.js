// Lumière, ombres, brume et chargement du décor.
import * as THREE from 'three';
import { settings } from '../js/audio.js';
import { Duck, loadDuck } from '../js/duck.js';
import { Renderer } from '../js/render.js';
import { U } from '../js/gfx/shared.js';
import { coupe, entier } from '../js/coupe.js';
import { Grass } from '../js/gfx/land.js';
import { loadHabitants, setHabitantsQuality } from '../js/npc.js';
import { loadKit } from '../js/gfx/flora.js';
import '../js/gfx/town.js';
import { charge as donnees, construit } from './monde.js';

export const ECH = 0.6; // les canetons mesurent 1,75 m à l’échelle de la ville
export async function charge(canvas, avance = () => {}, E = null) {
  const scene = new THREE.Scene(); scene.fog = new THREE.Fog(0xc9dbe6, 140, 520);
  const camera = new THREE.PerspectiveCamera(52, innerWidth / innerHeight, 0.3, 2600), R = new Renderer(canvas, scene, camera);
  let puce = ''; try { const gl = R.r.getContext(), x = gl.getExtension('WEBGL_debug_renderer_info'); puce = x ? gl.getParameter(x.UNMASKED_RENDERER_WEBGL) : ''; } catch (e) { /* inconnue */ }
  R.setQuality(settings.quality || (/Intel/i.test(puce) && !/Arc/i.test(puce) ? 'medium' : 'high')); R.scale = 0.8; R.build();
  const cadre = { fov: 52 }, fit = () => { camera.aspect = innerWidth / innerHeight; camera.fov = cadre.fov + (camera.aspect < 1 ? 16 : 0); camera.updateProjectionMatrix(); }; addEventListener('resize', fit); fit();
  R.setSun(39, 228); scene.add(new THREE.HemisphereLight(0xdff0ff, 0x7d8a5c, 0.12));
  const sun = new THREE.DirectionalLight(0xffe6bd, 3.6), S = 44; sun.castShadow = true; sun.shadow.mapSize.set(1536, 1536); Object.assign(sun.shadow.camera, { left: -S, right: S, top: S, bottom: -S, near: 1, far: 300 }); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.06; sun.shadow.radius = 2; scene.add(sun, sun.target);
  const off = R.sunDir.clone().multiplyScalar(140), pas = S * 2 / 1536 * 6;
  U.uFogCol.value.set(0xa9c8e2); U.uFogSun.value.set(0xffdca6); U.uFogP.value.fromArray([0.00125, 0.0045, 70, 0.95]);
  R.rays = 0.35; R.envGround.material.color.set(0x868d72); R.envI = 0.95; R.updateEnv(); scene.environmentIntensity = 0.95; R.r.toneMappingExposure = 0.94; R.saturation = 1.06;
  let n = 0; const plus = () => avance(++n / 14), T = [loadKit('nature', '../vacances/loisirs', '../jeu95/karts', '../jeu95/voitures', '../jeu95/foire', '../jeu95/carrefour'), loadHabitants(), loadDuck()]; T.forEach((p) => p.then(plus));
  const [, , , D] = await Promise.all([...T, donnees(plus)]), pause = () => { plus(); return new Promise((r) => setTimeout(r, 0)); };
  const W = await construit(scene, R, D, pause, E); await pause();
  const grass = new Grass(scene); grass.use(W.sol);
  const q = (v) => { grass.setQuality(v); for (const m of [grass.tuft, grass.flower]) m.geometry.instanceCount = Math.floor(m.geometry.instanceCount * (v === 'high' ? 0.6 : 0.42)); grass.flower.geometry.instanceCount = Math.floor(grass.flower.geometry.instanceCount * 0.4); W.semis.k = { high: 1.05, medium: 0.7, low: 0.5 }[v]; setHabitantsQuality(v); R.demi = v !== 'high'; }; q(R.quality); R.onQuality = q;
  const caneton = (shell, beak, eye, feet, sole, name) => { const d = new Duck({ shell, beak, eye, feet, sole, name }); d.ring.visible = false; d.root.scale.setScalar(ECH); if (name === 'Bleuet') entier(d.root); scene.add(d.root); return d; };
  const ducks = [caneton(0x4fa9ea, 0xffb21a, 0xff7d1a, 0xffb21a, 0x2456c9, 'Bleuet'), caneton(0xffc92e, 0xf2571d, 0x7a5cff, 0xf2571d, 0x6a4be0, 'Citron'), caneton(0xef6f8e, 0xffc23d, 0x3fc7a0, 0xffc23d, 0xb23a63, 'Framboise'), caneton(0x57c08a, 0xff8a3d, 0xf04a5e, 0xff8a3d, 0x23734b, 'Menthe')];
  const f = new THREE.Vector3(), soleil = (p) => { f.set(Math.round(p.x / pas) * pas, Math.round(p.y / pas) * pas, Math.round(p.z / pas) * pas); sun.target.position.copy(f); sun.position.copy(f).add(off); };
  const fr = new THREE.Frustum(), pm = new THREE.Matrix4();
  const image = (dt, t, focus, libre = true) => { U.uTime.value = t; if (libre) U.uHero.value.copy(focus); else U.uHero.value.set(focus.x, -999, focus.z); coupe(camera, U.uHero.value, (x, z, r) => !W.enVol && !W.mur.passe(x, z, r), dt); for (const a of W.anim) a(dt, t); soleil(focus); grass.update(camera, ducks.slice(0, 2), focus); camera.updateMatrixWorld(); fr.setFromProjectionMatrix(pm.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)); W.maj(camera, fr); };
  return { scene, camera, R, W, sun, grass, ducks, bleuet: ducks[0], citron: ducks[1], image, cadre, fit };
}
