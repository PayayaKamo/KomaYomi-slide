// scripts/offline.mjs prepends the revision and assets for this build.
const root = self.registration.scope
const prefix = 'komayomi-slide:' + encodeURIComponent(root) + ':'
const nameForThisBuild = prefix + revision
const shell = new URL('index.html', root).href
const allowed = new Set(assets.map((path) => new URL(path, root).href))

self.addEventListener('install', (event) => {
  // Commit the bundle atomically. A partial download leaves the previous version
  // active. Wait for existing tabs to close so they can still load their chunks.
  event.waitUntil(
    (async () => {
      const store = await caches.open(nameForThisBuild)
      await store.addAll([...allowed].map((url) => new Request(url, { cache: 'reload' })))
    })(),
  )
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys()
      await Promise.all(
        keys
          .filter((key) => key.startsWith(prefix) && key !== nameForThisBuild)
          .map((key) => caches.delete(key)),
      )
      await self.clients.claim()
    })(),
  )
})

self.addEventListener('fetch', (event) => {
  const request = event.request
  if (request.method !== 'GET' || request.headers.has('range')) return
  let key = request.url
  if (request.mode === 'navigate') {
    // Preserve the browser's query for player/guide routing, but share one shell.
    const page = new URL(request.url)
    page.search = ''
    page.hash = ''
    if (page.href === root || page.href === shell) key = shell
  }
  // Never cache imports, arbitrary URLs, or another app hosted on this origin.
  if (!allowed.has(key)) return
  event.respondWith(
    (async () => {
      const cached = await caches.match(key, { cacheName: nameForThisBuild })
      return cached || fetch(request)
    })(),
  )
})
