<script lang="ts">
  import { CircleHelp, Download, Layers, MonitorSmartphone, Users } from "@lucide/svelte";
  import Labeled from "#lib/components/platform/Labeled.svelte";
  import PlatformDonut from "#lib/components/platform/PlatformDonut.svelte";
  import { locale } from "#lib/locale.svelte.ts";
  import { CHANNELS, channelHint, channelIcon, channelName, PLATFORMS, platformIcon, platformName } from "#lib/platform.ts";
  import type { ChannelId, PlatformAnalytics, PlatformId, PlatformRow } from "#lib/types.ts";
  import Card from "#lib/ui/Card.svelte";
  import CardHead from "#lib/ui/CardHead.svelte";
  import BarList from "#lib/ui/charts/BarList.svelte";
  import DataTable from "#lib/ui/DataTable.svelte";
  import Empty from "#lib/ui/Empty.svelte";
  import Kpi from "#lib/ui/Kpi.svelte";
  import type { Span } from "./PlatformsTab.svelte";
  import ShareCell from "./ShareCell.svelte";

  /** The players of a span by platform and by way of installing: the
   * counts, a ring, bars and a table of both. `name` and `sub`: the span's
   * name and what it counts. */
  let { d, span, name, sub }: { d: PlatformAnalytics; span: Span; name: string; sub: string } = $props();

  const { t, tf, fmtNum, fmtPct } = locale;
  const sumOf = (rows: PlatformRow[]) => rows.reduce((a, r) => a + r[span], 0);
  const total = $derived(sumOf(d.rows));
  const byPlatform = $derived(Object.fromEntries(PLATFORMS.map((p) => [p, sumOf(d.rows.filter((r) => r.platform === p))])) as Record<PlatformId, number>);
  const byChannel = $derived(CHANNELS.map((c) => ({ c, n: sumOf(d.rows.filter((r) => r.channel === c)) })));
  const rows = $derived(d.rows.filter((r) => r.online || r.days_7 || r.days_30 || r.ever).sort((a, b) => b[span] - a[span] || b.ever - a.ever));
  const max = $derived(Math.max(0, ...rows.map((r) => r[span])));
  const share = (n: number) => (total ? fmtPct((n * 100) / total, 1) : "—");
  const topPlatform = $derived(PLATFORMS.filter((p) => p !== "unknown" && byPlatform[p] > 0).sort((a, b) => byPlatform[b] - byPlatform[a])[0]);
  const topChannel = $derived(byChannel.filter((x) => x.c !== "unknown" && x.n > 0).sort((a, b) => b.n - a.n)[0]);
  const unknown = $derived(byPlatform.unknown);
  const channels = $derived(byChannel.filter((x) => x.n > 0).sort((a, b) => Number(a.c === "unknown") - Number(b.c === "unknown") || b.n - a.n));
  const head = (s: Span, label: string) => ({ label, cls: "num" + (s === span ? " geo-on" : "") });
</script>

{#snippet topChannelName()}
  {#if topChannel}<span class="ellipsis geo-kpi-text">{channelName(topChannel.c)}</span>{/if}
{/snippet}

{#snippet channelLabel(key: string)}
  {@const c = key as ChannelId}
  <Labeled icon={channelIcon(c)} title={channelHint(c)}><span class="ellipsis">{channelName(c)}</span></Labeled>
{/snippet}

{#snippet cell(r: PlatformRow, s: Span)}
  <td class={["num", s === span && "geo-on"]}>
    {#if s === "online" && r.online}<span class="geo-live">{fmtNum(r.online)}</span>{:else if r[s]}{fmtNum(r[s])}{:else}<span class="faint">0</span>{/if}
  </td>
{/snippet}

<div class="kpis cols-4">
  <Kpi label={t("Players")} value={fmtNum(total)} {sub} icon={Users} tone="info" />
  <Kpi label={t("Most used platform")} icon={topPlatform ? platformIcon(topPlatform) : MonitorSmartphone} tone={topPlatform ? "accent" : ""}
    value={topPlatform ? platformName(topPlatform) : "—"}
    sub={topPlatform ? tf("{share} of them", { share: share(byPlatform[topPlatform]) }) : t("No game has said yet")} />
  <Kpi label={t("Most installed from")} icon={topChannel ? channelIcon(topChannel.c) : Download} value={topChannel ? topChannelName : "—"}
    sub={topChannel ? tf("{share} of them", { share: share(topChannel.n) }) : t("No game has said yet")} />
  <Kpi label={t("Game too old to say")} value={fmtNum(unknown)} icon={CircleHelp}
    sub={total ? tf("{share} of them · they show up once they update", { share: share(unknown) }) : t("They show up once they update")} />
</div>

<div class="grid-2">
  <Card>
    <CardHead title={t("By platform")} {sub} icon={MonitorSmartphone} />
    <div class="card-body">
      {#if total}
        <PlatformDonut counts={byPlatform} totalLabel={t("players")} />
      {:else}
        <Empty compact icon={MonitorSmartphone} title={span === "online" ? t("Nobody online") : t("Nobody yet")} />
      {/if}
    </div>
  </Card>
  <Card>
    <CardHead title={t("By way of installing")} {sub} icon={Download} />
    <div class="card-body geo-bl">
      {#if total}
        <BarList tone="info" format={(v) => fmtNum(v) + " · " + share(v)} rows={channels.map(({ c, n }) => ({ key: c, value: n, label: channelLabel }))} />
      {:else}
        <Empty compact icon={Download} title={span === "online" ? t("Nobody online") : t("Nobody yet")} />
      {/if}
    </div>
  </Card>
</div>

<Card>
  <CardHead title={t("By platform and way of installing")} sub={tf("Sorted by “{span}” · the share is of that column", { span: name })} icon={Layers} />
  {#if rows.length}
    <DataTable class="geo-plat-table" headers={[
      t("Platform"), t("Installed from"), { label: t("Share"), text: t("Share"), cls: "geo-share-h" },
      head("online", t("Online now")), head("days_7", t("7 days")), head("days_30", t("30 days")), head("ever", t("Ever")),
    ]}>
      {#each rows as r (r.platform + "/" + r.channel)}
        <tr>
          <td><Labeled icon={platformIcon(r.platform)}>{platformName(r.platform)}</Labeled></td>
          <td><Labeled icon={channelIcon(r.channel)} title={channelHint(r.channel)}>{channelName(r.channel)}</Labeled></td>
          <td><ShareCell value={r[span]} {max} text={share(r[span])} /></td>
          {@render cell(r, "online")}
          {@render cell(r, "days_7")}
          {@render cell(r, "days_30")}
          {@render cell(r, "ever")}
        </tr>
      {/each}
    </DataTable>
  {:else}
    <Empty icon={MonitorSmartphone} title={t("Nobody yet")} />
  {/if}
  <div class="card-foot geo-note">
    <CircleHelp class="icon" aria-hidden="true" />
    {t("Older versions of the game don't say what they run on: they count as unknown until the player updates.")}
  </div>
</Card>
