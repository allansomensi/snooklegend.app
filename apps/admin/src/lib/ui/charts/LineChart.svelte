<script lang="ts">
  import { locale } from "#lib/locale.svelte.ts";
  import ChartTip from "./ChartTip.svelte";
  import { chartSize, tickIndexes } from "./scale.ts";

  /** A line over evenly spaced points (a total over time), with its area. */
  let { labels, titles, values, name, every = 5, height = 180, width = 960, format }: {
    labels: string[];
    titles: string[];
    values: number[];
    name: string;
    every?: number;
    height?: number;
    width?: number;
    format?: ((v: number) => string) | undefined;
  } = $props();

  const { fmtNum } = locale;
  const gradient = $props.id();
  let measured = $state(0);
  let hover = $state<number | null>(null);

  const fmt = $derived(format || ((v: number) => fmtNum(Math.round(v))));
  const { W, H } = $derived(chartSize(measured, width, height));
  const left = 64;
  const right = 12;
  const top = 10;
  const bottom = $derived(every ? 24 : 8);
  // Not from zero: the changes of a large total show.
  const range = $derived.by(() => {
    const lo0 = Math.min(...values, 0);
    const hi0 = Math.max(...values, 1);
    const pad = (hi0 - lo0) * 0.1 || hi0 * 0.05 || 1;
    return { lo: Math.max(0, Math.min(...values) - pad), hi: Math.max(...values) + pad };
  });
  const n = $derived(values.length);
  const step = $derived((W - left - right) / Math.max(1, n - 1));
  const x = (k: number) => left + step * k;
  const y = (v: number) => top + (H - top - bottom) * (1 - (v - range.lo) / (range.hi - range.lo || 1));
  const pts = $derived(values.map((v, k) => x(k).toFixed(1) + "," + y(v).toFixed(1)).join(" "));
  const shown = $derived(tickIndexes(labels, every, step));
</script>

<div class="chart-wrap" role="presentation" bind:clientWidth={measured} onpointerleave={() => (hover = null)}>
  <div class="chart-plot">
    <svg viewBox="0 0 {W} {H}" class="chart" role="img" aria-label={name}>
      <defs>
        <linearGradient id={gradient} x1="0" x2="0" y1="0" y2="1" class="grad-accent">
          <stop offset="0" stop-opacity=".28" />
          <stop offset="1" stop-opacity="0" />
        </linearGradient>
      </defs>
      {#each [range.hi, (range.hi + range.lo) / 2, range.lo] as v, k (k)}
        <g>
          <line x1={left} x2={W - right} y1={y(v)} y2={y(v)} class={["grid-line", k === 2 && "base"]} />
          <text x={left - 8} y={y(v) + 4} class="axis" text-anchor="end">{fmt(v)}</text>
        </g>
      {/each}
      {#if n > 1}<polygon points="{x(0)},{y(range.lo)} {pts} {x(n - 1)},{y(range.lo)}" class="area c-accent" fill="url(#{gradient})" />{/if}
      <polyline points={pts} class="stroke c-accent" />
      {#each labels as l, k (k)}
        {#if shown.has(k)}<text x={x(k)} y={H - 6} class="axis" text-anchor="middle">{l}</text>{/if}
      {/each}
      {#if hover !== null}
        <line x1={x(hover)} x2={x(hover)} y1={top} y2={H - bottom} class="cross" />
        <circle cx={x(hover)} cy={y(values[hover] ?? 0)} r={4} class="dot c-accent" />
      {/if}
      {#each values as _, k (k)}
        <rect x={x(k) - step / 2} y={top} width={step} height={H - top - bottom} class="hit"
          role="presentation" onpointerenter={() => (hover = k)} onpointerdown={() => (hover = k)} onpointerleave={() => hover === k && (hover = null)} />
      {/each}
    </svg>
    {#if hover !== null}
      <ChartTip x={x(hover)} {W} y={y(values[hover] ?? 0)} title={titles[hover] || labels[hover] || ""} rows={[{ name, value: fmt(values[hover] ?? 0), sw: "sw-line c-accent" }]} />
    {/if}
  </div>
</div>
