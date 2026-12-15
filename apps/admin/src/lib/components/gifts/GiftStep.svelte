<script lang="ts">
  import type { Snippet } from "svelte";
  import "#lib/styles/ops.css";

  /** A numbered part of the form. */
  let { n, title, sub, children }: { n: number; title: string; sub?: string | undefined; children: Snippet } = $props();
</script>

<section class="ops-step">
  <div class="ops-step-head">
    <span class="ops-step-n" aria-hidden="true">{n}</span>
    <div>
      <h3>{title}</h3>
      {#if sub}<span class="sub">{sub}</span>{/if}
    </div>
  </div>
  <div class="ops-step-body">{@render children()}</div>
</section>
