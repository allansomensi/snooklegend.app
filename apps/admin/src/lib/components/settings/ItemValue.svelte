<script lang="ts">
  import ItemLabel from "#lib/components/items/ItemLabel.svelte";
  import { catalogQuery } from "#lib/items.ts";

  /** An item by its name (the catalogue's, once loaded). */
  let { code }: { code: string } = $props();

  const catalog = catalogQuery();
  const item = $derived(catalog.data?.catalog.find((i) => i.code === code));
</script>

<ItemLabel {code} name={item?.name} rarity={item?.rarity} showCode={false} />
