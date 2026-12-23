// Always ask the website for the newest version. The saved copy is only for
// when there's no signal.
const PREFIX = "calorie-counter-";
const CACHE = PREFIX + "v2";
const FILES = ["./", "index.html", "manifest.json", "icon-180.png", "icon-192.png", "icon-512.png"];

self.addEventListener("install", e => {
  // "reload" skips the copy the browser may already be holding
  const fresh = FILES.map(f => new Request(f, { cache: "reload" }));
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(fresh)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", e => {
  // drop older saved copies, but leave other apps' caches on this site alone
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k.startsWith(PREFIX) && k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", e => {
  if (e.request.method !== "GET" || !e.request.url.startsWith(self.registration.scope)) return;
  e.respondWith(newestOrSaved(e.request));
});

async function newestOrSaved(request) {
  const cache = await caches.open(CACHE);
  let response;
  try {
    // "no-cache" makes the browser check with the website every time
    response = await fetch(request.url, { cache: "no-cache" });
  } catch {
    return (await cache.match(request, { ignoreSearch: true })) || Response.error();
  }
  if (response.ok) {
    // finish saving before handing the page over, so closing the app can't cut it off
    try { await cache.put(request, response.clone()); } catch {}
  }
  return response;
}
