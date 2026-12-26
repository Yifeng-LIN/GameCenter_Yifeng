// Le GPS du carrefour : avant de partir, on voit la route sur une vraie carte, on choisit sa destination, puis on confirme.
// Fonds de carte IGN (plan et photos du ciel), préparés par tools/jeu95/gps_dl.py et gps_carte.py. Mètres Web Mercator.
import { DEPARTS } from './carrefour.js';

const V = '../vacances/?jeu=', R0 = 6378137, merc = (lo, la) => [lo * Math.PI / 180 * R0, Math.log(Math.tan(Math.PI / 4 + la * Math.PI / 360)) * R0];
// veh : le véhicule qui y va ; ou : le vrai endroit de France choisi pour ce décor
export const DESTINATIONS = [
  { id: 'campus', veh: 'drone', ic: '🏢', ou: 'La Garenne-Colombes', ll: [2.2407, 48.9063] },
  { id: 'eiffel', veh: 'dirigeable', ic: '🗼', ou: 'Paris', ll: [2.2945, 48.8584] },
  { id: 'roue', veh: 'dirigeable', ic: '🎡', jeu: 'La Grande Roue', ou: 'Deauville', ll: [0.07, 49.36], url: V + 'roue' },
  { id: 'train', veh: 'dirigeable', ic: '🎢', jeu: 'Les Montagnes russes', ou: 'La Rochelle', ll: [-1.15, 46.16], url: V + 'train' },
  { id: 'tampon', veh: 'dirigeable', ic: '💥', jeu: 'Les Autos tamponneuses', ou: 'Biarritz', ll: [-1.56, 43.48], url: V + 'tampon' },
  { id: 'vacances', veh: 'ballon', ic: '🏕️', ou: 'Lac de Serre-Ponçon', ll: [6.3, 44.52] },
  { id: 'ski', veh: 'ballon', ic: '⛷️', jeu: 'La Descente à ski', ou: 'Chamonix, au mont Blanc', ll: [6.87, 45.92], url: V + 'ski' },
  { id: 'luge', veh: 'ballon', ic: '🛷', jeu: 'La Luge', ou: 'Les Pyrénées', ll: [0.14, 42.94], url: V + 'luge' },
  { id: 'boules', veh: 'ballon', ic: '❄️', jeu: 'Les Boules de neige', ou: 'Gérardmer, dans les Vosges', ll: [6.88, 48.07], url: V + 'boules' },
  { id: 'parapente', veh: 'ballon', ic: '🪂', jeu: 'Le Parapente', ou: 'Le puy de Dôme', ll: [2.96, 45.77], url: V + 'parapente' },
  { id: 'ville', veh: 'fusee', ic: '🏙️', ou: 'Paris, parc de la Villette', ll: [2.388, 48.8956] },
  { id: 'iles', veh: 'fusee', ic: '☁️', jeu: 'Les Îles du ciel', ou: 'Au-dessus de la Corse', ll: [9.0, 42.15], url: V + 'iles' },
  { id: 'ocean', veh: 'sousmarin', ic: '🐠', ou: 'L’île de Port-Cros', ll: [6.4, 42.98], tunnel: true },
  { id: 'bateau', veh: 'sousmarin', ic: '🚤', jeu: 'La Balade en vedette', ou: 'Le golfe du Morbihan', ll: [-2.85, 47.5], url: V + 'bateau', eau: [[2.25, 48.94], [2.09, 48.99], [1.72, 48.99], [1.48, 49.09], [1.4, 49.24], [1.08, 49.43], [0.73, 49.52], [0.1, 49.45], [-1.2, 49.9], [-2.4, 49.75], [-3.7, 49.05], [-5.3, 48.75], [-5.3, 47.95], [-3.7, 47.3]] },
  { id: 'foret', veh: 'jeep', ic: '🌲', ou: 'La forêt de Fontainebleau', ll: [2.68, 48.41] },
  { id: 'auto', veh: 'jeep', ic: '🏁', jeu: 'La Course de 4x4', ou: 'Le Morvan', ll: [4.03, 47.1], url: V + 'auto' },
  { id: 'acro', veh: 'jeep', ic: '🧗', jeu: 'Le Grand Parcours', ou: 'La forêt des Landes', ll: [-0.77, 44.2], url: V + 'acro' },
  { id: 'singes', veh: 'jeep', ic: '🐒', jeu: 'L’Île aux singes', ou: 'Rocamadour', ll: [1.63, 44.8], url: V + 'singes' },
  { id: 'grotte', veh: 'jeep', ic: '💎', jeu: 'La Grotte aux cristaux', ou: 'Les gorges de l’Ardèche', ll: [4.42, 44.39], url: V + 'grotte' },
  { id: 'potager', veh: 'tracteur', ic: '🎃', ou: 'Versailles', ll: [2.1212, 48.8] },
  { id: 'carroz', veh: 'helico', ic: '🏔️', ou: 'Les Carroz, en Haute-Savoie', ll: [6.643, 46.026] },
  { id: 'brumeval', veh: 'planeur', ic: '🐈', ou: 'Le lac de Guerlédan, en Bretagne', ll: [-3.06, 48.2] },
  { id: 'huizhou', veh: 'avion', ic: '🏮', ou: 'Huizhou, en Chine', ll: [114.44, 23.04], monde: true },
].map((d) => ({ ...d, jeu: d.jeu || DEPARTS[d.veh].jeu, url: d.url || DEPARTS[d.veh].url, img: d.url ? 'vacances' : DEPARTS[d.veh].img, attend: !d.url && DEPARTS[d.veh].attend, m: merc(...d.ll) }));
const VEH = { avion: '✈️', drone: '🚁', dirigeable: '🎈', ballon: '🎈', fusee: '🚀', sousmarin: '🤿', jeep: '🚙', tracteur: '🚜', helico: '🚁', planeur: '🪁' }, NOMS = { avion: 'L’avion', drone: 'Le drone', dirigeable: 'Le dirigeable', ballon: 'La montgolfière', fusee: 'La fusée', sousmarin: 'Le sous-marin', jeep: 'Le 4x4', tracteur: 'Le tracteur', helico: 'L’hélicoptère', planeur: 'Le cerf-volant' };
const FONDS = [['france', -620000, 5050000, 1120000, 6660000], ['region', 70000, 6080000, 430000, 6390000, 600000, 330000], ['paris', 212000, 6220000, 292000, 6298000, 130000, 80000]];
// carte du monde (Natural Earth, domaine public, tools/huizhou/monde.py) : seulement pour les voyages loin de France
const MONDE = ['monde', ...merc(-60, -40), ...merc(180, 78)], LOIN = [MONDE, [...FONDS[0], 3400000, 1700000], ...FONDS.slice(1)], fonds = (q) => (q?.monde ? LOIN : FONDS);
const pas = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// geo : le départ et les routes, lus dans le fichier chiffré
export function gps(geo, { carte, tactile }) {
  const im = {}; let c = null, g = null, L = [], d = null, veh = null, T = 0, vue = null, but = null, R = [], cum = [], long = 0;
  const charge = () => { for (const [n] of [...FONDS, ...L.some((q) => q.monde) ? [MONDE] : []]) if (!im[n]) { im[n] = new Image(); im[n].src = new URL(`./gps/${n}.webp`, import.meta.url).href; } };
  // ---------- la route : vraies routes en voiture, la Seine et la mer en sous-marin, une courbe dans le ciel ----------
  function route(q) {
    const A = geo.depart, B = q.m, r = geo.routes[q.id]; if (r) return [A, ...r, B];
    if (q.eau) { const P = [A, ...q.eau.map((p) => merc(...p)), B], O = []; for (let i = 0; i < P.length - 1; i++) { const p = [P[Math.max(0, i - 1)], P[i], P[i + 1], P[Math.min(P.length - 1, i + 2)]]; for (let k = 0; k < 10; k++) { const t = k / 10; O.push([0, 1].map((j) => 0.5 * (2 * p[1][j] + (p[2][j] - p[0][j]) * t + (2 * p[0][j] - 5 * p[1][j] + 4 * p[2][j] - p[3][j]) * t * t + (3 * p[1][j] - p[0][j] - 3 * p[2][j] + p[3][j]) * t * t * t))); } } return [...O, B]; }
    const x = B[0] - A[0], y = B[1] - A[1], k = q.tunnel || q.veh === 'drone' ? 0 : 0.12 * Math.sign(x || 1), O = []; for (let i = 0; i <= 60; i++) { const t = i / 60, h = 4 * t * (1 - t) * k; O.push([A[0] + x * t - y * h, A[1] + y * t + x * h]); } return O;
  }
  const rayon = (p) => { const la = 2 * Math.atan(Math.exp(p[1] / R0)) - Math.PI / 2, lo = p[0] / R0; return [Math.cos(la) * Math.cos(lo), Math.cos(la) * Math.sin(lo), Math.sin(la)]; };
  const km = (q) => { if (q.monde) { const a = rayon(geo.depart), b = rayon(q.m); return Math.round(Math.acos(a[0] * b[0] + a[1] * b[1] + a[2] * b[2]) * 63.71) * 100; } const P = route(q); let s = 0; for (let i = 1; i < P.length; i++) s += Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]) * Math.cos(2 * Math.atan(Math.exp((P[i][1] + P[i - 1][1]) / 2 / R0)) - Math.PI / 2); s /= 1000; return s < 30 ? Math.round(s) : Math.round(s / 5) * 5; };
  function vise(q, doux) {
    d = q; T = 0; R = route(q); cum = [0]; for (let i = 1; i < R.length; i++) cum.push(cum[i - 1] + Math.hypot(R[i][0] - R[i - 1][0], R[i][1] - R[i - 1][1])); long = cum[cum.length - 1];
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (const [x, y] of R) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    const f = c.width / c.height, l = Math.max((x1 - x0) * 1.55, (y1 - y0) * 1.7 * f, 9000); { const [, a, b, e, h] = fonds(q)[0], w = Math.min(l, e - a, (h - b) * f), H = w / f, t = (v, m, M) => (m > M ? (m + M) / 2 : Math.min(M, Math.max(m, v))); but = [t((x0 + x1) / 2, a + w / 2, e - w / 2), t((y0 + y1) / 2 + H * 0.04, b + H / 2, h - H / 2), w]; } if (!doux || !vue) vue = [...geo.depart, 14000];
    for (const b of document.querySelectorAll('.gps [data-f=gpsva]')) { const v = b.dataset.v === q.id; b.classList.toggle('vu', v); if (v) { const o = b.parentNode; o.scrollTop = b.offsetTop - o.offsetTop - o.clientHeight / 2 + b.offsetHeight / 2; } }
    const i = document.getElementById('gpsinfo'); if (i) i.innerHTML = `<b>${q.ic} ${q.jeu}</b><span>${q.ou}</span><em>${VEH[q.veh]} ${NOMS[q.veh]}, ${km(q)} km</em>`;
  }
  const X = (x) => (x - vue[0]) / vue[2] * c.width + c.width / 2, Y = (y) => (vue[1] - y) / vue[2] * c.width + c.height / 2;
  const pt = (s) => { let i = 1; while (i < cum.length - 1 && cum[i] < s) i++; const k = Math.min(1, Math.max(0, (s - cum[i - 1]) / (cum[i] - cum[i - 1] || 1))); return [R[i - 1][0] + (R[i][0] - R[i - 1][0]) * k, R[i - 1][1] + (R[i][1] - R[i - 1][1]) * k, i]; };
  const rond = (x, y, r, ic, fond, bord) => { g.beginPath(); g.arc(x, y, r, 0, 7); g.fillStyle = fond; g.fill(); g.lineWidth = r * 0.16; g.strokeStyle = bord; g.stroke(); g.fillStyle = '#000'; g.font = `${r * 1.15}px "Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(ic, x, y + r * 0.07); };
  const mot = (t, x, y, p) => { g.font = `900 ${p}px Nunito,"Segoe UI",sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; const w = g.measureText(t).width / 2 + 6; x = Math.min(c.width - w, Math.max(w, x)); g.lineJoin = 'round'; g.lineWidth = p * 0.3; g.strokeStyle = '#fffffff0'; g.strokeText(t, x, y); g.fillStyle = '#14243d'; g.fillText(t, x, y); };
  function dessine(dt) {
    if (!c || !c.isConnected || !d) { c = null; return; } T += dt; const b = c.getBoundingClientRect(), k = Math.min(2, devicePixelRatio || 1), w = Math.max(200, Math.round(b.width * k)), h = Math.max(150, Math.round(b.height * k)); if (Math.abs(c.width - w) > 2 || Math.abs(c.height - h) > 2) { c.width = w; c.height = h; vise(d, true); }
    // la vue part du carrefour et recule jusqu’à montrer tout le trajet
    if (T > 0.35) { const e = 1 - Math.exp(-dt * 2.6); vue[0] += (but[0] - vue[0]) * e; vue[1] += (but[1] - vue[1]) * e; vue[2] *= Math.pow(but[2] / vue[2], e); }
    g.globalAlpha = 1; g.fillStyle = '#dcdfd2'; g.fillRect(0, 0, w, h); g.imageSmoothingQuality = 'high'; for (const [n, x0, y0, x1, y1, a, z] of fonds(d)) { const m = im[n], hw = vue[2] / 2, hh = hw * h / w, bord = d.monde ? 1 : Math.min(vue[0] - hw - x0, x1 - vue[0] - hw, vue[1] - hh - y0, y1 - vue[1] - hh) / vue[2], o = a ? (1 - pas(z, a, vue[2])) * pas(-0.1, 0, bord) : 1; if (o <= 0 || !m.complete || !m.naturalWidth) continue; g.globalAlpha = o; g.drawImage(m, X(x0), Y(y1), X(x1) - X(x0), Y(y0) - Y(y1)); } g.globalAlpha = 1;
    const u = Math.min(w, h * 1.4) / 640, fait = long * pas(0.5, 2.3, T), fil = (l, col, dash) => { g.beginPath(); g.moveTo(X(R[0][0]), Y(R[0][1])); const p = pt(fait); for (let i = 1; i < p[2]; i++) g.lineTo(X(R[i][0]), Y(R[i][1])); g.lineTo(X(p[0]), Y(p[1])); g.lineWidth = l * u; g.strokeStyle = col; g.setLineDash(dash || []); g.stroke(); g.setLineDash([]); }; g.lineCap = g.lineJoin = 'round';
    for (const q of L) if (q !== d && !(vue[2] > 4e6)) { const x = X(q.m[0]), y = Y(q.m[1]); rond(x, y, 17 * u, q.ic, '#fffdf7', '#ffb703'); }
    fil(13, '#ffffff'); fil(8, d.tunnel ? '#7a3fd0' : '#1f78ff', d.tunnel ? [2 * u, 15 * u] : null);
    rond(X(geo.depart[0]), Y(geo.depart[1]), 17 * u, '🧭', '#ffffff', '#1f78ff'); const x = X(d.m[0]), y = Y(d.m[1]), s = 1 + 0.07 * Math.sin(T * 4); rond(x, y, 25 * u * s, d.ic, '#ffd23f', '#e0364c'); mot(d.ou, x, y + (y > h * 0.78 ? -44 : 44) * u, 23 * u);
    const a = T < 2.4 ? fait : long * (((T - 2.4) / 5) % 1), v = pt(a); if (d.veh !== 'x') rond(X(v[0]), Y(v[1]), 19 * u, VEH[d.veh], '#ffffff', '#14243d');
  }
  return {
    get d() { return d; }, dessine, choisit(id) { vise(DESTINATIONS.find((q) => q.id === id), true); document.querySelector('.gps button.p')?.focus({ preventScroll: true }); },
    ouvre(v = null) {
      veh = v; L = DESTINATIONS.filter((q) => !v || q.veh === v); charge(); vue = null;
      carte(`<div class="gps${L.length < 2 ? ' seul' : ''}"><canvas width="960" height="600"></canvas><div class="cote"><div id="gpsinfo"></div>${L.length > 1 ? `<div class="ou">${L.map((q) => `<button data-f="gpsva" data-v="${q.id}"><i>${q.ic}</i>${q.jeu}</button>`).join('')}</div>` : ''}<div class="b"><button class="p" data-f="gpspart">Départ !</button><button data-f="gpsnon">Retour</button></div></div></div>`, 'large carteg');
      c = document.querySelector('.gps canvas'); g = c.getContext('2d'); const q = L[0]; c.onclick = (ev) => { const b = c.getBoundingClientRect(), x = (ev.clientX - b.left) / b.width * c.width, y = (ev.clientY - b.top) / b.height * c.height; let m = null, bd = (tactile() ? 60 : 40) * c.width / b.width; for (const o of L) { const e = Math.hypot(X(o.m[0]) - x, Y(o.m[1]) - y); if (e < bd) { bd = e; m = o; } } if (m && m !== d) this.choisit(m.id); }; vise(q); dessine(0.001);
    },
  };
}
