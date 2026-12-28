// 한 번 연 쪽과 듣기 파일을 폰에 남겨, 인터넷이 없는 현장에서도 열리게 한다.
// 쪽·코드·글꼴은 인터넷이 되면 새로 받고, 안 되면 남겨 둔 것을 쓴다. 듣기 모델은 한 번 받으면 다시 받지 않는다.
const SHELL = 'shell-27', HEAVY = 'ear-1';
const heavy = p => p.startsWith('/model/') || p.startsWith('/vendor/');
const FIRST = ['/', '/app.js', '/listen.js', '/keep.js', '/ko.js', '/count.js', '/fresh.js', '/days.js', '/fill.js', '/card.js', ...['find', 'match', 'gist', 'sense', 'again', 'worker', 'moonshine', 'segment', 'resample', 'mic'].map(f => `/ear/${f}.js`), ...['hahmlet', 'plex-400', 'plex-600'].map(f => `/fonts/${f}.woff2`)];
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(SHELL).then(c => c.addAll(FIRST))); });
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== SHELL && k !== HEAVY).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin || url.pathname.startsWith('/api/') || e.request.headers.has('range')) return;   // 새 주를 묻는 말은 남겨 두지 않는다
  e.respondWith((async () => {
    const box = await caches.open(heavy(url.pathname) ? HEAVY : SHELL);
    if (heavy(url.pathname)) { const hit = await box.match(e.request); if (hit) return hit; }
    try {
      const res = await fetch(e.request);
      if (res.ok && res.status === 200) e.waitUntil(box.put(e.request, res.clone()).catch(() => {}));
      return res;
    } catch (err) { const old = await box.match(e.request, { ignoreSearch: true }) || (e.request.mode === 'navigate' && await box.match('/')); if (old) return old; throw err; }
  })());
});
