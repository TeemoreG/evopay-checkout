const CACHE_NAME = 'evopay-v5';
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

self.addEventListener('push', (event) => {
    let data = {
        title: 'Evopay Alert',
        body: 'You have a new update.',
        url: '/',
        icon: '/images/icon-192.png',
        badge: '/images/favicon.png',
        tag: 'evopay-notification',
    };

    if (event.data) {
        try {
            const parsed = event.data.json();
            data = { ...data, ...parsed };
        } catch (e) {
            data.body = event.data.text() || data.body;
        }
    }

    event.waitUntil(
        self.registration.showNotification(data.title, {
            body: data.body,
            icon: data.icon || '/images/icon-192.png',
            badge: data.badge || '/images/favicon.png',
            tag: data.tag || 'evopay-notification',
            renotify: true,
            data: { url: data.url || '/' },
        })
    );
});

self.addEventListener('notificationclick', (event) => {
    event.notification.close();
    const targetUrl = event.notification.data?.url || '/';

    event.waitUntil(
        self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
            const fullTarget = new URL(targetUrl, self.location.origin).href;

            for (const client of clientList) {
                if (client.url.startsWith(self.location.origin) && 'focus' in client) {
                    if ('navigate' in client && client.url !== fullTarget) {
                        client.navigate(fullTarget);
                    }
                    return client.focus();
                }
            }

            if (self.clients.openWindow) {
                return self.clients.openWindow(fullTarget);
            }
        })
    );
});