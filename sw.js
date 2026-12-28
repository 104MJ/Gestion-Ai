// Service worker de Cap : hors-ligne + notifications.
// Change CACHE (cap-v5…) quand tu modifies index.html pour forcer la mise à jour.
const CACHE = 'cap-v7';
const FILES = ['./', './index.html', './manifest.webmanifest', './icons/icon-192.png', './icons/icon-512.png', './icons/apple-touch-icon.png'];

self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  if (e.request.mode === 'navigate') {
    e.respondWith(fetch(e.request).then(r => { const copy = r.clone(); caches.open(CACHE).then(c => c.put('./index.html', copy)); return r; })
      .catch(() => caches.match('./index.html')));
    return;
  }
  e.respondWith(caches.match(e.request).then(r => r || fetch(e.request)));
});

/* ---------- notifications ---------- */
self.addEventListener('push', e => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch (_) { d = {body: e.data ? e.data.text() : ''}; }
  // Format « Declarative Web Push » (iOS 18.4+) ou ancien format : on lit les deux
  const n = d.notification || d;
  const url = (d.notification && d.notification.navigate) || d.url || './';
  e.waitUntil(self.registration.showNotification(n.title || 'Cap', {
    body: n.body || '', tag: n.tag || d.tag, lang: 'fr', icon: 'icons/icon-192.png', badge: 'icons/icon-192.png', data: {url}
  }));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const url = new URL((e.notification.data && e.notification.data.url) || './', self.registration.scope).href;
  e.waitUntil(self.clients.matchAll({type: 'window', includeUncontrolled: true}).then(ws => {
    for (const w of ws) { if ('focus' in w) { return w.focus().then(c => c.navigate ? c.navigate(url) : c); } }
    return self.clients.openWindow(url);
  }));
});
