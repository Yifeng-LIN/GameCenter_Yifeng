// Juste après une mise à jour, le navigateur peut mélanger d’anciens et de nouveaux fichiers : on les recharge une fois, tout seul.
addEventListener('error', async (e) => {
  if (!/export|import|module/i.test(e.message || '') || sessionStorage.getItem('frais') === location.pathname) return;
  sessionStorage.setItem('frais', location.pathname);
  const L = performance.getEntriesByType('resource').map((x) => x.name).filter((n) => n.startsWith(location.origin) && /\.(js|css)(\?|$)/.test(n));
  await Promise.allSettled(L.map((u) => fetch(u, { cache: 'reload' }))); location.reload();
});
