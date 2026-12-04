import { afterEach, describe, expect, it, vi } from "vitest";
import { FALLBACK_RELEASE, getLatestRelease } from "./release";

describe("the latest release", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("is asked for again after a failure, and kept once read", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    const release = { tag_name: "v9.9.9", name: "9.9.9", published_at: "2026-01-01T00:00:00Z", html_url: "https://example.com/v9.9.9", assets: [] };
    const fetched = vi
      .fn()
      .mockRejectedValueOnce(new Error("no network"))
      .mockResolvedValue(new Response(JSON.stringify(release)));
    vi.stubGlobal("fetch", fetched);

    expect(await getLatestRelease()).toBe(FALLBACK_RELEASE);
    expect((await getLatestRelease()).version).toBe("9.9.9");
    expect((await getLatestRelease()).version).toBe("9.9.9");
    expect(fetched).toHaveBeenCalledTimes(2);
  });
});
