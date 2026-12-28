/* Garde l'application utilisable sans réseau. Le réseau reste prioritaire : une mise à jour du site apparaît dès la prochaine ouverture. */
const CACHE = 'informatique-tc-1';
const FICHIERS = ['./', 'app.css', 'app.js', 'manifest.webmanifest', 'icone-192.png', '../css/site.css', '../data/cours.js', '../data/service.js', '../js/service.js', '../js/depot.js',
  '../fonts/nunito-latin-400-normal.woff2', '../fonts/nunito-latin-700-normal.woff2', ...['1-2', '2-2', '3-1', '4-1', 'cours', 'rendre'].map(n => `../images/web/dessin-${n}.svg`)];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FICHIERS)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(l => Promise.all(l.filter(k => k.startsWith('informatique-tc-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  // Le service de dépôt et Drive ne passent jamais par ce cache.
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const garde = () => cache.match(e.request, { ignoreSearch: true });
    try {
      const rep = await fetch(e.request, { signal: AbortSignal.timeout(6000) });
      if (rep.ok) { cache.put(e.request, rep.clone()); return rep; }
      return await garde() || rep;
    } catch { return await garde() || Response.error(); }
  })());
});
