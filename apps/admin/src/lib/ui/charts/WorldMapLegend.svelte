<script lang="ts">
  import type { Snippet } from "svelte";
  import { locale } from "#lib/locale.svelte.ts";

  /** The map's key: none, then the five shades, with the largest number. */
  let { max, format, children }: { max: number; format?: ((v: number) => string) | undefined; children?: Snippet } = $props();
  const { fmtNum, t } = locale;
</script>

<div class="wmap-legend">
  <span>{t("None")}</span>
  <span class="steps" aria-hidden="true"><i></i><i class="l1"></i><i class="l2"></i><i class="l3"></i><i class="l4"></i><i class="l5"></i></span>
  <span>{(format ?? fmtNum)(max)}</span>
  {@render children?.()}
</div>
