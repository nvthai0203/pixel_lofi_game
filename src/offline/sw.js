// Service worker: keeps a copy of the whole game, so that it opens without a connection.
// The build (vite.config.ts) fills in the two placeholders.

const FILES = __FILES__;
/** Other projects share this origin on GitHub Pages, so only ever touch caches with this prefix. */
const PREFIX = 'pixel-lofi-';
const CACHE = PREFIX + __VERSION__;
/** A page that takes longer than this is opened from the copy. */
const PATIENCE_MS = 3000;

self.addEventListener('install', (event) => {
  const copy = async () => {
    const cache = await caches.open(CACHE);
    // Ask the server whether the browser's own copies are still right.
    await cache.addAll(FILES.map((file) => new Request(file, { cache: 'no-cache' })));
    await self.skipWaiting();
  };
  event.waitUntil(copy());
});

self.addEventListener('activate', (event) => {
  const cleanUp = async () => {
    const old = (await caches.keys()).filter((key) => key.startsWith(PREFIX) && key !== CACHE);
    await Promise.all(old.map((key) => caches.delete(key)));
    await self.clients.claim();
  };
  event.waitUntil(cleanUp());
});

/** The newest page if there is a connection, so that updates show up at once. */
async function openPage(request) {
  const copy = async () => (await caches.open(CACHE)).match('./');
  // Not the browser's own copy either, which may be some minutes old.
  const online = fetch(request, { cache: 'no-cache' });
  const late = new Promise((resolve) => setTimeout(resolve, PATIENCE_MS)).then(copy);
  try {
    return (await Promise.race([online, late])) ?? (await online);
  } catch {
    return (await copy()) ?? Response.error();
  }
}

/** Names of built files change with their content, so a copy is never out of date. */
async function openFile(request) {
  return (await (await caches.open(CACHE)).match(request)) ?? fetch(request);
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET' || !request.url.startsWith(self.registration.scope)) return;
  event.respondWith(request.mode === 'navigate' ? openPage(request) : openFile(request));
});
