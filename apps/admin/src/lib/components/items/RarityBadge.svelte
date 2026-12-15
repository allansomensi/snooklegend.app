<script lang="ts">
  import { rarityName } from "#lib/items.ts";
  import type { Rarity } from "#lib/types.ts";

  /** A rarity's colour dot and name (`short`: the dot, the name for screen readers). */
  let { rarity, short = false }: { rarity?: Rarity | string | null | undefined; short?: boolean } = $props();
</script>

{#if rarity}
  <span class="rarity r-{rarity}" title={rarityName(rarity)}>
    <i aria-hidden="true"></i>
    {#if short}<span class="sr-only">{rarityName(rarity)}</span>{:else}{rarityName(rarity)}{/if}
  </span>
{/if}
