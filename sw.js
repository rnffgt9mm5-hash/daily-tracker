const CACHE = 'tracker-v1';
const FILES = ['./', 'index.html', 'style.css', 'app.js', 'manifest.json'];

// Save the app's files so it opens without internet
self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(FILES)));
});

// Try the internet first, use the saved copy when offline
self.addEventListener('fetch', event => {
  event.respondWith(fetch(event.request).catch(() => caches.match(event.request)));
});

// Tapping a notification opens the app
self.addEventListener('notificationclick', event => {
  event.notification.close();
  event.waitUntil(clients.openWindow('./'));
});