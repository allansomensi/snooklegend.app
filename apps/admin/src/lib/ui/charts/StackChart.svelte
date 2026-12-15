<script lang="ts" module>
  export interface Stack {
    name: string;
    /** One value per column (≥ 0). */
    values: number[];
    /** A palette class: p1 … p8. */
    cls: string;
  }
</script>

<script lang="ts">
  import { locale } from "#lib/locale.svelte.ts";
  import ChartTip from "./ChartTip.svelte";
  import { chartSize, niceMax, tickIndexes } from "./scale.ts";

  /**
   * Columns stacked above the zero line (`up`, e.g. coins created by source)
   * and below it (`down`, coins spent by sink), with a line (the net) and a
   * tip per column listing every part.
   */
  let { labels, titles, up, down = [], line, every = 5, height = 260, width = 960, format }: {
    labels: string[];
    titles: string[];
    up: Stack[];
    down?: Stack[];
    line?: { name: string; values: number[] } | undefined;
    every?: number;
    height?: number;
    width?: number;
    format?: ((v: number) => string) | undefined;
  } = $props();

  const { fmtNum } = locale;
  let measured = $state(0);
  let hover = $state<number | null>(null);

  const fmt = $derived(format || ((v: number) => fmtNum(Math.round(v))));
  const n = $derived(labels.length);
  const sum = (stacks: Stack[], k: number) => stacks.reduce((a, s) => a + (s.values[k] || 0), 0);
  const maxUp = $derived(niceMax(Math.max(0, ...labels.map((_, k) => sum(up, k)), ...(line ? line.values : []))));
  const maxDown = $derived(down.length ? niceMax(Math.max(0, ...labels.map((_, k) => sum(down, k)), ...(line ? line.values.map((v) => -v) : []))) : 0);
  const { W, H } = $derived(chartSize(measured, width, height));
  const left = 56;
  const right = 12;
  const top = 10;
  const bottom = $derived(every ? 24 : 8);
  const plot = $derived(H - top - bottom);
  const zero = $derived(top + (plot * maxUp) / (maxUp + maxDown || 1));
  const scale = $derived(plot / (maxUp + maxDown || 1));
  const step = $derived((W - left - right) / Math.max(1, n));
  const x = (k: number) => left + step * k + step / 2;
  const bw = $derived(Math.max(1.5, step * 0.66));
  const y = (v: number) => zero - v * scale;
  // The zero line and the ends first; a half way only where it doesn't run
  // into another (a small side under a large one).
  const ticks = $derived.by(() => {
    const out: number[] = [];
    for (const v of [0, maxUp, ...(maxDown ? [-maxDown] : []), maxUp / 2, ...(maxDown ? [-maxDown / 2] : [])]) {
      if (out.every((u) => Math.abs((u - v) * scale) >= 14)) out.push(v);
    }
    return out;
  });
  const shown = $derived(tickIndexes(labels, every, step));

  /** Each column's rectangles: up from zero, then down from it. */
  function rects(k: number) {
    const out: { cls: string; y: number; h: number }[] = [];
    let acc = 0;
    for (const s of up) {
      const v = s.values[k] || 0;
      if (v > 0) out.push({ cls: s.cls, y: y(acc + v), h: Math.max(0.5, v * scale) });
      acc += v;
    }
    let dacc = 0;
    for (const s of down) {
      const v = s.values[k] || 0;
      if (v > 0) out.push({ cls: s.cls, y: y(-dacc), h: Math.max(0.5, v * scale) });
      dacc += v;
    }
    return out;
  }

  const tip = $derived.by(() => {
    if (hover === null) return null;
    const k = hover;
    return {
      x: x(k),
      y: y(sum(up, k)),
      title: titles[k] || labels[k] || "",
      rows: [
        ...up.filter((s) => s.values[k]).map((s) => ({ name: s.name, value: "+" + fmt(s.values[k] || 0), sw: "sw-bar " + s.cls })),
        ...down.filter((s) => s.values[k]).map((s) => ({ name: s.name, value: "−" + fmt(s.values[k] || 0), sw: "sw-bar " + s.cls })),
        ...(line ? [{ name: line.name, value: fmt(line.values[k] || 0), sw: "sw-line c-ink" }] : []),
      ],
    };
  });
</script>

<div class="chart-wrap" role="presentation" bind:clientWidth={measured} onpointerleave={() => (hover = null)}>
  <div class="legend">
    {#each [...up, ...down] as s (s.name + s.cls)}<span class="key"><i class={"sw-bar " + s.cls}></i>{s.name}</span>{/each}
    {#if line}<span class="key"><i class="sw-line c-ink"></i>{line.name}</span>{/if}
  </div>
  <div class="chart-plot">
    <svg viewBox="0 0 {W} {H}" class={["chart", hover !== null && "hovering"]} role="img" aria-label={[...up, ...down].map((s) => s.name).join(", ")}>
      {#if hover !== null}<rect x={left + step * hover} y={top} width={step} height={plot} class="band" />{/if}
      {#each ticks as v (v)}
        <g>
          <line x1={left} x2={W - right} y1={y(v)} y2={y(v)} class={["grid-line", v === 0 && "zero"]} />
          <text x={left - 8} y={y(v) + 4} class="axis" text-anchor="end">{fmt(v)}</text>
        </g>
      {/each}
      {#each labels as _, k (k)}
        <g>
          {#each rects(k) as r, j (j)}<rect x={x(k) - bw / 2} y={r.y} width={bw} height={r.h} class={["col", r.cls, hover === k && "on"]} />{/each}
        </g>
      {/each}
      {#if line}<polyline points={line.values.map((v, k) => x(k).toFixed(1) + "," + y(v).toFixed(1)).join(" ")} class="line c-ink" />{/if}
      {#each labels as l, k (k)}
        {#if shown.has(k)}<text x={x(k)} y={H - 6} class="axis" text-anchor="middle">{l}</text>{/if}
      {/each}
      {#each labels as _, k (k)}
        <rect x={left + step * k} y={top} width={step} height={plot} class="hit"
          role="presentation" onpointerenter={() => (hover = k)} onpointerdown={() => (hover = k)} onpointerleave={() => hover === k && (hover = null)} />
      {/each}
    </svg>
    {#if tip}<ChartTip x={tip.x} y={tip.y} {W} title={tip.title} rows={tip.rows} />{/if}
  </div>
</div>
