<script lang="ts" module>
  /** The public API's list of finished official tournaments: their champions' names. */
  interface PublicTournament {
    id: number;
    champion: string | null;
    runner_up: string | null;
  }
</script>

<script lang="ts">
  import { CalendarClock, CalendarDays, Crown, Settings2, Trophy, Users } from "@lucide/svelte";
  import { createQuery } from "@tanstack/svelte-query";
  import { PUBLIC_API_URL } from "$app/env/public";
  import EventDialog from "#lib/components/events/EventDialog.svelte";
  import EmptyCard from "#lib/components/schedule/EmptyCard.svelte";
  import OpsIcon from "#lib/components/schedule/OpsIcon.svelte";
  import { shortDate } from "#lib/components/schedule/schedule.ts";
  import Section from "#lib/components/schedule/Section.svelte";
  import ItemName from "#lib/components/tournaments/ItemName.svelte";
  import LiveCard from "#lib/components/tournaments/LiveCard.svelte";
  import ScheduledCard from "#lib/components/tournaments/ScheduledCard.svelte";
  import WeeklyCup from "#lib/components/tournaments/WeeklyCup.svelte";
  import { dialogs } from "#lib/dialogs.svelte.ts";
  import { locale } from "#lib/locale.svelte.ts";
  import { apiQuery } from "#lib/query.svelte.ts";
  import { session } from "#lib/session.svelte.ts";
  import "#lib/styles/ops.css";
  import type { EventLimits, Officials } from "#lib/types.ts";
  import AlertBox from "#lib/ui/AlertBox.svelte";
  import Badge from "#lib/ui/Badge.svelte";
  import Btn from "#lib/ui/Btn.svelte";
  import Card from "#lib/ui/Card.svelte";
  import DataTable from "#lib/ui/DataTable.svelte";
  import Kpi from "#lib/ui/Kpi.svelte";
  import Loaded from "#lib/ui/Loaded.svelte";
  import PageHead from "#lib/ui/PageHead.svelte";
  import PersonLink from "#lib/ui/PersonLink.svelte";
  import RulesBadge from "#lib/ui/RulesBadge.svelte";
  import Updated from "#lib/ui/Updated.svelte";
  import { updatedAt } from "#lib/updated.ts";

  /** The official tournaments: the weekly cup and the staff's, scheduled,
   * open with their prize pool, and finished. */
  const { t, tf, fmtNum, ago, fmtDuration } = locale;
  const q = apiQuery<Officials>(() => "/tournaments/official", () => ({ refetchInterval: 30_000 }));
  const events = apiQuery<{ limits: EventLimits }>(() => "/events");
  // The public API names the champions (the staff API gives their ids).
  const names = createQuery(() => ({
    queryKey: ["public-tournaments"],
    queryFn: async ({ signal }): Promise<PublicTournament[]> => {
      const r = await fetch(PUBLIC_API_URL + "/api/tournaments?limit=200", { signal, credentials: "omit" });
      return r.ok ? ((await r.json()) as PublicTournament[]) : [];
    },
    staleTime: 60_000,
  }));

  const champions = $derived(new Map((names.data || []).map((x) => [x.id, x])));
  const pools = $derived((q.data?.live ?? []).reduce((a, x) => a + (x.prize_pool || 0), 0));
  const scheduled = $derived((q.data?.scheduled ?? []).filter((e) => !e.cancelled_at).sort((a, b) => a.starts_at - b.starts_at));

  function schedule() {
    if (q.data && events.data) dialogs.open(EventDialog, { tournament: true, limits: events.data.limits, houseCut: q.data.house_cut_percent });
  }
</script>

{#snippet scheduleBtn()}
  <Btn label={t("Schedule a tournament")} kind="primary" icon={Trophy} onclick={schedule} />
{/snippet}

<Loaded queries={[q, events]}>
  {#snippet children([d])}
    <div>
      <PageHead title={t("Official tournaments")} sub={t("The weekly cup and the staff's tournaments: scheduled, open with their prize pool, finished")}>
        <Updated at={updatedAt(q)} onRefresh={() => void q.refetch()} />
        <a class="btn" href="/events"><CalendarDays class="icon" aria-hidden="true" />{t("Events")}</a>
        {#if session.isAdmin}{@render scheduleBtn()}{/if}
      </PageHead>
      {#if !session.isAdmin}
        <div class="ops-lead">
          <AlertBox tone="info" title={t("Only administrators schedule tournaments")} text={t("They take entry fees and pay prizes.")} />
        </div>
      {/if}
      <div class="kpis cols-4">
        <Kpi label={t("Open or running")} value={fmtNum(d.live.length)} sub={pools ? tf("{n} coins in prize pools", { n: fmtNum(pools) }) : t("no prize pool now")}
          icon={Users} tone={d.live.length ? "success" : ""} />
        <Kpi label={t("Coming up")} value={fmtNum(scheduled.length)} sub={scheduled[0] ? tf("the next {when}", { when: ago(scheduled[0].starts_at) }) : t("nothing scheduled")}
          icon={CalendarDays} tone={scheduled.length ? "info" : ""} href="/calendar" />
        <Kpi label={t("The weekly cup")} value={d.weekly_cup ? ago(d.weekly_cup.next_start) : t("Off")} sub={d.weekly_cup ? d.weekly_cup.name : t("not organised")} icon={Trophy}
          tone={d.weekly_cup ? "accent" : ""} href="/settings#group-weekly_cup" />
        <Kpi label={t("The house's cut")} value={d.house_cut_percent + "%"} sub={t("of the entry fees, out of the economy")} icon={Settings2} href="/settings#group-tournaments" />
      </div>
      {#if d.weekly_cup}<WeeklyCup cup={d.weekly_cup} />{/if}
      <Section title={t("Open or running")} count={d.live.length}>
        {#snippet empty()}
          <EmptyCard icon={Trophy} title={t("No official tournament right now")} text={t("A scheduled tournament opens for sign-up two hours before it starts.")} />
        {/snippet}
        {#each d.live as x (x.id)}<LiveCard {x} now={d.now} />{/each}
      </Section>
      <Section title={t("Scheduled")} count={scheduled.length} sub={t("They open for sign-up two hours before they start")}>
        {#snippet empty()}
          <EmptyCard icon={CalendarClock} title={t("Nothing scheduled")} text={session.isAdmin ? t("Schedule a tournament: players see it coming in the game.") : null}
            action={session.isAdmin ? scheduleBtn : undefined} />
        {/snippet}
        {#each scheduled as e (e.id)}<ScheduledCard {e} now={d.now} />{/each}
      </Section>
      <Section title={t("Finished")} count={d.finished.length} sub={t("The latest 100")}>
        {#snippet empty()}
          <EmptyCard icon={Crown} title={t("No official tournament finished yet")} text={t("Their champions and prizes are listed here.")} />
        {/snippet}
        <Card>
          <DataTable headers={[t("Tournament"), t("When"), t("Game"), { label: t("Players"), cls: "num" }, { label: t("Prize pool"), cls: "num" }, t("Champion"), t("Runner-up")]}>
            {#each d.finished as f (f.id)}
              {@const c = champions.get(f.id)}
              <tr>
                <td>
                  <span class="ops-past-title">
                    <OpsIcon icon={Crown} tone="accent" size="sm" />
                    <span class="ops-past-text">
                      <b>{f.name}</b>
                      {#if f.item_prize}<span class="faint">{t("Item for the champion:")} <ItemName code={f.item_prize} /></span>{/if}
                    </span>
                  </span>
                </td>
                <td class="nowrap"><span class="num" title={shortDate(f.starts_at)}>{ago(f.ends_at)}</span><div class="faint">{fmtDuration(f.ends_at - f.starts_at)}</div></td>
                <td>
                  <span class="badges">
                    <RulesBadge rules={f.rules} />
                    <Badge>{f.format === "arena" ? t("Arena") : tf("Knockout · {n} seats", { n: f.size })}</Badge>
                    {#if f.rated}<Badge kind="accent">{t("Rated")}</Badge>{/if}
                  </span>
                </td>
                <td class="num">{fmtNum(f.players)}</td>
                <td class="num"><b>{fmtNum(f.prize_pool)}</b><div class="faint nowrap">{f.prizes.map((p) => fmtNum(p)).join(" · ")}</div></td>
                <td>{#if c?.champion}<PersonLink name={c.champion} />{:else}<span class="faint">{f.champion_id ? "#" + f.champion_id : "—"}</span>{/if}</td>
                <td>{#if c?.runner_up}<PersonLink name={c.runner_up} />{:else}<span class="faint">{f.runner_up_id ? "#" + f.runner_up_id : "—"}</span>{/if}</td>
              </tr>
            {/each}
          </DataTable>
        </Card>
      </Section>
    </div>
  {/snippet}
</Loaded>
