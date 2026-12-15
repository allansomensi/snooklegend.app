<script lang="ts">
  import type { LucideIcon } from "@lucide/svelte";
  import type { Snippet } from "svelte";
  import Card from "#lib/ui/Card.svelte";
  import "#lib/styles/ops.css";

  /** A card that says there's nothing, with a way to make one (administrators). */
  let { icon: Icon, title, text, action }: { icon: LucideIcon; title: string; text?: string | null | undefined; action?: Snippet | undefined } = $props();
</script>

<Card>
  <div class="empty-state compact ops-empty">
    <div class="empty-icon">
      <Icon class="icon" aria-hidden="true" />
    </div>
    <b>{title}</b>
    {#if text}<span>{text}</span>{/if}
    {#if action}<div class="ops-empty-action">{@render action()}</div>{/if}
  </div>
</Card>
