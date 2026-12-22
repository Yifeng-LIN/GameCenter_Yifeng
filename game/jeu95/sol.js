// Le sol du 95 : relief mesuré par l’IGN (un point tous les 2,5 m), rues, trottoirs, allées et jardins.
// Le terrain est découpé en carrés de 256 unités, dessinés plus ou moins finement selon la distance.
import * as THREE from 'three';
import { share, tex, rng } from '../js/gfx/shared.js';

const ici = (f) => new URL('./data/' + f, import.meta.url).href;
export const image = (f) => new Promise((ok, non) => { const i = new Image(); i.crossOrigin = 'anonymous'; i.onload = () => ok(i); i.onerror = non; i.src = ici(f); });
const pixels = (i) => { const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const g = c.getContext('2d', { willReadFrequently: true, colorSpace: 'srgb' }); g.drawImage(i, 0, 0); return g.getImageData(0, 0, i.width, i.height).data; };
export const CARRE = 256;

export class Sol {
  constructor(scene, D, relief, sol, teinte, R) {
    const [n, m] = D.n, pas = this.pas = D.pas; this.n = n; this.m = m; this.x0 = -(n - 1) * pas / 2; this.z0 = -(m - 1) * pas / 2; this.lx = -this.x0; this.lz = -this.z0;
    // altitudes : différences d’un point au suivant, sur 16 bits
    const p = pixels(relief), H = this.H = new Float32Array(n * m); let g = 0;
    for (let j = 0; j < m; j++) { let v = 0; for (let i = 0; i < n; i++) { const k = (j * n + i) * 4, z = p[k] << 8 | p[k + 1], d = z & 1 ? -(z + 1) / 2 : z / 2; if (i) v += d; else { g += d; v = g; } H[j * n + i] = v / 50; } }
    // distances signées : rue, allée, chemin (en unités du jeu)
    const s = pixels(sol); this.sw = sol.width; this.sh = sol.height; const D3 = this.D3 = [0, 1, 2].map((c) => { const a = new Uint8Array(this.sw * this.sh); for (let i = 0; i < a.length; i++) a[i] = s[i * 4 + c]; return a; });
    this.S = D.s; void D3;
    const mk = (im, srgb) => { const t = new THREE.Texture(im); t.flipY = false; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 4; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t; };
    this.tSol = mk(sol, false); this.tTeinte = mk(teinte, true);
    this.tH = new THREE.DataTexture(H, n, m, THREE.RedFormat, THREE.FloatType); this.tH.minFilter = this.tH.magFilter = THREE.NearestFilter; this.tH.needsUpdate = true;
    this.champ(pixels(teinte), teinte.width, teinte.height);
    this.dalles(scene); void R;
  }
  at(x, z) {
    const n = this.n, m = this.m; let u = (x - this.x0) / this.pas, v = (z - this.z0) / this.pas; u = Math.min(n - 1.001, Math.max(0, u)); v = Math.min(m - 1.001, Math.max(0, v));
    const i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, k = j * n + i, H = this.H; // mêmes triangles que le dessin : rien ne flotte
    return a + b <= 1 ? H[k] + (H[k + 1] - H[k]) * a + (H[k + n] - H[k]) * b : H[k + n + 1] + (H[k + n] - H[k + n + 1]) * (1 - a) + (H[k + 1] - H[k + n + 1]) * (1 - b);
  }
  // distance (unités) au bord de la rue (0), des allées (1) ou des chemins (2) ; négative dedans, limitée à ±10
  bord(c, x, z) {
    const w = this.sw, h = this.sh; let u = (x + this.lx) / this.S - 0.5, v = (z + this.lz) / this.S - 0.5; u = Math.min(w - 1.001, Math.max(0, u)); v = Math.min(h - 1.001, Math.max(0, v)); const i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, k = j * w + i, F = this.D3[c];
    return ((F[k] * (1 - a) + F[k + 1] * a) * (1 - b) + (F[k + w] * (1 - a) + F[k + w + 1] * a) * b - 128) / 20 * this.S;
  }
  dur(x, z) { return Math.min(this.bord(0, x, z), this.bord(1, x, z), this.bord(2, x, z)); }
  // champ de l’herbe et de l’eau (carré, comme le demande le moteur)
  champ(t, tw, th) {
    const { n, m, H, pas } = this, N = Math.max(n, m), F = new Uint16Array(N * N * 4), C = new Uint8Array(N * N * 4), h16 = THREE.DataUtils.toHalfFloat; this.N = N;
    for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) {
      const k = j * N + i, x = this.x0 + i * pas, z = this.z0 + j * pas, q = (Math.min(th - 1, Math.round((z + this.lz) / this.S)) * tw + Math.min(tw - 1, Math.round((x + this.lx) / this.S))) * 4, r = t[q], g = t[q + 1], b = t[q + 2];
      const vert = (2 * g - r - b) / 255; const d = Math.min(this.bord(0, x, z) - 2.7, this.bord(1, x, z) - 0.3, this.bord(2, x, z) - 0.25);
      F[k * 4] = h16(H[j * n + i]); F[k * 4 + 1] = h16(Math.min(d, (vert - 0.035) * 26)); F[k * 4 + 2] = h16(Math.max(0, Math.sin(x * 0.021) * Math.sin(z * 0.017 + x * 0.006)) * 0.6 + 0.04);
      C[k * 4] = Math.min(255, r * 0.62 + 6); C[k * 4 + 1] = Math.min(255, g * 0.86 + 4); C[k * 4 + 2] = b * 0.34; C[k * 4 + 3] = 255;
    }
    const mk = (d, ty, cs) => { const x = new THREE.DataTexture(d, N, N, THREE.RGBAFormat, ty); x.minFilter = x.magFilter = THREE.LinearFilter; if (cs) x.colorSpace = cs; x.needsUpdate = true; return x; };
    this.tField = mk(F, THREE.HalfFloatType); this.tColor = mk(C, THREE.UnsignedByteType, THREE.SRGBColorSpace); this.tall = 0.62;
    this.uField = { tField: { value: this.tField }, tLand: { value: this.tColor }, uBox: { value: new THREE.Vector4(this.x0 - pas / 2, this.z0 - pas / 2, 1 / (N * pas), 0) } };
  }
  dalles(scene) {
    // bruit tout prêt dans une petite image : bien moins de calcul que des formules pour chaque point
    const bd = new Uint8Array(128 * 128 * 4), al = rng(12); for (let i = 0; i < bd.length; i++) bd[i] = al() * 255; const tN = new THREE.DataTexture(bd, 128, 128); tN.wrapS = tN.wrapT = THREE.RepeatWrapping; tN.minFilter = THREE.LinearMipmapLinearFilter; tN.magFilter = THREE.LinearFilter; tN.generateMipmaps = true; tN.needsUpdate = true;
    const { n, m, pas } = this, U2 = { tN: { value: tN }, tH: { value: this.tH }, tSol: { value: this.tSol }, tTe: { value: this.tTeinte }, tG: { value: tex('herbe_c') }, tS: { value: tex('sable_c') }, tF: { value: tex('sousbois_c') }, uT: { value: new THREE.Vector4(this.x0, this.z0, 1 / pas, 0) }, uL: { value: new THREE.Vector4(this.lx, this.lz, 1 / (this.sw * this.S), 1 / (this.sh * this.S)) } };
    const mat = this.mat = new THREE.MeshLambertMaterial(); mat.defines = { NO_FADE: 1 };
    mat.onBeforeCompile = (sh) => {
      share(sh, U2);
      sh.vertexShader = `uniform highp sampler2D tH; uniform vec4 uT; varying vec2 vS;
        float alt(ivec2 p){ return texelFetch(tH, clamp(p, ivec2(0), ivec2(${n - 1}, ${m - 1})), 0).r; }\n` + sh.vertexShader
        .replace('#include <beginnormal_vertex>', `vec3 wq = (modelMatrix * vec4(position.x, 0., position.z, 1.)).xyz; ivec2 ip = ivec2(floor((wq.xz - uT.xy) * uT.z + .5)); int e = int(modelMatrix[1][1] + .5);
          vec3 objectNormal = normalize(vec3(alt(ip - ivec2(1, 0)) - alt(ip + ivec2(1, 0)), ${(2 * pas).toFixed(1)}, alt(ip - ivec2(0, 1)) - alt(ip + ivec2(0, 1))));`)
        .replace('#include <begin_vertex>', 'vec3 transformed = vec3(position.x, alt(ip) + position.y, position.z); vS = wq.xz;');
      sh.fragmentShader = `varying vec2 vS; uniform sampler2D tSol, tTe, tG, tS, tF; uniform vec4 uL;
uniform sampler2D tN;\n` + sh.fragmentShader
        .replace('#include <color_fragment>', `
          vec2 uvs = (vS + uL.xy) * uL.zw; vec3 d3 = (texture2D(tSol, uvs).rgb * 255. - 128.) * ${(this.S / 20).toFixed(4)}; vec3 te = texture2D(tTe, uvs).rgb;
          float dist = length(vFogW - cameraPosition), loin = smoothstep(30., 150., dist), aa = max(.03, dist * .0016); float b1 = texture2D(tN, vS * .0027).r, b2 = texture2D(tN, vS * .018).g, b3 = texture2D(tN, vS * .00047).b; vec2 gx = dFdx(vS), gy = dFdy(vS); float nu = min(d3.r, d3.g); bool jardin = nu > -.1;
          vec3 gr = vec3(.5), sa = vec3(.6); if (jardin && loin < .99) { gr = textureGrad(tG, vS * .23, gx * .23, gy * .23).rgb; sa = textureGrad(tS, vS * .19, gx * .19, gy * .19).rgb; }
          // jardins et prairies : la couleur vient de la vue du ciel, le grain des photos de matière
          float vert = clamp((te.g * 2. - te.r - te.b) * 9. + .15, 0., 1.); vec3 herbe = mix(te * vec3(.62, .95, .32), vec3(.085, .19, .032), .35) * mix(gr * 1.9, vec3(1.), loin * .7), terre = te * vec3(1.02, .92, .76) * mix(sa * 1.5, vec3(1.), loin * .6);
          vec3 col = mix(terre, herbe, vert);
          // sous-bois : feuilles mortes là où la vue du ciel est très sombre
          float som = smoothstep(.13, .05, te.g) * smoothstep(3., 7., min(d3.r, min(d3.g, d3.b))); if (som > .01) col = mix(col, textureGrad(tF, vS * .11, gx * .11, gy * .11).rgb * vec3(.42, .40, .24), som * .75);
          // chemins de gravier
          float che = smoothstep(aa, -aa, d3.b + (b1 - .5) * .5); col = mix(col, vec3(.50, .41, .285) * (.72 + sa * .75) * (.9 + .2 * b1), che);
          // trottoir, bordure de pierre, caniveau, chaussée
          float tr = smoothstep(2.65 + aa, 2.65 - aa, d3.r) * step(0., 1.); vec3 ct = mix(vec3(.235, .222, .208), vec3(.29, .27, .245), b3) * (.86 + .2 * b2) ; col = mix(col, ct, tr * (1. - che * .0));
          vec3 ca = vec3(.150, .146, .140) * (.9 + .08 * b2 + .18 * b3); float al = smoothstep(aa, -aa, d3.g); col = mix(col, ca, al);
          float bo = smoothstep(.32 + aa, .32 - aa, d3.r) * (1. - al); col = mix(col, vec3(.40, .385, .36) * (.9 + .15 * b2), bo);
          float ch = smoothstep(aa, -aa, d3.r); float gr2 = ch > 0. && loin < .99 ? mix(textureGrad(tS, vS * .6, gx * .6, gy * .6).g * 1.7, 1., loin) : 1.; vec3 cr = vec3(.100, .098, .096) * (.82 + .1 * b2 + .3 * b3) * (.7 + .3 * gr2); cr *= 1. + .28 * smoothstep(1.4, .2, abs(d3.r + 2.6)); cr = mix(cr, vec3(.036), smoothstep(.035, .0, abs(b3 - .5)) * .5 * (1. - loin)); cr = mix(cr, vec3(.20, .195, .19), smoothstep(-.42 - aa, -.42 + aa, d3.r)); col = mix(col, cr, ch);
          diffuseColor.rgb = col;`);
    };
    // trois finesses de grille partagées par tous les carrés, avec une jupe pour cacher les raccords
    const nc = CARRE / pas, G = this.grilles = [1, 2, 4, 8].map((e) => { const q = nc / e, P = [], I = []; for (let j = 0; j <= q; j++) for (let i = 0; i <= q; i++) P.push(i * e * pas, 0, j * e * pas);
      const w = q + 1; for (let j = 0; j < q; j++) for (let i = 0; i < q; i++) { const a = j * w + i; I.push(a, a + w, a + 1, a + 1, a + w, a + w + 1); }
      const jupe = (L) => { const b = P.length / 3; for (const k of L) P.push(P[k * 3], -1.2 * e, P[k * 3 + 2]); for (let i = 0; i < L.length - 1; i++) I.push(L[i], b + i, L[i + 1], L[i + 1], b + i, b + i + 1); };
      const R = [...Array(w).keys()]; jupe(R); jupe(R.map((i) => q * w + i).reverse()); jupe(R.map((i) => i * w).reverse()); jupe(R.map((i) => i * w + q));
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(new Float32Array(P.length).map((_, i) => (i % 3 === 1 ? 1 : 0)), 3)); g.setIndex(I); return g; });
    this.group = new THREE.Group(); this.group.name = 'sol'; scene.add(this.group); this.C = [];
    for (let j = 0; j < Math.ceil((m - 1) / nc); j++) for (let i = 0; i < Math.ceil((n - 1) / nc); i++) {
      let lo = 1e9, hi = -1e9; for (let b = 0; b <= nc; b += 4) for (let a = 0; a <= nc; a += 4) { const h = this.H[Math.min(m - 1, j * nc + b) * n + Math.min(n - 1, i * nc + a)]; lo = Math.min(lo, h); hi = Math.max(hi, h); }
      const o = new THREE.Mesh(G[2], mat); o.userData.seul = true; o.position.set(this.x0 + i * CARRE, 0, this.z0 + j * CARRE); o.receiveShadow = true; o.renderOrder = 1; const sp = new THREE.Sphere(new THREE.Vector3(CARRE / 2, (lo + hi) / 2, CARRE / 2), Math.hypot(CARRE * 0.71, (hi - lo) / 2 + 8)); o.frustumCulled = false; this.group.add(o); this.C.push({ o, sp: sp.clone().translate(o.position), e: 2 });
    }
  }
  maj(cam, fr) { for (const c of this.C) { const v = c.o.visible = fr.intersectsSphere(c.sp); if (!v) continue; const d = Math.max(Math.abs(c.sp.center.x - cam.position.x), Math.abs(c.sp.center.z - cam.position.z)) - CARRE / 2, e = d < 60 ? 0 : d < 330 ? 1 : d < 900 ? 2 : 3; if (e !== c.e) { c.e = e; c.o.geometry = this.grilles[e]; } } }
}
