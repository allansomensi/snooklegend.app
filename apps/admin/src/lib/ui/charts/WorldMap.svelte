<script lang="ts">
  import { locale } from "#lib/locale.svelte.ts";
  import Flag from "../Flag.svelte";
  import ChartTip from "./ChartTip.svelte";
  import type { TipRow } from "./scale.ts";
  import { loadWorld, shadeLevel } from "./world-map.ts";

  /**
   * The world, each country shaded by a number (`values`, by ISO code).
   * Hovering a country shows its name and the numbers of `tip`; a click
   * chooses it (`onSelect`, again to let it go). Small countries with a
   * number are drawn as dots. The map is a picture for the eye: the same
   * numbers are always in a list beside it (keyboards, screen readers).
   */
  let { values, label, format, selected = null, onSelect, tip }: {
    values: Record<string, number>;
    /** What the numbers are ("Players"). */
    label: string;
    format?: ((v: number) => string) | undefined;
    selected?: string | null;
    onSelect?: ((code: string | null) => void) | undefined;
    /** More lines for a country's tip. */
    tip?: ((code: string) => TipRow[]) | undefined;
  } = $props();

  const { fmtNum, fmtPct, countryName, t } = locale;
  const f = $derived(format ?? fmtNum);
  const max = $derived(Math.max(0, ...Object.values(values)));
  const total = $derived(Object.values(values).reduce((a, v) => a + v, 0));
  let hover = $state<string | null>(null);

  function pick(code: string) {
    if (!onSelect || !((values[code] ?? 0) > 0)) return;
    onSelect(selected === code ? null : code);
  }
</script>

{#await loadWorld()}
  <div class="skeleton wmap-loading" aria-hidden="true"></div>
{:then world}
  {@const entries = Object.entries(world.countries)}
  {@const shown = hover ? world.countries[hover] : undefined}
  <div class={["wmap", selected && "dimmed"]} role="presentation" onpointerleave={() => (hover = null)}>
    <svg viewBox="0 0 {world.width} {world.height}" role="img" aria-label={label}>
      {#each entries as [code, [d]] (code)}
        {@const v = values[code] ?? 0}
        <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
        <path {d} class={["wm-land", "l" + shadeLevel(v, max), v > 0 && "has", hover === code && "hover", selected === code && "sel"]}
          onpointerenter={() => (hover = code)} onclick={() => pick(code)} />
      {/each}
      {#each entries.filter(([code, [, , , small]]) => small && (values[code] ?? 0) > 0) as [code, [, x, y]] (code)}
        <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
        <circle cx={x} cy={y} r={4.5} class={["wm-dot", hover === code && "hover", selected === code && "sel"]}
          onpointerenter={() => (hover = code)} onclick={() => pick(code)} />
      {/each}
    </svg>
    {#if hover && shown}
      {@const v = values[hover] ?? 0}
      {@const code = hover}
      {#snippet name()}<span class="row wmap-tip-name"><Flag {code} />{countryName(code)}</span>{/snippet}
      <ChartTip x={shown[1]} W={world.width} y={(shown[2] / world.height) * 100 + "%"} title={name}
        rows={[{ name: label, value: f(v) + (total > 0 && v ? " · " + fmtPct((v * 100) / total, 1) : "") }, ...(tip ? tip(code) : [])]} />
    {/if}
    <span class="sr-only">{t("The same numbers are in the list beside the map.")}</span>
  </div>
{/await}
