// Le moteur des petits mondes (le bureau, le potager) : même image, mêmes canetons, mêmes défis que la Cité,
// mais une seule histoire courte, faite d’étapes qui s’enchaînent.
import * as THREE from 'three';
import { Renderer } from './render.js';
import { U } from './gfx/shared.js';
import { loadKit, updateFlora, setFloraQuality } from './gfx/flora.js';
import { loadHabitants, setHabitantsQuality } from './npc.js';
import { Duck, loadDuck } from './duck.js';
import { Panel } from './panel.js';
import { pollInput, players } from './input.js';
import { IS_TOUCH, initTouch, touchFrame } from './touch.js';
import { sfx, say, stopSay, settings, saveSettings, unlockAudio } from './audio.js';
import { cameraControls, cleanScreen } from '../demo/camctl.js';
import { repere, pleinEcran, photoCiel } from './repere.js';
import { conduis, vaVers } from './derriere.js';
import { coupe } from './coupe.js';

const $ = (id) => document.getElementById(id);
const fr = (t) => String(t).replace(/ ([!?:;»])/g, '\u202f$1').replace(/« /g, '«\u202f').replace(/(\d) \/ (\d)/g, '$1\u202f/\u202f$2');
const CSS = `#hud{align-items:center}#heure,#etoiles{flex:none}#goal{font-size:18px;max-width:min(680px,58vw);line-height:1.35}#heure{font-weight:900;font-size:20px;white-space:nowrap}#etoiles{white-space:nowrap;font-size:17px;letter-spacing:1px}
#bulle{position:fixed;left:50%;bottom:18%;transform:translate(-50%,20px);max-width:min(720px,92vw);z-index:14;background:#fffdf7;border:4px solid #fff;border-radius:22px;box-shadow:0 12px 40px #0004;padding:14px 20px;font-size:20px;line-height:1.45;font-weight:700;opacity:0;transition:.25s;pointer-events:none}
#bulle.show{opacity:1;transform:translate(-50%,0)}#bulle b{color:#5a3fd1}body.mouseui #touchui{display:none!important}#tBook,#tBack{display:none!important}
#prompt{visibility:hidden;pointer-events:none!important}body:not(.touch) #hud{right:auto;max-width:calc(50vw - 200px);flex-wrap:wrap}
#noir{position:fixed;inset:0;background:#0b1530;opacity:0;pointer-events:none;transition:opacity .5s;z-index:16}#noir.show{opacity:1}
body:not(.touch) #btnSon,body:not(.touch) #hud #retour{display:none}#btnVoix{font-size:15px;padding:6px 10px}
#retour{position:static;text-decoration:none;color:inherit}
body.clean #bulle{bottom:auto;top:72px;font-size:16px;padding:9px 14px;max-width:70vw}@media(max-height:520px){#bulle{font-size:16px;padding:9px 14px}}
body:has(.ov.show) #toast,body:has(.ov.show) #bulle{display:none}#fin ul{margin:8px 0 0;padding:0;list-style:none;display:grid;gap:4px}#fin li{font-size:18px;font-weight:700}`;

export async function petitMonde({ id, nom, k = 1, dist = 14, vise = 3.7, vitesse = 9.5, ombre = 44, kits = ['nature'], bras = {}, fp = 3.4 }) {
  const st = document.createElement('style'); st.textContent = CSS; document.head.append(st);
  const ui = document.createElement('div'); ui.style.display = 'contents';
  ui.innerHTML = `<div id="hud"><div class="chip" id="heure"></div><div class="chip" id="goal"></div><div class="chip" id="etoiles"></div><div class="spacer"></div><button class="hb" id="btnVoix"></button><button class="hb" id="btnSon"></button><a class="hb" id="retour" href="../">🏠 Accueil</a></div>
<div id="prompt"></div><div id="toast"></div><div id="bulle"></div><div id="noir"></div><a id="back" href="../" style="display:none"></a>
<div class="ov" id="intro"><div class="card"><h2></h2><div class="big"></div><button class="go"></button></div></div>
<div class="ov" id="fin"><div class="card"><h2></h2><div class="big"></div><button class="go" id="finGo">Rejouer</button> <a class="go" href="../" style="display:inline-block;text-decoration:none;background:#e7ebf3;box-shadow:0 6px 0 #b9c0cf;color:#333">🏠 Autres jeux</a></div></div>`;
  document.body.append(ui);
  const scene = new THREE.Scene(); scene.fog = new THREE.Fog(0xc9dbe6, 140, 520);
  const camera = new THREE.PerspectiveCamera(50, innerWidth / innerHeight, 0.3 * Math.max(0.3, k), 1500);
  const R = new Renderer($('view'), scene, camera);
  const taille = () => { camera.aspect = innerWidth / innerHeight; camera.fov = camera.aspect < 1 ? 66 : 50; camera.updateProjectionMatrix(); }; addEventListener('resize', taille); taille();
  if (settings.quality) R.setQuality(settings.quality);
  const hemi = new THREE.HemisphereLight(0xdff3ff, 0x6f7a62, 0.15), sun = new THREE.DirectionalLight(0xffe9c4, 3.6); scene.add(hemi, sun, sun.target);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -ombre, right: ombre, top: ombre, bottom: -ombre, near: 1, far: 320 }); sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.05; sun.shadow.radius = 2.2;
  R.mAO.uniforms.uR.value = Math.max(0.45, 1.5 * k);
  await Promise.all([kits.length ? loadKit(...kits) : 0, loadHabitants(), loadDuck()]);
  const q = (v) => { setFloraQuality(v); setHabitantsQuality(v); }; q(R.quality); R.onQuality = q;

  const ducks = [
    new Duck({ shell: 0x4fa9ea, beak: 0xffb21a, eye: 0xff7d1a, feet: 0xffb21a, sole: 0x2456c9, name: 'Bleuet' }),
    new Duck({ shell: 0xffc92e, beak: 0xf2571d, eye: 0x7a5cff, feet: 0xf2571d, sole: 0x6a4be0, name: 'Citron' }),
  ];
  ducks.forEach((d) => { d.root.scale.setScalar(k); scene.add(d.root); });

  const G = { id, nom, THREE, scene, camera, R, U, ducks, sun, hemi, k, etat: 'intro', t: 0, anim: [], solides: [], cibles: [], toujours: [], etapes: [], n: 0, sfx, say, bouge: null, sol: () => 0, mur: null, onEtape: null };
  window.__petit = G;
  const panel = G.panel = new Panel();
  let apres = null; panel.onClose = (ok) => { G.etat = 'jeu'; panel.el.querySelector('#pwinbtn').blur(); if (ok && apres) { const f = apres; apres = null; f(); } };
  G.defi = (def, f) => { apres = f; G.etat = 'panel'; const c = $('pwinbtn'); c.innerHTML = 'Continuer <span class="kh">(A / Espace)</span>'; ducks.forEach((d) => d.vel.set(0, 0, 0)); $('prompt').classList.remove('show'); $('bulle').classList.remove('show'); panel.show(def, { twoPlayer: false, replay: false }); };

  // ---------- messages ----------
  let tt = 0, tb = 0; G.toast = (s, ms = 2600) => { const e = $('toast'); e.textContent = fr(s); e.classList.add('show'); clearTimeout(tt); tt = setTimeout(() => e.classList.remove('show'), ms); };
  G.dit = (qui, s, ms = 5200) => { const e = $('bulle'); e.innerHTML = `<b>${qui} :</b> ${fr(s)}`; e.classList.add('show'); clearTimeout(tb); tb = setTimeout(() => e.classList.remove('show'), ms); say(s); };
  G.but = (s) => { $('goal').innerHTML = fr(s); };
  G.heure = (s) => { $('heure').textContent = '🕘 ' + s; };
  const son = () => { $('btnVoix').textContent = settings.voice ? '🗣 Voix ✓' : '🗣 Voix ✗'; $('btnSon').textContent = settings.sound ? '🔊' : '🔈'; };
  $('btnVoix').addEventListener('click', () => { settings.voice = !settings.voice; if (!settings.voice) stopSay(); saveSettings(); son(); }); $('btnSon').addEventListener('click', () => { settings.sound = !settings.sound; saveSettings(); son(); }); son();

  // ---------- commandes ----------
  initTouch(); if (!IS_TOUCH) document.body.classList.remove('mouseui');
  const cam = G.cam = cameraControls($('view'), { yaw: 0, onClick: (e) => clic(e.clientX, e.clientY) });
  if (IS_TOUCH) cleanScreen({ title: () => `${$('heure').textContent}  ${$('goal').textContent}`, items: () => [['👁 Yeux du caneton', () => cam.toggleFP()], [$('btnVoix').textContent, () => $('btnVoix').click(), true], [settings.sound ? '🔊 Son : oui' : '🔈 Son : non', () => $('btnSon').click(), true], ['🧭 GPS', () => RP.carte(true)], ...(document.fullscreenEnabled ? [['⛶ Plein écran', pleinEcran]] : []), ['🏠 Autres jeux', () => { location.href = '../'; }]], map: () => null });
  addEventListener('pointerdown', unlockAudio, { once: true }); addEventListener('keydown', unlockAudio, { once: true });
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), plan = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), v = new THREE.Vector3();
  let vers = null; function clic(x, y) {
    if (G.etat !== 'jeu') return; ndc.set(x / innerWidth * 2 - 1, 1 - y / innerHeight * 2); ray.setFromCamera(ndc, camera); plan.constant = -ducks[0].pos.y; if (!ray.ray.intersectPlane(plan, v)) return;
    vers = { x: v.x, z: v.z, t: 0 }; for (const c of [...G.cibles, ...G.toujours]) if (Math.hypot(c.pos.x - v.x, c.pos.z - v.z) < 5 * k) { vers.x = c.pos.x; vers.z = c.pos.z; vers.c = c; } sfx.click();
  }

  // ---------- marche ----------
  const RD = 1.72 * k; // du centre au bout du bec : rien du caneton n’entre dans un mur, même en tournant
  function libre(p, x, z) { // glisse le long des obstacles ronds, puis des murs du monde
    p.x = x; p.z = z; for (const c of G.solides) { const dx = p.x - c.x, dz = p.z - c.z, m = c.r + RD; if (dx > m || dx < -m || dz > m || dz < -m) continue; const l = Math.hypot(dx, dz); if (l < m && l > 1e-5) { p.x = c.x + dx / l * m; p.z = c.z + dz / l * m; } } if (G.mur) G.mur(p, RD);
  }
  const essai = { x: 0, z: 0 }, passe = (x, z) => { libre(essai, x, z); return Math.hypot(essai.x - x, essai.z - z) < 0.05 * k; };
  const lieux = () => { const L = G.cibles.map((c) => ({ x: c.pos.x, z: c.pos.z, ic: '⭐', nom: c.label })), v = G.toujours.map((c) => ({ x: c.pos.x, z: c.pos.z, ic: c.ic || '🔁', nom: c.nom || c.label })); return [...(G.lieux ? G.lieux() : []), ...L, ...v].map((l) => ({ ...l, ...ico(l.nom, l.ic) })); }, ico = (t, d = '⭐') => { const m = String(t).replace(/<[^>]+>/g, '').match(/^(\p{Extended_Pictographic}\uFE0F?)\s*(.*)$/u); return m ? { ic: m[1], nom: m[2] } : { ic: d, nom: String(t) }; };
  const RP = G.RP = repere({ THREE, scene, camera, k, sol: (x, z) => G.sol(x, z), libre: passe, pas: 1.3 * k, metre: G.metre || (k < 0.5 ? 1 : 0.3), touches: ['avancer', 'tourner', 'regarder', 'sauter', 'agir', 'carte', 'plein', 'aide'], aide: { titre: nom, montre: () => G.etat === 'jeu' || G.etat === 'panel', lignes: [[IS_TOUCH ? '' : '🖱️', 'un clic sur le sol ou sur quelqu’un : le caneton y va']].filter((l) => l[0]) }, gps: { vue: 75 * k, lieux, fond: () => { const c = [...G.cibles, ...G.toujours, ...(G.lieux ? G.lieux() : [])], P = c.map((q) => q.pos || q).concat([ducks[0].pos]), m = 26 * k, b = G.cadre || [Math.min(...P.map((p) => p.x)) - m, Math.min(...P.map((p) => p.z)) - m, Math.max(...P.map((p) => p.x)) + m, Math.max(...P.map((p) => p.z)) + m]; return photoCiel(THREE, R.r, scene, b, { haut: G.plafond || 120, avant: () => { ducks.forEach((d) => { d.root.visible = false; }); RP.voir(false); U.uHero.value.y = -999; U.uCoupe.value = 0; const f = U.uFogP.value.w; U.uFogP.value.w = 0; RP.f = f; }, apres: () => { ducks.forEach((d) => { d.root.visible = true; }); RP.voir(true); U.uFogP.value.w = RP.f; } }); } } });
  const f0 = vitesse / 9.5; const pas = (d, dx, dz) => libre(d.pos, d.pos.x + dx * f0, d.pos.z + dz * f0);
  G.vaA = (x, z, face) => { ducks[0].pos.set(x, G.sol(x, z), z); ducks[1].pos.set(x + 3.4 * k * Math.cos(face || 0), G.sol(x, z), z - 3.4 * k * Math.sin(face || 0)); ducks.forEach((d) => { d.facing = face || 0; d.vel.set(0, 0, 0); }); cam.yaw = (face || 0) + Math.PI; vise0 = true; };

  // ---------- étapes ----------
  const cle = 'duckcity.' + id; const lire = () => { try { return JSON.parse(localStorage.getItem(cle) || '{}') || {}; } catch { return {}; } }, ecrire = (o) => { try { localStorage.setItem(cle, JSON.stringify({ ...lire(), ...o })); } catch { /* sans mémoire */ } };
  const etoiles = () => { $('etoiles').textContent = G.etapes.map((_, i) => (i < G.n ? '★' : '☆')).join(''); };
  // Sauvegarde automatique : l’étape, ce qui est déjà fait dans l’étape (G.garde) et la place du caneton
  let fini = false; const place = () => { const d = ducks[0], a = [d.pos.x, d.pos.z, d.facing].map((v) => Math.round(v * 100) / 100); return a.every(Number.isFinite) ? a : null; };
  G.garde = (o) => ecrire({ fait: { n: G.n, ...o } }); G.sauve = () => { if (!fini && (G.etat === 'jeu' || G.etat === 'panel')) ecrire({ p: place() }); };
  setInterval(G.sauve, 3000); addEventListener('pagehide', G.sauve); document.addEventListener('visibilitychange', () => { if (document.hidden) G.sauve(); });
  G.etape = (n, fait = null) => {
    G.n = n; etoiles(); ecrire({ n: n % G.etapes.length, max: Math.max(lire().max || 0, n), total: G.etapes.length, fait }); const e = G.etapes[n]; if (!e) { fini = true; ecrire({ p: null }); G.cibles = []; G.termine(); return; }
    G.heure(e.h); G.but(e.but); if (G.onEtape) G.onEtape(n, e); if (fait && e.reprend) e.reprend(fait); const f = () => { sfx.good(); G.etape(n + 1); };
    if (e.debut) e.debut(f); if (e.pos) G.cibles = [{ pos: e.pos, label: e.label, act: () => { if (e.defi) G.defi(e.defi, () => { if (e.fin) e.fin(); f(); }); else e.act(f); } }];
    if (document.body.classList.contains('clean')) { const b = $('bulle'); b.innerHTML = $('goal').innerHTML; b.classList.add('show'); clearTimeout(tb); tb = setTimeout(() => b.classList.remove('show'), 4200); } // téléphone : le but s’affiche un instant, puis laisse la place à l’image
  };
  G.termine = () => { G.etat = 'fin'; const o = G.texteFin(); $('fin').querySelector('h2').innerHTML = o.titre; $('fin').querySelector('.big').innerHTML = fr(o.html); $('fin').classList.add('show'); sfx.win(); say(o.voix || ''); };
  $('finGo').addEventListener('click', () => { fini = true; ecrire({ n: 0, fait: null, p: null }); location.reload(); });
  G.noir = (f) => { G.etat = 'attend'; $('noir').classList.add('show'); setTimeout(() => { f(); setTimeout(() => { $('noir').classList.remove('show'); if (G.etat === 'attend') G.etat = 'jeu'; }, 350); }, 520); };

  // ---------- image ----------
  const oeil = new THREE.Vector3(), vue = new THREE.Vector3(); let vise0 = true, prox = null, fpan = 0;
  const sx = new THREE.Vector3(), sy = new THREE.Vector3(), sc = new THREE.Vector3(), sd = new THREE.Vector3();
  function soleil() { // les ombres suivent le caneton, calées sur leurs pixels
    sx.crossVectors(sd.set(0, 1, 0), R.sunDir).normalize(); sy.crossVectors(R.sunDir, sx).normalize(); camera.getWorldDirection(sd); sd.y = 0; sd.normalize(); sc.copy(ducks[0].pos).addScaledVector(sd, ombre * 0.45);
    const p = ombre * 2 / 2048, a = sc.dot(sx), b = sc.dot(sy); sc.addScaledVector(sx, Math.round(a / p) * p - a).addScaledVector(sy, Math.round(b / p) * p - b); sun.target.position.copy(sc); sun.position.copy(sc).addScaledVector(R.sunDir, 140);
  }
  const cache = (x, z) => (G.cacheVue ? G.cacheVue(ducks[0].pos, x, z) : false);
  function cadre(dt) {
    const a = ducks[0].pos, m = vise0 ? 1 : 1 - Math.exp(-dt * 7), dehors = G.dedans ? bras.dedans || 0.6 : 1; oeil.x += (a.x - oeil.x) * m; oeil.z += (a.z - oeil.z) * m; oeil.y += (a.y + vise * k + ducks[0].y * k * 0.35 - oeil.y) * (vise0 ? 1 : m * 0.8);
    cam.update(dt); const p = Math.max(0.05, 0.26 + cam.pitch), L = dist * k * cam.zoom * dehors, c = Math.cos(p), y = cam.yaw; vue.set(oeil.x + Math.sin(y) * c * L, oeil.y + Math.sin(p) * L, oeil.z + Math.cos(y) * c * L);
camera.position.copy(vue); U.uHero.value.set(a.x, cam.fp ? -999 : a.y + 2.4 * k, a.z); coupe(camera, U.uHero.value, cache, dt, k, 2.25 * k); // un mur ne déplace pas la caméra : il s’efface
    camera.position.y = Math.max(camera.position.y, G.sol(camera.position.x, camera.position.z) + 0.8 * k); if (G.vueHaut) camera.position.y = Math.min(camera.position.y, G.vueHaut()); camera.lookAt(oeil); vise0 = false;
    cam.applyFP(camera, ducks[0].root, fp * k);
  }
  const timer = new THREE.Timer();
  G.pas = (dt) => {
    if (RP.pause(dt)) return;
    G.t += dt; const t = G.t; pollInput(dt); touchFrame(G.etat === 'jeu' ? 'play' : ''); const P = players, pr = (n) => P[0].pressed[n] || P[1].pressed[n];
    if (G.etat === 'intro') { if (pr('confirm')) $('intro').querySelector('.go').click(); } else if (G.etat === 'fin') { if (pr('confirm') && $('fin').classList.contains('show')) $('finGo').click(); } else if (G.etat === 'panel') panel.update(dt);
    const joue = G.etat === 'jeu', D = ducks[0], C = ducks[1]; let mx = 0, mz = 0;
    if (joue) {
      mx = Math.max(-1, Math.min(1, P[0].x + P[1].x)); mz = Math.max(-1, Math.min(1, P[0].y + P[1].y));
      D.cap = null; if (mx || mz || cam.tour) { vers = null; const m = conduis(cam, { x: mx, y: mz }, dt); mx = m.x; mz = m.z; D.cap = m.cap; }
      else if (vers) {
        const l = Math.hypot(vers.x - D.pos.x, vers.z - D.pos.z), R = vers.R ||= RP.chemin.cherche(D.pos.x, D.pos.z, vers.x, vers.z) || [[0, 0], [vers.x, vers.z]]; while (R.length > 2 && Math.hypot(R[1][0] - D.pos.x, R[1][1] - D.pos.z) < 1.2 * k) R.splice(1, 1);
        vers.t += dt; if (vers.t > 1.6) { if (Math.hypot(D.pos.x - vers.px, D.pos.z - vers.pz) < 0.4 * k) vers = null; else Object.assign(vers, { t: 0, px: D.pos.x, pz: D.pos.z }); } else if (vers.px === undefined) Object.assign(vers, { px: D.pos.x, pz: D.pos.z });
        if (vers && l < (vers.c ? 3 : 0.8) * k) { const c = vers.c; vers = null; if (c && (G.cibles.includes(c) || G.toujours.includes(c))) { c.act(); return; } }
        if (vers) { const m = vaVers(cam, R[1][0] - D.pos.x, R[1][1] - D.pos.z, dt); mx = m.x; mz = m.z; D.cap = m.cap; }
      }
      if ((P[0].pressed.jump || P[1].pressed.jump) && !prox && D.jump()) { sfx.jump(); RP.sait('sauter'); }
    }
    D.update(dt, mx, mz, t, pas);
    { const dx = D.pos.x - C.pos.x, dz = D.pos.z - C.pos.z, l = Math.hypot(dx, dz) || 1; let g = l > 4.4 * k ? Math.min(1.15, l / (7 * k)) : 0; if (l > 60 * k) C.pos.set(D.pos.x - dx / l * 4 * k, 0, D.pos.z - dz / l * 4 * k); C.update(dt, g * dx / l, g * dz / l, t + 1, pas); const e = Math.hypot(D.pos.x - C.pos.x, D.pos.z - C.pos.z), m = 2.4 * k; if (e < m && e > 1e-4) libre(C.pos, D.pos.x + (C.pos.x - D.pos.x) / e * m, D.pos.z + (C.pos.z - D.pos.z) / e * m); }
    for (const d of ducks) { const h = G.sol(d.pos.x, d.pos.z); d.pos.y += (h - d.pos.y) * Math.min(1, dt * 14); }
    for (const f of G.anim) f(dt, t); U.uTime.value = t;
    // but le plus proche, bulle d’action, flèche
    let bd = 4.6 * k; const vu = prox; prox = null; let but = null, md = 1e9; for (const c of [...G.cibles, ...G.toujours]) { const d = Math.hypot(c.pos.x - D.pos.x, c.pos.z - D.pos.z), r = (c.r || 4.6) * k; if (d < r && d < bd + 9) { bd = d; prox = c; } if (d < md && !c.cache) { md = d; but = c; } }
    if (!joue) prox = null; const pe = $('prompt'); pe.classList.toggle('show', !!prox); if (prox && prox !== vu) { if (!vu) D.quack(); }
    RP.action(prox ? { touche: prox.auto ? null : 'agir', txt: fr(prox.label), fait: () => prox && prox.act() } : null);
    RP.maj(dt, { de: D.pos, cap: D.facing, joue, yeux: cam.fp, but: but ? { x: but.pos.x, z: but.pos.z, r: but.r, ...ico(but.label) } : null });
    if (joue && prox && pr('confirm')) prox.act();
    cadre(dt); soleil();
  };
  G.image = () => { updateFlora(camera); R.render(); };
  G.boucle = () => { requestAnimationFrame(G.boucle); timer.update(); const b = timer.getDelta(); G.pas(Math.min(0.05, b)); if (G.etat !== 'panel') { R.rythme(b); G.image(); fpan = 0; } else if (++fpan < 3 || !(fpan % 90)) G.image(); };
  // écran de départ
  G.debut = ({ titre, html, bouton = 'C’est parti !' }) => {
    const I = $('intro'), { n = 0, fait, p } = lire(), deja = n > 0 || !!p, go = I.querySelector('.go'); I.querySelector('h2').innerHTML = titre; I.querySelector('.big').innerHTML = fr(html); go.innerHTML = deja ? (n ? `▶ Reprendre (${n} sur ${G.etapes.length})` : '▶ Reprendre') : bouton; I.classList.add('show');
    const part = (m, suite) => { unlockAudio(); I.classList.remove('show'); G.etat = 'jeu'; sfx.quack(); G.etape(m, suite && fait && fait.n === m ? fait : null); if (suite && p && p.every(Number.isFinite)) { G.vaA(...p); ducks.forEach((d) => pas(d, 0, 0)); G.toast('💾 Partie retrouvée ! Tout s’enregistre tout seul.', 3200); } G.sauve(); }; go.addEventListener('click', () => part(Math.min(n, G.etapes.length - 1), true));
    if (deja) { const b = document.createElement('button'); b.className = 'go'; b.style.cssText = 'margin-left:10px;background:#e7ebf3;box-shadow:0 6px 0 #b9c0cf;color:#333'; b.textContent = 'Recommencer au début'; b.addEventListener('click', () => part(0)); go.after(b); }
    $('loading').remove(); etoiles(); G.heure(G.etapes[0].h); G.but(G.etapes[0].but); G.boucle();
  };
  return G;
}

// étiquette flottante, lisible de loin
export function etiquette(texte, { w = 6, bord = '#ffd23f', y = 0 } = {}) {
  const c = document.createElement('canvas'); c.width = 640; c.height = 128; const g = c.getContext('2d'); let z = 58; g.font = `900 ${z}px Nunito,"Segoe UI",Arial`; while (g.measureText(texte).width > 570 && z > 30) g.font = `900 ${--z}px Nunito,"Segoe UI",Arial`; const l = g.measureText(texte).width + 62;
  g.fillStyle = '#fffffff2'; g.strokeStyle = bord; g.lineWidth = 9; g.beginPath(); g.roundRect(320 - l / 2, 8, l, 112, 56); g.fill(); g.stroke(); g.fillStyle = '#1f2a44'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(texte, 320, 67);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthWrite: false, toneMapped: false })); s.scale.set(w, w / 5, 1); s.position.y = y; s.renderOrder = 4; return s;
}
