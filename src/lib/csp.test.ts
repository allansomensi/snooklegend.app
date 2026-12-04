import { buildCustomRoute } from "next/dist/lib/build-custom-route";
import { afterEach, describe, expect, it, vi } from "vitest";
import nextConfig from "../../next.config";
import { siteCsp } from "./csp";

/** A policy's directives by name. */
function directives(csp: string): Map<string, string[]> {
  return new Map(
    csp.split("; ").map((d) => {
      const [name, ...sources] = d.split(" ");
      return [name, sources];
    }),
  );
}

describe("the website's Content Security Policy", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("runs only the site's scripts and talks only to the site, the game server and GitHub", () => {
    vi.stubEnv("NEXT_PUBLIC_API_URL", "https://api.example.com/");
    vi.stubEnv("NODE_ENV", "production");
    const csp = directives(siteCsp());
    expect(csp.get("default-src")).toEqual(["'self'"]);
    expect(csp.get("script-src")).toEqual(["'self'", "'unsafe-inline'"]);
    expect(csp.get("connect-src")).toEqual(["'self'", "https://api.example.com", "https://api.github.com"]);
    expect(csp.get("object-src")).toEqual(["'none'"]);
    expect(csp.get("frame-ancestors")).toEqual(["'none'"]);
    expect(csp.has("upgrade-insecure-requests")).toBe(true);
  });

  it("is on every page but the staff portal's, which sets its own (src/proxy.ts)", async () => {
    const rules = (await nextConfig.headers?.()) ?? [];
    const withCsp = rules.filter((r) => r.headers.some((h) => h.key === "Content-Security-Policy"));
    expect(withCsp).toHaveLength(1);
    // The pattern as Next.js writes it in the build's routes manifest.
    const matches = new RegExp(buildCustomRoute("header", withCsp[0]).regex);
    for (const path of ["/", "/pt/", "/es/ranking/", "/player/ana/", "/no-such-page/", "/administrator/"]) {
      expect(matches.test(path), path).toBe(true);
    }
    for (const path of ["/admin", "/admin/", "/admin/login/", "/admin/players/ana/moderation/", "/admin/sw.js"]) {
      expect(matches.test(path), path).toBe(false);
    }
  });
});
