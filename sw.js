// Made by tools_make_sw.py from sw.template.js. Do not edit sw.js by hand.
// Keeps the game on the phone, so it opens at once and works without internet.
const VERSION = 'ffb838eb23';
const CODE_CACHE = `marmalade-code-${VERSION}`;
const MEDIA_CACHE = 'marmalade-media';
const CODE = [
 "./index.html",
 "./manifest.webmanifest",
 "./assets/sprites.json",
 "./css/style.css",
 "./js/assets.js",
 "./js/audio.js",
 "./js/catalog.js",
 "./js/engine.js",
 "./js/levels.js",
 "./js/link.js",
 "./js/main.js",
 "./js/scene.js",
 "./js/store.js",
 "./js/story.js",
 "./js/version.js"
];
const MEDIA = {
 "./assets/atlas/beach.webp": "7b49dc98",
 "./assets/atlas/beach_s.webp": "530d9980",
 "./assets/atlas/extras.webp": "cd2a6a1c",
 "./assets/atlas/extras_s.webp": "13fad22e",
 "./assets/atlas/garden.webp": "1da7e535",
 "./assets/atlas/garden_s.webp": "ea1f5d25",
 "./assets/atlas/keep.webp": "529d2b1a",
 "./assets/atlas/keep_s.webp": "2ad0134a",
 "./assets/atlas/kitchen.webp": "262ab65e",
 "./assets/atlas/kitchen_s.webp": "ff30a312",
 "./assets/atlas/living.webp": "7b6000be",
 "./assets/atlas/living_s.webp": "9d4c4959",
 "./assets/atlas/playroom.webp": "22319193",
 "./assets/atlas/playroom_s.webp": "141ee9cc",
 "./assets/atlas/winter.webp": "e8997909",
 "./assets/atlas/winter_s.webp": "60f10813",
 "./assets/cat/back.webp": "e0b829a3",
 "./assets/cat/box.webp": "3c83f0f9",
 "./assets/cat/eat.webp": "b2c57569",
 "./assets/cat/fit-bow.webp": "7f184d72",
 "./assets/cat/fit-chef.webp": "b4033931",
 "./assets/cat/fit-crown.webp": "22bdb590",
 "./assets/cat/fit-flowers.webp": "725c6951",
 "./assets/cat/fit-king.webp": "ee68eca2",
 "./assets/cat/fit-reader.webp": "732657b1",
 "./assets/cat/fit-sailor.webp": "a838e564",
 "./assets/cat/fit-scarf.webp": "8788fedb",
 "./assets/cat/fit-shades.webp": "397c5175",
 "./assets/cat/fit-straw.webp": "77ecb435",
 "./assets/cat/fit-wizard.webp": "b9f7ba7c",
 "./assets/cat/happy.webp": "d5f45b47",
 "./assets/cat/peek.webp": "4e453c3b",
 "./assets/cat/point.webp": "aa1bf78e",
 "./assets/cat/push.webp": "da858d88",
 "./assets/cat/shock.webp": "dc7d6bcc",
 "./assets/cat/sit.webp": "a1980ed6",
 "./assets/cat/sleep.webp": "05f784d7",
 "./assets/cat/sleep_b.webp": "14a7759c",
 "./assets/cat/sleep_c.webp": "3f1fe761",
 "./assets/cat/stretch.webp": "20d4024b",
 "./assets/cat/sweep.webp": "8ad376ee",
 "./assets/cat/thief.webp": "29505d51",
 "./assets/cat/walk.webp": "f3523158",
 "./assets/cat/wash.webp": "3a5d45b6",
 "./assets/icons/icon-180.png": "a1375802",
 "./assets/icons/icon-192.png": "a10cdbe0",
 "./assets/icons/icon-512.png": "d5360d86",
 "./assets/icons/maskable-512.png": "da8e0a1c",
 "./assets/rooms/beach.webp": "d8834a08",
 "./assets/rooms/beach_small.webp": "b2d0eae1",
 "./assets/rooms/ending.webp": "994639a0",
 "./assets/rooms/garden.webp": "9646fd1b",
 "./assets/rooms/garden_small.webp": "dca867b9",
 "./assets/rooms/home.webp": "24295965",
 "./assets/rooms/home_small.webp": "71bf75b3",
 "./assets/rooms/kitchen.webp": "694e531f",
 "./assets/rooms/kitchen_small.webp": "4e7150f3",
 "./assets/rooms/living.webp": "b30fa31c",
 "./assets/rooms/living_small.webp": "43350eb9",
 "./assets/rooms/playroom.webp": "6a516261",
 "./assets/rooms/playroom_small.webp": "74e4a1a7",
 "./assets/rooms/winter.webp": "eef034e3",
 "./assets/rooms/winter_small.webp": "7cfc5d27",
 "./assets/ui/basket.webp": "df09a2b2",
 "./assets/ui/bowl.webp": "f7526ba8",
 "./assets/ui/box_open.webp": "b57d663e",
 "./assets/ui/box_shut.webp": "d125ea86",
 "./assets/ui/crate.webp": "b20bfe28",
 "./assets/ui/cup.webp": "bb78311a",
 "./assets/ui/fish.webp": "ce4a6f41",
 "./assets/ui/letter.webp": "ac41db0e",
 "./assets/ui/logo.webp": "ecc9bcc9",
 "./assets/ui/shelf.webp": "f667c3f1"
};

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
