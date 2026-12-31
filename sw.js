"use strict";
/* Gör att spelet fungerar utan täckning efter första besöket.
   Nätet går först (så att ändringar kommer fram), annars den sparade kopian. */
const CACHE = "skattjakt-1";
const FILES = ["./", "index.html", "style.css", "content.js", "terrain.js", "effects.js", "clues.js", "script.js", "fonts/fredoka.woff2"];

self.addEventListener("install", (event) => {
  self.skipWaiting();
  event.waitUntil(caches.open(CACHE).then(async (cache) => {
    await cache.addAll(FILES);
    // Spara även bilder och ljud från content.js (inte film).
    const text = await (await cache.match("content.js")).text();
    const media = [...text.matchAll(/^\s*[^/\s].*?src:\s*"(media\/[^"]+\.(?:jpe?g|png|webp|gif|svg|mp3|m4a))"/gm)].map((m) => m[1]);
    await Promise.allSettled(media.map((url) => cache.add(url)));
  }));
});

self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()));

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET" || request.headers.has("range") || new URL(request.url).origin !== location.origin) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const network = fetch(request).then((response) => {
      if (response.ok) cache.put(request, response.clone());
      return response;
    });
    network.catch(() => {});
    const saved = await cache.match(request, { ignoreSearch: true });
    if (!saved) return network;
    // Svag täckning: vänta högst tre sekunder.
    const slow = new Promise((resolve) => setTimeout(resolve, 3000, saved));
    return Promise.race([network.then((r) => (r.ok ? r : saved), () => saved), slow]);
  })());
});
