// Les repères communs à tous les jeux où l’on marche : où aller, quelle touche, plein écran, GPS.
//   const RP = repere({ THREE, scene, camera, k, sol, libre, pas, ... });
//   RP.maj(dt, { de, but, via, joue })   à chaque image
//   RP.action({ touche: 'agir', txt: 'Parler à M. Koko', fait })   ou RP.action(null)
// via peut aussi être une fonction (but) => points, appelée aussi pour un lieu choisi sur le GPS. RP.barre(ids, perso) change les touches montrées en bas.
// de : { x, y, z } le caneton. but : { x, y, z, nom, ic, r } ou null. via : point de passage donné par le jeu (sinon le chemin est cherché ici).
// La musique suit le jeu toute seule (voir « airs » plus bas). Un jeu peut choisir : aide: { humeur: () => ['foret', 'oiseaux vent', 'herbe'] } (musique, ambiance, bruit des pas).
//   if (RP.pause(dt)) return;            au début de la boucle : le « ? » met le jeu en pause
import { IS_TOUCH } from './touch.js';
import { ecranPropre } from './propre.js';
import { players, pollInput, padSnapshot, keyLabel } from './input.js';
import { stopSay, settings, saveSettings, sfx, musique, ambiance, reglePause, reveilAuto } from './audio.js';
import { vie } from './vie.js';

const CSS = `
.rp{font-family:"Nunito","Segoe UI",system-ui,sans-serif}
#rpBou{position:fixed;left:50%;top:max(10px,env(safe-area-inset-top));transform:translateX(-50%);z-index:12;display:none;align-items:center;gap:10px;padding:5px 16px 5px 5px;border:0;border-radius:999px;background:#14243de0;color:#fff;font-weight:900;font-size:18px;line-height:1.15;text-align:left;width:max-content;max-width:clamp(250px,calc(100vw - 620px),460px);cursor:pointer}
#rpBou.on{display:flex}#rpBou i{flex:none;width:46px;height:46px;border-radius:50%;background:#ffd23f;display:grid;place-items:center}#rpBou svg{width:32px;height:32px;display:block}
#rpBou span{overflow:hidden;text-overflow:ellipsis;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical}#rpBou em{flex:none;font-style:normal;color:#ffd23f;font-variant-numeric:tabular-nums}
#rpBou.la i{background:#5fd38a}
/* la bulle de touche : à côté du caneton, jamais dessus */
.rp{--g:clamp(92px,10vw,200px)}
#rpAct{position:fixed;left:calc(50% + var(--g));bottom:max(76px,11vh);max-width:min(400px,calc(50vw - var(--g) - 212px));transform:translateY(12px);transform-origin:0 100%;text-align:left;line-height:1.15;z-index:14;display:flex;align-items:center;gap:10px;border:0;border-radius:20px;padding:11px 20px;background:#fffdf7;color:#14243d;font-weight:900;font-size:20px;box-shadow:0 8px 22px #0004;opacity:0;pointer-events:none;transition:opacity .16s,transform .3s;cursor:pointer}
#rpAct.on{opacity:1;pointer-events:auto;transform:none}#rpAct.on.vu{transform:scale(.8)}#rpAct.on.vu.info{opacity:.86}#rpAct:hover{background:#ffd23f}#rpAct.gauche{left:auto;right:calc(50% + var(--g));transform-origin:100% 100%;max-width:min(400px,calc(50vw - var(--g) - 16px))}body.rpn #rpAct{max-width:min(400px,calc(50vw - var(--g) - 16px))}#rpAct.vu kbd{animation:none}#rpAct kbd{flex:none}
.rp kbd,#rpBar kbd{display:inline-block;min-width:1.7em;padding:1px 8px;border-radius:8px;background:#e9eef6;border:2px solid #c6d1df;border-bottom-width:4px;color:#14243d;font:inherit;font-weight:900;text-align:center}
.rp kbd.a{background:#3ecf6a;border-color:#2a9c4d;color:#fff;border-radius:50%}.rp kbd.x{background:#4aa3ff;border-color:#2b78c8;color:#fff;border-radius:50%}
#rpAct kbd{animation:rpb 1s infinite}@keyframes rpb{50%{transform:translateY(3px);border-bottom-width:2px}}
/* la barre des touches : légère, et rangée toute seule quand l’enfant a trouvé les touches */
#rpBar{position:fixed;left:max(12px,env(safe-area-inset-left));bottom:12px;z-index:10;display:none;flex-wrap:wrap;gap:4px 14px;max-width:min(760px,calc(100vw - 340px));padding:5px 12px;border-radius:14px;background:#14243d94;color:#fff;font-size:14px;font-weight:800;pointer-events:none;transition:opacity .35s,transform .35s,visibility .35s}
#rpBar.on{display:flex}#rpBar.plie{opacity:0;visibility:hidden;transform:translate(30px,10px) scale(.96)}#rpBar span{display:flex;align-items:center;gap:4px;white-space:nowrap;transition:opacity .3s}#rpBar span.fait{opacity:.45}
#rpBar kbd{font-size:13px;padding:0 5px;border-width:1px;border-bottom-width:2px}
#rpCoin{position:fixed;right:max(14px,env(safe-area-inset-right));bottom:max(14px,env(safe-area-inset-bottom));z-index:13;display:flex;gap:8px;align-items:flex-end}
#rpCoin button{width:48px;height:48px;border:0;border-radius:15px;background:#14243dc7;color:#fff;font-size:23px;font-weight:900;cursor:pointer}#rpCoin button{position:relative}#rpCoin button:hover{background:#1f78d6}#rpCoin button.on{background:#14243dc7;box-shadow:inset 0 0 0 3px #7ab8ff}#rpCoin button u,#rpAide u{position:absolute;right:-5px;top:-7px;min-width:18px;padding:0 3px;border-radius:6px;background:#e9eef6;color:#14243d;font:900 12px/17px "Nunito","Segoe UI",sans-serif;text-decoration:none;text-align:center;box-shadow:0 1px 3px #0005}#rpAide u{top:auto;bottom:-7px}.rpt #rpAide u,.rpt #rpCoin u{display:none}
#rpMini{width:176px;height:176px;border-radius:50%;border:4px solid #fff;box-shadow:0 6px 20px #0004;cursor:pointer;background:#cfe3c4}
@media (min-width:1600px){#rpAct{font-size:24px}#rpBar{font-size:16px;max-width:min(960px,calc(100vw - 340px))}#rpBar kbd{font-size:15px}#rpBou{font-size:20px}}
@media (max-width:1240px),(max-height:600px){#rpMini{width:138px;height:138px}#rpAct{max-width:min(400px,calc(50vw - var(--g) - 172px))}#rpBar{max-width:calc(100vw - 292px);gap:4px 11px;font-size:13px}#rpAct{font-size:18px;padding:8px 15px}}
#rpGps{position:fixed;inset:0;z-index:45;display:none;background:#0b1a30d9;padding:max(12px,env(safe-area-inset-top)) max(12px,env(safe-area-inset-right)) max(12px,env(safe-area-inset-bottom)) max(12px,env(safe-area-inset-left));gap:14px;align-items:stretch;justify-content:center;color:#fff}
#rpGps.on{display:flex}#rpGps canvas{flex:0 1 auto;min-width:0;border-radius:20px;background:#cfe3c4;cursor:pointer;touch-action:none}
#rpGps .co{flex:0 0 270px;display:flex;flex-direction:column;gap:10px;min-height:0}#rpGps h2{margin:0;font-size:26px;font-weight:900}#rpGps .li{overflow:auto;display:grid;gap:7px;align-content:start;flex:1}
#rpGps button{font:inherit;font-weight:800;font-size:16px;border:0;border-radius:13px;padding:9px 12px;text-align:left;background:#ffffff24;color:#fff;cursor:pointer}#rpGps button.vu{background:#ffd23f;color:#14243d}#rpGps button.f{background:#ffd23f;color:#14243d;text-align:center;font-size:18px}#rpGps button:focus-visible{outline:4px solid #7ab8ff}
@media (orientation:portrait) and (max-width:820px){#rpGps{flex-direction:column}#rpGps .co{flex:1 1 0}}
@media (max-height:520px){#rpBou{font-size:15px;padding:3px 12px 3px 3px}#rpBou i{width:36px;height:36px}#rpBou svg{width:25px;height:25px}#rpAct{bottom:72px;font-size:17px;padding:8px 14px}#rpGps .co{flex-basis:210px}#rpGps h2{font-size:19px}}
.rpt #rpBou span{display:none}.rpt #rpBou.dit span{display:-webkit-box}.rpt #rpBou{max-width:62vw}.rpt #rpAct{font-size:17px;padding:8px 14px;bottom:max(24px,env(safe-area-inset-bottom));max-width:calc(50vw - var(--g) - 200px)}.rpt #rpCoin{display:none}
.rpt.rpp #rpAct{bottom:210px;left:50%;right:auto;max-width:92vw;transform:translate(-50%,12px);transform-origin:50% 100%}.rpt.rpp #rpAct.on{transform:translate(-50%,0)}.rpt.rpp #rpAct.on.vu{transform:translate(-50%,0) scale(.85)}
@media (max-height:520px){.rpt #rpAct{bottom:16px}}
#rpAide{position:fixed;right:max(14px,env(safe-area-inset-right));top:max(12px,env(safe-area-inset-top));z-index:44;width:48px;height:48px;border:3px solid #fff;border-radius:50%;background:#1f78d6;color:#fff;font-size:26px;line-height:1;font-weight:900;padding:0;cursor:pointer;box-shadow:0 4px 14px #0004;display:none}#rpAide.on{display:block}#rpAide:hover{background:#ffd23f;color:#14243d}
#rpPause{position:fixed;inset:0;z-index:60;display:none;align-items:center;justify-content:center;background:#0b1a30b8;padding:max(10px,env(safe-area-inset-top)) max(10px,env(safe-area-inset-right)) max(10px,env(safe-area-inset-bottom)) max(10px,env(safe-area-inset-left));color:#14243d}#rpPause.on{display:flex}
#rpPause .c{background:#fffdf7;border-radius:26px;padding:20px 26px;width:min(660px,100%);max-height:100%;overflow:auto;box-shadow:0 26px 70px #0007;touch-action:pan-y;max-width:none}#rpPause h2{margin:0 0 4px;font-size:28px;line-height:1.1;font-weight:900}#rpPause p{margin:0 0 12px;font-size:18px;font-weight:700;line-height:1.35}
#rpPause dl{display:grid;grid-template-columns:auto 1fr;gap:9px 18px;align-items:center;margin:0 0 16px;font-size:17px;font-weight:700;line-height:1.3}#rpPause dt{white-space:nowrap}#rpPause dt kbd{margin-right:3px}#rpPause dd{margin:0}
#rpPause .b{display:flex;gap:10px;flex-wrap:wrap}#rpPause .b>*,#rpPause .b .r{font:inherit;font-weight:900;font-size:19px;border:0;border-radius:15px;padding:12px 20px;background:#e7edf6;color:#14243d;text-decoration:none;cursor:pointer}#rpPause .b button:focus-visible{outline:4px solid #7ab8ff}#rpPause .b .p{background:#ffd23f;flex:1 0 auto}#rpPause .b .r{font-size:16px;padding:12px 14px}#rpPause .b .r.non{color:#6b788c;background:#f1f3f7}
#rpPause .b{position:sticky;bottom:-20px;background:#fffdf7;padding:8px 0 4px}@media (min-width:860px){#rpPause .c{width:min(900px,100%)}#rpPause dl{grid-template-columns:auto 1fr auto 1fr}}
@media (max-height:520px){#rpPause .c{padding:12px 18px;width:min(820px,100%)}#rpPause h2{font-size:21px}#rpPause p{font-size:15px;margin-bottom:8px}#rpPause dl{grid-template-columns:auto 1fr auto 1fr;gap:6px 12px;font-size:14px;margin-bottom:10px}#rpPause .b>*,#rpPause .b .r{font-size:15px;padding:8px 12px}}
body.rpq #hud{right:76px}body.rpq #coin{right:calc(max(14px,env(safe-area-inset-right)) + 58px)}body.rpq #mnuBtn{right:calc(max(14px,env(safe-area-inset-right)) + 56px)}body.rpq #panel .ph{padding-right:58px}
.rpt.rpp #rpBou{top:calc(max(12px,env(safe-area-inset-top)) + 56px);max-width:86vw}
body.rpx #rpBou,body.rpx #rpAct,body.rpx #rpBar,body.rpx #rpCoin{display:none!important}`;
const el = (h) => { const t = document.createElement('template'); t.innerHTML = h.trim(); return t.content.firstChild; };

// ---------- les touches, nommées selon ce que le joueur tient en main ----------
const clav = (...c) => c.map((q) => `<kbd>${q}</kbd>`).join('');
const TOUCHES = {
  agir: { c: () => clav('E'), m: '<kbd class="a">A</kbd>', d: '👆' }, sauter: { c: () => clav('Espace'), m: '<kbd class="x">X</kbd>', d: '👆' },
  avancer: { c: () => clav(keyLabel('KeyW'), keyLabel('KeyS')), m: '<kbd>stick gauche</kbd>', d: '<kbd>▲▼ à droite</kbd>' }, tourner: { c: () => clav(keyLabel('KeyA'), keyLabel('KeyD')), m: '<kbd>stick gauche</kbd>', d: '<kbd>◀▶ à gauche</kbd>' },
  regarder: { c: () => '🖱️', m: '<kbd>stick droit</kbd>', d: '☝️' }, courir: { c: () => clav('Maj'), m: '<kbd>LB</kbd>', d: '' }, plein: { c: () => clav('F'), m: '⛶', d: '⛶' }, carte: { c: () => clav('G'), m: '🧭', d: '🧭' }, aide: { c: () => clav('H'), m: '<kbd>Select</kbd>', d: '☰' },
};
const NOMS = { avancer: 'avancer, reculer', tourner: 'tourner', regarder: 'regarder', sauter: 'sauter', agir: 'agir', courir: 'courir', carte: 'GPS', plein: 'plein écran', aide: 'aide' };
let manette = false; const main = () => { if (players.some((p) => p.usingPad)) manette = true; return manette && padSnapshot().length ? 'm' : IS_TOUCH ? 'd' : 'c'; };
addEventListener('keydown', () => { manette = false; });
export const touche = (id, perso) => { const t = { ...TOUCHES[id], ...perso }, v = t[main()]; return typeof v === 'function' ? v() : v; };

// ---------- airs : la musique, l’ambiance et le bruit des pas de chaque endroit ----------
const COURSES = [[/descente|luge/, ['course', 'vent', 'neige']], [/4x4/, ['course', 'vent oiseaux', 'herbe']], [/vedette/, ['course', 'mer mouettes', 'bois']], [/boules|tamponneuses/, ['chantier', 'vent', 'neige']], [/russes/, ['course', 'vent', 'metal']], [/roue/, ['nuit', 'grillons vent', 'metal']], [/parapente/, ['jardin', 'vent', 'herbe']], [/grotte/, ['mer', 'gouttes', 'pierre']], [/îles du ciel/, ['ville', 'vent oiseaux', 'herbe']], [/singes/, ['foret', 'mer oiseaux', 'bois']], [/parcours|traversée/, ['foret', 'oiseaux vent', 'bois']], [/./, ['course', 'oiseaux', 'pierre']]];
function air(titre) {
  const p = location.pathname, b = document.body.classList, jeu = b.contains('course');
  if (jeu) return COURSES.find((q) => q[0].test((titre || ' ').toLowerCase()))[1];
  if (/vacances/.test(p)) return ['village', 'oiseaux vent', 'pierre']; if (/jeu95/.test(p)) return ['balade', 'oiseaux ville', 'pierre']; if (/demo/.test(p)) return ['jardin', 'oiseaux ruisseau', 'herbe'];
  if (/bureau/.test(p)) return ['bureau', '', 'bois']; if (/campus/.test(p)) return ['bureau', 'oiseaux ville', 'pierre']; if (/eiffel/.test(p)) return b.contains('chantier') ? ['chantier', 'oiseaux ville', 'metal'] : ['balade', 'oiseaux ville', 'pierre'];
  if (/cite/.test(p)) return { forest: ['foret', 'oiseaux ruisseau', 'herbe'], ocean: ['mer', 'bulles profond', 'sable'] }[window.__duck?.world] || ['ville', 'oiseaux ville', 'pierre'];
  return ['ville', 'oiseaux', 'pierre'];
}

// ---------- « ? » en haut à droite, le même dans tous les jeux : pause, touches et explications ----------
const LONG = { avancer: 'avancer, reculer', tourner: 'tourner (la vue tourne avec toi)', regarder: 'glisser pour regarder autour', sauter: `${IS_TOUCH ? 'toucher l’image : ' : ''}sauter, pour monter ou passer un obstacle`, agir: 'agir : parler, entrer, ramasser', courir: 'courir', carte: 'ouvrir le GPS et choisir où aller', plein: 'plein écran', aide: 'ouvrir ou fermer cette aide' };
const DEFI = () => (main() === 'd' ? [['☝️', 'glisse ou touche directement dans l’image'], ['🗣', 'écouter la consigne'], ['✕', 'partir du défi']] : main() === 'm' ? [['<kbd>stick</kbd>', 'choisir, déplacer, régler'], ['<kbd class="a">A</kbd>', 'agir, valider'], ['<kbd>B</kbd>', 'partir du défi']] : [['🖱️', 'viser, glisser, cliquer dans l’image'], [clav('↑', '↓', '←', '→'), 'choisir, déplacer, régler'], [clav('E', 'Espace'), 'agir, valider'], [clav('Échap'), 'partir du défi']]);
// aide : { titre, but: () => texte, touches: [ids], lignes: [[touches en HTML, texte]] ou fonction, montre: () => bool, pause(v), retour }
// titre peut être une fonction ; plus : () => lignes ajoutées à la fin, selon le moment.
// Dans la boucle du jeu, avant tout le reste : if (A.pause(dt)) return;
export function pointAide(o = {}) {
  if (!document.getElementById('rpCss')) { const c = document.createElement('style'); c.id = 'rpCss'; c.textContent = CSS; document.head.append(c); }
  const body = document.body, bt = el('<button id="rpAide" class="rp" title="Pause et commandes (H)" aria-label="Pause et commandes">?<u>H</u></button>'), P = el('<div id="rpPause" class="rp" role="dialog" aria-label="Pause"><div class="c scroll"></div></div>'); body.append(bt, P); body.classList.add('rpq');
  const regle = (e, t, n) => `<button class="r${settings[e] ? '' : ' non'}" data-r="${e}" aria-pressed="${!!settings[e]}">${settings[e] ? t : '🔇'} ${n} : ${settings[e] ? 'oui' : 'non'}</button>`, reglages = () => regle('musique', '🎵', 'Musique') + regle('sound', '🔊', 'Son');
  let tAir = 0; const joueAir = (dt) => { if ((tAir -= dt) > 0) return; tAir = 0.5; let m = null; try { m = (typeof o.humeur === 'function' ? o.humeur() : o.humeur) || air(typeof o.titre === 'function' ? o.titre() : o.titre); } catch (e) { /* le jeu n’est pas encore prêt */ } if (!m) return; m = [].concat(m); musique(m[0], { auto: true }); ambiance(m[1] || '', { auto: true }); if (m[2]) vie.sol = m[2]; reglePause(en, !visible || document.querySelector('#panel.show') ? 0.55 : 1); reveilAuto(); };
  const propre = ecranPropre({ peut: peutPlein, bascule: pleinEcran }); preparePlein();
  let en = false, visible = false; const montre = () => o.montre?.() ?? true;
  function aide(v = !en) {
    if (v === en || (v && !montre())) return; en = v; tAir = 0; joueAir(0); P.classList.toggle('on', v); o.pause?.(v); if (!v) return; stopSay();
    const defi = document.querySelector('#panel.show'); // pendant un défi : sa consigne et ses commandes
    const titre = typeof o.titre === 'function' ? o.titre() : o.titre, ids = (o.touches || []).filter((i) => touche(i, o.perso?.[i])), L = defi ? DEFI() : typeof o.lignes === 'function' ? o.lignes(ids) : [...ids.map((i) => [touche(i, o.perso?.[i]), o.perso?.[i]?.long || o.perso?.[i]?.nom || LONG[i]]), ...(o.lignes || []), ...(o.plus?.() || [])], but = defi ? defi.querySelector('#pgoal')?.innerHTML : o.but?.();
    P.firstChild.innerHTML = `<h2>⏸ Pause${titre ? ` · ${titre}` : ''}</h2>${but ? `<p>${but}</p>` : ''}<dl>${L.map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join('')}</dl><div class="b"><button class="p">▶ Continuer</button><span class="rg" style="display:contents">${reglages()}</span><a href="${o.retour || '../'}">🧭 Carrefour des jeux</a></div>`;
    P.querySelector('.p').onclick = () => aide(false);
    P.querySelector('.rg').onclick = (e) => { const r = e.target.closest('[data-r]')?.dataset.r; if (!r) return; const b = r === 'sound' && (document.getElementById('btnSound') || document.getElementById('btnSon')); if (b) b.click(); else { settings[r] = !settings[r]; saveSettings(); } if (r === 'musique' && settings.musique && !settings.sound) { settings.sound = true; saveSettings(); } P.querySelector('.rg').innerHTML = reglages(); P.querySelector(`[data-r="${r}"]`).focus({ preventScroll: true }); sfx.open(); }; P.querySelector('.p').focus({ preventScroll: true });
  }
  for (const n of ['pointerdown', 'pointerup', 'click']) { bt.addEventListener(n, (e) => e.stopPropagation()); P.addEventListener(n, (e) => e.stopPropagation()); } bt.addEventListener('click', () => { bt.blur(); aide(); }); P.addEventListener('click', (e) => { if (e.target === P) aide(false); });
  addEventListener('keydown', (e) => { if (/INPUT|TEXTAREA/.test(document.activeElement?.tagName || '') && document.activeElement.type !== 'range') return; if (e.code === 'KeyH' && !e.repeat) { aide(); e.stopImmediatePropagation(); } else if (en) { if (e.code === 'Escape' && !e.repeat) aide(false); if (!['Enter', 'NumpadEnter', 'Space', 'Tab'].includes(e.code)) e.preventDefault(); e.stopImmediatePropagation(); } }, true);
  return { aide, get enPause() { return en; }, get vu() { return visible; }, pause(dt) {
    joueAir(dt);
    const v = montre(); if (v !== visible) { visible = v; bt.classList.toggle('on', v); } { const b = document.body.classList; propre.montre(v || (b.contains('jeu') && !b.contains('ecran'))); }
    if (!en) { if (v && players.some((p) => p.usingPad && p.pressed.help)) aide(true); return en; }
    pollInput(dt); if (players.some((p) => p.usingPad && (p.pressed.confirm || p.pressed.back || p.pressed.help))) { aide(false); for (const p of players) p.pressed = {}; } return true;
  } };
}

// ---------- plein écran : au premier geste, puis il reste, même quand on change de jeu ----------
// c’est la page d’entrée (index.html), autour du jeu, qui passe en plein écran : elle ne change jamais
const DOC = (() => { try { if (parent !== self && parent.document.getElementById('cadre')) return parent.document; } catch (e) { /* rien */ } return document; })();
// au doigt : plein écran à chaque ouverture ; seul le bouton ⛶ en sort, et jusqu’à la prochaine ouverture seulement
const racine = DOC.documentElement, peutPlein = !!racine.requestFullscreen, veut = (v) => { if (IS_TOUCH) { try { if (v === undefined) return sessionStorage.getItem('sansPlein') !== '1'; sessionStorage.setItem('sansPlein', v ? '0' : '1'); } catch (e) { /* rien */ } return true; } try { if (v === undefined) return localStorage.getItem('plein') !== '0'; localStorage.setItem('plein', v ? '1' : '0'); } catch (e) { /* rien */ } return true; };
const demande = () => { try { racine.requestFullscreen({ navigationUI: 'hide' }).catch(() => {}); } catch (e) { /* rien */ } };
export function pleinEcran() { if (!peutPlein) return; if (DOC.fullscreenElement) { veut(false); DOC.exitFullscreen(); } else { veut(true); demande(); } }
let ferme = false, prepare = false;
export function preparePlein() { // une seule fois par page
  if (prepare || !peutPlein) return; prepare = true; addEventListener('pagehide', () => { ferme = true; }); addEventListener('pageshow', () => { ferme = false; });
  const geste = (e) => { if (e.type === 'keydown' && (e.repeat || ['Escape', 'KeyF', 'Tab'].includes(e.code))) return; if (IS_TOUCH) { if (e.target.closest?.('#rpPlein')) return; essaye = false; } if (veut() && !DOC.fullscreenElement && !essaye) { essaye = true; demande(); } }; let essaye = false;
  for (const n of ['pointerup', 'keydown']) addEventListener(n, geste, true);
  // sortir avec Échap : le joueur ne veut plus du plein écran ; changer de page ne compte pas
  const change = () => { if (ferme) return; document.body.classList.toggle('enplein', !!DOC.fullscreenElement); if (!DOC.fullscreenElement && !IS_TOUCH) setTimeout(() => { if (!ferme && !document.hidden && !DOC.fullscreenElement) veut(false); }, 500); };
  document.body.classList.toggle('enplein', !!DOC.fullscreenElement); DOC.addEventListener('fullscreenchange', change); addEventListener('pagehide', () => DOC.removeEventListener('fullscreenchange', change));
}

// ---------- le chemin : on contourne les murs au lieu de les montrer du doigt ----------
export function chemins(libre, pas, max = 40000) {
  const cache = new Map(), cle = (i, j) => (i + 4096) * 8192 + j + 4096, ok = (i, j) => { const c = cle(i, j); let v = cache.get(c); if (v === undefined) { v = !!libre(i * pas, j * pas); cache.set(c, v); } return v; };
  const pres = (x, z) => { const a = Math.round(x / pas), b = Math.round(z / pas); for (let r = 0; r < 14; r++) { let m = null, d = 1e9; for (let i = -r; i <= r; i++) for (let j = -r; j <= r; j++) if (Math.max(Math.abs(i), Math.abs(j)) === r && ok(a + i, b + j)) { const e = Math.hypot((a + i) * pas - x, (b + j) * pas - z); if (e < d) { d = e; m = [a + i, b + j]; } } if (m) return m; } return null; };
  const droit = (a, b) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.ceil(l / (pas * 0.5)); for (let i = 1; i < n; i++) if (!ok(Math.round((a[0] + (b[0] - a[0]) * i / n) / pas), Math.round((a[1] + (b[1] - a[1]) * i / n) / pas))) return false; return true; };
  return { oublie() { cache.clear(); }, droit, cherche(x0, z0, x1, z1) {
    const A = pres(x0, z0), B = pres(x1, z1); if (!A || !B) return null; const h = (i, j) => { const a = Math.abs(i - B[0]), b = Math.abs(j - B[1]); return Math.max(a, b) + 0.414 * Math.min(a, b); };
    const T = [[h(...A), A[0], A[1]]], G = new Map([[cle(...A), 0]]), P = new Map(), vus = new Set(); let n = 0;
    const met = (e) => { let i = T.push(e) - 1; while (i) { const p = (i - 1) >> 1; if (T[p][0] <= T[i][0]) break; [T[p], T[i]] = [T[i], T[p]]; i = p; } }, ote = () => { const r = T[0], e = T.pop(); if (T.length) { T[0] = e; let i = 0; for (;;) { let k = 2 * i + 1; if (k >= T.length) break; if (k + 1 < T.length && T[k + 1][0] < T[k][0]) k++; if (T[i][0] <= T[k][0]) break; [T[k], T[i]] = [T[i], T[k]]; i = k; } } return r; };
    while (T.length && n++ < max) {
      const [, i, j] = ote(), c = cle(i, j); if (vus.has(c)) continue; vus.add(c);
      if (i === B[0] && j === B[1]) { const L = [[x1, z1]]; let q = c; while (q !== undefined) { L.unshift([(Math.floor(q / 8192) - 4096) * pas, (q % 8192 - 4096) * pas]); q = P.get(q); } L[0] = [x0, z0]; const O = [L[0]]; let a = 0; while (a < L.length - 1) { let b = Math.min(L.length - 1, a + 60); while (b > a + 1 && !droit(L[a], L[b])) b--; O.push(L[b]); a = b; } return O; }
      const g = G.get(c); for (let u = -1; u <= 1; u++) for (let w = -1; w <= 1; w++) { if (!u && !w || !ok(i + u, j + w) || (u && w && (!ok(i + u, j) || !ok(i, j + w)))) continue; const d = cle(i + u, j + w), e = g + (u && w ? 1.414 : 1); if (e < (G.get(d) ?? 1e9)) { G.set(d, e); P.set(d, c); met([e + h(i + u, j + w), i + u, j + w]); } }
    } return null;
  } };
}

// Une photo du dessus, prise une seule fois : le fond du GPS. r : WebGLRenderer ; haut : hauteur de la caméra (sous le plafond, à l’intérieur).
export function photoCiel(THREE, r, scene, [x0, z0, x1, z1], { haut = 200, taille = 1024, gain = 1, avant, apres } = {}) {
  const w = x1 - x0, h = z1 - z0, W = Math.round(w >= h ? taille : taille * w / h), H = Math.round(w >= h ? taille * h / w : taille), cam = new THREE.OrthographicCamera(-w / 2, w / 2, h / 2, -h / 2, 0.05, haut + 80); cam.position.set((x0 + x1) / 2, haut, (z0 + z1) / 2); cam.up.set(0, 0, -1); cam.lookAt((x0 + x1) / 2, 0, (z0 + z1) / 2); cam.updateMatrixWorld();
  const rt = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType }), av = r.getRenderTarget(), ac = r.autoClear, c = document.createElement('canvas'); c.width = W; c.height = H;
  try {
    avant?.(cam); r.autoClear = true; r.setRenderTarget(rt); r.render(scene, cam); const d = new Uint16Array(W * H * 4); r.readRenderTargetPixels(rt, 0, 0, W, H, d);
    const T = new Uint8ClampedArray(65536), F = THREE.DataUtils.fromHalfFloat; for (let i = 0; i < 31744; i++) { const v = F(i) * gain, m = v * (2.51 * v + 0.03) / (v * (2.43 * v + 0.59) + 0.14); T[i] = 255 * Math.pow(Math.min(1, Math.max(0, m)), 1 / 2.2); }
    const g = c.getContext('2d'), I = g.createImageData(W, H); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const a = ((H - 1 - y) * W + x) * 4, b = (y * W + x) * 4; I.data[b] = T[d[a]]; I.data[b + 1] = T[d[a + 1]]; I.data[b + 2] = T[d[a + 2]]; I.data[b + 3] = 255; if (!I.data[b] && !I.data[b + 1] && !I.data[b + 2]) { I.data[b] = 196; I.data[b + 1] = 200; I.data[b + 2] = 192; } } g.putImageData(I, 0, 0);
  } finally { r.setRenderTarget(av); r.autoClear = ac; apres?.(); rt.dispose(); }
  return { img: c, x0, z0, x1, z1 };
}

// k : taille du caneton (1 dans la ville). sol(x, z) : hauteur du sol. libre(x, z) : peut-on y marcher ? pas : finesse du chemin.
// touches : ce que montre la barre du bas. gps : { fond: () => ({ img, x0, z0, x1, z1 }), lieux: () => [{ x, z, ic, nom, fait, muet }] (muet : dessiné, mais pas encore proposé), vue: mètres visibles sur le petit plan }.
export function repere({ THREE, scene, camera, k = 1, sol = () => 0, libre = null, pas = 2 * k, touches = ['avancer', 'tourner', 'sauter', 'agir', 'carte', 'plein'], perso = {}, gps = null, metre = 1, surGps = null, aide = {} }) {
  if (!document.getElementById('rpCss')) { const c = document.createElement('style'); c.id = 'rpCss'; c.textContent = CSS; document.head.append(c); }
  const body = document.body; body.classList.toggle('rpt', IS_TOUCH); preparePlein();
  const bou = el('<button id="rpBou" class="rp" title="Ouvrir le GPS (G)"><i><svg viewBox="0 0 32 32"><path d="M16 2 28 28 16 21.5 4 28Z" fill="#14243d"/></svg></i><span></span><em></em></button>'), act = el('<button id="rpAct" class="rp"></button>'), bar = el('<div id="rpBar" class="rp"></div>'), coin = el('<div id="rpCoin" class="rp"><button id="rpT" title="Afficher ou cacher les touches" aria-label="Touches">⌨</button><button id="rpF" title="Plein écran (F)" aria-label="Plein écran">⛶<u>F</u></button></div>');
  body.append(bou, act, bar, coin); const fl = bou.querySelector('svg'), nom = bou.querySelector('span'), met = bou.querySelector('em');
  const suivre = [['<b style="display:inline-grid;place-items:center;width:34px;height:34px;border-radius:50%;background:#ffd23f"><svg viewBox="0 0 32 32" width="24"><path d="M16 2 28 28 16 21.5 4 28Z" fill="#14243d"/></svg></b>', `la boussole, en haut${IS_TOUCH ? ' (bouton ⋯)' : ''} : si la flèche pointe vers le haut, c’est tout droit`], ['<b style="color:#e0a800;font-size:22px;letter-spacing:-6px">❯❯❯</b>', 'les flèches au sol mènent au but']];
  const A = pointAide({ get touches() { return IS_TOUCH ? touches.filter((i) => i !== 'aide' && i !== 'plein') : touches; }, get perso() { return perso; }, but: () => (but ? `${but.ic || ''} ${but.nom}` : ''), ...aide, lignes: typeof aide.lignes === 'function' ? aide.lignes : [...(aide.lignes || []), ...suivre] });
  const lache = (b) => b.blur(), clic = (b, f) => { b.addEventListener('pointerdown', (e) => e.stopPropagation()); b.addEventListener('click', (e) => { e.stopPropagation(); lache(b); f(); }); };
  // ---------- flèches au sol, le long du chemin, et balise sur le but ----------
  const N = 16, mat = new THREE.MeshBasicMaterial({ color: 0xffd23f, transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, fog: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }), S = new THREE.Shape([[0, 1.15], [1.15, 0], [1.15, -0.75], [0, 0.4], [-1.15, -0.75], [-1.15, 0]].map((p) => new THREE.Vector2(...p)));
  const geo = new THREE.ShapeGeometry(S).rotateX(Math.PI / 2), trace = new THREE.InstancedMesh(geo, mat, N); trace.frustumCulled = false; trace.renderOrder = 6; trace.count = 0; const bord = new THREE.InstancedMesh(new THREE.ShapeGeometry(new THREE.Shape([[0, 1.55], [1.5, 0.1], [1.5, -1.3], [0, 0.05], [-1.5, -1.3], [-1.5, 0.1]].map((p) => new THREE.Vector2(...p)))).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x14243d, transparent: true, opacity: 0.6, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, fog: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }), N); bord.instanceMatrix = trace.instanceMatrix; bord.frustumCulled = false; bord.renderOrder = 5; bord.count = 0; // la pointe regarde +z : rotation.y = atan2(dx, dz)
  const balise = new THREE.Group(), cone = new THREE.Mesh(new THREE.ConeGeometry(1.1, 2.1, 4).rotateX(Math.PI), mat), rond = new THREE.Mesh(new THREE.RingGeometry(2.2, 2.8, 40).rotateX(-Math.PI / 2), mat); balise.add(cone, rond); balise.scale.setScalar(k); balise.visible = false; for (const o of [trace, bord, cone, rond]) o.castShadow = false; scene.add(bord, trace, balise);
  const O = new THREE.Object3D(), av = new THREE.Vector3(), CH = libre ? chemins(libre, pas) : null;
  let t = 0, route = null, but = null, tR = 0, choisi = null, dit = 0, cle = '', de = { x: 0, y: 0, z: 0 }, quoi = null, cleA = '', ouvert = false, joue = false, fond = null, cap = 0;
  const dist2 = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  function suis(dt, b) { // garde le chemin à jour sans le recalculer à chaque image
    tR -= dt; const P = [de.x, de.z], fin = [b.x, b.z];
    if (CH && (!route || (tR < 0 && (dist2(route[route.length - 1], fin) > pas * 1.5 || route.loin)))) { route = CH.cherche(...P, ...fin) || [P, fin]; route.loin = false; tR = 0.8; } if (!CH) route = [P, fin];
    while (route.length > 2 && (dist2(P, route[1]) < pas * 1.3 || CH.droit(P, route[2]))) route.splice(1, 1); route[0] = P; route[route.length - 1] = fin; if (CH && route.length > 1 && !CH.droit(P, route[1]) && dist2(P, route[1]) > pas * 2) route.loin = true; return route;
  }
  const long = (R) => { let s = 0; for (let i = 1; i < R.length; i++) s += dist2(R[i - 1], R[i]); return s; };
  // ---------- le GPS ----------
  let mini = null, grand = null, tG = 0, Lc = []; const vueM = gps?.vue || 60 * k;
  const pose = (g, R, ox, oz, e, w, h, grandP) => { // dessine le plan centré sur (ox, oz), e pixels par unité, le nord en haut
    const X = (x) => (x - ox) * e + w / 2, Y = (z) => (z - oz) * e + h / 2, u = grandP ? Math.max(0.8, Math.min(w, h) / 620) : w / 352; g.fillStyle = '#b9cfae'; g.fillRect(0, 0, w, h);
    if (fond) g.drawImage(fond.img, X(fond.x0), Y(fond.z0), (fond.x1 - fond.x0) * e, (fond.z1 - fond.z0) * e); g.lineJoin = g.lineCap = 'round';
    if (R) for (const [l, c] of [[15, '#fff'], [9, '#1f78ff']]) { g.beginPath(); R.forEach((p, i) => (i ? g.lineTo(X(p[0]), Y(p[1])) : g.moveTo(X(p[0]), Y(p[1])))); g.lineWidth = l * u; g.strokeStyle = c; g.stroke(); }
    const pt = (x, z, r, ic, f, b) => { g.beginPath(); g.arc(X(x), Y(z), r * u, 0, 7); g.fillStyle = f; g.fill(); g.lineWidth = 3 * u; g.strokeStyle = b; g.stroke(); if (ic) { g.fillStyle = '#14243d'; g.font = `${r * 1.15 * u}px "Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(ic, X(x), Y(z) + r * 0.08 * u); } };
    for (const l of Lc) pt(l.x, l.z, 15, l.fait ? '✓' : l.ic, l.fait ? '#bfeccd' : '#fffdf7', l.fait ? '#36b37e' : '#8b97a8');
    if (but) pt(but.x, but.z, 19 + Math.sin(t * 5) * 2, but.ic || '⭐', '#ffd23f', '#e0364c');
    g.save(); g.translate(X(de.x), Y(de.z)); g.rotate(Math.atan2(Math.sin(cap), -Math.cos(cap))); g.beginPath(); for (const [i, p] of [[0, -19], [13, 14], [0, 7], [-13, 14]].entries()) (i ? g.lineTo(p[0] * u, p[1] * u) : g.moveTo(p[0] * u, p[1] * u)); g.closePath(); g.fillStyle = '#1f78ff'; g.fill(); g.lineWidth = 4 * u; g.strokeStyle = '#fff'; g.stroke(); g.restore(); return { X, Y };
  };
  let cadre = null; const dessineGrand = () => { const c = grand.querySelector('canvas'), b = fond || { x0: de.x - vueM, x1: de.x + vueM, z0: de.z - vueM, z1: de.z + vueM }, e = Math.min(c.width / (b.x1 - b.x0), c.height / (b.z1 - b.z0)); cadre = pose(c.getContext('2d'), route, (b.x0 + b.x1) / 2, (b.z0 + b.z1) / 2, e, c.width, c.height, true); };
  const liste = () => { const L = grand.querySelector('.li'); L.innerHTML = ''; const bt = (t2, f, vu) => { const b = document.createElement('button'); b.textContent = t2; if (vu) b.className = 'vu'; b.onclick = f; L.append(b); }; if (choisi) bt('🎯 Revenir à la mission', () => { choisi = null; route = null; liste(); }); for (const l of Lc) if (!l.muet) bt(`${l.fait ? '✓' : l.ic} ${l.nom}`, () => va(l), but && dist2([l.x, l.z], [but.x, but.z]) < k * 3); };
  const va = (l) => { choisi = { x: l.x, y: sol(l.x, l.z), z: l.z, nom: l.nom, ic: l.ic }; but = choisi; route = null; suis(0, but); liste(); dessineGrand(); };
  function carte(v = !ouvert) {
    if (!gps && !surGps || v === ouvert || (v && !joue)) return; if (surGps) { surGps(); return; } ouvert = v; if (!grand) { grand = el('<div id="rpGps" class="rp" role="dialog" aria-label="GPS"><canvas></canvas><div class="co"><h2>🧭 GPS</h2><div class="li"></div><button class="f">Y aller !</button></div></div>'); body.append(grand); clic(grand.querySelector('.f'), () => carte(false)); grand.querySelector('canvas').addEventListener('click', (ev) => { const c = ev.target, b = c.getBoundingClientRect(), x = (ev.clientX - b.left) / b.width * c.width, y = (ev.clientY - b.top) / b.height * c.height; let m = null, d = 46 * c.width / b.width; for (const l of Lc) { if (l.muet) continue; const e = Math.hypot(cadre.X(l.x) - x, cadre.Y(l.z) - y); if (e < d) { d = e; m = l; } } if (m) va(m); }); }
    grand.classList.toggle('on', v); if (!v) return; prend(); Lc = gps.lieux?.() || []; const p = innerHeight > innerWidth && innerWidth <= 820, W = p ? innerWidth - 24 : innerWidth - 24 - (innerHeight <= 520 ? 224 : 284), H = p ? innerHeight * 0.55 : innerHeight - 24, b = fond || { x0: 0, x1: 1, z0: 0, z1: 1 }, r = (b.x1 - b.x0) / (b.z1 - b.z0), w = Math.min(W, H * r), h = w / r, c = grand.querySelector('canvas'), q = Math.min(2, devicePixelRatio || 1); c.width = w * q; c.height = h * q; c.style.width = w + 'px'; c.style.height = h + 'px'; liste(); dessineGrand(); grand.querySelector('.f').focus({ preventScroll: true });
  }
  const prend = () => { if (gps && !fond) { try { fond = gps.fond(); } catch (e) { console.warn('GPS', e); } } };
  if (gps && !IS_TOUCH) { mini = el('<canvas id="rpMini" width="352" height="352" title="GPS (G)"></canvas>'); coin.append(mini); mini.addEventListener('pointerdown', (e) => e.stopPropagation()); mini.addEventListener('click', () => carte(true)); }
  // ---------- boutons et barre des touches ----------
  // elle s’affiche quand les touches changent, puis se range : tout de suite si l’enfant les connaît déjà, sinon après qu’il les a essayées
  let barre = true, plie = false, epingle = false, tB = 0, tU = -1, signe = ''; try { barre = localStorage.getItem('keybar_off') !== '1'; } catch (e) { /* rien */ }
  const vues = (() => { try { return new Set(JSON.parse(localStorage.getItem('keybar_vues') || '[]')); } catch (e) { return new Set(); } })(); let mainAv = '';
  const bT = coin.querySelector('#rpT'), montree = () => barre && !plie, ditBarre = () => { const m = main(); if (m === mainAv) return; mainAv = m; cleA = null; bar.innerHTML = touches.map((id) => (id !== 'plein' && id !== 'aide' && touche(id, perso[id]) ? `<span data-t="${id}">${touche(id, perso[id])} ${perso[id]?.nom || NOMS[id]}</span>` : '')).join(''); const s = bar.textContent; if (s !== signe) { signe = s; plie = false; tB = 0; tU = -1; bT.classList.toggle('on', montree()); } };
  const range = (dt) => { if (plie || epingle || !barre) return; tB += dt; if (tU >= 0) tU += dt; if (vues.has(signe) ? tB > 6 : (tB > 9 && tU > 4) || tB > 45) { plie = true; bT.classList.remove('on'); vues.add(signe); try { localStorage.setItem('keybar_vues', JSON.stringify([...vues].slice(-40))); } catch (e) { /* rien */ } } };
  const montreBarre = (v) => { barre = v; plie = false; epingle = v; bT.classList.toggle('on', v); try { localStorage.setItem('keybar_off', v ? '0' : '1'); } catch (e) { /* rien */ } };
  addEventListener('keydown', (e) => { if (tU < 0 && joue && !['KeyH', 'KeyF', 'KeyG', 'Tab', 'Escape', 'F11'].includes(e.code)) tU = 0; }); addEventListener('pointerdown', () => { if (tU < 0 && joue) tU = 0; });
  clic(coin.querySelector('#rpT'), () => montreBarre(!montree())); clic(coin.querySelector('#rpF'), pleinEcran); clic(bou, () => { if (gps || surGps) carte(true); else dit = 4; }); if (IS_TOUCH) act.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); quoi?.fait?.(); }); else clic(act, () => quoi?.fait?.()); // au doigt : tout de suite, car il n’y a pas de « click » quand l’autre pouce est posé
  if (!peutPlein) coin.querySelector('#rpF').remove(); bT.classList.toggle('on', barre);
  // la boussole prend la place libre entre les boutons du haut, sans jamais les toucher
  let tC = 0; const cale = () => {
    if (IS_TOUCH && body.classList.contains('rpp')) { bou.style.cssText = ''; return; } const W = innerWidth, bas = 74; let g = 8, d = W - 8;
    for (const e of document.querySelectorAll('#hud>*,#coin>*,#mnuBtn,#rpAide,#rpPlus,#rpPlein,#score')) { if (e.classList.contains('spacer')) continue; const r = e.getBoundingClientRect(); if (!r.width || !r.height || r.top > bas || r.bottom < 0) continue; if ((r.left + r.right) / 2 < W / 2) g = Math.max(g, r.right + 10); else d = Math.min(d, r.left - 10); }
    const l = Math.min(d - g, W < 1200 ? 400 : 460), m = l >= 210, w = m ? Math.min(l, bou.offsetWidth || l) : 0, x = m ? Math.max(g + w / 2, Math.min(d - w / 2, W / 2)) : W / 2; const st = [Math.round(x) + 'px', m ? Math.floor(l) + 'px' : '', m ? '' : bas + 'px'];
    if (bou.style.left !== st[0]) bou.style.left = st[0]; if (bou.style.maxWidth !== st[1]) bou.style.maxWidth = st[1]; if (bou.style.top !== st[2]) bou.style.top = st[2];
  }; addEventListener('resize', () => { tC = 0; });
  // la bulle se met à droite du caneton, ou à gauche s’il est justement là
  const p3 = new THREE.Vector3(); let tV = 0, vuA = 0;
  const cote = (dt) => { if (!quoi) return; vuA += dt; if (vuA > 2.8) act.classList.add('vu'); if ((tV -= dt) > 0) return; tV = 0.25; if (IS_TOUCH && innerHeight > innerWidth) return; let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (const [a, h] of [[-1, 0], [1, 0], [-1, 3.6], [1, 3.6]]) { p3.set(1, 0, 0).applyQuaternion(camera.quaternion).multiplyScalar(a * 1.1 * k); p3.x += de.x; p3.y += de.y + h * k; p3.z += de.z; p3.project(camera); if (p3.z > 1) return; const x = (p3.x + 1) / 2 * innerWidth, y = (1 - p3.y) / 2 * innerHeight; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    const w = act.offsetWidth, h = act.offsetHeight, m = parseFloat(getComputedStyle(act).getPropertyValue('--g')) || Math.max(92, Math.min(200, innerWidth * 0.1)), y = innerHeight - parseFloat(getComputedStyle(act).bottom), touche1 = (a, b) => a < x1 + 8 && b > x0 - 8 && y > y0 && y - h < y1, D = touche1(innerWidth / 2 + m, innerWidth / 2 + m + w), G = touche1(innerWidth / 2 - m - w, innerWidth / 2 - m), g = act.classList.contains('gauche'); if (!g && D && !G) act.classList.add('gauche'); else if (g && !D && (G || vuA < 0.3)) act.classList.remove('gauche'); };
  addEventListener('keydown', (e) => { if (e.repeat || /INPUT|TEXTAREA/.test(document.activeElement?.tagName || '')) return; if (e.code === 'KeyF') pleinEcran(); else if (e.code === 'KeyG') carte(); else if (e.code === 'Escape' && ouvert) { carte(false); e.stopPropagation(); } }, true);

  return {
    aide: A.aide, pause: A.pause, get enPause() { return A.enPause; },
    barre(ids, p) { touches = ids; perso = { ...perso, ...p }; mainAv = ''; ditBarre(); },
    carte, voir(v) { trace.visible = bord.visible = v; if (!v) balise.visible = false; }, get ouvert() { return ouvert; }, get route() { return route; }, get but() { return but; }, get cap() { return fl.style.transform; }, trace, balise, oublie() { CH?.oublie(); route = null; }, refait() { fond = null; }, chemin: CH,
    action(a) { quoi = a; const c = a ? (a.touche || 'agir') + a.txt : ''; if (c === cleA) return; cleA = c; act.classList.toggle('on', !!a); vuA = tV = 0; act.classList.remove('vu'); act.classList.toggle('info', !!a && !a.fait); if (a) act.innerHTML = `${a.touche === null ? '' : touche(a.touche || 'agir', perso[a.touche || 'agir'])}<span>${a.txt}</span>`; },
    // faire : ce qu’il faut apprendre s’efface de la barre une fois essayé
    sait(id) { bar.querySelector(`[data-t="${id}"]`)?.classList.add('fait'); },
    maj(dt, o) {
      t += dt; joue = o.joue !== false; de = o.de; cap = o.cap ?? cap; body.classList.toggle('rpx', !joue); body.classList.toggle('rpp', innerHeight > innerWidth); ditBarre(); if (joue) { range(dt); cote(dt); if ((tC -= dt) < 0) { tC = 0.7; cale(); body.classList.toggle('rpn', !mini?.offsetWidth && !document.getElementById('plan')?.offsetWidth); } } bar.classList.toggle('on', barre && !IS_TOUCH); bar.classList.toggle('plie', plie);
      if (choisi && dist2([de.x, de.z], [choisi.x, choisi.z]) < 5 * k) choisi = null; const av0 = but; but = choisi || o.but || null; if (!but || !joue) vie.but = null; if (but && av0 !== but && (!av0 || dist2([av0.x, av0.z], [but.x, but.z]) > pas)) tR = -1; if (!but || !joue) { trace.count = bord.count = 0; balise.visible = false; bou.classList.remove('on'); route = null; if (mini && joue && (tG -= dt) < 0) { tG = 0.2; prend(); Lc = gps.lieux?.() || []; pose(mini.getContext('2d'), null, de.x, de.z, 352 / vueM, 352, 352); } return; }
      const via = typeof o.via === 'function' ? o.via(but) : choisi ? null : o.via, R = via ? (route = [[de.x, de.z], ...(Array.isArray(via) ? via : [via]).map((p) => (Array.isArray(p) ? p : [p.x, p.z])), [but.x, but.z]]) : suis(dt, but), L = long(R), la = dist2([de.x, de.z], [but.x, but.z]) < (but.r || 4.6) * k;
      let q = 0; if (!la && !o.yeux) { // des chevrons qui avancent vers le but
        const e = 3.1 * k; let s = e * (0.9 + (t * 1.6) % 1), i = 1, fait = 0; while (q < N && i < R.length) { const a = R[i - 1], b = R[i], l = dist2(a, b); if (fait + l < s) { fait += l; i++; continue; } const f = (s - fait) / l, x = a[0] + (b[0] - a[0]) * f, z = a[1] + (b[1] - a[1]) * f; if (s > L - 2 * k) break; O.position.set(x, Math.max(sol(x, z), i === 1 && s < e * 2 ? de.y : -1e9) + 0.4 * k, z); O.rotation.y = Math.atan2(b[0] - a[0], b[1] - a[1]); O.scale.setScalar(k * 0.8 * Math.min(1, q + 0.4 + (t * 1.6) % 1)); O.updateMatrix(); trace.setMatrixAt(q++, O.matrix); s += e; }
      } trace.count = bord.count = q; trace.instanceMatrix.needsUpdate = true;
      balise.visible = !o.yeux; const by = but.y ?? sol(but.x, but.z); balise.position.set(but.x, by, but.z); cone.position.y = 7.4 + Math.sin(t * 3) * 0.4; cone.rotation.y = t * 1.5; rond.position.y = 0.2; rond.scale.setScalar(1 + Math.sin(t * 4) * 0.06);
      // la boussole : pointe en haut = droit devant
      let g = 1; while (g < R.length - 1 && dist2(R[0], R[g]) < 1.5 * k) g++; vie.but = { x: R[g][0], z: R[g][1] }; camera.getWorldDirection(av); const ang = Math.atan2(av.x, av.z) - Math.atan2(R[g][0] - de.x, R[g][1] - de.z); fl.style.transform = `rotate(${ang}rad)`; bou.classList.add('on'); bou.classList.toggle('la', la);
      const c = `${but.ic || ''} ${but.nom}`; if (c !== cle) { cle = c; nom.innerHTML = c; dit = 5; tC = 0; } dit -= dt; bou.classList.toggle('dit', dit > 0); const m = la ? 'ici !' : Math.max(1, Math.round(L * metre)) + ' m'; if (met.textContent !== m) met.textContent = m;
      if ((tG -= dt) < 0) { tG = ouvert ? 0.05 : 0.12; if (ouvert) dessineGrand(); else if (mini) { prend(); Lc = gps.lieux?.() || []; pose(mini.getContext('2d'), R, de.x, de.z, 352 / vueM, 352, 352); } }
    },
  };
}
