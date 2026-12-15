// The platforms and the ways the game is installed, in words and icons.
import { CircleHelp, Code, Download, Laptop, Layers, Monitor, Package, Smartphone, Store, Terminal, type LucideIcon } from "@lucide/svelte";
import { locale } from "./locale.svelte.ts";
import type { ChannelId, ClientInfo, PlatformId } from "./types.ts";

/** The platforms, in the order the portal lists them. */
export const PLATFORMS: PlatformId[] = ["windows", "macos", "linux", "android", "unknown"];

/** The ways a game is installed, in the order the portal lists them. */
export const CHANNELS: ChannelId[] = ["microsoft_store", "msi", "archive", "flatpak", "google_play", "apk", "development", "unknown"];

const PLATFORM_ICON: Record<PlatformId, LucideIcon> = { windows: Monitor, macos: Laptop, linux: Terminal, android: Smartphone, unknown: CircleHelp };

const CHANNEL_ICON: Record<ChannelId, LucideIcon> = {
  microsoft_store: Store, msi: Package, archive: Download, flatpak: Layers, google_play: Store, apk: Smartphone, development: Code, unknown: CircleHelp,
};

export const platformIcon = (p: PlatformId): LucideIcon => PLATFORM_ICON[p] ?? CircleHelp;
export const channelIcon = (c: ChannelId): LucideIcon => CHANNEL_ICON[c] ?? CircleHelp;

/** A platform's name. */
export function platformName(p: PlatformId): string {
  const names: Record<string, string> = { windows: "Windows", macos: "macOS", linux: "Linux", android: "Android" };
  return names[p] ?? locale.t("Unknown");
}

/** A channel's name. */
export function channelName(c: ChannelId): string {
  const { t } = locale;
  const names: Record<string, string> = {
    microsoft_store: "Microsoft Store",
    msi: t("Installer (.msi)"),
    archive: t("Direct download"),
    flatpak: "Flathub",
    google_play: "Google Play",
    apk: t("APK installed by hand"),
    development: t("Development build"),
  };
  return names[c] ?? t("Unknown");
}

/** What a channel is, in a sentence (its hint). */
export function channelHint(c: ChannelId): string | undefined {
  const { t } = locale;
  const hints: Partial<Record<ChannelId, string>> = {
    archive: t("The portable .zip, the .tar.xz or a one-line installer, from the website or GitHub"),
    apk: t("An Android app installed by hand, not from Google Play"),
    development: t("A build of the source code"),
  };
  return hints[c];
}

/** A game's name: its platform and how it was installed ("Windows ·
 * Microsoft Store"; the platform alone when the game didn't say how). */
export const clientName = (c: ClientInfo) => (c.channel === "unknown" ? platformName(c.platform) : `${platformName(c.platform)} · ${channelName(c.channel)}`);

/** Each platform's colour of the charts' palette (p1…p8, app.css): a
 * platform keeps its colour on every chart, whatever its rank. */
export const PLATFORM_COLOR: Record<PlatformId, string> = { windows: "p3", macos: "p4", linux: "p6", android: "p2", unknown: "p8" };

/** Counts by platform (an API's record) on the portal's platforms: a key
 * the portal doesn't know counts as unknown. */
export function platformCounts(counts?: Partial<Record<string, number>> | null): Record<PlatformId, number> {
  const out: Record<PlatformId, number> = { windows: 0, macos: 0, linux: 0, android: 0, unknown: 0 };
  for (const [k, v] of Object.entries(counts || {})) {
    const p = (PLATFORMS as string[]).includes(k) ? (k as PlatformId) : "unknown";
    out[p] += Number(v) || 0;
  }
  return out;
}
