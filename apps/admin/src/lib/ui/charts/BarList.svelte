<script lang="ts" module>
  import type { Snippet } from "svelte";

  export interface BarRow {
    key: string;
    /** Its words, or a snippet given the row's key (a flag and a name, a
     * person's link). */
    label: string | Snippet<[key: string]>;
    value: number;
    tone?: string;
  }
</script>

<script lang="ts">
  import { locale } from "#lib/locale.svelte.ts";

  /** Horizontal bars, one per row, against the largest. */
  let { rows, max, tone = "", format }: { rows: BarRow[]; max?: number | undefined; tone?: string; format?: ((v: number) => string) | undefined } = $props();

  const { fmtNum } = locale;
  const top = $derived(max || Math.max(1, ...rows.map((r) => r.value)));
  const f = $derived(format || fmtNum);
</script>

<div class="barlist">
  {#each rows as r (r.key)}
    <div class="bl-row">
      <div class="bl-label">{#if typeof r.label === "string"}{r.label}{:else}{@render r.label(r.key)}{/if}</div>
      <div class="bl-track">
        <div class={["bl-fill", r.tone || tone]} style:width={Math.max(r.value > 0 ? 1.5 : 0, (r.value / top) * 100) + "%"}></div>
      </div>
      <div class="bl-value">{f(r.value)}</div>
    </div>
  {/each}
</div>
