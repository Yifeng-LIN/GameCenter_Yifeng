// Comment le chat bouge : courir, bondir, nager, filer en jet-planche, planer en cerf-volant.
import { conduis } from '../js/derriere.js';
import { clamp, mix, doux } from '../vacances/effets.js';
import { BORD } from './monde.js';

export const MARCHE = 10, COURSE = 23, PLANCHE = 40;
export function corps(W, cam, evt) {
  const S = { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, v: 0, a: 0, mode: 'sol', planche: false, bond: 0, tour: 0, patte: 0, souffle: 0, appui: null };
  S.pose = (x, z, a = 0, y) => { S.x = x; S.z = z; S.y = y ?? Math.max(-0.5, W.sol(x, z)); S.vx = S.vy = S.vz = S.v = 0; S.a = a; cam.yaw = a + Math.PI; S.mode = 'sol'; S.planche = false; S.bond = 0; cam.saute = true; };
  const avant = () => [Math.sin(S.a), Math.cos(S.a)];
  S.bascule = () => { if (S.mode === 'vol') return; S.planche = !S.planche; if (S.mode === 'nage' && S.planche) { S.mode = 'sol'; S.y = 0.9; } evt('planche', S.planche); };
  S.lance = (vy, k = 1) => { S.vy = vy; S.mode = 'air'; S.bond = 0; S.y += 0.3; void k; };
  S.maj = (dt, I) => {
    const D = conduis(cam, I, dt); S.a = cam.yaw + Math.PI; S.tour = cam.tour || 0; S.patte = Math.max(0, S.patte - dt * 3); S.souffle = Math.max(0, S.souffle - dt); const [fx, fz] = avant();
    // un seul bouton pour sauter : une fois, encore une fois (le grand bond), encore une fois (le cerf-volant)
    if (I.saute) {
      if (S.mode === 'vol') { S.mode = 'air'; S.bond = 2; evt('ferme'); }
      else if (S.mode === 'sol' || S.mode === 'nage') { S.vy = S.mode === 'nage' ? 12 : S.planche ? 13 : 13.5; S.mode = 'air'; S.bond = 0; evt('saut'); }
      else if (S.bond === 0) { S.bond = 1; S.vy = Math.max(S.vy, 0) * 0.3 + 16.5; const v = I.court || S.planche ? Math.max(36, S.v * 1.05) : 24; S.vx = fx * v; S.vz = fz * v; evt('bond'); }
      else { S.planche = false; S.mode = 'vol'; S.vy = Math.max(S.vy, -3); evt('cerf'); }
    }
    const vent = W.souffles.find((s) => S.y < s.y0 + s.h && S.y > s.y0 - 2 && Math.hypot(S.x - s.x, S.z - s.z) < s.r);
    if (S.mode === 'vol') {
      const pique = clamp(-I.y, -1, 1), vv = pique > 0 ? mix(25, 35, pique) : mix(25, 17, -pique); let vy = pique > 0 ? mix(-4.6, -12, pique) : mix(-4.6, -1.8, -pique); if (vent) { vy = vent.v; if (!S.souffle) evt('vent'); S.souffle = 1; }
      S.v = mix(S.v, vv, doux(1.6, dt)); S.vy = mix(S.vy, vy, doux(2.4, dt)); S.vx = fx * S.v; S.vz = fz * S.v;
    } else {
      const max = S.planche ? (I.court ? PLANCHE * 1.25 : PLANCHE) : S.mode === 'nage' ? (I.court ? 11 : 8) : I.court ? COURSE : MARCHE; let tx = D.x * max, tz = D.z * max;
      if (S.mode === 'sol') { const q = W.y(S.x + fx * 1.5, S.z + fz * 1.5) - W.y(S.x, S.z), m = S.appui ? 1 : 1 / (1 + Math.max(0, q / 1.5 - 0.25) * 0.55); tx *= m; tz *= m; }
      const k = S.mode === 'air' ? (S.bond ? 1.1 : 2.2) : S.planche ? 2.1 : 9; if (S.mode === 'air' && Math.hypot(tx, tz) <= 1) { S.vx *= 1 - doux(1.1, dt); S.vz *= 1 - doux(1.1, dt); } else { S.vx = mix(S.vx, tx, doux(k, dt)); S.vz = mix(S.vz, tz, doux(k, dt)); } if (S.mode === 'air' && vent && vent.y0 > 0) S.vy = Math.max(S.vy, vent.v * 0.6);
      S.v = Math.hypot(S.vx, S.vz);
    }
    // près du but, en retombant, le chat vise tout seul
    if (S.aide && S.mode === 'air' && S.vy < 3) { const ax = S.aide.x - S.x, az = S.aide.z - S.z, d = Math.hypot(ax, az); if (d < 9 && S.y > S.aide.y - 1) { S.vx = mix(S.vx, ax * 2.6, doux(5, dt)); S.vz = mix(S.vz, az * 2.6, doux(5, dt)); } }
    S.x += S.vx * dt; S.z += S.vz * dt; const r = Math.hypot(S.x, S.z); if (r > BORD) { S.x *= BORD / r; S.z *= BORD / r; evt('bord'); }
    const y0 = S.y; if (W.pousse(S, S.y)) { S.v *= 0.96; }
    const base = W.sol(S.x, S.z, S.y), ap = W.sous, eau = base < -0.6, sol = S.planche ? Math.max(base, 0) + 0.85 : eau ? -0.55 : base; S.appui = ap;
    if (S.mode === 'sol' || S.mode === 'nage') {
      if (sol < y0 - 0.55 - S.v * dt * 1.15) { S.mode = 'air'; S.bond = 0; S.vy = 0; }
      else { S.vsol = (sol - y0) / Math.max(dt, 1e-3); S.y = S.planche ? mix(y0, sol, doux(11, dt)) : sol; if (S.planche && S.y < sol - 0.6) S.y = sol - 0.6; const n = eau && !S.planche ? 'nage' : 'sol'; if (n !== S.mode) { S.mode = n; if (n === 'nage') evt('plouf'); } S.vy = 0; }
    } else {
      if (S.mode === 'air') S.vy -= (S.vy > 0 ? 27 : 31) * dt; S.vy = Math.max(S.vy, -46); S.y += S.vy * dt;
      if (S.y <= sol && S.vy <= 2) { const f = -S.vy, vol = S.mode === 'vol'; S.y = sol; S.vy = 0; S.mode = eau && !S.planche ? 'nage' : 'sol'; S.bond = 0; evt(S.mode === 'nage' ? 'plouf' : 'pose', f, vol); if (ap?.geyser && !S.planche) { S.lance(27); evt('geyser', ap.geyser); } } else if (S.y > 175) { S.y = 175; S.vy = Math.min(0, S.vy); }
    }
    if ((S.mode === 'sol') && ap?.geyser && !S.planche) { S.lance(27); evt('geyser', ap.geyser); }
  };
  return S;
}
