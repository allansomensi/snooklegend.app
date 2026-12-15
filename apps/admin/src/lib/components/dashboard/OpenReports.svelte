<script lang="ts">
  import { CircleCheck } from "@lucide/svelte";
  import { locale } from "#lib/locale.svelte.ts";
  import type { Report } from "#lib/types.ts";
  import Card from "#lib/ui/Card.svelte";
  import CardHead from "#lib/ui/CardHead.svelte";
  import Empty from "#lib/ui/Empty.svelte";
  import TimeAgo from "#lib/ui/TimeAgo.svelte";
  import ReasonBadge from "../ReasonBadge.svelte";

  /** The latest open reports; a click opens the reports about that player. */
  let { reports, total }: { reports: Report[]; total: number } = $props();
  const { t, tf, fmtNum } = locale;
  const latest = $derived([...reports].sort((a, b) => b.created_at - a.created_at).slice(0, 5));
  const all = $derived(Math.max(total, reports.length));
</script>

<Card>
  <CardHead title={t("Open reports")} sub={all > latest.length ? tf("The latest {n} of {total}", { n: latest.length, total: fmtNum(all) }) : undefined}>
    <a class="btn sm ghost" href="/reports">{t("See all")}</a>
  </CardHead>
  {#if latest.length}
    <div class="mini-list">
      {#each latest as r (r.id)}
        <a class="mi click dash-report" href={"/reports?q=" + encodeURIComponent(r.target)}>
          <div class="mi-main">
            <span class="dash-report-top"><b class="ellipsis">{r.target}</b><ReasonBadge reason={r.reason} /></span>
            <span class="mi-sub ellipsis">{tf("by {name}", { name: r.reporter })}</span>
          </div>
          <span class="mi-side"><TimeAgo at={r.created_at} /></span>
        </a>
      {/each}
    </div>
  {:else}
    <Empty compact icon={CircleCheck} title={t("No open reports")} text={t("Nothing waits for the staff.")} />
  {/if}
</Card>
