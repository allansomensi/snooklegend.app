// The game's latest release, read from GitHub once per build: its version,
// date, the size of every file and their SHA-256 checksums. The download
// links themselves always point at `releases/latest/download/…`, so they
// never go stale between builds; nothing is asked of GitHub in the browser.

import { GITHUB_TOKEN } from "astro:env/server";
import { ASSETS, REPO, type AssetKey } from "./site";

export type AssetInfo = { size: number; sha256?: string };

export type ReleaseInfo = {
  version: string;
  tag: string;
  date: string;
  url: string;
  assets: Record<string, AssetInfo>;
};

/** What the site shows when GitHub can't be reached while building. */
export const FALLBACK_RELEASE: ReleaseInfo = {
  version: "0.10.2",
  tag: "v0.10.2",
  date: "2026-11-22T23:08:49Z",
  url: `https://github.com/${REPO}/releases/tag/v0.10.2`,
  assets: {
    [ASSETS.winMsi]: { size: 17915904 },
    [ASSETS.winZip]: { size: 17508998 },
    [ASSETS.macArm]: { size: 11592176 },
    [ASSETS.macIntel]: { size: 12208840 },
    [ASSETS.linuxX64]: { size: 12347928 },
    [ASSETS.linuxArm]: { size: 11669428 },
    [ASSETS.installSh]: { size: 60576 },
    [ASSETS.installPs1]: { size: 22672 },
    [ASSETS.source]: { size: 38592904 },
  },
};

type GhAsset = { name: string; size: number; browser_download_url: string };
type GhRelease = { tag_name: string; published_at: string; html_url: string; assets: GhAsset[] };

let cached: Promise<ReleaseInfo> | null = null;

/**
 * The latest release, asked for once per build and shared by every page.
 * When GitHub doesn't answer, the build goes on with `FALLBACK_RELEASE`
 * (and doesn't ask again for every page).
 */
export function getLatestRelease(): Promise<ReleaseInfo> {
  cached ??= fetchLatest().catch((err: unknown) => {
    console.warn(`[release] using the fallback release: ${err instanceof Error ? err.message : String(err)}`);
    return FALLBACK_RELEASE;
  });
  return cached;
}

async function fetchLatest(): Promise<ReleaseInfo> {
  const headers: Record<string, string> = {
    Accept: "application/vnd.github+json",
    "User-Agent": "snooklegend.app-build",
  };
  // Optional: a token only avoids GitHub's rate limit.
  if (GITHUB_TOKEN) headers["Authorization"] = `Bearer ${GITHUB_TOKEN}`;

  const url = `https://api.github.com/repos/${REPO}/releases/latest`;
  let res = await fetch(url, { headers, signal: AbortSignal.timeout(15_000) });
  if ((res.status === 401 || res.status === 403) && headers["Authorization"]) {
    // A token that doesn't work here: the release is public, so ask without it.
    delete headers["Authorization"];
    res = await fetch(url, { headers, signal: AbortSignal.timeout(15_000) });
  }
  if (!res.ok) throw new Error(`GitHub answered ${res.status}`);
  const rel = (await res.json()) as GhRelease;

  const assets: Record<string, AssetInfo> = {};
  for (const a of rel.assets) assets[a.name] = { size: a.size };

  // The checksums of every file, to show next to the downloads.
  const sums = rel.assets.find((a) => a.name === ASSETS.checksums);
  if (sums) {
    try {
      const r = await fetch(sums.browser_download_url, { signal: AbortSignal.timeout(8_000) });
      const text = r.ok ? await r.text() : "";
      for (const line of text.split("\n")) {
        const m = /^([a-f0-9]{64})\s+\*?(.+)$/i.exec(line.trim());
        const asset = m?.[2] === undefined ? undefined : assets[m[2]];
        if (m?.[1] && asset) asset.sha256 = m[1].toLowerCase();
      }
    } catch {
      // The checksums are a nicety: the downloads work without them.
    }
  }

  return {
    version: rel.tag_name.replace(/^v/, ""),
    tag: rel.tag_name,
    date: rel.published_at,
    url: rel.html_url,
    assets,
  };
}

/** A file's size for people: "17,1 MB", "59 KB" (empty when unknown). */
export function formatSize(bytes: number | undefined, lang: string): string {
  if (!bytes) return "";
  const mb = bytes / (1024 * 1024);
  if (mb >= 1) return `${mb.toLocaleString(lang, { maximumFractionDigits: 1 })} MB`;
  return `${Math.max(1, Math.round(bytes / 1024)).toLocaleString(lang)} KB`;
}

/** A date for people, in the page's language ("22 de novembro de 2026"). */
export function formatDate(iso: string, lang: string): string {
  return new Intl.DateTimeFormat(lang, { dateStyle: "long", timeZone: "UTC" }).format(new Date(iso));
}

/** What the download buttons and the chooser need of a release, ready to show. */
export type ReleaseView = {
  version: string;
  /** The release date, written out in the page's language. */
  released: string;
  /** Each file's size, written out ("" when unknown). */
  sizes: Record<AssetKey, string>;
  /** Each file's SHA-256 checksum, when the release has them. */
  sha256: Partial<Record<AssetKey, string>>;
};


export function releaseView(release: ReleaseInfo, lang: string): ReleaseView {
  const keys = Object.keys(ASSETS) as AssetKey[];
  const sizes = Object.fromEntries(keys.map((k) => [k, formatSize(release.assets[ASSETS[k]]?.size, lang)])) as Record<AssetKey, string>;
  const sha256: Partial<Record<AssetKey, string>> = {};
  for (const k of keys) {
    const sum = release.assets[ASSETS[k]]?.sha256;
    if (sum) sha256[k] = sum;
  }
  return { version: release.version, released: formatDate(release.date, lang), sizes, sha256 };
}
