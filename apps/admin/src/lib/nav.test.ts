import { describe, expect, it } from "vitest";
import { NAV_ITEMS, navFor, navItemsFor, safeNext, sectionOf, withParams } from "./nav.ts";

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
    expect(sectionOf("/players/ana/inbox")).toBe("players");
    expect(sectionOf("/matches/9001")).toBe("matches");
    expect(sectionOf("/doubles/120")).toBe("doubles");
    expect(sectionOf("/time-attack")).toBe("time-attack");
    expect(sectionOf("/")).toBe("dashboard");
  });
});

describe("where the sign-in page goes next", () => {
  const origin = "https://admin.snooklegend.app";
  const next = (to: string | null) => safeNext(to, origin);

  it("is a page of the portal, with its query and its anchor", () => {
    expect(next("/players/ana?tab=games#notes")).toBe("/players/ana?tab=games#notes");
    expect(next("https://admin.snooklegend.app/reports")).toBe("/reports");
    expect(next("/analytics?tab=active&days=30")).toBe("/analytics?tab=active&days=30");
  });

  it("is the dashboard for anything else", () => {
    const home = "/dashboard";
    for (const to of [
      null,
      "",
      "/",
      "/login",
      "/login?next=/login",
      "https://example.com/players",
      "https://snooklegend.app/players",
      "//example.com/players",
      "/\\example.com/players",
      "/players//example.com",
      "/players/\\example.com",
      "javascript:alert(1)",
      "http://[",
    ]) {
      expect(next(to), String(to)).toBe(home);
    }
  });
});

describe("a page's filters in its address", () => {
  it("change, keep the others and drop the empty ones", () => {
    expect(withParams("?status=open&page=2", { page: 3 })).toBe("status=open&page=3");
    expect(withParams("?status=open&page=2", { page: null, q: "ana" })).toBe("status=open&q=ana");
    expect(withParams("", { status: "", q: undefined })).toBe("");
    expect(withParams("?q=a+b", { tab: "games" })).toBe("q=a+b&tab=games");
  });
});
