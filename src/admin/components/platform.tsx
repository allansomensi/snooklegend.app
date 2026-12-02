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
  const { fmtNum, fmtPct, t } = useLocale();
  const words = usePlatformWords();
  const by = platformCounts(counts);
  const parts = PLATFORMS.filter((p) => by[p] > 0).sort((a, b) => Number(a === "unknown") - Number(b === "unknown") || by[b] - by[a]);
  const sum = parts.reduce((a, p) => a + by[p], 0);
  const R = 52;
  const C = 2 * Math.PI * R;
  // Each part's arc: its length and where it starts on the ring.
  const arcs = parts.map((p, k) => ({ p, len: (by[p] / sum) * C, from: (parts.slice(0, k).reduce((a, q) => a + by[q], 0) / sum) * C }));
  return (
    <div className="donut geo-pdonut">
      <svg viewBox="0 0 128 128" role="img" aria-label={parts.map((p) => words.platform(p) + " " + fmtNum(by[p])).join(", ") || t("None")}>
        <circle cx={64} cy={64} r={R} className="donut-track" strokeWidth={14} />
        {arcs.map(({ p, len, from }) => {
          const gap = arcs.length > 1 ? Math.min(2, len / 3) : 0;
          return (
            <circle key={p} cx={64} cy={64} r={R} strokeWidth={14} className={"donut-seg " + PLATFORM_COLOR[p]}
              strokeDasharray={`${Math.max(0, len - gap)} ${C}`} strokeDashoffset={-from} transform="rotate(-90 64 64)" />
          );
        })}
        <text x={64} y={64} textAnchor="middle" className="donut-total">{fmtNum(sum)}</text>
        {totalLabel ? <text x={64} y={80} textAnchor="middle" className="donut-label">{totalLabel}</text> : null}
      </svg>
      <div className="donut-legend">
        {parts.length ? (
          parts.map((p) => (
            <div key={p} className="dl-row">
              <i className={PLATFORM_COLOR[p]} />
              <span className="ellipsis"><Labeled icon={platformIcon(p)}>{words.platform(p)}</Labeled></span>
              <b>{fmtNum(by[p])}</b>
              <span className="faint">{fmtPct((by[p] * 100) / sum)}</span>
            </div>
          ))
        ) : (
          <span className="faint">{t("Nobody yet")}</span>
        )}
      </div>
    </div>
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
