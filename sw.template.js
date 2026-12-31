// Made by tools_make_sw.py from sw.template.js. Do not edit sw.js by hand.
// Keeps the game on the phone, so it opens at once and works without internet.
const VERSION = '__CODE_VERSION__';
const CODE_CACHE = `marmalade-code-${VERSION}`;
const MEDIA_CACHE = 'marmalade-media';
const CODE = __CODE__;
const MEDIA = __MEDIA__;

const abs = (p) => new URL(p, self.location).href;
const mediaKey = (p) => `${abs(p)}?h=${MEDIA[p]}`;

async function saveCode(onlyMissing) {
  const cache = await caches.open(CODE_CACHE);
  await Promise.all(CODE.map(async (p) => {
    if (onlyMissing && await cache.match(abs(p))) return;
    const res = await fetch(`${abs(p)}?v=${VERSION}`, { cache: 'no-store' });
    if (!res.ok) throw new Error(`${p}: ${res.status}`);
    await cache.put(abs(p), res);
  }));
}

async function saveMedia() {
  const cache = await caches.open(MEDIA_CACHE);
  const have = new Set((await cache.keys()).map((r) => r.url));
  const todo = Object.keys(MEDIA).map(mediaKey).filter((u) => !have.has(u));
  const worker = async () => {
    while (todo.length) {
      const url = todo.shift();
      try {
        const res = await fetch(url);
        if (res.status === 200) await cache.put(url, res);
      } catch { /* tried again the next time the game opens */ }
    }
  };
  await Promise.all([worker(), worker(), worker()]);
  const want = new Set(Object.keys(MEDIA).map(mediaKey));
  const now = await cache.keys();
  const saved = now.filter((r) => want.has(r.url)).length;
  if (saved === want.size) for (const r of now) if (!want.has(r.url)) await cache.delete(r);
  return { saved, total: want.size };
}

self.addEventListener('install', (event) => event.waitUntil(saveCode(false)));

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    // Other apps live on the same address: touch only the caches of this game.
    for (const key of await caches.keys()) if (key.startsWith('marmalade-code-') && key !== CODE_CACHE) await caches.delete(key);
    await self.clients.claim();
  })());
});

self.addEventListener('message', (event) => {
  if (event.data === 'update-now') event.waitUntil(self.skipWaiting());
  if (event.data === 'save-offline') event.waitUntil(saveCode(true).catch(() => {}).then(saveMedia).then((r) => event.source?.postMessage({ type: 'offline', ...r })));
});

const mediaPaths = new Map(Object.keys(MEDIA).map((p) => [new URL(p, self.location).pathname, p]));

self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin) return;
  event.respondWith((async () => {
    const asset = mediaPaths.get(url.pathname);
    if (asset) {
      const cache = await caches.open(MEDIA_CACHE), key = mediaKey(asset);
      const saved = await cache.match(key);
      if (saved) return saved;
      try {
        const res = await fetch(key);
        if (res.status === 200) await cache.put(key, res.clone());
        return res;
      } catch (e) {
        const older = await cache.match(url.origin + url.pathname, { ignoreSearch: true });
        if (older) return older;
        throw e;
      }
    }
    const code = await caches.open(CODE_CACHE);
    return (await code.match(request.mode === 'navigate' ? abs('./index.html') : request.url, { ignoreSearch: true })) || fetch(request);
  })());
});
