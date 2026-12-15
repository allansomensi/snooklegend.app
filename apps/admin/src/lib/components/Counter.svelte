<script lang="ts">
  import type { ClassValue } from "svelte/elements";
  import { locale } from "#lib/locale.svelte.ts";

  /** "12 / 200" beside a field's label: red past the most. */
  let { n, max, class: cls }: { n: number; max: number; class?: ClassValue } = $props();
  const { fmtNum } = locale;
</script>

<span class={["counter", n > max && "over", cls]}>{fmtNum(n)} / {fmtNum(max)}</span>
