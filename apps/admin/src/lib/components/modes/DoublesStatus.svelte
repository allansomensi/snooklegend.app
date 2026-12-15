<script lang="ts">
  import { Undo2 } from "@lucide/svelte";
  import { locale } from "#lib/locale.svelte.ts";
  import type { DoublesGame } from "#lib/types.ts";
  import Badge from "#lib/ui/Badge.svelte";

  /** Rated, casual or annulled. */
  let { g }: { g: Pick<DoublesGame, "rated" | "voided_at"> } = $props();
  const { t } = locale;
</script>

{#if g.voided_at}
  <Badge kind="danger" icon={Undo2}>{t("Annulled")}</Badge>
{:else if g.rated}
  <Badge kind="accent">{t("Rated")}</Badge>
{:else}
  <Badge>{t("Casual")}</Badge>
{/if}
