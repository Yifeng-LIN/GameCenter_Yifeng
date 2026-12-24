// Le son du jeu, sans aucun fichier : bruitages, musique et ambiance fabriqués ici (WebAudio), et la voix française.
//   sfx.good() … sfx.step('herbe') …            bruitages (réglage « Son »)
//   musique('foret')                             une humeur de partitions.js ; repere.js la choisit tout seul, un jeu peut l’imposer
//   ambiance('oiseaux vent')                     un ou plusieurs de : oiseaux, vent, mer, mouettes, bulles, profond, ruisseau, grillons, gouttes, ville
//   arreteMusique()   musiqueAuto()              couper ; rendre la main au choix automatique
// settings.sound coupe tout ; settings.musique (à part) coupe seulement la musique.
import { vie } from './vie.js';
import { PARTITIONS, FORMES, lis } from './partitions.js';

let ctx = null, S = null; // S : la console (voir « console »)
export const settings = { sound: true, voice: true, musique: true };
try {
  const s = JSON.parse(localStorage.getItem('duckcity.settings') || '{}');
  Object.assign(settings, s);
} catch (e) { /* sans mémoire locale, on joue quand même */ }
export function saveSettings() {
  try { localStorage.setItem('duckcity.settings', JSON.stringify(settings)); } catch (e) { /* rien */ }
  if (S) niveaux();
}

// ---------- la console : effets, musique et ambiance arrivent dans un limiteur ----------
function monte(c) {
  const g = (v, vers) => { const n = c.createGain(); n.gain.value = v; n.connect(vers); return n; };
  const lim = c.createDynamicsCompressor(); lim.threshold.value = -9; lim.knee.value = 6; lim.ratio.value = 12; lim.attack.value = 0.004; lim.release.value = 0.18;
  const sortie = g(0.78, c.destination); lim.connect(sortie); // 0,78 : le limiteur remonte un peu le niveau tout seul
  const o = { c, sortie, fx: g(1.5, lim), mus: g(0, lim), amb: g(0, lim), voies: {}, vifs: 0, echo: null };
  // petit écho doux pour la musique : deux retards croisés, bien moins coûteux qu’une vraie réverbération
  const e = o.echo = g(1, o.mus), f = c.createBiquadFilter(), r = c.createGain(), d = c.createDelay(1); f.type = 'lowpass'; f.frequency.value = 1900; d.delayTime.value = 0.31; r.gain.value = 0.32; o.envoi = c.createGain(); o.envoi.gain.value = 1; o.envoi.connect(d); d.connect(f); f.connect(r); r.connect(d); f.connect(e);
  return o;
}
function ac() {
  if (!ctx) {
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return null; }
    S = monte(ctx); niveaux();
  }
  if (ctx.state !== 'running' && !document.hidden) ctx.resume()?.catch?.(() => {});
  return ctx;
}
export function unlockAudio() { ac(); if (voulu.m || voulu.a) lance(); }

// une note de synthèse, pour les bruitages
function note(o, freq, dur, type, vol, when, slide) {
  const c = o.c, t = c.currentTime + when, n = c.createOscillator(), g = c.createGain();
  n.type = type; n.frequency.setValueAtTime(freq, t);
  if (slide) n.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + Math.min(0.015, dur * 0.3));
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  n.connect(g); g.connect(o.fx); o.vifs++; n.onended = () => { o.vifs--; n.disconnect(); g.disconnect(); };
  n.start(t); n.stop(t + dur + 0.05);
}
let cible = null; // console d’essai (voir rendu)
function tone(freq, dur, type = 'sine', vol = 0.15, when = 0, slide = 0) {
  if (cible) return note(cible, freq, dur, type, vol, when, slide);
  if (!settings.sound || document.hidden || !ac()) return;
  note(S, freq, dur, type, vol, when, slide);
}

// ---------- les instruments : chaque son est calculé une fois, puis rejoué (presque rien à calculer pendant le jeu) ----------
const SR = 24000, TAU = Math.PI * 2, hz = (m) => 440 * 2 ** ((m - 69) / 12), sons = new Map();
let graine = 7; const alea = () => { graine = (graine * 16807) % 2147483647; return graine / 2147483647; }; // toujours les mêmes sons d’une fois à l’autre
// partiels : [rapport, force, durée de vie en s]
// chaque partiel : un oscillateur par récurrence, bien plus rapide que Math.sin
const frappe = (P, dur, bruit = 0) => (f) => { const n = Math.floor(dur * SR), d = new Float32Array(n), fin = Math.min(n, 1200); for (const [r, a, v] of P) { if (f * r > SR * 0.45) continue; const w = TAU * f * r / SR, e = Math.exp(-1 / SR / v), k = 2 * Math.cos(w) * e, e2 = e * e, m = Math.min(n, Math.floor(v * SR * 9)); let y1 = -a * Math.sin(w) / e, y2 = -a * Math.sin(2 * w) / e2; for (let i = 0; i < m; i++) { const y = k * y1 - e2 * y2; d[i] += y; y2 = y1; y1 = y; } } for (let i = 0; i < 400; i++) d[i] += (alea() * 2 - 1) * bruit * (1 - i / 400); for (let i = 0; i < fin; i++) d[n - 1 - i] *= i / fin; return d; };
// sons tenus : une période calculée d’avance, relue avec un léger vibrato
const souffle = (H, { vib = 0, desac = 0, air = 0, dur = 2.8 } = {}) => (f) => { const T = new Float32Array(1025); H.forEach((a, h) => { if (f * (h + 1) < SR * 0.45) for (let i = 0; i < 1025; i++) T[i] += a * Math.sin(TAU * (h + 1) * i / 1024); }); const n = Math.floor(dur * SR), d = new Float32Array(n), L = desac ? [-desac, desac] : [0]; for (const s of L) { let ph = s ? 300 : 0, inc = 0; for (let i = 0; i < n; i++) { if (!(i & 31)) { const t = i / SR; inc = 1024 * f * (1 + s) / SR * (1 + vib * Math.sin(TAU * 5.1 * t) * Math.min(1, t * 1.6)); } ph += inc; if (ph >= 1024) ph -= 1024; const j = ph | 0; d[i] += (T[j] + (T[j + 1] - T[j]) * (ph - j)) / L.length; } } if (air) { let l = 0; for (let i = 0; i < n; i++) { l = l * 0.82 + (alea() * 2 - 1) * 0.18; d[i] += l * air * Math.exp(-i / SR * 3); } } return d; };
const INST = {
  marimba: { f: frappe([[1, 0.8, 0.42], [3.93, 0.2, 0.1], [9.5, 0.05, 0.03]], 1.3, 0.05), pan: 0.18, v: 0.5, echo: 0.3 },
  harpe: { f: frappe([[1, 0.6, 0.75], [2, 0.3, 0.45], [3, 0.14, 0.3], [4, 0.07, 0.2], [5, 0.035, 0.13]], 2.4, 0.05), pan: -0.28, v: 0.36, echo: 0.35 },
  pizz: { f: frappe([[1, 0.7, 0.2], [2, 0.32, 0.12], [3, 0.16, 0.08], [4, 0.07, 0.05]], 0.9, 0.12), pan: -0.2, v: 0.4, echo: 0.25 },
  celesta: { f: frappe([[1, 0.62, 0.95], [2, 0.12, 0.6], [4.02, 0.16, 0.24], [6.3, 0.05, 0.1]], 2.6, 0.02), pan: 0.3, v: 0.36, echo: 0.5 },
  rhodes: { f: frappe([[1, 0.75, 0.9], [2, 0.16, 0.6], [3, 0.05, 0.3], [7, 0.05, 0.06]], 2.6, 0.02), pan: 0.1, v: 0.4, echo: 0.35 },
  flute: { f: souffle([0.7, 0.16, 0.07, 0.02], { vib: 0.0035, air: 0.35 }), pan: 0.12, v: 0.27, echo: 0.4, tenu: 1, att: 0.05 },
  accordeon: { f: souffle([0.34, 0.24, 0.16, 0.13, 0.08, 0.06, 0.04, 0.025], { vib: 0.0012, desac: 0.0032 }), pan: 0.12, v: 0.2, echo: 0.3, tenu: 1, att: 0.045 },
  basse: { f: frappe([[1, 0.85, 0.6], [2, 0.26, 0.28], [3, 0.09, 0.14]], 1.2, 0.03), pan: 0, v: 0.36, echo: 0 },
  // nappe : boucle de 2 s sans raccord visible (toutes les fréquences tombent juste)
  nappe: { f: (f) => { const n = 2 * SR, d = new Float32Array(n), a = (x) => Math.round(x * 2) / 2; for (const [r, v] of [[1, 0.4], [1.004, 0.3], [0.996, 0.3], [2, 0.12], [2.006, 0.1], [3, 0.05], [4, 0.02]]) { const w = TAU * a(f * r) / SR, p = r * 9; for (let i = 0; i < n; i++) d[i] += v * Math.sin(w * i + p); } return d; }, pan: 0, v: 0.085, echo: 0.2, boucle: 1 },
};
const PERC = {
  shaker: [0.09, 0.05, (t) => (alea() * 2 - 1) * Math.min(1, t * 90) * Math.exp(-t * 55), 1], balai: [0.3, 0.07, (t) => (alea() * 2 - 1) * Math.min(1, t * 60) * Math.exp(-t * 15), 1],
  bloc: [0.12, 0.13, (t) => (Math.sin(TAU * 880 * t) + 0.4 * Math.sin(TAU * 1410 * t)) * Math.exp(-t * 60)], grosse: [0.28, 0.24, (t) => Math.sin(TAU * (52 * t - 5 * Math.exp(-t * 32) / 4)) * Math.exp(-t * 15)],
};
const tampon = (c, nom, fait) => { let d = sons.get(nom); if (!d) sons.set(nom, d = fait()); if (d.b) return d.b; const b = c.createBuffer(1, d.length, SR); b.copyToChannel(d, 0); return (d.b = b); };
const lisse = (d, k) => { let l = 0; for (let i = 0; i < d.length; i++) { l += (d[i] - l) * k; d[i] = l; } return d; };
const perc = (c, p) => tampon(c, p, () => { const [dur, , f, passe] = PERC[p], d = new Float32Array(Math.floor(dur * SR)); let a = 0; for (let i = 0; i < d.length; i++) { const x = f(i / SR); d[i] = passe ? (x - a) * 0.7 : x; a = x; } return d; });
// une hauteur calculée tous les 4 demi-tons ; entre les deux, on la joue un peu plus vite ou plus lentement
const base = (i, m) => Math.round(m / 4) * 4;
const voix = (c, i, m) => { const q = base(i, m); return tampon(c, i + q, () => INST[i].f(hz(q))); };
function voie(o, i) { // une tranche de console par instrument
  if (o.voies[i]) return o.voies[i]; const I = INST[i] || { pan: i === 'shaker' ? 0.4 : i === 'bloc' ? -0.35 : 0.05, echo: 0.12 }, g = o.c.createGain(); let s = g;
  if (o.c.createStereoPanner) { s = o.c.createStereoPanner(); s.pan.value = I.pan; g.connect(s); } s.connect(o.mus); if (I.echo) { const e = o.c.createGain(); e.gain.value = I.echo; g.connect(e); e.connect(o.envoi); } return (o.voies[i] = g);
}
function source(o, b, t, fin, vers, rythme = 1, boucle = false) {
  const n = o.c.createBufferSource(), g = o.c.createGain(); n.buffer = b; n.loop = boucle; n.playbackRate.value = rythme; g.gain.value = 0; n.connect(g); g.connect(vers); o.vifs++; n.onended = () => { o.vifs--; n.disconnect(); g.disconnect(); }; n.start(t); if (fin) n.stop(fin); return g.gain;
}
function joue(o, i, m, t, d, v) {
  const I = INST[i], b = voix(o.c, i, m), r = 2 ** ((m - base(i, m)) / 12), V = v * I.v;
  if (I.boucle) { const a = Math.min(1.1, d * 0.4), g = source(o, b, t, t + d + 1.5, voie(o, i), r, true); g.setValueAtTime(0, t); g.linearRampToValueAtTime(V, t + a); g.setValueAtTime(V, t + d - 0.1); g.linearRampToValueAtTime(0, t + d + 1.4); return; }
  if (I.tenu) { const f = Math.min(d * 0.94, 2.4), g = source(o, b, t, t + f + 0.2, voie(o, i), r); g.setValueAtTime(0, t); g.linearRampToValueAtTime(V, t + I.att); g.linearRampToValueAtTime(V * 0.72, t + Math.max(I.att + 0.01, f)); g.linearRampToValueAtTime(0, t + f + 0.14); return; }
  source(o, b, t, 0, voie(o, i), r).value = V;
}

// ---------- le musicien : écrit la musique un peu en avance, mesure par mesure ----------
class Musicien {
  constructor(o, humeur) { this.o = o; this.h = humeur; this.P = PARTITIONS[humeur]; this.tour = Math.floor(Math.random() * FORMES.length); this.i = 0; this.mes = 0; this.t = 0; this.ton = this.P.ton; this.av = null; }
  // ce qu’il faut calculer avant de commencer
  aPreparer() { const P = this.P, L = new Set(); for (const k of ['A', 'B']) { const Q = lis(P, k); for (const c of Q.accords) { for (const m of this.accordN(c)) { L.add('nappe' + base('nappe', m)); L.add(P.acc + base(P.acc, m)); L.add(P.acc + base(P.acc, m + 12)); } for (const [, n] of P.basse) L.add('basse' + base('basse', this.basseN(c, n))); } for (const n of Q.chant) L.add(P.chant[0] + base(P.chant[0], n.m + this.ton)); } return [...L].map((s) => { const m = s.match(/^(\D+)(\d+)$/); return [m[1], +m[2]]; }); }
  accordN(c) { return c.n.map((q) => { let m = (q + this.ton + 144) % 12 + 48; if (m < 53) m += 12; return m; }).sort((a, b) => a - b); } // toujours entre fa2 et mi3 : les accords s’enchaînent sans sauter
  basseN(c, n) { let m = (c.n[n % c.n.length] + this.ton + 144) % 12 + 36; if (m > 45) m -= 12; return m; }
  mesure() { // joue une mesure entière à partir de this.t
    const { o, P } = this, F = FORMES[this.tour], [k, qui, rythme] = F[this.i], Q = lis(P, k), T = P.temps, b = 60 / P.bpm, d0 = this.mes * T, sw = P.swing || 0, douc = this.i === 0 ? 0.55 + 0.45 * Math.min(1, this.mes / 4) : 1;
    const quand = (x) => this.t + (x + (sw && x % 1 === 0.5 ? sw : 0)) * b + Math.random() * 0.008, hum = () => 0.88 + Math.random() * 0.24;
    const accs = Q.accords.filter((c) => c.t >= d0 && c.t < d0 + T), a = (x) => accs.reduce((r, c) => (c.t - d0 <= x + 1e-6 ? c : r), accs[0]);
    for (const c of accs) { for (const m of this.accordN(c)) joue(o, 'nappe', m, this.t + (c.t - d0) * b, c.d * b, P.nappe * douc); }
    for (const [x, n, v] of P.basse) if (qui >= 0 || x === 0) joue(o, 'basse', this.basseN(a(x), n), quand(x), 1, v * hum() * douc);
    for (const [x, n, v] of P.arp) { const N = this.accordN(a(x)), m = N[n % N.length] + 12 * Math.floor(n / N.length) + (P.acc === 'rhodes' ? 0 : 12); if (qui >= 0 && Math.random() < 0.08) continue; joue(o, P.acc, m, quand(x), 0.5, v * hum() * douc * (qui < 0 ? 1.15 : 0.85)); }
    if (rythme) for (const p in P.perc) for (const x of P.perc[p]) if (x < T) { if (Math.random() < 0.07) continue; const g = source(o, perc(o.c, p), quand(x), 0, voie(o, p)); g.value = PERC[p][1] * hum() * (Number.isInteger(x) ? 1 : 0.7); }
    if (qui >= 0) { const ins = P.chant[qui % P.chant.length]; for (const n of Q.chant) if (n.t >= d0 && n.t < d0 + T) { const x = n.t - d0, m = n.m + this.ton; joue(o, ins, m, quand(x), n.d * b, 0.9 * hum()); if (qui && n.d >= 2 && Math.random() < 0.3) joue(o, ins, m, quand(x + 1), b, 0.35); } }
    this.t += T * b; if (++this.mes >= Q.mesures) { this.mes = 0; if (++this.i >= F.length) { this.i = 0; this.tour = (this.tour + 1 + Math.floor(Math.random() * 2)) % FORMES.length; this.ton = P.ton + [0, 2, -2][Math.floor(Math.random() * 3)]; } }
  }
}

// ---------- l’ambiance : quelques boucles de bruit très douces, et des petits sons au hasard ----------
const bruit = (c, nom, k, dur = 4) => tampon(c, nom, () => { const n = dur * SR, d = new Float32Array(n + SR / 2); let l = 0, m = 0; for (let i = 0; i < d.length; i++) { const w = alea() * 2 - 1; l += (w - l) * k; m += (l - m) * 0.002; d[i] = l - m; } const f = SR / 2, r = d.subarray(0, n); for (let i = 0; i < f; i++) { const q = i / f; r[i] = r[i] * Math.sqrt(q) + d[n + i] * Math.sqrt(1 - q); } let e = 0; for (const x of r) e += x * x; e = 0.2 / Math.sqrt(e / n); return r.map((x) => x * e); });
const chant = (c, k) => tampon(c, 'oiseau' + k, () => { // cinq oiseaux : une petite phrase de sifflements
  const PH = [[[4200, 5200, 0.07], [5200, 4300, 0.08], [4200, 5200, 0.07], [5200, 4300, 0.1]], [[3300, 3300, 0.14], [0, 0, 0.06], [2750, 2700, 0.26]], [[5600, 3900, 0.1], [0, 0, 0.05], [5600, 3900, 0.1], [0, 0, 0.05], [5600, 3600, 0.16]], [[3000, 3900, 0.12], [3900, 3500, 0.1], [3500, 4600, 0.2]], [[4700, 4900, 0.04], [0, 0, 0.03], [4700, 4900, 0.04], [0, 0, 0.03], [4700, 4900, 0.04], [0, 0, 0.03], [4700, 4900, 0.04], [0, 0, 0.03], [4300, 3300, 0.2]]][k];
  const L = PH.reduce((s, p) => s + p[2], 0), d = new Float32Array(Math.ceil(L * SR) + 10); let i0 = 0, ph = 0; for (const [a, b, q] of PH) { const n = Math.floor(q * SR); if (a) for (let i = 0; i < n; i++) { const x = i / n; ph += TAU * (a + (b - a) * x + 60 * Math.sin(x * 40)) / SR; d[i0 + i] = Math.sin(ph) * Math.sin(Math.PI * x) ** 0.7; } i0 += n; } return d; });
const petit = {
  bulle: (c) => tampon(c, 'bulle', () => { const n = Math.floor(0.16 * SR), d = new Float32Array(n); let ph = 0; for (let i = 0; i < n; i++) { const x = i / n; ph += TAU * (420 + 700 * x * x) / SR; d[i] = Math.sin(ph) * Math.min(1, x * 12) * (1 - x) ** 1.5; } return d; }),
  goutte: (c) => tampon(c, 'goutte', () => { const n = Math.floor(0.5 * SR), d = new Float32Array(n); let ph = 0; for (let i = 0; i < n; i++) { const t = i / SR; ph += TAU * (1150 + 500 * Math.exp(-t * 60)) / SR; d[i] = Math.sin(ph) * Math.exp(-t * 14) * Math.min(1, t * 400); } return d; }),
  grillon: (c) => tampon(c, 'grillon', () => { const n = Math.floor(0.42 * SR), d = new Float32Array(n); for (let i = 0; i < n; i++) { const t = i / SR, x = (t % 0.045) / 0.045; d[i] = Math.sin(TAU * 4300 * t) * Math.sin(Math.PI * x) ** 2 * Math.sin(Math.PI * i / n); } return d; }),
  mouette: (c) => tampon(c, 'mouette', () => { const n = Math.floor(0.55 * SR), d = new Float32Array(n); let ph = 0; for (let i = 0; i < n; i++) { const x = i / n; ph += TAU * (1000 + 520 * Math.sin(Math.PI * Math.min(1, x * 1.6)) - 200 * x) / SR; d[i] = (Math.sin(ph) + 0.4 * Math.sin(2 * ph) + 0.18 * Math.sin(3 * ph)) * Math.sin(Math.PI * x) ** 0.8 * 0.7; } return d; }),
};
// boucle : [bruit, filtre, force, va-et-vient (force, période en s)] ; ponctuel : [écart moyen en s, fait(o, t)]
const pan = (o, v, p) => { const g = o.c.createGain(); g.gain.value = v; if (o.c.createStereoPanner) { const s = o.c.createStereoPanner(); s.pan.value = p; g.connect(s); s.connect(o.amb); g.fin = () => { g.disconnect(); s.disconnect(); }; } else { g.connect(o.amb); g.fin = () => g.disconnect(); } return g; };
const lache = (o, b, t, v, r = 1, p = Math.random() * 1.5 - 0.75) => { const s = pan(o, v, p), g = source(o, b, t, 0, s, r); g.value = 1; const d = (t - o.c.currentTime + b.duration / r + 0.3) * 1000; if (o === S) setTimeout(() => s.fin(), d); };
const AMB = {
  vent: { sons: [['brun', 0.03, 'bandpass', 420, 0.26, 0.6, 7]] }, mer: { sons: [['brun', 0.03, 'lowpass', 900, 0.24, 0.75, 8.5]] }, ruisseau: { sons: [['blanc', 0.5, 'bandpass', 1700, 0.075, 0.15, 3]], tous: [0.22, (o, t) => lache(o, petit.bulle(o.c), t, 0.012 + Math.random() * 0.022, 0.8 + Math.random() * 1.5)] },
  profond: { sons: [['brun', 0.03, 'lowpass', 260, 0.2, 0.3, 10]] }, ville: { sons: [['brun', 0.03, 'lowpass', 330, 0.16, 0.4, 11]] },
  oiseaux: { tous: [3.6, (o, t) => { const k = Math.floor(Math.random() * 5), p = Math.random() * 1.5 - 0.75, v = 0.03 + Math.random() * 0.045, r = 0.85 + Math.random() * 0.25; lache(o, chant(o.c, k), t, v, r, p); if (Math.random() < 0.5) lache(o, chant(o.c, k), t + 0.7 + Math.random() * 0.5, v * 0.8, r, p); }] },
  mouettes: { tous: [9, (o, t) => { const p = Math.random() - 0.5; for (let i = 0; i < 2 + Math.random() * 2; i++) lache(o, petit.mouette(o.c), t + i * 0.42, 0.05 - i * 0.01, 0.9 + Math.random() * 0.15, p); }] },
  bulles: { tous: [2.4, (o, t) => { const n = 3 + Math.random() * 5, p = Math.random() * 1.2 - 0.6; for (let i = 0; i < n; i++) lache(o, petit.bulle(o.c), t + i * (0.07 + Math.random() * 0.08), 0.05 + Math.random() * 0.05, 0.6 + i * 0.09 + Math.random() * 0.2, p); }] },
  gouttes: { tous: [2.8, (o, t) => { const p = Math.random() * 1.4 - 0.7, r = 0.7 + Math.random() * 0.7; for (let i = 0; i < 4; i++) lache(o, petit.goutte(o.c), t + i * 0.27, 0.1 * 0.42 ** i, r, i % 2 ? -p : p); }] },
  grillons: { tous: [0.75, (o, t) => lache(o, petit.grillon(o.c), t, 0.018 + Math.random() * 0.02, 0.92 + Math.random() * 0.12)] },
};
class Decor {
  constructor(o, noms) { this.o = o; this.L = []; for (const nom of noms) { const A = AMB[nom]; if (!A) continue; for (const [b, k, type, fr, v, va, per] of A.sons || []) { const n = o.c.createBufferSource(), f = o.c.createBiquadFilter(), g = o.c.createGain(); n.buffer = bruit(o.c, b, k); n.loop = true; f.type = type; f.frequency.value = fr; f.Q.value = 0.5; g.gain.value = 0; n.connect(f); f.connect(g); g.connect(o.amb); n.start(); this.L.push({ n, f, g, fr, v, va, per, t: 0, haut: true }); } if (A.tous) this.L.push({ e: A.tous[0], fait: A.tous[1], t: 0 }); } this.t = 0; }
  avance(t0, t1) { for (const q of this.L) { if (q.t < t0) q.t = t0 + (q.fait ? Math.random() * q.e * (q.t ? 1 : 0.6) : 0); while (q.t < t1) { if (q.fait) { q.fait(this.o, q.t); q.t += q.e * (0.35 + Math.random() * 1.3); } else { const v = q.v * (q.haut ? 1 : 1 - q.va), d = q.per * (0.35 + Math.random() * 0.4); q.g.gain.setTargetAtTime(v * (0.85 + Math.random() * 0.15), q.t, d / 3); q.f.frequency.setTargetAtTime(q.fr * (q.haut ? 1.25 : 0.8), q.t, d / 2.5); q.haut = !q.haut; q.t += d; } } } }
  fin() { const t = this.o.c.currentTime; for (const q of this.L) if (q.n) { q.g.gain.cancelScheduledValues(t); q.g.gain.setTargetAtTime(0, t, 0.4); q.n.stop(t + 2.5); q.n.onended = () => { q.n.disconnect(); q.f.disconnect(); q.g.disconnect(); }; } }
}

// ---------- qui joue quoi, et à quel niveau ----------
const voulu = { m: null, a: '', auto: true, pause: false, doux: 1 }; let mus = null, dec = null, horloge = 0, dSay = 0, prep = null;
const MUS = 0.2, AMBI = 0.5;
const parle = () => { try { return performance.now() < dSay && speechSynthesis.speaking; } catch (e) { return false; } };
function niveaux(vite) {
  if (!S) return; const t = S.c.currentTime, son = settings.sound && !document.hidden && !voulu.pause, v = parle(), k = vite ? 0.08 : 0.35;
  S.mus.gain.setTargetAtTime(son && settings.musique && voulu.m ? MUS * voulu.doux * (v ? 0.28 : 1) : 0, t, v ? 0.09 : k); S.amb.gain.setTargetAtTime(son ? AMBI * (v ? 0.4 : 1) * (0.5 + voulu.doux * 0.5) : 0, t, k);
}
const actif = () => settings.sound && !voulu.pause && !document.hidden;
function battre() { // cinq fois par seconde : remplir la seconde qui vient
  if (!S || ctx.state !== 'running') return; const t = ctx.currentTime; niveaux();
  if (!actif()) return;
  if (dec) dec.avance(t, t + 1.2);
  if (!settings.musique || !voulu.m) { mus = null; prep = null; return; }
  if (mus?.h !== voulu.m) { mus = new Musicien(S, voulu.m); mus.t = 0; prep = mus.aPreparer(); }
  if (prep) { const fin = performance.now() + 5; while (prep.length && performance.now() < fin) voix(ctx, ...prep.pop()); if (prep.length) return; prep = null; } // les sons se calculent par petits bouts, sans gêner l’image
  if (mus.t < t + 0.03) mus.t = t + 0.12; // au début, ou après un arrêt
  while (mus.t < t + 1.1) mus.mesure();
}
function lance() { // prêt à jouer : le navigateur l’autorise après un premier geste
  if (!S) return; const a = settings.sound ? voulu.a : ''; if ((dec?.nom || '') !== a) { dec?.fin(); dec = a ? new Decor(S, a.split(' ')) : null; if (dec) dec.nom = a; }
  if (!horloge) horloge = setInterval(() => { if ((dec?.nom || '') !== (settings.sound ? voulu.a : '')) lance(); battre(); }, 200); niveaux();
}
const change = (m) => { if (m === voulu.m) return; const av = voulu.m; voulu.m = m; if (S && av) { S.mus.gain.setTargetAtTime(0, S.c.currentTime, 0.12); } if (ctx) lance(); };
export const HUMEURS = Object.keys(PARTITIONS);
export function musique(h, { auto = false } = {}) { if (auto && !voulu.auto) return; if (!auto) voulu.auto = false; change(PARTITIONS[h] ? h : null); }
export function ambiance(a, { auto = false } = {}) { if (auto && !voulu.auto) return; const n = Array.isArray(a) ? a.join(' ') : a || ''; if (!auto) voulu.auto = false; if (n !== voulu.a) { voulu.a = n; if (ctx) lance(); } }
export function arreteMusique() { voulu.auto = false; change(null); }
export function musiqueAuto() { voulu.auto = true; }
// pause : tout s’éteint doucement ; doux : 1 normal, moins pendant un défi où il faut réfléchir
export function reglePause(p, doux = 1) { if (p === voulu.pause && doux === voulu.doux) return; voulu.pause = p; voulu.doux = doux; niveaux(); }

const geste = () => { if (!ctx && !voulu.m && !voulu.a) return; if (!ctx || ctx.state !== 'running' || !horloge) unlockAudio(); };
for (const n of ['pointerup', 'keydown', 'touchend']) addEventListener(n, geste, { capture: true, passive: true });
// on arrive d’un autre jeu de la même page : le navigateur a déjà vu un geste, la musique peut commencer
let essai = 0; const avant = () => { try { return navigator.userActivation?.hasBeenActive || (parent !== self && parent.navigator.userActivation?.hasBeenActive); } catch (e) { return false; } };
export function reveilAuto() { if (!ctx && essai < 1 && avant()) { essai++; unlockAudio(); } }
document.addEventListener('visibilitychange', () => { if (!ctx) return; niveaux(true); if (document.hidden) setTimeout(() => { if (document.hidden) ctx.suspend().catch(() => {}); }, 400); else ctx.resume().then(() => niveaux()).catch(() => {}); });
addEventListener('pagehide', (e) => { if (!e.persisted && ctx) { clearInterval(horloge); ctx.close().catch(() => {}); ctx = S = null; horloge = 0; } });

// ---------- les bruitages ----------
const prendson = (nom, fait, v, r = 1, when = 0) => { const o = cible || (settings.sound && !document.hidden && ac() ? S : null); if (!o) return; source(o, tampon(o.c, nom, fait), o.c.currentTime + when, 0, o.fx, r).value = v; };
// les pas : un petit choc et le grain du sol [durée, clarté du grain, force du grain, note du choc, force du choc]
const SOLS = { pierre: [0.07, 0.5, 0.35, 190, 0.6], herbe: [0.12, 0.3, 0.55, 90, 0.25], bois: [0.1, 0.2, 0.2, 135, 0.95], neige: [0.17, 0.42, 0.7, 80, 0.15], sable: [0.15, 0.24, 0.6, 70, 0.15], eau: [0.2, 0.34, 0.5, 260, 0.35], metal: [0.16, 0.55, 0.2, 420, 0.5] };
const pasDe = (s) => () => { const [dur, k, gr, f, ch] = SOLS[s], n = Math.floor(dur * SR), d = new Float32Array(n); for (let i = 0; i < n; i++) d[i] = (alea() * 2 - 1) * (s === 'neige' ? 0.4 + 0.6 * Math.abs(Math.sin(i * 0.011)) * alea() : 1); lisse(d, k); for (let i = 0; i < n; i++) { const t = i / SR, x = i / n; d[i] = d[i] * gr * Math.min(1, t * 300) * (1 - x) ** 2 + ch * Math.sin(TAU * f * t * (1 - x * 0.25)) * Math.exp(-t * 48) * Math.min(1, t * 700); } return d; };
const claque = () => { const n = Math.floor(2.6 * SR), d = new Float32Array(n); for (let q = 0; q < 150; q++) { const t0 = Math.floor(alea() ** 1.5 * 2.2 * SR), v = (0.3 + alea() * 0.7) * (1 - t0 / n), k = 0.25 + alea() * 0.35; let l = 0, h = 0; for (let i = 0; i < 520 && t0 + i < n; i++) { const w = (alea() * 2 - 1); l += (w - l) * k; h += (l - h) * 0.06; d[t0 + i] += (l - h) * v * Math.exp(-i / 105); } } return d; };
let gTemps = -9, gN = 0, pTemps = 0;
const GAMME = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24];
const brillant = (n, v = 1) => { const f = hz(76 + GAMME[Math.min(n, 10)]); tone(f, 0.16, 'triangle', 0.09 * v); tone(f * 1.5, 0.3, 'sine', 0.085 * v, 0.07); tone(f * 3, 0.22, 'sine', 0.022 * v, 0.08); };
export const sfx = {
  quack(pitch = 1) { tone(520 * pitch, 0.09, 'square', 0.05, 0, -200); tone(420 * pitch, 0.12, 'sawtooth', 0.035, 0.06, -150); },
  jump() { tone(280, 0.17, 'sine', 0.13, 0, 420); tone(560, 0.12, 'triangle', 0.025, 0.02, 500); },
  land(f = 1) { f = Math.min(1, Math.max(0.2, f)); tone(150, 0.13, 'sine', 0.16 * f, 0, -80); sfx.step(null, 0.9 * f + 0.4, true); },
  move() { tone(660, 0.05, 'triangle', 0.06); },
  click() { tone(880, 0.07, 'triangle', 0.09); tone(1320, 0.05, 'sine', 0.05, 0.03); },
  // de plus en plus aigu quand les réussites s’enchaînent
  good() { const t = performance.now() / 1000; if (t - gTemps < 0.05) return; gN = t - gTemps < 2.6 ? gN + 1 : 0; gTemps = t; brillant(gN > 10 ? 8 + gN % 3 : gN); },
  star(n = 0) { brillant(n); },
  bad() { tone(247, 0.16, 'triangle', 0.13, 0, -30); tone(196, 0.26, 'triangle', 0.13, 0.13, -45); },
  open() { tone(440, 0.09, 'triangle', 0.08); tone(660, 0.14, 'sine', 0.1, 0.07); },
  close() { tone(660, 0.09, 'triangle', 0.06); tone(440, 0.13, 'sine', 0.08, 0.07); },
  win() { vie.bravo++; [523, 659, 784, 1047].forEach((f, i) => { tone(f, 0.28, 'triangle', 0.12, i * 0.11); tone(f / 2, 0.3, 'sine', 0.06, i * 0.11); }); [1047, 1319, 1568].forEach((f) => tone(f, 0.8, 'sine', 0.045, 0.45)); sfx.applause(0.6, 0.3); },
  applause(v = 1, when = 0) { prendson('claque', claque, 0.42 * v, 0.95 + Math.random() * 0.1, when); },
  splash(v = 1) { sfx.step('eau', 2 * v, true); tone(300, 0.2, 'sine', 0.05 * v, 0.03, 260); },
  step(sol, v = 1, force = false) { const t = performance.now(); if (!force && t - pTemps < 110) return; pTemps = t; const s = SOLS[sol] ? sol : SOLS[vie.sol] ? vie.sol : 'pierre'; prendson('pas' + s, pasDe(s), 0.2 * v * (0.8 + Math.random() * 0.4), 0.88 + Math.random() * 0.26); },
};

// Pour les essais seulement : joue une humeur, une ambiance ou des bruitages dans un fichier au lieu du haut-parleur.
export async function rendu({ humeur = null, amb = '', fx = null, s = 20 } = {}) {
  const c = new OfflineAudioContext(2, s * 44100, 44100), o = monte(c); for (const d of sons.values()) delete d.b; o.mus.gain.value = MUS; o.amb.gain.value = AMBI; const t0 = performance.now();
  if (humeur) { const M = new Musicien(o, humeur); M.t = 0.05; while (M.t < s) M.mesure(); } if (amb) { const D = new Decor(o, amb.split(' ')); D.avance(0.001, s); } if (fx) { cible = o; try { fx(sfx, tone); } finally { cible = null; } }
  const t1 = performance.now(), b = await c.startRendering(); for (const d of sons.values()) delete d.b; return { G: b.getChannelData(0), D: b.getChannelData(1), prepare: t1 - t0, calcule: performance.now() - t1, vifs: o.vifs };
}
export const etatSon = () => ({ etat: ctx?.state, vifs: S?.vifs, humeur: voulu.m, joue: mus?.h, amb: voulu.a, pause: voulu.pause, doux: voulu.doux, mus: S?.mus.gain.value, a: S?.amb.gain.value, sons: sons.size, ko: [...sons.values()].reduce((n, d) => n + d.length * 4 / 1024, 0) | 0 });

let frVoice = null;
function pickVoice() {
  if (!('speechSynthesis' in window)) return;
  const vs = speechSynthesis.getVoices();
  // voix française : de préférence celles qui sonnent naturel (Google, Microsoft en ligne)
  const fr = vs.filter((v) => /^fr/i.test(v.lang));
  frVoice = fr.find((v) => /fr[-_]FR/i.test(v.lang) && /Google|Natural|Online|Amélie|Thomas|Denise/i.test(v.name)) || fr.find((v) => /fr[-_]FR/i.test(v.lang)) || fr[0] || null;
}
if ('speechSynthesis' in window) { pickVoice(); speechSynthesis.onvoiceschanged = pickVoice; }

export function say(text) {
  if (!settings.voice || !('speechSynthesis' in window)) return;
  try {
    speechSynthesis.cancel();
    const clean = text.replace(/[\u{1F300}-\u{1FAFF}\u2600-\u27BF]/gu, '').replace(/<[^>]+>/g, '');
    const u = new SpeechSynthesisUtterance(clean);
    u.lang = 'fr-FR'; u.rate = 1.0; u.pitch = 1.1;
    if (frVoice) u.voice = frVoice;
    dSay = performance.now() + 4000 + clean.length * 110; u.onstart = u.onend = u.onerror = () => niveaux(); // la musique baisse pendant que la voix parle
    speechSynthesis.speak(u);
  } catch (e) { /* ignore */ }
}
export function stopSay() { try { speechSynthesis.cancel(); dSay = 0; niveaux(); } catch (e) { /* ignore */ } }
