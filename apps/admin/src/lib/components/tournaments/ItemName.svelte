<script lang="ts">
  import { catalogQuery } from "#lib/items.ts";

  /** An item's name, in its rarity's colour. */
  let { code }: { code: string } = $props();

  const catalog = catalogQuery();
  const item = $derived(catalog.data?.catalog.find((x) => x.code === code));
</script>

<span class={item?.rarity && ["r-text", "r-" + item.rarity]} title={code}>{item?.name || code}</span>
