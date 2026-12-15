<script lang="ts">
  import type { LucideIcon } from "@lucide/svelte";
  import type { Snippet } from "svelte";

  /** A platform's or a channel's name after its icon, on one line. */
  let { icon: Icon, children, title }: { icon: LucideIcon; children: Snippet; title?: string | undefined } = $props();
</script>

<span class="labeled" {title}><Icon class="icon" aria-hidden="true" />{@render children()}</span>
