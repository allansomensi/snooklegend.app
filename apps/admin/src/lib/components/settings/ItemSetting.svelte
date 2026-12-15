<script lang="ts">
  import { Gift } from "@lucide/svelte";
  import ItemLabel from "#lib/components/items/ItemLabel.svelte";
  import ItemPicker from "#lib/components/items/ItemPicker.svelte";
  import { dialogs } from "#lib/dialogs.svelte.ts";
  import { catalogQuery, fromCatalog } from "#lib/items.ts";
  import { locale } from "#lib/locale.svelte.ts";
  import Btn from "#lib/ui/Btn.svelte";
  import FormDialog, { type FieldValue } from "#lib/ui/FormDialog.svelte";

  /** VIP's item of the month: one only won (or the catalogue's). */
  let { value, onChange, label }: { value: string; onChange: (v: string) => void; label: string } = $props();

  const { t } = locale;
  const catalog = catalogQuery();
  const item = $derived(catalog.data?.catalog.find((i) => i.code === value));
  const items = $derived((catalog.data?.catalog ?? []).filter((i) => i.how === "earned" || i.how === "coins").map(fromCatalog));

  function choose() {
    dialogs.open(FormDialog, {
      title: label,
      icon: Gift,
      wide: true,
      fields: [{ name: "item", type: "custom", value, render: picker }],
      submit: t("Choose"),
      onSubmit: async (v) => onChange(String(v.item)),
    });
  }
</script>

{#snippet picker(v: FieldValue, set: (v: FieldValue) => void)}
  <ItemPicker {label} {items} value={String(v)} onChange={(x) => set(String(x))} />
{/snippet}

<div class="row">
  {#if value}<ItemLabel code={value} name={item?.name} rarity={item?.rarity} />{:else}<span class="faint">{t("The catalogue's")}</span>{/if}
  <Btn label={t("Choose…")} kind="sm" icon={Gift} disabled={!catalog.data} onclick={choose} />
  {#if value}<Btn label={t("Use the catalogue's")} kind="sm ghost" onclick={() => onChange("")} />{/if}
</div>
