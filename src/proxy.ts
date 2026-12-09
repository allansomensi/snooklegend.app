import { NextResponse, type NextRequest } from "next/server";
import { apiOrigin } from "@/admin/lib/config";
import { PORTAL_HOST, isPortalHost } from "@/admin/lib/portal";

/**
 * The staff portal's pages: a strict Content Security Policy with a fresh
 * nonce for every page. Only the portal's own scripts run (Next.js puts the
 * nonce on them), and the only server it talks to is the game server's API.
 *
 * Where the portal has an address of its own (NEXT_PUBLIC_ADMIN_HOST, see
 * src/admin/lib/portal.ts): there every path is a portal page, served from
 * `/admin/…` (`/players/ana/` is `/admin/players/ana/`; an old `/admin/…`
 * address there leads to its new one), and the website has no `/admin`:
 * nothing there tells the portal exists.
 */
export function proxy(request: NextRequest) {
  const url = request.nextUrl;
  const path = url.pathname;
  const onPortalHost = isPortalHost(request.headers.get("host") || "");
  const underAdmin = path === "/admin" || path.startsWith("/admin/");
  if (PORTAL_HOST && underAdmin) {
    if (!onPortalHost) {
      // The website's page for an address it doesn't have.
      const missing = url.clone();
      missing.pathname = "/_no-admin";
      return NextResponse.rewrite(missing);
    }
    const here = url.clone();
    here.pathname = path.slice("/admin".length) || "/";
    return NextResponse.redirect(here, 308);
  }
  if (onPortalHost && !underAdmin) {
    // The build's files, the icons and the site's own icons are what they are.
    if (/^\/(_next|_vercel|admin-icons)\//.test(path) || /^\/(favicon\.ico|icon\.png|apple-icon\.png)$/.test(path)) {
      return NextResponse.next();
    }
    const inside = url.clone();
    inside.pathname = "/admin" + path;
    return withPolicy(request, (init) => NextResponse.rewrite(inside, init));
  }
  return withPolicy(request, (init) => NextResponse.next(init));
}

/** The portal's Content Security Policy, with a nonce for this page. */
function withPolicy(request: NextRequest, respond: (init: { request: { headers: Headers } }) => NextResponse) {
  const nonce = Buffer.from(crypto.randomUUID()).toString("base64");
  const dev = process.env.NODE_ENV === "development";
  const csp = [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${dev ? " 'unsafe-eval'" : ""}`,
    // React sets sizes (bars, the replay's balls) as style attributes.
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob:",
    "font-src 'self'",
    `connect-src 'self' ${apiOrigin()}${dev ? " ws:" : ""}`,
    // The portal as an app on a phone: its manifest and its service worker, both its own.
    "manifest-src 'self'",
    "worker-src 'self'",
    "object-src 'none'",
    "base-uri 'none'",
    "form-action 'self'",
    "frame-ancestors 'none'",
    ...(dev ? [] : ["upgrade-insecure-requests"]),
  ].join("; ");

  const headers = new Headers(request.headers);
  headers.set("x-nonce", nonce);
  headers.set("Content-Security-Policy", csp);
  const response = respond({ request: { headers } });
  response.headers.set("Content-Security-Policy", csp);
  // Pages hold nothing worth keeping between staff members.
  response.headers.set("Cache-Control", "no-store");
  return response;
}

export const config = {
  matcher: [
    // The staff portal (prefetches too: a request can't opt out of the
    // policy with a header): the website is prerendered and needs none.
    "/admin/:path*",
    // Every path of the portal's own host (admin.…).
    { source: "/:path*", has: [{ type: "host", value: "admin\\..+" }] },
  ],
};
