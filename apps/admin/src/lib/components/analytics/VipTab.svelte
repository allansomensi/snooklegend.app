<script lang="ts">
  import { Star, TrendingDown, TrendingUp, UserPlus, Wallet } from "@lucide/svelte";
  import { locale } from "#lib/locale.svelte.ts";
  import { apiQuery } from "#lib/query.svelte.ts";
  import type { VipAnalytics, VipSource } from "#lib/types.ts";
  import Badge from "#lib/ui/Badge.svelte";
  import Card from "#lib/ui/Card.svelte";
  import CardHead from "#lib/ui/CardHead.svelte";
  import Donut from "#lib/ui/charts/Donut.svelte";
  import Country from "#lib/ui/Country.svelte";
  import DataTable from "#lib/ui/DataTable.svelte";
  import Empty from "#lib/ui/Empty.svelte";
  import Kpi from "#lib/ui/Kpi.svelte";
  import Loaded from "#lib/ui/Loaded.svelte";
  import PersonLink from "#lib/ui/PersonLink.svelte";
  import TimeAgo from "#lib/ui/TimeAgo.svelte";
  import Updated from "#lib/ui/Updated.svelte";
  import { updatedAt } from "#lib/updated.ts";
  import TabHead from "./TabHead.svelte";
  import { viaName } from "./words.ts";

  /** VIP members (administrators): who is VIP now, how they pay and who
   * lapsed. */
  const { t, tf, fmtNum, fmtDateOnly } = locale;
  const q = apiQuery<VipAnalytics>(() => "/analytics/vip");

  const sourcesOf = (d: VipAnalytics) =>
    (Object.entries(d.by_source) as [VipSource, number][]).filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]);
</script>

{#snippet updated()}<Updated at={updatedAt(q)} onRefresh={() => void q.refetch()} />{/snippet}

<div class="stack">
  <TabHead title={t("VIP members")} sub={t("Who is VIP now, how they pay and who lapsed")} children={q.data ? updated : undefined} />
  <Loaded queries={[q]}>
    {#snippet children([d])}
      {@const sources = sourcesOf(d)}
      <div class="kpis cols-4">
        <Kpi label={t("VIP now")} value={fmtNum(d.active)} icon={Star} tone="accent"
          sub={tf("{n} with a subscription", { n: fmtNum(d.members.filter((m) => m.subscriber).length) })} />
        <Kpi label={t("Renewed this month")} value={fmtNum(d.renewed_this_month)} icon={TrendingUp} tone="info" />
        <Kpi label={t("New this month")} value={fmtNum(d.new_this_month)} icon={UserPlus} tone="success" />
        <Kpi label={t("Lapsed in 90 days")} value={fmtNum(d.lapsed_90d)} sub={t("a cancelled subscription shows once its month ends")} icon={TrendingDown}
          tone={d.lapsed_90d ? "danger" : ""} />
      </div>
      <Card>
        <CardHead title={t("Members")} sub={t("VIP now, the period ending soonest first")} icon={Star} />
        {#if d.members.length}
          <DataTable headers={[t("Player"), t("Profile country"), t("How"), t("Since"), t("Last payment"), t("Period ends"), { label: t("Months"), cls: "num" }]}>
            {#each [...d.members].sort((a, b) => a.until - b.until) as m (m.username)}
              <tr>
                <td><span class="person-name"><PersonLink name={m.username} />{#if m.subscriber}<Badge kind="success">{t("Subscriber")}</Badge>{/if}</span></td>
                <td>{#if m.country}<Country code={m.country} />{:else}<span class="faint">{t("Not given")}</span>{/if}</td>
                <td class="nowrap">{viaName(m.source)}</td>
                <td class="nowrap">{#if m.since}{fmtDateOnly(m.since)}{:else}<span class="faint">—</span>{/if}</td>
                <td class="nowrap">{#if m.last_payment}{fmtDateOnly(m.last_payment)}{:else}<span class="faint">—</span>{/if}</td>
                <td class="nowrap">
                  <div class="geo-when">
                    <span>{fmtDateOnly(m.until)}</span>
                    <span class="faint"><TimeAgo at={m.until} /></span>
                  </div>
                </td>
                <td class="num">{fmtNum(m.months)}</td>
              </tr>
            {/each}
          </DataTable>
        {:else}
          <Empty icon={Star} title={t("No VIP member now")} />
        {/if}
      </Card>
      <div class="grid-2">
        <Card>
          <CardHead title={t("How they pay")} sub={t("VIP members now")} icon={Wallet} />
          <div class="card-body">
            {#if sources.length}
              <Donut parts={sources.map(([k, v]) => ({ key: k, label: viaName(k), value: v }))} totalLabel={t("members")} />
            {:else}
              <Empty compact icon={Wallet} title={t("No VIP member now")} />
            {/if}
          </div>
        </Card>
        <Card>
          <CardHead title={t("Lapsed")} sub={t("In the last 90 days")} icon={TrendingDown} />
          {#if d.lapsed.length}
            <div class="mini-list">
              {#each d.lapsed as m (m.username)}
                <div class="mi">
                  <div class="mi-main"><PersonLink name={m.username} /><span class="mi-sub">{viaName(m.source)} · {fmtNum(m.months)} {t("Months").toLowerCase()}</span></div>
                  <span class="mi-side"><TimeAgo at={m.ended_at} /></span>
                </div>
              {/each}
            </div>
          {:else}
            <Empty compact icon={Star} title={t("Nobody lapsed")} text={t("Members whose period ended in the last 90 days show up here.")} />
          {/if}
        </Card>
      </div>
    {/snippet}
  </Loaded>
</div>
