const PREFIX = 'rep-plate-codex-shell-'
const CACHE = PREFIX + '2'
const FILES = [
  './css/workouts.css', './js/workouts.js',
  './css/progress.css', './js/progress.js', './js/charts.js', './js/trends.js',
  './css/food.css', './js/food.js', './js/meals.js',
  './css/today.css','./js/today.js','./js/habits.js','./js/weighin.js','./js/training.js',
  './', './index.html', './manifest.webmanifest', './css/app.css',
  './icons/180.png', './icons/192.png', './icons/512.png',
  './js/router.js', './js/db.js', './js/dates.js', './js/ui.js',
  './js/targets.js', './js/backup.js', './js/settings.js'
]
self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE)
    await cache.addAll(FILES.map(file => new Request(file, {cache:'reload'})))
    await self.skipWaiting()
  })())
})
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) {
      if (key.startsWith(PREFIX) && key !== CACHE) await caches.delete(key)
    }
    await self.clients.claim()
  })())
})
self.addEventListener('fetch', event => {
  const req = event.request
  if (req.method !== 'GET' || !req.url.startsWith(self.registration.scope)) return
  event.respondWith((async () => {
    const cache = await caches.open(CACHE)
    return await cache.match(req, {ignoreSearch:true}) || fetch(req)
  })())
})
