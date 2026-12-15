<script lang="ts">
  import { Check } from "@lucide/svelte";
  import { locale } from "#lib/locale.svelte.ts";

  /** Where the sign-in is: the steps done, the one now, those after. */
  let { items, at }: { items: string[]; at: number } = $props();
  const { t, tf } = locale;
</script>

<ol class="adm-steps" aria-label={tf("Step {n} of {total}", { n: at + 1, total: items.length })}>
  {#each items as label, k (label)}
    <li class={k < at ? "done" : k === at ? "on" : ""} aria-current={k === at ? "step" : undefined}>
      <span class="adm-step-n" aria-hidden="true">{#if k < at}<Check class="icon" />{:else}{k + 1}{/if}</span>
      <span class="adm-step-label">{label}</span>
      {#if k < at}<span class="sr-only">{t("Done")}</span>{/if}
    </li>
  {/each}
</ol>
