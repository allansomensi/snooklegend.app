<script lang="ts">
  import { CircleCheck, CircleSlash, Timer, Trophy, Undo2 } from "@lucide/svelte";
  import { createQuery, keepPreviousData } from "@tanstack/svelte-query";
  import { api, seg } from "#lib/api.ts";
  import { modeActions } from "#lib/components/modes/actions.svelte.ts";
  import { locale } from "#lib/locale.svelte.ts";
  import { attemptStats, attemptStatus, clockTime, parseClockAttempts, type AttemptStatus } from "#lib/modes.ts";
  import { session } from "#lib/session.svelte.ts";
  import "#lib/styles/business.css";
  import "#lib/styles/modes.css";
  import type { ClockAttempt, UserDetail } from "#lib/types.ts";
  import Badge from "#lib/ui/Badge.svelte";
  import Btn from "#lib/ui/Btn.svelte";
  import Card from "#lib/ui/Card.svelte";
  import CardHead from "#lib/ui/CardHead.svelte";
  import DataTable from "#lib/ui/DataTable.svelte";
  import Empty from "#lib/ui/Empty.svelte";
  import Kpi from "#lib/ui/Kpi.svelte";
  import Loaded from "#lib/ui/Loaded.svelte";

  /** A player's attempts against the clock: this week's best and place, and
   * every attempt (time, strokes, fouls, week, taken off or not). */
  let { d }: { d: UserDetail } = $props();

  const SHORT = 100;
  const LONG = 500;

  const { t, tf, tn, fmtNum, fmtDate } = locale;
  const actions = modeActions();
  const name = $derived(d.user.username);
  let limit = $state(SHORT);
  const q = createQuery(() => {
    const path = "/users/" + seg(name) + "/time-attack?limit=" + limit;
    return {
      queryKey: ["/users/" + name + "/time-attack", limit],
      queryFn: async ({ signal }) => parseClockAttempts(await api(path, { signal })),
      placeholderData: keepPreviousData,
    };
  });
</script>

{#snippet statusBadge(a: ClockAttempt, status: AttemptStatus)}
  {#if status === "counted"}
    <Badge kind="success" icon={CircleCheck}>{t("Counted")}</Badge>
  {:else if status === "removed"}
    <Badge kind="danger" icon={Undo2} title={fmtDate(a.removed_at)}>{t("Taken off")}</Badge>
  {:else if status === "unsent"}
    <Badge icon={CircleSlash}>{t("Never sent")}</Badge>
  {:else if status === "failed"}
    <Badge kind="warning" icon={CircleSlash}>{t("Not cleared")}</Badge>
  {:else}
    <Badge>{t("Not counted")}</Badge>
  {/if}
{/snippet}

{#snippet attemptTable(list: ClockAttempt[])}
  <DataTable
    lead={2}
    headers={[t("Started"), { label: t("Time on the clock"), cls: "num" }, { label: t("Strokes"), cls: "num" }, { label: t("Fouls"), cls: "num" }, t("Week"), t("Status"), ""]}
  >
    {#each list as a (a.id)}
      {@const status = attemptStatus(a)}
      <tr class={{ "attempt-removed": status === "removed" }}>
        <td class="nowrap">{fmtDate(a.started_ms / 1000)}</td>
        <td class="num">{#if a.time}<span class="clock-time">{a.time}</span>{:else}<span class="faint">—</span>{/if}</td>
        <td class="num">{a.shots !== null ? fmtNum(a.shots) : "—"}</td>
        <td class="num">
          {#if a.fouls === null}—{:else if a.fouls}<span title={t("10 seconds added for each")}>{fmtNum(a.fouls)}</span>{:else}0{/if}
        </td>
        <td class="nowrap">
          {#if a.week !== null}<a href={"/time-attack?week=" + a.week}>{tf("Week {n}", { n: a.week })}</a>{:else}<span class="faint">—</span>{/if}
        </td>
        <td>
          {@render statusBadge(a, status)}
          {#if status === "removed" && a.removed_reason}<div class="removed-why">{a.removed_reason}</div>{/if}
        </td>
        <td class="actions-cell">
          {#if session.isAdmin && a.counted}
            <Btn label={t("Take off the ranking")} kind="sm ghost" icon={Undo2} iconOnly onclick={() => actions.removeAttempt(a)} />
          {/if}
        </td>
      </tr>
    {/each}
  </DataTable>
{/snippet}

<Loaded queries={[q]}>
  {#snippet children([a])}
    {@const list = a.attempts}
    {@const best = a.this_week}
    {@const s = attemptStats(list)}
    {#snippet weekBest()}
      {#if best.best_ms !== null}<span class="clock-time">{clockTime(best.best_ms)}</span>{:else}—{/if}
    {/snippet}
    <div class="stack modes-page">
      <div class="kpis cols-4">
        <Kpi label={t("This week")} value={weekBest} sub={best.place ? tf("place {n} in the table", { n: fmtNum(best.place) }) : t("not in this week's table")}
          icon={Trophy} tone="success" href="/time-attack" />
        <Kpi label={t("Attempts")} value={fmtNum(s.attempts)} sub={tn(s.cleared, "{n} cleared", "{n} cleared")} icon={Timer} tone="info" />
        <Kpi label={t("In a ranking")} value={fmtNum(s.counted)} sub={s.best !== null ? tf("quickest {time}", { time: clockTime(s.best) }) : undefined} icon={CircleCheck} />
        <Kpi label={t("Taken off")} value={fmtNum(s.removed)} sub={t("by the staff")} icon={Undo2} tone={s.removed ? "danger" : ""} />
      </div>
      <Card class={{ "loading-soft": q.isFetching }}>
        <CardHead title={t("Attempts against the clock")} sub={tn(list.length, "{n} attempt, newest first", "{n} attempts, newest first")} icon={Timer} />
        {#if list.length}
          {@render attemptTable(list)}
          {#if list.length >= limit && limit < LONG}
            <div class="pager">
              <span></span>
              <Btn label={tf("Show up to {n}", { n: fmtNum(LONG) })} kind="sm primary" onclick={() => (limit = LONG)} />
            </div>
          {/if}
        {:else}
          <Empty icon={Timer} title={t("No attempt against the clock yet")} text={t("Their attempts show up here, with the time, the strokes and the fouls.")} />
        {/if}
      </Card>
    </div>
  {/snippet}
</Loaded>
