const cacheName = "tac-wakachiku-1.2.0.0"; // Bundle Version
// pre-cache all build files so each version always has a complete, matching set
const contentToCache = [
    "Build/Wakachiku.loader.js",
    "Build/Wakachiku.framework.js",
    "Build/Wakachiku.data",
    "Build/Wakachiku.wasm",
];

self.addEventListener('install', function (e) {
    e.waitUntil(caches.open(cacheName).then(cache =>
        cache.addAll(contentToCache.map(url => new Request(url, { cache: 'no-cache' })))));
    self.skipWaiting();
});

self.addEventListener('activate', function (e) {
    e.waitUntil((async function () {
        // delete old caches
        const oldKeys = (await caches.keys()).filter(k => k.startsWith('tac-wakachiku-') && k !== cacheName);
        await Promise.all(oldKeys.map(k => caches.delete(k)));
        await self.clients.claim();

        // if this was an update (old cache existed), reload the open pages into the new version
        if (oldKeys.length) {
            const wins = await self.clients.matchAll({ type: 'window' });
            for (const w of wins) {
                w.navigate(w.url).catch(() => { });
            }
        }
    })());
});

self.addEventListener('fetch', function (e) {
    e.respondWith((async function () {
        let response = await caches.match(e.request);
        if (response) { return response; }

        // bypass the browser HTTP cache so a new version is never served from stale files
        response = await fetch(e.request, { cache: 'no-cache' });
        const cache = await caches.open(cacheName);
        // cache only complete, successful GET responses (no errors, 304, 206 or POST)
        if (e.request.method === 'GET' && response.status === 200) {
            cache.put(e.request, response.clone());
        }
        return response;
    })());
});
