// 大橋國小 親師訊息 — Service Worker（接收推播、點通知開啟訊息）
const SHELL = 'shell-v1';

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(SHELL).then(c => c.addAll(['./', 'index.html', 'icon-192.png'])).catch(() => {}));
  self.skipWaiting();
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== SHELL).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

// 網頁本身：先用網路，斷線時用快取
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== self.location.origin) return;
  e.respondWith(fetch(e.request).then(r => {
    const copy = r.clone();
    caches.open(SHELL).then(c => c.put(e.request, copy)).catch(() => {});
    return r;
  }).catch(() => caches.match(e.request).then(r => r || caches.match('index.html'))));
});

self.addEventListener('push', (e) => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch (_) {}
  const title = d.title || '大橋國小 親師訊息';
  const body = (d.body || '學校有新訊息，點這裡查看') + (d.unit ? '\n— ' + d.unit : '');
  const opt = {
    body: body,
    icon: 'icon-192.png',
    badge: 'badge-72.png',
    tag: d.id || 'school-msg',
    data: { id: d.id || '' },
    timestamp: Date.now()
  };
  if (d.image) opt.image = d.image;
  e.waitUntil(self.registration.showNotification(title, opt));
});

self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const id = (e.notification.data && e.notification.data.id) || '';
  const target = new URL('./' + (id ? '#m=' + id : ''), self.registration.scope).href;
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(list => {
    for (const c of list) {
      if (c.url.indexOf(self.registration.scope) === 0 && 'focus' in c) {
        c.navigate(target).catch(() => {});
        return c.focus();
      }
    }
    return self.clients.openWindow(target);
  }));
});
