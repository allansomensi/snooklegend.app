<script lang="ts">
  import { locale } from "#lib/locale.svelte.ts";
  import { levelTip } from "#lib/words.ts";

  /** The account level as the game shows it, with the way to the next as a
   * tip ("—": not known, e.g. a guest). */
  let { u }: { u: { level?: number; level_xp?: number; level_span?: number } } = $props();
  const { fmtNum } = locale;
</script>

{#if u.level}<span class="lvl" title={levelTip(u)}>{fmtNum(u.level)}</span>{:else}<span class="faint">—</span>{/if}
