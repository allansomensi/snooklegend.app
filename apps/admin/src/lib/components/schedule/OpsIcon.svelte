<script lang="ts">
  import type { LucideIcon } from "@lucide/svelte";
  import "#lib/styles/ops.css";

  /** A thing's icon on its tone (an event's kind, a sale, an auction). */
  let { icon: Icon, tone = "", size = "" }: { icon: LucideIcon; tone?: string | undefined; size?: "" | "sm" } = $props();
</script>

<span class={["ops-icon", tone, size]} aria-hidden="true">
  <Icon class="icon" />
</span>
