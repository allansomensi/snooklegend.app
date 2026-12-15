<script lang="ts">
  import type { Rarity } from "#lib/types.ts";

  /** An item by its code: its name in its rarity's colour, and the code. */
  let { code, name, rarity, showCode = true }: {
    code: string;
    name?: string | null | undefined;
    rarity?: Rarity | string | null | undefined;
    showCode?: boolean;
  } = $props();
</script>

<span class="item-label">
  <b class={rarity && ["r-text", "r-" + rarity]}>{name || code}</b>
  {#if showCode && name}<span class="faint mono">{code}</span>{/if}
</span>
