<script lang="ts">
  import { ChevronLeft, ChevronRight } from "@lucide/svelte";
  import { MediaQuery } from "svelte/reactivity";
  import Agenda from "#lib/components/calendar/Agenda.svelte";
  import { ALL, KINDS, monthKey } from "#lib/components/calendar/calendar.ts";
  import Clashes from "#lib/components/calendar/Clashes.svelte";
  import MonthView from "#lib/components/calendar/MonthView.svelte";
  import { locale } from "#lib/locale.svelte.ts";
  import { clashes, dayStart, itemKey, monthGrid, weekStartOf } from "#lib/ops.ts";
  import { param, PHONE, setParams } from "#lib/params.svelte.ts";
  import { apiQuery } from "#lib/query.svelte.ts";
  import "#lib/styles/ops.css";
  import type { CalendarKind, CalendarRange } from "#lib/types.ts";
  import Btn from "#lib/ui/Btn.svelte";
  import Card from "#lib/ui/Card.svelte";
  import Loaded from "#lib/ui/Loaded.svelte";
  import PageHead from "#lib/ui/PageHead.svelte";
  import Segmented from "#lib/ui/Segmented.svelte";
  import Updated from "#lib/ui/Updated.svelte";
  import { updatedAt } from "#lib/updated.ts";

  /** Everything scheduled in one place: events, tournaments, the weekly cup,
   * promotions, maintenance, auctions and VIP's items, by month or as a list,
   * with what clashes. */
  const { t } = locale;
  const phone = new MediaQuery(PHONE);
  const today = new Date();
  // A month's grid is small on a phone: the list first there.
  const usual = $derived(phone.current ? "agenda" : "month");
  const view = $derived(param("view", usual));
  const picked = $derived(param("month").match(/^(\d{4})-(\d{2})$/));
  const year = $derived(picked ? Number(picked[1]) : today.getFullYear());
  const month = $derived(picked ? Number(picked[2]) - 1 : today.getMonth());
  const hidden = $derived(new Set(param("hide").split(",").filter(Boolean)));
  const weekStart = $derived(weekStartOf(locale.lang));
  const grid = $derived(monthGrid(year, month, weekStart));
  // The month's page, or the agenda's 8 weeks from a day ago.
  const from = $derived(view === "agenda" ? dayStart(today) - 86400 : dayStart(grid[0]));
  const to = $derived(view === "agenda" ? from + 57 * 86400 : dayStart(grid[grid.length - 1]) + 86400);
  const q = apiQuery<CalendarRange>(() => `/calendar?from=${from}&to=${to}`, () => ({ refetchInterval: 60_000, placeholderData: (p) => p }));

  const title = $derived.by(() => {
    const s = new Intl.DateTimeFormat(locale.lang, { month: "long", year: "numeric" }).format(new Date(year, month, 1));
    return s.charAt(0).toUpperCase() + s.slice(1);
  });
  const thisMonth = $derived(year === today.getFullYear() && month === today.getMonth());
  const counts = $derived(new Map(ALL.map((k) => [k, (q.data?.items ?? []).filter((i) => i.kind === k).length])));
  const items = $derived((q.data?.items ?? []).filter((i) => !hidden.has(i.kind)));
  const found = $derived(clashes(items));
  const clashing = $derived(new Set(found.flatMap((c) => [itemKey(c.a), itemKey(c.b)])));

  /** To the month `n` months away (this month: no month in the address). */
  function shift(n: number) {
    const key = monthKey(new Date(year, month + n, 1));
    void setParams({ month: key === monthKey(today) ? null : key });
  }

  /** Shows or hides a kind. */
  function toggle(k: CalendarKind) {
    const next = hidden.has(k) ? [...hidden].filter((x) => x !== k) : [...hidden, k];
    void setParams({ hide: next.join(",") });
  }
</script>

<div>
  <PageHead title={t("Calendar")} sub={t("Everything scheduled, to avoid clashes")}>
    <Updated at={updatedAt(q)} onRefresh={() => void q.refetch()} />
    <Segmented name={t("View")} value={view} onChange={(v) => void setParams({ view: v === usual ? null : v })}
      options={[["month", t("Month")], ["agenda", t("Agenda")]]} />
  </PageHead>
  <div class="ops-kinds ops-lead" role="group" aria-label={t("Show")}>
    {#each ALL as k (k)}
      {@const [label, , cls] = KINDS[k]}
      {@const on = !hidden.has(k)}
      {@const n = counts.get(k) || 0}
      <button type="button" role="checkbox" aria-checked={on} class={["ops-kind", cls, on && "on"]}
        title={on ? t("Shown: click to hide") : t("Hidden: click to show")} onclick={() => toggle(k)}>
        <i class="ops-swatch" aria-hidden="true"></i>
        {t(label)}
        {#if n}<span class="ops-kind-n">{n}</span>{/if}
      </button>
    {/each}
  </div>
  <Loaded queries={[q]}>
    {#snippet children([d])}
      <div class="stack">
        {#if found.length}<Clashes list={found} />{/if}
        {#if view === "agenda"}
          <Agenda {items} {clashing} now={d.now} />
        {:else}
          <Card>
            <div class="ops-cal-bar-tools">
              <div class="ops-cal-nav">
                <Btn label={t("Previous month")} kind="sm" icon={ChevronLeft} iconOnly onclick={() => shift(-1)} />
                <h2 aria-live="polite">{title}</h2>
                <Btn label={t("Next month")} kind="sm" icon={ChevronRight} iconOnly onclick={() => shift(1)} />
                <Btn label={t("Today")} kind="sm" disabled={thisMonth} onclick={() => void setParams({ month: null })} />
              </div>
              <div class="ops-cal-note" aria-hidden="true">
                <span><i class="ops-today-dot">{today.getDate()}</i>{t("Today")}</span>
                <span><i class="ops-live-key"></i>{t("Running now")}</span>
                <span><i class="ops-clash-key"></i>{t("Clash")}</span>
                <span class="ops-off-key">{t("Called off")}</span>
              </div>
            </div>
            <MonthView {grid} {month} {items} {clashing} {weekStart} onMore={() => void setParams({ view: "agenda" })} />
          </Card>
        {/if}
      </div>
    {/snippet}
  </Loaded>
</div>
