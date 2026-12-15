// Only public, parameter-free calculator documents and hashed first-party assets.
const version = new URL(self.location.href).searchParams.get("v");
const cacheName = "basis-static-" + version;
self.addEventListener("install", (event) =>
  event.waitUntil(
    caches
      .open(cacheName)
      .then((c) => c.addAll(["/offline.html", "/icon-192.png"])),
  ),
);
self.addEventListener("activate", (event) =>
  event.waitUntil(
    (async () => {
      await Promise.all(
        (await caches.keys())
          .filter((k) => k.startsWith("basis-static-") && k !== cacheName)
          .map((k) => caches.delete(k)),
      );
      await self.clients.claim();
    })(),
  ),
);
self.addEventListener("message", (event) => {
  if (event.data === "activate") event.waitUntil(self.skipWaiting());
});
// Prime the current public document after client navigation or first install.
self.addEventListener("message", (event) => {
  const data = event.data;
  if (
    data?.type !== "calculator" ||
    !/^\/tools\/[a-z0-9-]+-calculator$/.test(data.path) ||
    !Array.isArray(data.assets)
  )
    return;
  event.waitUntil(
    (async () => {
      const cache = await caches.open(cacheName);
      for (const path of [...data.assets.slice(0, 80), data.path]) {
        if (
          path !== data.path &&
          !/^\/_next\/static\/[a-zA-Z0-9_.%/-]+$/.test(path)
        )
          continue;
        const url = new URL(path, self.location.origin);
        if (
          !url.pathname.startsWith("/_next/static/") &&
          url.pathname !== data.path
        )
          continue;
        if (await cache.match(url.href)) continue;
        try {
          const result = await fetch(url.href, {
            credentials: "omit",
            redirect: "error",
          });
          if (
            result.ok &&
            !/(no-store|private)/i.test(
              result.headers.get("cache-control") || "",
            )
          )
            await cache.put(url.href, result);
        } catch {
          return;
        }
      }
    })(),
  );
});
self.addEventListener("fetch", (event) => {
  const r = event.request,
    url = new URL(r.url);
  if (
    r.method !== "GET" ||
    url.origin !== self.location.origin ||
    url.search ||
    r.headers.has("authorization") ||
    r.headers.has("rsc")
  )
    return;
  const asset =
    url.pathname.startsWith("/_next/static/") || url.pathname === "/land.svg";
  const calculator = /^\/tools\/[a-z0-9-]+-calculator$/.test(url.pathname);
  if (!asset && r.mode !== "navigate") return;
  event.respondWith(
    (async () => {
      const cache = await caches.open(cacheName);
      if (asset) {
        const hit = await cache.match(r);
        if (hit) return hit;
      }
      try {
        const result = await fetch(r);
        if (
          result.ok &&
          !result.redirected &&
          (asset || calculator) &&
          !/(no-store|private)/i.test(result.headers.get("cache-control") || "")
        ) {
          try {
            await cache.put(r, result.clone());
          } catch {
            /* Continue without offline copy when quota is full. */
          }
        }
        return result;
      } catch {
        return (
          (calculator && (await cache.match(r))) ||
          (!asset && (await cache.match("/offline.html"))) ||
          Response.error()
        );
      }
    })(),
  );
});
