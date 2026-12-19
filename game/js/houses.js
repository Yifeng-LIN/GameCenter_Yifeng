// Maisons détaillées : toit à deux pans en tuiles, enduit, soubassement en pierre, fenêtres à croisillons
// avec volets et jardinières, porte à panneaux sous auvent, cheminée en briques.
// Chaque maison est fusionnée par matériau (≈ 10 appels de dessin) pour rester fluide.
import * as THREE from '../lib/three.module.js';
import { RoundedBoxGeometry } from '../lib/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from '../lib/addons/utils/BufferGeometryUtils.js';

function canvasTex(w, h, draw, repeat = false) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}
function heightToNormal(src, strength = 2) {
  const w = src.width, h = src.height, d = src.getContext('2d').getImageData(0, 0, w, h).data;
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const ctx = c.getContext('2d'), out = ctx.createImageData(w, h);
  const H = (x, y) => d[(((y + h) % h) * w + ((x + w) % w)) * 4] / 255;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const dx = (H(x - 1, y) - H(x + 1, y)) * strength, dy = (H(x, y - 1) - H(x, y + 1)) * strength;
    const l = Math.hypot(dx, dy, 1), i = (y * w + x) * 4;
    out.data[i] = (dx / l * 0.5 + 0.5) * 255; out.data[i + 1] = (dy / l * 0.5 + 0.5) * 255; out.data[i + 2] = (1 / l * 0.5 + 0.5) * 255; out.data[i + 3] = 255;
  }
  ctx.putImageData(out, 0, 0);
  const t = new THREE.CanvasTexture(c); t.anisotropy = 4; return t;
}

let TEX = null;
function textures() {
  if (TEX) return TEX;
  const rnd = (() => { let s = 1234; return () => ((s = (s * 16807) % 2147483647) / 2147483647); })();
  // Tuiles (blanc → teinté par la couleur du matériau) : 9 rangées d’écailles
  const tileDraw = (ctx, w, h, height) => {
    ctx.fillStyle = height ? '#000' : '#d8d8d8'; ctx.fillRect(0, 0, w, h);
    const rows = 9, cols = 12, rh = h / rows, cw = w / cols;
    for (let r = rows; r >= -1; r--) for (let k = -1; k <= cols; k++) {
      const x = k * cw + (r % 2 ? cw / 2 : 0), y = r * rh;
      const g = ctx.createLinearGradient(0, y, 0, y + rh * 1.15);
      if (height) { g.addColorStop(0, '#222'); g.addColorStop(1, '#fff'); }
      else { const v = 215 + rnd() * 40; g.addColorStop(0, `rgb(${v * 0.78},${v * 0.78},${v * 0.78})`); g.addColorStop(1, `rgb(${v},${v},${v})`); }
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.moveTo(x + 1, y); ctx.lineTo(x + cw - 1, y); ctx.lineTo(x + cw - 1, y + rh * 0.7);
      ctx.quadraticCurveTo(x + cw - 1, y + rh * 1.15, x + cw / 2, y + rh * 1.15); ctx.quadraticCurveTo(x + 1, y + rh * 1.15, x + 1, y + rh * 0.7); ctx.closePath(); ctx.fill();
      if (!height) { ctx.strokeStyle = 'rgba(0,0,0,0.25)'; ctx.lineWidth = 1.5; ctx.stroke(); }
    }
  };
  const roofC = document.createElement('canvas'); roofC.width = roofC.height = 512; tileDraw(roofC.getContext('2d'), 512, 512, true);
  const roof = canvasTex(512, 512, (ctx, w, h) => tileDraw(ctx, w, h, false));
  const roofN = heightToNormal(roofC, 3);
  // Enduit : bruit fin presque blanc
  const plasterC = document.createElement('canvas'); plasterC.width = plasterC.height = 256;
  {
    const ctx = plasterC.getContext('2d'), im = ctx.createImageData(256, 256);
    for (let i = 0; i < 256 * 256; i++) { const v = 200 + rnd() * 30 + (rnd() < 0.02 ? -25 : 0); im.data[i * 4] = im.data[i * 4 + 1] = im.data[i * 4 + 2] = v; im.data[i * 4 + 3] = 255; }
    ctx.putImageData(im, 0, 0); ctx.filter = 'blur(1px)'; ctx.drawImage(plasterC, 0, 0);
  }
  const plaster = canvasTex(256, 256, (ctx) => { ctx.drawImage(plasterC, 0, 0); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = 'rgb(30,30,30)'; ctx.fillRect(0, 0, 256, 256); }, true);
  const plasterN = heightToNormal(plasterC, 1.2); plasterN.wrapS = plasterN.wrapT = THREE.RepeatWrapping;
  // Pierres du soubassement / briques de la cheminée
  const stoneDraw = (ctx, w, h, height, brick) => {
    ctx.fillStyle = height ? '#000' : '#6e6a64'; ctx.fillRect(0, 0, w, h);
    const rows = brick ? 8 : 4, rh = h / rows;
    for (let r = 0; r < rows; r++) {
      let x = -(r % 2) * (brick ? 16 : 20);
      while (x < w) {
        const bw = brick ? 32 : 26 + rnd() * 30;
        const v = height ? 200 + rnd() * 55 : (brick ? 150 + rnd() * 50 : 170 + rnd() * 60);
        ctx.fillStyle = height ? `rgb(${v},${v},${v})` : brick ? `rgb(${v},${v * 0.55},${v * 0.42})` : `rgb(${v},${v * 0.97},${v * 0.92})`;
        ctx.beginPath(); ctx.roundRect(x + 2, r * rh + 2, bw - 4, rh - 4, brick ? 2 : 6); ctx.fill();
        x += bw;
      }
    }
  };
  const stoneC = document.createElement('canvas'); stoneC.width = 256; stoneC.height = 64; stoneDraw(stoneC.getContext('2d'), 256, 64, true, false);
  const stone = canvasTex(256, 64, (ctx, w, h) => stoneDraw(ctx, w, h, false, false));
  const stoneN = heightToNormal(stoneC, 3);
  const brick = canvasTex(128, 128, (ctx, w, h) => stoneDraw(ctx, w, h, false, true));
  // Bois (porte, volets, poutres)
  const woodC = document.createElement('canvas'); woodC.width = 64; woodC.height = 256;
  {
    const ctx = woodC.getContext('2d'); ctx.fillStyle = '#d9d9d9'; ctx.fillRect(0, 0, 64, 256);
    for (let i = 0; i < 40; i++) { ctx.strokeStyle = `rgba(0,0,0,${0.05 + rnd() * 0.12})`; ctx.lineWidth = 1 + rnd() * 2; const x = rnd() * 64; ctx.beginPath(); ctx.moveTo(x, 0); ctx.bezierCurveTo(x + 4, 80, x - 4, 170, x + 2, 256); ctx.stroke(); }
  }
  const wood = canvasTex(64, 256, (ctx) => ctx.drawImage(woodC, 0, 0));
  TEX = { roof, roofN, plaster, plasterN, stone, stoneN, brick, wood };
  return TEX;
}

const cache = new Map();
function M(key, make) { if (!cache.has(key)) cache.set(key, make()); return cache.get(key); }

const RB = new RoundedBoxGeometry(1, 1, 1, 2, 0.06);
const BOX = new THREE.BoxGeometry(1, 1, 1);
const CYL = new THREE.CylinderGeometry(1, 1, 1, 14);
const SPH = new THREE.SphereGeometry(1, 10, 8);
// Pignon triangulaire (base 1, hauteur 1, épaisseur 1)
const GABLE = (() => {
  const s = new THREE.Shape(); s.moveTo(-0.5, 0); s.lineTo(0.5, 0); s.lineTo(0, 1); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: 1, bevelEnabled: false }); g.translate(0, 0, -0.5);
  // UV : x,y → 0..1 pour que l’enduit soit à la bonne échelle
  const p = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) + 0.5, p.getY(i));
  return g;
})();

export function makeHouseBuilder(scene, colliders, mat) {
  const T = textures();
  const wallCols = [0xfff3e0, 0xffe1c4, 0xfde2e4, 0xe3f2fd, 0xe8f5e9, 0xfff8d6, 0xf3e5f5];
  const roofCols = [0xc0503f, 0x8a4b3a, 0x46628c, 0x5b6b73, 0xb4643c, 0x7a4f8a];
  const trimCols = [0x2f6f9f, 0x3f8f5a, 0xc0392b, 0x6d4c41, 0x1f3a5f, 0x8e6bbf];

  return function house(x, z, rot, s = 1, zn) {
    const r = Math.random;
    const wc = wallCols[Math.floor(r() * wallCols.length)], rc = roofCols[Math.floor(r() * roofCols.length)], tc = trimCols[Math.floor(r() * trimCols.length)];
    const floors = r() < 0.45 ? 2 : 1;
    const W = 6 + Math.floor(r() * 2), D = 5 + Math.floor(r() * 2), fh = 2.8, H = floors * fh + 0.4;
    const pitch = 2.4 + r() * 0.8;
    // matériaux (partagés entre maisons de même couleur)
    const zk = zn ? zn.name || 'z' : '';
    const wallM = zn ? mat(wc, zn) : M('w' + wc, () => new THREE.MeshStandardMaterial({ color: wc, map: T.plaster, normalMap: T.plasterN, normalScale: new THREE.Vector2(0.5, 0.5), roughness: 0.92 }));
    if (zn) { wallM.map = T.plaster; wallM.normalMap = T.plasterN; wallM.roughness = 0.92; }
    const roofM = M('r' + rc + zk, () => new THREE.MeshStandardMaterial({ color: rc, map: T.roof, normalMap: T.roofN, normalScale: new THREE.Vector2(1, 1), roughness: 0.7 }));
    const stoneM = M('stone', () => new THREE.MeshStandardMaterial({ color: 0xffffff, map: T.stone, normalMap: T.stoneN, roughness: 0.95 }));
    const brickM = M('brick', () => new THREE.MeshStandardMaterial({ color: 0xffffff, map: T.brick, roughness: 0.9 }));
    const trimM = M('t' + tc, () => new THREE.MeshStandardMaterial({ color: tc, map: T.wood, roughness: 0.6 }));
    const whiteM = M('white', () => new THREE.MeshStandardMaterial({ color: 0xfaf7f0, roughness: 0.55 }));
    const doorM = M('door' + tc, () => new THREE.MeshStandardMaterial({ color: new THREE.Color(tc).lerp(new THREE.Color(0x5d3a22), 0.5), map: T.wood, roughness: 0.55 }));
    const glassM = M('glass', () => new THREE.MeshPhysicalMaterial({ color: 0x2c4a5e, roughness: 0.04, metalness: 0.2, clearcoat: 1, envMapIntensity: 1.6 }));
    const darkM = M('dark', () => new THREE.MeshStandardMaterial({ color: 0x3a3a3a, roughness: 0.5, metalness: 0.4 }));
    const goldM = M('gold', () => new THREE.MeshStandardMaterial({ color: 0xffcc55, roughness: 0.25, metalness: 0.9 }));
    const leafM = M('leaf', () => new THREE.MeshStandardMaterial({ color: 0x4f9a3a, roughness: 0.8 }));
    const flowerMs = [0xff5c8a, 0xffd23f, 0xff8a3d, 0xffffff, 0xb388ff].map((c) => M('f' + c, () => new THREE.MeshStandardMaterial({ color: c, roughness: 0.6 })));

    const parts = new Map(); // matériau → géométries
    const o3 = new THREE.Object3D();
    const add = (geo, m, px, py, pz, sx, sy, sz, rx = 0, ry = 0, rz = 0) => {
      o3.position.set(px, py, pz); o3.scale.set(sx, sy, sz); o3.rotation.set(rx, ry, rz); o3.updateMatrix();
      const g = (geo.index ? geo.toNonIndexed() : geo.clone()).applyMatrix4(o3.matrix);
      for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k);
      if (!parts.has(m)) parts.set(m, []); parts.get(m).push(g);
    };
    // murs + soubassement en pierre
    add(BOX, wallM, 0, H / 2 + 0.6, 0, W, H, D);
    add(RB, stoneM, 0, 0.35, 0, W + 0.25, 0.9, D + 0.25);
    // bande entre les étages + chaînes d’angle
    if (floors === 2) add(BOX, whiteM, 0, 0.6 + fh + 0.2, 0, W + 0.12, 0.18, D + 0.12);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) add(BOX, whiteM, sx * (W / 2 - 0.02), H / 2 + 0.6, sz * (D / 2 - 0.02), 0.3, H, 0.3);
    // pignons
    const top = H + 0.6;
    for (const sx of [-1, 1]) add(GABLE, wallM, sx * (W / 2 - 0.05), top, 0, D, pitch, 0.1, 0, Math.PI / 2, 0);
    // toit : deux pans en tuiles avec débord
    const half = D / 2 + 0.55, slope = Math.hypot(half, pitch), ang = Math.atan2(pitch, half);
    for (const sz of [-1, 1]) {
      add(BOX, roofM, 0, top + pitch / 2 - 0.05, sz * half / 2, W + 1.1, 0.22, slope, sz * ang, 0, 0);
      // planche de rive
      add(BOX, trimM, 0, top - 0.08, sz * (half - 0.02), W + 1.15, 0.28, 0.1, sz * ang * 0.15, 0, 0);
    }
    add(CYL, roofM, 0, top + pitch + 0.06, 0, 0.16, W + 1.15, 0.16, 0, 0, Math.PI / 2); // faîtage
    // cheminée
    const cx = (r() < 0.5 ? -1 : 1) * W * 0.25, cz = -half * 0.45;
    add(BOX, brickM, cx, top + pitch * 0.75, cz, 0.8, pitch * 1.3, 0.8);
    add(BOX, darkM, cx, top + pitch * 1.42, cz, 0.95, 0.12, 0.95);
    // porte avec encadrement, panneaux, auvent, marches, lanterne
    const fz = D / 2;
    const dx = floors === 2 || r() < 0.5 ? 0 : (r() < 0.5 ? -1 : 1) * W * 0.22;
    add(BOX, whiteM, dx, 0.6 + 1.2, fz + 0.02, 1.5, 2.5, 0.16);
    add(BOX, doorM, dx, 0.6 + 1.1, fz + 0.08, 1.15, 2.2, 0.08);
    for (const py of [0.6 + 0.65, 0.6 + 1.55]) for (const px of [-0.25, 0.25]) add(BOX, doorM, dx + px, py, fz + 0.13, 0.38, 0.62, 0.04);
    add(SPH, goldM, dx + 0.42, 0.6 + 1.1, fz + 0.16, 0.06, 0.06, 0.06);
    add(BOX, stoneM, dx, 0.12, fz + 0.45, 1.8, 0.24, 0.6);
    add(BOX, stoneM, dx, 0.36, fz + 0.3, 1.6, 0.24, 0.35);
    // petit auvent
    add(BOX, roofM, dx, 0.6 + 2.65, fz + 0.45, 1.9, 0.1, 1.0, 0.35, 0, 0);
    for (const s2 of [-1, 1]) add(BOX, trimM, dx + s2 * 0.85, 0.6 + 2.4, fz + 0.62, 0.08, 0.5, 0.08, 0.6 * 0, 0, 0);
    add(CYL, darkM, dx + 0.95, 0.6 + 1.9, fz + 0.15, 0.09, 0.3, 0.09);
    add(SPH, M('lampG', () => new THREE.MeshStandardMaterial({ color: 0xfff3c4, emissive: 0xffcf6b, emissiveIntensity: 0.6 })), dx + 0.95, 0.6 + 1.7, fz + 0.15, 0.11, 0.14, 0.11);
    // fenêtres : cadre, vitre, croisillons, appui, volets, jardinière fleurie
    const win = (wx, wy, face, wW = 1.15, wH = 1.35) => {
      // face : 0 avant (+z), 1 arrière (-z), 2 gauche (-x), 3 droite (+x)
      const tf = (lx, ly, lz) => face === 0 ? [lx, ly, fz + lz] : face === 1 ? [-lx, ly, -fz - lz] : face === 2 ? [-W / 2 - lz, ly, lx] : [W / 2 + lz, ly, -lx];
      const ry = [0, Math.PI, -Math.PI / 2, Math.PI / 2][face];
      const A = (geo, m, lx, ly, lz, sx, sy, sz) => { const p = tf(lx, ly, lz); add(geo, m, p[0], p[1], p[2], sx, sy, sz, 0, ry, 0); };
      A(BOX, whiteM, wx, wy, 0.03, wW + 0.22, wH + 0.22, 0.14);
      A(BOX, glassM, wx, wy, 0.08, wW, wH, 0.04);
      A(BOX, whiteM, wx, wy, 0.11, 0.07, wH, 0.05);
      A(BOX, whiteM, wx, wy + 0.1, 0.11, wW, 0.07, 0.05);
      A(BOX, whiteM, wx, wy - wH / 2 - 0.16, 0.16, wW + 0.45, 0.1, 0.32);
      for (const s2 of [-1, 1]) {
        A(BOX, trimM, wx + s2 * (wW / 2 + 0.38), wy, 0.08, 0.5, wH + 0.1, 0.06);
        for (let k = 0; k < 4; k++) A(BOX, trimM, wx + s2 * (wW / 2 + 0.38), wy - wH / 2 + 0.2 + k * (wH - 0.3) / 3, 0.13, 0.42, 0.06, 0.03);
      }
      if (r() < 0.75) {
        A(BOX, trimM, wx, wy - wH / 2 - 0.4, 0.32, wW + 0.1, 0.32, 0.34);
        for (let k = 0; k < 6; k++) {
          A(SPH, leafM, wx - wW / 2 + 0.12 + k * (wW - 0.2) / 5, wy - wH / 2 - 0.18, 0.32 + (k % 2) * 0.06, 0.15, 0.12, 0.15);
          A(SPH, flowerMs[(k + Math.floor(wx * 7)) % flowerMs.length], wx - wW / 2 + 0.12 + k * (wW - 0.2) / 5, wy - wH / 2 - 0.05, 0.36 + (k % 2) * 0.05, 0.08, 0.08, 0.08);
        }
      }
    };
    for (let f = 0; f < floors; f++) {
      const wy = 0.6 + f * fh + 1.55;
      const xs = f === 0 && dx === 0 ? [-W * 0.34, W * 0.34] : f === 0 ? [-dx * 0.95] : [-W * 0.27, W * 0.27];
      for (const wx of xs) win(wx, wy, 0);
      for (const wx of [-W * 0.22, W * 0.22]) win(wx, wy, 1);
      win(0, wy, 2, 1.0, 1.25); win(0, wy, 3, 1.0, 1.25);
    }
    if (floors === 1) { // lucarne ronde dans le pignon
      for (const face of [2, 3]) { const px = face === 2 ? -W / 2 - 0.08 : W / 2 + 0.08; add(CYL, whiteM, px, top + pitch * 0.38, 0, 0.42, 0.12, 0.42, 0, 0, Math.PI / 2); add(CYL, glassM, px + (face === 2 ? -0.03 : 0.03), top + pitch * 0.38, 0, 0.32, 0.12, 0.32, 0, 0, Math.PI / 2); }
    }
    // fusion par matériau
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rot; g.scale.setScalar(s * 0.92);
    for (const [m, list] of parts) {
      const mesh = new THREE.Mesh(mergeGeometries(list, false), m);
      mesh.castShadow = m !== glassM; mesh.receiveShadow = true;
      g.add(mesh);
      list.forEach((q) => q.dispose());
    }
    scene.add(g); colliders.push({ x, z, r: 3.9 * s });
    return g;
  };
}
