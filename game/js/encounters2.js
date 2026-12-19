// Quartier de la fête foraine : hasard, probabilités, risque et coefficient de sécurité.
// Chaque réponse se valide avec un bouton (jamais automatiquement).
import { H } from './encounters.js';

const CHANCE = 'Probabilités';
const RISK = 'Risque et sécurité';

export const NEW_ENCOUNTERS = [
  // ── Probabilités ① : choisir le sac où l’on a le plus de chances ──
  {
    id: 'pr1', icon: '🎪', title: 'Le stand des billes dorées', tech: CHANCE, level: 1, zone: 'fair',
    npc: 'Monsieur Cochon le forain',
    intro: 'Bienvenue à mon stand ! Dans chaque sac, il y a des billes dorées et des billes grises. On plonge la main sans regarder : si on tire une bille dorée, on gagne une peluche ! Mais dans quel sac a-t-on le plus de chances ?',
    goal: 'Pour chaque partie, choisis le sac où une bille dorée a le plus de chances de sortir, puis appuie sur « ✅ Je choisis ce sac ». Gagne 3 parties.',
    note: { title: 'Probabilité = nombre de bonnes billes ÷ nombre total de billes', text: 'Ce n’est pas le sac avec le plus de billes dorées qui gagne, c’est celui où les billes dorées sont la plus grande part. 3 dorées sur 6, c’est une chance sur deux ; 5 dorées sur 20, c’est seulement une chance sur quatre.', real: 'Les probabilités servent pour la météo, les jeux, les assurances, et les médecins qui disent si un traitement a de bonnes chances de marcher.' },
    create(api) {
      const { bg, txt, rr, circle, emoji, rng } = H;
      const ROUNDS = [
        [[1, 4], [3, 4], [2, 4]],
        [[2, 10], [2, 6], [2, 3]],
        [[3, 6], [4, 12], [5, 20]],
      ];
      const r = rng(5);
      let round = 0, sel = 0, done = false, reveal = false, tries = [];
      const draws = [[], [], []];
      const bags = () => ROUNDS[round];
      const best = () => { const b = bags(); let k = 0; b.forEach(([g, n], i) => { if (g / n > b[k][0] / b[k][1]) k = i; }); return k; };
      const L = ['A', 'B', 'C'];
      // positions fixes des billes dans chaque sac
      const layout = ROUNDS.map((rd) => rd.map(([g, n]) => { const arr = []; for (let i = 0; i < n; i++) arr.push(i < g); for (let i = arr.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [arr[i], arr[j]] = [arr[j], arr[i]]; } return arr; }));
      return {
        startStatus: 'Compte les billes dorées ET le nombre total de billes dans chaque sac.',
        controls: [
          { type: 'choice', label: 'Mon sac', options: () => L.map((l) => 'Sac ' + l), get: () => sel, set: (v) => { sel = v; }, disabled: () => done },
          { type: 'button', label: '🎲 Tirer une bille pour essayer', disabled: () => done, press: () => {
            const [g, n] = bags()[sel]; const gold = r() < g / n; draws[sel].push(gold);
            api.sfx[gold ? 'good' : 'click']();
            const d = draws[sel], ng = d.filter(Boolean).length;
            api.status(`Sac ${L[sel]} : ${gold ? 'bille DORÉE ✨' : 'bille grise'}. Sur ${d.length} essai(s), ${ng} dorée(s). Un essai, c’est de la chance : regarde surtout ce qu’il y a dans le sac !`, '');
          } },
          { type: 'button', primary: true, label: '✅ Je choisis ce sac', disabled: () => done, press: () => {
            const b = bags(), [g, n] = b[sel], k = best(), [bg2, bn] = b[k];
            if (sel === k) {
              api.sfx.good(); reveal = true; tries.push(true);
              if (round < ROUNDS.length - 1) {
                api.status(`Bravo ! Dans le sac ${L[sel]}, ${g} billes sur ${n} sont dorées : c’est la plus grande part. Partie suivante…`, 'ok');
                setTimeout(() => { round++; sel = 0; reveal = false; draws.forEach((d) => (d.length = 0)); api.status('Nouvelle partie : compte bien, il y a un piège !', ''); api.rebuild(); }, 2200);
              } else { done = true; api.status(`Super ! ${g} sur ${n}, c’est une chance sur ${Math.round(n / g)}. Le sac C avait plus de billes dorées (5), mais 5 sur 20 c’est seulement 1 chance sur 4 !`, 'ok'); setTimeout(() => api.win('Tu as gagné les 3 peluches ! 🧸🧸🧸'), 1200); }
            } else {
              api.sfx.bad(); reveal = true;
              api.status(`Pas tout à fait : sac ${L[sel]} = ${g} dorée(s) sur ${n} billes. Sac ${L[k]} = ${bg2} sur ${bn}, c’est une plus grande part. Regarde les parts colorées et réessaie !`, 'warn');
              setTimeout(() => { reveal = false; }, 3500);
            }
          } },
        ],
        draw(ctx, w, h, t) {
          bg(ctx, w, h, '#fff0f6', '#ffe0ec');
          // rayures de chapiteau
          for (let i = 0; i < 14; i++) { ctx.fillStyle = i % 2 ? '#ff6b8b' : '#fff'; ctx.fillRect(i * 40, 0, 40, 26); }
          txt(ctx, `Partie ${round + 1} / 3`, w / 2, 44, 16, '#a3204a', 'center', '800');
          bags().forEach(([g, n], i) => {
            const cx = 95 + i * 185, cy = 190;
            const hl = i === sel;
            rr(ctx, cx - 75, cy - 105, 150, 190, 30, hl ? '#fff8d6' : '#ffffffcc', hl ? '#ff9f1a' : '#0002', hl ? 4 : 2);
            ctx.fillStyle = '#c98c4a'; ctx.beginPath(); ctx.ellipse(cx, cy - 98, 40, 10, 0, 0, 7); ctx.fill();
            const arr = layout[round][i]; const cols = n > 12 ? 5 : 4; const sz = n > 12 ? 11 : 14;
            arr.forEach((gold, j) => {
              const x = cx - (cols - 1) * sz + (j % cols) * sz * 2, y = cy + 55 - Math.floor(j / cols) * sz * 1.9;
              circle(ctx, x, y, sz * 0.82, gold ? '#ffc400' : '#b8bcc8', gold ? '#b78900' : '#8a8f9c', 2);
              circle(ctx, x - sz * 0.25, y - sz * 0.25, sz * 0.22, '#ffffffcc');
            });
            txt(ctx, 'Sac ' + L[i], cx, cy + 105, 17, '#333', 'center', '900');
            if (reveal || done) {
              const p = g / n;
              ctx.fillStyle = '#eee'; ctx.beginPath(); ctx.moveTo(cx, cy + 140); ctx.arc(cx, cy + 140, 18, 0, 7); ctx.fill();
              ctx.fillStyle = '#ffc400'; ctx.beginPath(); ctx.moveTo(cx, cy + 140); ctx.arc(cx, cy + 140, 18, -Math.PI / 2, -Math.PI / 2 + p * Math.PI * 2); ctx.fill();
              txt(ctx, `${g} sur ${n}`, cx + 50, cy + 140, 14, '#7a5800', 'center', '800');
            }
            const d = draws[i]; if (d.length) txt(ctx, d.slice(-8).map((x) => (x ? '🟡' : '⚪')).join(''), cx, cy - 120, 11, '#333');
          });
          if (!reveal && !done) txt(ctx, 'Astuce : compare la PART de billes dorées, pas seulement leur nombre.', w / 2, h - 12, 13, '#a3204a');
          if (done) emoji(ctx, '🧸', w - 40, 60, 40 + Math.sin(t * 4) * 4);
        },
      };
    },
  },

  // ── Probabilités ② : beaucoup de lancers pour découvrir le dé truqué ──
  {
    id: 'pr2', icon: '🎲', title: 'Le dé truqué du magicien', tech: CHANCE, level: 2, zone: 'dice',
    npc: 'Madame Koala la magicienne',
    intro: 'Un de mes deux dés est truqué : il fait 6 beaucoup trop souvent ! Mais en le lançant 3 ou 4 fois, on ne voit pas la différence… Comment savoir lequel est truqué, sans le casser ?',
    goal: 'Lance les dés (10, 100 ou 1000 fois), regarde les barres, puis dis quel dé est truqué et appuie sur « ✅ Répondre ». Il faut au moins 100 lancers pour être sûr.',
    note: { title: 'Plus on essaie, plus on voit la vraie probabilité', text: 'Avec un dé normal, chaque face sort environ 1 fois sur 6. Avec peu de lancers, le hasard fait des bêtises. Avec beaucoup de lancers, les barres se rapprochent de la vraie probabilité : c’est la loi des grands nombres.', real: 'Les scientifiques répètent leurs expériences beaucoup de fois, et les sondages interrogent beaucoup de personnes, pour ne pas se laisser tromper par le hasard.' },
    create(api) {
      const { bg, txt, rr, line, rng } = H;
      const r = rng(Math.floor(Math.random() * 1e6));
      const tricked = r() < 0.5 ? 0 : 1;
      const counts = [[0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0]];
      let nSel = 0, ans = 0, done = false, total = 0, anim = 0;
      const NS = [10, 100, 1000];
      const roll = (d) => { if (d === tricked && r() < 0.4) return 5; return Math.floor(r() * 6); };
      const NAMES = ['dé ROUGE', 'dé BLEU'];
      return {
        startStatus: 'Lance d’abord 10 fois. Puis 100 fois. Qu’est-ce qui change ?',
        controls: [
          { type: 'choice', label: 'Nombre de lancers', options: () => NS.map((n) => n + ' lancers'), get: () => nSel, set: (v) => { nSel = v; }, disabled: () => done },
          { type: 'button', label: () => `🎲 Lancer les deux dés ${NS[nSel]} fois`, disabled: () => done, press: () => {
            const n = NS[nSel];
            for (let i = 0; i < n; i++) for (const d of [0, 1]) counts[d][roll(d)]++;
            total += n; anim = 1;
            api.status(total < 100 ? `${total} lancers : les barres bougent beaucoup, c’est encore le hasard qui décide. Lance plus !` : `${total} lancers : regarde la barre du 6 de chaque dé. La ligne pointillée montre « 1 fois sur 6 ».`, '');
          } },
          { type: 'button', label: '🔄 Tout effacer', disabled: () => done, press: () => { counts.forEach((c) => c.fill(0)); total = 0; api.status('Effacé. On recommence !', ''); } },
          { type: 'choice', label: 'Le dé truqué est…', options: () => ['le dé rouge 🟥', 'le dé bleu 🟦'], get: () => ans, set: (v) => { ans = v; }, disabled: () => done },
          { type: 'button', primary: true, label: '✅ Répondre', disabled: () => done, press: () => {
            if (total < 100) { api.sfx.bad(); api.status(`Avec seulement ${total} lancers, on pourrait se tromper à cause du hasard. Lance au moins 100 fois pour avoir une vraie preuve !`, 'warn'); return; }
            const p6 = counts[tricked][5] / total;
            if (ans === tricked) { done = true; api.sfx.good(); api.status(`Exact ! Le ${NAMES[tricked]} a fait 6 dans ${Math.round(p6 * 100)} % des lancers, au lieu d’environ 17 % (1 sur 6).`, 'ok'); setTimeout(() => api.win('Le truc du magicien est découvert ! 🎩'), 1200); }
            else { api.sfx.bad(); api.status('Ce n’est pas celui-là. Regarde quelle barre du 6 dépasse beaucoup la ligne pointillée.', 'warn'); }
          } },
        ],
        update(dt) { anim = Math.max(0, anim - dt * 2); },
        draw(ctx, w, h, t) {
          bg(ctx, w, h, '#f1ecff', '#e4dcff');
          txt(ctx, `Total : ${total} lancers par dé`, w / 2, 20, 15, '#4b2c9f', 'center', '800');
          [0, 1].forEach((d) => {
            const ox = 30 + d * 270, oy = 300, bw = 32, H2 = 230;
            const col = d === 0 ? '#ff5d5d' : '#4d96ff';
            rr(ctx, ox - 10, 40, 250, 290, 16, '#ffffffaa');
            txt(ctx, d === 0 ? '🟥 Dé rouge' : '🟦 Dé bleu', ox + 115, 58, 15, col, 'center', '900');
            const n = Math.max(1, total);
            for (let f = 0; f < 6; f++) {
              const p = counts[d][f] / n; const hh = Math.min(1, p / 0.5) * H2 * (1 - anim * 0.3);
              rr(ctx, ox + f * 38, oy - hh, bw, Math.max(2, hh), 6, col);
              txt(ctx, String(f + 1), ox + f * 38 + bw / 2, oy + 14, 14, '#333', 'center', '800');
              if (total) txt(ctx, Math.round(p * 100) + '%', ox + f * 38 + bw / 2, oy - hh - 9, 11, '#333');
            }
            const y6 = oy - (1 / 6) / 0.5 * H2;
            line(ctx, ox - 4, y6, ox + 6 * 38, y6, '#222', 1.5, [5, 4]);
          });
          txt(ctx, '- - -  1 fois sur 6 ≈ 17 %', w / 2, h - 8, 12, '#333');
        },
      };
    },
  },

  // ── Risque ① : risque = probabilité × gravité ──
  {
    id: 'rk1', icon: '🛝', title: 'Le parc de jeux en sécurité', tech: RISK, level: 1, zone: 'playground',
    npc: 'Tonton Castor le gardien',
    intro: 'Mon parc de jeux a 4 petits soucis, mais je n’ai le temps d’en réparer qu’un seul aujourd’hui. Lequel est le plus important ? Pour le savoir, il faut deux questions : est-ce que ça arrive souvent ? Et si ça arrive, est-ce que c’est grave ?',
    goal: 'Pour chaque danger, choisis « ça arrive… » et « si ça arrive, c’est… », puis « 📌 Placer ». Ensuite choisis le danger à réparer en premier et appuie sur « 🔧 Réparer ».',
    note: { title: 'Risque = probabilité × gravité', text: 'Un danger qui arrive souvent mais fait juste un petit bobo, et un danger très rare mais grave, peuvent avoir le même risque. Le plus important à réparer, c’est celui qui arrive assez souvent ET qui est grave.', real: 'Les pompiers, les ingénieurs, les médecins et les écoles utilisent ce « tableau des risques » pour décider quoi protéger en premier.' },
    create(api) {
      const { bg, txt, rr, emoji } = H;
      const D = [
        { e: '🛝', name: 'Toboggan glissant', clue: 'Quand il pleut, on glisse un peu en bas du toboggan, presque chaque jour de pluie. On se relève en rigolant.', p: 2, g: 0 },
        { e: '⛓️', name: 'Chaîne rouillée', clue: 'Une chaîne de balançoire est rouillée. Elle pourrait casser, mais c’est très rare. Si elle casse, on tombe de haut.', p: 0, g: 2 },
        { e: '🚗', name: 'Trou dans la clôture', clue: 'Un trou dans la clôture donne sur la route. De temps en temps, un ballon passe par là et un enfant court derrière… avec les voitures !', p: 1, g: 2 },
        { e: '🪵', name: 'Écharde sur le banc', clue: 'Le banc a une écharde. De temps en temps, quelqu’un se pique un peu le doigt.', p: 1, g: 0 },
      ];
      const PN = ['rarement', 'de temps en temps', 'souvent'], GN = ['un petit bobo', 'moyen', 'grave'];
      const placed = [null, null, null, null];
      let cur = 0, pp = 1, gg = 1, fix = 0, done = false;
      const allPlaced = () => placed.every((x) => x);
      const risk = (i) => (D[i].p + 1) * (D[i].g + 1);
      return {
        startStatus: `${D[0].e} ${D[0].clue}`,
        controls: [
          { type: 'choice', label: 'Danger', options: () => D.map((d, i) => `${d.e} ${d.name}${placed[i] ? ' ✔' : ''}`), get: () => cur, set: (v) => { cur = v; api.status(`${D[v].e} ${D[v].clue}`, ''); }, hidden: () => allPlaced() },
          { type: 'choice', label: 'Ça arrive…', options: () => PN, get: () => pp, set: (v) => { pp = v; }, hidden: () => allPlaced() },
          { type: 'choice', label: 'Si ça arrive, c’est…', options: () => GN, get: () => gg, set: (v) => { gg = v; }, hidden: () => allPlaced() },
          { type: 'button', primary: true, label: '📌 Placer sur le tableau', hidden: () => allPlaced(), press: () => {
            const d = D[cur];
            if (pp !== d.p) { api.sfx.bad(); api.status(`Relis l’indice : « ${d.clue} » Alors, ça arrive rarement, de temps en temps ou souvent ?`, 'warn'); return; }
            if (gg !== d.g) { api.sfx.bad(); api.status(`Bonne fréquence ! Mais pour la gravité, relis : « ${d.clue} »`, 'warn'); return; }
            api.sfx.good(); placed[cur] = true;
            const nx = placed.findIndex((x) => !x);
            if (nx >= 0) { cur = nx; api.status(`Placé ! Risque = ${d.p + 1} × ${d.g + 1} = ${risk(D.indexOf(d))}. Suivant : ${D[nx].e} ${D[nx].clue}`, 'ok'); }
            else api.status('Tout est placé ! Les cases rouges sont les plus risquées. Lequel réparer en premier ?', 'ok');
            api.rebuild();
          } },
          { type: 'choice', label: 'Réparer d’abord…', options: () => D.map((d) => `${d.e} ${d.name}`), get: () => fix, set: (v) => { fix = v; }, hidden: () => !allPlaced(), disabled: () => done },
          { type: 'button', primary: true, label: '🔧 Réparer', hidden: () => !allPlaced(), disabled: () => done, press: () => {
            const best = [0, 1, 2, 3].reduce((a, b) => (risk(b) > risk(a) ? b : a), 0);
            if (fix === best) { done = true; api.sfx.good(); api.status(`Oui ! Le trou dans la clôture : « de temps en temps » (2) × « grave » (3) = 6, le plus grand risque.`, 'ok'); setTimeout(() => api.win('La clôture est réparée : le parc est plus sûr ! 🛝'), 1200); }
            else { api.sfx.bad(); api.status(`${D[fix].e} a un risque de ${risk(fix)}. Il y a plus grand : cherche la case la plus rouge du tableau.`, 'warn'); }
          } },
        ],
        draw(ctx, w, h, t) {
          bg(ctx, w, h, '#eefaf0', '#dcf3e1');
          const ox = 200, oy = 40, cs = 92;
          txt(ctx, 'Gravité →', ox + cs * 1.5, oy + cs * 3 + 30, 13, '#333', 'center', '800');
          ctx.save(); ctx.translate(ox - 70, oy + cs * 1.5); ctx.rotate(-Math.PI / 2); txt(ctx, 'Probabilité →', 0, 0, 13, '#333', 'center', '800'); ctx.restore();
          for (let p = 0; p < 3; p++) for (let g = 0; g < 3; g++) {
            const rk = (p + 1) * (g + 1); const col = rk >= 6 ? '#ff8a80' : rk >= 3 ? '#ffe082' : '#a5d6a7';
            const x = ox + g * cs, y = oy + (2 - p) * cs;
            rr(ctx, x + 2, y + 2, cs - 4, cs - 4, 10, col);
            txt(ctx, `${p + 1}×${g + 1}=${rk}`, x + cs / 2, y + 12, 10, '#0007');
          }
          ['rare', 'parfois', 'souvent'].forEach((s, p) => txt(ctx, s, ox - 8, oy + (2 - p) * cs + cs / 2, 11, '#333', 'right'));
          ['bobo', 'moyen', 'grave'].forEach((s, g) => txt(ctx, s, ox + g * cs + cs / 2, oy + cs * 3 + 12, 11, '#333'));
          D.forEach((d, i) => {
            // cartes à gauche
            rr(ctx, 10, 40 + i * 72, 120, 62, 12, i === cur && !allPlaced() ? '#fff8d6' : '#fff', i === cur && !allPlaced() ? '#ff9f1a' : '#0002', 2);
            emoji(ctx, d.e, 34, 71 + i * 72, 26); txt(ctx, d.name, 82, 64 + i * 72, 10, '#333', 'center', '800');
            txt(ctx, placed[i] ? `risque ${risk(i)}` : '?', 82, 84 + i * 72, 12, placed[i] ? '#c62828' : '#999', 'center', '800');
            if (placed[i]) emoji(ctx, d.e, ox + d.g * cs + cs / 2 + (i % 2 ? 16 : -16), oy + (2 - d.p) * cs + cs / 2 + 8, 30 + (done && i === 2 ? Math.sin(t * 6) * 4 : 0));
          });
          if (!allPlaced()) { const x = ox + gg * cs, y = oy + (2 - pp) * cs; rr(ctx, x + 4, y + 4, cs - 8, cs - 8, 10, null, '#1e88e5', 4); }
        },
      };
    },
  },

  // ── Probabilités ③ : que veut dire « 20 % de pluie » ? ──
  {
    id: 'pr3', icon: '☂️', title: 'La météo du pique-nique', tech: CHANCE, level: 3, zone: 'weather',
    npc: 'Mademoiselle Pingouin de la météo',
    intro: 'L’école veut faire un grand pique-nique cette semaine. Ma station météo calcule la chance de pluie pour chaque jour. Aidez-moi à choisir le meilleur jour… et à comprendre ce que veut dire « 20 % de chances de pluie » !',
    goal: '① Choisis le jour du pique-nique et appuie sur « ✅ Valider le jour ». ② Devine combien de jours de pluie il y aurait sur 100 jours pareils, puis « ✅ Valider ma réponse ».',
    note: { title: 'Un pourcentage, c’est « sur 100 »', text: '20 % de chances de pluie, ça veut dire : sur 100 jours qui ressemblent à celui-là, il pleut à peu près 20 jours. Il peut donc quand même pleuvoir ! On choisit le jour le moins risqué, mais on prend un plan B (une tente).', real: 'Les météorologues calculent ces pourcentages avec des ordinateurs très puissants et des milliers de mesures.' },
    create(api) {
      const { bg, txt, rr, emoji, rng } = H;
      const DAYS = ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi'];
      const RAIN = [60, 80, 20, 40, 70];
      const r = rng(11);
      let day = 0, step = 0, guess = 0, done = false, sim = null, simT = 0;
      const G = [2, 20, 50, 80];
      return {
        startStatus: 'Regarde les pourcentages : plus le nombre est grand, plus il risque de pleuvoir.',
        controls: [
          { type: 'choice', label: 'Jour du pique-nique', options: () => DAYS.map((d, i) => `${d} (${RAIN[i]} % de pluie)`), get: () => day, set: (v) => { day = v; }, hidden: () => step > 0 },
          { type: 'button', primary: true, label: '✅ Valider le jour', hidden: () => step > 0, press: () => {
            if (RAIN[day] === Math.min(...RAIN)) { api.sfx.good(); step = 1; api.status('Bon choix : mercredi n’a que 20 % de chances de pluie. Mais… est-ce qu’il ne pleuvra pas du tout ?', 'ok'); api.rebuild(); }
            else { api.sfx.bad(); api.status(`${DAYS[day]} : ${RAIN[day]} % de chances de pluie. Il y a un jour avec un plus petit pourcentage !`, 'warn'); }
          } },
          { type: 'choice', label: 'Sur 100 mercredis à 20 %, il pleut environ…', options: () => G.map((g) => `${g} jours`), get: () => guess, set: (v) => { guess = v; }, hidden: () => step === 0, disabled: () => done },
          { type: 'button', primary: true, label: '✅ Valider ma réponse', hidden: () => step === 0, disabled: () => done, press: () => {
            sim = Array.from({ length: 100 }, () => r() < 0.2); simT = 0;
            const n = sim.filter(Boolean).length;
            if (G[guess] === 20) { done = true; api.sfx.good(); api.status(`Exact ! L’ordinateur a simulé 100 mercredis : il a plu ${n} fois. 20 %, ça veut dire environ 20 sur 100. Donc on prévoit quand même une tente !`, 'ok'); setTimeout(() => api.win('Le pique-nique est réussi (et la tente est prête au cas où) ! 🧺'), 2600); }
            else { api.sfx.bad(); api.status(`Regarde la simulation : sur 100 mercredis, il a plu ${n} fois. « 20 % », c’est « 20 sur 100 ».`, 'warn'); }
          } },
        ],
        update(dt) { simT += dt; },
        draw(ctx, w, h, t) {
          bg(ctx, w, h, '#e8f4ff', '#d6ebff');
          if (step === 0 || !sim) {
            DAYS.forEach((d, i) => {
              const x = 20 + i * 106, hl = i === day && step === 0;
              rr(ctx, x, 40, 96, 230, 16, hl ? '#fff8d6' : '#fff', hl ? '#ff9f1a' : '#0002', hl ? 4 : 2);
              txt(ctx, d, x + 48, 62, 14, '#234', 'center', '800');
              emoji(ctx, RAIN[i] >= 60 ? '🌧️' : RAIN[i] >= 40 ? '🌦️' : '⛅', x + 48, 110, 40);
              const hh = RAIN[i] * 1.2; rr(ctx, x + 30, 250 - hh, 36, hh, 8, '#4d96ff');
              txt(ctx, RAIN[i] + ' %', x + 48, 250 - hh - 12, 15, '#1d4f9a', 'center', '900');
            });
            if (step === 1) txt(ctx, 'Mercredi : 20 % de pluie. Sur 100 mercredis comme celui-là, combien de jours de pluie ?', w / 2, 300, 13, '#234', 'center', '800');
          } else {
            txt(ctx, '100 mercredis à « 20 % de pluie » (simulés par l’ordinateur)', w / 2, 22, 14, '#234', 'center', '800');
            const shown = Math.min(100, Math.floor(simT * 40));
            for (let i = 0; i < shown; i++) { const x = 40 + (i % 10) * 50, y = 52 + Math.floor(i / 10) * 27; emoji(ctx, sim[i] ? '🌧️' : '☀️', x, y, 20); }
            if (shown >= 100) txt(ctx, `Pluie : ${sim.filter(Boolean).length} jours sur 100`, w / 2, h - 12, 15, '#1d4f9a', 'center', '900');
          }
        },
      };
    },
  },

  // ── Risque ② : le coefficient de sécurité ──
  {
    id: 'rk2', icon: '🌉', title: 'Le coefficient de sécurité', tech: RISK, level: 2, zone: 'bridge2',
    npc: 'Capitaine Lion l’ingénieur',
    intro: 'Je dois construire trois choses : une étagère, une balançoire et un pont pour les camions. Pour être sûr que rien ne casse, on les fabrique plus solides que nécessaire. De combien ? Ça dépend de la gravité si ça casse… et de mon budget !',
    goal: 'Règle le « coefficient de sécurité » de chaque objet, teste avec « 🧪 Simuler 1000 jours », puis « ✅ Valider la construction ». Rien de grave ne doit casser et il faut rester dans le budget.',
    note: { title: 'Coefficient de sécurité : construire plus solide que nécessaire', text: 'Si un pont doit porter 10 tonnes et qu’on prend un coefficient 3, on le construit pour porter 30 tonnes. Plus la conséquence d’une casse est grave, plus on prend un grand coefficient. Mais ça coûte plus cher : on ne met pas le maximum partout.', real: 'Les ascenseurs, les avions, les ponts et les grues sont tous calculés avec des coefficients de sécurité choisis selon le danger.' },
    create(api) {
      const { bg, txt, rr, emoji, rng, gauss } = H;
      const O = [
        { e: '📚', name: 'Étagère', load: 'livres : 20 kg', cons: 'Si elle casse : des livres tombent par terre (pas grave).', base: 10, need: 1.5, peak: 1.4, rare: 0.01 },
        { e: '🎠', name: 'Balançoire', load: 'un enfant : 40 kg', cons: 'Si elle casse : un enfant tombe (ça fait mal).', base: 20, need: 2, peak: 1.9, rare: 0.015 },
        { e: '🌉', name: 'Pont', load: 'camions : 10 tonnes', cons: 'S’il casse : des gens tombent dans la rivière (très grave !).', base: 40, need: 3, peak: 2.8, rare: 0.006 },
      ];
      const BUDGET = 190;
      const f = [1, 1, 1];
      let res = null, done = false;
      const cost = () => O.reduce((s, o, i) => s + o.base * f[i], 0);
      const simulate = () => {
        const r = rng(2024);
        return O.map((o, i) => { let br = 0; for (let d = 0; d < 1000; d++) { let m = 1 + Math.abs(gauss(r)) * 0.12; if (r() < o.rare) m = o.peak; if (m > f[i]) br++; } return br; });
      };
      const fmt = (v) => '× ' + v.toFixed(1);
      return {
        startStatus: 'Coefficient × 1, c’est construit juste pour la charge normale. Teste pour voir !',
        controls: [
          ...O.map((o, i) => ({ type: 'slider', label: `${o.e} ${o.name} — coefficient`, min: 1, max: 5, step: 0.5, get: () => f[i], set: (v) => { f[i] = v; res = null; }, fmt, disabled: () => done })),
          { type: 'button', label: '🧪 Simuler 1000 jours', disabled: () => done, press: () => {
            res = simulate();
            const msgs = O.map((o, i) => `${o.e} ${res[i] ? `cassé ${res[i]} fois` : 'jamais cassé'}`).join(' · ');
            api.status(`${msgs}. Coût : ${cost()} / ${BUDGET} pièces.`, res.some((x) => x) ? 'warn' : 'ok');
          } },
          { type: 'button', primary: true, label: '✅ Valider la construction', disabled: () => done, press: () => {
            const rr2 = simulate();
            if (cost() > BUDGET) { api.sfx.bad(); api.status(`Trop cher : ${cost()} pièces pour un budget de ${BUDGET}. Garde les gros coefficients pour ce qui est le plus grave si ça casse.`, 'warn'); return; }
            const bad = O.findIndex((o, i) => rr2[i] > 0 && o.need >= 2);
            if (bad >= 0) { api.sfx.bad(); api.status(`${O[bad].e} ${O[bad].name} a cassé ${rr2[bad]} fois en 1000 jours. ${O[bad].cons} Prends un coefficient plus grand !`, 'warn'); return; }
            if (rr2[0] > 0) { api.sfx.bad(); api.status('L’étagère casse encore : ce n’est pas grave, mais les livres par terre c’est embêtant. Monte un peu son coefficient.', 'warn'); return; }
            done = true; api.sfx.good(); res = rr2;
            api.status(`Parfait ! Rien ne casse en 1000 jours et ça coûte ${cost()} pièces sur ${BUDGET}. Le pont a le plus gros coefficient parce que c’est le plus grave.`, 'ok');
            setTimeout(() => api.win('Le pont, la balançoire et l’étagère sont solides et pas trop chers ! 🌉'), 1200);
          } },
        ],
        draw(ctx, w, h, t) {
          bg(ctx, w, h, '#fff7e8', '#ffecd0');
          O.forEach((o, i) => {
            const y = 20 + i * 100;
            rr(ctx, 10, y, 540, 90, 14, '#ffffffcc', '#0002', 1);
            emoji(ctx, o.e, 42, y + 45, 34);
            txt(ctx, `${o.name} · ${o.load}`, 72, y + 16, 13, '#333', 'left', '800');
            txt(ctx, o.cons, 72, y + 78, 11, '#7a4b00', 'left');
            // barres : charge normale, pic rare, résistance
            const X = (v) => 72 + v * 85;
            rr(ctx, X(0), y + 30, X(1) - X(0), 12, 6, '#90a4ae'); txt(ctx, 'charge normale', X(1) + 4, y + 36, 10, '#555', 'left');
            rr(ctx, X(0), y + 46, X(o.peak) - X(0), 8, 4, '#ff8a65'); txt(ctx, 'jour exceptionnel', X(o.peak) + 4, y + 50, 10, '#d84315', 'left');
            const ok = f[i] >= o.peak;
            rr(ctx, X(0), y + 58, X(f[i]) - X(0), 10, 5, ok ? '#43a047' : '#e53935');
            txt(ctx, `résistance ${fmt(f[i])}`, X(f[i]) + 4, y + 63, 10, ok ? '#2e7d32' : '#c62828', 'left', '800');
            if (res) txt(ctx, res[i] ? `💥 ${res[i]}/1000` : '✅ 0/1000', 520, y + 20, 13, res[i] ? '#c62828' : '#2e7d32', 'right', '900');
          });
          const c = cost(); const over = c > BUDGET;
          rr(ctx, 10, 322, 540, 26, 13, '#0001');
          rr(ctx, 10, 322, Math.min(540, 540 * c / 300), 26, 13, over ? '#e53935' : '#ffb300');
          ctx.fillStyle = '#333'; ctx.fillRect(10 + 540 * BUDGET / 300, 318, 3, 34);
          txt(ctx, `Coût ${c} pièces · budget ${BUDGET}`, w / 2, 335, 13, '#222', 'center', '800');
        },
      };
    },
  },
];
