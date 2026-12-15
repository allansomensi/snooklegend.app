<script lang="ts">
  import { CircleCheck, TriangleAlert } from "@lucide/svelte";

  let { ok, text, side, warnOnly = false }: { ok: boolean; text: string; side?: string | undefined; warnOnly?: boolean } = $props();
</script>

<div class={["h-row", ok ? "ok" : warnOnly ? "warn" : "bad"]}>
  {#if ok}<CircleCheck class="icon" aria-hidden="true" />{:else}<TriangleAlert class="icon" aria-hidden="true" />{/if}
  <span>{text}</span>
  {#if side}<span class="h-sub">{side}</span>{/if}
</div>
