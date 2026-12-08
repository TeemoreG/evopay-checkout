const CACHE_NAME = 'evopay-v4';
const PRECACHE_ASSETS = [
    '/images/logo.png',
    '/images/favicon.png',
    '/images/icon-192.png',
    '/images/icon-512.png',
];

self.addEventListener('install', (event) => {
    event.waitUntil(
        caches.open(CACHE_NAME)
            .then((cache) => cache.addAll(PRECACHE_ASSETS))
            .catch(() => {})
            .then(() => self.skipWaiting())
    );
});

self.addEventListener('activate', (event) => {
    event.waitUntil(
        caches.keys().then((keys) => {
            return Promise.all(
                keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))
            );
        }).then(() => self.clients.claim())
    );
});

self.addEventListener('fetch', (event) => {
    // Only intercept GET requests, let all POST/PUT/DELETE API and auth requests pass through live
    if (event.request.method !== 'GET' || event.request.mode === 'navigate') {
        return;
    }

    const url = new URL(event.request.url);
    if (PRECACHE_ASSETS.includes(url.pathname)) {
        event.respondWith(
            caches.match(event.request).then((cached) => cached || fetch(event.request))
        );
        return;
    }

    event.respondWith(
        fetch(event.request).catch(async () => {
            const cached = await caches.match(event.request);
            return cached || new Response('', { status: 503, statusText: 'Offline' });
        })
    );
});