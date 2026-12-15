<script lang="ts">
  import type { LucideIcon } from "@lucide/svelte";

  let { icon: Icon, title, text, compact = false }: { icon: LucideIcon; title: string; text?: string | null | undefined; compact?: boolean } = $props();
</script>

<div class={["empty-state", compact && "compact"]}>
  <div class="empty-icon"><Icon class="icon" aria-hidden="true" /></div>
  <b>{title}</b>
  {#if text}<span>{text}</span>{/if}
</div>
