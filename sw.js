// Paper Pre-Pairs offline helper (service worker).
// The game opens instantly from the copy saved on the phone; when online, it quietly fetches the latest version
// in the background, so a newly uploaded version shows up the next time the app is opened.
// All fonts are built into index.html, so nothing outside this site needs saving.
const CACHE = "pre-pairs-v2";
const APP = ["./", "index.html", "manifest.webmanifest", "icon-192.png", "icon-512.png",
  "icon-maskable-192.png", "icon-maskable-512.png", "apple-touch-icon.png"];

self.addEventListener("install", e=>{
  e.waitUntil((async()=>{
    const cache = await caches.open(CACHE);
    await cache.addAll(APP.map(u=>new Request(u, {cache:"reload"})));
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", e=>{
  e.waitUntil((async()=>{
    for(const k of await caches.keys()) if(k !== CACHE) await caches.delete(k);
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", e=>{
  const req = e.request;
  if(req.method !== "GET") return;
  if(new URL(req.url).origin !== location.origin) return;   // blob: picture/sound files and anything else go straight through
  e.respondWith((async()=>{
    const cache = await caches.open(CACHE);
    // the game page itself: always answer from the saved copy of index.html
    const key = req.mode === "navigate" ? "index.html" : req;
    const saved = await cache.match(key, {ignoreSearch: req.mode === "navigate"});
    const getFresh = ()=>fetch(req.mode === "navigate" ? new Request("index.html", {cache:"no-cache"}) : req)
      .then(res=>{ if(res && res.ok) cache.put(key, res.clone()); return res; })
      .catch(()=>null);
    if(saved){
      e.waitUntil(getFresh());   // refresh the app's own files in the background
      return saved;
    }
    return (await getFresh()) || new Response("Offline", {status:503, statusText:"Offline"});
  })());
});
