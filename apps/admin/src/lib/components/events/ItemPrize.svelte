<script lang="ts">
  import { Trophy } from "@lucide/svelte";
  import ItemLabel from "#lib/components/items/ItemLabel.svelte";
  import { catalogQuery } from "#lib/items.ts";
  import { locale } from "#lib/locale.svelte.ts";
  import "#lib/styles/ops.css";

  /** The item a tournament gives its champion, by its name in its rarity's colour. */
  let { code }: { code: string } = $props();

  const { t } = locale;
  const catalog = catalogQuery();
  const item = $derived(catalog.data?.catalog.find((x) => x.code === code));
</script>

<span class="ops-items">
  <span class="ops-item" title={code}>
    <Trophy class="icon" aria-hidden="true" />
    <span class="faint">{t("Item for the champion:")}</span>
    <ItemLabel {code} name={item?.name} rarity={item?.rarity} showCode={false} />
  </span>
</span>
