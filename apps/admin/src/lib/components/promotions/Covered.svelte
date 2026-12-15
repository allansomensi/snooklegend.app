<script lang="ts">
  import { Tag } from "@lucide/svelte";
  import { categoryName } from "#lib/items.ts";
  import { locale } from "#lib/locale.svelte.ts";
  import "#lib/styles/ops.css";
  import type { CatalogItem, Promotion } from "#lib/types.ts";

  /** A promotion's categories and items, with the sale's price. */
  let { p, catalog }: { p: Pick<Promotion, "kind" | "percent" | "codes" | "categories">; catalog: CatalogItem[] } = $props();

  const { t, fmtNum } = locale;
  const byCode = $derived(new Map(catalog.map((i) => [i.code, i])));
</script>

<div class="ops-items">
  {#each p.categories as c (c)}
    <span class="ops-item" title={t("A whole category")}>
      <Tag class="icon" aria-hidden="true" />
      <span class="ops-item-name">{categoryName(c)}</span>
      <span class="faint">{t("whole category")}</span>
    </span>
  {/each}
  {#each p.codes as c (c)}
    {@const i = byCode.get(c)}
    {@const price = i?.coins}
    <span class="ops-item" title={c}>
      <span class="rdot r-{i?.rarity || 'none'}" aria-hidden="true"></span>
      <span class="ops-item-name r-text r-{i?.rarity || ''}">{i?.name || c}</span>
      {#if price && p.kind === "discount"}
        <span class="num"><s>{fmtNum(price)}</s> <span class="ops-item-price">{fmtNum(Math.round((price * (100 - p.percent)) / 100))}</span></span>
      {:else if price}
        <span class="faint num">{fmtNum(price)}</span>
      {/if}
    </span>
  {/each}
</div>
