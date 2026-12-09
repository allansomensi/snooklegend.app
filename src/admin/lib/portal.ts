import { SITE_URL } from "@/lib/site";

/**
 * Where the staff portal lives.
 *
 * Its pages are under `src/app/admin/`, so the app serves them at `/admin/…`.
 * In production the portal has an address of its own,
 * `NEXT_PUBLIC_ADMIN_HOST` (admin.snooklegend.app): there its pages are at
 * the root (`/players/ana/`), the proxy (src/proxy.ts) serves each from
 * `/admin/…`, and the website has no `/admin`. Unset (developing, previews),
 * the portal stays at `/admin/` on the same site.
 *
 * The code always names a page as `/admin/…`; only the address the browser
 * sees changes: `portalHref` writes it, `portalPath` reads it back.
 */
export const PORTAL_HOST = (process.env.NEXT_PUBLIC_ADMIN_HOST || "").trim().toLowerCase();

/** A page of the website (`/reset-password/`), from the portal: on its own host, at the website's address. */
export function siteHref(path: string, host: string = PORTAL_HOST): string {
  return host ? SITE_URL + path : path;
}

/** A host that is the portal's own (`admin.` and a domain). */
export const isPortalHost = (host: string) => /^admin\.[^:]+/i.test(host);

/** `/admin`, or what follows it in a path that starts with it. */
function underAdmin(path: string): string | null {
  if (path === "/admin") return "";
  return /^\/admin[/?#]/.test(path) ? path.slice("/admin".length) : null;
}

/** The address of a portal page (`/admin/players?q=x`) as the browser uses it. */
export function portalHref(href: string, host: string = PORTAL_HOST): string {
  if (!host) return href;
  const rest = underAdmin(href);
  if (rest === null) return href;
  return rest.startsWith("/") ? rest : "/" + rest;
}

/** The browser's path on the portal's own host (`/players/ana`) as the code names it (`/admin/players/ana`). */
export function portalPath(pathname: string, host: string = PORTAL_HOST): string {
  if (!host || underAdmin(pathname) !== null) return pathname;
  return "/admin" + (pathname === "/" ? "/" : pathname);
}
