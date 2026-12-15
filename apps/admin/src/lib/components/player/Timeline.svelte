<script lang="ts" module>
  import { msg } from "#lib/i18n/index.ts";
  import type { TimelineItem, TimelinePage, TimelineType, UserDetail } from "#lib/types.ts";

  /** The kinds of the timeline, for its filter (several types each). */
  const FILTERS: [string, string, TimelineType[]][] = [
    ["all", msg("All"), []],
    ["matches", msg("Games"), ["match"]],
    ["staff", msg("Staff actions"), ["staff_action"]],
    ["inbox", msg("Notifications"), ["notification"]],
    ["money", msg("Purchases"), ["purchase", "payment"]],
    ["reports", msg("Reports"), ["report_sent", "report_received"]],
    ["profile", msg("Name, country, accounts"), ["profile_change", "linked_account", "account"]],
  ];

  const PAGE = 60;

  /** The local day of a time, as a key. */
  const dayKey = (at: number) => new Date(at * 1000).toDateString();

  /** The entries grouped by day, each day under its date. */
  function byDay(list: TimelineItem[]): { key: string; at: number; items: TimelineItem[] }[] {
    const days: { key: string; at: number; items: TimelineItem[] }[] = [];
    for (const it of list) {
      const key = dayKey(it.at);
      const last = days[days.length - 1];
      if (last && last.key === key) last.items.push(it);
      else days.push({ key, at: it.at, items: [it] });
    }
    return days;
  }
</script>

<script lang="ts">
  import { ListTree } from "@lucide/svelte";
  import { createInfiniteQuery } from "@tanstack/svelte-query";
  import { api, seg } from "#lib/api.ts";
  import { dayLabel } from "#lib/audit.ts";
  import { flatNotification } from "#lib/inbox.ts";
  import { locale } from "#lib/locale.svelte.ts";
  import { param, setParams } from "#lib/params.svelte.ts";
  import { session } from "#lib/session.svelte.ts";
  import { toast } from "#lib/toasts.svelte.ts";
  import Btn from "#lib/ui/Btn.svelte";
  import Card from "#lib/ui/Card.svelte";
  import CardHead from "#lib/ui/CardHead.svelte";
  import Empty from "#lib/ui/Empty.svelte";
  import ErrorPage from "#lib/ui/ErrorPage.svelte";
  import PageLoading from "#lib/ui/PageLoading.svelte";
  import Segmented from "#lib/ui/Segmented.svelte";
  import TimelineEntry from "./TimelineEntry.svelte";

  /** Everything about the player in order, newest first, a page at a time. */
  let { d }: { d: UserDetail } = $props();

  const { t, tn, fmtDateOnly } = locale;
  const name = $derived(d.user.username);
  const kind = $derived(param("kind", "all"));
  const q = createInfiniteQuery(() => {
    const path = "/users/" + seg(name) + "/timeline?";
    return {
      queryKey: ["/timeline", name],
      initialPageParam: null as number | null,
      queryFn: ({ pageParam, signal }) =>
        api<TimelinePage>(path + new URLSearchParams({ limit: String(PAGE), ...(pageParam ? { before: String(pageParam) } : {}) }), { signal }),
      getNextPageParam: (last) => last.next ?? undefined,
    };
  });
  const all = $derived((q.data?.pages.flatMap((p) => p.items) ?? []).map((i) => (i.type === "notification" ? flatNotification(i) : i)));
  const list = $derived.by(() => {
    const types = FILTERS.find((f) => f[0] === kind)?.[2] || [];
    return types.length ? all.filter((i) => types.includes(i.type)) : all;
  });
  const days = $derived(byDay(list));
  const options = $derived(
    FILTERS.map(([id, label, ts]): [string, string, number] => [id, t(label), ts.length ? all.filter((i) => ts.includes(i.type)).length : all.length]),
  );

  async function more() {
    const r = await q.fetchNextPage();
    if (r.isError) toast(r.error instanceof Error ? r.error.message : String(r.error), "error");
  }
</script>

{#if q.isError && !q.data}
  <ErrorPage error={q.error} onRetry={() => void q.refetch()} />
{:else if !q.data}
  <PageLoading />
{:else}
  <Card>
    <CardHead
      title={t("Timeline")}
      icon={ListTree}
      sub={session.isAdmin ? t("Everything about the account, newest first") : t("Everything about the account, newest first (payments: administrators)")}
    />
    <div class="card-body toolbar-in pl-filter">
      <Segmented name={t("Filter")} value={kind} onChange={(v) => void setParams({ kind: v === "all" ? null : v })} {options} />
    </div>
    <div class="card-body">
      {#each days as day, n (day.key + n)}
        <section class="pl-day-group" aria-label={fmtDateOnly(day.at)}>
          <h4 class="pl-day">{dayLabel(day.at)}</h4>
          <ol class="timeline">
            {#each day.items as it, k (it.type + it.at + k)}<TimelineEntry {it} />{/each}
          </ol>
        </section>
      {:else}
        <Empty icon={ListTree} title={t("Nothing of this kind")} text={q.hasNextPage ? t("Load older entries to look further back.") : undefined} />
      {/each}
    </div>
    <div class="pager">
      <span>{tn(all.length, "{n} entry loaded", "{n} entries loaded")}</span>
      {#if q.hasNextPage}
        <Btn label={t("Load older")} kind="sm primary" busy={q.isFetchingNextPage} onclick={() => void more()} />
      {:else}
        <span class="faint">{t("The account's beginning")}</span>
      {/if}
    </div>
  </Card>
{/if}
