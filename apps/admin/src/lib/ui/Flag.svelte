<script lang="ts">
  import { FLAG_CODES, FLAG_COLUMNS } from "#lib/countries.ts";

  /** A country's flag, from the game's own atlas (static/flags.png): the flag
   * emoji aren't drawn everywhere (Windows shows the two letters). */
  let { code, class: cls = "" }: { code?: string | null | undefined; class?: string } = $props();
  const k = $derived(code && /^[A-Za-z]{2}$/.test(code) ? FLAG_CODES.indexOf(code.toUpperCase()) : -1);
</script>

{#if k >= 0}
  <span class={["fl", cls]} aria-hidden="true" style:background-position={`-${(k % FLAG_COLUMNS) * 20}px -${Math.floor(k / FLAG_COLUMNS) * 15}px`}></span>
{/if}
