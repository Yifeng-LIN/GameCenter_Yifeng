// Lumière, ombres, brume et chargement du quartier.
import * as THREE from 'three';
import { settings } from '../js/audio.js';
import { Duck, loadDuck } from '../js/duck.js';
import { Renderer } from '../js/render.js';
import { U } from '../js/gfx/shared.js';
import { coupe, entier } from '../js/coupe.js';
import { Grass } from '../js/gfx/land.js';
import { loadHabitants, setHabitantsQuality } from '../js/npc.js';
import { loadKit, updateFlora, setFloraQuality } from '../js/gfx/flora.js';
import { jourP } from '../vacances/effets.js';
import { construit } from './monde.js';

export const ECH = 0.6; // le caneton mesure 1,75 m à l’échelle de la ville
export async function charge(canvas, avance = () => {}) {
  const scene = new THREE.Scene(); scene.fog = new THREE.Fog(0xc9dbe6, 140, 520);
  const camera = new THREE.PerspectiveCamera(52, innerWidth / innerHeight, 0.4, 5200), R = new Renderer(canvas, scene, camera);
  let puce = ''; try { const gl = R.r.getContext(), x = gl.getExtension('WEBGL_debug_renderer_info'); puce = x ? gl.getParameter(x.UNMASKED_RENDERER_WEBGL) : ''; } catch (e) { /* inconnue */ }
  R.setQuality(settings.quality || (/Intel/i.test(puce) && !/Arc/i.test(puce) ? 'medium' : 'high')); R.scale = 0.8; R.build(); // l’image s’affine ensuite toute seule si l’ordinateur suit
  const cadre = { fov: 52 }, fit = () => { camera.aspect = innerWidth / innerHeight; camera.fov = cadre.fov + (camera.aspect < 1 ? 16 : 0); camera.updateProjectionMatrix(); }; addEventListener('resize', fit); fit();
  const hemi = new THREE.HemisphereLight(0xdff0ff, 0x7d8a5c, 0.12); scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xffe6bd, 3.6), S = 44; sun.castShadow = true; sun.shadow.mapSize.set(1536, 1536); Object.assign(sun.shadow.camera, { left: -S, right: S, top: S, bottom: -S, near: 1, far: 420 }); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.06; sun.shadow.radius = 2; scene.add(sun, sun.target);
  const off = new THREE.Vector3(), pas = S * 2 / 1536 * 6; R.saturation = 1.08;
  const JOUR = R.skyU.tSky.value, CIELS = {};
  const ciel = (nom, haut, bas, etoiles) => { if (CIELS[nom]) return CIELS[nom]; const im = JOUR.image, c = document.createElement('canvas'), w = c.width = 1024, h = c.height = 520, g = c.getContext('2d'); g.drawImage(im, 0, 0, w, h); g.globalCompositeOperation = 'multiply'; let d = g.createLinearGradient(0, 0, 0, h); d.addColorStop(0, haut); d.addColorStop(0.72, bas); d.addColorStop(1, bas); g.fillStyle = d; g.fillRect(0, 0, w, h); g.globalCompositeOperation = 'lighter';
    if (etoiles) for (let i = 0; i < 420; i++) { g.fillStyle = `rgba(225,235,255,${0.5 + Math.random() * 0.5})`; g.beginPath(); g.arc(Math.random() * w, Math.random() ** 1.4 * h * 0.86, 0.5 + Math.random() ** 3 * 1.2, 0, 7); g.fill(); } else { d = g.createLinearGradient(0, h * 0.4, 0, h); d.addColorStop(0, 'rgba(0,0,0,0)'); d.addColorStop(1, 'rgba(120,46,10,.75)'); g.fillStyle = d; g.fillRect(0, 0, w, h); }
    const t = new THREE.CanvasTexture(c); for (const k of ['wrapS', 'wrapT', 'minFilter', 'magFilter', 'colorSpace', 'flipY', 'anisotropy', 'generateMipmaps']) t[k] = JOUR[k]; return CIELS[nom] = t; };
  const AMB = {
    jour: { soleil: [47, 205], c: 0xffe6bd, i: 3.6, h: [0xdff0ff, 0x7d8a5c, 0.12], f: 0xa9c8e2, fs: 0xffdca6, p: [0.00042, 0.0035, 110, 0.92], env: 0.95, exp: 0.94, rayons: 0.35, sol: 0x868d72, halo: 1, gain: 1, nuit: 0 },
    soir: { soleil: [20, 262], c: 0xffa862, i: 4.4, h: [0xffd9c4, 0x9a7a5c, 0.6], f: 0xe3a68c, fs: 0xffa04e, p: [0.0005, 0.0035, 110, 0.92], env: 0.95, exp: 1, rayons: 0.7, sol: 0x9a7a62, halo: 1.1, gain: 1, ciel: ['soir', '#9d9ad8', '#ffb48c', false], nuit: 0.55 },
    nuit: { soleil: [46, 168], c: 0xa9c2ff, i: 1.9, h: [0x8fadff, 0x34436a, 1], f: 0x1d3158, fs: 0x35528c, p: [0.0008, 0.0035, 70, 0.95], env: 1.4, exp: 1.12, rayons: 0.1, sol: 0x33425e, halo: 0.34, gain: 1, ciel: ['nuit', '#101a44', '#2a4680', true], nuit: 1 },
  };
  let actuelle = '', W = null; const ambiance = (nom = 'jour') => { if (nom === actuelle) return; actuelle = nom; const a = AMB[nom]; R.setSun(...a.soleil); off.copy(R.sunDir).multiplyScalar(190); sun.color.set(a.c); sun.intensity = a.i; hemi.color.set(a.h[0]); hemi.groundColor.set(a.h[1]); hemi.intensity = a.h[2]; U.uFogCol.value.set(a.f); U.uFogSun.value.set(a.fs); U.uFogP.value.fromArray(a.p); R.skyU.tSky.value = a.ciel ? ciel(...a.ciel) : JOUR; R.skyU.uGain.value = a.gain; R.skyU.uHaze.value = a.halo; R.envGround.material.color.set(a.sol); R.envI = a.env; R.updateEnv(); scene.environmentIntensity = a.env; R.r.toneMappingExposure = a.exp; R.rays = a.rayons; jourP.value = nom === 'nuit' ? 0.6 : 1; W?.nuit(a.nuit); };
  let n = 0; const plus = () => avance(++n / 13), T = [loadKit('nature', 'ville', '../vacances/loisirs', '../jeu95/voitures'), loadHabitants(), loadDuck(), fetch('data/quartier.json').then((r) => { if (!r.ok) throw new Error('quartier'); return r.json(); })]; T.forEach((p) => p.then(plus));
  const [, , , D] = await Promise.all(T); const pause = () => { plus(); return new Promise((r) => setTimeout(r, 0)); }; W = await construit(scene, R, D, pause); ambiance('jour');
  const grass = new Grass(scene); grass.use(W.land); const q = (v) => { grass.setQuality(v); for (const m of [grass.tuft, grass.flower]) m.geometry.instanceCount = Math.floor(m.geometry.instanceCount * (v === 'high' ? 0.6 : 0.42)); setFloraQuality(v); setHabitantsQuality(v); }; q(R.quality); R.onQuality = q;
  const caneton = (shell, beak, eye, feet, sole, name) => { const d = new Duck({ shell, beak, eye, feet, sole, name }); d.ring.visible = false; d.root.scale.setScalar(ECH); entier(d.root); scene.add(d.root); return d; };
  const bleuet = caneton(0x4fa9ea, 0xffb21a, 0xff7d1a, 0xffb21a, 0x2456c9, 'Bleuet'), citron = caneton(0xffc92e, 0xf2571d, 0x7a5cff, 0xf2571d, 0x6a4be0, 'Citron');
  const f = new THREE.Vector3(), soleil = (p) => { f.set(Math.round(p.x / pas) * pas, 0, Math.round(p.z / pas) * pas); sun.target.position.copy(f); sun.position.copy(f).add(off); };
  const image = (dt, t, focus, libre = true) => { U.uTime.value = t; if (libre) U.uHero.value.copy(focus); else U.uHero.value.set(focus.x, -999, focus.z); coupe(camera, U.uHero.value, (x, z, r) => libre && W.murs2(x, z, r), dt, ECH, -0.2); W.trafic.maj(dt, focus); for (const a of W.anim) a(dt, t); soleil(focus); grass.update(camera, [bleuet, citron], focus); updateFlora(camera); };
  return { ambiance, get moment() { return actuelle; }, scene, camera, R, W, sun, grass, bleuet, citron, image, cadre, fit };
}
