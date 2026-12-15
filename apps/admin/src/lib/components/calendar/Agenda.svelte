<script lang="ts">
  import { CalendarRange, TriangleAlert } from "@lucide/svelte";
  import { locale } from "#lib/locale.svelte.ts";
  import { dayStart, itemKey } from "#lib/ops.ts";
  import "#lib/styles/ops.css";
  import type { CalendarItem } from "#lib/types.ts";
  import Card from "#lib/ui/Card.svelte";
  import Empty from "#lib/ui/Empty.svelte";
  import OpsIcon from "#lib/components/schedule/OpsIcon.svelte";
  import { shortDate } from "#lib/components/schedule/schedule.ts";
  import StatusBadge from "#lib/components/schedule/StatusBadge.svelte";
  import { agendaDays, kindOf } from "./calendar.ts";

  /** The next eight weeks as a list, day by day, and what ended in the last day. */
  let { items, clashing, now }: { items: CalendarItem[]; clashing: Set<string>; now: number } = $props();

  const { t, ago, fmtClock, fmtDate, fmtDateOnly } = locale;
  const days = $derived(agendaDays(items, now));
  const todayStart = $derived(dayStart(new Date(now * 1000)));
  const wd = $derived(new Intl.DateTimeFormat(locale.lang, { weekday: "short" }));
  const mo = $derived(new Intl.DateTimeFormat(locale.lang, { month: "short" }));
  const full = $derived(new Intl.DateTimeFormat(locale.lang, { weekday: "long", day: "numeric", month: "long" }));

  /** When a thing is on, in a line: its days (a VIP's item), its hours
   * (within a day), or its start and end. */
  function span(i: CalendarItem): string {
    if (i.kind === "vip_item") return fmtDateOnly(i.starts_at) + " → " + fmtDateOnly(i.ends_at - 1);
    const sameDay = dayStart(new Date(i.starts_at * 1000)) === dayStart(new Date(Math.max(i.starts_at, i.ends_at - 1) * 1000));
    return sameDay ? fmtClock(i.starts_at) + " – " + fmtClock(i.ends_at) : shortDate(i.starts_at) + " → " + shortDate(i.ends_at);
  }
</script>

{#if !days.length}
  <Card><Empty icon={CalendarRange} title={t("Nothing scheduled")} text={t("The next eight weeks are free.")} /></Card>
{:else}
  <Card>
    <div class="ops-agenda">
      {#each days as [k, day] (k)}
        {@const date = new Date(k * 1000)}
        {@const isToday = k === todayStart}
        <section class={["ops-ag-day", isToday && "today"]} aria-label={full.format(date)}>
          <div class="ops-ag-date" aria-hidden="true">
            <b>{date.getDate()}</b>
            <span>{#if isToday}<span class="ops-ag-today">{t("Today")}</span>{:else}{wd.format(date)}{/if}</span>
            <span>{mo.format(date)}</span>
          </div>
          <div class="ops-ag-items">
            {#each day as i (itemKey(i))}
              {@const [label, Icon, cls, href] = kindOf(i.kind)}
              <a {href} class={["ops-ag-item", cls, i.status === "cancelled" && "off"]} title={fmtDate(i.starts_at) + " → " + fmtDate(i.ends_at)}>
                <span class="ops-ag-k" aria-hidden="true"></span>
                <OpsIcon icon={Icon} size="sm" />
                <div class="ops-ag-main">
                  <span class="ops-ag-title">
                    <b>{i.title}</b>
                    <span class="ops-kind-label">{t(label)}</span>
                    {#if clashing.has(itemKey(i))}<span class="badge warning"><TriangleAlert class="icon" aria-hidden="true" />{t("Clash")}</span>{/if}
                  </span>
                  <span class="ops-ag-sub">{span(i)}</span>
                </div>
                <span class="ops-ag-side">
                  <StatusBadge status={i.status} />
                  <span>{ago(i.starts_at > now ? i.starts_at : i.ends_at)}</span>
                </span>
              </a>
            {/each}
          </div>
        </section>
      {/each}
    </div>
    <div class="card-foot ops-ag-foot">
      <span class="hint">{t("The next eight weeks, and what ended in the last day.")}</span>
    </div>
  </Card>
{/if}
