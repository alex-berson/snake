const cacheName = 'snake-v2';

const files = [
    '/snake/',
    'index.html',
    'css/style.css',
    'js/snake.js',
    'js/ai.js',
    'fonts/trs-million.woff'
];

self.addEventListener('install', event => {
    event.waitUntil(
        (async () => {
            const cache = await caches.open(cacheName);
            await cache.addAll(files);
        })()
    );
});

self.addEventListener('activate', event => {
    event.waitUntil(
        (async () => {
            const keys = await caches.keys();
            await Promise.all(
                keys
                    .filter(key => key.startsWith('snake-') && key != cacheName)
                    .map(key => caches.delete(key))
            );
        })()
    );
});

self.addEventListener('fetch', event => {
    event.respondWith(
        (async () => {
            try {
                return await fetch(event.request);
            } catch {
                return caches.match(event.request, {cacheName, ignoreSearch: true});
            }
        })()
    );
});
