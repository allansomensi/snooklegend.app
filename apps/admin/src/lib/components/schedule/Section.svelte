<script lang="ts">
  import type { Snippet } from "svelte";
  import { locale } from "#lib/locale.svelte.ts";
  import "#lib/styles/ops.css";

  /** A titled list of cards, or an empty card. */
  let { title, sub, count, action, empty, children }: {
    title: string;
    sub?: string | null | undefined;
    /** How many there are, beside the title; with none, `empty` shows in
     * place of the list. */
    count?: number | undefined;
    /** A button or a link on the right of the title. */
    action?: Snippet | undefined;
    empty?: Snippet | undefined;
    /** The cards (or a table). */
    children: Snippet;
  } = $props();

  const { fmtNum } = locale;
</script>

<section class="section ops-section">
  <div class="section-head">
    <div class="ops-section-title">
      <h2>{title}</h2>
      {#if count !== undefined}<span class="ops-count">{fmtNum(count)}</span>{/if}
      {#if sub}<span class="sub">{sub}</span>{/if}
    </div>
    {@render action?.()}
  </div>
  {#if count === 0}
    {@render empty?.()}
  {:else}
    <div class="stack">{@render children()}</div>
  {/if}
</section>
