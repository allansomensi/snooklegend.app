"use client";

import {
  CircleHelp, Code, Download, Laptop, Layers, Monitor, Package, Smartphone, Store, Terminal, type LucideIcon,
} from "lucide-react";
import type { ReactNode } from "react";
import type { ChannelId, ClientInfo, ClientUse, PlatformId } from "@/admin/lib/types";
import { useLocale } from "./providers/locale";
import { Donut } from "./ui/charts";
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

/** Each platform's colour of the charts' palette (p1…p8, globals.css): a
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

/**
 * Players by platform as a ring, each platform in its own colour, the total
 * in the middle, and a legend with each platform's icon, number and share
 * (the platforms with none are left out; "unknown" last).
 */
export function PlatformDonut({ counts, totalLabel }: { counts: Partial<Record<string, number>> | null | undefined; totalLabel?: string }) {
  const { t } = useLocale();
  const words = usePlatformWords();
  const by = platformCounts(counts);
  const parts = PLATFORMS.filter((p) => by[p] > 0).sort((a, b) => Number(a === "unknown") - Number(b === "unknown") || by[b] - by[a]);
  return (
    <Donut className="geo-pdonut" totalLabel={totalLabel} empty={t("Nobody yet")}
      parts={parts.map((p) => ({ key: p, value: by[p], cls: PLATFORM_COLOR[p], label: <Labeled icon={platformIcon(p)}>{words.platform(p)}</Labeled> }))} />
  );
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

/** Platforms as badges, one each, in the order given (nothing for none). */
export function PlatformBadges({ platforms }: { platforms: PlatformId[] }) {
  const words = usePlatformWords();
  return (
    <span className="badges">
      {platforms.map((p) => (
        <Badge key={p} kind={p === "unknown" ? "" : "info"} icon={platformIcon(p)}>{words.platform(p)}</Badge>
      ))}
    </span>
  );
}

/** A game's name: its platform and how it was installed ("Windows ·
 * Microsoft Store"; the platform alone when the game didn't say how). */
export function useClientName() {
  const words = usePlatformWords();
  return (c: ClientInfo) => (c.channel === "unknown" ? words.platform(c.platform) : `${words.platform(c.platform)} · ${words.channel(c.channel)}`);
}

/**
 * Every game an account has signed in with (the latest first), a badge
 * each: the one that signed in last in colour, the others plain. A badge's
 * tip has its version and processor, when it first and last signed in and
 * how many times.
 */
export function ClientBadges({ clients }: { clients: ClientUse[] }) {
  const { t, tf, tn, fmtDate } = useLocale();
  const name = useClientName();
  return (
    <span className="badges">
      {clients.map((c, k) => {
        const tip = [
          [name(c), c.version, c.arch].filter(Boolean).join(" · ") + (k === 0 && clients.length > 1 ? " · " + t("used last") : ""),
          tf("First seen {first} · last seen {last}", { first: fmtDate(c.first_seen), last: fmtDate(c.last_seen) }),
          tn(c.sign_ins, "{n} sign-in", "{n} sign-ins"),
        ].join("\n");
        return (
          <Badge key={c.platform + "/" + c.channel} kind={k === 0 ? "info" : ""} icon={platformIcon(c.platform)} title={tip}>
            {name(c)}
          </Badge>
        );
      })}
    </span>
  );
}
