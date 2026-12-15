<script lang="ts">
  import { RefreshCw } from "@lucide/svelte";
  import { locale } from "#lib/locale.svelte.ts";
  import Btn from "./Btn.svelte";

  /** "Updated at 10:42:07", the "Live" mark, and a refresh button. */
  let { at, onRefresh, live = false }: { at: number; onRefresh?: (() => void) | undefined; live?: boolean } = $props();
  const { t, tf, fmtClockSecs } = locale;
</script>

<span class="updated">
  {#if live}<span class="badge success dot">{t("Live")}</span>{/if}
  <span>{tf("Updated at {time}", { time: fmtClockSecs(new Date(at)) })}</span>
  {#if onRefresh}<Btn label={t("Refresh")} kind="sm ghost" icon={RefreshCw} iconOnly onclick={onRefresh} />{/if}
</span>
