<script lang="ts" module>
  export type Period = "days_7" | "days_30" | "all_time";
  /** The items never sold shown before "Show all". */
  const NEVER_FIRST = 12;
</script>

<script lang="ts">
  import { ChevronDown, ChevronUp, Crown, Layers, Package, ShoppingBag, TrendingDown, TrendingUp } from "@lucide/svelte";
  import RarityBadge from "#lib/components/items/RarityBadge.svelte";
  import { categoryName } from "#lib/items.ts";
  import { locale } from "#lib/locale.svelte.ts";
  import type { SalesPeriod, Sellers } from "#lib/types.ts";
  import Btn from "#lib/ui/Btn.svelte";
  import Card from "#lib/ui/Card.svelte";
  import CardHead from "#lib/ui/CardHead.svelte";
  import BarList from "#lib/ui/charts/BarList.svelte";
  import DataTable from "#lib/ui/DataTable.svelte";
  import Empty from "#lib/ui/Empty.svelte";
  import Kpi from "#lib/ui/Kpi.svelte";
  import TimeAgo from "#lib/ui/TimeAgo.svelte";

  /** The shop's items over a period: the best sellers by coins, the worst,
   * the coins by category and the items never sold. */
  let { d, period }: { d: Sellers; period: Period } = $props();

  type Item = Sellers["items"][number];
  const { t, tf, tn, fmtNum } = locale;
  let allNever = $state(false);

  const of = (s: Item): SalesPeriod => s[period] || { sales: 0, coins: 0, buyers: 0 };
  const sold = $derived(d.items.filter((i) => of(i).sales > 0).sort((a, b) => of(b).coins - of(a).coins));
  const best = $derived(sold.slice(0, 25));
  // The worst: sold at some time but the least in this period.
  const worst = $derived(d.items.filter((i) => i.price).sort((a, b) => of(a).sales - of(b).sales || of(a).coins - of(b).coins).slice(0, 15));
  const total = $derived(sold.reduce((a, i) => a + of(i).coins, 0));
  const forSale = $derived(d.items.filter((i) => i.price).length + d.never_sold.length);
  const top = $derived(sold[0]);
  const cats = $derived(
    d.categories
      .map((c) => ({ key: c.category, label: categoryName(c.category), value: period === "all_time" ? c.coins : c.coins_30d }))
      .filter((c) => c.value > 0)
      .sort((a, b) => b.value - a.value),
  );
  const never = $derived(allNever ? d.never_sold : d.never_sold.slice(0, NEVER_FIRST));
</script>

{#snippet item(i: { code: string; name: string | null; category: string | null; rarity?: string | null })}
  <div class="geo-item">
    <b class={"ellipsis r-text r-" + (i.rarity || "")}>{i.name || i.code}</b>
    <span class="geo-item-sub">{categoryName(i.category)} · <span class="mono">{i.code}</span></span>
  </div>
{/snippet}

{#snippet bestSeller()}
  {#if top}<span class={"ellipsis geo-kpi-text r-text r-" + (top.rarity || "")}>{top.name || top.code}</span>{/if}
{/snippet}

<div class="kpis cols-4">
  <Kpi label={t("Coins spent in the shop")} value={fmtNum(total)} sub={t("items bought and given")} icon={ShoppingBag} tone="warning" />
  <Kpi label={t("Items sold")} value={fmtNum(sold.length)} sub={tf("of {n} for sale", { n: fmtNum(forSale) })} icon={Package} tone="success" />
  <Kpi label={t("Best seller")} icon={Crown} tone={top ? "accent" : ""} value={top ? bestSeller : "—"}
    sub={top ? tf("{n} coins · {sales}", { n: fmtNum(of(top).coins), sales: tn(of(top).sales, "{n} sale", "{n} sales") }) : t("Nothing sold in this period")} />
  <Kpi label={t("Never sold")} value={fmtNum(d.never_sold.length)} sub={t("for coins, not once")} icon={TrendingDown} tone={d.never_sold.length ? "danger" : ""} />
</div>

<Card>
  <CardHead title={t("Best sellers")} sub={t("By coins, items bought and given (reactions too)")} icon={TrendingUp}>
    {#if best.length}<span class="geo-count">{tf("Top {n}", { n: fmtNum(best.length) })}</span>{/if}
  </CardHead>
  {#if best.length}
    <DataTable lead={2} headers={["#", t("Item"), t("Rarity"), { label: t("Price"), cls: "num" }, { label: t("Sales"), cls: "num" },
      { label: t("Coins"), cls: "num geo-on" }, { label: t("Buyers"), cls: "num" }, t("Last sold")]}>
      {#each best as i, k (i.code)}
        {@const p = of(i)}
        <tr>
          <td class="faint num hide-xs">{k + 1}</td>
          <td class="geo-item-cell">{@render item(i)}</td>
          <td><RarityBadge rarity={i.rarity} /></td>
          <td class="num">{i.price ? fmtNum(i.price) : "—"}</td>
          <td class="num">{fmtNum(p.sales)}</td>
          <td class="num geo-on">{fmtNum(p.coins)}</td>
          <td class="num">{fmtNum(p.buyers)}</td>
          <td class="nowrap">{#if i.last_sold_at}<TimeAgo at={i.last_sold_at} />{:else}—{/if}</td>
        </tr>
      {/each}
    </DataTable>
  {:else}
    <Empty icon={ShoppingBag} title={t("Nothing sold in this period")} text={t("Items bought or given for coins show up here, the most coins first.")} />
  {/if}
</Card>

{#if cats.length || worst.length}
  <div class="grid-2">
    <Card>
      <CardHead title={t("By category")} sub={period === "all_time" ? t("Coins, all time") : t("Coins in 30 days")} icon={Layers} />
      <div class="card-body">
        {#if cats.length}<BarList rows={cats} tone="info" />{:else}<Empty compact icon={Layers} title={t("Nothing sold in this period")} />{/if}
      </div>
    </Card>
    <Card>
      <CardHead title={t("Worst sellers")} sub={t("Items for coins sold the least in this period")} icon={TrendingDown} />
      {#if worst.length}
        <DataTable headers={[t("Item"), { label: t("Price"), cls: "num" }, { label: t("Sales"), cls: "num" }, t("Last sold")]}>
          {#each worst as i (i.code)}
            <tr>
              <td class="geo-item-cell">{@render item(i)}</td>
              <td class="num">{i.price ? fmtNum(i.price) : "—"}</td>
              <td class="num">{#if of(i).sales}{fmtNum(of(i).sales)}{:else}<span class="faint">0</span>{/if}</td>
              <td class="nowrap">{#if i.last_sold_at}<TimeAgo at={i.last_sold_at} />{:else}<span class="faint">{t("Never")}</span>{/if}</td>
            </tr>
          {/each}
        </DataTable>
      {:else}
        <Empty compact icon={ShoppingBag} title={t("Nothing sold in this period")} />
      {/if}
    </Card>
  </div>
{/if}

<Card>
  <CardHead title={t("Never sold")} sub={t("Items for coins nobody bought nor gave")} icon={Package}>
    <span class="geo-count">{tn(d.never_sold.length, "{n} item", "{n} items")}</span>
  </CardHead>
  {#if d.never_sold.length}
    <div class="card-body">
      <div class="geo-tiles">
        {#each never as i (i.code)}
          <div class="geo-tile">
            {@render item({ ...i, rarity: null })}
            <span class="geo-tile-price">{i.price ? tn(i.price, "{n} coin", "{n} coins") : "—"}</span>
          </div>
        {/each}
      </div>
    </div>
  {:else}
    <Empty icon={Crown} title={t("Everything sold at least once")} />
  {/if}
  {#if d.never_sold.length > NEVER_FIRST}
    <div class="card-foot geo-foot">
      <Btn kind="sm ghost" icon={allNever ? ChevronUp : ChevronDown} onclick={() => (allNever = !allNever)}
        label={allNever ? t("Show fewer") : tf("Show all {n}", { n: fmtNum(d.never_sold.length) })} />
    </div>
  {/if}
</Card>
