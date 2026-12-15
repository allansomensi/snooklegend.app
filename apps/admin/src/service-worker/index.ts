// The portal's service worker (SvelteKit registers it). Deliberately small:
// it makes the portal installable, shows a page of its own when there is no
// connection, and keeps the build's hashed files so the portal opens at once.
// It keeps nothing from the API (another origin, never touched) and no page:
// the portal's one page is always asked of the network, so a new version is
// seen as soon as it is published.
import { version } from "$app/env";
import { asset } from "$app/paths";
import { self } from "$app/service-worker";

const PREFIX = "sl-staff-";
const CACHE = PREFIX + version;
const OFFLINE = asset("offline.html");
const KEPT = [OFFLINE, asset("offline.css"), asset("admin-icons/icon-192.png")];

/** The build's files: named by their content, so a copy never goes stale. */
const isImmutable = (url: URL) => url.pathname.startsWith("/_app/immutable/");

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((c) => c.addAll(KEPT))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith(PREFIX) && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

/** A hashed file: the copy kept, else the network (and keep it). */
async function immutable(req: Request): Promise<Response> {
  const cache = await caches.open(CACHE);
  const hit = await cache.match(req);
  if (hit) return hit;
  const res = await fetch(req);
  if (res.ok) void cache.put(req, res.clone());
  return res;
}

/** A page: always the network; without one, the offline page. */
async function page(req: Request): Promise<Response> {
  try {
    return await fetch(req);
  } catch {
    return (await caches.match(OFFLINE)) ?? Response.error();
  }
}

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  // The API (another origin) and anything else not the portal's own: untouched.
  if (url.origin !== self.location.origin) return;
  if (req.mode === "navigate") event.respondWith(page(req));
  else if (isImmutable(url)) event.respondWith(immutable(req));
});
