const CACHE_VERSION = '__CACHE_VERSION__'
const CACHE_PREFIX = 'chat-demo-shell-'
const CACHE_NAME = `${CACHE_PREFIX}${CACHE_VERSION}`
const PRECACHE = __PRECACHE__
const SHELL_URL = new URL('index.html', self.registration.scope).href

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(PRECACHE))
      .then(() => self.skipWaiting())
  )
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys()
      await Promise.all(
        keys
          .filter((key) => key.startsWith(CACHE_PREFIX) && key !== CACHE_NAME)
          .map((key) => caches.delete(key))
      )
      await self.clients.claim()
    })()
  )
})

const isCacheable = (request) => {
  if (
    request.method !== 'GET' ||
    request.headers.has('range') ||
    request.headers.has('authorization') ||
    request.headers.has('x-api-key')
  ) {
    return false
  }
  const url = new URL(request.url)
  return url.origin === self.location.origin && url.href.startsWith(self.registration.scope)
}

const putIfOk = async (cache, key, response) => {
  if (response.ok) {
    await cache.put(key, response.clone())
  }
  return response
}

const cacheFirst = async (request) => {
  const cache = await caches.open(CACHE_NAME)
  const cached = await cache.match(request)
  return cached ?? putIfOk(cache, request, await fetch(request))
}

const networkFirst = async (request) => {
  const cache = await caches.open(CACHE_NAME)
  try {
    return await putIfOk(cache, SHELL_URL, await fetch(request))
  } catch {
    const cached = await cache.match(SHELL_URL)
    if (cached) {
      return cached
    }
    throw new Error('Offline and the app shell is not cached')
  }
}

self.addEventListener('fetch', (event) => {
  if (!isCacheable(event.request)) {
    return
  }
  event.respondWith(
    event.request.mode === 'navigate' ? networkFirst(event.request) : cacheFirst(event.request)
  )
})
