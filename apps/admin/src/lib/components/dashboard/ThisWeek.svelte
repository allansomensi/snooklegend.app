<script lang="ts">
  import { CalendarRange, Gavel, Percent, Trophy, Wrench, type LucideIcon } from "@lucide/svelte";
  import { locale } from "#lib/locale.svelte.ts";
  import { apiQuery } from "#lib/query.svelte.ts";
  import type { CalendarRange as Range } from "#lib/types.ts";
  import Card from "#lib/ui/Card.svelte";
  import CardHead from "#lib/ui/CardHead.svelte";
  import Empty from "#lib/ui/Empty.svelte";

  /** What starts or runs in the next 7 days (the calendar). */
  const KIND_ICON: Record<string, LucideIcon> = { promotion: Percent, auction: Gavel, maintenance: Wrench, tournament: Trophy, weekly_cup: Trophy };

  const { t, tf, fmtDate, ago } = locale;
  const q = apiQuery<Range>(() => "/calendar", () => ({ refetchInterval: 300_000 }));
  const list = $derived.by(() => {
    const d = q.data;
    if (!d) return [];
    return d.items
      .filter((i) => i.status !== "cancelled" && i.status !== "ended" && i.kind !== "vip_item" && i.starts_at < d.now + 7 * 86400)
      .slice(0, 5);
  });
</script>

<Card>
  <CardHead title={t("This week")}><a class="btn sm ghost" href="/calendar">{t("Calendar")}</a></CardHead>
  {#if !q.data}
    <div class="dash-side-loading" aria-busy="true" aria-label={t("Loading…")}><div class="skeleton"></div><div class="skeleton"></div></div>
  {:else if list.length}
    <div class="mini-list">
      {#each list as i (i.kind + i.starts_at + String(i.id))}
        {@const Icon = KIND_ICON[i.kind] ?? CalendarRange}
        {@const running = i.status === "live" || i.status === "started"}
        {@const until = running && i.ends_at ? i.ends_at : 0}
        <div class="mi">
          <span class={["tl-dot", running ? "success" : "info"]}><Icon class="icon" aria-hidden="true" /></span>
          <div class="mi-main">
            <b class="ellipsis">{i.title}</b>
            <span class="mi-sub" title={fmtDate(until || i.starts_at)}>{until ? tf("ends {when}", { when: ago(until) }) : fmtDate(i.starts_at)}</span>
          </div>
          <span class={["mi-side", running && "tone-success"]}>{running ? t("Running") : ago(i.starts_at)}</span>
        </div>
      {/each}
    </div>
  {:else}
    <Empty compact icon={CalendarRange} title={t("Nothing scheduled")} text={t("Events, tournaments, promotions and auctions of the next 7 days show up here.")} />
  {/if}
</Card>
