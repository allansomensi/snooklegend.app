<script lang="ts">
  /** A share of a whole as a thin bar and its percentage, side by side (a
   * table's last column). */
  let { value, max, text, label }: { value: number; max: number; text: string; label?: string | undefined } = $props();
  const w = $derived(max > 0 ? Math.max(value > 0 ? 2 : 0, Math.min(100, (value / max) * 100)) : 0);
</script>

<span class="geo-share">
  <span class="geo-share-bar" role="meter" aria-valuemin={0} aria-valuemax={max} aria-valuenow={value} aria-label={label}>
    <i style:width={w + "%"}></i>
  </span>
  <span class="geo-share-pct">{text}</span>
</span>
