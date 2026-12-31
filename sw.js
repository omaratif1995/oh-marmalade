// Made by tools_make_sw.py from sw.template.js. Do not edit sw.js by hand.
// Keeps the game on the phone, so it opens at once and works without internet.
const VERSION = '891da05f27';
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
 "./js/fireworks.js",
 "./js/levels.js",
 "./js/lids.js",
 "./js/link.js",
 "./js/main.js",
 "./js/pet.js",
 "./js/puppet.js",
 "./js/scene.js",
 "./js/show.js",
 "./js/silvester.js",
 "./js/store.js",
 "./js/story.js",
 "./js/version.js"
];
const MEDIA = {
 "./assets/atlas/beach.webp": "ece56166",
 "./assets/atlas/beach_s.webp": "60a7dbf3",
 "./assets/atlas/extras.webp": "cd2a6a1c",
 "./assets/atlas/extras_s.webp": "13fad22e",
 "./assets/atlas/garden.webp": "7dfb3614",
 "./assets/atlas/garden_s.webp": "579a55ca",
 "./assets/atlas/keep.webp": "2c3e196c",
 "./assets/atlas/keep_s.webp": "74aafa9b",
 "./assets/atlas/kitchen.webp": "4600e8a9",
 "./assets/atlas/kitchen_s.webp": "f1ef7bbc",
 "./assets/atlas/living.webp": "d6f14b04",
 "./assets/atlas/living_s.webp": "04dbe309",
 "./assets/atlas/party.webp": "463f74da",
 "./assets/atlas/party_s.webp": "a773ca27",
 "./assets/atlas/playroom.webp": "ded7d4fd",
 "./assets/atlas/playroom_s.webp": "04b61ad6",
 "./assets/atlas/winter.webp": "7227636f",
 "./assets/atlas/winter_s.webp": "66c9f269",
 "./assets/cat/back.webp": "e0bfbd69",
 "./assets/cat/box.webp": "3c83f0f9",
 "./assets/cat/crouch.webp": "3b48d02a",
 "./assets/cat/dance1.webp": "d213be82",
 "./assets/cat/eat.webp": "b2c57569",
 "./assets/cat/fit-bow.webp": "7f184d72",
 "./assets/cat/fit-chef.webp": "b4033931",
 "./assets/cat/fit-crown.webp": "22bdb590",
 "./assets/cat/fit-flowers.webp": "725c6951",
 "./assets/cat/fit-king.webp": "ee68eca2",
 "./assets/cat/fit-lucky.webp": "62bb11ee",
 "./assets/cat/fit-party.webp": "1cc765bb",
 "./assets/cat/fit-reader.webp": "732657b1",
 "./assets/cat/fit-sailor.webp": "a838e564",
 "./assets/cat/fit-scarf.webp": "8788fedb",
 "./assets/cat/fit-shades.webp": "397c5175",
 "./assets/cat/fit-straw.webp": "77ecb435",
 "./assets/cat/fit-wizard.webp": "b9f7ba7c",
 "./assets/cat/hang.webp": "69498f78",
 "./assets/cat/happy.webp": "d5f45b47",
 "./assets/cat/lids.webp": "61d86718",
 "./assets/cat/loaf.webp": "fb7162c7",
 "./assets/cat/lookup.webp": "4bd419bd",
 "./assets/cat/lounge.webp": "589b1ea9",
 "./assets/cat/morning.webp": "19a6714e",
 "./assets/cat/peek.webp": "4e453c3b",
 "./assets/cat/point.webp": "aa1bf78e",
 "./assets/cat/pounce.webp": "a7337d52",
 "./assets/cat/push.webp": "da858d88",
 "./assets/cat/run.webp": "998f20eb",
 "./assets/cat/scratch.webp": "dfc3eb37",
 "./assets/cat/shock.webp": "dc7d6bcc",
 "./assets/cat/sit.webp": "a1980ed6",
 "./assets/cat/sky.webp": "be74181c",
 "./assets/cat/sleep.webp": "05f784d7",
 "./assets/cat/sleep_b.webp": "14a7759c",
 "./assets/cat/sleep_c.webp": "3f1fe761",
 "./assets/cat/stretch.webp": "20d4024b",
 "./assets/cat/sweep.webp": "8ad376ee",
 "./assets/cat/thief.webp": "29505d51",
 "./assets/cat/toast.webp": "83b6d63a",
 "./assets/cat/turn.webp": "3b52c5a7",
 "./assets/cat/walk.webp": "f3523158",
 "./assets/cat/wash.webp": "3a5d45b6",
 "./assets/cat/wave.webp": "7ea106d1",
 "./assets/cat/yawn.webp": "b567afe0",
 "./assets/icons/icon-180.png": "a1375802",
 "./assets/icons/icon-192.png": "a10cdbe0",
 "./assets/icons/icon-512.png": "d5360d86",
 "./assets/icons/maskable-512.png": "da8e0a1c",
 "./assets/rooms/beach.webp": "d8834a08",
 "./assets/rooms/beach_small.webp": "b2d0eae1",
 "./assets/rooms/beach_wide.webp": "7d55acaf",
 "./assets/rooms/beach_wide_small.webp": "8c784e28",
 "./assets/rooms/ending.webp": "1f3b4bf9",
 "./assets/rooms/garden.webp": "9646fd1b",
 "./assets/rooms/garden_small.webp": "dca867b9",
 "./assets/rooms/garden_wide.webp": "e8f8b7bf",
 "./assets/rooms/garden_wide_small.webp": "39217ec8",
 "./assets/rooms/home.webp": "24295965",
 "./assets/rooms/home_newyear.webp": "d0c70f07",
 "./assets/rooms/home_silvester.webp": "3044db13",
 "./assets/rooms/home_small.webp": "71bf75b3",
 "./assets/rooms/kitchen.webp": "694e531f",
 "./assets/rooms/kitchen_small.webp": "4e7150f3",
 "./assets/rooms/kitchen_wide.webp": "bfdfa3f1",
 "./assets/rooms/kitchen_wide_small.webp": "69232e47",
 "./assets/rooms/living.webp": "b30fa31c",
 "./assets/rooms/living_small.webp": "43350eb9",
 "./assets/rooms/living_wide.webp": "87bb3d5f",
 "./assets/rooms/living_wide_small.webp": "992e4d6c",
 "./assets/rooms/newyear_wide.webp": "b99ecee6",
 "./assets/rooms/newyear_wide_small.webp": "7a5b7872",
 "./assets/rooms/playroom.webp": "6a516261",
 "./assets/rooms/playroom_small.webp": "74e4a1a7",
 "./assets/rooms/playroom_wide.webp": "9bce0348",
 "./assets/rooms/playroom_wide_small.webp": "bf48e2ff",
 "./assets/rooms/show.webp": "3fd3ec5a",
 "./assets/rooms/silvester_wide.webp": "2726bcbf",
 "./assets/rooms/silvester_wide_small.webp": "48d8bcf4",
 "./assets/rooms/winter.webp": "eef034e3",
 "./assets/rooms/winter_small.webp": "7cfc5d27",
 "./assets/rooms/winter_wide.webp": "fc4c096f",
 "./assets/rooms/winter_wide_small.webp": "777e0169",
 "./assets/ui/basket.webp": "df09a2b2",
 "./assets/ui/bowl.webp": "c4ac5718",
 "./assets/ui/box_open.webp": "b57d663e",
 "./assets/ui/box_shut.webp": "d125ea86",
 "./assets/ui/crate.webp": "b20bfe28",
 "./assets/ui/cup.webp": "bb78311a",
 "./assets/ui/fish.webp": "ce4a6f41",
 "./assets/ui/flame.webp": "0e2f031b",
 "./assets/ui/happy.webp": "f0197617",
 "./assets/ui/ladle.webp": "5dda074b",
 "./assets/ui/letter.webp": "ac41db0e",
 "./assets/ui/logo.webp": "ecc9bcc9",
 "./assets/ui/shelf.webp": "f667c3f1",
 "./assets/ui/water.webp": "a2f48254"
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
