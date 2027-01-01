// Native images, fonts and video range requests cannot set custom headers.
// Ask only the requesting tab. Never cache private data or unlock credentials.
// The build inserts the public asset list. The Vite dev worker never caches files.
const shell = null
self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      if (shell) {
        const cache = await caches.open(shell.name)
        await cache.addAll(shell.urls.map((url) => new Request(url, { cache: 'reload' })))
      }
      await self.skipWaiting()
    })(),
  )
})
self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      for (const key of await caches.keys()) {
        if (key.startsWith('aurel-shell-') && key !== shell?.name) await caches.delete(key)
      }
      await self.clients.claim()
    })(),
  )
})
self.addEventListener('fetch', (event) => {
  const request = event.request
  const url = new URL(request.url)
  if (
    shell &&
    request.method === 'GET' &&
    url.origin === self.location.origin &&
    url.pathname !== '/api' &&
    !url.pathname.startsWith('/api/')
  ) {
    if (request.mode === 'navigate') {
      event.respondWith(
        fetch(request).catch(async () => (await caches.open(shell.name)).match('/index.html')),
      )
    } else if (shell.urls.includes(url.pathname)) {
      event.respondWith(
        (async () => (await (await caches.open(shell.name)).match(url.pathname)) || fetch(request))(),
      )
    }
    return
  }
  if (
    request.method !== 'GET' ||
    url.origin !== self.location.origin ||
    !/^\/api\/media\/[a-f0-9]{24}$/.test(url.pathname) ||
    request.headers.has('X-Aurel-Unlock') ||
    request.mode === 'navigate'
  )
    return
  event.respondWith(privateMedia(event))
})

async function privateMedia(event) {
  const client = event.clientId && (await self.clients.get(event.clientId))
  if (!client) return new Response(null, { status: 423 })
  const { port1, port2 } = new MessageChannel()
  const grant = await new Promise((resolve) => {
    const timer = setTimeout(() => resolve(null), 4000)
    port1.onmessage = (message) => {
      clearTimeout(timer)
      resolve(message.data)
    }
    client.postMessage('aurel-media', [port2])
  })
  port1.close()
  if (!grant) return new Response(null, { status: 423 })
  const headers = new Headers(event.request.headers)
  headers.set('X-Aurel-Unlock', grant)
  return fetch(
    new Request(event.request, {
      headers,
      mode: 'same-origin',
      credentials: 'same-origin',
      cache: 'no-store',
      redirect: 'error',
    }),
  )
}
