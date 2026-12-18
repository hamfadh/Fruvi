/* Fruvi service worker: kulit aplikasi tersimpan, data Supabase tidak pernah disimpan. */
const V = 'fruvi-v2', SHELL = ['/', '/logo.svg', '/manifest.webmanifest', '/icons/icon-192.png']
// Saat pemasangan, simpan halaman dan berkas /assets/ yang dipakainya supaya bisa dibuka tanpa internet.
self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const c = await caches.open(V)
    await c.addAll(SHELL)
    const html = await (await c.match('/')).text()
    const files = [...new Set(html.match(/\/assets\/[^"']+/g) || [])]
    await c.addAll(files).catch(() => {})
    for (const f of files.filter(x => x.endsWith('.css'))) { // huruf di dalam CSS
      const css = await (await c.match(f)).text()
      await c.addAll([...new Set((css.match(/url\(([^)]+\.woff2)\)/g) || []).map(u => '/assets/' + u.replace(/url\(|\)|["']|.*\//g, '')))]).catch(() => {})
    }
    await self.skipWaiting()
  })())
})
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim())) })
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url)
  if (r.method !== 'GET' || u.origin !== location.origin) return // Supabase dan lainnya: langsung ke jaringan
  if (r.mode === 'navigate') {
    // Halaman: jaringan dulu, cadangan dari simpanan saat offline.
    e.respondWith(fetch(r).then(res => { caches.open(V).then(c => c.put('/', res.clone())); return res }).catch(() => caches.match('/', { ignoreVary: true })))
    return
  }
  if (u.pathname.startsWith('/assets/') || /\.(png|svg|webmanifest|woff2?)$/.test(u.pathname)) {
    e.respondWith(caches.match(r, { ignoreVary: true }).then(hit => hit || fetch(r).then(res => { if (res.ok) caches.open(V).then(c => c.put(r, res.clone())); return res })))
  }
})
