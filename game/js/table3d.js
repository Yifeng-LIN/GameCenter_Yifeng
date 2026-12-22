// La table 3D des énigmes. Les énigmes dessinent comme sur une feuille (rectangles, ronds, traits, emoji…),
// et cette classe en fait de vrais objets posés sur une table : épaisseur, bords arrondis, lumière et ombres.
// Le plan de la table (z = 0) tombe exactement sur le dessin d’origine, donc les textes restent nets et bien placés.
import * as THREE from 'three';
import { BASE } from './gfx/shared.js';

const W = 560, H = 360, MAX = 2600, DIST = 900;
const SOFT = 0.24; // en dessous de cette opacité, c’est un simple voile : on le peint à plat

// ---------- une pièce arrondie, de n’importe quelle taille (étirée dans le shader sans déformer ses coins) ----------
function pieceGeometry() {
  const N = 6, dirs = [], prof = [[0, 0], [0, 1], [0.13, 1], [0.38, 1], [0.7, 1], [1, 1]]; // [angle du biseau, 0 = pied / 1 = haut]
  for (const [cx, cy, a0] of [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]]) for (let i = 0; i <= N; i++) { const a = (a0 + i / N) * Math.PI / 2; dirs.push([cx, cy, Math.cos(a), Math.sin(a)]); }
  const pos = [], dir = [], idx = [], n = dirs.length;
  prof.forEach(([p, up]) => dirs.forEach((d) => { pos.push(d[0], d[1], up); dir.push(d[2], d[3], p * Math.PI / 2); }));
  for (let r = 0; r < prof.length - 1; r++) for (let i = 0; i < n; i++) { const a = r * n + i, b = r * n + (i + 1) % n; idx.push(a, b, a + n, b, b + n, a + n); }
  const c = pos.length / 3; pos.push(0, 0, 1); dir.push(0, 0, Math.PI / 2); const top = (prof.length - 1) * n;
  for (let i = 0; i < n; i++) idx.push(top + i, top + (i + 1) % n, c);
  const g = new THREE.InstancedBufferGeometry(); g.setIndex(idx);
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(dir, 3));
  for (const k of ['iPos', 'iSize', 'iCol', 'iMore']) g.setAttribute(k, new THREE.InstancedBufferAttribute(new Float32Array(MAX * 4), 4).setUsage(THREE.DynamicDrawUsage));
  g.instanceCount = 0; return g;
}
const PIECE_V = `attribute vec4 iPos, iSize, iCol, iMore; varying vec4 vCol;
 void piece(out vec3 p, out vec3 n) { // iPos = x, y, z, angle ; iSize = largeur, hauteur, épaisseur, rayon ; iMore = biseau, étirement vertical, brillance
  float r = iSize.w, b = iMore.x, a = normal.z; vec2 d = normal.xy;
  if (position.x == 0.) { p = vec3(0., 0., iSize.z); n = vec3(0., 0., 1.); }
  else { p = vec3(position.xy * (iSize.xy * .5 - r) + d * (r - b * (1. - cos(a))), position.z * (iSize.z - b + b * sin(a))); n = vec3(d * cos(a), sin(a)); }
  p.y *= iMore.y; n.y /= iMore.y; n = normalize(n);
  float c = cos(iPos.w), s = sin(iPos.w); mat2 R = mat2(c, s, -s, c); p.xy = R * p.xy; n.xy = R * n.xy; p += iPos.xyz; }
`;
const patchPiece = (m, depth) => {
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = PIECE_V + sh.vertexShader;
    if (depth) { sh.vertexShader = sh.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed, nn; piece(transformed, nn);'); return; }
    sh.vertexShader = sh.vertexShader.replace('#include <beginnormal_vertex>', 'vec3 pp, objectNormal; piece(pp, objectNormal); vCol = vec4(iCol.rgb, iMore.z);').replace('#include <begin_vertex>', 'vec3 transformed = pp;');
    sh.fragmentShader = 'varying vec4 vCol;\n' + sh.fragmentShader.replace('#include <color_fragment>', 'diffuseColor.rgb *= vCol.rgb;').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += vCol.rgb * vCol.a;');
  };
  m.customProgramCacheKey = () => 'piece' + (depth ? 'd' : ''); return m;
};

// ---------- images en relief : un emoji ou un jouet cuit d’avance devient un objet bombé ----------
const RES = 40, reliefs = new Map();
let jouets = null; // atlas des jouets photographiés sur les modèles 3D du jeu (tools/monde/README.md)
export async function loadJouets() {
  try {
    const J = await (await fetch(`${BASE}jouets.json`)).json(), im = new Image(); im.src = `${BASE}jouets.webp`; await im.decode(); jouets = { ...J, im }; reliefs.clear();
  } catch (e) { console.warn('jouets', e); }
}
function reliefFor(e, small) {
  const key = e + (small ? '-' : ''); if (reliefs.has(key)) return reliefs.get(key);
  const S = small ? 64 : 160, c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d', { willReadFrequently: true });
  const k = jouets && jouets.map[e.replace(/\uFE0F/g, '')];
  if (k !== undefined && k !== null) { const s = jouets.size, i = jouets.names.indexOf(k); x.drawImage(jouets.im, i % jouets.cols * s, Math.floor(i / jouets.cols) * s, s, s, 0, 0, S, S); }
  else { x.font = `${S * 0.74}px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif`; x.textAlign = 'center'; x.textBaseline = 'alphabetic'; const m = x.measureText(e); x.fillStyle = '#334'; const f = Math.min(1, S * 0.96 / Math.max(1, m.width)); x.translate(S / 2, S / 2); x.scale(f, f); x.fillText(e, 0, (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2); }
  // distance au bord → hauteur du bombé
  const N = small ? 14 : RES, d = x.getImageData(0, 0, S, S).data, al = new Float32Array((N + 1) * (N + 1)), at = (i, j) => (i < 0 || j < 0 || i > N || j > N ? 0 : al[j * (N + 1) + i]);
  for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) { const q = (Math.min(S - 1, Math.round(j / N * S)) * S + Math.min(S - 1, Math.round(i / N * S))) * 4 + 3; al[j * (N + 1) + i] = d[q] / 255; }
  const R = 5 * N / RES + 0.5, ht = new Float32Array(al.length), ir = Math.ceil(R);
  for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) { if (at(i, j) < 0.35) continue; let m = R; for (let b = -ir; b <= ir; b++) for (let a = -ir; a <= ir; a++) if (at(i + a, j + b) < 0.35) m = Math.min(m, Math.hypot(a, b)); const u = 1 - m / R; ht[j * (N + 1) + i] = Math.sqrt(1 - u * u); }
  const pos = [], uv = [], idx = [];
  for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) { let s = 0, n = 0; for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { const ii = i + a, jj = j + b; if (ii >= 0 && jj >= 0 && ii <= N && jj <= N) { s += ht[jj * (N + 1) + ii]; n++; } } pos.push(i / N - 0.5, 0.5 - j / N, s / n * 0.16); uv.push(i / N, 1 - j / N); }
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { let any = 0; for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1], [-1, 0], [0, -1], [2, 0], [0, 2]]) any = Math.max(any, at(i + a, j + b)); if (any < 0.05) continue; const a = j * (N + 1) + i, b = a + N + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  const r = { g, t, toy: k !== undefined && k !== null }; reliefs.set(key, r); return r;
}

const col = new THREE.Color(), probe = document.createElement('canvas').getContext('2d'), colors = new Map();
function parse(s) { // couleur CSS → [r, v, b, opacité]
  if (typeof s !== 'string') return [1, 1, 1, 1];
  let c = colors.get(s); if (c) return c;
  probe.fillStyle = '#000'; probe.fillStyle = s; const v = probe.fillStyle;
  if (v[0] === '#') c = [1, 3, 5].map((i) => parseInt(v.slice(i, i + 2), 16) / 255).concat(1); else { const m = v.match(/[\d.]+/g).map(Number); c = [m[0] / 255, m[1] / 255, m[2] / 255, m[3]]; }
  if (colors.size > 4000) colors.clear(); colors.set(s, c); return c;
}
const PICTO = /^(?:(?![\u2190-\u21FF\u2700-\u27BF#*0-9])\p{Extended_Pictographic}[\uFE0F\u200D]*\s*)+$/u, SEG = new Intl.Segmenter('fr', { granularity: 'grapheme' });
const ATT = ['iPos', 'iSize', 'iCol', 'iMore'];

export class Table3D {
  constructor() {
    const R = this.R = new THREE.WebGLRenderer({ antialias: true, alpha: false, preserveDrawingBuffer: true });
    R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFShadowMap; R.toneMapping = THREE.NeutralToneMapping; R.toneMappingExposure = 1.12;
    const sc = this.scene = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera();
    // lumière douce de chambre : grandes fenêtres floues qui se reflètent sur les pièces
    const env = new THREE.Scene(), box = (x, y, z, w, h, c, k) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); env.add(m); };
    env.background = new THREE.Color(0x8d99ab); box(-5, 6, 6, 6, 4, 0xfff2dc, 9); box(6, 3, 5, 3, 5, 0xd6e8ff, 4); box(0, -6, 3, 10, 3, 0xffe0c0, 0.7);
    const P = new THREE.PMREMGenerator(R); sc.environment = P.fromScene(env, 0.03).texture; sc.environmentIntensity = 0.8; P.dispose();
    const sun = new THREE.DirectionalLight(0xfff1dc, 2.5); sun.position.set(-260, 330, 520); sun.castShadow = true;
    Object.assign(sun.shadow.camera, { left: -360, right: 360, top: 260, bottom: -260, near: 100, far: 1300 }); sun.shadow.mapSize.set(1536, 1536); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.6; sun.shadow.radius = 5; sc.add(sun, sun.target);
    // le plateau
    const bt = this.boardC = document.createElement('canvas'); bt.width = 280; bt.height = 180; this.boardT = new THREE.CanvasTexture(bt); this.boardT.colorSpace = THREE.SRGBColorSpace;
    const wood = new THREE.TextureLoader().load(`${BASE}bois_n.webp`, (t) => { this.board.material.normalMap = t; this.board.material.needsUpdate = true; this.key = ''; }); wood.wrapS = wood.wrapT = THREE.RepeatWrapping;
    this.board = new THREE.Mesh(new THREE.PlaneGeometry(W, H), new THREE.MeshStandardMaterial({ map: this.boardT, roughness: 0.62, normalScale: new THREE.Vector2(0.35, 0.35) })); this.board.receiveShadow = true; sc.add(this.board);
    this.pg = pieceGeometry(); this.pieces = new THREE.Mesh(this.pg, patchPiece(new THREE.MeshStandardMaterial({ roughness: 0.34 })));
    this.pieces.customDepthMaterial = patchPiece(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }), true); this.pieces.castShadow = this.pieces.receiveShadow = true; this.pieces.frustumCulled = false; sc.add(this.pieces);
    this.toys = new Map(); this.bgc = ['#dfeaf5', '#c5d6e8']; this.boardKey = this.key = '';
    this.look = { x: 0, y: -470, tx: 0, ty: -470 }; // la tête bouge un peu avec la souris
    addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') { this.look.tx = (e.clientX / innerWidth - 0.5) * 240; this.look.ty = -470 - (e.clientY / innerHeight - 0.5) * 110; } });
    this.lost = false; R.domElement.addEventListener('webglcontextlost', () => { this.lost = true; });
    this.ctx = this.makeCtx();
  }

  // ---------- la « feuille » : mêmes commandes qu’un canvas 2D ----------
  makeCtx() {
    const T = this, st = () => ({ m: [1, 0, 0, 1, 0, 0], fillStyle: '#000', strokeStyle: '#000', lineWidth: 1, font: '', textAlign: 'center', textBaseline: 'middle', globalAlpha: 1, dash: [], relief: 0 });
    let s = st(), stack = [], path = [], lastFill = null; const meas = document.createElement('canvas').getContext('2d');
    const pt = (x, y) => [s.m[0] * x + s.m[2] * y + s.m[4], s.m[1] * x + s.m[3] * y + s.m[5]], ang = () => Math.atan2(s.m[1], s.m[0]), scl = () => Math.hypot(s.m[0], s.m[1]);
    const c = {
      is3d: true, canvas: { width: W, height: H }, imageSmoothingEnabled: true,
      reset() { s = st(); stack = []; path = []; lastFill = null; },
      save() { stack.push({ ...s, m: [...s.m] }); }, restore() { if (stack.length) s = stack.pop(); },
      translate(x, y) { const p = pt(x, y); s.m[4] = p[0]; s.m[5] = p[1]; },
      rotate(a) { const [A, B, C, D] = s.m, k = Math.cos(a), n = Math.sin(a); s.m[0] = A * k + C * n; s.m[1] = B * k + D * n; s.m[2] = C * k - A * n; s.m[3] = D * k - B * n; },
      scale(x, y) { s.m[0] *= x; s.m[1] *= x; s.m[2] *= y; s.m[3] *= y; },
      getTransform: () => ({ a: s.m[0], b: s.m[1], c: s.m[2], d: s.m[3], e: s.m[4], f: s.m[5] }),
      setLineDash(d) { s.dash = d; }, measureText(t) { meas.font = s.font; return meas.measureText(t); },
      createLinearGradient: () => { const stops = []; return { stops, addColorStop(o, v) { stops.push(v); } }; },
      clearRect() {},
      beginPath() { path = []; lastFill = null; }, closePath() { const p = path[path.length - 1]; if (p && p.k === 'poly') p.p.push(p.p[0]); },
      moveTo(x, y) { path.push({ k: 'poly', p: [pt(x, y)] }); },
      lineTo(x, y) { const p = path[path.length - 1]; if (p && p.k === 'poly') p.p.push(pt(x, y)); else path.push({ k: 'poly', p: [pt(x, y)] }); },
      quadraticCurveTo(cx, cy, x, y) { const p = path[path.length - 1], a = p.p[p.p.length - 1], q = pt(cx, cy), e = pt(x, y); for (let i = 1; i <= 8; i++) { const t = i / 8, u = 1 - t; p.p.push([0, 1].map((k) => u * u * a[k] + 2 * u * t * q[k] + t * t * e[k])); } },
      roundRect(x, y, w, h, r) { const [X, Y] = pt(x + w / 2, y + h / 2), k = scl(); w = Math.abs(w) * k; h = Math.abs(h) * k; path.push({ k: 'box', x: X, y: Y, w, h, r: Math.min((r || 0) * k, w / 2, h / 2), a: ang() }); },
      ellipse(x, y, rx, ry, rot) { const [X, Y] = pt(x, y), k = scl(); path.push({ k: 'box', x: X, y: Y, w: rx * 2 * k, h: rx * 2 * k, r: rx * k, a: ang() + rot, sy: ry / rx }); },
      arc(x, y, r, a0, a1) {
        const p = path[path.length - 1], full = Math.abs(a1 - a0) > 6.28;
        if (p && p.k === 'poly' && p.p.length) { const [cx, cy] = pt(x, y), q = r * scl(); path[path.length - 1] = full ? { k: 'box', x: cx, y: cy, w: q * 2, h: q * 2, r: q, a: 0, flat: 1 } : { k: 'pie', x: cx, y: cy, r: q, a0, a1 }; return; }
        if (full) { c.ellipse(x, y, r, r, 0); return; }
        const P = []; for (let i = 0; i <= 12; i++) { const a = a0 + (a1 - a0) * i / 12; P.push(pt(x + Math.cos(a) * r, y + Math.sin(a) * r)); } path.push({ k: 'poly', p: P });
      },
      fill() { lastFill = path.map((p) => T.fill(p, s)); },
      stroke() { path.forEach((p, i) => T.stroke(p, s, lastFill && lastFill[i])); },
      fillRect(x, y, w, h) {
        if (s.fillStyle && s.fillStyle.stops) { T.theme(s.fillStyle.stops); return; }
        const k = path; path = []; c.roundRect(x, y, w, h, 0); const p = path[0]; path = k;
        if (Math.min(w, h) <= 4) T.fill({ ...p, r: Math.min(w, h) / 2, bar: 1 }, s); else T.fill({ ...p, r: Math.min(3, w / 2, h / 2) }, s);
      },
      drawImage(im, x, y, w, h) { T.imgList.push({ im, x, y, w, h }); T.solids.push({ x: x + w / 2, y: y + h / 2, hw: w / 2, hh: h / 2, z: 3 }); },
      fillText(t, x, y, mw) {
        t = String(t); if (!t) return; const [X, Y] = pt(x, y);
        if (/Color Emoji/.test(s.font) && !/^[\x20-\x7e]+$/.test(t)) { T.toyList.push({ e: t, x: X, y: Y, z: T.topAt(X, Y) + 0.6, size: parseFloat(s.font) * scl(), al: s.globalAlpha, a: ang() }); return; }
        if (PICTO.test(t)) { // des images seules : on les pose l’une à côté de l’autre
          const L = [...SEG.segment(t)].map((q) => q.segment).filter((q) => q.trim()), sz = parseFloat(s.font.match(/([\d.]+)px/)[1]), dx = Math.min(sz * 1.25, mw ? mw / L.length : 1e9), x0 = s.textAlign === 'center' ? X - dx * (L.length - 1) / 2 : s.textAlign === 'right' ? X - dx * (L.length - 0.5) : X + dx / 2;
          L.forEach((e, i) => T.toyList.push({ e, x: x0 + i * dx, y: Y, z: T.topAt(x0 + i * dx, Y) + 0.6, size: sz, al: s.globalAlpha, a: 0 })); return;
        }
        // le texte reste sur sa pièce : on le met sur deux lignes, sinon on le resserre un peu
        const b = T.under(X, Y), W0 = c.measureText(t).width, o = { x: X, y: Y, z: (b ? b.z : 0) + 0.5, a: ang(), font: s.font, c: s.fillStyle, al: s.textAlign, mw, o: s.globalAlpha }, sz = parseFloat(s.font.match(/([\d.]+)px/)[1]);
        if (b && b.hw > 20 && !o.a) {
          const l = X - b.x + b.hw - 5, r = b.x + b.hw - X - 5, max = o.al === 'center' ? 2 * Math.min(l, r) : o.al === 'right' ? l : r;
          if (max > 24 && W0 > max && W0 < max * 2.4) {
            const ws = t.split(' '), room = Math.min(Y - b.y + b.hh, b.y + b.hh - Y); let k = 0, bw = 1e9;
            for (let i = 1; i < ws.length; i++) { const q = Math.max(c.measureText(ws.slice(0, i).join(' ')).width, c.measureText(ws.slice(i).join(' ')).width); if (q < bw) { bw = q; k = i; } }
            if (W0 > max * 1.12 && k && room > sz * 1.05) { T.words.push({ ...o, t: ws.slice(0, k).join(' '), y: Y - sz * 0.54, mw: max }, { ...o, t: ws.slice(k).join(' '), y: Y + sz * 0.54, mw: max }); return; }
            o.mw = max;
          }
        }
        T.words.push({ ...o, t, sz, w: Math.min(W0, o.mw || 1e9) });
      },
    };
    for (const k of ['fillStyle', 'strokeStyle', 'lineWidth', 'font', 'textAlign', 'textBaseline', 'globalAlpha', 'relief']) Object.defineProperty(c, k, { get: () => s[k], set: (v) => { s[k] = v; } });
    return c;
  }

  // ---------- transformer les commandes en objets ----------
  begin() { this.ctx.reset(); this.n = 0; this.solids = []; this.words = []; this.flat = []; this.toyList = []; this.shapeList = []; this.imgList = []; this.lines = []; }
  theme(stops) { if (stops.join() !== this.bgc.join()) this.bgc = [...stops]; }
  topAt(x, y) { let z = 0; for (const b of this.solids) if (b.z > z && Math.abs(x - b.x) <= b.hw && Math.abs(y - b.y) <= b.hh) z = b.z; return z; }
  under(x, y) { let z = 0, r = null; for (const b of this.solids) if (b.z > z && Math.abs(x - b.x) <= b.hw && Math.abs(y - b.y) <= b.hh) { z = b.z; r = b; } return r; }
  crossed(w) { // un trait passe-t-il derrière ce mot ?
    if (w.a || !w.sz) return false; const x0 = w.al === 'center' ? w.x - w.w / 2 : w.al === 'right' ? w.x - w.w : w.x, x1 = x0 + w.w + 3, y0 = w.y - w.sz * 0.42, y1 = w.y + w.sz * 0.42;
    for (const [a, b, z] of this.lines) { if (z + 1 < w.z - 0.5) continue; let t0 = 0, t1 = 1; const d = [b[0] - a[0], b[1] - a[1]]; let ok = true; for (const [p, q] of [[-d[0], a[0] - x0], [d[0], x1 - a[0]], [-d[1], a[1] - y0], [d[1], y1 - a[1]]]) { if (Math.abs(p) < 1e-6) { if (q < 0) { ok = false; break; } } else { const r = q / p; if (p < 0) t0 = Math.max(t0, r); else t1 = Math.min(t1, r); if (t0 > t1) { ok = false; break; } } } if (ok) return [x0 - 5, y0 - 3, x1 - x0 + 10, y1 - y0 + 6]; }
    return false;
  }
  baseFor(x, y, hw, hh) {
    let z = 0; const a = hw * 0.7, b = hh * 0.7;
    for (const s of this.solids) if (s.z > z) for (const [i, j] of [[0, 0], [-1, -1], [1, -1], [-1, 1], [1, 1]]) if (Math.abs(x + i * a - s.x) <= s.hw && Math.abs(y + j * b - s.y) <= s.hh) { z = s.z; break; }
    return z;
  }
  put(x, y, z, a, w, h, th, r, b, sy, c, glow = 0) {
    if (this.n >= MAX) return; const k = this.n++ * 4, G = this.pg.attributes;
    G.iPos.array.set([x - W / 2, H / 2 - y, z, -a], k); G.iSize.array.set([w, h, th, Math.max(0.01, r)], k); col.setRGB(c[0], c[1], c[2], THREE.SRGBColorSpace); G.iCol.array.set([col.r, col.g, col.b, 1], k); G.iMore.array.set([Math.min(b, r, th), sy, glow, 0], k);
  }
  mix(c, al) { const b = parse(this.bgc[this.bgc.length - 1]), k = c[3] * al; return [0, 1, 2].map((i) => c[i] * k + b[i] * (1 - k)); }
  fill(p, s) {
    const c = parse(s.fillStyle), al = c[3] * s.globalAlpha;
    if (p.k === 'poly' && p.p.length < 3) return null;
    if (al < SOFT) { this.flat.push({ p, c: s.fillStyle, o: s.globalAlpha, fill: 1, z: p.k === 'box' ? this.topAt(p.x, p.y) : 0 }); return null; }
    const rgb = this.mix(c, s.globalAlpha);
    if (p.k !== 'box') { const P = p.p, x = P ? P.reduce((q, v) => q + v[0], 0) / P.length : p.x, y = P ? P.reduce((q, v) => q + v[1], 0) / P.length : p.y; this.shapeList.push({ p, rgb, z: this.topAt(x, y) }); return null; }
    const sy = p.sy || 1, w = p.w, h = p.h, m = Math.min(w, h * sy), hh = h * sy / 2, z = this.baseFor(p.x, p.y, w / 2, hh), round = p.r >= Math.min(w, h) / 2 - 0.6;
    let th = p.bar ? 7 : round && w === h ? (m < 30 && !p.flat ? m * 0.72 : 5) : round ? Math.min(9, m * 0.6) : m > 120 ? 6 : Math.min(13, 4 + m * 0.16);
    if (s.relief) th = s.relief; else if (w * h > 90000) th = 4;
    const bev = round ? th * (m < 30 ? 0.95 : 0.5) : Math.min(3.2, th * 0.45), r = Math.max(p.r, Math.min(3, m / 2));
    this.put(p.x, p.y, z, p.a, w, h, th, r, bev, sy, rgb);
    const c1 = Math.abs(Math.cos(p.a)), s1 = Math.abs(Math.sin(p.a));
    this.solids.push({ x: p.x, y: p.y, hw: w / 2 * c1 + hh * s1, hh: w / 2 * s1 + hh * c1, z: z + th }); return { z, th, r, sy };
  }
  stroke(p, s, f) {
    const al = parse(s.strokeStyle)[3] * s.globalAlpha, lw = s.lineWidth, rgb = this.mix(parse(s.strokeStyle), s.globalAlpha);
    if (f) { if (al >= 0.3) this.put(p.x, p.y, f.z, p.a, p.w + lw * 2, p.h + lw * 2, f.th * 0.72, f.r + lw, 1.6, f.sy, rgb, lw >= 3 ? 0.35 : 0); return; }
    if (p.k === 'box') {
      if (al < SOFT || lw < 1.5) { this.flat.push({ p, c: s.strokeStyle, o: s.globalAlpha, lw, z: this.topAt(p.x, p.y) }); return; }
      const P = [], w = p.w / 2, h = p.h / 2 * (p.sy || 1), r = p.r, ry = p.sy ? h : r; // cadre seul : une baguette qui fait le tour
      for (const [cx, cy, a0] of [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]]) for (let i = 0; i <= 4; i++) { const a = (a0 + i / 4) * Math.PI / 2; P.push([p.x + cx * (w - r) + Math.cos(a) * r, p.y + cy * (h - ry) + Math.sin(a) * ry]); }
      P.push(P[0]); this.rods(P, lw, rgb, []); return;
    }
    if (p.k !== 'poly' || p.p.length < 2) return;
    if (al < SOFT + 0.05 || (lw < 2 && !s.dash.length)) { const z = this.topAt(...p.p[0]); this.flat.push({ p, c: s.strokeStyle, o: s.globalAlpha, lw, dash: s.dash, z }); if (al > 0.2) for (let i = 1; i < p.p.length; i++) this.lines.push([p.p[i - 1], p.p[i], z]); return; }
    this.rods(p.p, lw, rgb, s.dash);
  }
  rods(P, lw, rgb, dash) { // un trait devient une baguette
    const w = Math.max(2.6, lw * 1.15), step = P.length > 90 ? Math.ceil(P.length / 90) : 1; let left = dash[0] || 0, on = true, di = 0;
    const z = Math.max(this.topAt(...P[0]), this.topAt(...P[P.length >> 1]), this.topAt(...P[P.length - 1]));
    for (let i = 1; i < P.length; i++) this.lines.push([P[i - 1], P[i], z]);
    const rod = (a, b) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L > 0.01) this.put((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, z, Math.atan2(b[1] - a[1], b[0] - a[0]), L + w, w, w * 0.9, w / 2, w * 0.45, 1, rgb); };
    for (let i = 0; i < P.length - 1; i += step) {
      let a = P[i]; const b = P[Math.min(P.length - 1, i + step)]; if (!dash.length) { rod(a, b); continue; }
      let L = Math.hypot(b[0] - a[0], b[1] - a[1]); const u = [(b[0] - a[0]) / (L || 1), (b[1] - a[1]) / (L || 1)];
      while (L > 0.001) { const d = Math.min(L, left), e = [a[0] + u[0] * d, a[1] + u[1] * d]; if (on && d > 1) rod(a, [e[0] - u[0], e[1] - u[1]]); a = e; L -= d; left -= d; if (left <= 0.001) { on = !on; di++; left = dash[di % dash.length] || 4; } }
    }
  }

  paintBoard() {
    const x = this.boardC.getContext('2d'), w = 280, h = 180, k = this.bgc.join(); if (this.boardKey === k) return; this.boardKey = k;
    const g = x.createLinearGradient(0, 0, 0, h); this.bgc.forEach((c, i) => g.addColorStop(i / (this.bgc.length - 1 || 1), c)); x.fillStyle = g; x.fillRect(0, 0, w, h);
    x.globalCompositeOperation = 'multiply'; const v = x.createRadialGradient(w * 0.42, h * 0.35, 40, w / 2, h / 2, w * 0.68); v.addColorStop(0, '#ffffff'); v.addColorStop(1, '#b9bccb'); x.fillStyle = v; x.fillRect(0, 0, w, h); x.globalCompositeOperation = 'source-over'; this.boardT.needsUpdate = true;
  }
  signature() { // empreinte de ce qui est posé sur la table : si rien n’a bougé, on ne redessine pas
    let h = this.n; const add = (v) => { h = (Math.imul(h, 33) + (v * 97 | 0)) | 0; }, G = this.pg.attributes;
    for (const q of ATT) { const a = G[q].array; for (let i = 0; i < this.n * 4; i++) add(a[i] * 3); }
    for (const t of this.toyList) { add(t.x); add(t.y); add(t.z); add(t.size); add(t.al * 9); add(t.a * 20); add(t.e.codePointAt(0)); }
    for (const q of this.shapeList) { add(q.z); q.rgb.forEach(add); if (q.p.p) q.p.p.forEach((v) => { add(v[0]); add(v[1]); }); else { add(q.p.a0); add(q.p.a1); add(q.p.x); add(q.p.y); } }
    return h;
  }

  end(out, dt) {
    const L = this.look, k = Math.min(1, dt * 5); L.x += (L.tx - L.x) * k; L.y += (L.ty - L.y) * k;
    const oc = out.canvas, sc = oc.width / W;
    // netteté du relief selon la machine : les textes restent toujours nets
    if (dt > 0 && dt < 0.5) { this.moy = (this.moy || 0.016) * 0.94 + dt * 0.06; this.tq = (this.tq || 0) + dt; if (this.tq > 0.8) { const q = this.q || 1; if (this.moy > 0.021 && q > 0.55) this.q = Math.max(0.55, q - 0.12); else if (this.moy < 0.0172 && q < 1 && this.tq > 6) this.q = Math.min(1, q + 0.06); if (this.q !== q) this.tq = 0; } }
    const rw = Math.round(oc.width * (this.q || 1) / 8) * 8, rh = Math.round(rw * H / W);
    const key = `${this.signature()}|${Math.round(L.x * 1.5)}|${Math.round(L.y * 1.5)}|${rw}|${this.bgc}`;
    if (key !== this.key || this.imgList.length) { this.key = key; this.render(rw, rh); }
    out.setTransform(1, 0, 0, 1, 0, 0); out.drawImage(this.R.domElement, 0, 0, oc.width, oc.height);
    // voiles et textes, posés à la bonne hauteur
    const at = (x, y, z) => { const q = z / (DIST - z), cx = W / 2 + L.x, cy = H / 2 - L.y; return [x + (x - cx) * q, y + (y - cy) * q, 1 + q]; };
    for (const f of this.flat) {
      const o = at(0, 0, f.z), p = f.p; out.setTransform(sc * o[2], 0, 0, sc * o[2], sc * o[0], sc * o[1]); out.globalAlpha = f.o; out.beginPath();
      if (p.k === 'box') { out.save(); out.translate(p.x, p.y); out.rotate(p.a); out.scale(1, p.sy || 1); out.roundRect(-p.w / 2, -p.h / 2, p.w, p.h, p.r); out.restore(); } else if (p.k === 'pie') { out.moveTo(p.x, p.y); out.arc(p.x, p.y, p.r, p.a0, p.a1); } else p.p.forEach((q, i) => (i ? out.lineTo(q[0], q[1]) : out.moveTo(q[0], q[1])));
      if (f.fill) { out.fillStyle = f.c; out.fill(); } else { out.strokeStyle = f.c; out.lineWidth = f.lw; out.setLineDash(f.dash || []); out.stroke(); out.setLineDash([]); }
    }
    out.textBaseline = 'middle';
    const paper = `rgba(${parse(this.bgc[0]).slice(0, 3).map((v) => Math.round(v * 255))},.88)`;
    for (const w of this.words) { const [x, y, z] = at(w.x, w.y, w.z), q = this.crossed(w); if (q) { out.setTransform(sc * z, 0, 0, sc * z, sc * (x - w.x * z), sc * (y - w.y * z)); out.globalAlpha = 1; out.fillStyle = paper; out.beginPath(); out.roundRect(...q, 6); out.fill(); } out.setTransform(sc * z, 0, 0, sc * z, sc * x, sc * y); if (w.a) out.rotate(w.a); out.globalAlpha = w.o; out.font = w.font; out.fillStyle = w.c; out.textAlign = w.al; if (w.mw) out.fillText(w.t, 0, 0, w.mw); else out.fillText(w.t, 0, 0); }
    out.globalAlpha = 1; out.setTransform(1, 0, 0, 1, 0, 0);
  }

  render(w, h) {
    const R = this.R, L = this.look, n = this.n; if (this.rw !== w) { this.rw = w; R.setPixelRatio(1); R.setSize(w, h, false); }
    this.paintBoard();
    for (const k of ATT) { const a = this.pg.attributes[k]; a.clearUpdateRanges(); a.addUpdateRange(0, n * 4); a.needsUpdate = true; } this.pg.instanceCount = n;
    // caméra décalée vers le bas, comme assis devant la table ; le plan z = 0 reste calé sur le dessin
    const c = this.cam, near = 200, f = near / DIST; c.position.set(L.x, L.y, DIST); c.updateMatrixWorld();
    c.projectionMatrix.makePerspective((-W / 2 - L.x) * f, (W / 2 - L.x) * f, (H / 2 - L.y) * f, (-H / 2 - L.y) * f, near, 1200, c.coordinateSystem); c.projectionMatrixInverse.copy(c.projectionMatrix).invert();
    this.layToys(); this.layShapes(); R.render(this.scene, c);
  }
  layToys() { // un lot par image
    const by = new Map(); for (const t of this.toyList) { const k = t.e + (t.size < 21 ? '-' : ''); if (!by.has(k)) by.set(k, []); by.get(k).push(t); }
    const M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), s = new THREE.Vector3();
    const drop = (k, t) => { this.scene.remove(t); t.dispose(); t.geometry.dispose(); t.material.dispose(); t.customDepthMaterial.dispose(); this.toys.delete(k); };
    for (const [k, t] of [...this.toys]) { t.visible = by.has(k); if (!t.visible && this.toys.size > 70) drop(k, t); }
    for (const [k, l] of by) {
      let im = this.toys.get(k); const r = reliefFor(l[0].e, k.endsWith('-'));
      if (!im || im.userData.r !== r || im.userData.cap < l.length) {
        if (im) drop(k, im);
        const cap = Math.ceil(l.length * 1.3) + 2, g = r.g.clone(), mat = new THREE.MeshStandardMaterial({ map: r.t, roughness: r.toy ? 0.6 : 0.38 }), fade = new THREE.InstancedBufferAttribute(new Float32Array(cap), 1); g.setAttribute('aFade', fade);
        mat.onBeforeCompile = (sh) => { sh.vertexShader = 'attribute float aFade; varying float vFade;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvFade = aFade;'); sh.fragmentShader = 'varying float vFade;\n' + sh.fragmentShader.replace('#include <alphatest_fragment>', 'if (diffuseColor.a < .5) discard; diffuseColor.a = 1.; diffuseColor.rgb = mix(vec3(dot(diffuseColor.rgb, vec3(.3, .5, .2))) * .35 + .55, diffuseColor.rgb, vFade);'); }; mat.customProgramCacheKey = () => 'jouet';
        im = new THREE.InstancedMesh(g, mat, cap); im.userData = { r, cap, fade }; im.castShadow = im.receiveShadow = true; im.frustumCulled = false; im.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: r.t, alphaTest: 0.5 }); this.toys.set(k, im); this.scene.add(im);
      }
      im.visible = true; im.count = l.length; const S0 = r.toy ? 1.42 : 1.32;
      l.forEach((t, i) => { const S = t.size * S0; M.compose(p.set(t.x - W / 2, H / 2 - t.y, t.z), q.setFromEuler(e.set(0, 0, -t.a)), s.set(S, S, S)); im.setMatrixAt(i, M); im.userData.fade.setX(i, t.al); }); im.instanceMatrix.needsUpdate = true; im.userData.fade.needsUpdate = true;
    }
  }
  layShapes() { // parts de camembert, formes libres et images
    if (this.sg) { this.sg.traverse((o) => { if (o.isMesh) { o.geometry.dispose(); if (o.material.map) o.material.map.dispose(); o.material.dispose(); } }); this.scene.remove(this.sg); }
    const g = this.sg = new THREE.Group(); this.scene.add(g); const add = (geo, m, x, y, z) => { const o = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ roughness: 0.35, ...m })); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; g.add(o); return o; };
    for (const { p, rgb, z } of this.shapeList) {
      const sh = new THREE.Shape();
      if (p.k === 'pie') { if (p.a1 - p.a0 < 0.01) continue; sh.moveTo(0, 0); for (let i = 0; i <= 28; i++) { const t = p.a0 + (p.a1 - p.a0) * i / 28; sh.lineTo(Math.cos(t) * p.r, -Math.sin(t) * p.r); } } else p.p.forEach(([x, y], i) => (i ? sh.lineTo(x - W / 2, H / 2 - y) : sh.moveTo(x - W / 2, H / 2 - y)));
      add(new THREE.ExtrudeGeometry(sh, { depth: 4, bevelSize: 0.8, bevelThickness: 1, bevelSegments: 2 }), { color: new THREE.Color().setRGB(...rgb, THREE.SRGBColorSpace) }, p.k === 'pie' ? p.x - W / 2 : 0, p.k === 'pie' ? H / 2 - p.y : 0, z);
    }
    for (const o of this.imgList) { const t = new THREE.CanvasTexture(o.im); t.colorSpace = THREE.SRGBColorSpace; add(new THREE.BoxGeometry(o.w, o.h, 3), { map: t, roughness: 0.6 }, o.x + o.w / 2 - W / 2, H / 2 - o.y - o.h / 2, 1.5); }
  }
}
