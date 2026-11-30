"use client";

import {
  CircleHelp, Code, Download, Laptop, Layers, Monitor, Package, Smartphone, Store, Terminal, type LucideIcon,
} from "lucide-react";
import type { ReactNode } from "react";
import type { ChannelId, ClientInfo, PlatformId } from "@/admin/lib/types";
import { useLocale } from "./providers/locale";
import { Badge } from "./ui/bits";

/** The platforms, in the order the portal lists them. */
export const PLATFORMS: PlatformId[] = ["windows", "macos", "linux", "android", "unknown"];

/** The ways a game is installed, in the order the portal lists them. */
export const CHANNELS: ChannelId[] = ["microsoft_store", "msi", "archive", "flatpak", "google_play", "apk", "development", "unknown"];

const PLATFORM_ICON: Record<PlatformId, LucideIcon> = {
  windows: Monitor,
  macos: Laptop,
  linux: Terminal,
  android: Smartphone,
  unknown: CircleHelp,
};

const CHANNEL_ICON: Record<ChannelId, LucideIcon> = {
  microsoft_store: Store,
  msi: Package,
  archive: Download,
  flatpak: Layers,
  google_play: Store,
  apk: Smartphone,
  development: Code,
  unknown: CircleHelp,
};

export function platformIcon(p: PlatformId): LucideIcon {
  return PLATFORM_ICON[p] ?? CircleHelp;
}

export function channelIcon(c: ChannelId): LucideIcon {
  return CHANNEL_ICON[c] ?? CircleHelp;
}

/** A platform's or a channel's name after its icon, on one line. */
export function Labeled({ icon: Icon, children, title }: { icon: LucideIcon; children: ReactNode; title?: string }) {
  return (
    <span className="labeled" title={title}>
      <Icon className="icon" aria-hidden />
      {children}
    </span>
  );
}

/** The names of the platforms and the channels, in the portal's language. */
export function usePlatformWords() {
  const { t } = useLocale();
  const platform = (p: PlatformId) =>
    ({ windows: "Windows", macos: "macOS", linux: "Linux", android: "Android", unknown: t("Unknown") })[p] ?? t("Unknown");
  const channel = (c: ChannelId) =>
    ({
      microsoft_store: "Microsoft Store",
      msi: t("Installer (.msi)"),
      archive: t("Direct download"),
      flatpak: "Flathub",
      google_play: "Google Play",
      apk: t("APK installed by hand"),
      development: t("Development build"),
      unknown: t("Unknown"),
    })[c] ?? t("Unknown");
  /** What a channel is, in a sentence (its hint). */
  const channelHint = (c: ChannelId) =>
    ({
      archive: t("The portable .zip, the .tar.xz or a one-line installer, from the website or GitHub"),
      apk: t("An Android app installed by hand, not from Google Play"),
      development: t("A build of the source code"),
    } as Partial<Record<ChannelId, string>>)[c];
  return { platform, channel, channelHint };
}

/** A game's platform and channel, as a badge (its version and processor
 * on hover). `short`: the platform alone. */
export function PlatformBadge({ client, short = false }: { client?: ClientInfo | null; short?: boolean }) {
  const words = usePlatformWords();
  const c = client ?? { platform: "unknown" as PlatformId, channel: "unknown" as ChannelId };
  const detail = [words.platform(c.platform), words.channel(c.channel), c.version, c.arch].filter(Boolean).join(" · ");
  return (
    <Badge kind={c.platform === "unknown" ? "" : "info"} icon={platformIcon(c.platform)} title={detail}>
      {short || c.channel === "unknown" ? words.platform(c.platform) : `${words.platform(c.platform)} · ${words.channel(c.channel)}`}
    </Badge>
  );
}
