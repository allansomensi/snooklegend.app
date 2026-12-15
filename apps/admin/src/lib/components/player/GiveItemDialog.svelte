<script lang="ts" module>
  /** What giving an item sends (`POST /users/{name}/item`). */
  export interface ItemBody {
    item: string;
    reason: string;
  }
</script>

<script lang="ts">
  import { Gift } from "@lucide/svelte";
  import ItemPicker from "#lib/components/items/ItemPicker.svelte";
  import { oneLine } from "#lib/format.ts";
  import type { PickItem } from "#lib/items.ts";
  import { locale } from "#lib/locale.svelte.ts";
  import type { Preview } from "#lib/types.ts";
  import FormDialog, { type FieldValue, type Values } from "#lib/ui/FormDialog.svelte";

  /** An item for a player, one of `items`, with the reason they read
   * (`playerActions().item` sends it). */
  let { name, items, preview, onSubmit, onClose }: {
    name: string;
    items: PickItem[];
    preview: (body: ItemBody) => Promise<Preview | null>;
    onSubmit: (body: ItemBody) => Promise<void>;
    onClose: () => void;
  } = $props();

  const { t, tf } = locale;
  const body = (v: Values): ItemBody => ({ item: String(v.item), reason: oneLine(v.reason) });
</script>

{#snippet picker(value: FieldValue, set: (v: FieldValue) => void)}
  <ItemPicker label={t("Item")} {items} value={String(value)} onChange={(x) => set(String(x))} height={240} />
{/snippet}

<FormDialog
  title={tf("An item for {name}", { name })}
  icon={Gift}
  tone="success"
  wide
  text={t("Items sold for coins, a pack's, or only won (event and season prizes). The reason is shown under the item in their collection.")}
  fields={[
    { name: "item", label: t("Item"), type: "custom", required: true, render: picker },
    { name: "reason", label: t("Reason (shown to the player)"), required: true, max: 300, placeholder: t("Christmas 2026 winner") },
  ]}
  preview={(v) => preview(body(v))}
  submit={t("Give")}
  onSubmit={(v) => onSubmit(body(v))}
  {onClose}
/>
