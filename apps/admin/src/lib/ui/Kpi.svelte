<script lang="ts">
  import type { LucideIcon } from "@lucide/svelte";
  import type { Snippet } from "svelte";
  import Sparkline from "./charts/Sparkline.svelte";

  let { label, value, sub, icon: Icon, tone = "", href, delta, spark, sparkLabel, title }: {
    label: string;
    value: string | Snippet;
    sub?: string | Snippet | undefined;
    icon?: LucideIcon | undefined;
    tone?: string;
    href?: string | undefined;
    /** A change shown beside the value (see Delta). */
    delta?: Snippet | undefined;
    /** The last days of the figure, drawn small under it. */
    spark?: number[] | undefined;
    /** What the spark line shows, for screen readers. */
    sparkLabel?: string | undefined;
    title?: string | undefined;
  } = $props();
</script>

{#snippet inner()}
  <div class="kpi-top">
    <span>{label}</span>
    {#if Icon}<span class={["kpi-icon", tone]}><Icon class="icon" aria-hidden="true" /></span>{/if}
  </div>
  <div class="kpi-line">
    <div class="kpi-value">{#if typeof value === "string"}{value}{:else}{@render value()}{/if}</div>
    {@render delta?.()}
  </div>
  {#if sub}<div class="kpi-sub">{#if typeof sub === "string"}{sub}{:else}{@render sub()}{/if}</div>{/if}
  {#if spark && spark.length > 1}
    <div class="kpi-spark"><Sparkline values={spark} {tone} label={sparkLabel} /></div>
  {/if}
{/snippet}

{#if href}
  <a {href} class="card kpi link" {title}>{@render inner()}</a>
{:else}
  <div class="card kpi" {title}>{@render inner()}</div>
{/if}
