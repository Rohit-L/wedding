/*
 * Keeps a copy of the site on a guest's phone, so that it still opens with
 * poor signal or none (by the lake, say). It is registered from root.tsx, in
 * production only.
 *
 * The rule throughout: the network first for anything that can change, the
 * kept copy only when the network doesn't answer. A guest who is online
 * always gets the live site; nothing here can leave them on an old page.
 *
 *   - The home page: fetched as usual, and the answer kept. With no answer,
 *     the page kept from their last visit is shown. Only a signed-in guest's
 *     real page is ever kept (not the redirect to the sign-in page, not an
 *     error).
 *   - Built files under /assets/: their names change whenever their contents
 *     do, so once kept they are served from the copy.
 *   - Fonts, photos and icons: the copy is served at once and refreshed in
 *     the background.
 *   - Everything else (the RSVP, the sign-in page, analytics) is left to the
 *     browser. The RSVP needs the server; the form says so when it can't be
 *     reached (clientAction in routes/home.tsx).
 *
 * To retire this: change VERSION (old copies are then deleted), or replace
 * the file with one that calls `self.registration.unregister()`.
 */
const VERSION = "v1";
const PAGES = `pages-${VERSION}`;
const FILES = `files-${VERSION}`;
/** Built files pile up across deploys; beyond this many, the oldest go. */
const MAX_FILES = 120;

self.addEventListener("install", () => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      for (const name of await caches.keys()) {
        if (name !== PAGES && name !== FILES) await caches.delete(name);
      }
      await self.clients.claim();
    })(),
  );
});

async function keep(cacheName, key, response) {
  try {
    const cache = await caches.open(cacheName);
    await cache.put(key, response);
    if (cacheName !== FILES) return;
    const keys = await cache.keys();
    for (const old of keys.slice(0, Math.max(0, keys.length - MAX_FILES))) {
      await cache.delete(old);
    }
  } catch {
    // No room, or storage is off: the site simply isn't kept.
  }
}

async function homePage(request) {
  try {
    const response = await fetch(request);
    if (response.ok && !response.redirected && response.type === "basic") {
      // Kept under the bare address, whatever #section or ?query came with it.
      keep(PAGES, "/", response.clone());
    }
    return response;
  } catch (error) {
    const kept = await caches.match("/", { cacheName: PAGES });
    if (kept) return kept;
    throw error;
  }
}

async function file(request, unchanging) {
  const kept = await caches.match(request, { cacheName: FILES });
  if (kept && unchanging) return kept;

  const fresh = fetch(request).then((response) => {
    if (response.ok && response.type === "basic") {
      keep(FILES, request, response.clone());
    }
    return response;
  });
  if (!kept) return fresh;
  // Served from the copy; the fresh one replaces it for next time.
  fresh.catch(() => {});
  return kept;
}

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (request.mode === "navigate") {
    if (url.pathname === "/") event.respondWith(homePage(request));
    return;
  }

  const path = url.pathname;
  if (path.startsWith("/assets/")) {
    event.respondWith(file(request, true));
  } else if (
    path.startsWith("/fonts/") ||
    path.startsWith("/images/") ||
    /^\/(icon-[\w-]+\.png|apple-touch-icon\.png|favicon[\w.-]*)$/.test(path)
  ) {
    event.respondWith(file(request, false));
  }
});
