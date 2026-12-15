<script lang="ts">
  import { locale } from "#lib/locale.svelte.ts";
  import Badge from "#lib/ui/Badge.svelte";
  import { statusLook } from "./schedule.ts";

  /** A scheduled thing's status, as a badge in its tone. */
  let { status }: { status: string } = $props();

  const { t } = locale;
  const [label, tone] = $derived(statusLook(status));
</script>

<Badge kind={tone}>{t(label)}</Badge>
