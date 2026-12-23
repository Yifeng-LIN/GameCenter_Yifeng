// La vue reste derrière le caneton. Seule la main du joueur la tourne (touches, stick, souris, doigt) :
// ni les murs, ni les glissades, ni les escaliers ne la font bouger.
// Repère : la caméra est du côté (sin yaw, cos yaw) du caneton ; il avance donc vers (−sin yaw, −cos yaw).
const TOUR = 2.3, RECUL = 0.55, borne = (v) => Math.max(-1, Math.min(1, v));

// I : { x, y } du stick ou des touches (y < 0 : avancer). Rend la direction de marche et le cap du caneton.
export function conduis(cam, I, dt) {
  const x = borne(I.x * 1.42), y = borne(I.y * 1.42); cam.tour = (cam.tour || 0) + (x - (cam.tour || 0)) * Math.min(1, dt * 12); if (Math.abs(cam.tour) < 0.01) cam.tour = 0;
  cam.yaw -= cam.tour * TOUR * dt; const v = y < 0 ? -y : -y * RECUL, s = Math.sin(cam.yaw), c = Math.cos(cam.yaw);
  return { x: -s * v, z: -c * v, cap: Math.abs(x) > 0.05 || Math.abs(y) > 0.05 ? Math.atan2(-s, -c) : null };
}
// marche demandée d’un clic : le caneton se tourne vers le point, puis avance. (dx, dz) : ce qu’il reste à parcourir.
export function vaVers(cam, dx, dz, dt, v = 1) {
  let e = Math.atan2(-dx, -dz) - cam.yaw; e = Math.atan2(Math.sin(e), Math.cos(e)); cam.tour = 0; cam.yaw += Math.sign(e) * Math.min(Math.abs(e), TOUR * 1.25 * dt);
  const s = Math.sin(cam.yaw), c = Math.cos(cam.yaw), a = Math.max(0, Math.cos(e)) ** 3 * v; return { x: -s * a, z: -c * a, cap: Math.atan2(-s, -c) };
}
