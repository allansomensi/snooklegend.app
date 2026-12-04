import { describe, expect, it } from "vitest";
import { NAV_ITEMS, navFor, navItemsFor, safeNext, sectionOf } from "./nav";

describe("the sidebar", () => {
  it("has one shortcut per page, never g itself", () => {
    const keys = NAV_ITEMS.map((n) => n.key);
    expect(new Set(keys).size).toBe(keys.length);
    expect(keys).not.toContain("g");
  });

  it("shows moderators every page but those only administrators use", () => {
    const mod = navItemsFor("moderator").map((n) => n.id);
    expect(mod).toContain("words");
    expect(mod).toContain("calendar");
    expect(mod).toContain("doubles");
    expect(mod).toContain("time-attack");
    expect(mod).not.toContain("gifts");
    expect(mod).not.toContain("exports");
    expect(navItemsFor("admin").map((n) => n.id)).toEqual(NAV_ITEMS.map((n) => n.id));
  });

  it("leaves out a heading with nothing under it", () => {
    for (const role of ["moderator", "admin"] as const) {
      const list = navFor(role);
      list.forEach((n, k) => {
        if (!("id" in n)) expect(list[k + 1] && "id" in list[k + 1]).toBe(true);
      });
    }
  });

  it("knows the section of an address", () => {
    expect(sectionOf("/admin/players/ana/inbox")).toBe("players");
    expect(sectionOf("/admin/matches/9001")).toBe("matches");
    expect(sectionOf("/admin/doubles/120")).toBe("doubles");
    expect(sectionOf("/admin/time-attack")).toBe("time-attack");
    expect(sectionOf("/admin")).toBe("dashboard");
  });
});

describe("where the sign-in page goes next", () => {
  const origin = "https://snooklegend.app";
  const next = (to: string | null) => safeNext(to, origin);

  it("is a page of the portal, with its query and its anchor", () => {
    expect(next("/admin/players/ana?tab=games#notes")).toBe("/admin/players/ana?tab=games#notes");
    expect(next("https://snooklegend.app/admin/reports")).toBe("/admin/reports");
    expect(next("/admin/analytics?tab=active&days=30")).toBe("/admin/analytics?tab=active&days=30");
  });

  it("is the dashboard for anything else", () => {
    const home = "/admin/dashboard";
    for (const to of [
      null,
      "",
      "/",
      "/admin",
      "/admin/login",
      "/admin/login?next=/admin/login",
      "/administrator",
      "https://example.com/admin/players",
      "//example.com/admin/players",
      "/\\example.com/admin/players",
      "/admin/../ranking",
      "/admin/%2e%2e/ranking",
      "/admin//example.com",
      "/admin/\\example.com",
      "javascript:alert(1)",
      "http://[",
    ]) {
      expect(next(to), String(to)).toBe(home);
    }
  });
});
