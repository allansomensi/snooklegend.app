import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// The release is read once per build: each test loads the module afresh.
const load = () => import("./release");

const GH_RELEASE = {
  tag_name: "v9.9.9",
  published_at: "2026-12-01T00:00:00Z",
  html_url: "https://example.com/v9.9.9",
  assets: [
    { name: "snook-legend-x86_64-pc-windows-msvc.msi", size: 18_000_000, browser_download_url: "https://example.com/msi" },
    { name: "sha256.sum", size: 300, browser_download_url: "https://example.com/sha256.sum" },
  ],
};
const SUM = "a".repeat(64);

describe("the latest release", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.spyOn(console, "warn").mockImplementation(() => {});
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("is read once per build, with its sizes and checksums", async () => {
    const fetched = vi.fn((url: string) =>
      Promise.resolve(
        url.endsWith("sha256.sum")
          ? new Response(`${SUM}  snook-legend-x86_64-pc-windows-msvc.msi\n`)
          : new Response(JSON.stringify(GH_RELEASE)),
      ),
    );
    vi.stubGlobal("fetch", fetched);
    const { getLatestRelease } = await load();

    const release = await getLatestRelease();
    expect(release.version).toBe("9.9.9");
    expect(release.assets["snook-legend-x86_64-pc-windows-msvc.msi"]).toEqual({ size: 18_000_000, sha256: SUM });
    expect(await getLatestRelease()).toBe(release);
    // The release and its checksums: nothing more, however many pages ask.
    expect(fetched).toHaveBeenCalledTimes(2);
  });

  it("falls back to the release it knows when GitHub doesn't answer, without asking again for every page", async () => {
    const fetched = vi.fn(() => Promise.reject(new Error("no network")));
    vi.stubGlobal("fetch", fetched);
    const { FALLBACK_RELEASE, getLatestRelease } = await load();

    expect(await getLatestRelease()).toBe(FALLBACK_RELEASE);
    expect(await getLatestRelease()).toBe(FALLBACK_RELEASE);
    expect(fetched).toHaveBeenCalledTimes(1);
  });

  it("is written out for people in the page's language", async () => {
    const { FALLBACK_RELEASE, formatSize, releaseView } = await load();
    expect(formatSize(17_915_904, "en")).toBe("17.1 MB");
    expect(formatSize(17_915_904, "pt-BR")).toBe("17,1 MB");
    expect(formatSize(60_576, "en")).toBe("59 KB");
    expect(formatSize(undefined, "en")).toBe("");
    const view = releaseView(FALLBACK_RELEASE, "pt-BR");
    expect(view.version).toBe(FALLBACK_RELEASE.version);
    expect(view.released).toBe("22 de novembro de 2026");
    expect(view.sizes.winMsi).toBe("17,1 MB");
    expect(view.sha256).toEqual({});
  });
});
