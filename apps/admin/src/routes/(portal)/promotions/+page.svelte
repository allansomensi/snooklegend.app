<script lang="ts">
  import { CalendarClock, CalendarDays, Eye, History, Percent, Sparkles } from "@lucide/svelte";
  import PromotionCard from "#lib/components/promotions/PromotionCard.svelte";
  import PromotionDialog from "#lib/components/promotions/PromotionDialog.svelte";
  import { promotionLine } from "#lib/components/promotions/promotions.ts";
  import EmptyCard from "#lib/components/schedule/EmptyCard.svelte";
  import PastTable from "#lib/components/schedule/PastTable.svelte";
  import type { PastRow } from "#lib/components/schedule/schedule.ts";
  import Section from "#lib/components/schedule/Section.svelte";
  import { dialogs } from "#lib/dialogs.svelte.ts";
  import { catalogQuery } from "#lib/items.ts";
  import { locale } from "#lib/locale.svelte.ts";
  import { apiQuery } from "#lib/query.svelte.ts";
  import { session } from "#lib/session.svelte.ts";
  import "#lib/styles/ops.css";
  import type { Promotion, Promotions } from "#lib/types.ts";
  import AlertBox from "#lib/ui/AlertBox.svelte";
  import Btn from "#lib/ui/Btn.svelte";
  import Kpi from "#lib/ui/Kpi.svelte";
  import Loaded from "#lib/ui/Loaded.svelte";
  import PageHead from "#lib/ui/PageHead.svelte";
  import Updated from "#lib/ui/Updated.svelte";
  import { updatedAt } from "#lib/updated.ts";

  /** The shop's promotions: sales and showcases, running, coming up, and past. */
  const { t, tf, fmtNum, ago } = locale;
  const q = apiQuery<Promotions>(() => "/promotions", () => ({ refetchInterval: 30_000 }));
  const catalog = catalogQuery();

  const promotions = $derived(q.data?.promotions ?? []);
  const live = $derived(promotions.filter((p) => p.status === "live").sort((a, b) => a.ends_at - b.ends_at));
  const next = $derived(promotions.filter((p) => p.status === "scheduled").sort((a, b) => a.starts_at - b.starts_at));
  const past = $derived(
    promotions
      .filter((p) => p.status === "ended" || p.status === "cancelled")
      .slice(0, 20)
      .map((p): PastRow => ({
        key: p.id, icon: p.kind === "discount" ? Percent : Sparkles, tone: p.kind === "discount" ? "warning" : "info",
        title: p.title, what: promotionLine(p), starts: p.starts_at, ends: p.ends_at, status: p.status, cancelledAt: p.cancelled_at, by: p.created_by,
      })),
  );
  const best = $derived(Math.max(0, ...live.filter((p) => p.kind === "discount").map((p) => p.percent)));

  /** Schedules a promotion, or changes `editing`. */
  function open(editing?: Promotion) {
    if (q.data && catalog.data) dialogs.open(PromotionDialog, { d: q.data, catalog: catalog.data.catalog, editing });
  }
</script>

{#snippet scheduleBtn()}
  <Btn label={t("Schedule a promotion")} kind="primary" icon={Percent} onclick={() => open()} />
{/snippet}

<Loaded queries={[q, catalog]}>
  {#snippet children([d, e])}
    <div>
      <PageHead title={t("Promotions")} sub={t("Sales and showcases in the shop, with a start and an end")}>
        <Updated at={updatedAt(q)} onRefresh={() => void q.refetch()} />
        {#if session.isAdmin}{@render scheduleBtn()}{/if}
      </PageHead>
      {#if !session.isAdmin}
        <div class="ops-lead">
          <AlertBox tone="info" title={t("Only administrators schedule promotions")} text={t("They change what the shop charges.")} />
        </div>
      {/if}
      <div class="kpis cols-3 ops-kpis">
        <Kpi label={t("Running now")} value={fmtNum(live.length)} sub={best ? tf("up to {n}% off", { n: best }) : t("no sale")} icon={Percent} tone={live.length ? "success" : ""} />
        <Kpi label={t("Coming up")} value={fmtNum(next.length)} sub={next[0] ? tf("the next {when}", { when: ago(next[0].starts_at) }) : t("nothing scheduled")}
          icon={CalendarDays} tone={next.length ? "info" : ""} href="/calendar" />
        <Kpi label={t("Players see")} value={tf("{n} days ahead", { n: 3 })} sub={t("what runs and starts within 3 days")} icon={Eye} />
      </div>
      <Section title={t("Running now")} count={live.length}>
        {#snippet empty()}
          <EmptyCard icon={Percent} title={t("No promotion is running")} text={t("The shop charges its usual prices.")} />
        {/snippet}
        {#each live as p (p.id)}<PromotionCard {p} now={d.now} catalog={e.catalog} onEdit={() => open(p)} />{/each}
      </Section>
      <Section title={t("Coming up")} count={next.length}>
        {#snippet empty()}
          <EmptyCard icon={CalendarClock} title={t("Nothing scheduled")} text={session.isAdmin ? t("A sale or a showcase, scheduled ahead: players see it three days before.") : null}
            action={session.isAdmin ? scheduleBtn : undefined} />
        {/snippet}
        {#each next as p (p.id)}<PromotionCard {p} now={d.now} catalog={e.catalog} onEdit={() => open(p)} />{/each}
      </Section>
      {#if past.length}
        <Section title={t("Past")} sub={t("The latest 20")}>
          <PastTable label={t("Promotion")} rows={past} />
        </Section>
      {:else}
        <p class="hint ops-foot-note"><History class="icon" aria-hidden="true" />{t("Promotions that ended or were called off are listed here.")}</p>
      {/if}
    </div>
  {/snippet}
</Loaded>
