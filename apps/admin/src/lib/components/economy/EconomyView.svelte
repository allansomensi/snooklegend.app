<script lang="ts">
  import { ChartColumn, Coins, CreditCard, ShoppingBag, Star, Wallet } from "@lucide/svelte";
  import { locale } from "#lib/locale.svelte.ts";
  import { param, setParams } from "#lib/params.svelte.ts";
  import type { Economy, Metrics } from "#lib/types.ts";
  import AlertBox from "#lib/ui/AlertBox.svelte";
  import Card from "#lib/ui/Card.svelte";
  import CardHead from "#lib/ui/CardHead.svelte";
  import Empty from "#lib/ui/Empty.svelte";
  import Kpi from "#lib/ui/Kpi.svelte";
  import PageHead from "#lib/ui/PageHead.svelte";
  import BarList from "#lib/ui/charts/BarList.svelte";
  import PersonLink from "#lib/ui/PersonLink.svelte";
  import Tabs from "#lib/ui/Tabs.svelte";
  import Updated from "#lib/ui/Updated.svelte";
  import CatalogTab from "./CatalogTab.svelte";
  import CoinFlows from "./CoinFlows.svelte";
  import PaymentsTab from "./PaymentsTab.svelte";

  /** The economy's page: its figures, then a tab each for the coins (where
   * they went, who has the most), the payments and the shop's catalogue. */
  let { e, m, at, onRefresh }: { e: Economy; m: Metrics; at: number; onRefresh: () => void } = $props();

  const { t, tf, tn, fmtNum, money } = locale;
  const tab = $derived(param("tab", "coins"));
  const eco = $derived(e.economy);
  const revenue = $derived((m.metrics.revenue || []).filter((r) => r[0] !== "msstore"));
  const ms = $derived((m.metrics.revenue || []).find((r) => r[0] === "msstore"));
  const credited = $derived(eco.flows.reduce((a, f) => a + f.credited, 0));
  const debited = $derived(eco.flows.reduce((a, f) => a + f.debited, 0));
  const net = $derived(credited - debited);
  // The currency with the most revenue first.
  const byAmount = $derived([...revenue].sort((a, b) => b[1] - a[1]));
  const main = $derived(byAmount[0]);
  // Card payments (the Microsoft Store's are counted on their own).
  const paid = $derived(revenue.reduce((a, r) => a + r[2], 0));
  const tests = $derived(e.payments.filter((p) => p.test).length);
  const onStore = $derived(ms ? tf("{n} on the Microsoft Store", { n: fmtNum(ms[2]) }) : null);
  const revenueSub = $derived(
    main
      ? [tn(paid, "{n} payment", "{n} payments"), ...byAmount.slice(1).filter((r) => r[1] > 0).map((r) => money(r[1], r[0])), onStore].filter(Boolean).join(" · ")
      : (onStore ?? t("no payments")),
  );
</script>

<div>
  <PageHead title={t("Economy")} sub={t("Coins, VIP, payments and the shop")}>
    <Updated {at} {onRefresh} />
    <a class="btn" href="/metrics"><ChartColumn class="icon" aria-hidden="true" />{t("Metrics")}</a>
  </PageHead>
  <div class="kpis cols-4">
    <Kpi label={t("Coins in wallets")} value={fmtNum(eco.coins_total)} sub={tn(eco.wallets, "{n} wallet with coins", "{n} wallets with coins")} icon={Wallet} tone="warning" />
    <Kpi label={t("Coins in 30 days")} value={(net > 0 ? "+" : net < 0 ? "−" : "") + fmtNum(Math.abs(net))}
      sub={tf("+{given} given · −{spent} spent", { given: fmtNum(credited), spent: fmtNum(debited) })} icon={Coins} tone={net > 0 ? "success" : net < 0 ? "danger" : ""} />
    <Kpi label={t("VIP members")} value={fmtNum(eco.vip_now)} sub={t("with VIP now")} icon={Star} tone="success" />
    <Kpi label={t("Revenue in 30 days")} value={main ? money(main[1], main[0]) : "—"} icon={CreditCard} tone="info" sub={revenueSub} />
  </div>
  {#if !e.stripe}
    <div class="section">
      <AlertBox tone="info" title={t("Card payments are off")} text={t("Stripe is not configured on this server.")} />
    </div>
  {/if}
  <div class="section">
    <Tabs
      current={tab}
      onChange={(id) => void setParams({ tab: id === "coins" ? null : id })}
      items={[
        { id: "coins", label: t("Coins"), icon: Coins },
        { id: "payments", label: t("Payments"), icon: CreditCard, count: e.private_hidden ? null : e.payments.length },
        { id: "catalog", label: t("The shop's catalogue"), icon: ShoppingBag, count: e.catalog.length },
      ]}
    />
    {#if tab === "payments"}
      <PaymentsTab {e} {tests} />
    {:else if tab === "catalog"}
      <CatalogTab catalog={e.catalog} />
    {:else}
      <div class="grid-main-side">
        <Card>
          <CardHead title={t("Where coins went in the last 30 days")} sub={t("By kind of reason")} icon={Coins} />
          {#if eco.flows.length}<CoinFlows flows={eco.flows} />{:else}<Empty icon={Coins} title={t("No coins moved")} compact />{/if}
        </Card>
        <Card>
          <CardHead title={t("Largest balances")} sub={tf("{n} coins in all", { n: fmtNum(eco.coins_total) })} icon={Wallet} />
          {#if eco.richest.length}
            {#snippet person(name: string)}<PersonLink {name} />{/snippet}
            <div class="card-body">
              <BarList rows={eco.richest.map(([name, coins]) => ({ key: name, label: person, value: coins }))} />
            </div>
          {:else}
            <Empty icon={Coins} title={t("No coins anywhere")} compact />
          {/if}
        </Card>
      </div>
    {/if}
  </div>
</div>
