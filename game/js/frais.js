// Une page de jeu ouverte toute seule passe dans le cadre de l’entrée du site : c’est lui qui garde le plein écran d’un jeu à l’autre.
// (Pas sur iPhone, qui n’a pas de plein écran, ni pour les robots de test, qui parlent directement à la page.)
if (self === top && document.documentElement.requestFullscreen && !navigator.webdriver) {
  const racine = new URL('../', document.currentScript.src).href;
  if (location.href.startsWith(racine)) location.replace(racine + '#' + location.href.slice(racine.length).split('#')[0]);
}
// Juste après une mise à jour, le navigateur peut mélanger d’anciens et de nouveaux fichiers : on les recharge une fois, tout seul.
addEventListener('error', async (e) => {
  if (!/export|import|module/i.test(e.message || '') || sessionStorage.getItem('frais') === location.pathname) return;
  sessionStorage.setItem('frais', location.pathname);
  const L = performance.getEntriesByType('resource').map((x) => x.name).filter((n) => n.startsWith(location.origin) && /\.(js|css)(\?|$)/.test(n));
  await Promise.allSettled(L.map((u) => fetch(u, { cache: 'reload' }))); location.reload();
});
