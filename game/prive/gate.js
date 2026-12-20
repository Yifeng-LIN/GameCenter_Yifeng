// Espace privé : déchiffrement des fichiers *.enc avec le mot de passe saisi sur prive/index.html.
// Le mot de passe reste dans localStorage (clé partagée avec la démo ?ia).
const KEY = 'lyf_pw'; // même clé que la démo (?ia)
export function password() { return localStorage.getItem(KEY); }
export function setPassword(pw) { localStorage.setItem(KEY, pw); }
export function forget() { localStorage.removeItem(KEY); }
const cache = new Map();
async function keyFor(pw, salt) {
  const id = pw + ':' + salt.join(',');
  if (!cache.has(id)) {
    const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(pw), 'PBKDF2', false, ['deriveKey']);
    cache.set(id, crypto.subtle.deriveKey({ name: 'PBKDF2', salt, iterations: 150000, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['decrypt']));
  }
  return cache.get(id);
}
// renvoie un ArrayBuffer (lève une erreur si mauvais mot de passe)
export async function decryptUrl(url, pw = password()) {
  if (!pw) throw new Error('pas de mot de passe');
  const buf = new Uint8Array(await (await fetch(url)).arrayBuffer());
  if (String.fromCharCode(...buf.slice(0, 4)) !== 'PRV1') throw new Error('fichier invalide');
  const salt = buf.slice(4, 20), iv = buf.slice(20, 32);
  return crypto.subtle.decrypt({ name: 'AES-GCM', iv }, await keyFor(pw, salt), buf.slice(32));
}
export async function decryptJSON(url, pw) { return JSON.parse(new TextDecoder().decode(await decryptUrl(url, pw))); }
export async function decryptText(url, pw) { return new TextDecoder().decode(await decryptUrl(url, pw)); }
// importe un module JS chiffré (les imports « nus » passent par l'importmap de la page)
export async function importEncrypted(url) { return import(URL.createObjectURL(new Blob([await decryptText(url)], { type: 'text/javascript' }))); }
// à appeler en haut de chaque jeu privé : sans mot de passe → retour à l'entrée
export function requireGate(back = '../') { if (!password()) { location.replace(back + '?r=' + encodeURIComponent(location.pathname)); return false; } return true; }
