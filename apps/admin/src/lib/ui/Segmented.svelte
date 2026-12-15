<script lang="ts" generics="V extends string | number">
  import { locale } from "#lib/locale.svelte.ts";

  let { options, value, onChange, name }: {
    /** [value, label, count?] */
    options: [V, string, (number | null)?][];
    value: V;
    onChange: (v: V) => void;
    name?: string;
  } = $props();

  const { fmtNum } = locale;
</script>

<div class="segmented" role="tablist" aria-label={name}>
  {#each options as [v, label, count] (v)}
    <button type="button" role="tab" aria-selected={v === value} class={{ on: v === value }} onclick={() => onChange(v)}>
      {label}
      {#if count !== undefined && count !== null}<span class="count">{fmtNum(count)}</span>{/if}
    </button>
  {/each}
</div>
