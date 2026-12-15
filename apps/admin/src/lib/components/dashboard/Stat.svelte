<script lang="ts">
  import type { LucideIcon } from "@lucide/svelte";

  /** One figure of the strip: a label with its icon, the value, a line under. */
  let { label, icon: Icon, value, sub, href, tone = "", title }: {
    label: string;
    icon: LucideIcon;
    value: string;
    sub?: string | null | undefined;
    href?: string | undefined;
    tone?: string;
    title?: string | undefined;
  } = $props();
</script>

{#snippet inner()}
  <span class="dash-stat-label"><Icon class="icon" aria-hidden="true" /><span class="ellipsis">{label}</span></span>
  <b class={["dash-stat-value num ellipsis", tone && "tone-" + tone]}>{value}</b>
  <span class="dash-stat-sub">{sub ?? " "}</span>
{/snippet}

{#if href}
  <a class="dash-stat link" {href} {title}>{@render inner()}</a>
{:else}
  <div class="dash-stat" {title}>{@render inner()}</div>
{/if}
