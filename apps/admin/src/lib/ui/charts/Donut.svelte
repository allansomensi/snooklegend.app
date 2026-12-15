<script lang="ts" module>
  import type { Snippet } from "svelte";

  export interface DonutPart {
    key: string;
    /** Its words, or a snippet (an icon and a name) given the part's key. */
    label: string | Snippet<[key: string]>;
    /** Its words for screen readers, when the label is a snippet. */
    text?: string;
    value: number;
    /** Its colour of the palette (p1…p8): a thing keeps its colour on every
     * chart, whatever its rank; else by rank. */
    cls?: string;
  }
</script>

<script lang="ts">
  import type { ClassValue } from "svelte/elements";
  import { locale } from "#lib/locale.svelte.ts";

  /** Shares of a whole as a ring, the total in its middle, a legend beside it
   * with each part's number and share. */
  let { parts, total, totalLabel, format, empty, class: cls = "" }: {
    parts: DonutPart[];
    total?: number | undefined;
    totalLabel?: string | undefined;
    format?: ((v: number) => string) | undefined;
    /** Said in the legend when every part is zero. */
    empty?: string | undefined;
    class?: ClassValue;
  } = $props();

  const { fmtNum, fmtPct } = locale;
  const R = 52;
  const C = 2 * Math.PI * R;
  const f = $derived(format || fmtNum);
  const sum = $derived(total ?? parts.reduce((a, p) => a + p.value, 0));
  const shown = $derived(parts.filter((p) => p.value > 0));
  const colour = (p: DonutPart, k: number) => p.cls ?? "p" + ((k % 8) + 1);
  const segments = $derived.by(() => {
    let acc = 0;
    return shown.map((p, k) => {
      const len = (p.value / sum) * C;
      const gap = shown.length > 1 ? Math.min(2, len / 3) : 0;
      const seg = { key: p.key, cls: colour(p, k), dash: `${Math.max(0, len - gap)} ${C}`, offset: -acc };
      acc += len;
      return seg;
    });
  });
  const legend = $derived(shown.length || !empty ? parts : []);
</script>

<div class={["donut", cls]}>
  <svg viewBox="0 0 128 128" role="img" aria-label={shown.map((p) => (typeof p.label === "string" ? p.label : (p.text ?? p.key)) + " " + f(p.value)).join(", ")}>
    <circle cx={64} cy={64} r={R} class="donut-track" stroke-width={14} />
    {#if sum > 0}
      {#each segments as s (s.key)}
        <circle cx={64} cy={64} r={R} stroke-width={14} class={"donut-seg " + s.cls} stroke-dasharray={s.dash} stroke-dashoffset={s.offset} transform="rotate(-90 64 64)" />
      {/each}
    {/if}
    <text x={64} y={64} text-anchor="middle" class="donut-total">{f(sum)}</text>
    {#if totalLabel}<text x={64} y={80} text-anchor="middle" class="donut-label">{totalLabel}</text>{/if}
  </svg>
  <div class="donut-legend">
    {#if !shown.length && empty}<span class="faint">{empty}</span>{/if}
    {#each legend as p, k (p.key)}
      {@const at = shown.indexOf(p)}
      <div class="dl-row">
        <i class={colour(p, at >= 0 ? at : k)}></i>
        <span class="ellipsis">{#if typeof p.label === "string"}{p.label}{:else}{@render p.label(p.key)}{/if}</span>
        <b>{f(p.value)}</b>
        <span class="faint">{sum > 0 ? fmtPct((p.value * 100) / sum) : "—"}</span>
      </div>
    {/each}
  </div>
</div>
