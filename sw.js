// Offline cache. Při změně souborů zvyš verzi.
const CACHE = "jidelnicek-v153";
const FILES = ["./", "index.html", "style.css", "app.js", "data.js", "recepty.js", "zachrana.js", "venku.js", "sousvide.js", "friteza.js", "recepty2.js", "recepty3.js", "zkouska6.js", "studium7.js", "nazorne.js", "rohlik.js", "hlas.js", "hodinky.js", "svatek.js", "stroje.js", "bolest.js", "sezona.js", "lekce.js", "studium.js", "studium2.js", "studium3.js", "studium4.js", "studium5.js", "svaly.js", "pohyb.js", "pozice.js", "drzeni.js", "chyby.js", "traveni.js", "zkouska.js", "zkouska2.js", "zkouska3.js", "zkouska4.js", "zkouska5.js", "studium6.js", "navic.js", "uceni.js", "manifest.webmanifest", "icon.svg", "ikona-180.png", "ikona-192.png", "ikona-512.png", "ikona-cela-512.png"];
self.addEventListener("install", e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener("activate", e => e.waitUntil(
  caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())
));
// Nejdřív síť (ať jsou vidět nové jídelníčky), bez signálu z cache.
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET") return;
  if (new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request, { cache: "no-cache" }).then(r => {
    if (r.ok) { const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); }
    return r;
  }).catch(() => caches.match(e.request, { ignoreSearch: true })));
});
