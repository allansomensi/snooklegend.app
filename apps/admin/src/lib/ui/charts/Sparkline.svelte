<script lang="ts">
  /** A small line of a series (a KPI's last days), with its area; no axes. */
  let { values, tone = "", height = 30, label }: { values: number[]; tone?: string; height?: number; label?: string | undefined } = $props();

  const W = 120;
  const pts = $derived.by(() => {
    const lo = Math.min(...values);
    const hi = Math.max(...values);
    const x = (k: number) => (k / (values.length - 1)) * W;
    const y = (v: number) => 2 + (height - 4) * (1 - (v - lo) / (hi - lo || 1));
    return values.map((v, k) => x(k).toFixed(1) + "," + y(v).toFixed(1)).join(" ");
  });
</script>

{#if values.length >= 2}
  <svg class={["spark", tone]} viewBox="0 0 {W} {height}" preserveAspectRatio="none" role={label ? "img" : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
    <polygon points="0,{height} {pts} {W},{height}" class="spark-area" />
    <polyline points={pts} class="spark-line" vector-effect="non-scaling-stroke" />
  </svg>
{/if}
