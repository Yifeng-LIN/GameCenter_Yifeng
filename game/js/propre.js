// Écran propre sur téléphone et tablette, le même dans tous les jeux.
// Pendant le jeu on ne voit que l’image, les deux glissières et un petit bouton en haut à droite.
// Ce bouton montre ou cache tout le reste : GPS, menu, aide, plein écran, boutons d’action.
// L’action se fait en touchant l’image : un petit coup = le bouton d’action (sauter, turbo…) ; le doigt posé sans bouger = le garder appuyé.
// La bulle #rpAct (« entrer », « parler »…) apparaît toute seule à côté du pouce droit quand il y a quelque chose à faire.
import { IS_TOUCH } from './touch.js';

const D = 'max(14px,env(safe-area-inset-right))', H = 'max(12px,env(safe-area-inset-top))', P = 'max(20px,env(safe-area-inset-right))';
const CSS = `
#rpPlus,#rpPlein{position:fixed;top:${H};z-index:44;width:44px;height:44px;border:2px solid #fffa;border-radius:50%;background:#14243d66;color:#fff;font:900 20px/1 "Nunito","Segoe UI",sans-serif;padding:0;display:none;touch-action:manipulation}
#rpPlus{right:${D}}#rpPlein{right:calc(${D} + 108px);width:48px;height:48px;border-radius:15px;border:0;background:#14243dc7;font-size:23px}
#rpPlus::after{content:"";position:absolute;inset:-12px}
#rpPlus.on{display:block}.outils #rpPlus{background:#ffd23f;color:#14243d;border-color:#fff}.outils #rpPlus.on~#rpPlein{display:block}
.propre:not(.outils) :is(#coin,#mnuBtn,#rpAide,#rpBou:not(.dit),#plan,#score,#tA,#tB,#tbtns){display:none!important}
.propre #rpAide u{display:none}.propre #bPlein{display:none!important}
.propre #rpAide{right:calc(${D} + 52px)}body.propre #coin,body.propre #mnuBtn{right:calc(${D} + 164px)}
.propre:not(.rpp) #rpAct{left:auto!important;right:calc(${P} + 82px)!important;bottom:24px!important;min-height:58px;max-width:min(320px,34vw)!important;transform-origin:100% 100%}
.propre #rpAct{touch-action:none}.propre #rpAct.info{pointer-events:none}
.propre.outils:not(.rpp) #rpAct{right:calc(${P} + 176px)!important}
.propre.rpp #msg{width:max-content}
.propre.outils #plan:not(.grand){top:calc(${H} + 58px)}
#rpIos{position:fixed;inset:0;z-index:61;display:flex;align-items:center;justify-content:center;background:#0b1a30b8;padding:14px;font-family:"Nunito","Segoe UI",system-ui,sans-serif}
#rpIos div{background:#fffdf7;color:#14243d;border-radius:24px;padding:18px 24px;max-width:480px;font-size:17px;font-weight:700;line-height:1.4}#rpIos h2{margin:0 0 6px;font-size:23px}#rpIos ol{margin:0 0 12px;padding-left:22px}
#rpIos button{font:inherit;font-weight:900;border:0;border-radius:14px;padding:11px 22px;background:#ffd23f;color:#14243d}`;

const installe = () => navigator.standalone === true || matchMedia('(display-mode: standalone),(display-mode: fullscreen)').matches;
function iphone() { // pas de plein écran pour les pages sur iPhone : seule l’icône de l’écran d’accueil enlève les barres
  const d = document.createElement('div'); d.id = 'rpIos';
  d.innerHTML = '<div><h2>Plein écran sur iPhone</h2><ol><li>Touche Partager, dans Safari.</li><li>Choisis « Sur l’écran d’accueil ».</li><li>Ouvre le jeu avec sa nouvelle icône.</li></ol><button>D’accord</button></div>';
  d.addEventListener('click', (e) => { if (e.target === d || e.target.tagName === 'BUTTON') d.remove(); }); document.body.append(d);
}

let fait = null;
// montre(v) : le jeu est à l’écran, ou non. plein : { peut, bascule }
export function ecranPropre({ peut, bascule }) {
  if (!IS_TOUCH) return { montre() {} }; if (fait) return fait;
  const css = document.createElement('style'); css.textContent = CSS; document.head.append(css);
  const body = document.body, plus = document.createElement('button'), plein = document.createElement('button');
  plus.id = 'rpPlus'; plein.id = 'rpPlein'; plein.textContent = '⛶'; plein.setAttribute('aria-label', 'Plein écran'); body.append(plus, plein); body.classList.add('propre');
  const ouvre = (v) => { body.classList.toggle('outils', v); plus.textContent = v ? '✕' : '⋯'; plus.setAttribute('aria-label', v ? 'Cacher les boutons' : 'Montrer les boutons'); dispatchEvent(new Event('resize')); };
  for (const b of [plus, plein]) b.addEventListener('pointerdown', (e) => e.stopPropagation());
  plus.addEventListener('pointerup', (e) => { e.stopPropagation(); plus.blur(); ouvre(!body.classList.contains('outils')); });
  plein.addEventListener('click', (e) => { e.stopPropagation(); plein.blur(); if (peut) bascule(); else iphone(); }); if (!peut && installe()) plein.remove(); ouvre(false);

  // toucher l’image = le bouton d’action
  // pas de « click » après un toucher de jeu : il tomberait sur le menu qui vient de s’ouvrir sous le doigt
  document.addEventListener('touchend', (e) => { if (document.getElementById('tA') && e.cancelable && e.target.closest?.('#view,#tA,#tB,#tJump,#rpAct,#rpPlus,.pz')) e.preventDefault(); }, { passive: false });
  const doigts = new Map(); let tenu = null, minuteur = 0;
  const cible = () => { const a = document.getElementById('tA'), s = document.getElementById('tJump'); return s && !body.classList.contains('canact') ? s : a; };
  const envoie = (el, type) => el.dispatchEvent(new PointerEvent(type, { pointerId: 9999, pointerType: 'touch', bubbles: true, cancelable: true }));
  const lache = () => { clearTimeout(minuteur); if (tenu) { envoie(tenu, 'pointerup'); tenu = null; } };
  addEventListener('pointerdown', (e) => {
    if (e.pointerType !== 'touch' || e.pointerId === 9999 || e.target.id !== 'view' || !plus.classList.contains('on')) return;
    const seul = !doigts.size; doigts.set(e.pointerId, { x: e.clientX, y: e.clientY, t: performance.now(), bon: seul }); clearTimeout(minuteur); if (!seul) { lache(); for (const d of doigts.values()) d.bon = false; return; }
    const d = doigts.get(e.pointerId); minuteur = setTimeout(() => { if (!d.bon) return; d.bon = false; tenu = cible(); if (tenu) envoie(tenu, 'pointerdown'); }, 230);
  }, true);
  addEventListener('pointermove', (e) => { const d = doigts.get(e.pointerId); if (d?.bon && Math.hypot(e.clientX - d.x, e.clientY - d.y) > 12) { d.bon = false; clearTimeout(minuteur); } }, true);
  const leve = (e) => { const d = doigts.get(e.pointerId); if (!d) return; doigts.delete(e.pointerId); const coup = d.bon && e.type === 'pointerup'; lache(); if (coup) { const el = cible(); if (el) { envoie(el, 'pointerdown'); envoie(el, 'pointerup'); } } };
  addEventListener('pointerup', leve, true); addEventListener('pointercancel', leve, true); addEventListener('blur', () => { doigts.clear(); lache(); });
  let vu = null; return fait = { montre(v) { if (v === vu) return; vu = v; plus.classList.toggle('on', v); if (!v) { doigts.clear(); lache(); ouvre(false); } } };
}
