<script lang="ts">
  import { createQuery } from "@tanstack/svelte-query";
  import { api } from "#lib/api.ts";
  import ClockWeekView, { LONG, SHORT } from "#lib/components/modes/ClockWeekView.svelte";
  import { locale } from "#lib/locale.svelte.ts";
  import { parseClockWeek, weekParam } from "#lib/modes.ts";
  import { param, setParams } from "#lib/params.svelte.ts";
  import "#lib/styles/business.css";
  import "#lib/styles/modes.css";
  import Loaded from "#lib/ui/Loaded.svelte";
  import PageHead from "#lib/ui/PageHead.svelte";
  import Updated from "#lib/ui/Updated.svelte";

  /** Against the clock: a week's table (this week's, or any other), each
   * player's best, quickest first, with the prizes of the first three. */
  const { t } = locale;
  const week = $derived(weekParam(param("week")));
  const limit = $derived(param("all") ? LONG : SHORT);
  const q = createQuery(() => {
    const w = week;
    const n = limit;
    return {
      queryKey: ["/time-attack", w, n],
      queryFn: async ({ signal }) =>
        parseClockWeek(await api("/time-attack?" + new URLSearchParams({ limit: String(n), ...(w !== null ? { week: String(w) } : {}) }), { signal })),
      placeholderData: (prev) => prev,
      refetchInterval: 60_000,
    };
  });
</script>

<div class="modes-page">
  <PageHead title={t("Against the clock")} sub={t("Each player's best of the week, quickest first, as the game shows it (banned and deleted players left out)")}>
    {#if q.data}<Updated at={q.dataUpdatedAt} onRefresh={() => void q.refetch()} />{/if}
  </PageHead>
  <Loaded queries={[q]}>
    {#snippet children([w])}
      <ClockWeekView {w} stale={q.isFetching} {limit} onWeek={(n) => void setParams({ week: n, all: null })} onAll={() => void setParams({ all: 1 })} />
    {/snippet}
  </Loaded>
</div>
