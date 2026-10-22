/* Generated into out/sw.js after the static export. Never served in development. */
const CACHE = "__CACHE_NAME__";
const PRECACHE = /* __PRECACHE__ */ [];

self.addEventListener("install", (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    try {
      await cache.addAll(PRECACHE.map((url) => new Request(url, { cache: "reload" })));
    } catch (error) {
      await caches.delete(CACHE);
      throw error;
    }
    // An update waits until the user chooses to reload, or all old tabs close.
  })());
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) {
      if (key.startsWith("tuneandslam-") && key !== CACHE) await caches.delete(key);
    }
    await self.clients.claim();
  })());
});

self.addEventListener("message", (event) => {
  if (event.data?.type === "ACTIVATE_UPDATE") event.waitUntil(self.skipWaiting());
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== self.location.origin) return;
  // Never cache authentication, account data or OAuth navigation/failures.
  if (url.pathname === "/api" || url.pathname.startsWith("/api/")) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    // Full-document navigation ignores query strings. Asset/RSC requests retain them.
    let path = url.pathname;
    if (request.mode === "navigate") {
      if (path.endsWith("/index.html")) path = path.slice(0, -"index.html".length);
      else if (!path.endsWith("/") && !path.split("/").at(-1).includes(".")) path += "/";
    }
    const key = request.mode === "navigate" ? path : url.pathname + url.search;
    const cached = await cache.match(key);
    if (cached) return cached;
    try { return await fetch(request); }
    catch {
      if (request.mode === "navigate") {
        const fallback = await cache.match("/offline/");
        if (fallback) return fallback;
      }
      return new Response("Unavailable offline", { status: 503, headers: { "Content-Type": "text/plain" } });
    }
  })());
});
