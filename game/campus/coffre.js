// Le modèle est fermé par le mot de passe des jeux privés (AES-GCM, clé tirée du mot de passe).
// VERSION change avec le mot de passe : aucun ancien fichier gardé par le navigateur ne se mélange aux nouveaux
const CLE = 'gcy_cle', VERSION = '?v=2', FICHIER = new URL('./data/campus.enc' + VERSION, import.meta.url); let octets = null;
async function lit(suivi) {
  if (octets) return octets; const r = await fetch(FICHIER); if (!r.ok) throw new Error('réseau');
  const n = +r.headers.get('content-length') || 5.2e6, L = r.body.getReader(), P = []; let k = 0; for (;;) { const { done, value } = await L.read(); if (done) break; P.push(value); k += value.length; suivi(Math.min(1, k / n)); }
  const b = new Uint8Array(k); let o = 0; for (const p of P) { b.set(p, o); o += p.length; } return octets = b;
}
const dechiffre = async (mot, suivi) => clair(mot, await lit(suivi));
async function clair(mot, b) {
  const k0 = await crypto.subtle.importKey('raw', new TextEncoder().encode(mot), 'PBKDF2', false, ['deriveKey']);
  const k = await crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt: b.slice(4, 20), iterations: 150000 }, k0, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
  let z; try { z = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b.slice(20, 32) }, k, b.slice(32)); } catch (e) { return null; }
  return new Response(new Blob([z]).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer();
}
export async function ouvre(suivi = () => {}) {
  let m = ''; try { m = localStorage.getItem(CLE) || ''; } catch (e) { /* navigation privée */ }
  let res = null; if (m) try { res = await dechiffre(m, suivi); } catch (e) { /* on redemandera */ } if (res) return res;
  const d = document.createElement('form'); d.id = 'porte'; d.innerHTML = '<b>Le Campus de l’énergie</b><label for="mdp">Mot de passe</label><input id="mdp" type="password" autocomplete="current-password" autocapitalize="off" spellcheck="false"><small>Indice : dxmingziyoubian</small><button>Entrer</button><p role="alert"></p><a href="../">← Tous les jeux</a>'; document.body.append(d);
  const i = d.querySelector('input'), p = d.querySelector('p'), b = d.querySelector('button'); i.focus();
  return new Promise((ok) => { d.onsubmit = async (e) => {
    e.preventDefault(); const v = i.value.trim(); if (!v || b.disabled) return; b.disabled = true; p.textContent = 'Un instant…'; let r = null, bon = v, err = 'Ce n’est pas le bon mot de passe.';
    try { r = await dechiffre(v, suivi); if (!r && v !== v.toUpperCase()) { bon = v.toUpperCase(); r = await dechiffre(bon, suivi); } } catch (x) { err = 'Le jeu n’a pas pu se charger. Vérifie la connexion, puis réessaie.'; }
    b.disabled = false; if (!r) { p.textContent = err; i.select(); return; }
    try { localStorage.setItem(CLE, bon); } catch (x) { /* rien */ } d.remove(); ok(r);
  }; });
}
// un autre fichier fermé avec le même mot de passe
export async function fichier(nom) { const r = await fetch(new URL('./data/' + nom + VERSION, import.meta.url)); if (!r.ok) return null; return clair(localStorage.getItem(CLE) || '', new Uint8Array(await r.arrayBuffer())); }
