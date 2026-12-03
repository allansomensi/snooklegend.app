"use client";

import { CircleHelp, Download, Layers, MonitorSmartphone, Users } from "lucide-react";
import { CHANNELS, Labeled, PLATFORMS, PlatformDonut, channelIcon, platformIcon, usePlatformWords } from "@/admin/components/platform";
import { useLocale } from "@/admin/components/providers/locale";
import { Card, CardHead, DataTable, Empty, Kpi, Segmented, Updated } from "@/admin/components/ui/bits";
import { BarList } from "@/admin/components/ui/charts";
import { Loaded, updatedAt } from "@/admin/components/ui/loaded";
import { useApi, useQueryParams } from "@/admin/lib/hooks";
import type { ChannelId, PlatformAnalytics, PlatformId, PlatformRow } from "@/admin/lib/types";
import { ShareCell, TabHead } from "./parts";
import { WhoPlaysWhere } from "./who-plays";

type Span = "online" | "days_7" | "days_30" | "ever";
const SPANS: Span[] = ["online", "days_7", "days_30", "ever"];

/** Players by what their game runs on (Windows, macOS, Linux, Android) and
 * how it was installed (Microsoft Store, .msi, an archive, Flathub, Google
 * Play…): online now, and the accounts whose game signed in over a span;
 * under them, who plays where (`WhoPlaysWhere`). */
export function PlatformsTab() {
  const { t, tf, fmtNum, fmtPct } = useLocale();
  const words = usePlatformWords();
  const { get, set } = useQueryParams();
  const asked = get("span", "days_30") as Span;
  const span: Span = SPANS.includes(asked) ? asked : "days_30";
  const q = useApi<PlatformAnalytics>("/analytics/platforms", { refetchInterval: 60000 });
  const spanName: Record<Span, string> = { online: t("Online now"), days_7: t("Last 7 days"), days_30: t("Last 30 days"), ever: t("Ever") };
  const spanSub: Record<Span, string> = {
    online: t("Players online now"),
    days_7: t("Accounts whose game signed in during the last 7 days"),
    days_30: t("Accounts whose game signed in during the last 30 days"),
    ever: t("Accounts whose game ever signed in (since version 0.14.0)"),
  };
  return (
    <div className="stack">
      <TabHead title={t("What players play on")} sub={t("The platform the game runs on and where it was installed from")}>
        <Segmented<Span> name={t("Players")} value={span} onChange={(v) => set({ span: v === "days_30" ? null : v })}
          options={SPANS.map((s) => [s, spanName[s]])} />
        {q.data ? <Updated at={updatedAt(q)} onRefresh={() => void q.refetch()} /> : null}
      </TabHead>
      <Loaded queries={[q]}>
        {(d) => {
          const total = d.rows.reduce((a, r) => a + r[span], 0);
          const byPlatform: Partial<Record<PlatformId, number>> = {};
          for (const p of PLATFORMS) byPlatform[p] = d.rows.filter((r) => r.platform === p).reduce((a, r) => a + r[span], 0);
          const byChannel = CHANNELS.map((c) => ({ c, n: d.rows.filter((r) => r.channel === c).reduce((a, r) => a + r[span], 0) }));
          const rows = [...d.rows].filter((r) => r.online || r.days_7 || r.days_30 || r.ever)
            .sort((a, b) => b[span] - a[span] || b.ever - a.ever);
          const max = Math.max(0, ...rows.map((r) => r[span]));
          const share = (n: number) => (total ? fmtPct((n * 100) / total, 1) : "—");
          const known = PLATFORMS.filter((p) => p !== "unknown" && (byPlatform[p] || 0) > 0).sort((a, b) => (byPlatform[b] || 0) - (byPlatform[a] || 0));
          const topPlatform = known[0];
          const topChannel = byChannel.filter((x) => x.c !== "unknown" && x.n > 0).sort((a, b) => b.n - a.n)[0];
          const unknown = byPlatform.unknown || 0;
          const channels = byChannel.filter((x) => x.n > 0).sort((a, b) => Number(a.c === "unknown") - Number(b.c === "unknown") || b.n - a.n);
          const head = (s: Span, label: string) => ({ label, cls: "num" + (s === span ? " geo-on" : "") });
          const cell = (r: PlatformRow, s: Span) => (
            <td className={"num" + (s === span ? " geo-on" : "")}>
              {s === "online" && r.online ? <span className="geo-live">{fmtNum(r.online)}</span> : r[s] ? fmtNum(r[s]) : <span className="faint">0</span>}
            </td>
          );
          return (
            <>
              <div className="kpis cols-4">
                <Kpi label={t("Players")} value={fmtNum(total)} sub={spanSub[span]} icon={Users} tone="info" />
                <Kpi label={t("Most used platform")} icon={topPlatform ? platformIcon(topPlatform) : MonitorSmartphone} tone={topPlatform ? "accent" : ""}
                  value={topPlatform ? words.platform(topPlatform) : "—"}
                  sub={topPlatform ? tf("{share} of them", { share: share(byPlatform[topPlatform] || 0) }) : t("No game has said yet")} />
                <Kpi label={t("Most installed from")} icon={topChannel ? channelIcon(topChannel.c) : Download}
                  value={topChannel ? <span className="ellipsis geo-kpi-text">{words.channel(topChannel.c)}</span> : "—"}
                  sub={topChannel ? tf("{share} of them", { share: share(topChannel.n) }) : t("No game has said yet")} />
                <Kpi label={t("Game too old to say")} value={fmtNum(unknown)} icon={CircleHelp}
                  sub={total ? tf("{share} of them · they show up once they update", { share: share(unknown) }) : t("They show up once they update")} />
              </div>

              <div className="grid-2">
                <Card>
                  <CardHead title={t("By platform")} sub={spanSub[span]} icon={MonitorSmartphone} />
                  <div className="card-body">
                    {total ? <PlatformDonut counts={byPlatform} totalLabel={t("players")} /> : <Empty compact icon={MonitorSmartphone} title={span === "online" ? t("Nobody online") : t("Nobody yet")} />}
                  </div>
                </Card>
                <Card>
                  <CardHead title={t("By way of installing")} sub={spanSub[span]} icon={Download} />
                  <div className="card-body geo-bl">
                    {total ? (
                      <BarList tone="info" format={(v) => fmtNum(v) + " · " + share(v)}
                        rows={channels.map(({ c, n }) => ({
                          key: c, value: n,
                          label: <Labeled icon={channelIcon(c as ChannelId)} title={words.channelHint(c)}><span className="ellipsis">{words.channel(c)}</span></Labeled>,
                        }))} />
                    ) : (
                      <Empty compact icon={Download} title={span === "online" ? t("Nobody online") : t("Nobody yet")} />
                    )}
                  </div>
                </Card>
              </div>

              <Card>
                <CardHead title={t("By platform and way of installing")} sub={tf("Sorted by “{span}” · the share is of that column", { span: spanName[span] })} icon={Layers} />
                {rows.length ? (
                  <DataTable className="geo-plat-table" headers={[
                    t("Platform"), t("Installed from"), { label: t("Share"), text: t("Share"), cls: "geo-share-h" },
                    head("online", t("Online now")), head("days_7", t("7 days")), head("days_30", t("30 days")), head("ever", t("Ever")),
                  ]}>
                    {rows.map((r) => (
                      <tr key={r.platform + "/" + r.channel}>
                        <td><Labeled icon={platformIcon(r.platform)}>{words.platform(r.platform)}</Labeled></td>
                        <td><Labeled icon={channelIcon(r.channel)} title={words.channelHint(r.channel)}>{words.channel(r.channel)}</Labeled></td>
                        <td><ShareCell value={r[span]} max={max} text={share(r[span])} /></td>
                        {cell(r, "online")}
                        {cell(r, "days_7")}
                        {cell(r, "days_30")}
                        {cell(r, "ever")}
                      </tr>
                    ))}
                  </DataTable>
                ) : (
                  <Empty icon={MonitorSmartphone} title={t("Nobody yet")} />
                )}
                <div className="card-foot geo-note">
                  <CircleHelp className="icon" aria-hidden />
                  {t("Older versions of the game don't say what they run on: they count as unknown until the player updates.")}
                </div>
              </Card>
            </>
          );
        }}
      </Loaded>
      <WhoPlaysWhere settled={q.data !== undefined || q.isError} />
    </div>
  );
}
