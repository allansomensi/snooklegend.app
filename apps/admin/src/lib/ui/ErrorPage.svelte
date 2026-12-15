<script lang="ts">
  import { RefreshCw, TriangleAlert } from "@lucide/svelte";
  import { locale } from "#lib/locale.svelte.ts";
  import Btn from "./Btn.svelte";

  let { error, onRetry }: { error: unknown; onRetry: () => void } = $props();
  const { t } = locale;
</script>

<div class="error-page">
  <div class="empty-icon"><TriangleAlert class="icon" aria-hidden="true" /></div>
  <b>{t("This page couldn't be loaded.")}</b>
  <span class="muted">{error instanceof Error ? error.message : String(error)}</span>
  <Btn label={t("Try again")} kind="primary" icon={RefreshCw} onclick={onRetry} />
</div>
