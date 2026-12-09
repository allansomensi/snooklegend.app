import { describe, expect, it } from "vitest";
import { isPortalHost, portalHref, portalPath, siteHref } from "./portal";

const HOST = "admin.snooklegend.app";

describe("the portal's addresses", () => {
  it("stay under /admin without a host of its own", () => {
    expect(portalHref("/admin/players?q=ana", "")).toBe("/admin/players?q=ana");
    expect(portalPath("/admin/players/ana", "")).toBe("/admin/players/ana");
    expect(siteHref("/reset-password/", "")).toBe("/reset-password/");
  });

  it("are at the root of its own host", () => {
    expect(portalHref("/admin/players?q=ana", HOST)).toBe("/players?q=ana");
    expect(portalHref("/admin/", HOST)).toBe("/");
    expect(portalHref("/admin", HOST)).toBe("/");
    expect(portalHref("/admin?x=1", HOST)).toBe("/?x=1");
    expect(portalHref("/admin/settings#group-economy", HOST)).toBe("/settings#group-economy");
    // Not portal pages: the icons, the website, anchors.
    expect(portalHref("/admin-icons/icon-192.png", HOST)).toBe("/admin-icons/icon-192.png");
    expect(portalHref("/administration", HOST)).toBe("/administration");
    expect(portalHref("#main", HOST)).toBe("#main");
    expect(siteHref("/reset-password/", HOST)).toBe("https://snooklegend.app/reset-password/");
  });

  it("read back as the code names them, from either form", () => {
    expect(portalPath("/players/ana", HOST)).toBe("/admin/players/ana");
    expect(portalPath("/", HOST)).toBe("/admin/");
    // (A server render may give the path it was rewritten to.)
    expect(portalPath("/admin/players/ana", HOST)).toBe("/admin/players/ana");
    for (const p of ["/admin/players/ana", "/admin/reports", "/admin/"]) {
      expect(portalPath(portalHref(p, HOST), HOST)).toBe(p);
    }
  });

  it("know the portal's host", () => {
    expect(isPortalHost(HOST)).toBe(true);
    expect(isPortalHost("admin.localhost:3000")).toBe(true);
    expect(isPortalHost("snooklegend.app")).toBe(false);
    expect(isPortalHost("www.snooklegend.app")).toBe(false);
  });
});
