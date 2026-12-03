const CACHE = "world-map-r8m4t2-v1";
const FILES = ["./", "./index.html", "./manifest.webmanifest", "./fredoka-500.woff2", "./fredoka-600.woff2", "./fredoka-700.woff2", "./icon-180.png", "./icon-192.png", "./icon-512.png", "./logo.svg"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(u => new Request(u, {cache: "reload"})))).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

// The page itself: try the network first (so updates arrive), but fall back to the saved copy
// quickly when there is no signal. Everything else: saved copy first.
self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET") return;
  if (req.mode === "navigate") {
    e.respondWith((async () => {
      const cache = await caches.open(CACHE);
      const saved = await cache.match("./index.html");
      try {
        const net = fetch(req, {cache: "no-store"}).then(r => { if (r.ok) cache.put("./index.html", r.clone()); return r; });
        const timeout = new Promise((_, no) => setTimeout(() => no("slow"), saved ? 2500 : 15000));
        return await Promise.race([net, timeout]);
      } catch (err) {
        return saved || fetch(req);
      }
    })());
    return;
  }
  e.respondWith(caches.match(req, {ignoreSearch: true}).then(r => r || fetch(req).then(resp => {
    if (resp.ok && new URL(req.url).origin === location.origin) { const copy = resp.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
    return resp;
  })));
});
