<script lang="ts">
  import { TriangleAlert } from "@lucide/svelte";
  import { locale } from "#lib/locale.svelte.ts";
  import { dayStart, itemKey, itemsOnDay, weekOrder } from "#lib/ops.ts";
  import "#lib/styles/ops.css";
  import type { CalendarItem } from "#lib/types.ts";
  import { kindOf, LANES, nextDay, weekBars } from "./calendar.ts";

  /** A month's page: its weeks, each thing a bar over its days (on the first
   * lane free), "+n more" where a day has more than the lanes show. */
  let { grid, month, items, clashing, weekStart, onMore }: {
    grid: Date[];
    month: number;
    items: CalendarItem[];
    clashing: Set<string>;
    weekStart: number;
    onMore: () => void;
  } = $props();

  const { t, tf, tn, fmtClock, fmtDate } = locale;
  const today = dayStart(new Date());
  const weekday = $derived.by(() => {
    const f = new Intl.DateTimeFormat(locale.lang, { weekday: "short", timeZone: "UTC" });
    // 1 November 2026 was a Sunday.
    return (d: number) => f.format(new Date(Date.UTC(2026, 10, 1 + d)));
  });
  const dayName = $derived(new Intl.DateTimeFormat(locale.lang, { weekday: "long", day: "numeric", month: "long" }));
  const weeks = $derived(Array.from({ length: grid.length / 7 }, (_, k) => grid.slice(k * 7, k * 7 + 7)));
</script>

<div class="ops-month">
  <div class="ops-month-head" aria-hidden="true">
    {#each weekOrder(weekStart) as d (d)}<div>{weekday(d)}</div>{/each}
  </div>
  {#each weeks as week (week[0].toISOString())}
    {@const bars = weekBars(items, week)}
    {@const lanes = Math.min(LANES, Math.max(0, ...bars.map((x) => x.lane + 1)))}
    <div class="ops-week" style:--lanes={Math.max(1, lanes)}>
      {#each week as d, k (k)}
        {@const isToday = dayStart(d) === today}
        {@const wd = d.getDay()}
        <div class={["ops-day", d.getMonth() !== month && "out", isToday && "today", (wd === 0 || wd === 6) && "weekend"]} style:grid-column={k + 1}>
          <span class="ops-date" aria-hidden="true">{d.getDate()}</span>
          <span class="sr-only">{dayName.format(d) + (isToday ? " · " + t("Today") : "") + " · " + tn(itemsOnDay(items, d).length, "{n} thing", "{n} things")}</span>
        </div>
      {/each}
      {#each bars.filter((x) => x.lane < LANES) as { i, a, b, lane } (itemKey(i))}
        {@const [label, Icon, cls, href] = kindOf(i.kind)}
        {@const clash = clashing.has(itemKey(i))}
        {@const startsHere = i.starts_at >= dayStart(week[a])}
        {@const endsHere = i.ends_at <= dayStart(nextDay(week[b]))}
        <a {href} title={[t(label), i.title, fmtDate(i.starts_at) + " → " + fmtDate(i.ends_at), clash ? t("Clashes with something else") : ""].filter(Boolean).join("\n")}
          class={["ops-bar-item", cls, !startsHere && "cont-l", !endsHere && "cont-r", i.status === "cancelled" && "off", clash && "clash", (i.status === "live" || i.status === "started") && "live"]}
          style:grid-column="{a + 1} / {b + 2}" style:grid-row={lane + 2}>
          {#if clash}<TriangleAlert class="icon" aria-hidden="true" />{:else}<Icon class="icon" aria-hidden="true" />{/if}
          {#if startsHere && i.kind !== "vip_item"}<span class="ops-bar-time">{fmtClock(i.starts_at)}</span>{/if}
          <span class="ellipsis">{i.title}</span>
        </a>
      {/each}
      {#each week as d, k (k)}
        {@const hiddenHere = bars.filter((x) => x.lane >= LANES && x.a <= k && x.b >= k)}
        {#if hiddenHere.length}
          <button type="button" class="ops-more" style:grid-column={k + 1} style:grid-row={LANES + 2} onclick={onMore}
            title={hiddenHere.map((x) => x.i.title).join("\n")} aria-label={tf("{n} more on {day}: see the agenda", { n: hiddenHere.length, day: dayName.format(d) })}>
            {tn(hiddenHere.length, "+{n} more", "+{n} more")}
          </button>
        {/if}
      {/each}
    </div>
  {/each}
</div>
