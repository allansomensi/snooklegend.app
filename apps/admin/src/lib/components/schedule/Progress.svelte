<script lang="ts">
  import { locale } from "#lib/locale.svelte.ts";
  import "#lib/styles/ops.css";

  /** How far a running thing is, as a bar and a percentage. */
  let { from, to, now, tone = "", label }: { from: number; to: number; now: number; tone?: string; label: string } = $props();

  const { fmtPct } = locale;
  const p = $derived(Math.max(0, Math.min(100, ((now - from) * 100) / Math.max(1, to - from))));
</script>

<div class="ops-progress">
  <div class={["ops-bar", tone]} role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(p)} aria-label={label}>
    <i style:width={Math.max(1, p) + "%"}></i>
  </div>
  <span class="ops-progress-pct">{fmtPct(p, 0)}</span>
</div>
