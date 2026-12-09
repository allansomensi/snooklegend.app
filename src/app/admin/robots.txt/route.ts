// The robots.txt of the portal's own host (admin.…, where /robots.txt is
// served from here, see src/proxy.ts): nothing of it is for crawlers. The
// website's own is src/app/robots.ts.

export const dynamic = "force-static";

export function GET() {
  return new Response("User-agent: *\nDisallow: /\n", { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
