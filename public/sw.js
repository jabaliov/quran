/* فتح فوري: ملفات البناء والخطوط ونصوص المصحف ما تتغير فنقرأها من الجهاز، والفهرس نعرضه فورًا ونحدّثه وراه. التلاوات والصور المرسلة ما نلمسها */
const C = 'quran-1', root = new URL('./', location.href).href;
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(C).then(c => c.add(new Request(root, { cache: 'reload' }))).catch(() => {})); });
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== C).map(x => caches.delete(x)))).then(() => self.clients.claim())));
const put = (r, a) => { if (a.ok && a.type === 'basic') { const b = a.clone(); caches.open(C).then(c => c.put(r, b)); } return a; };
self.addEventListener('fetch', e => {
  const r = e.request, u = r.url; if (r.method !== 'GET' || !u.startsWith(root) || r.headers.has('range') || r.cache === 'no-store' || u.includes('/__pic/') || /\.(apk|png)$|version\.json/.test(u)) return;
  if (/\/(assets|fonts|data\/text|calm)\//.test(u)) return e.respondWith(caches.match(r).then(h => h || fetch(r).then(a => put(r, a))));
  if (r.cache === 'reload') return e.respondWith(fetch(r).then(a => put(r, a)));
  // الصفحة نفسها من الشبكة أول، وإذا طوّلت أو انقطعت نفتح المحفوظة
  if (r.mode === 'navigate') { const net = fetch(r).then(a => put(root, a)); return e.respondWith(caches.match(root).then(h => h ? Promise.race([net, new Promise(y => setTimeout(() => y(h), 1200))]).catch(() => h) : net)); }
  e.respondWith(caches.match(r).then(h => { const net = fetch(r).then(a => put(r, a)); if (h) { net.catch(() => {}); return h; } return net; }));
});
