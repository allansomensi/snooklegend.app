<script lang="ts">
  import { ChartColumn, Clock, Coins, Flame, Globe, Lock, MonitorSmartphone, ShoppingBag, Star } from "@lucide/svelte";
  import ActiveTab from "#lib/components/analytics/ActiveTab.svelte";
  import CoinsTab from "#lib/components/analytics/CoinsTab.svelte";
  import CountriesTab from "#lib/components/analytics/CountriesTab.svelte";
  import HoursTab from "#lib/components/analytics/HoursTab.svelte";
  import PlatformsTab from "#lib/components/analytics/PlatformsTab.svelte";
  import SellersTab from "#lib/components/analytics/SellersTab.svelte";
  import VipTab from "#lib/components/analytics/VipTab.svelte";
  import { locale } from "#lib/locale.svelte.ts";
  import { param, setParams } from "#lib/params.svelte.ts";
  import { session } from "#lib/session.svelte.ts";
  import "#lib/styles/business.css";
  import "#lib/styles/ops.css";
  import "#lib/styles/analytics.css";
  import Card from "#lib/ui/Card.svelte";
  import Empty from "#lib/ui/Empty.svelte";
  import PageHead from "#lib/ui/PageHead.svelte";
  import Tabs, { type TabItem } from "#lib/ui/Tabs.svelte";

  const { t } = locale;
  const tab = $derived(param("tab", "coins"));
  const admin = $derived(session.isAdmin);
  const items = $derived<TabItem[]>([
    { id: "coins", label: t("Coins"), icon: Coins },
    { id: "sellers", label: t("Best and worst sellers"), icon: ShoppingBag },
    { id: "countries", label: t("Players by country"), icon: Globe },
    { id: "platforms", label: t("Platforms"), icon: MonitorSmartphone },
    { id: "active", label: t("Most active"), icon: Flame },
    { id: "hours", label: t("Peak hours"), icon: Clock },
    ...(admin ? [{ id: "vip", label: t("VIP members"), icon: Star }] : []),
  ]);
</script>

<div class="geo-page">
  <PageHead title={t("Analytics")} sub={t("The coin economy, what sells, where players are, what they play on, who plays the most, when they play, VIP members")}>
    <a class="btn" href="/metrics"><ChartColumn class="icon" aria-hidden="true" />{t("Metrics")}</a>
  </PageHead>
  <Tabs current={tab} onChange={(id) => setParams({ tab: id === "coins" ? null : id })} {items} />
  {#if tab === "sellers"}
    <SellersTab />
  {:else if tab === "countries"}
    <CountriesTab />
  {:else if tab === "platforms"}
    <PlatformsTab />
  {:else if tab === "active"}
    <ActiveTab />
  {:else if tab === "hours"}
    <HoursTab />
  {:else if tab === "vip"}
    {#if admin}
      <VipTab />
    {:else}
      <Card><Empty icon={Lock} title={t("Visible to administrators only")} text={t("VIP members and their payments are shown to administrators.")} /></Card>
    {/if}
  {:else}
    <CoinsTab />
  {/if}
</div>
