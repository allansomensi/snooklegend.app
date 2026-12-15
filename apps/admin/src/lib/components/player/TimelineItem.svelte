<script lang="ts">
  import type { LucideIcon } from "@lucide/svelte";
  import type { Snippet } from "svelte";
  import { locale } from "#lib/locale.svelte.ts";

  /** A line of the timeline: its icon, what happened, more about it, and
   * when (the time of day; the date as a tip) with who or where. */
  let { icon: Icon, tone = "", title, text, meta, at }: {
    icon: LucideIcon;
    tone?: string;
    title: string | Snippet;
    text?: string | Snippet | null | undefined;
    meta?: string | Snippet | undefined;
    at: number;
  } = $props();
  const { fmtClock, fmtDate, ago } = locale;
</script>

{#snippet part(p: string | Snippet)}{#if typeof p === "string"}{p}{:else}{@render p()}{/if}{/snippet}

<li class="tl-item">
  <div class="tl-dot {tone}"><Icon class="icon" aria-hidden="true" /></div>
  <div class="tl-body">
    <span class="tl-title">{@render part(title)}</span>
    {#if text}<span class="tl-text">{@render part(text)}</span>{/if}
    <span class="tl-meta">
      <time datetime={new Date(at * 1000).toISOString()} title={fmtDate(at) + " · " + ago(at)}>{fmtClock(at)}</time>
      {#if meta}· {@render part(meta)}{/if}
    </span>
  </div>
</li>
