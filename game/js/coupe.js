// Mur entre la caméra et le caneton : la caméra ne bouge pas, et tout ce qui est devant le caneton est coupé net
// (au lieu d’un trou en pointillé où l’on croit traverser le mur). Le sol, lui, reste entier.
// À importer avant la création des matériaux ; « coupe » s’appelle à chaque image, après avoir placé la caméra.
import * as THREE from 'three';
import { U } from './gfx/shared.js';

U.uCoupe = { value: 0 }; U.uCoupeK = { value: new THREE.Vector2(1.5, 1.05) }; // distance gardée devant le caneton, hauteur de uHero au-dessus de ses pieds
const SC = THREE.ShaderChunk;
if (!SC.fog_pars_fragment.includes('uCoupe')) {
  SC.fog_pars_fragment = SC.fog_pars_fragment.replace('uniform vec4 uFogP;', 'uniform vec4 uFogP; uniform float uCoupe; uniform vec2 uCoupeK;');
  SC.clipping_planes_fragment = SC.clipping_planes_fragment.replace('{ vec3 ab = uHero', '{ if (uCoupe > 0.) { vec2 q = uHero.xz - cameraPosition.xz; float l = length(q); if (vFogW.y > uHero.y - uCoupeK.y && dot(vFogW.xz - cameraPosition.xz, q / l) < (l - uCoupeK.x) * uCoupe) discard; }\n  vec3 ab = uHero');
}
// les personnages ne sont jamais coupés
export const entier = (root) => root.traverse((o) => { for (const m of [].concat(o.material || [])) { m.defines = { ...m.defines, NO_FADE: 1 }; m.needsUpdate = true; } });
let garde = 0;
// mur(x, z, r) : vrai s’il y a un mur à moins de r de ce point
export function coupe(camera, hero, mur, dt, k = 1, h = 1.05) { // k : taille du caneton, h : hauteur de hero au-dessus du sol
  U.uCoupeK.value.set(1.5 * k, h);
  const c = camera.position, dx = c.x - hero.x, dz = c.z - hero.z, l = Math.hypot(dx, dz); let b = false;
  if (l > 1.5 * k && hero.y > -500) for (let d = 1.5 * k; d <= l + 0.8 * k && !b; d += 0.7 * k) b = mur(hero.x + dx / l * d, hero.z + dz / l * d, 0.8 * k);
  garde = b ? 0.35 : garde - dt; const v = U.uCoupe; v.value = garde > 0 ? Math.min(1, v.value + dt * 9) : Math.max(0, v.value - dt * 9);
}
