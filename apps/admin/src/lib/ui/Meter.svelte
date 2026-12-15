<script lang="ts">
  /** A share of a whole as a thin bar. */
  let { value, max = 100, tone = "", label }: { value: number; max?: number; tone?: string; label?: string } = $props();
  const w = $derived(max > 0 ? Math.max(0, Math.min(100, (value / max) * 100)) : 0);
</script>

<div class={["meter", tone]} role="meter" aria-valuemin={0} aria-valuemax={max} aria-valuenow={value} aria-label={label}>
  <i style:width={w + "%"}></i>
</div>
