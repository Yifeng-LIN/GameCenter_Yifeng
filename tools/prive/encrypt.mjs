// Chiffre un fichier pour l'espace privé (game/prive/).
// Usage : PRIVE_PW=... node tools/prive/encrypt.mjs <entrée> <sortie.enc>
// Format : "PRV1" + sel(16) + iv(12) + AES-256-GCM(données). Clé = PBKDF2-SHA256(mot de passe, sel, 150000).
import fs from 'node:fs'; import { webcrypto as c } from 'node:crypto';
const [inp, out] = process.argv.slice(2); const pw = process.env.PRIVE_PW;
if (!pw || !inp || !out) { console.error('PRIVE_PW=... node encrypt.mjs <entrée> <sortie>'); process.exit(1); }
const salt = c.getRandomValues(new Uint8Array(16)), iv = c.getRandomValues(new Uint8Array(12));
const base = await c.subtle.importKey('raw', new TextEncoder().encode(pw), 'PBKDF2', false, ['deriveKey']);
const key = await c.subtle.deriveKey({ name: 'PBKDF2', salt, iterations: 150000, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt']);
const data = new Uint8Array(await c.subtle.encrypt({ name: 'AES-GCM', iv }, key, fs.readFileSync(inp)));
fs.writeFileSync(out, Buffer.concat([Buffer.from('PRV1'), salt, iv, data]));
console.log('chiffré :', out, data.length, 'octets');
