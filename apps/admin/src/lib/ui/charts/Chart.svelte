<script lang="ts" module>
  export interface Series {
    values: number[];
    name: string;
    /** c-accent, c-success or c-info. */
    cls: string;
    format?: (v: number) => string;
    /** A class per column (bars only): columns of different kinds. */
    classes?: string[];
    /** The legend's keys when the columns have classes of their own. */
    keys?: [string, string][];
  }
</script>

<script lang="ts">
  import { locale } from "#lib/locale.svelte.ts";
  import ChartTip from "./ChartTip.svelte";
  import { chartSize, niceMax, tickIndexes } from "./scale.ts";

  /** Bars (and optionally a line) over evenly spaced columns, in SVG, with a
   * tip per column. */
  let { labels, titles, bars, line, every = 6, height = 200, unit = "", width = 960 }: {
    labels: string[];
    titles: string[];
    bars: Series;
    line?: Series | undefined;
    /** A label every this many columns (0: none). */
    every?: number;
    height?: number;
    unit?: string;
    width?: number;
  } = $props();

  const { fmtNum } = locale;
  let measured = $state(0);
  let hover = $state<number | null>(null);

  const { W, H } = $derived(chartSize(measured, width, height));
  const left = 46;
  const right = 14;
  const top = 12;
  const bottom = $derived(every ? 24 : 8);
  const n = $derived(labels.length);
  const max = $derived(niceMax(Math.max(0, ...bars.values, ...(line ? line.values : []))));
  const fmt = $derived(bars.format || ((v: number) => fmtNum(Math.round(v * 10) / 10)));
  const step = $derived((W - left - right) / Math.max(1, n));
  const x = (k: number) => left + step * k + step / 2;
  const y = (v: number) => top + (H - top - bottom) * (1 - v / max);
  const bw = $derived(Math.max(1.5, step * 0.66));
  const ticks = $derived(tickIndexes(labels, every, step));

  const tip = $derived.by(() => {
    if (hover === null) return null;
    const k = hover;
    const cls = bars.classes?.[k] || bars.cls;
    const name = bars.keys && bars.classes ? bars.keys.find(([, c]) => c === bars.classes?.[k])?.[0] || bars.name : bars.name;
    return {
      x: x(k),
      y: Math.min(y(bars.values[k] || 0), line ? y(line.values[k] || 0) : H),
      title: titles[k] || labels[k] || "",
      rows: [
        { name, value: fmt(bars.values[k] || 0) + unit, sw: "sw-bar " + cls },
        ...(line ? [{ name: line.name, value: fmtNum(line.values[k] || 0), sw: "sw-line " + line.cls }] : []),
      ],
    };
  });
</script>

<div class="chart-wrap" role="presentation" bind:clientWidth={measured} onpointerleave={() => (hover = null)}>
  <div class="legend">
    {#if bars.keys}
      {#each bars.keys as [name, cls] (name)}<span class="key"><i class={"sw-bar " + cls}></i>{name}</span>{/each}
    {:else}
      <span class="key"><i class={"sw-bar " + bars.cls}></i>{bars.name}</span>
    {/if}
    {#if line}<span class="key"><i class={"sw-line " + line.cls}></i>{line.name}</span>{/if}
  </div>
  <div class="chart-plot">
    <svg viewBox="0 0 {W} {H}" class={["chart", hover !== null && "hovering"]} role="img" aria-label={bars.name + (line ? " · " + line.name : "")}>
      {#if hover !== null}<rect x={left + step * hover} y={top} width={step} height={H - top - bottom} class="band" />{/if}
      {#each [0, 0.5, 1] as f (f)}
        {@const yy = y(max * f)}
        <g>
          <line x1={left} x2={W - right} y1={yy} y2={yy} class={["grid-line", f === 0 && "base"]} />
          <text x={left - 8} y={yy + 4} class="axis" text-anchor="end">{fmt(max * f)}</text>
        </g>
      {/each}
      {#each bars.values as v, k (k)}
        {#if v > 0}
          {@const h = Math.max(1.5, y(0) - y(v))}
          <rect x={x(k) - bw / 2} y={y(0) - h} width={bw} height={h} rx={Math.min(3, bw / 3)} class={["col", bars.classes?.[k] || bars.cls, hover === k && "on"]} />
        {/if}
      {/each}
      {#if line}
        <polyline points={line.values.map((v, k) => x(k).toFixed(1) + "," + y(v).toFixed(1)).join(" ")} class={"line " + line.cls} />
        {#each line.values as v, k (k)}
          {#if v > 0 && (hover === k || n <= 31)}<circle cx={x(k)} cy={y(v)} r={hover === k ? 4 : 2.6} class={"dot " + line.cls} />{/if}
        {/each}
      {/if}
      {#each labels as l, k (k)}
        {#if ticks.has(k)}<text x={x(k)} y={H - 6} class="axis" text-anchor="middle">{l}</text>{/if}
      {/each}
      {#each labels as _, k (k)}
        <rect x={left + step * k} y={top} width={step} height={H - top - bottom} class="hit"
          role="presentation" onpointerenter={() => (hover = k)} onpointerdown={() => (hover = k)} onpointerleave={() => hover === k && (hover = null)} />
      {/each}
    </svg>
    {#if tip}<ChartTip x={tip.x} y={tip.y} {W} title={tip.title} rows={tip.rows} />{/if}
  </div>
</div>
