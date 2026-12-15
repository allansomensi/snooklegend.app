<script lang="ts" module>
  /** How many lines of a week's table are fetched: at first, and when all are asked for. */
  export const SHORT = 100;
  export const LONG = 500;
</script>

<script lang="ts">
  import { CalendarClock, ChevronLeft, ChevronRight, Coins, History, Medal, Timer, Users } from "@lucide/svelte";
  import { locale } from "#lib/locale.svelte.ts";
  import { weekDate, weekOfDate } from "#lib/modes.ts";
  import "#lib/styles/modes.css";
  import type { ClockRow, ClockWeek } from "#lib/types.ts";
  import AlertBox from "#lib/ui/AlertBox.svelte";
  import Badge from "#lib/ui/Badge.svelte";
  import Btn from "#lib/ui/Btn.svelte";
  import Card from "#lib/ui/Card.svelte";
  import CardHead from "#lib/ui/CardHead.svelte";
  import DataTable from "#lib/ui/DataTable.svelte";
  import Empty from "#lib/ui/Empty.svelte";
  import Kpi from "#lib/ui/Kpi.svelte";
  import PersonLink from "#lib/ui/PersonLink.svelte";
  import { playerHref } from "#lib/words.ts";
  import ProfileFlag from "./ProfileFlag.svelte";

  /** A week against the clock: its days and the way to another week, its
   * figures, the first three, and the table. */
  let { w, stale, limit, onWeek, onAll }: {
    w: ClockWeek;
    /** A newer table is being fetched. */
    stale: boolean;
    limit: number;
    /** Shows another week (null: this one). */
    onWeek: (week: number | null) => void;
    /** Shows up to LONG lines of the table. */
    onAll: () => void;
  } = $props();

  const { t, tf, tn, fmtNum, fmtDate, fmtDateOnly, ago } = locale;
  const current = $derived(w.week === w.this_week);
  const future = $derived(w.week > w.this_week);
  const lastDay = $derived(w.ends_at - 86400);
  const podium = $derived(w.board.filter((r) => r.place <= 3).slice(0, 3));
  const go = (n: number) => onWeek(n === w.this_week ? null : n);
  /** The coins a place wins (none past the prizes set). */
  const prize = (place: number) => Math.max(0, w.prizes[place - 1] ?? 0);
</script>

<!-- One of the first three: their place, name, time and prize. -->
{#snippet podiumCard(r: ClockRow)}
  {@const coins = prize(r.place)}
  <div class="card adm-podium-card p{r.place}">
    <span class="place p{r.place}">{r.place}</span>
    <div class="adm-podium-main">
      <span class="who"><PersonLink name={r.username} /><ProfileFlag code={r.country} /></span>
      <span class="adm-podium-at">{fmtDate(r.at)}</span>
    </div>
    <div class="adm-podium-side">
      <span class="clock-time">{r.time}</span>
      {#if coins}<span class="adm-prize"><Coins class="icon" aria-hidden="true" />{tf("{n} coins", { n: fmtNum(coins) })}</span>{/if}
    </div>
  </div>
{/snippet}

<div class="stack">
  <Card class="adm-week">
    <div class="adm-week-bar">
      <div class="adm-week-head">
        <span class="adm-week-icon" aria-hidden="true"><CalendarClock class="icon" /></span>
        <div>
          <b class="adm-week-name">{tf("{from} to {to}", { from: fmtDateOnly(w.starts_at), to: fmtDateOnly(lastDay) })}</b>
          <span class="adm-week-sub">
            {tf("Week {n} · Monday to Sunday, UTC", { n: w.week })}
            {#if current}
              <Badge kind="success dot">{t("This week")}</Badge>
            {:else if future}
              <Badge kind="info">{t("Not started")}</Badge>
            {:else}
              <Badge>{t("A past week")}</Badge>
            {/if}
          </span>
        </div>
      </div>
      <div class="adm-week-nav" role="group" aria-label={t("Week")}>
        <Btn label={t("The week before")} kind="sm" icon={ChevronLeft} iconOnly onclick={() => go(w.week - 1)} />
        <input class="input" type="date" aria-label={t("A day of the week to show")} value={weekDate(w.week)}
          oninput={(e) => {
            const n = weekOfDate(e.currentTarget.value);
            if (n !== null) go(n);
          }} />
        <Btn label={t("The week after")} kind="sm" icon={ChevronRight} iconOnly disabled={w.week >= w.this_week} onclick={() => go(w.week + 1)} />
        {#if !current}<Btn label={t("This week")} kind="sm" onclick={() => onWeek(null)} />{/if}
      </div>
    </div>
  </Card>

  {#if future}<AlertBox tone="info" title={t("This week hasn't started")} text={t("Nobody can have played it yet.")} />{/if}
  {#if !current && !future}
    <AlertBox tone="info" title={t("A past week")}
      text={tf("Its prizes were paid with the settings of its Monday, not those shown here: the coin ledger has them (reference time_attack:{week}:1, :2, :3).", { week: w.week })} />
  {/if}

  <div class="kpis cols-3 adm-kpis3">
    <Kpi label={t("Players")} value={fmtNum(w.players)} sub={current ? tf("ends {when}", { when: ago(w.ends_at) }) : tf("ended {when}", { when: fmtDate(w.ends_at) })}
      icon={Users} tone="success" />
    <Kpi label={t("Quickest")} sub={w.board[0]?.username || t("nobody yet")} icon={Timer} tone="info">
      {#snippet value()}{#if w.board[0]}<span class="clock-time">{w.board[0].time}</span>{:else}—{/if}{/snippet}
    </Kpi>
    <Kpi label={current ? t("Prizes") : t("Prizes set now")} value={w.prizes.some((p) => p > 0) ? w.prizes.map((p) => fmtNum(p)).join(" · ") : t("None")}
      sub={t("coins to the first three, paid on Monday")} icon={Coins} tone="warning" href="/settings#group-economy" />
  </div>

  {#if podium.length}
    <div class="adm-podium" aria-label={t("The first three")}>
      {#each podium as r (r.user_id || r.username)}{@render podiumCard(r)}{/each}
    </div>
  {/if}

  <Card class={{ "loading-soft": stale }}>
    <CardHead title={t("The table")} icon={Medal} sub={tn(w.players, "{n} player", "{n} players")} />
    {#if w.board.length}
      <DataTable lead={2} headers={[{ label: t("Place"), cls: "num" }, t("Player"), { label: t("Best time"), cls: "num" }, t("Set"), { label: t("Prize"), cls: "num" }, ""]}>
        {#each w.board as r (r.user_id || r.username)}
          <tr class={{ "adm-top": r.place <= 3 }}>
            <td class="num"><span class={["place", r.place <= 3 && "p" + r.place]}>{r.place}</span></td>
            <td><span class="who"><PersonLink name={r.username} /><ProfileFlag code={r.country} /></span></td>
            <td class="num"><span class="clock-time">{r.time}</span></td>
            <td class="nowrap">{fmtDate(r.at)}</td>
            <td class="num">
              {#if prize(r.place)}
                <span class="adm-prize"><Coins class="icon" aria-hidden="true" />{fmtNum(prize(r.place))}</span>
              {:else}
                <span class="faint">—</span>
              {/if}
            </td>
            <td class="actions-cell">
              <a class="btn sm ghost" href={playerHref(r.username, "clock")} aria-label={tf("{name}'s attempts", { name: r.username })}>
                <History class="icon" aria-hidden="true" />{t("Attempts")}
              </a>
            </td>
          </tr>
        {/each}
      </DataTable>
      <div class="pager">
        <span>{tf("{n} of {all} shown", { n: fmtNum(w.board.length), all: fmtNum(w.players) })}</span>
        {#if w.players > w.board.length && limit < LONG}<Btn label={tf("Show up to {n}", { n: fmtNum(LONG) })} kind="sm primary" onclick={onAll} />{/if}
      </div>
    {:else}
      <Empty icon={Timer} title={t("Nobody in this week's table")} text={future ? null : t("A time counts once a player clears the table against the clock.")} />
    {/if}
  </Card>
</div>
