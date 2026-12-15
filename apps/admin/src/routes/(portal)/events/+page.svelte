<script lang="ts">
  import { CalendarClock, CalendarDays, CalendarPlus, Coins, History, Star, Trophy, Zap } from "@lucide/svelte";
  import EventCard from "#lib/components/events/EventCard.svelte";
  import EventDialog from "#lib/components/events/EventDialog.svelte";
  import EmptyCard from "#lib/components/schedule/EmptyCard.svelte";
  import PastTable from "#lib/components/schedule/PastTable.svelte";
  import type { PastRow } from "#lib/components/schedule/schedule.ts";
  import Section from "#lib/components/schedule/Section.svelte";
  import { dialogs } from "#lib/dialogs.svelte.ts";
  import { eventKind, eventWhat } from "#lib/events.ts";
  import { locale } from "#lib/locale.svelte.ts";
  import { apiQuery } from "#lib/query.svelte.ts";
  import { session } from "#lib/session.svelte.ts";
  import "#lib/styles/ops.css";
  import type { EventLimits, GameEvent } from "#lib/types.ts";
  import AlertBox from "#lib/ui/AlertBox.svelte";
  import Btn from "#lib/ui/Btn.svelte";
  import Kpi from "#lib/ui/Kpi.svelte";
  import Loaded from "#lib/ui/Loaded.svelte";
  import PageHead from "#lib/ui/PageHead.svelte";
  import Updated from "#lib/ui/Updated.svelte";
  import { updatedAt } from "#lib/updated.ts";

  /** The game's events: boosts to experience or coins from games, and
   * themed tournaments; running, coming up, and past. */
  const { t, tf, fmtNum, ago } = locale;
  const q = apiQuery<{ now: number; events: GameEvent[]; limits: EventLimits }>(() => "/events", () => ({ refetchInterval: 30_000 }));

  const events = $derived(q.data?.events ?? []);
  const live = $derived(events.filter((e) => e.status === "live").sort((a, b) => a.ends_at - b.ends_at));
  const next = $derived(events.filter((e) => e.status === "scheduled").sort((a, b) => a.starts_at - b.starts_at));
  const past = $derived(
    events
      .filter((e) => e.status === "ended" || e.status === "cancelled")
      .slice(0, 20)
      .map((e): PastRow => {
        const [, icon, tone] = eventKind(e.kind);
        return {
          key: e.id, icon, tone, title: e.title, what: eventWhat({ ...e, item_prize: "" }),
          starts: e.starts_at, ends: e.ends_at, status: e.status, cancelledAt: e.cancelled_at, by: e.created_by,
        };
      }),
  );
  /** The multiplier of the largest boost of a kind running now (1: none). */
  const boostNow = (kind: string) => Math.max(1, ...live.filter((e) => e.kind === kind).map((e) => e.multiplier));
  const xp = $derived(boostNow("xp"));
  const coins = $derived(boostNow("coins"));

  function schedule() {
    if (q.data) dialogs.open(EventDialog, { limits: q.data.limits });
  }
</script>

{#snippet scheduleBtn()}
  <Btn label={t("Schedule an event")} kind="primary" icon={CalendarPlus} onclick={schedule} />
{/snippet}

<Loaded queries={[q]}>
  {#snippet children([d])}
    <div>
      <PageHead title={t("Events")} sub={t("Experience or coins that count more for a while, and themed tournaments")}>
        <Updated at={updatedAt(q)} onRefresh={() => void q.refetch()} />
        <a class="btn" href="/tournaments"><Trophy class="icon" aria-hidden="true" />{t("Official tournaments")}</a>
        {#if session.isAdmin}{@render scheduleBtn()}{/if}
      </PageHead>
      {#if !session.isAdmin}
        <div class="ops-lead">
          <AlertBox tone="info" title={t("Only administrators schedule events")} text={t("They change what the game pays out.")} />
        </div>
      {/if}
      <div class="kpis cols-3 ops-kpis">
        <Kpi label={t("Experience now")} value={"×" + xp} sub={xp > 1 ? t("a boost is running") : t("as usual")} icon={Star} tone={xp > 1 ? "success" : ""} />
        <Kpi label={t("Coins from games now")} value={"×" + coins} sub={coins > 1 ? t("a boost is running") : t("as usual")} icon={Coins} tone={coins > 1 ? "warning" : ""} />
        <Kpi label={t("Coming up")} value={fmtNum(next.length)} sub={next[0] ? tf("the next {when}", { when: ago(next[0].starts_at) }) : t("nothing scheduled")}
          icon={CalendarDays} tone={next.length ? "info" : ""} href="/calendar" />
      </div>
      <Section title={t("Running now")} count={live.length}>
        {#snippet empty()}
          <EmptyCard icon={Zap} title={t("No event is running")} text={t("Experience and coins from games are as usual.")} />
        {/snippet}
        {#each live as e (e.id)}<EventCard {e} now={d.now} />{/each}
      </Section>
      <Section title={t("Coming up")} count={next.length} sub={t("Players see what starts within two weeks")}>
        {#snippet empty()}
          <EmptyCard icon={CalendarClock} title={t("Nothing scheduled")} text={session.isAdmin ? t("A boost or a themed tournament, scheduled ahead: players see it coming.") : null}
            action={session.isAdmin ? scheduleBtn : undefined} />
        {/snippet}
        {#each next as e (e.id)}<EventCard {e} now={d.now} />{/each}
      </Section>
      {#if past.length}
        <Section title={t("Past")} sub={t("The latest 20")}>
          <PastTable label={t("Event")} rows={past} />
        </Section>
      {:else}
        <p class="hint ops-foot-note"><History class="icon" aria-hidden="true" />{t("Events that ended or were called off are listed here.")}</p>
      {/if}
    </div>
  {/snippet}
</Loaded>
