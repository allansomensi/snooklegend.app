<script lang="ts">
  import { locale } from "#lib/locale.svelte.ts";
  const { t } = locale;
</script>

<div class="page-loading" aria-busy="true" aria-label={t("Loading…")}>
  <div class="skeleton title"></div>
  <div class="kpis">
    {#each [0, 1, 2, 3] as k (k)}<div class="skeleton block"></div>{/each}
  </div>
  <div class="skeleton tall"></div>
  <div class="grid-2">
    <div class="skeleton block"></div>
    <div class="skeleton block"></div>
  </div>
</div>
