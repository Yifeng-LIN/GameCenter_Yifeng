// Réglages communs à TOUS les matériaux : heure, soleil, brume, transparence des obstacles devant le caneton.
// On remplace les morceaux de shader « fog » et « clipping » de Three.js : chaque matériau standard du jeu en profite.
import * as THREE from 'three';

export const U = {
  uTime: { value: 0 },
  uSunDir: { value: new THREE.Vector3(0.4, 0.7, 0.5) },
  uFogCol: { value: new THREE.Color(0xbfd8ea) },   // couleur de l’horizon
  uFogSun: { value: new THREE.Color(0xffe6b8) },   // brume dorée du côté du soleil
  uFogP: { value: new THREE.Vector4(0.0042, 0.03, 26, 1) }, // densité, baisse avec l’altitude, début, maximum
  uHero: { value: new THREE.Vector3(0, -999, 0) }, // ce que la caméra doit toujours voir
  uWind: { value: 1 },
  uCaust: { value: 0 },                            // lumière qui danse (sous l’eau)
};

const SC = THREE.ShaderChunk;
SC.fog_pars_vertex = '#ifdef USE_FOG\n varying vec3 vFogW;\n#endif';
SC.fog_vertex = '#ifdef USE_FOG\n vFogW = cameraPosition + (mvPosition.xyz * mat3(viewMatrix));\n#endif';
SC.fog_pars_fragment = `#ifdef USE_FOG
 varying vec3 vFogW;
 uniform vec3 fogColor; uniform float fogNear; uniform float fogFar;
 uniform vec3 uSunDir, uFogCol, uFogSun, uHero; uniform vec4 uFogP; uniform float uTime, uCaust;
 float ignoise(vec2 p){ return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }
 float caustic(vec2 p){ float t = uTime * .55; mat2 m = mat2(-.67,-.74,.74,-.67)*1.35; float v = 1.; vec2 q = p*.32;
   for(int i=0;i<3;i++){ q = m*q + vec2(t*.21,-t*.17); v = min(v, length(.5-fract(q))); } return pow(v*1.55, 5.)*7.; }
#endif`;
SC.fog_fragment = `#ifdef USE_FOG
 { vec3 V = vFogW - cameraPosition; float d = length(V); vec3 rd = V / d;
   #ifndef NO_CAUST
   if (uCaust > 0.) gl_FragColor.rgb *= 1. + uCaust * caustic(vFogW.xz + vFogW.y * .35) * smoothstep(90., 20., d);
   #endif
   float hf = exp(-max(vFogW.y, 0.) * uFogP.y);
   float f = (1. - exp(-max(0., d - uFogP.z) * uFogP.x * mix(.3, 1., hf))) * uFogP.w;
   float s = pow(max(dot(rd, uSunDir) * .5 + .5, 0.), 5.);
   gl_FragColor.rgb = mix(gl_FragColor.rgb, mix(uFogCol, uFogSun, s * .75), f); }
#endif`;
// Un arbre ou une maison entre la caméra et le caneton devient transparent (trame de points), au lieu de le cacher.
SC.clipping_planes_fragment += `
#if defined(USE_FOG) && !defined(NO_FADE)
 { vec3 ab = uHero - cameraPosition; float L = length(ab); ab /= L; vec3 ap = vFogW - cameraPosition; float t = dot(ap, ab);
   if (t > 0. && t < L - 1.6) { float R = mix(1.1, 2.7, t / L); if (smoothstep(R * .55, R, length(ap - ab * t)) * 1.02 < ignoise(gl_FragCoord.xy) + .02) discard; } }
#endif`;
THREE.Material.prototype.onBeforeCompile = function (sh) { Object.assign(sh.uniforms, U); };
// à appeler au début d’un onBeforeCompile personnalisé
export const share = (sh, extra) => { Object.assign(sh.uniforms, U, extra || {}); };

// Herbe et feuilles : l’ombre portée est lue une fois par sommet au lieu de cinq fois par pixel (même aspect sur des formes si fines).
export function ombreSommet(sh) {
  const T = '#if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0\n';
  sh.vertexShader = T + 'uniform highp sampler2DShadow directionalShadowMap[ NUM_DIR_LIGHT_SHADOWS ]; varying float vOmb;\n#endif\n' + sh.vertexShader.replace('#include <shadowmap_vertex>', '#include <shadowmap_vertex>\n' + T + ` { vec3 q = vDirectionalShadowCoord[0].xyz; q.z += directionalLightShadows[0].shadowBias; vec2 a = abs(q.xy - .5); vOmb = max(a.x, a.y) > .499 || q.z > 1. ? 1. : texture(directionalShadowMap[0], q); }\n#endif`);
  sh.fragmentShader = T + 'varying float vOmb;\n#endif\n' + sh.fragmentShader.replace('#include <lights_fragment_begin>', SC.lights_fragment_begin.replace(/getShadow\( directionalShadowMap\[ i \][^;]*?vDirectionalShadowCoord\[ i \] \)/, 'vOmb'));
}

// ---------- chargement des textures ----------
const L = new THREE.TextureLoader();
const cache = new Map();
export const BASE = new URL('../../assets/monde/', import.meta.url).href;
export function tex(name, { srgb = true, rep = 1, wrap = true } = {}) {
  const k = name + '|' + rep;
  if (cache.has(k)) return cache.get(k);
  const t = L.load(BASE + name + '.webp');
  if (wrap) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(rep, rep); t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  cache.set(k, t); return t;
}
export const matTex = (name, rep = 1, normalScale = 1) => ({ map: tex(name + '_c', { rep }), normalMap: tex(name + '_n', { rep, srgb: false }), normalScale: new THREE.Vector2(normalScale, normalScale) });

// ---------- bruit ----------
export function rng(seed) { let s = seed | 0; return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const h2 = (x, y) => { let n = Math.imul(x, 374761393) + Math.imul(y, 668265263); n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
export function noise(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi;
  const u = fx * fx * fx * (fx * (fx * 6 - 15) + 10), v = fy * fy * fy * (fy * (fy * 6 - 15) + 10);
  const a = h2(xi, yi), b = h2(xi + 1, yi), c = h2(xi, yi + 1), d = h2(xi + 1, yi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
export function fbm(x, y, o = 4) { let a = 0.5, s = 0, n = 0; for (let i = 0; i < o; i++) { s += a * noise(x, y); n += a; a *= 0.5; const t = x * 1.6 - y * 1.2 + 17.3; y = x * 1.2 + y * 1.6 + 9.1; x = t; } return s / n; }
export function ridge(x, y, o = 5) { let a = 0.5, s = 0, n = 0, w = 1; for (let i = 0; i < o; i++) { let r = 1 - Math.abs(noise(x, y) * 2 - 1); r = r * r * w; w = Math.min(1, r * 1.6); s += a * r; n += a; a *= 0.5; const t = x * 1.6 - y * 1.2 + 5.3; y = x * 1.2 + y * 1.6 + 3.7; x = t; } return s / n; }
export const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export const lerp = (a, b, t) => a + (b - a) * t;
