<script lang="ts">
  import type { Snippet } from "svelte";
  import type { TipRow } from "./scale.ts";

  /** The tip of a chart at (x, y) of its drawing (W wide): above the point,
   * kept inside the chart's width. */
  let { x, y, W, title, rows }: {
    x: number;
    /** From the top: pixels, or any CSS length. */
    y: number | string;
    W: number;
    title: string | Snippet;
    rows: TipRow[];
  } = $props();
  const pct = $derived((x / W) * 100);
</script>

<div class={["chart-tip", pct > 80 && "right", pct < 14 && "left"]} style:left={pct + "%"} style:top={typeof y === "number" ? y + "px" : y} role="presentation">
  <div class="tip-title">{#if typeof title === "string"}{title}{:else}{@render title()}{/if}</div>
  {#each rows as r, k (k)}
    <div class="tip-row">
      {#if r.sw}<i class={r.sw}></i>{/if}
      <span>{r.name}</span>
      <b>{r.value}</b>
    </div>
  {/each}
</div>
