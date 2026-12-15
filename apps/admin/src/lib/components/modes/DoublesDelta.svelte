<script lang="ts">
  import { locale } from "#lib/locale.svelte.ts";

  /** A rating change: "+14", "−12" (`struck`: of a game annulled). */
  let { n, struck = false }: { n: number; struck?: boolean } = $props();
  const { fmtNum } = locale;
</script>

<b class={["delta", n > 0 && "up", n < 0 && "down", struck && "faint"]}>{(n > 0 ? "+" : "") + fmtNum(n)}</b>
