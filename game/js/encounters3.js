// Deux nouveaux grands mondes : la Forêt et le Monde sous-marin.
// Chaque réponse se valide avec un bouton (jamais automatiquement).
// Niveau visé : enfants d’environ 10 ans — il faut réfléchir, mais tout est expliqué.
import { H } from './encounters.js';

const STATS = 'Probabilités';
const RISK = 'Risque et sécurité';

// ───────────────────────── LA FORÊT ─────────────────────────
export const FOREST_ENCOUNTERS = [
  // ① Échantillon : estimer le nombre d’arbres malades
  {
    id: 'fo1', icon: '🌲', title: 'Combien d’arbres sont malades ?', tech: STATS, level: 2, zone: 'f_sample', world: 'forest',
    npc: 'Madame Hérisson la garde forestière',
    intro: 'Ma forêt a 300 arbres. Certains ont une maladie des feuilles, mais je n’ai pas le temps de tous les examiner ! Si je regarde seulement quelques arbres pris au hasard, est-ce que je peux deviner combien il y en a de malades en tout ?',
    goal: 'Examine des arbres au hasard (au moins 30), puis choisis ton estimation et appuie sur « ✅ Valider mon estimation ».',
    note: { title: 'Un échantillon au hasard ressemble au tout', text: 'Si 1 arbre sur 5 est malade dans ton échantillon, alors environ 1 arbre sur 5 est malade dans toute la forêt. Plus l’échantillon est grand, plus l’estimation est fiable.', real: 'Les sondages, les contrôles de qualité dans les usines et les comptages d’animaux sauvages utilisent des échantillons.' },
    create(api) {
      const { bg, txt, rr, circle, rng } = H;
      const r = rng(31);
      const N = 300, SICK = 60;
      const sick = []; for (let i = 0; i < N; i++) sick.push(i < SICK);
      for (let i = N - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [sick[i], sick[j]] = [sick[j], sick[i]]; }
      const seen = new Set(); let size = 1, ans = 0, done = false;
      const SIZES = [1, 5, 10];
      const OPTS = [20, 60, 120, 200];
      const nSick = () => [...seen].filter((i) => sick[i]).length;
      return {
        startStatus: 'Choisis combien d’arbres examiner d’un coup, puis appuie sur « 🔍 Examiner ».',
        controls: [
          { type: 'choice', label: 'Arbres à examiner', options: () => SIZES.map((s) => s + ' arbre' + (s > 1 ? 's' : '')), get: () => size, set: (v) => { size = v; }, disabled: () => done },
          { type: 'button', label: '🔍 Examiner au hasard', disabled: () => done, press: () => {
            let k = SIZES[size];
            while (k > 0 && seen.size < N) { const i = Math.floor(r() * N); if (!seen.has(i)) { seen.add(i); k--; } }
            api.sfx.click();
            const s = nSick(), n = seen.size, pc = Math.round(s / n * 100);
            api.status(`Tu as examiné ${n} arbres : ${s} malades, c’est ${pc} % de ton échantillon. ${n < 30 ? 'Encore un peu : avec peu d’arbres, le hasard peut te tromper.' : `Si c’est pareil partout : ${pc} % de 300 ≈ ${Math.round(pc * 3)} arbres.`}`, '');
          } },
          { type: 'choice', label: 'Dans toute la forêt, il y a environ…', options: () => OPTS.map((o) => o + ' arbres malades'), get: () => ans, set: (v) => { ans = v; }, disabled: () => done },
          { type: 'button', primary: true, label: '✅ Valider mon estimation', disabled: () => done, press: () => {
            if (seen.size < 30) { api.sfx.bad(); api.status(`Tu n’as examiné que ${seen.size} arbres. Examine-en au moins 30 pour que ton estimation soit sérieuse.`, 'warn'); return; }
            if (OPTS[ans] === 60) {
              done = true; api.sfx.good();
              api.status(`Exact ! Il y a vraiment 60 arbres malades, 1 sur 5. Ton échantillon disait environ ${Math.round(nSick() / seen.size * 300)} : c’est proche, une estimation n’est jamais pile juste. Et tu n’as pas eu besoin de tout examiner !`, 'ok');
              setTimeout(() => api.win('La garde forestière sait combien de remèdes préparer ! 🌲'), 1200);
            } else {
              api.sfx.bad();
              const pc = Math.round(nSick() / seen.size * 100);
              api.status(`Hmm… Dans ton échantillon, ${pc} % des arbres sont malades. Calcule ${pc} % de 300 arbres (c’est ${pc} × 3) et choisis le nombre le plus proche.`, 'warn');
            }
          } },
        ],
        draw(ctx, w, h) {
          bg(ctx, w, h, '#eef7e6', '#d9ecc8');
          for (let i = 0; i < N; i++) {
            const x = 18 + (i % 25) * 15.4, y = 28 + Math.floor(i / 25) * 25;
            const s = seen.has(i);
            ctx.fillStyle = '#7a5230'; ctx.fillRect(x - 1, y + 4, 3, 7);
            circle(ctx, x, y, 6.5, s ? (sick[i] ? '#d4a017' : '#2e9e4f') : '#9fb79a', s ? '#0005' : null, 1);
            if (s && sick[i]) circle(ctx, x + 2, y - 1, 1.8, '#8a4b00');
          }
          const n = seen.size, sk = nSick();
          rr(ctx, 400, 24, 150, 296, 14, '#ffffffd0', '#0002', 1);
          txt(ctx, 'Ton échantillon', 475, 44, 14, '#335', 'center', '800');
          txt(ctx, `${n} examinés`, 475, 72, 14, '#333');
          txt(ctx, `🟢 ${n - sk} sains`, 475, 98, 14, '#2e7d32', 'center', '700');
          txt(ctx, `🟡 ${sk} malades`, 475, 122, 14, '#a06800', 'center', '700');
          if (n) {
            const p = sk / n;
            ctx.fillStyle = '#2e9e4f'; ctx.beginPath(); ctx.moveTo(475, 190); ctx.arc(475, 190, 42, 0, 7); ctx.fill();
            ctx.fillStyle = '#d4a017'; ctx.beginPath(); ctx.moveTo(475, 190); ctx.arc(475, 190, 42, -Math.PI / 2, -Math.PI / 2 + p * Math.PI * 2); ctx.fill();
            txt(ctx, `${Math.round(p * 100)} % malades`, 475, 252, 15, '#7a4b00', 'center', '900');
            txt(ctx, `→ ${Math.round(p * 100)} % de 300`, 475, 278, 13, '#555');
            txt(ctx, `≈ ${Math.round(p * 300)} arbres`, 475, 300, 15, '#333', 'center', '800');
          }
          txt(ctx, 'Arbres gris = pas encore examinés (on ne sait pas)', 200, 340, 12, '#556');
        },
      };
    },
  },

  // ② Arbre de décision : reconnaître les empreintes
  {
    id: 'fo2', icon: '🐾', title: 'Les empreintes dans la boue', tech: 'Arbre de décision', level: 3, zone: 'f_tracks', world: 'forest',
    npc: 'Monsieur Loup le pisteur',
    intro: 'Des animaux passent la nuit près du village. Je veux une caméra qui reconnaît leurs empreintes toute seule, avec seulement DEUX questions. Quatre animaux : le renard, le lynx, l’ours et le blaireau. Quelles questions faut-il poser, et dans quel ordre ?',
    goal: 'Choisis la 1re question et la 2e question. Chaque feuille de l’arbre doit garder UN seul animal. Puis appuie sur « ✅ Tester mon arbre ».',
    note: { title: 'La meilleure première question sépare le plus', text: 'Un bon arbre de décision commence par la question qui coupe le groupe le mieux. Toutes les questions ne se valent pas : certaines laissent des animaux mélangés.', real: 'Les applis qui reconnaissent les oiseaux ou les plantes, et les médecins qui suivent une liste de questions, utilisent des arbres de ce genre.' },
    create(api) {
      const { bg, txt, rr, emoji } = H;
      const A = [
        { e: '🦊', n: 'Renard', doigts: 4, griffes: 'oui', taille: 'moyenne' },
        { e: '🐱', n: 'Lynx', doigts: 4, griffes: 'non', taille: 'moyenne' },
        { e: '🐻', n: 'Ours', doigts: 5, griffes: 'oui', taille: 'grande' },
        { e: '🦡', n: 'Blaireau', doigts: 5, griffes: 'oui', taille: 'petite' },
      ];
      const Q = [
        { k: 'doigts', q: 'Combien de doigts ?', vals: [4, 5], lab: (v) => v + ' doigts' },
        { k: 'griffes', q: 'Griffes visibles ?', vals: ['oui', 'non'], lab: (v) => 'griffes : ' + v },
        { k: 'taille', q: 'Taille de l’empreinte ?', vals: ['petite', 'moyenne', 'grande'], lab: (v) => v },
      ];
      let q1 = 0, q2 = 1, done = false, tested = false; // les feuilles ne se colorent qu’après « Tester »
      const leaves = () => {
        const out = [];
        for (const v of Q[q1].vals) {
          const grp = A.filter((a) => a[Q[q1].k] === v);
          if (!grp.length) continue;
          if (grp.length === 1 || q2 === q1) { out.push({ path: [Q[q1].lab(v)], grp }); continue; }
          for (const v2 of Q[q2].vals) { const g2 = grp.filter((a) => a[Q[q2].k] === v2); if (g2.length) out.push({ path: [Q[q1].lab(v), Q[q2].lab(v2)], grp: g2 }); }
        }
        return out;
      };
      return {
        startStatus: 'Regarde le tableau des empreintes, puis construis ton arbre de 2 questions.',
        controls: [
          { type: 'choice', label: '1re question', options: () => Q.map((x) => x.q), get: () => q1, set: (v) => { q1 = v; tested = false; }, disabled: () => done },
          { type: 'choice', label: '2e question (si besoin)', options: () => Q.map((x) => x.q), get: () => q2, set: (v) => { q2 = v; tested = false; }, disabled: () => done },
          { type: 'button', primary: true, label: '✅ Tester mon arbre', disabled: () => done, press: () => {
            tested = true; setTimeout(() => { if (!done) tested = false; }, 6000);
            const L = leaves(); const mixed = L.filter((l) => l.grp.length > 1);
            if (q1 === q2) { api.sfx.bad(); api.status('Tu as choisi deux fois la même question : la 2e ne sépare plus rien ! Prends une autre question.', 'warn'); return; }
            if (mixed.length) {
              api.sfx.bad();
              const g = mixed[0].grp; const q2ok = Q.some((qq, k) => k !== q1 && new Set(g.map((a) => a[qq.k])).size === g.length);
              const ok2 = Q.findIndex((qq, k) => k !== q1 && new Set(g.map((a) => a[qq.k])).size === g.length);
              const hint = mixed.length === 1 && q2ok ? `Ta 1re question est bonne ! Mais pour séparer ${g.map((a) => a.n).join(' et ')}, change la 2e question (regarde le tableau : qu’est-ce qui est différent entre eux ?).` : 'Change la 1re question : une même 2e question doit pouvoir séparer chaque groupe qui reste.';
              void ok2;
              api.status(`Raté : ${mixed.map((l) => l.grp.map((a) => a.n).join(' et ')).join(', puis ')} restent mélangés dans la même feuille. ${hint}`, 'warn');
              return;
            }
            done = true; api.sfx.good();
            api.status(`Bravo ! Chaque feuille a un seul animal. « ${Q[q1].q} » puis « ${Q[q2].q} » : la caméra reconnaît les 4 animaux.`, 'ok');
            setTimeout(() => api.win('La caméra du pisteur reconnaît toutes les empreintes ! 🐾'), 1200);
          } },
        ],
        draw(ctx, w, h) {
          bg(ctx, w, h, '#f4efe4', '#e7dcc6');
          // tableau
          rr(ctx, 10, 10, 260, 170, 12, '#ffffffd0', '#0002', 1);
          txt(ctx, 'Animal', 50, 26, 11, '#555', 'center', '800'); txt(ctx, 'doigts', 120, 26, 11, '#555', 'center', '800'); txt(ctx, 'griffes', 175, 26, 11, '#555', 'center', '800'); txt(ctx, 'taille', 232, 26, 11, '#555', 'center', '800');
          A.forEach((a, i) => {
            const y = 56 + i * 34;
            emoji(ctx, a.e, 30, y, 22); txt(ctx, a.n, 70, y, 11, '#333', 'center', '700');
            txt(ctx, String(a.doigts), 120, y, 14, '#333', 'center', '800'); txt(ctx, a.griffes, 175, y, 13, '#333', 'center', '700'); txt(ctx, a.taille, 232, y, 12, '#333', 'center', '700');
          });
          // arbre
          const L = leaves();
          rr(ctx, 290, 10, 260, 46, 12, '#5d4037'); txt(ctx, '❓ ' + Q[q1].q, 420, 33, 14, '#fff', 'center', '800');
          const top = Q[q1].vals.filter((v) => A.some((a) => a[Q[q1].k] === v));
          top.forEach((v, bi) => {
            const bx = 290 + (bi + 0.5) * (262 / top.length);
            ctx.strokeStyle = '#8d6e63'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(420, 56); ctx.lineTo(bx, 120); ctx.stroke();
            txt(ctx, Q[q1].lab(v), (420 + bx) / 2 + (bx < 400 ? -18 : bx > 440 ? 18 : 0), 88, 11, '#5d4037', 'center', '800');
            const mine = L.filter((l) => l.path[0] === Q[q1].lab(v));
            mine.forEach((l, li) => {
              const lx = Math.max(322, Math.min(518, bx + (li - (mine.length - 1) / 2) * Math.min(80, 262 / top.length / Math.max(1, mine.length) * 1.6)));
              const ok = l.grp.length === 1; const shown = tested;
              if (l.path[1]) { ctx.strokeStyle = '#bcaaa4'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(bx, 132); ctx.lineTo(lx, 220); ctx.stroke(); txt(ctx, l.path[1].replace('griffes : ', ''), lx, 200, 9, '#6d4c41', 'center', '700'); }
              const ly = l.path[1] ? 260 : 175;
              rr(ctx, lx - 30, ly - 26, 60, 56, 12, !shown ? '#f5f5f5' : ok ? '#e8f5e9' : '#ffebee', !shown ? '#9e9e9e' : ok ? '#43a047' : '#e53935', 2);
              txt(ctx, shown ? l.grp.map((a) => a.e).join('') : '❔', lx, ly - 4, l.grp.length > 2 && shown ? 14 : 18);
              txt(ctx, !shown ? 'à tester' : ok ? '✓ seul' : '✗ mélangés', lx, ly + 20, 9, !shown ? '#757575' : ok ? '#2e7d32' : '#c62828', 'center', '800');
            });
            if (mine.length && mine[0].path[1]) { const w2 = Math.min(140, 262 / top.length - 6); rr(ctx, bx - w2 / 2, 120, w2, 24, 10, '#795548'); txt(ctx, top.length > 2 ? '❓ ' + Q[q2].k : '❓ ' + Q[q2].q, bx, 132, 10, '#fff', 'center', '800'); }
          });
          txt(ctx, 'Vert = feuille réussie · Rouge = encore mélangés', 420, 345, 10, '#555');
        },
      };
    },
  },

  // ③ Risque : où mettre les 2 tours de guet contre le feu
  {
    id: 'fo3', icon: '🔥', title: 'Les tours de guet contre le feu', tech: RISK, level: 3, zone: 'f_fire', world: 'forest',
    npc: 'Capitaine Ourse la pompière',
    intro: 'L’été, il peut y avoir des feux de forêt. Je n’ai que DEUX tours de guet. Certaines zones prennent feu souvent, d’autres rarement. Et un feu près de l’école, c’est bien plus grave qu’un feu près d’un vieux rocher. Où placer mes tours ?',
    goal: 'Pour chaque zone, risque = probabilité × gravité. Choisis les 2 zones au plus grand risque avec « 🗼 Mettre / enlever une tour », puis « ✅ Valider ».',
    note: { title: 'Risque = probabilité × gravité', text: 'Un danger fréquent mais sans conséquence n’est pas forcément le plus important. Un danger moyen près de quelque chose de précieux peut être pire. On multiplie les deux pour comparer.', real: 'Les pompiers, les villes et les assurances classent les risques comme ça pour mettre leurs moyens là où c’est le plus utile.' },
    create(api) {
      const { bg, txt, rr, emoji } = H;
      const Z = [
        { e: '🪨', n: 'Rochers secs', c: 3, g: 1, why: 'très sec, mais rien à protéger' },
        { e: '🏫', n: 'Près de l’école', c: 2, g: 3, why: 'assez sec, et il y a des enfants' },
        { e: '💧', n: 'Bord du lac', c: 1, g: 2, why: 'humide, quelques cabanes' },
        { e: '🏡', n: 'Près du village', c: 3, g: 2, why: 'très sec, maisons proches' },
        { e: '🌿', n: 'Clairière', c: 2, g: 1, why: 'herbe, personne autour' },
        { e: '🦌', n: 'Refuge des cerfs', c: 1, g: 3, why: 'humide, animaux rares' },
      ];
      const CH = ['', 'rare (1)', 'parfois (2)', 'souvent (3)'] /* probabilité */, GR = ['', 'pas grave (1)', 'grave (2)', 'très grave (3)'];
      let sel = 0, done = false, show = false;
      const towers = new Set();
      const risk = (z) => z.c * z.g;
      return {
        startStatus: 'Lis la probabilité (souvent ou rarement) et la gravité de chaque zone. Calcule le risque : probabilité × gravité.',
        controls: [
          { type: 'choice', label: 'Zone', options: () => Z.map((z) => z.e + ' ' + z.n), get: () => sel, set: (v) => { sel = v; }, disabled: () => done },
          { type: 'button', label: '🗼 Mettre / enlever une tour', disabled: () => done, press: () => {
            if (towers.has(sel)) towers.delete(sel);
            else { if (towers.size >= 2) { api.sfx.bad(); api.status('Tu n’as que 2 tours ! Enlève-en une d’abord.', 'warn'); return; } towers.add(sel); }
            api.sfx.click(); api.status(`Tours placées : ${[...towers].map((i) => Z[i].n).join(' et ') || 'aucune'}.`, '');
          } },
          { type: 'button', label: '🧮 Montrer les calculs', disabled: () => done, press: () => { show = !show; } },
          { type: 'button', primary: true, label: '✅ Valider', disabled: () => done, press: () => {
            if (towers.size < 2) { api.sfx.bad(); api.status('Place tes 2 tours avant de valider.', 'warn'); return; }
            show = true;
            const ok = towers.has(1) && towers.has(3);
            if (ok) { done = true; api.sfx.good(); api.status('Parfait ! L’école (2 × 3 = 6) et le village (3 × 2 = 6) ont le plus grand risque. Les rochers prennent souvent feu, mais 3 × 1 = 3 seulement.', 'ok'); setTimeout(() => api.win('Les tours de guet protègent l’école et le village ! 🗼'), 1200); }
            else { api.sfx.bad(); const bad = [...towers].filter((i) => i !== 1 && i !== 3)[0]; api.status(`${Z[bad].e} ${Z[bad].n} : ${Z[bad].c} × ${Z[bad].g} = ${risk(Z[bad])}. Il existe des zones avec un risque plus grand. Regarde les calculs !`, 'warn'); }
          } },
        ],
        draw(ctx, w, h, t) {
          bg(ctx, w, h, '#fff4e5', '#ffe3c2');
          Z.forEach((z, i) => {
            const x = 12 + (i % 3) * 182, y = 12 + Math.floor(i / 3) * 170;
            const hl = i === sel;
            rr(ctx, x, y, 172, 160, 14, towers.has(i) ? '#fff3c4' : '#ffffffd0', hl ? '#ff7043' : '#0002', hl ? 4 : 1);
            emoji(ctx, z.e, x + 30, y + 32, 30);
            if (towers.has(i)) emoji(ctx, '🗼', x + 145, y + 30, 28);
            txt(ctx, z.n, x + 86, y + 66, 13, '#333', 'center', '900');
            txt(ctx, '🔥 probabilité : ' + CH[z.c], x + 86, y + 88, 11, '#bf360c', 'center', '700');
            txt(ctx, '💔 gravité : ' + GR[z.g], x + 86, y + 106, 11, '#6a1b9a', 'center', '700');
            txt(ctx, z.why, x + 86, y + 124, 10, '#666');
            if (show) { rr(ctx, x + 36, y + 134, 100, 20, 10, risk(z) >= 6 ? '#e53935' : risk(z) >= 3 ? '#ffa000' : '#66bb6a'); txt(ctx, `${z.c} × ${z.g} = ${risk(z)}`, x + 86, y + 144, 12, '#fff', 'center', '900'); }
          });
        },
      };
    },
  },

  // ④ Réseau de neurones : régler le seuil du piège photo
  {
    id: 'fo4', icon: '📷', title: 'Le piège photo intelligent', tech: 'Réseau de neurones', level: 3, zone: 'f_camera', world: 'forest',
    npc: 'Mademoiselle Chouette la photographe',
    intro: 'Mon piège photo a une petite IA. Pour chaque photo, elle donne un « score de loup » de 0 à 100 : plus il est haut, plus elle pense que c’est un loup. Mais à partir de quel score faut-il prévenir les bergers ? Trop bas : fausses alertes. Trop haut : un loup passe sans qu’on le voie !',
    goal: 'Règle le seuil d’alerte. Il ne doit manquer AUCUN loup, avec au maximum 1 fausse alerte. Puis appuie sur « ✅ Valider le seuil ».',
    note: { title: 'Une IA donne un score, c’est nous qui choisissons le seuil', text: 'L’IA ne dit pas « oui » ou « non » : elle dit « je suis sûre à 70 % ». En choisissant le seuil, on choisit entre rater des choses importantes et avoir des fausses alertes. Une IA n’est presque jamais parfaite.', real: 'Les filtres anti-spam, les détecteurs de fraude bancaire et les aides au diagnostic médical ont tous un seuil choisi par des humains.' },
    create(api) {
      const { bg, txt, rr, emoji } = H;
      const P = [
        { e: '🐺', wolf: true, s: 93 }, { e: '🐺', wolf: true, s: 84 }, { e: '🐺', wolf: true, s: 76 }, { e: '🐺', wolf: true, s: 69 }, { e: '🐺', wolf: true, s: 62 },
        { e: '🐕', wolf: false, s: 66, n: 'un gros chien' }, { e: '🦊', wolf: false, s: 54, n: 'un renard' }, { e: '🦌', wolf: false, s: 31, n: 'un cerf' }, { e: '🐗', wolf: false, s: 22, n: 'un sanglier' }, { e: '🐇', wolf: false, s: 9, n: 'un lapin' }, { e: '🦊', wolf: false, s: 46, n: 'un renard' }, { e: '🐕', wolf: false, s: 38, n: 'un chien' },
      ];
      let th = 90, done = false;
      const stats = () => { const missed = P.filter((p) => p.wolf && p.s < th).length; const fa = P.filter((p) => !p.wolf && p.s >= th).length; return { missed, fa }; };
      return {
        startStatus: 'Au-dessus du seuil = alerte 🚨. En dessous = rien. Bouge le seuil et regarde qui déclenche l’alerte.',
        controls: [
          { type: 'slider', label: 'Seuil d’alerte (score de loup)', min: 0, max: 100, step: 2, get: () => th, set: (v) => { th = v; const s = stats(); api.status(`Seuil ${th} : ${s.missed} loup(s) raté(s), ${s.fa} fausse(s) alerte(s).`, ''); }, fmt: (v) => String(v), disabled: () => done },
          { type: 'button', primary: true, label: '✅ Valider le seuil', disabled: () => done, press: () => {
            const s = stats();
            if (s.missed) { api.sfx.bad(); api.status(`Attention : ${s.missed} loup(s) passent sans alerte ! Les bergers ne seront pas prévenus. Baisse le seuil.`, 'warn'); return; }
            if (s.fa > 1) { api.sfx.bad(); api.status(`${s.fa} fausses alertes : les bergers vont courir pour rien et finir par ne plus écouter. Monte un peu le seuil.`, 'warn'); return; }
            done = true; api.sfx.good();
            api.status(`Bien réglé ! Tous les loups sont repérés. Le gros chien (score 66) donne une fausse alerte : l’IA n’est pas parfaite, mais tu as choisi le meilleur compromis.`, 'ok');
            setTimeout(() => api.win('Les bergers sont prévenus à temps, sans courir pour rien ! 📷'), 1200);
          } },
        ],
        draw(ctx, w, h) {
          bg(ctx, w, h, '#eef3f8', '#dbe6f0');
          const X = (v) => 30 + v * 5;
          rr(ctx, X(0), 150, 500, 10, 5, '#cfd8dc');
          rr(ctx, X(th), 150, X(100) - X(th), 10, 5, '#ef5350');
          for (let v = 0; v <= 100; v += 20) txt(ctx, String(v), X(v), 176, 11, '#667');
          ctx.fillStyle = '#c62828'; ctx.fillRect(X(th) - 1.5, 60, 3, 130); txt(ctx, `seuil ${th}`, X(th), 52, 12, '#c62828', 'center', '900');
          const rows = { true: 100, false: 220 };
          P.forEach((p, i) => {
            const alert = p.s >= th;
            const y = p.wolf ? 105 + (i % 2) * 22 - 10 : 225 + (i % 3) * 26;
            const bad = (p.wolf && !alert) || (!p.wolf && alert);
            rr(ctx, X(p.s) - 15, y - 15, 30, 30, 8, bad ? '#ffcdd2' : '#ffffff', bad ? '#e53935' : '#0002', bad ? 2 : 1);
            emoji(ctx, p.e, X(p.s), y, 20);
            if (alert) emoji(ctx, '🚨', X(p.s) + 14, y - 14, 11);
          });
          void rows;
          txt(ctx, 'Vrais loups 🐺', 70, 80, 12, '#37474f', 'left', '800');
          txt(ctx, 'Pas des loups', 530, 214, 12, '#37474f', 'right', '800');
          const s = stats();
          rr(ctx, 30, 310, 500, 38, 12, '#ffffffd0', '#0002', 1);
          txt(ctx, `🐺 ratés : ${s.missed}`, 150, 329, 15, s.missed ? '#c62828' : '#2e7d32', 'center', '900');
          txt(ctx, `🚨 fausses alertes : ${s.fa}`, 390, 329, 15, s.fa > 1 ? '#c62828' : '#2e7d32', 'center', '900');
        },
      };
    },
  },

  // ⑤ Diversité génétique : replanter une forêt qui résiste aux maladies
  {
    id: 'fo5', icon: '🌱', title: 'Replanter une forêt solide', tech: 'Diversité génétique', level: 2, zone: 'f_seeds', world: 'forest',
    npc: 'Grand-père Cerf le jardinier',
    intro: 'Une partie de la forêt a brûlé, je dois replanter 10 arbres. J’ai trois sortes de graines : le chêne, le hêtre et le pin. Chaque sorte a ses gènes, et chaque année une maladie peut toucher UNE sorte. Le chêne pousse le plus vite… alors je plante seulement des chênes ?',
    goal: 'Choisis combien de graines de chaque sorte (10 en tout). Il faut au moins 4 chênes pour que la forêt repousse vite, mais une maladie ne doit jamais tuer plus de la moitié des arbres. Teste avec « 🎲 Simuler 20 ans », puis « ✅ Valider ma forêt ».',
    note: { title: 'La diversité protège', text: 'Si tous les arbres ont les mêmes gènes, une seule maladie peut tout détruire. Avec plusieurs sortes, une maladie n’en touche qu’une partie. C’est comme ne pas mettre tous ses œufs dans le même panier.', real: 'Les agriculteurs et les forestiers mélangent les variétés, et les banques de graines gardent beaucoup de variétés différentes pour l’avenir.' },
    create(api) {
      const { bg, txt, rr, emoji, rng } = H;
      const T = [{ e: '🌳', n: 'Chênes' }, { e: '🌲', n: 'Pins' }, { e: '🍂', n: 'Hêtres' }];
      const cnt = [10, 0, 0];
      let hist = null, done = false;
      const total = () => cnt[0] + cnt[1] + cnt[2];
      const simulate = () => {
        const r = rng(77); const out = [];
        for (let y = 0; y < 20; y++) { const sick = r() < 0.45 ? Math.floor(r() * 3) : -1; out.push({ sick, lost: sick >= 0 ? cnt[sick] : 0 }); }
        return out;
      };
      return {
        startStatus: 'Pour l’instant : 10 chênes. Simule pour voir ce qui peut arriver !',
        controls: [
          ...T.map((tt, i) => ({ type: 'slider', label: `${tt.e} ${tt.n}`, min: 0, max: 10, step: 1, get: () => cnt[i], set: (v) => { cnt[i] = v; hist = null; api.status(`Total : ${total()} graines sur 10.`, total() === 10 ? '' : 'warn'); }, fmt: (v) => String(v), disabled: () => done })),
          { type: 'button', label: '🎲 Simuler 20 ans', disabled: () => done, press: () => {
            if (total() !== 10) { api.sfx.bad(); api.status(`Il faut exactement 10 graines (tu en as ${total()}).`, 'warn'); return; }
            hist = simulate(); const worst = Math.max(...hist.map((x) => x.lost));
            api.status(`Sur 20 ans, la pire maladie a fait perdre ${worst} arbre(s) sur 10.`, worst > 5 ? 'warn' : 'ok');
          } },
          { type: 'button', primary: true, label: '✅ Valider ma forêt', disabled: () => done, press: () => {
            if (total() !== 10) { api.sfx.bad(); api.status(`Il faut exactement 10 graines (tu en as ${total()}).`, 'warn'); return; }
            const big = Math.max(...cnt);
            if (cnt[0] < 4) { api.sfx.bad(); api.status(`Seulement ${cnt[0]} chêne(s) : la forêt repoussera trop lentement et le sol va s’abîmer. Il faut au moins 4 chênes.`, 'warn'); return; }
            if (big > 5) { api.sfx.bad(); hist = simulate(); api.status(`Si la maladie des ${T[cnt.indexOf(big)].n.toLowerCase()} arrive, tu perds ${big} arbres sur 10 : plus de la moitié ! Mélange davantage les sortes.`, 'warn'); return; }
            done = true; api.sfx.good(); hist = simulate();
            api.status(`Super ! Avec ${cnt[0]} chênes, ${cnt[1]} pins et ${cnt[2]} hêtres, une maladie ne peut jamais tuer plus de ${big} arbres. Les gènes différents protègent la forêt.`, 'ok');
            setTimeout(() => api.win('La nouvelle forêt est variée et solide ! 🌱'), 1200);
          } },
        ],
        draw(ctx, w, h) {
          bg(ctx, w, h, '#f1f8e9', '#dcedc8');
          // parcelle de 10 arbres
          rr(ctx, 14, 14, 250, 150, 14, '#a5d6a7', '#0002', 1);
          let k = 0;
          for (let i = 0; i < 3; i++) for (let j = 0; j < cnt[i]; j++) { if (k < 12) emoji(ctx, T[i].e, 44 + (k % 5) * 46, 55 + Math.floor(k / 5) * 60, 30); k++; }
          txt(ctx, `${total()} / 10 graines`, 140, 178, 13, total() === 10 ? '#2e7d32' : '#c62828', 'center', '900');
          // maladies
          rr(ctx, 280, 14, 270, 150, 14, '#ffffffd0', '#0002', 1);
          txt(ctx, 'Chaque maladie touche UNE sorte :', 415, 34, 12, '#333', 'center', '800');
          T.forEach((tt, i) => { txt(ctx, `🦠 maladie des ${tt.n.toLowerCase()} → ${tt.e} × ${cnt[i]} perdus`, 415, 62 + i * 28, 12, cnt[i] > 5 ? '#c62828' : '#33691e', 'center', '700'); });
          txt(ctx, `Chênes (poussent vite) : ${cnt[0]} / 4 minimum`, 415, 150, 11, cnt[0] >= 4 ? '#2e7d32' : '#c62828', 'center', '800');
          // historique
          rr(ctx, 14, 196, 536, 150, 14, '#ffffffd0', '#0002', 1);
          txt(ctx, 'Chaque année : arbres qui resteraient si la maladie de l’année frappait (sur 10)', 282, 212, 11, '#333', 'center', '800');
          ctx.fillStyle = '#c62828'; ctx.fillRect(30, 330 - 5 * 10, 510, 1.5); txt(ctx, 'moitié', 520, 330 - 5 * 10 - 8, 10, '#c62828');
          if (hist) hist.forEach((x, y) => {
            const alive = 10 - x.lost; const bx = 34 + y * 25.5;
            rr(ctx, bx, 330 - alive * 10, 18, alive * 10, 4, alive < 5 ? '#e53935' : '#66bb6a');
            if (x.sick >= 0) emoji(ctx, '🦠', bx + 9, 330 - alive * 10 - 10, 10);
          });
          else txt(ctx, 'Appuie sur « 🎲 Simuler 20 ans »', 282, 280, 13, '#777');
        },
      };
    },
  },
];

// ─────────────────────── LE MONDE SOUS-MARIN ───────────────────────
export const OCEAN_ENCOUNTERS = [
  // ① Régression : le corail blanchit quand l’eau chauffe
  {
    id: 'oc1', icon: '🪸', title: 'Le corail qui devient blanc', tech: 'Régression linéaire', level: 3, zone: 'o_coral', world: 'ocean',
    npc: 'Docteur Tortue la biologiste',
    intro: 'Quand la mer devient trop chaude, le corail perd ses couleurs et devient blanc : il est malade. J’ai mesuré la part de corail blanc pour différentes températures. Si la mer monte à 32 °C, combien de corail sera malade ? Il faut le savoir pour le protéger à temps.',
    goal: 'Règle la pente pour que la droite passe au plus près des points, puis choisis ta prévision pour 32 °C et appuie sur « ✅ Valider ».',
    note: { title: 'Prolonger une droite pour prévoir', text: 'Quand des points sont presque alignés, on trace la droite qui passe au milieu. En la prolongeant, on peut prévoir ce qui se passera pour une valeur qu’on n’a pas encore mesurée.', real: 'Les scientifiques du climat prévoient ainsi l’effet de la chaleur sur les récifs, les glaciers et les récoltes.' },
    create(api) {
      const { bg, txt, rr, circle, line, plotter } = H;
      const D = [[26, 6], [27, 14], [28, 27], [29, 33], [30, 46]];
      const mx = 28, my = D.reduce((s, d) => s + d[1], 0) / D.length; // droite qui passe par le point moyen
      let k = 4, pred = 0, done = false;
      const OPTS = [30, 45, 65, 95];
      const y = (x) => my + k * (x - mx);
      const err = () => D.reduce((s, [x, v]) => s + Math.abs(y(x) - v), 0) / D.length;
      return {
        startStatus: 'La droite tourne autour du point du milieu. Rends les pointillés rouges les plus petits possible.',
        controls: [
          { type: 'slider', label: 'Pente (% de corail blanc en plus pour chaque degré)', min: 0, max: 20, step: 1, get: () => k, set: (v) => { k = v; api.status(`Erreur moyenne : ${err().toFixed(1)} %. ${err() < 2.5 ? 'Très bien ajusté ! 👍' : ''}`, err() < 2.5 ? 'ok' : ''); }, fmt: (v) => '+' + v + ' %/°C', disabled: () => done },
          { type: 'choice', label: 'À 32 °C, corail malade ≈', options: () => OPTS.map((o) => o + ' %'), get: () => pred, set: (v) => { pred = v; }, disabled: () => done },
          { type: 'button', primary: true, label: '✅ Valider', disabled: () => done, press: () => {
            if (err() >= 2.5) { api.sfx.bad(); api.status(`Ta droite est encore loin des points (erreur ${err().toFixed(1)} %). Règle d’abord la pente.`, 'warn'); return; }
            if (OPTS[pred] !== 65) { api.sfx.bad(); api.status(`Suis ta droite jusqu’à 32 °C : elle arrive vers ${Math.round(y(32))} %. Choisis la réponse la plus proche.`, 'warn'); return; }
            done = true; api.sfx.good();
            api.status('Exact ! Environ 65 % du corail serait malade à 32 °C : plus de la moitié. Il faut créer des zones d’ombre et réduire la pollution dès maintenant.', 'ok');
            setTimeout(() => api.win('Le récif est protégé avant les grosses chaleurs ! 🪸'), 1200);
          } },
        ],
        draw(ctx, w, h) {
          bg(ctx, w, h, '#e0f7fa', '#b2ebf2');
          const P = plotter({ x: 60, y: 20, w: 470, h: 290 }, 25, 33, 0, 100);
          for (let v = 0; v <= 100; v += 20) { line(ctx, P.X(25), P.Y(v), P.X(33), P.Y(v), '#0001', 1); txt(ctx, v + ' %', 40, P.Y(v), 11, '#456'); }
          for (let x = 25; x <= 33; x++) txt(ctx, x + '°', P.X(x), 326, 11, '#456');
          txt(ctx, 'température de la mer', 295, 344, 11, '#456');
          rr(ctx, P.X(31.5), 20, P.X(32.5) - P.X(31.5), 290, 6, '#ffab9133');
          line(ctx, P.X(25), P.Y(y(25)), P.X(33), P.Y(y(33)), '#0277bd', 3);
          D.forEach(([x, v]) => { line(ctx, P.X(x), P.Y(v), P.X(x), P.Y(y(x)), '#e53935', 2, [4, 3]); circle(ctx, P.X(x), P.Y(v), 7, '#fff', '#ff7043', 3); });
          const py = Math.max(0, Math.min(100, y(32)));
          circle(ctx, P.X(32), P.Y(py), 7, '#0277bd'); line(ctx, P.X(32), P.Y(py), P.X(25), P.Y(py), '#0277bd', 1, [3, 3]);
          txt(ctx, `32 °C → ${Math.round(py)} %`, P.X(32) - 8, P.Y(py) - 14, 12, '#01579b', 'right', '900');
        },
      };
    },
  },

  // ② Apprentissage par renforcement : explorer ou exploiter
  {
    id: 'oc2', icon: '🤖', title: 'Le robot ramasseur de plastique', tech: 'Apprentissage par renforcement', level: 3, zone: 'o_robot', world: 'ocean',
    npc: 'Monsieur Poulpe l’ingénieur',
    intro: 'Mon robot plongeur ramasse le plastique au fond de la mer. Il y a trois zones, A, B et C, mais je ne sais pas laquelle en a le plus : ça change un peu à chaque plongée. Le robot doit apprendre en essayant. Aide-le à trouver la meilleure zone !',
    goal: 'Fais plonger le robot dans les zones (au moins 12 plongées), observe la moyenne de chaque zone, puis choisis la meilleure et appuie sur « ✅ C’est la meilleure zone ».',
    note: { title: 'Explorer, puis exploiter', text: 'Au début, il faut essayer chaque zone plusieurs fois (explorer), car une seule plongée peut être un coup de chance. Ensuite on va surtout dans la meilleure (exploiter). C’est comme ça qu’un robot apprend par renforcement.', real: 'Les robots de nettoyage, les applis qui choisissent quelle vidéo te proposer et les essais de médicaments utilisent ce compromis.' },
    create(api) {
      const { bg, txt, rr, emoji, rng, gauss } = H;
      const r = rng(9);
      const MEAN = [3, 9, 5], SD = [1.5, 1.5, 1.5];
      const got = [[], [], []];
      let zone = 0, ans = 0, done = false, last = null;
      const avg = (i) => got[i].length ? got[i].reduce((a, b) => a + b, 0) / got[i].length : null;
      const n = () => got[0].length + got[1].length + got[2].length;
      return {
        startStatus: 'Le robot ne sait rien. Essaie chaque zone plusieurs fois !',
        controls: [
          { type: 'choice', label: 'Zone de plongée', options: () => ['Zone A', 'Zone B', 'Zone C'], get: () => zone, set: (v) => { zone = v; }, disabled: () => done },
          { type: 'button', label: '🤿 Plonger', disabled: () => done, press: () => {
            const kg = Math.max(0, Math.round(MEAN[zone] + gauss(r) * SD[zone]));
            got[zone].push(kg); last = { zone, kg }; api.sfx.click();
            api.status(`Zone ${'ABC'[zone]} : ${kg} kg de plastique. Moyenne de cette zone : ${avg(zone).toFixed(1)} kg (${got[zone].length} plongée(s)).`, '');
          } },
          { type: 'choice', label: 'La meilleure zone est…', options: () => ['Zone A', 'Zone B', 'Zone C'], get: () => ans, set: (v) => { ans = v; }, disabled: () => done },
          { type: 'button', primary: true, label: '✅ C’est la meilleure zone', disabled: () => done, press: () => {
            if (n() < 12) { api.sfx.bad(); api.status(`Seulement ${n()} plongées : c’est trop peu pour être sûr. Fais-en au moins 12.`, 'warn'); return; }
            if (got.some((g) => g.length < 3)) { api.sfx.bad(); api.status('Tu n’as pas essayé chaque zone au moins 3 fois. Une zone peu essayée peut cacher une surprise !', 'warn'); return; }
            const order = [0, 1, 2].sort((a, b) => avg(b) - avg(a));
            if (avg(order[0]) - avg(order[1]) < 1.5) { api.sfx.bad(); api.status(`Les moyennes de ${'ABC'[order[0]]} et ${'ABC'[order[1]]} sont trop proches pour être sûr : plonge encore un peu dans ces deux zones.`, 'warn'); return; }
            if (ans !== order[0]) { api.sfx.bad(); api.status(`Regarde les moyennes : la zone ${'ABC'[ans]} fait ${avg(ans).toFixed(1)} kg en moyenne. Une autre zone fait mieux.`, 'warn'); return; }
            done = true; api.sfx.good();
            api.status(`Oui ! La zone ${'ABC'[ans]} donne environ ${avg(ans).toFixed(0)} kg par plongée. Tu as exploré d’abord, puis trouvé la meilleure. Le robot ira surtout en B, et parfois ailleurs pour vérifier.`, 'ok');
            setTimeout(() => api.win('Le robot ramasse beaucoup plus de plastique ! 🤖'), 1200);
          } },
        ],
        draw(ctx, w, h, t) {
          bg(ctx, w, h, '#0d47a1', '#01579b');
          for (let i = 0; i < 3; i++) {
            const x = 20 + i * 180;
            rr(ctx, x, 20, 166, 230, 14, i === zone ? '#ffffff30' : '#ffffff14', i === zone ? '#ffeb3b' : '#ffffff40', i === zone ? 3 : 1);
            txt(ctx, 'Zone ' + 'ABC'[i], x + 83, 40, 16, '#fff', 'center', '900');
            got[i].slice(-12).forEach((kg, j) => { rr(ctx, x + 10 + (j % 6) * 25, 70 + Math.floor(j / 6) * 52, 20, Math.max(3, kg * 4), 4, '#80deea'); txt(ctx, String(kg), x + 20 + (j % 6) * 25, 64 + Math.floor(j / 6) * 52, 9, '#e0f7fa'); });
            const a = avg(i);
            rr(ctx, x + 10, 190, 146, 46, 10, '#00000040');
            txt(ctx, a === null ? 'pas encore essayé' : `moyenne ${a.toFixed(1)} kg`, x + 83, 205, 13, '#fff', 'center', '800');
            txt(ctx, `${got[i].length} plongée(s)`, x + 83, 225, 11, '#b3e5fc');
            if (last && last.zone === i) emoji(ctx, '🤖', x + 140, 40 + Math.sin(t * 3) * 3, 18);
          }
          rr(ctx, 20, 270, 526, 70, 12, '#00000040');
          txt(ctx, `Plongées : ${n()} · Explore chaque zone au moins 3 fois avant de décider.`, 283, 292, 13, '#fff', 'center', '700');
          txt(ctx, 'Une plongée seule peut être de la chance : fie-toi aux moyennes.', 283, 318, 12, '#b3e5fc');
        },
      };
    },
  },

  // ③ Probabilités : capture-recapture pour compter les tortues
  {
    id: 'oc3', icon: '🐢', title: 'Combien de tortues dans la baie ?', tech: STATS, level: 3, zone: 'o_turtles', world: 'ocean',
    npc: 'Madame Dauphine la gardienne',
    intro: 'On ne peut pas compter les tortues d’un coup : elles nagent partout ! Les scientifiques ont une astuce. Lundi, on met une petite étiquette sur 20 tortues et on les relâche. Mardi, on regarde 30 tortues au hasard et on compte combien ont une étiquette.',
    goal: 'Fais l’étape 1 (étiqueter) et l’étape 2 (observer). Puis choisis combien de tortues vivent dans la baie et appuie sur « ✅ Valider ».',
    note: { title: 'Capture-recapture : une proportion pour compter', text: 'Si 1 tortue observée sur 5 porte une étiquette, alors les 20 tortues étiquetées sont environ 1/5 de toutes les tortues. Donc il y en a environ 20 × 5 = 100.', real: 'Les biologistes comptent ainsi les poissons, les papillons, les oiseaux et même les ours dans les forêts.' },
    create(api) {
      const { bg, txt, rr, circle, emoji, rng } = H;
      const r = rng(4);
      const TOTAL = 100, TAG = 20, LOOK = 30;
      const pos = []; for (let i = 0; i < TOTAL; i++) pos.push([20 + r() * 520, 30 + r() * 220, r() * 6]);
      let step = 0, ans = 0, done = false;
      const tagged = new Set(); const look = [];
      const OPTS = [26, 50, 100, 600];
      return {
        startStatus: 'Étape 1 : mets une étiquette sur 20 tortues.',
        controls: [
          { type: 'button', label: '🏷️ Étape 1 : étiqueter 20 tortues', disabled: () => done || step > 0, press: () => { for (let i = 0; i < TAG; i++) tagged.add(i * 5); step = 1; api.sfx.click(); api.status('20 tortues ont une étiquette jaune. On les relâche, elles se mélangent aux autres…', ''); api.rebuild(); } },
          { type: 'button', label: '👀 Étape 2 : observer 30 tortues', disabled: () => done || step !== 1, press: () => {
            // 6 étiquetées sur 30 observées (comme dans la vraie vie, la proportion ressemble au tout)
            const t = [...tagged].slice(0, 6), u = []; for (let i = 0; i < TOTAL && u.length < LOOK - 6; i++) if (!tagged.has(i) && i % 3 === 1) u.push(i);
            look.push(...t, ...u); step = 2; api.sfx.click();
            api.status('Sur les 30 tortues observées, 6 ont une étiquette. 6 sur 30, c’est 1 sur 5 !', 'ok'); api.rebuild();
          } },
          { type: 'choice', label: 'Dans la baie, il y a environ…', options: () => OPTS.map((o) => o + ' tortues'), get: () => ans, set: (v) => { ans = v; }, disabled: () => done || step < 2 },
          { type: 'button', primary: true, label: '✅ Valider', disabled: () => done || step < 2, press: () => {
            if (OPTS[ans] === 100) {
              done = true; api.sfx.good();
              api.status('Bravo ! 1 tortue sur 5 a une étiquette, donc les 20 étiquetées sont 1/5 de toutes : 20 × 5 = 100 tortues.', 'ok');
              setTimeout(() => api.win('La baie compte environ 100 tortues : on sait maintenant les protéger ! 🐢'), 1200);
            } else {
              api.sfx.bad();
              const hint = OPTS[ans] === 26 ? 'On ne peut pas juste ajouter 20 + 6 : on n’a vu qu’une partie des tortues.' : OPTS[ans] === 600 ? '20 × 30 = 600, c’est beaucoup trop : on cherche combien de fois 20 rentre dans le tout.' : '';
              api.status(`${hint} Indice : 6 sur 30 = 1 sur 5. Les 20 tortues étiquetées sont donc 1/5 de toutes. Combien font 5 fois 20 ?`, 'warn');
            }
          } },
        ],
        draw(ctx, w, h, t) {
          bg(ctx, w, h, '#4fc3f7', '#0288d1');
          pos.forEach(([x, y, ph], i) => {
            const show = step === 1 ? i % 3 === 0 : step < 2 || look.includes(i);
            if (!show) return;
            const xx = x + Math.sin(t * 0.5 + ph) * 6;
            ctx.globalAlpha = step === 2 ? 1 : 0.85;
            emoji(ctx, '🐢', xx, y, 18);
            if (tagged.has(i) && step >= 1) circle(ctx, xx + 7, y - 6, 4, '#ffeb3b', '#f57f17', 1.5);
            ctx.globalAlpha = 1;
          });
          rr(ctx, 14, 268, 536, 80, 12, '#ffffffdd');
          txt(ctx, step === 0 ? 'Étape 1 : on étiquette 20 tortues (pastille jaune).' : step === 1 ? 'Étape 2 : demain, on regarde 30 tortues au hasard.' : 'Observées : 30 tortues · avec étiquette : 6', 282, 290, 14, '#01579b', 'center', '900');
          if (step === 2) {
            for (let i = 0; i < 30; i++) circle(ctx, 40 + i * 16.5, 320, 6, i % 5 === 0 ? '#ffeb3b' : '#80cbc4', '#0003', 1);
            txt(ctx, '1 sur 5 → les 20 étiquetées = 1/5 de toutes', 282, 340, 11, '#333', 'center', '700');
          }
        },
      };
    },
  },

  // ④ ADN environnemental : qui vit dans cette eau ?
  {
    id: 'oc4', icon: '🧪', title: 'L’ADN caché dans l’eau', tech: 'ADN', level: 3, zone: 'o_edna', world: 'ocean',
    npc: 'Professeur Crabe le chimiste',
    intro: 'Chaque animal laisse dans l’eau de minuscules morceaux de son ADN. J’ai pris un verre d’eau près des algues et j’ai lu un morceau d’ADN. Si c’est celui de l’hippocampe, une espèce très rare, il faut protéger cette zone ! Mais attention : la machine qui lit l’ADN fait parfois une petite erreur.',
    goal: 'Compare l’ADN de l’eau avec chaque animal de la bibliothèque (bouton « 🔬 Comparer »). Choisis l’animal qui a le plus de lettres identiques, puis « ✅ C’est lui ! ».',
    note: { title: 'L’ADN est comme un code-barres', text: 'Chaque espèce a sa propre suite de lettres. En comparant lettre par lettre, on trouve l’espèce la plus ressemblante, même s’il y a une petite erreur de lecture.', real: 'Avec l’ADN environnemental, les scientifiques découvrent quels animaux vivent dans une rivière ou une mer, sans même les voir.' },
    create(api) {
      const { bg, txt, rr, emoji } = H;
      const SAMPLE = 'ATGCCTAGGATC';
      const LIB = [
        { e: '🐟', n: 'Sardine', s: 'ATGCATAGCTTC' },
        { e: '🦭', n: 'Phoque', s: 'TTGACTAGGTTC' },
        { e: '🦄', n: 'Hippocampe', s: 'ATGCCTAGGTTC' },
        { e: '🦀', n: 'Crabe', s: 'ATCCCAAGGATG' },
      ];
      let sel = 0, ans = 0, done = false;
      const cmp = new Set();
      const score = (i) => [...LIB[i].s].filter((c, k) => c === SAMPLE[k]).length;
      return {
        startStatus: 'Choisis un animal et compare son ADN avec celui de l’eau.',
        controls: [
          { type: 'choice', label: 'Animal de la bibliothèque', options: () => LIB.map((a) => a.e + ' ' + a.n), get: () => sel, set: (v) => { sel = v; }, disabled: () => done },
          { type: 'button', label: '🔬 Comparer', disabled: () => done, press: () => { cmp.add(sel); api.sfx.click(); api.status(`${LIB[sel].e} ${LIB[sel].n} : ${score(sel)} lettres identiques sur 12.`, ''); } },
          { type: 'choice', label: 'L’ADN de l’eau vient de…', options: () => LIB.map((a) => a.e + ' ' + a.n), get: () => ans, set: (v) => { ans = v; }, disabled: () => done },
          { type: 'button', primary: true, label: '✅ C’est lui !', disabled: () => done, press: () => {
            if (cmp.size < LIB.length) { api.sfx.bad(); api.status(`Compare d’abord les ${LIB.length} animaux : un scientifique vérifie tout avant de conclure.`, 'warn'); return; }
            if (ans !== 2) { api.sfx.bad(); api.status(`${LIB[ans].n} : ${score(ans)} lettres sur 12. Un autre animal ressemble encore plus !`, 'warn'); return; }
            done = true; api.sfx.good();
            api.status('Oui ! 11 lettres sur 12 : c’est l’hippocampe. La lettre différente est une petite erreur de lecture. Cette zone d’algues devient une réserve protégée !', 'ok');
            setTimeout(() => api.win('Les hippocampes ont maintenant leur réserve ! 🌿'), 1200);
          } },
        ],
        draw(ctx, w, h) {
          bg(ctx, w, h, '#e8f5e9', '#c8e6c9');
          const COL = { A: '#ef5350', T: '#42a5f5', C: '#66bb6a', G: '#ffca28' };
          const row = (s, y, ref) => [...s].forEach((c, k) => { const x = 150 + k * 32; const same = !ref || c === ref[k]; rr(ctx, x, y, 28, 28, 6, same ? COL[c] : '#9e9e9e', ref && !same ? '#c62828' : '#0002', ref && !same ? 3 : 1); txt(ctx, c, x + 14, y + 15, 15, '#fff', 'center', '900'); });
          emoji(ctx, '💧', 40, 38, 26); txt(ctx, 'ADN de l’eau', 100, 38, 12, '#333', 'center', '800');
          row(SAMPLE, 24, null);
          LIB.forEach((a, i) => {
            const y = 90 + i * 62;
            rr(ctx, 10, y - 8, 545, 52, 10, i === sel ? '#fff9c4' : '#ffffffaa', i === sel ? '#f9a825' : '#0001', i === sel ? 2 : 1);
            emoji(ctx, a.e, 36, y + 18, 24); txt(ctx, a.n, 96, y + 18, 12, '#333', 'center', '800');
            if (cmp.has(i)) { row(a.s, y + 4, SAMPLE); txt(ctx, `${score(i)}/12`, 540, y + 18, 13, score(i) >= 11 ? '#2e7d32' : '#555', 'right', '900'); }
            else txt(ctx, '… pas encore comparé', 300, y + 18, 12, '#888');
          });
          txt(ctx, 'Gris avec bord rouge = lettre différente', 282, 345, 11, '#555');
        },
      };
    },
  },

  // ⑤ Risque + marge de sécurité : les quotas de pêche
  {
    id: 'oc5', icon: '🎣', title: 'Pêcher sans vider la mer', tech: RISK, level: 3, zone: 'o_fish', world: 'ocean',
    npc: 'Capitaine Phoque le pêcheur',
    intro: 'Il y a 1000 poissons dans notre mer. Chaque bonne année, ils font des bébés et leur nombre grandit de 20 %. Mais 1 année sur 4 est mauvaise : pas de bébés. Le village a besoin d’au moins 100 poissons par an. Si on pêche trop, les poissons disparaissent… pour toujours.',
    goal: 'Choisis combien de poissons pêcher par an. Teste avec « 🎲 Simuler 100 futurs », puis « ✅ Fixer le quota ». Il faut au moins 100 poissons pour le village, et un risque de danger de 5 % au maximum (danger = moins de 300 poissons).',
    note: { title: 'Garder une marge de sécurité face au hasard', text: 'En moyenne, on pourrait pêcher un peu plus… mais les mauvaises années arrivent parfois plusieurs fois de suite. On garde une marge pour que les poissons survivent même quand on n’a pas de chance.', real: 'Les pays fixent chaque année des quotas de pêche avec ce genre de simulations, pour que la mer reste pleine de poissons.' },
    create(api) {
      const { bg, txt, rr, line, rng, plotter } = H;
      let q = 200, res = null, done = false;
      const run = (seed) => {
        const r = rng(seed); let p = 1000; const path = [p]; let dead = false;
        for (let y = 0; y < 15; y++) { const good = r() >= 0.25; if (good) p += p * 0.2; p -= q; if (p < 300) dead = true; p = Math.max(0, p); path.push(p); }
        return { path, dead };
      };
      const sim = () => { const all = []; for (let s = 1; s <= 100; s++) all.push(run(s * 97)); return { all, risk: all.filter((x) => x.dead).length }; };
      return {
        startStatus: 'Simule pour voir ce que deviennent les poissons dans 100 futurs possibles.',
        controls: [
          { type: 'slider', label: 'Poissons pêchés par an', min: 40, max: 300, step: 10, get: () => q, set: (v) => { q = v; res = null; }, fmt: (v) => v + ' 🐟', disabled: () => done },
          { type: 'button', label: '🎲 Simuler 100 futurs', disabled: () => done, press: () => {
            res = sim(); api.sfx.click();
            api.status(`Avec ${q} poissons par an : il reste moins de 300 poissons dans ${res.risk} futurs sur 100 (risque ${res.risk} %).`, res.risk > 5 ? 'warn' : 'ok');
          } },
          { type: 'button', primary: true, label: '✅ Fixer le quota', disabled: () => done, press: () => {
            res = sim();
            if (q < 100) { api.sfx.bad(); api.status(`${q} poissons, ce n’est pas assez pour nourrir le village (il en faut 100).`, 'warn'); return; }
            if (res.risk > 5) { api.sfx.bad(); api.status(`Risque ${res.risk} % : trop dangereux ! Dans ${res.risk} futurs sur 100, il reste moins de 300 poissons. Baisse le quota pour garder une marge.`, 'warn'); return; }
            done = true; api.sfx.good();
            api.status(`Parfait : ${q} poissons par an nourrissent le village, et le risque n’est que de ${res.risk} %. La marge protège les poissons même pendant les mauvaises années.`, 'ok');
            setTimeout(() => api.win('Le village mange bien et la mer reste pleine de poissons ! 🐟'), 1200);
          } },
        ],
        draw(ctx, w, h) {
          bg(ctx, w, h, '#e3f2fd', '#bbdefb');
          const P = plotter({ x: 60, y: 20, w: 480, h: 280 }, 0, 15, 0, 3000);
          for (let v = 0; v <= 3000; v += 500) { line(ctx, P.X(0), P.Y(v), P.X(15), P.Y(v), '#0001', 1); txt(ctx, String(v), 34, P.Y(v), 10, '#456'); }
          for (let y = 0; y <= 15; y += 5) txt(ctx, `${y} ans`, P.X(y), 316, 11, '#456');
          rr(ctx, P.X(0), P.Y(300), 480, P.Y(0) - P.Y(300), 0, '#ef535033');
          txt(ctx, 'zone de danger (moins de 300)', P.X(12.5), P.Y(150), 10, '#c62828');
          if (res) res.all.forEach((s) => { ctx.strokeStyle = s.dead ? '#e5393588' : '#1e88e540'; ctx.lineWidth = 1.5; ctx.beginPath(); s.path.forEach((p, i) => { const X = P.X(i), Y = P.Y(Math.min(3000, p)); i ? ctx.lineTo(X, Y) : ctx.moveTo(X, Y); }); ctx.stroke(); });
          else txt(ctx, 'Appuie sur « 🎲 Simuler 100 futurs »', 300, 150, 14, '#678');
          rr(ctx, 60, 326, 480, 26, 12, '#ffffffcc');
          txt(ctx, res ? `Risque de danger : ${res.risk} % · pêche : ${q} / an (village : 100 minimum)` : `Pêche : ${q} poissons par an (village : 100 minimum)`, 300, 339, 13, res && res.risk > 5 ? '#c62828' : '#1a237e', 'center', '800');
        },
      };
    },
  },
];
